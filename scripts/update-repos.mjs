// Fetches the owner's repos, stars and Lists from GitHub, keeps those ticked on
// the Checklist, picks up the Go-To chosen there, merges projects.yml, and writes
// data/repos.json and the page text in index.html. Node 22+, no dependencies.
//
//   node scripts/update-repos.mjs
//
// Uses GITHUB_TOKEN if it is set (the nightly Action sets it), and only then
// creates or updates the Checklist issue. Without it the GitHub API allows 60
// requests an hour, and stars and Lists are not fetched, so the Field Kit repos
// and the Go-To already in the file are kept. Any failed request aborts the run and
// leaves data/repos.json untouched.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { countActivity } from './activity.mjs';
import { buildData, configWarnings, selectRepos, websiteField } from './build-data.mjs';
import {
  checklistSections, findChecklist, parseChecklist, parseGoToTicks, renderChecklist, repoKey, resolveTicks,
  saveChecklist,
} from './checklist.mjs';
import { goToCandidates, resolveGoTo } from './go-to.mjs';
import { highlightWarnings } from './highlights.mjs';
import { withPageText } from './page-text.mjs';
import { parseProjectsYaml } from './projects-yml.mjs';
import { fetchStarLists, graphqlClient } from './star-lists.mjs';

const OWNER = 'jdlee77';
const API = 'https://api.github.com';
const SITE = `${API}/repos/${OWNER}/${OWNER}.github.io`;
const token = process.env.GITHUB_TOKEN;
const root = new URL('../', import.meta.url);
const outputFile = new URL('data/repos.json', root);

async function api(url, { allow = [], method = 'GET', body } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'portfolio-update-repos',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (response.ok || allow.includes(response.status)) return response;

  const reset = Number(response.headers.get('x-ratelimit-reset'));
  const limited = response.headers.get('x-ratelimit-remaining') === '0' && reset
    ? ` Rate limit resets at ${new Date(reset * 1000).toISOString()}.`
    : '';
  throw new Error(`GitHub API ${response.status} for ${method} ${url}.${limited}`);
}

const siteApi = (path, options) => api(`${SITE}${path}`, options);

function linkFrom(response, rel) {
  const header = response.headers.get('link') ?? '';
  return header.match(new RegExp(`<([^>]+)>;\\s*rel="${rel}"`))?.[1];
}

async function listAll(firstUrl) {
  const items = [];
  let url = firstUrl;
  while (url) {
    const response = await api(url);
    items.push(...(await response.json()));
    url = linkFrom(response, 'next');
  }
  return items;
}

async function listStars() {
  const repos = await listAll(`${API}/users/${OWNER}/starred?per_page=100`);
  return repos.filter((repo) => !repo.private).map((repo) => ({
    owner: repo.owner.login,
    name: repo.name,
    url: repo.html_url,
    description: repo.description ?? '',
    language: repo.language ?? '',
    ...websiteField(repo.homepage),
    stars: repo.stargazers_count ?? 0,
    pushed_at: repo.pushed_at ?? repo.created_at,
  }));
}

// Every commit on the default branch since then, by anyone. Whose to count is
// decided here (activity.mjs): the API's own author filter misses commits made
// with a GitHub noreply address.
async function commitsSince(name, since) {
  const url = `${API}/repos/${OWNER}/${encodeURIComponent(name)}/commits?since=${since}&per_page=100`;
  const response = await api(url, { allow: [409] }); // 409: the repo has no commits
  if (response.status === 409) return [];
  const commits = await response.json();
  const next = linkFrom(response, 'next');
  return next ? [...commits, ...(await listAll(next))] : commits;
}

const config = parseProjectsYaml(await readFile(new URL('projects.yml', root), 'utf8'));
const previous = await readFile(outputFile, 'utf8').catch((error) => {
  if (error.code === 'ENOENT') return '';
  throw error;
});
const before = previous ? JSON.parse(previous) : {};

const allRepos = await listAll(`${API}/users/${OWNER}/repos?type=owner&per_page=100`);
const own = selectRepos(allRepos, OWNER);
if (own.length === 0) throw new Error('GitHub returned no repos to show; keeping the existing data.');

let lists = before.highlights ?? [];
let stars = [];
if (token) {
  lists = await fetchStarLists(OWNER, graphqlClient(token));
  stars = await listStars();
} else {
  console.log('No GITHUB_TOKEN: keeping the Field Kit repos and Go-To already in data/repos.json.');
}

// The Checklist is read as late as possible and saved straight away, so that a
// tick made during the run is unlikely to be overwritten.
const sections = checklistSections({
  own: own.map((repo) => ({ owner: OWNER, name: repo.name })),
  lists,
  stars,
  config,
  owner: OWNER,
});
const shown = new Set([
  ...(before.units ?? []).map((unit) => repoKey({ owner: OWNER, name: unit.name })),
  ...(before.highlights ?? []).flatMap((group) => group.repos.map(repoKey)),
]);
const issue = await findChecklist(siteApi);
const ticked = resolveTicks(sections, issue && parseChecklist(issue.body), shown);
const goTo = resolveGoTo({
  stars: token ? stars : null,
  ticks: issue && parseGoToTicks(issue.body),
  current: before.go_to,
  owner: OWNER,
  now: new Date(),
});
if (token) {
  const body = renderChecklist(sections, ticked, { repos: goToCandidates(stars, OWNER), chosen: goTo });
  console.log(await saveChecklist(siteApi, issue, body));
}

const yearAgo = new Date();
yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
const since = yearAgo.toISOString();

for (const repo of own) {
  if (ticked.has(repoKey({ owner: OWNER, name: repo.name }))) {
    const commits = await commitsSince(repo.name, since);
    repo.commits_12mo = countActivity(commits, OWNER, config.activity_authors);
  }
}

const data = buildData({ repos: own, lists, stars, ticked, goTo, config, owner: OWNER });

// Field Kit names can only be checked against Lists that were really fetched.
const warnings = [
  ...configWarnings(allRepos, config, OWNER, ticked),
  ...(token ? highlightWarnings(lists, data.highlights, config, goTo) : []),
];
for (const warning of warnings) {
  console.log(`Warning: projects.yml ${warning}`);
}

const pageFile = new URL('index.html', root);
const page = await readFile(pageFile, 'utf8');
const written = withPageText(page, data.site);
if (written !== page) {
  await writeFile(pageFile, written);
  console.log('Wrote the page text into index.html.');
}

const next = `${JSON.stringify(data, null, 2)}\n`;
if (previous.replaceAll('\r\n', '\n') === next) {
  console.log(`No change: ${data.units.length} units.`);
} else {
  await mkdir(new URL('data/', root), { recursive: true });
  await writeFile(outputFile, next);
  const highlighted = data.highlights.reduce((count, group) => count + group.repos.length, 0);
  console.log(`Wrote data/repos.json: ${data.units.length} units, ${highlighted} highlights, ${data.manual.length} manual.`);
}
