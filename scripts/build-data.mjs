// Pure rules for turning GitHub repos plus projects.yml into data/repos.json.
// The vocabulary (Hidden, Pinned, Override, Activity rank) is defined in CONTEXT.md.

const lower = (value) => value.toLowerCase();

/** Repos that get a Unit: public, not a fork, not the site itself, not Hidden. */
export function selectRepos(repos, config, owner) {
  const excluded = new Set([`${owner}.github.io`, ...config.hide].map(lower));
  return repos.filter((repo) => !repo.private && !repo.fork && !excluded.has(lower(repo.name)));
}

/** Activity rank: pin order, then 12-month commits, then most recent push. */
export function compareActivityRank(a, b) {
  return (
    (a.pin ?? Infinity) - (b.pin ?? Infinity) || // Infinity - Infinity is NaN, which falls through
    b.commits_12mo - a.commits_12mo ||
    Date.parse(b.pushed_at) - Date.parse(a.pushed_at) ||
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
 * @returns the contents of data/repos.json, with units in display order.
 */
export function buildData({ repos, config, owner }) {
  const pins = new Map();
  for (const name of config.pin.map(lower)) {
    if (!pins.has(name)) pins.set(name, pins.size);
  }
  const overrides = new Map(
    Object.entries(config.overrides).map(([name, fields]) => [lower(name), fields]),
  );

  const units = selectRepos(repos, config, owner)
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
      pinned: pin !== undefined,
      ...overrideFields(overrides.get(lower(repo.name)) ?? {}, `overrides.${repo.name}`),
    }));

  const manual = Object.entries(config.manual).map(([id, fields]) => ({
    id,
    name: fields.name,
    ...(fields.url ? { url: ownerLink(fields.url, `manual.${id}.url`) } : {}),
    ...overrideFields(fields, `manual.${id}`),
  }));

  return { owner, units, manual };
}

/** Names in projects.yml that match no fetched repo, most likely typos. */
export function unmatchedNames(repos, config) {
  const known = new Set(repos.map((repo) => lower(repo.name)));
  const named = [...config.hide, ...config.pin, ...Object.keys(config.overrides)];
  return [...new Set(named.filter((name) => !known.has(lower(name))))];
}
