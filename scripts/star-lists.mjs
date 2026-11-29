// Reads the owner's public star Lists through GitHub's GraphQL API, which needs a
// token (the nightly Action's built-in one is enough). Lists are a GitHub public
// preview (docs/adr/0008).

import { websiteField } from './build-data.mjs';

const REPO_FIELDS = `
  fragment repoFields on Repository {
    name url description homepageUrl isPrivate stargazerCount pushedAt createdAt
    owner { login }
    primaryLanguage { name }
  }`;

const ITEM_FIELDS = 'pageInfo { hasNextPage endCursor } nodes { ... on Repository { ...repoFields } }';

const LISTS_QUERY = `
  query($login: String!, $after: String) {
    user(login: $login) {
      lists(first: 20, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes { id name slug description isPrivate items(first: 100) { ${ITEM_FIELDS} } }
      }
    }
  }
  ${REPO_FIELDS}`;

const MORE_ITEMS_QUERY = `
  query($id: ID!, $after: String) {
    node(id: $id) { ... on UserList { items(first: 100, after: $after) { ${ITEM_FIELDS} } } }
  }
  ${REPO_FIELDS}`;

/** A function that runs one GraphQL query and returns its "data", or throws. */
export function graphqlClient(token) {
  return async (query, variables) => {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'portfolio-update-repos' },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`GitHub GraphQL API ${response.status} while reading star Lists.`);
    const body = await response.json();
    if (body.errors?.length) {
      throw new Error(`GitHub GraphQL API: ${body.errors.map((error) => error.message).join('; ')}`);
    }
    return body.data;
  };
}

const toRepo = (node) => ({
  owner: node.owner.login,
  name: node.name,
  url: node.url,
  description: node.description ?? '',
  language: node.primaryLanguage?.name ?? '',
  ...websiteField(node.homepageUrl),
  stars: node.stargazerCount ?? 0,
  pushed_at: node.pushedAt ?? node.createdAt, // the page needs a date
});

/**
 * @param graphql see graphqlClient
 * @returns public Lists and their public repos, in the shape highlights.mjs takes.
 */
export async function fetchStarLists(login, graphql) {
  const lists = [];
  let after = null;
  do {
    const data = await graphql(LISTS_QUERY, { login, after });
    if (!data?.user) throw new Error(`GitHub returned no user "${login}" while reading star Lists.`);
    const page = data.user.lists;

    for (const list of page.nodes.filter((node) => !node.isPrivate)) {
      let items = list.items;
      const nodes = [...items.nodes];
      while (items.pageInfo.hasNextPage) {
        items = (await graphql(MORE_ITEMS_QUERY, { id: list.id, after: items.pageInfo.endCursor })).node.items;
        nodes.push(...items.nodes);
      }
      lists.push({
        name: list.name,
        slug: list.slug,
        description: list.description ?? '',
        // A node the token cannot see arrives empty.
        repos: nodes.filter((node) => node?.name && !node.isPrivate).map(toRepo),
      });
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return lists;
}
