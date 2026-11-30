import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countActivity, DEFAULT_AGENTS } from './activity.mjs';
import { parseProjectsYaml } from './projects-yml.mjs';

// The parts of a commit, as GitHub's API returns it, that matter here. `author`
// is the account GitHub links the commit's address to, or null if it links none.
const commit = (login, email = 'someone@example.com') => ({
  commit: { author: { name: 'Someone', email } },
  author: login === null ? null : { login },
});
const count = (commits, agents = DEFAULT_AGENTS) => countActivity(commits, 'jdlee77', agents);

test('counts the owner and the coding agents, whatever the capitals', () => {
  assert.equal(count([commit('jdlee77'), commit('JDLee77'), commit('claude'), commit('Claude')]), 4);
});

test("counts the owner's commits made with a noreply address", () => {
  assert.equal(count([commit('jdlee77', '123+jdlee77@users.noreply.github.com')]), 1);
});

test('does not count an author GitHub links to no account, whatever the commit says', () => {
  const claimed = commit(null, '123+jdlee77@users.noreply.github.com');
  claimed.commit.author.name = 'jdlee77';
  assert.equal(count([claimed, commit(null)]), 0);
});

test('does not count anyone else, nor a name that only starts like an agent', () => {
  assert.equal(count([commit('someone'), commit('claude-fan'), commit('claude[bot]'), commit('dependabot[bot]')]), 0);
});

test('the owner counts even with no agents, and agents can be added', () => {
  const commits = [commit('jdlee77'), commit('claude'), commit('other-agent')];
  assert.equal(count(commits, []), 1);
  assert.equal(count(commits, ['Other-Agent']), 2);
});

test('no commits count as none', () => {
  assert.equal(count([]), 0);
});

test('projects.yml lists the agents, and claude is the one when it does not say', () => {
  assert.deepEqual(parseProjectsYaml('').activity_authors, ['claude']);
  assert.deepEqual(parseProjectsYaml('activity_authors: []').activity_authors, []);
  assert.deepEqual(parseProjectsYaml('activity_authors:\n  - claude\n  - "claude[bot]"').activity_authors,
    ['claude', 'claude[bot]']);
});

test('an agent list in the wrong shape is rejected', () => {
  assert.throws(() => parseProjectsYaml('activity_authors: [claude]'), /projects\.yml line 1/);
});
