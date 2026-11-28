// Pure rules for the Go-To: which starred repo the owner has chosen on the
// Checklist as the one they reach for now (docs/adr/0011). The vocabulary is
// defined in CONTEXT.md.

import { repoKey } from './checklist.mjs';

/**
 * Every repo that can be the Go-To: someone else's, among the owner's stars, once
 * each, by name. This is also the order of the Checklist's Go-To section.
 */
export function goToCandidates(stars, owner) {
  const seen = new Set();
  return stars
    .filter((repo) => {
      const key = repoKey(repo);
      if (repo.owner.toLowerCase() === owner.toLowerCase() || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => repoKey(a).localeCompare(repoKey(b), 'en'));
}

/**
 * A tick on a repo other than the current Go-To is the newer choice, so it wins;
 * of several, the first in the section. Unticking the Go-To clears it, as does its
 * leaving the stars (unstarred, deleted, made private or renamed).
 *
 * @param stars every starred public repo, or null if stars were not fetched
 * @param ticks keys ticked in the Checklist's Go-To section, in section order, or
 *   null if there is no such section to read
 * @param current the Go-To in the last data file, if any
 * @returns the Go-To with `since`, the time its tick was first seen, or null
 */
export function resolveGoTo({ stars, ticks = null, current, owner, now }) {
  if (!stars) return current ?? null;
  const candidates = new Map(goToCandidates(stars, owner).map((repo) => [repoKey(repo), repo]));
  const currentKey = current ? repoKey(current) : undefined;

  let chosen = currentKey;
  if (ticks) {
    const ticked = ticks.filter((key) => candidates.has(key));
    chosen = ticked.find((key) => key !== currentKey) ?? ticked[0];
  }

  const repo = candidates.get(chosen);
  if (!repo) return null;
  return { ...repo, since: (chosen === currentKey && current.since) || now.toISOString() };
}
