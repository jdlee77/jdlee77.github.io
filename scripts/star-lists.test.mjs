import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchStarLists } from './star-lists.mjs';

const node = (owner, name, extra = {}) => ({
  name,
  url: `https://github.com/${owner}/${name}`,
  description: null,
  isPrivate: false,
  stargazerCount: 7,
  pushedAt: '2026-01-01T00:00:00Z',
  createdAt: '2020-01-01T00:00:00Z',
  owner: { login: owner },
  primaryLanguage: null,
  ...extra,
});
const page = (nodes, endCursor = null) => ({ pageInfo: { hasNextPage: endCursor !== null, endCursor }, nodes });
const list = (name, items, extra = {}) =>
  ({ id: name, name, slug: name.toLowerCase(), description: null, isPrivate: false, items, ...extra });

test('follows both kinds of pages and leaves out private entries', async () => {
  const calls = [];
  const graphql = async (query, variables) => {
    calls.push(variables);
    if (variables.id) return { node: { items: page([node('a', 'second', { pushedAt: null })]) } };
    if (variables.after === null) {
      return { user: { lists: page([
        list('One', page([node('a', 'first', { homepageUrl: 'first.example' }), node('a', 'secret', { isPrivate: true }), {}], 'items-2')),
        list('Mine', page([node('a', 'x')]), { isPrivate: true }),
      ], 'lists-2') } };
    }
    return { user: { lists: page([list('Two', page([]))]) } };
  };

  const lists = await fetchStarLists('jdlee77', graphql);

  assert.deepEqual(lists.map((entry) => entry.name), ['One', 'Two']);
  assert.deepEqual(lists[0].repos.map((repo) => repo.name), ['first', 'second']);
  assert.equal(lists[0].repos[0].homepage, 'https://first.example');
  assert.deepEqual(lists[0].repos[1], {
    owner: 'a',
    name: 'second',
    url: 'https://github.com/a/second',
    description: '',
    language: '',
    stars: 7,
    pushed_at: '2020-01-01T00:00:00Z',
  });
  assert.equal(lists[0].description, '');
  assert.equal('homepage' in lists[0].repos[1], false);
  assert.deepEqual(calls.map((v) => v.id ?? v.after), [null, 'One', 'lists-2']);
});

test('fails loudly when the user is missing', async () => {
  await assert.rejects(fetchStarLists('nobody', async () => ({ user: null })), /nobody/);
});
