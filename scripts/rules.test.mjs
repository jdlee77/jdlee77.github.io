import assert from 'node:assert/strict';
import { test } from 'node:test';
import { descriptionOf, lightLabel, statsParts, statusOf, wallColumns } from '../assets/rules.mjs';

const NOW = new Date('2026-11-28T12:00:00Z');
const ago = (days) => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString();
const spoken = (parts) => parts.map(({ count, label }) => `${count} ${label}`);

test('a Status light is green within 30 days, yellow within 12 months, else gray', () => {
  assert.equal(statusOf(ago(0), NOW), 'green');
  assert.equal(statusOf(ago(30), NOW), 'green');
  assert.equal(statusOf(ago(31), NOW), 'yellow');
  assert.equal(statusOf(ago(364), NOW), 'yellow');
  assert.equal(statusOf(ago(367), NOW), 'gray');
  assert.equal(statusOf('', NOW), 'gray');
  assert.equal(statusOf('not a date', NOW), 'gray');
});

test('a Status light says its state and how long ago the push was', () => {
  assert.equal(lightLabel(ago(3), NOW), 'Active · pushed 3 days ago');
  assert.equal(lightLabel(ago(0), NOW), 'Active · pushed today');
  assert.equal(lightLabel(ago(65), NOW), 'Standby · pushed 2 months ago');
  assert.equal(lightLabel(ago(800), NOW), 'Dormant · pushed 2 years ago');
  assert.equal(lightLabel(undefined, NOW), 'Dormant · push date unknown');
});

test('the stats line counts projects, their commits and their languages', () => {
  const units = [
    { commits_12mo: 1200, language: 'HTML' },
    { commits_12mo: 3, language: 'HTML' },
    { commits_12mo: 0, language: 'Java' },
    { commits_12mo: 1, language: '' },
  ];
  assert.deepEqual(spoken(statsParts(units, 1)),
    ['5 projects', '1,204 commits in the last 12 months', '2 languages']);
});

test('the figures use the singular and leave out what there is none of', () => {
  assert.deepEqual(spoken(statsParts([{ commits_12mo: 1, language: 'C' }])),
    ['1 project', '1 commit in the last 12 months', '1 language']);
  assert.deepEqual(spoken(statsParts([{ commits_12mo: 0, language: '' }])), ['1 project']);
  assert.deepEqual(statsParts([]), []);
});

test('every wall column is long enough, and repeats whole sets so it loops evenly', () => {
  const columns = wallColumns(['a', 'b', 'c', 'd'], 3, 10);
  assert.equal(columns.length, 3);
  for (const column of columns) {
    assert.equal(column.length, 12);
    assert.deepEqual([...new Set(column)].sort(), ['a', 'b', 'c', 'd']);
  }
});

test('wall columns start at different places, the first in the given order', () => {
  const columns = wallColumns([1, 2, 3, 4, 5, 6, 7, 8, 9], 4, 9);
  assert.deepEqual(columns[0], [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(columns.map((column) => column[0]), [1, 3, 5, 7]);
});

test('a few pictures still fill the wall, and none make no wall', () => {
  assert.deepEqual(wallColumns(['only'], 2, 3), [['only', 'only', 'only'], ['only', 'only', 'only']]);
  assert.deepEqual(wallColumns([], 4, 8), []);
});

test('a description is the Override blurb, else the GitHub one, else nothing', () => {
  assert.equal(descriptionOf({ blurb: 'Mine.', description: 'Theirs.' }), 'Mine.');
  assert.equal(descriptionOf({ description: 'Theirs.' }), 'Theirs.');
  assert.equal(descriptionOf({ blurb: '  ', description: ' Theirs. ' }), 'Theirs.');
  assert.equal(descriptionOf({ description: '' }), '');
  assert.equal(descriptionOf({ description: null }), '');
  assert.equal(descriptionOf({}), '');
});
