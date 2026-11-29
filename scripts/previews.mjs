// Pure rules for Previews: which repos need a new picture, and which pictures to
// drop. The browser work is in capture-previews.mjs.

import { demoUrl, previewKey } from '../assets/rules.mjs';

const DAY = 24 * 60 * 60 * 1000;
/** A picture of a repo pushed since it was taken is retaken once it is this old. */
export const PUSHED_AGE = 7 * DAY;
/** Any picture is retaken once it is this old. */
export const MAX_AGE = 30 * DAY;

const SAFE_NAME = /^[a-z0-9_.-]+$/;

/**
 * The picture each shown repo should have. A repo with an Override screenshot
 * needs none.
 * @param data the contents of data/repos.json
 * @param site the site's address, which a Demo written as a path is relative to
 * @returns [{ key, file, demo, page, pushed_at, readme? }], where `demo` is '' if
 *   there is no usable Demo, `page` is the repo's GitHub page, and `readme` asks
 *   for a picture from its README ahead of that page.
 */
export function previewTargets(data, site) {
  const repos = [
    ...(data.units ?? []).map((unit) => ({ ...unit, owner: data.owner })),
    ...(data.highlights ?? []).flatMap((group) => group.repos),
    // The Go-To need not be a Highlight. Listed last, it wins if it is one.
    ...(data.go_to ? [{ ...data.go_to, readme: true }] : []),
  ];
  const targets = new Map();
  for (const repo of repos) {
    if (repo.screenshot) continue;
    const key = previewKey(repo.owner, repo.name);
    const [owner, name] = [repo.owner, repo.name].map((part) => String(part).toLowerCase());
    if (!SAFE_NAME.test(owner) || !SAFE_NAME.test(name)) continue; // it becomes a file name
    const demo = webAddress(demoUrl(repo), site);
    const page = webAddress(repo.url, site);
    if (!page) continue;
    targets.set(key, {
      key,
      file: `assets/previews/${owner}--${name}.jpg`,
      demo,
      page,
      pushed_at: repo.pushed_at,
      ...(repo.readme ? { readme: true } : {}),
    });
  }
  return [...targets.values()];
}

function webAddress(value, base) {
  if (!value) return '';
  try {
    const url = new URL(value, base);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

/** What a target's picture should be of, as recorded beside the picture. */
export const wantedBy = (target) =>
  target.demo || (target.readme ? `${target.page}#readme` : target.page);

/**
 * @param entry the repo's current entry in data/previews.json, if any
 * @param exists whether its picture file is there
 */
export function needsCapture(target, entry, { exists, now, force = false }) {
  if (force || !entry || !exists) return true;
  // The Demo was added, changed or removed, or the repo became or ceased to be the Go-To.
  if (entry.wanted !== wantedBy(target)) return true;
  const age = now - Date.parse(entry.taken_at);
  if (!(age < MAX_AGE)) return true; // also true if the date is unreadable
  return entry.pushed_at !== target.pushed_at && age >= PUSHED_AGE;
}
