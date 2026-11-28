// Fetches the owner's repos from GitHub, merges projects.yml, and writes
// data/repos.json. Node 18+, no dependencies.
//
//   node scripts/update-repos.mjs
//
// Uses GITHUB_TOKEN if it is set (the nightly Action sets it). Without it the
// GitHub API allows 60 requests an hour: one per repo plus one for the list.
// Any failed request aborts the run and leaves data/repos.json untouched.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { buildData, selectRepos, unmatchedNames } from './build-data.mjs';
import { parseProjectsYaml } from './projects-yml.mjs';

const OWNER = 'jdlee77';
const API = 'https://api.github.com';
const root = new URL('../', import.meta.url);
const outputFile = new URL('data/repos.json', root);

async function api(url, { allow = [] } = {}) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'portfolio-update-repos',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.ok || allow.includes(response.status)) return response;

  const reset = Number(response.headers.get('x-ratelimit-reset'));
  const limited = response.headers.get('x-ratelimit-remaining') === '0' && reset
    ? ` Rate limit resets at ${new Date(reset * 1000).toISOString()}.`
    : '';
  throw new Error(`GitHub API ${response.status} for ${url}.${limited}`);
}

function linkFrom(response, rel) {
  const header = response.headers.get('link') ?? '';
  return header.match(new RegExp(`<([^>]+)>;\\s*rel="${rel}"`))?.[1];
}

async function listRepos() {
  const repos = [];
  let url = `${API}/users/${OWNER}/repos?type=owner&per_page=100`;
  while (url) {
    const response = await api(url);
    repos.push(...(await response.json()));
    url = linkFrom(response, 'next');
  }
  return repos;
}

// With one commit per page, the number of the last page is the commit count.
async function countCommits(name, since) {
  const url = `${API}/repos/${OWNER}/${encodeURIComponent(name)}/commits?since=${since}&per_page=1`;
  const response = await api(url, { allow: [409] }); // 409: the repo has no commits
  if (response.status === 409) return 0;
  const last = linkFrom(response, 'last');
  if (last) return Number(new URL(last).searchParams.get('page'));
  return (await response.json()).length;
}

const config = parseProjectsYaml(await readFile(new URL('projects.yml', root), 'utf8'));
const allRepos = await listRepos();
const selected = selectRepos(allRepos, config, OWNER);
if (selected.length === 0) throw new Error('GitHub returned no repos to show; keeping the existing data.');

for (const name of unmatchedNames(allRepos, config)) {
  console.warn(`Warning: projects.yml names "${name}", which is not one of ${OWNER}'s public repos.`);
}

const yearAgo = new Date();
yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
const since = yearAgo.toISOString();

for (const repo of selected) {
  repo.commits_12mo = await countCommits(repo.name, since);
}

const data = buildData({ repos: selected, config, owner: OWNER });
const next = `${JSON.stringify(data, null, 2)}\n`;
const previous = await readFile(outputFile, 'utf8').catch((error) => {
  if (error.code === 'ENOENT') return '';
  throw error;
});

if (previous.replaceAll('\r\n', '\n') === next) {
  console.log(`No change: ${data.units.length} units.`);
} else {
  await mkdir(new URL('data/', root), { recursive: true });
  await writeFile(outputFile, next);
  console.log(`Wrote data/repos.json: ${data.units.length} units, ${data.manual.length} manual.`);
}
