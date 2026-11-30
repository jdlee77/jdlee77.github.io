// Parser for projects.yml. It reads only the small YAML subset that file needs
// (see docs/adr/0006) and rejects everything else with a line number, so a typo
// fails the run instead of being silently ignored.

import { DEFAULT_AGENTS } from './activity.mjs';

// Sections that are a plain list: "- value".
const LIST_SECTIONS = ['pin', 'list_order', 'activity_authors'];

// Sections the checklist issue replaced (docs/adr/0010).
const RETIRED = ['hide', 'hide_lists'];

// Sections of named entries, each with indented fields.
const MAP_SECTIONS = {
  overrides: ['blurb', 'screenshot', 'demo', 'emoji'],
  manual: ['name', 'blurb', 'url', 'demo', 'screenshot', 'emoji'],
};

const SITE_KEYS = ['tagline', 'go_to_heading', 'station_heading', 'units_heading', 'field_kit_heading'];

// Sections of "key: value" lines, each with a check on the key.
const VALUE_SECTIONS = {
  site(key, fail) {
    if (!SITE_KEYS.includes(key)) fail(`unknown field "${key}" (use ${SITE_KEYS.join(', ')})`);
  },
  notes(key, fail) {
    if (!/^[^/]+\/[^/]+$/.test(key)) fail(`name the repo as "owner/repo", not "${key}"`);
  },
};

const SECTIONS = [...LIST_SECTIONS, ...Object.keys(MAP_SECTIONS), ...Object.keys(VALUE_SECTIONS)];
const SECTION_NAMES = `${SECTIONS.slice(0, -1).join(', ')} or ${SECTIONS.at(-1)}`;

const KEY_LINE = /^([A-Za-z0-9._/-]+):(?:\s+(.*))?$/;

export function parseProjectsYaml(text) {
  const config = Object.fromEntries(
    SECTIONS.map((name) => [name, LIST_SECTIONS.includes(name) ? [] : {}]),
  );
  const seenSections = new Set();

  let section = null; // current top-level key, while its block is open
  let entry = null; // current repo/unit name inside a map section
  let entryIndent = null;
  let fieldIndent = null;
  let itemIndent = null;

  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  lines.forEach((raw, index) => {
    const fail = (message) => {
      throw new Error(`projects.yml line ${index + 1}: ${message}`);
    };
    const content = raw.trim();
    if (content === '' || content.startsWith('#')) return;

    const lead = raw.match(/^[ \t]*/)[0];
    if (lead.includes('\t')) fail('indent with spaces, not tabs');
    const indent = lead.length;
    const isItem = content === '-' || content.startsWith('- ');

    // Top-level key. A list item may sit at column 0 under its key.
    if (indent === 0 && !isItem) {
      const match = content.match(KEY_LINE) ?? fail('expected "key:"');
      const [, key, rest = ''] = match;
      const isList = LIST_SECTIONS.includes(key);
      if (RETIRED.includes(key)) fail(`"${key}" was replaced by the checklist issue: untick repos there and delete this section`);
      if (!SECTIONS.includes(key)) fail(`unknown key "${key}" (use ${SECTION_NAMES})`);
      if (seenSections.has(key)) fail(`"${key}" appears twice`);
      seenSections.add(key);

      const inline = stripComment(rest);
      if (inline === '') {
        section = key;
      } else if (inline === (isList ? '[]' : '{}')) {
        section = null;
      } else {
        fail(`put the contents of "${key}" on indented lines below it (or write ${isList ? '[]' : '{}'})`);
      }
      entry = entryIndent = fieldIndent = itemIndent = null;
      return;
    }

    if (section === null) fail(`this line is not under ${SECTION_NAMES}`);

    if (LIST_SECTIONS.includes(section)) {
      if (!isItem) fail(`"${section}" takes a list: "  - name"`);
      itemIndent ??= indent;
      if (indent !== itemIndent) fail('list items must line up');
      const value = parseScalar(content.slice(1), fail);
      if (!value) fail('empty list item');
      config[section].push(value);
      return;
    }

    if (isItem) fail(`"${section}" takes named entries, not a list`);
    entryIndent ??= indent;
    const match = content.match(KEY_LINE) ?? fail('expected "key: value"');
    const [, key, rest = ''] = match;

    if (Object.hasOwn(VALUE_SECTIONS, section)) {
      if (indent !== entryIndent) fail('lines must line up');
      VALUE_SECTIONS[section](key, fail);
      if (Object.hasOwn(config[section], key)) fail(`"${key}" appears twice`);
      config[section][key] = parseScalar(rest, fail);
      return;
    }

    if (indent === entryIndent) {
      if (Object.hasOwn(config[section], key)) fail(`"${key}" appears twice`);
      const inline = stripComment(rest);
      if (inline !== '' && inline !== '{}') fail(`put the fields of "${key}" on indented lines below it`);
      config[section][key] = {};
      entry = inline === '{}' ? null : key;
      fieldIndent = null;
      return;
    }

    if (indent < entryIndent || entry === null) fail('unexpected indentation');
    fieldIndent ??= indent;
    if (indent !== fieldIndent) fail('fields must line up');

    const allowed = MAP_SECTIONS[section];
    if (!allowed.includes(key)) fail(`unknown field "${key}" (use ${allowed.join(', ')})`);
    if (Object.hasOwn(config[section][entry], key)) fail(`"${key}" appears twice`);
    config[section][entry][key] = parseScalar(rest, fail);
  });

  // Left out altogether, the usual agents count; written as [], none do.
  if (!seenSections.has('activity_authors')) config.activity_authors = [...DEFAULT_AGENTS];

  for (const [id, fields] of Object.entries(config.manual)) {
    if (!fields.name) throw new Error(`projects.yml: manual entry "${id}" needs a name`);
  }
  return config;
}

function stripComment(value) {
  return value.replace(/(^|\s)#.*$/, '').trim();
}

// One single-line value: plain, 'single quoted' or "double quoted".
function parseScalar(source, fail) {
  const text = source.trim();

  if (text.startsWith('"') || text.startsWith("'")) {
    const pattern = text[0] === '"'
      ? /^"((?:[^"\\]|\\.)*)"(.*)$/
      : /^'((?:[^']|'')*)'(.*)$/;
    const match = text.match(pattern) ?? fail('missing closing quote');
    const [, body, tail] = match;
    if (!/^(\s+#.*)?$/.test(tail)) fail('unexpected text after the closing quote');
    if (text[0] === "'") return body.replaceAll("''", "'");
    return body.replace(/\\(.)/g, (_, char) =>
      char === '"' || char === '\\' ? char : fail(`unsupported escape "\\${char}"`));
  }

  const plain = stripComment(text);
  if (/^[[\]{}&*!|>%@`,]|^[-?:](\s|$)/.test(plain)) {
    fail('unsupported YAML here; wrap the value in quotes if it is meant as text');
  }
  if (/:(\s|$)/.test(plain)) fail('wrap values containing ": " in quotes');
  return plain === 'null' || plain === '~' ? '' : plain;
}
