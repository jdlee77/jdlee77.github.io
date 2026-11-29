import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoUrl, filterRepos, sortRepos } from '../assets/rules.mjs';
import { MAX_AGE, needsCapture, previewTargets, PUSHED_AGE } from './previews.mjs';

const SITE = 'https://me.github.io/';
const repo = (name, extra = {}) => ({
  name,
  url: `https://github.com/me/${name}`,
  description: '',
  language: '',
  stars: 0,
  pushed_at: '2026-01-01T00:00:00Z',
  ...extra,
});

test('a Demo is the Override, then the website, then GitHub Pages', () => {
  const all = { demo: 'https://a.example', homepage: 'https://b.example', pages_url: 'https://c.example' };
  assert.equal(demoUrl(all), 'https://a.example');
  assert.equal(demoUrl({ ...all, demo: '' }), 'https://b.example');
  assert.equal(demoUrl({ pages_url: 'https://c.example', homepage: '' }), 'https://c.example');
  assert.equal(demoUrl({}), '');
});

test('search looks at names, authors, text and topics, and can keep only repos with a Demo', () => {
  const repos = [
    repo('radio', { description: 'Mesh network', owner: 'ann' }),
    repo('map', { topics: ['ATAK'], homepage: 'https://map.example' }),
  ];
  const names = (options) => filterRepos(repos, options).map((one) => one.name);
  assert.deepEqual(names({}), ['radio', 'map']);
  assert.deepEqual(names({ query: ' MESH ' }), ['radio']);
  assert.deepEqual(names({ query: 'ann' }), ['radio']);
  assert.deepEqual(names({ query: 'atak' }), ['map']);
  assert.deepEqual(names({ demosOnly: true }), ['map']);
  assert.deepEqual(names({ query: 'radio', demosOnly: true }), []);
});

test('sorting copies the list; "rank" keeps the data order', () => {
  const repos = [
    repo('old', { stars: 9, pushed_at: '2020-01-01T00:00:00Z' }),
    repo('new', { stars: 1, pushed_at: '2026-01-01T00:00:00Z' }),
  ];
  const names = (sort) => sortRepos(repos, sort).map((one) => one.name);
  assert.deepEqual(names('rank'), ['old', 'new']);
  assert.deepEqual(names('stars'), ['old', 'new']);
  assert.deepEqual(names('pushed'), ['new', 'old']);
  assert.equal(repos[0].name, 'old');
});

test('every shown repo gets a picture target, except one with its own screenshot', () => {
  const targets = previewTargets({
    owner: 'Me',
    units: [
      repo('Plain'),
      repo('paged', { pages_url: 'https://me.github.io/paged/' }),
      repo('local', { demo: 'demos/local/' }),
      repo('drawn', { screenshot: 'assets/screenshots/drawn.png' }),
    ],
    highlights: [{ repos: [repo('kit', { owner: 'Other', homepage: 'https://kit.example' })] }],
  }, SITE);

  assert.deepEqual(targets.map((one) => [one.key, one.demo]), [
    ['me/plain', ''],
    ['me/paged', 'https://me.github.io/paged/'],
    ['me/local', 'https://me.github.io/demos/local/'],
    ['other/kit', 'https://kit.example/'],
  ]);
  assert.equal(targets[0].file, 'assets/previews/me--plain.jpg');
});

test('unsafe names and addresses never become files or page loads', () => {
  const targets = previewTargets({
    owner: 'me',
    units: [
      repo('../escape'),
      repo('script', { demo: 'javascript:alert(1)' }),
      repo('file', { url: 'file:///etc/passwd' }),
    ],
  }, SITE);
  assert.deepEqual(targets.map((one) => [one.key, one.demo]), [['me/script', '']]);
});

test('a picture is retaken when missing, changed, pushed since, or old', () => {
  const now = Date.parse('2026-06-01T00:00:00Z');
  const target = { demo: '', page: 'https://github.com/me/a', pushed_at: '2026-05-01T00:00:00Z' };
  const entry = (age, extra = {}) => ({
    wanted: target.page,
    pushed_at: target.pushed_at,
    taken_at: new Date(now - age).toISOString(),
    ...extra,
  });
  const due = (one, options = {}) => needsCapture(target, one, { exists: true, now, ...options });

  assert.equal(due(undefined), true);
  assert.equal(due(entry(0)), false);
  assert.equal(due(entry(0), { exists: false }), true);
  assert.equal(due(entry(0), { force: true }), true);
  assert.equal(due(entry(0, { wanted: 'https://demo.example/' })), true);
  assert.equal(due(entry(PUSHED_AGE - 1, { pushed_at: 'earlier' })), false);
  assert.equal(due(entry(PUSHED_AGE, { pushed_at: 'earlier' })), true);
  assert.equal(due(entry(MAX_AGE - 1)), false);
  assert.equal(due(entry(MAX_AGE)), true);
  assert.equal(due(entry(0, { taken_at: 'unreadable' })), true);
});
