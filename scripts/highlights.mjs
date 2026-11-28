// Pure rules for the Field Kit: which starred repos become Highlights, how they
// are grouped and in what order. The vocabulary (List, Highlight, Note) is
// defined in CONTEXT.md.

const lower = (value) => value.toLowerCase();
const time = (iso) => Date.parse(iso) || 0; // a missing date sorts as oldest
const repoKey = (repo) => lower(`${repo.owner}/${repo.name}`);

/** The group for starred repos that are in no List. */
export const OTHER = { name: 'Other finds', slug: '_other' };

/** True if one of the names is the List's name or its URL slug. */
const isNamed = (list, name) => lower(name) === lower(list.name) || lower(name) === lower(list.slug);

/** @returns a function giving a repo the Note projects.yml has for it now, if any. */
export function noteAdder(config) {
  const notes = new Map(Object.entries(config.notes).map(([key, note]) => [lower(key), note]));
  // A Note already on the repo is from an earlier run, so it is dropped first.
  return ({ note, ...repo }) => {
    const written = notes.get(repoKey(repo));
    return written ? { ...repo, note: written } : repo;
  };
}

/**
 * @param lists the owner's public Lists:
 *   [{ name, slug, description, repos: [{ owner, name, url, description, language, stars, pushed_at }] }]
 * @param stars every starred repo, in the same shape as a List's repos
 * @param ticked keys ("owner/name", lower case) to include; leave out for all
 * @returns groups in display order, with Notes attached. The owner's own repos,
 *   repeats and empty groups are left out.
 */
export function buildHighlights({ lists, stars = [], ticked, config, owner }) {
  const withNote = noteAdder(config);
  const position = (list) => {
    const index = config.list_order.findIndex((name) => isNamed(list, name));
    return index === -1 ? Infinity : index;
  };
  const seen = new Set(); // a repo appears once, in the first group that has it

  const take = (repos) => repos
    .filter((repo) => {
      const key = repoKey(repo);
      if (lower(repo.owner) === lower(owner) || seen.has(key) || (ticked && !ticked.has(key))) return false;
      seen.add(key);
      return true;
    })
    .map(withNote)
    .sort((a, b) =>
      Boolean(b.note) - Boolean(a.note) ||
      time(b.pushed_at) - time(a.pushed_at) ||
      repoKey(a).localeCompare(repoKey(b), 'en'));

  const named = lists
    .filter((list) => list.slug !== OTHER.slug)
    .sort((a, b) =>
      position(a) - position(b) || // Infinity - Infinity is NaN, which falls through
      a.name.localeCompare(b.name, 'en'))
    .map((list) => ({
      name: list.name,
      slug: list.slug,
      description: list.description ?? '',
      repos: take(list.repos),
    }));

  // Earlier output passed back in already has an "Other finds" group.
  const loose = lists.filter((list) => list.slug === OTHER.slug).flatMap((list) => list.repos);
  const other = { ...OTHER, description: '', repos: take([...loose, ...stars]) };

  return [...named, other].filter((group) => group.repos.length > 0);
}

/** Field Kit lines in projects.yml that will have no effect. A Note also shows on the Go-To. */
export function highlightWarnings(lists, highlights, config, goTo = null) {
  const warnings = [];
  for (const name of config.list_order) {
    if (!lists.some((list) => isNamed(list, name))) {
      warnings.push(`"list_order" names "${name}", which is not one of your public Lists.`);
    }
  }
  const shown = new Set(highlights.flatMap((list) => list.repos.map(repoKey)));
  if (goTo) shown.add(repoKey(goTo));
  for (const key of Object.keys(config.notes)) {
    if (!shown.has(lower(key))) {
      warnings.push(`"notes" names "${key}", which is not shown. Tick it on the checklist.`);
    }
  }
  return warnings;
}
