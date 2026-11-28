// The Checklist: an issue in this repo whose tick boxes decide which repos are
// shown (docs/adr/0010). The workflow creates it and keeps its lines up to date;
// the owner only ticks and unticks.

import { OTHER, buildHighlights } from './highlights.mjs';

export const MARKER = '<!-- portfolio-checklist -->';
export const TITLE = 'Portfolio checklist: tick the repos to show';
const BOT = 'github-actions[bot]';

export const repoKey = (repo) => `${repo.owner}/${repo.name}`.toLowerCase();

const INTRO = [
  MARKER,
  'Tick a repo to show it on [jdlee77.github.io](https://jdlee77.github.io/). Untick it to remove it. The page updates a few minutes after you tick.',
  '',
  'New repos of yours are added already ticked. New stars are added unticked, within a day. This text is rewritten when the list of repos changes; only your ticks are kept.',
];

/**
 * The checklist's headings and lines: the owner's repos by name, then everyone
 * else's grouped as the Field Kit groups them.
 *
 * @param own the owner's repos that could be shown: [{ owner, name }]
 */
export function checklistSections({ own, lists, stars, config, owner }) {
  const byName = (a, b) => repoKey(a).localeCompare(repoKey(b), 'en');
  const starred = buildHighlights({ lists, stars, config, owner }).map((group) => ({
    title: `Starred: ${group.slug === OTHER.slug ? 'not in a List' : group.name}`,
    repos: [...group.repos].sort(byName),
  }));
  return [{ title: 'My repos', repos: [...own].sort(byName), own: true }, ...starred];
}

/** @returns a Map from "owner/name" (lower case) to ticked, read from the issue text. */
export function parseChecklist(body) {
  const ticks = new Map();
  for (const line of body.split(/\r?\n/)) {
    const match = line.match(/^\s*[-*+] \[([ xX])\] .*?github\.com\/([\w.-]+)\/([\w.-]+)/);
    if (match) ticks.set(`${match[2]}/${match[3]}`.toLowerCase(), match[1] !== ' ');
  }
  return ticks;
}

/**
 * @param saved the ticks read from the issue, or null if there is no Checklist yet
 * @param shown keys of the repos on the page now
 * @returns the Set of ticked keys. A new Checklist starts as the page stands; later,
 *   a repo not yet listed is ticked only if it is the owner's.
 */
export function resolveTicks(sections, saved, shown) {
  const ticked = new Set();
  for (const { repos, own = false } of sections) {
    for (const repo of repos) {
      const key = repoKey(repo);
      if (saved ? (saved.get(key) ?? own) : shown.has(key)) ticked.add(key);
    }
  }
  return ticked;
}

export function renderChecklist(sections, ticked) {
  const lines = [...INTRO];
  for (const { title, repos, own } of sections) {
    if (repos.length === 0) continue;
    // A List name must not notify anyone who happens to share it with a username.
    lines.push('', `## ${title.replaceAll('@', '@​')}`, '');
    for (const repo of repos) {
      const label = own ? repo.name : `${repo.owner}/${repo.name}`;
      const box = ticked.has(repoKey(repo)) ? 'x' : ' ';
      lines.push(`- [${box}] [${label}](https://github.com/${repo.owner}/${repo.name})`);
    }
  }
  return `${lines.join('\n')}\n`;
}

/**
 * The Checklist issue, or null. Anyone can open an issue in a public repo, so only
 * one the workflow itself created counts.
 *
 * @param request (path, options) => Response, for this repo's API
 */
export async function findChecklist(request) {
  const query = `creator=${encodeURIComponent(BOT)}&state=all&sort=created&direction=asc&per_page=100`;
  const issues = await (await request(`/issues?${query}`)).json();
  const found = issues.filter((issue) =>
    !issue.pull_request && issue.user?.login === BOT && issue.body?.includes(MARKER));
  return found.find((issue) => issue.state === 'open') ?? found.at(-1) ?? null;
}

/** Creates the issue, or rewrites it if its lines have changed. @returns what it did. */
export async function saveChecklist(request, issue, body) {
  const plain = (text) => text.replaceAll('\r\n', '\n').trim();
  if (!issue) {
    const response = await request('/issues', { method: 'POST', body: { title: TITLE, body } });
    return `Created the checklist: ${(await response.json()).html_url}`;
  }
  if (plain(issue.body) === plain(body)) return `Checklist unchanged: ${issue.html_url}`;
  await request(`/issues/${issue.number}`, { method: 'PATCH', body: { body } });
  return `Updated the checklist: ${issue.html_url}`;
}
