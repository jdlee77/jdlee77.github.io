// Pure rules for turning GitHub repos plus projects.yml into data/repos.json.
// The vocabulary (Ticked, Pinned, Override, Activity rank) is defined in CONTEXT.md.

import { buildHighlights, noteAdder } from './highlights.mjs';

const lower = (value) => value.toLowerCase();

/** The owner's repos that can have a Unit: public, not a fork, not the site itself. */
export function selectRepos(repos, owner) {
  const site = lower(`${owner}.github.io`);
  return repos.filter((repo) => !repo.private && !repo.fork && lower(repo.name) !== site);
}

const time = (iso) => Date.parse(iso) || 0; // a missing date sorts as oldest

/** Activity rank: pin order, then 12-month commits, then most recent push. */
export function compareActivityRank(a, b) {
  return (
    (a.pin ?? Infinity) - (b.pin ?? Infinity) || // Infinity - Infinity is NaN, which falls through
    b.commits_12mo - a.commits_12mo ||
    time(b.pushed_at) - time(a.pushed_at) ||
    a.name.localeCompare(b.name, 'en')
  );
}

/**
 * An owner-written link: http(s), or a path on this site. Anything else (such as
 * "javascript:") is a mistake and stops the run.
 */
export function ownerLink(value, where) {
  if (!value) return '';
  if (/^https?:\/\//i.test(value) || !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return value;
  throw new Error(`projects.yml: ${where} must be an http(s) URL or a path on this site, got "${value}"`);
}

/** A repo's GitHub "website" field, which is free text and often lacks "https://". */
export function homepageLink(value) {
  const text = (value ?? '').trim();
  if (!text || /\s/.test(text)) return '';
  if (/^https?:\/\//i.test(text)) return text;
  // Another scheme ("mailto:...") is dropped; "host:8080/path" is not a scheme.
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text)) return '';
  return `https://${text.replace(/^\/+/, '')}`;
}

/** Where GitHub Pages publishes one of the owner's repos (not the site's own repo). */
const pagesUrl = (owner, name) => `https://${lower(owner)}.github.io/${name}/`;

/** The `homepage` field of someone else's repo: its website, only if it has one. */
export function websiteField(value) {
  const homepage = homepageLink(value);
  return homepage ? { homepage } : {};
}

function overrideFields(fields, where) {
  const result = {};
  if (fields.blurb) result.blurb = fields.blurb;
  if (fields.emoji) result.emoji = fields.emoji;
  if (fields.demo) result.demo = ownerLink(fields.demo, `${where}.demo`);
  if (fields.screenshot) result.screenshot = ownerLink(fields.screenshot, `${where}.screenshot`);
  return result;
}

/**
 * @param repos GitHub repo objects, each already carrying `commits_12mo`.
 * @param lists the owner's public star Lists, and `stars`, every starred repo (see highlights.mjs).
 * @param ticked keys ticked on the Checklist ("owner/name", lower case); leave out for all.
 * @param goTo the Go-To from resolveGoTo (see go-to.mjs), if there is one.
 * @returns the contents of data/repos.json, with everything in display order.
 */
export function buildData({ repos, lists = [], stars = [], ticked, goTo, config, owner }) {
  const pins = new Map();
  for (const name of config.pin.map(lower)) {
    if (!pins.has(name)) pins.set(name, pins.size);
  }
  const overrides = new Map(
    Object.entries(config.overrides).map(([name, fields]) => [lower(name), fields]),
  );

  const units = selectRepos(repos, owner)
    .filter((repo) => !ticked || ticked.has(lower(`${owner}/${repo.name}`)))
    .map((repo) => ({
      repo,
      name: repo.name,
      pushed_at: repo.pushed_at ?? repo.created_at, // the page needs a date
      commits_12mo: repo.commits_12mo,
      pin: pins.get(lower(repo.name)),
    }))
    .sort(compareActivityRank)
    .map(({ repo, pin, pushed_at }) => ({
      name: repo.name,
      url: repo.html_url,
      description: repo.description ?? '',
      topics: repo.topics ?? [],
      language: repo.language ?? '',
      stars: repo.stargazers_count ?? 0,
      pushed_at,
      commits_12mo: repo.commits_12mo,
      homepage: homepageLink(repo.homepage),
      ...(repo.has_pages ? { pages_url: pagesUrl(owner, repo.name) } : {}),
      pinned: pin !== undefined,
      ...overrideFields(overrides.get(lower(repo.name)) ?? {}, `overrides.${repo.name}`),
    }));

  const manual = Object.entries(config.manual).map(([id, fields]) => ({
    id,
    name: fields.name,
    ...(fields.url ? { url: ownerLink(fields.url, `manual.${id}.url`) } : {}),
    ...overrideFields(fields, `manual.${id}`),
  }));

  // Page text the owner has changed; the page keeps its own text for the rest.
  const site = Object.fromEntries(Object.entries(config.site).filter(([, value]) => value));
  const highlights = buildHighlights({ lists, stars, ticked, config, owner });

  return {
    owner,
    site,
    ...(goTo ? { go_to: noteAdder(config)(goTo) } : {}),
    units,
    manual,
    highlights,
  };
}

/**
 * Lines in projects.yml that will have no effect: a pin or override for a name
 * that matches no repo, or for a repo that gets no Unit.
 */
export function configWarnings(repos, config, owner, ticked) {
  const byName = new Map(repos.map((repo) => [lower(repo.name), repo]));

  const whyExcluded = (repo) => {
    if (lower(repo.name) === lower(`${owner}.github.io`)) return 'is this site\'s own repo (use "manual" instead)';
    if (repo.private) return 'is private';
    if (repo.fork) return 'is a fork';
    if (ticked && !ticked.has(lower(`${owner}/${repo.name}`))) return 'is unticked on the checklist';
    return null;
  };

  const warnings = new Set();
  const check = (section, names) => {
    for (const name of names) {
      const repo = byName.get(lower(name));
      const reason = repo ? whyExcluded(repo) : `is not one of ${owner}'s public repos`;
      if (reason) warnings.add(`"${section}" names "${name}", which ${reason}.`);
    }
  };
  check('pin', config.pin);
  check('overrides', Object.keys(config.overrides));
  return [...warnings];
}
