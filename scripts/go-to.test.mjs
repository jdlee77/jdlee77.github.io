import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goToCandidates, resolveGoTo } from './go-to.mjs';

const repo = (owner, name, extra = {}) => ({ owner, name, url: `https://github.com/${owner}/${name}`, ...extra });
const stars = [repo('Them', 'Maps', { stars: 5 }), repo('other', 'loose'), repo('jdlee77', 'Zeta')];
const earlier = '2026-11-01T09:17:00.000Z';
const now = new Date('2026-11-28T12:00:00Z');
const resolve = (partial) => resolveGoTo({ stars, ticks: [], current: undefined, owner: 'JDLee77', now, ...partial });
const current = { ...repo('them', 'maps'), since: earlier };

test('any star by someone else can be the Go-To, listed once, by name', () => {
  const candidates = goToCandidates([...stars, repo('them', 'maps')], 'JDLee77');
  assert.deepEqual(candidates.map((r) => `${r.owner}/${r.name}`), ['other/loose', 'Them/Maps']);
});

test('no tick means no Go-To', () => {
  assert.equal(resolve({}), null);
});

test('a first tick chooses the Go-To and dates it from this run', () => {
  assert.deepEqual(resolve({ ticks: ['them/maps'] }), { ...stars[0], since: '2026-11-28T12:00:00.000Z' });
});

test('an unchanged Go-To keeps its date and takes fresh repo details', () => {
  const next = resolve({ ticks: ['them/maps'], current: { ...current, stars: 1 } });
  assert.equal(next.since, earlier);
  assert.equal(next.stars, 5);
});

test('a new tick wins over the current Go-To, wherever it is in the section', () => {
  for (const ticks of [['other/loose', 'them/maps'], ['other/loose']]) {
    const next = resolve({ ticks, current });
    assert.equal(next.name, 'loose');
    assert.equal(next.since, '2026-11-28T12:00:00.000Z');
  }
  const later = resolve({ ticks: ['other/loose', 'them/maps'], current: { ...repo('other', 'loose'), since: earlier } });
  assert.equal(later.name, 'Maps');
});

test('of several new ticks, the first in the section wins', () => {
  assert.equal(resolve({ ticks: ['other/loose', 'them/maps'] }).name, 'loose');
  assert.equal(resolve({ ticks: ['them/maps', 'other/loose'] }).name, 'Maps');
});

test('unticking the Go-To clears it', () => {
  assert.equal(resolve({ ticks: [], current }), null);
});

test('a Go-To that is no longer a public star clears, even though still ticked', () => {
  assert.equal(resolve({ stars: [stars[1]], ticks: ['them/maps'], current }), null);
});

test('ticks on repos that cannot be the Go-To are ignored', () => {
  assert.equal(resolve({ ticks: ['jdlee77/zeta', 'gone/repo'] }), null);
  assert.equal(resolve({ ticks: ['gone/repo', 'them/maps'], current }).since, earlier);
});

test('with no checklist section to read, the current Go-To stays', () => {
  assert.equal(resolve({ ticks: null, current }).since, earlier);
  assert.equal(resolve({ ticks: null }), null);
  assert.equal(resolve({ ticks: null, current, stars: [] }), null);
});

test('when stars were not fetched, the current Go-To is left as it was', () => {
  assert.equal(resolve({ stars: null, ticks: [], current }), current);
  assert.equal(resolve({ stars: null }), null);
});
