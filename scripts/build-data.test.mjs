import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { buildData, configWarnings, homepageLink, ownerLink, selectRepos } from './build-data.mjs';
import { parseProjectsYaml } from './projects-yml.mjs';

const repo = (name, commits_12mo, pushed_at = '2026-01-01T00:00:00Z', extra = {}) => ({
  name,
  html_url: `https://github.com/jdlee77/${name}`,
  commits_12mo,
  pushed_at,
  ...extra,
});

const config = (partial = {}) => ({ hide: [], pin: [], overrides: {}, manual: {}, ...partial });
const names = (data) => data.units.map((unit) => unit.name);
const build = (repos, partial) => buildData({ repos, config: config(partial), owner: 'jdlee77' });

test('orders by 12-month commits, then most recent push', () => {
  const data = build([
    repo('quiet', 1, '2026-11-01T00:00:00Z'),
    repo('busy', 50, '2025-01-01T00:00:00Z'),
    repo('tie-old', 5, '2026-02-01T00:00:00Z'),
    repo('tie-new', 5, '2026-03-01T00:00:00Z'),
  ]);
  assert.deepEqual(names(data), ['busy', 'tie-new', 'tie-old', 'quiet']);
});

test('pinned repos come first, in pin order, ignoring case', () => {
  const data = build([repo('a', 100), repo('b', 1), repo('c', 0)], { pin: ['C', 'b'] });
  assert.deepEqual(names(data), ['c', 'b', 'a']);
  assert.deepEqual(data.units.map((unit) => unit.pinned), [true, true, false]);
});

test('hide beats pin', () => {
  const data = build([repo('a', 1), repo('b', 2)], { pin: ['a'], hide: ['A'] });
  assert.deepEqual(names(data), ['b']);
});

test('excludes forks, private repos and the site itself', () => {
  const selected = selectRepos(
    [
      repo('keep', 0),
      repo('forked', 0, undefined, { fork: true }),
      repo('secret', 0, undefined, { private: true }),
      repo('JDLee77.github.io', 0),
    ],
    config(),
    'jdlee77',
  );
  assert.deepEqual(selected.map((r) => r.name), ['keep']);
});

test('merges overrides and keeps GitHub fields', () => {
  const [unit] = build(
    [repo('Radio', 3, undefined, { description: 'from GitHub', stargazers_count: 2, homepage: 'example.com' })],
    { overrides: { radio: { blurb: 'mine', demo: '/radio/', emoji: '📻' } } },
  ).units;
  assert.equal(unit.description, 'from GitHub');
  assert.equal(unit.blurb, 'mine');
  assert.equal(unit.demo, '/radio/');
  assert.equal(unit.homepage, 'https://example.com');
  assert.equal(unit.stars, 2);
});

test('manual units are listed apart from repo units', () => {
  const data = build([repo('a', 1)], { manual: { board: { name: 'Board', demo: '/board/' } } });
  assert.deepEqual(data.manual, [{ id: 'board', name: 'Board', demo: '/board/' }]);
  assert.deepEqual(names(data), ['a']);
});

test('rejects unsafe links', () => {
  assert.throws(() => ownerLink('javascript:alert(1)', 'demo'));
  assert.throws(() => ownerLink('//elsewhere.example', 'demo'));
  assert.equal(ownerLink('assets/shot.png', 'screenshot'), 'assets/shot.png');
  assert.equal(homepageLink('javascript:alert(1)'), '');
  assert.equal(homepageLink('localhost:8080/x'), 'https://localhost:8080/x');
  assert.equal(homepageLink(null), '');
});

test('warns about names that will have no effect', () => {
  const repos = [
    repo('a', 0),
    repo('gone', 0),
    repo('forked', 0, undefined, { fork: true }),
    repo('jdlee77.github.io', 0),
  ];
  const warnings = configWarnings(repos, config({
    hide: ['Gone', 'ghost'],
    pin: ['A', 'gone', 'forked'],
    overrides: { a: {}, 'JDLee77.github.io': {}, typo: {} },
  }), 'jdlee77');
  assert.equal(warnings.length, 5);
  assert.match(warnings[0], /"hide" names "ghost".*not one of/);
  assert.match(warnings[1], /"pin" names "gone".*hidden/);
  assert.match(warnings[2], /"pin" names "forked".*fork/);
  assert.match(warnings[3], /"overrides" names "JDLee77.github.io".*own repo/);
  assert.match(warnings[4], /"overrides" names "typo".*not one of/);
});

test('a missing push date does not break the order', () => {
  const data = build([repo('undated', 1, null), repo('dated', 1, '2026-01-01T00:00:00Z')]);
  assert.deepEqual(names(data), ['dated', 'undated']);
});

test('the Lifeline manifest lists files that exist', async () => {
  const folder = new URL('../lifeline/', import.meta.url);
  const manifest = await readFile(new URL('breeze-manifest.xml', folder), 'utf8');
  const paths = [...manifest.matchAll(/href(?:-html5)?="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(paths.includes('index.html'));
  for (const path of paths) await stat(new URL(path, folder));
});

test('reads the committed projects.yml', async () => {
  const text = await readFile(new URL('../projects.yml', import.meta.url), 'utf8');
  const parsed = parseProjectsYaml(text);
  assert.ok(Array.isArray(parsed.hide));
  assert.ok(Array.isArray(parsed.pin));
});

test('parses lists, maps, quotes and comments', () => {
  const parsed = parseProjectsYaml([
    '\uFEFF# comment',
    'hide:',
    '- one   # trailing',
    '- "two"',
    'pin: []',
    'overrides:',
    '  My.Repo:',
    "    blurb: 'It''s: here # not a comment'",
    '    demo: https://example.com/#top',
    '    emoji: 📻',
    '  Empty: {}',
    'manual:',
    '  m:',
    '    name: "Say \\"hi\\""  # trailing',
  ].join('\r\n'));
  assert.deepEqual(parsed, {
    hide: ['one', 'two'],
    pin: [],
    overrides: {
      'My.Repo': { blurb: "It's: here # not a comment", demo: 'https://example.com/#top', emoji: '📻' },
      Empty: {},
    },
    manual: { m: { name: 'Say "hi"' } },
  });
});

test('rejects what it does not understand', () => {
  const bad = [
    'hidden:\n  - a', // unknown key
    'hide: [a, b]', // flow list
    'hide:\n\t- a', // tab
    'hide:\n  a: b', // map where a list belongs
    'overrides:\n  a:\n    blurbs: x', // unknown field
    'overrides:\n  a:\n    blurb: |\n      x', // block scalar
    'overrides:\n  a:\n    blurb: Tools: many', // unquoted colon
    'overrides:\n  a:\n    blurb: "open', // unterminated quote
    'overrides:\n  a:\n    blurb: x\n      demo: y', // misaligned
    'overrides:\n  a:\n  a:', // duplicate
    'manual:\n  m:\n    blurb: x', // manual without a name
  ];
  for (const text of bad) {
    assert.throws(() => parseProjectsYaml(text), /projects\.yml/, text);
  }
});
