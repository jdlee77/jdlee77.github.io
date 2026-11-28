import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildData } from './build-data.mjs';
import { OTHER, buildHighlights, highlightWarnings } from './highlights.mjs';
import { parseProjectsYaml } from './projects-yml.mjs';

const repo = (fullName, pushed_at = '2026-01-01T00:00:00Z') => {
  const [owner, name] = fullName.split('/');
  return { owner, name, url: `https://github.com/${fullName}`, description: '', language: '', stars: 1, pushed_at };
};
const list = (name, repos, slug = name.toLowerCase().replaceAll(' ', '-')) =>
  ({ name, slug, description: `about ${name}`, repos });

const config = (partial = {}) => ({ ...parseProjectsYaml(''), ...partial });
const build = (lists, partial) => buildHighlights({ lists, config: config(partial), owner: 'jdlee77' });
const shape = (highlights) =>
  highlights.map((entry) => [entry.name, entry.repos.map((r) => `${r.owner}/${r.name}`)]);

test('Lists follow list_order by name or slug, then the alphabet', () => {
  const lists = [list('Zulu', [repo('a/z')]), list('TAK', [repo('a/t')]), list('All Things AI', [repo('a/ai')]), list('Maps', [repo('a/m')])];
  const names = build(lists, { list_order: ['tak', 'all-things-ai'] }).map((entry) => entry.name);
  assert.deepEqual(names, ['TAK', 'All Things AI', 'Maps', 'Zulu']);
});

test('noted repos come first, then the most recently pushed', () => {
  const lists = [list('L', [
    repo('a/old', '2020-01-01T00:00:00Z'),
    repo('a/new', '2026-01-01T00:00:00Z'),
    repo('a/noted', '2015-01-01T00:00:00Z'),
  ])];
  const [entry] = build(lists, { notes: { 'A/Noted': 'worth it' } });
  assert.deepEqual(entry.repos.map((r) => r.name), ['noted', 'new', 'old']);
  assert.equal(entry.repos[0].note, 'worth it');
  assert.ok(!('note' in entry.repos[1]));
});

test('skips own repos, repeats and empty Lists', () => {
  const lists = [
    list('Alpha', [repo('a/shared'), repo('JDLee77/mine')]),
    list('Beta', [repo('A/Shared'), repo('b/only')]),
    list('Empty', []),
    list('Mine only', [repo('jdlee77/other')]),
  ];
  assert.deepEqual(shape(build(lists)), [
    ['Alpha', ['a/shared']],
    ['Beta', ['b/only']],
  ]);
});

test('only ticked repos show, and stars in no List go last under "Other finds"', () => {
  const lists = [list('Zed', [repo('a/listed'), repo('a/unticked')])];
  const stars = [repo('a/Listed'), repo('b/loose'), repo('b/no'), repo('jdlee77/mine')];
  const highlights = buildHighlights({
    lists,
    stars,
    ticked: new Set(['a/listed', 'b/loose', 'jdlee77/mine']),
    config: config(),
    owner: 'jdlee77',
  });
  assert.deepEqual(shape(highlights), [['Zed', ['a/listed']], [OTHER.name, ['b/loose']]]);
  // Earlier output, passed back in, keeps "Other finds" last.
  assert.deepEqual(shape(build(highlights.toReversed())), shape(highlights));
});

test('rebuilding from earlier output applies the current notes', () => {
  const first = build([list('L', [repo('a/x')])], { notes: { 'a/x': 'old note' } });
  const [entry] = build(first, {});
  assert.ok(!('note' in entry.repos[0]));
});

test('warns about Field Kit settings that do nothing', () => {
  const lists = [list('TAK', [repo('a/x')])];
  const settings = config({ list_order: ['TAK', 'Typo'], notes: { 'a/x': 'n', 'a/gone': 'n' } });
  const highlights = buildHighlights({ lists, config: settings, owner: 'jdlee77' });
  const warnings = highlightWarnings(lists, highlights, settings);
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /"list_order" names "Typo"/);
  assert.match(warnings[1], /"notes" names "a\/gone"/);
});

test('a Note on the Go-To is shown, so it draws no warning', () => {
  const settings = config({ notes: { 'a/goto': 'n' } });
  assert.equal(highlightWarnings([], [], settings, repo('A/GoTo')).length, 0);
  assert.equal(highlightWarnings([], [], settings, null).length, 1);
});

test('site text and highlights are written to the data', () => {
  const data = buildData({
    repos: [],
    lists: [list('L', [repo('a/x')])],
    config: config({ site: { tagline: 'Hi', units_heading: '' } }),
    owner: 'jdlee77',
  });
  assert.deepEqual(data.site, { tagline: 'Hi' });
  assert.equal(data.highlights[0].repos[0].name, 'x');
});

test('parses the Field Kit and page text settings', () => {
  const parsed = parseProjectsYaml([
    'site:',
    '  tagline: "Radios: and more"',
    '  field_kit_heading: Field Kit',
    'list_order:',
    '  - All Things AI',
    'notes:',
    '  Some-Owner/Repo.name: Great for off-grid work   # comment',
  ].join('\n'));
  assert.deepEqual(parsed.site, { tagline: 'Radios: and more', field_kit_heading: 'Field Kit' });
  assert.deepEqual(parsed.list_order, ['All Things AI']);
  assert.deepEqual(parsed.notes, { 'Some-Owner/Repo.name': 'Great for off-grid work' });

  for (const bad of [
    'site:\n  title: x', // unknown field
    'notes:\n  repo-only: x', // no owner
    'notes:\n  a/b: x\n    c/d: y', // misaligned
    'notes:\n  a/b: x\n  a/b: y', // duplicate
    'notes:\n  - a/b', // list where entries belong
  ]) {
    assert.throws(() => parseProjectsYaml(bad), /projects\.yml/, bad);
  }
});
