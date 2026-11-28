import { writeFile } from 'node:fs/promises';

const query = `query($login: String!, $after: String) {
  user(login: $login) {
    lists(first: 20, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id name slug description isPrivate
        items(first: 100) {
          pageInfo { hasNextPage endCursor }
          nodes { ... on Repository {
            name nameWithOwner url description homepageUrl isPrivate stargazerCount pushedAt createdAt
            owner { login } primaryLanguage { name }
          } }
        }
      }
    }
  }
}`;

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'User-Agent': 'portfolio-update-repos' },
  body: JSON.stringify({ query, variables: { login: 'jdlee77', after: null } }),
});
const body = await response.json();
const lists = body.data?.user?.lists;
if (lists) lists.nodes = lists.nodes.filter((list) => !list.isPrivate); // never publish private names
await writeFile('probe-result.json', `${JSON.stringify({ status: response.status, ...body }, null, 2)}\n`);
