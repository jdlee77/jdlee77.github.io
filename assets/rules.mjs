// Pure rules for the page; the picture capture script
// (scripts/capture-previews.mjs) shares some. The vocabulary (Demo, Preview,
// Status light) is defined in CONTEXT.md.

const DAY = 24 * 60 * 60 * 1000;
const time = (iso) => Date.parse(iso) || 0; // a missing date sorts as oldest

/** The date, or null if it is missing or unreadable, so bad data cannot stop a render. */
export function parseDate(iso) {
  const date = new Date(typeof iso === 'string' ? iso : NaN);
  return Number.isNaN(date.getTime()) ? null : date;
}

const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "today", "3 days ago", "2 months ago". */
export function relativeTime(date, now = new Date()) {
  const days = Math.max(0, Math.floor((now - date) / DAY));
  if (days < 30) return relativeFormat.format(-days, 'day');
  if (days < 365) return relativeFormat.format(-Math.floor(days / 30.44), 'month');
  return relativeFormat.format(-Math.floor(days / 365), 'year');
}

const STATUS_NAMES = { green: 'Active', yellow: 'Standby', gray: 'Dormant' };

/** The colour of a Status light. */
export function statusOf(pushedAt, now = new Date()) {
  const pushed = parseDate(pushedAt);
  if (!pushed) return 'gray';
  if (now - pushed <= 30 * DAY) return 'green';
  const yearAgo = new Date(now);
  yearAgo.setFullYear(yearAgo.getFullYear() - 1);
  return pushed >= yearAgo ? 'yellow' : 'gray';
}

/** What a Status light says: "Active · pushed 3 days ago". */
export function lightLabel(pushedAt, now = new Date()) {
  const pushed = parseDate(pushedAt);
  const when = pushed ? `pushed ${relativeTime(pushed, now)}` : 'push date unknown';
  return `${STATUS_NAMES[statusOf(pushedAt, now)]} · ${when}`;
}

/** "1 commit", "1,204 commits". */
export const countText = (count, noun) => `${count.toLocaleString('en')} ${noun}${count === 1 ? '' : 's'}`;

/**
 * The figures under the headline, each a count and what it counts, leaving out any
 * there are none of. Manual Units count as projects.
 */
export function statsParts(units, manualCount = 0) {
  const projects = units.length + manualCount;
  const commits = units.reduce((sum, unit) => sum + (unit.commits_12mo || 0), 0);
  const languages = new Set(units.map((unit) => unit.language).filter(Boolean)).size;
  return [
    [projects, 'project', ''],
    [commits, 'commit', ' in the last 12 months'],
    [languages, 'language', ''],
  ].filter(([count]) => count).map(([count, noun, rest]) => ({
    count: count.toLocaleString('en'),
    label: `${noun}${count === 1 ? '' : 's'}${rest}`,
  }));
}

/**
 * The tile wall: columns of the same items, each starting further along and
 * repeated, in whole sets, until it has at least `minTiles`.
 */
export function wallColumns(items, columnCount, minTiles) {
  if (!items.length) return [];
  const length = Math.ceil(minTiles / items.length) * items.length;
  const shift = Math.max(1, Math.round(items.length / columnCount));
  return Array.from({ length: columnCount }, (_, column) =>
    Array.from({ length }, (__, at) => items[(column * shift + at) % items.length]));
}

/** What a repo says it is: the Override blurb, else the GitHub description, else ''. */
export const descriptionOf = (repo) => repo.blurb?.trim() || repo.description?.trim() || '';

/** The key of a repo in data/previews.json. */
export const previewKey = (owner, name) => `${owner}/${name}`.toLowerCase();

/** A repo's Demo: the Override, else its GitHub website, else its GitHub Pages site. */
export const demoUrl = (repo) => repo.demo || repo.homepage || repo.pages_url || '';

/** The repos that match the search text and, if asked, have a Demo. Order is kept. */
export function filterRepos(repos, { query = '', demosOnly = false } = {}) {
  const wanted = query.trim().toLowerCase();
  return repos.filter((repo) => {
    if (demosOnly && !demoUrl(repo)) return false;
    return !wanted || [repo.name, repo.owner, repo.blurb, repo.description, repo.language, ...(repo.topics ?? [])]
      .filter(Boolean).join(' ').toLowerCase().includes(wanted);
  });
}

/** A sorted copy: "rank" keeps the order of the data file. */
export function sortRepos(repos, sort) {
  if (sort === 'stars') return [...repos].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0));
  if (sort === 'pushed') return [...repos].sort((a, b) => time(b.pushed_at) - time(a.pushed_at));
  return [...repos];
}
