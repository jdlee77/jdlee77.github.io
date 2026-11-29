// Pure rules for the Gallery, shared by the page and the picture capture script
// (scripts/capture-previews.mjs). The vocabulary (Demo, Preview, Highlight) is
// defined in CONTEXT.md.

const time = (iso) => Date.parse(iso) || 0; // a missing date sorts as oldest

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
