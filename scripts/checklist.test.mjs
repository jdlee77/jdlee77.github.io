import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MARKER, checklistSections, findChecklist, parseChecklist, renderChecklist, resolveTicks, saveChecklist,
} from './checklist.mjs';
import { parseProjectsYaml } from './projects-yml.mjs';

const repo = (owner, name) => ({ owner, name, url: `https://github.com/${owner}/${name}` });
const sections = (extra = {}) => checklistSections({
  own: [repo('jdlee77', 'Zeta'), repo('jdlee77', 'alpha.repo_1')],
  lists: [{ name: 'TAK @team', slug: 'tak', repos: [repo('Them', 'Maps')] }],
  stars: [repo('them', 'maps'), repo('other', 'loose'), repo('jdlee77', 'Zeta')],
  config: parseProjectsYaml(''),
  owner: 'jdlee77',
  ...extra,
});
const json = (value) => ({ json: async () => value });

test('groups own repos first, then stars by List, then stars in no List', () => {
  assert.deepEqual(
    sections().map((s) => [s.title, s.repos.map((r) => r.name)]),
    [
      ['My repos', ['alpha.repo_1', 'Zeta']],
      ['Starred: TAK @team', ['Maps']],
      ['Starred: not in a List', ['loose']],
    ],
  );
});

test('a new checklist ticks exactly what is on the page', () => {
  const ticked = resolveTicks(sections(), null, new Set(['jdlee77/zeta', 'them/maps']));
  assert.deepEqual([...ticked], ['jdlee77/zeta', 'them/maps']);
});

test('later, saved ticks win; new own repos start ticked and new stars unticked', () => {
  const saved = new Map([['jdlee77/zeta', false], ['other/loose', true]]);
  const ticked = resolveTicks(sections(), saved, new Set(['jdlee77/zeta', 'them/maps']));
  assert.deepEqual([...ticked], ['jdlee77/alpha.repo_1', 'other/loose']);
});

test('the issue text round-trips, including edits made in the browser', () => {
  const ticked = new Set(['jdlee77/alpha.repo_1', 'them/maps']);
  const body = renderChecklist(sections(), ticked);
  assert.ok(body.startsWith(MARKER));
  assert.ok(body.includes('- [x] [alpha.repo_1](https://github.com/jdlee77/alpha.repo_1)'));
  assert.ok(body.includes('- [ ] [other/loose](https://github.com/other/loose)'));
  assert.ok(!body.includes('@team'), 'no live mention');

  const parsed = parseChecklist(body.replaceAll('\n', '\r\n').replace('- [ ] [Zeta]', '- [X] [Zeta]'));
  assert.deepEqual(Object.fromEntries(parsed), {
    'jdlee77/alpha.repo_1': true,
    'jdlee77/zeta': true,
    'them/maps': true,
    'other/loose': false,
  });
});

test('trusts only the issue the workflow created', async () => {
  const issue = (number, login, extra = {}) =>
    ({ number, user: { login }, body: `${MARKER}\n`, state: 'open', ...extra });
  const found = await findChecklist(async () => json([
    issue(1, 'stranger'),
    issue(2, 'github-actions[bot]', { body: 'something else' }),
    issue(3, 'github-actions[bot]', { pull_request: {} }),
    issue(4, 'github-actions[bot]', { state: 'closed' }),
    issue(5, 'github-actions[bot]'),
  ]));
  assert.equal(found.number, 5);
  assert.equal(await findChecklist(async () => json([issue(1, 'stranger')])), null);
});

test('writes the issue only when its lines changed', async () => {
  const calls = [];
  const request = async (path, options) => {
    calls.push([options.method, path]);
    return json({ html_url: 'url' });
  };
  await saveChecklist(request, null, 'a\n');
  await saveChecklist(request, { number: 7, body: 'a\r\nb\r\n' }, 'a\nb\n');
  await saveChecklist(request, { number: 7, body: 'a' }, 'b');
  assert.deepEqual(calls, [['POST', '/issues'], ['PATCH', '/issues/7']]);
});
