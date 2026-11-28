// Fetches the owner's repos and star Lists from GitHub, merges projects.yml, and
// writes data/repos.json. Node 22+, no dependencies.
//
//   node scripts/update-repos.mjs
//
// Uses GITHUB_TOKEN if it is set (the nightly Action sets it). Without it the
// GitHub API allows 60 requests an hour (one per repo plus one for the list), and
// star Lists cannot be read, so the Field Kit repos already in the file are kept.
// Any failed request aborts the run and leaves data/repos.json untouched.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { buildData, configWarnings, selectRepos } from './build-data.mjs';
import { highlightWarnings } from './highlights.mjs';
import { parseProjectsYaml } from './projects-yml.mjs';
import { fetchStarLists, graphqlClient } from './star-lists.mjs';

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
const previous = await readFile(outputFile, 'utf8').catch((error) => {
  if (error.code === 'ENOENT') return '';
  throw error;
});

const allRepos = await listRepos();
const selected = selectRepos(allRepos, config, OWNER);
if (selected.length === 0) throw new Error('GitHub returned no repos to show; keeping the existing data.');

const yearAgo = new Date();
yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
const since = yearAgo.toISOString();

for (const repo of selected) {
  repo.commits_12mo = await countCommits(repo.name, since);
}

const token = process.env.GITHUB_TOKEN;
let lists;
if (token) {
  lists = await fetchStarLists(OWNER, graphqlClient(token));
} else {
  lists = previous ? (JSON.parse(previous).highlights ?? []) : [];
  console.log('No GITHUB_TOKEN: keeping the Field Kit repos already in data/repos.json.');
}

const data = buildData({ repos: selected, lists, config, owner: OWNER });

// Field Kit names can only be checked against Lists that were really fetched.
const warnings = [
  ...configWarnings(allRepos, config, OWNER),
  ...(token ? highlightWarnings(lists, data.highlights, config) : []),
];
for (const warning of warnings) {
  console.log(`Warning: projects.yml ${warning}`);
}

const next = `${JSON.stringify(data, null, 2)}\n`;
if (previous.replaceAll('\r\n', '\n') === next) {
  console.log(`No change: ${data.units.length} units.`);
} else {
  await mkdir(new URL('data/', root), { recursive: true });
  await writeFile(outputFile, next);
  const highlighted = data.highlights.reduce((count, list) => count + list.repos.length, 0);
  console.log(`Wrote data/repos.json: ${data.units.length} units, ${highlighted} highlights, ${data.manual.length} manual.`);
}
