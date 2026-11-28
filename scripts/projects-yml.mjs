// Parser for projects.yml. It reads only the small YAML subset that file needs
// (see docs/adr/0006) and rejects everything else with a line number, so a typo
// fails the run instead of being silently ignored.

const LIST_SECTIONS = ['hide', 'pin'];

const MAP_SECTIONS = {
  overrides: ['blurb', 'screenshot', 'demo', 'emoji'],
  manual: ['name', 'blurb', 'url', 'demo', 'screenshot', 'emoji'],
};

const KEY_LINE = /^([A-Za-z0-9._-]+):(?:\s+(.*))?$/;

export function parseProjectsYaml(text) {
  const config = { hide: [], pin: [], overrides: {}, manual: {} };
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
      if (!isList && !Object.hasOwn(MAP_SECTIONS, key)) {
        fail(`unknown key "${key}" (use hide, pin, overrides or manual)`);
      }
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

    if (section === null) fail('this line is not under hide, pin, overrides or manual');

    if (LIST_SECTIONS.includes(section)) {
      if (!isItem) fail(`"${section}" takes a list: "  - repo-name"`);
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
