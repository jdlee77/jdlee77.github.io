// Pure rules for the Field Kit: which starred Lists and repos become Highlights,
// in what order. The vocabulary (List, Highlight, Note) is defined in CONTEXT.md.

const lower = (value) => value.toLowerCase();
const time = (iso) => Date.parse(iso) || 0; // a missing date sorts as oldest
const repoKey = (repo) => lower(`${repo.owner}/${repo.name}`);

/** True if one of the names is the List's name or its URL slug. */
const isNamed = (list, name) => lower(name) === lower(list.name) || lower(name) === lower(list.slug);

/**
 * @param lists the owner's public Lists:
 *   [{ name, slug, description, repos: [{ owner, name, url, description, language, stars, pushed_at }] }]
 * @returns the same shape in display order, with Notes attached. Hidden Lists,
 *   the owner's own repos, repeats and empty Lists are left out.
 */
export function buildHighlights({ lists, config, owner }) {
  const notes = new Map(Object.entries(config.notes).map(([key, note]) => [lower(key), note]));
  const position = (list) => {
    const index = config.list_order.findIndex((name) => isNamed(list, name));
    return index === -1 ? Infinity : index;
  };
  const seen = new Set(); // a repo in two Lists appears in the first one only

  return lists
    .filter((list) => !config.hide_lists.some((name) => isNamed(list, name)))
    .sort((a, b) =>
      position(a) - position(b) || // Infinity - Infinity is NaN, which falls through
      a.name.localeCompare(b.name, 'en'))
    .map((list) => ({
      name: list.name,
      slug: list.slug,
      description: list.description ?? '',
      repos: list.repos
        .filter((repo) => {
          if (lower(repo.owner) === lower(owner) || seen.has(repoKey(repo))) return false;
          seen.add(repoKey(repo));
          return true;
        })
        .map(({ note, ...repo }) => {
          const written = notes.get(repoKey(repo));
          return written ? { ...repo, note: written } : repo;
        })
        .sort((a, b) =>
          Boolean(b.note) - Boolean(a.note) ||
          time(b.pushed_at) - time(a.pushed_at) ||
          repoKey(a).localeCompare(repoKey(b), 'en')),
    }))
    .filter((list) => list.repos.length > 0);
}

/** Field Kit lines in projects.yml that will have no effect. */
export function highlightWarnings(lists, highlights, config) {
  const warnings = [];
  for (const section of ['list_order', 'hide_lists']) {
    for (const name of config[section]) {
      if (!lists.some((list) => isNamed(list, name))) {
        warnings.push(`"${section}" names "${name}", which is not one of your public Lists.`);
      }
    }
  }
  const shown = new Set(highlights.flatMap((list) => list.repos.map(repoKey)));
  for (const key of Object.keys(config.notes)) {
    if (!shown.has(lower(key))) {
      warnings.push(`"notes" names "${key}", which is not shown. Add it to a List that is not hidden.`);
    }
  }
  return warnings;
}
