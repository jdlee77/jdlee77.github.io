// Renders data/repos.json as Radar blips, the Go-To and the Gallery of Unit and
// Highlight cards, with the Previews listed in data/previews.json. Everything
// arrives already in display order (see scripts/build-data.mjs). All text is set
// as text, never as HTML.

import { demoUrl, filterRepos, previewKey, sortRepos } from './rules.mjs';

const DAY = 24 * 60 * 60 * 1000;

const STATUS = {
  green: { label: 'Active', detail: 'pushed in the last 30 days' },
  yellow: { label: 'Standby', detail: 'pushed in the last 12 months' },
  gray: { label: 'Dormant', detail: 'no push in the last 12 months' },
};

const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
const byId = (id) => document.getElementById(id);

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children.filter(Boolean));
  return node;
}

function safeUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value, document.baseURI);
    return url.protocol === 'http:' || url.protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

/** The date, or null if it is missing or unreadable, so bad data cannot stop a render. */
function parseDate(iso) {
  const date = new Date(typeof iso === 'string' ? iso : NaN);
  return Number.isNaN(date.getTime()) ? null : date;
}

function statusOf(pushedAt, now = new Date()) {
  const pushed = parseDate(pushedAt);
  if (!pushed) return 'gray';
  if (now - pushed <= 30 * DAY) return 'green';
  const yearAgo = new Date(now);
  yearAgo.setFullYear(yearAgo.getFullYear() - 1);
  return pushed >= yearAgo ? 'yellow' : 'gray';
}

function relativeTime(date, now = Date.now()) {
  const days = Math.max(0, Math.floor((now - date) / DAY));
  if (days < 30) return relativeFormat.format(-days, 'day');
  if (days < 365) return relativeFormat.format(-Math.floor(days / 30.44), 'month');
  return relativeFormat.format(-Math.floor(days / 365), 'year');
}

const commitText = (count) => `${count.toLocaleString('en')} ${count === 1 ? 'commit' : 'commits'}`;
const unitId = (unit) => `unit-${unit.name}`;

function lastPush(iso) {
  const date = parseDate(iso);
  if (!date) return 'Unknown';
  return element('time', { datetime: iso, title: dateFormat.format(date) }, relativeTime(date));
}

/* ---------- Shared pieces ---------- */

const image = (attributes) => element('img', { decoding: 'async', ...attributes });

const noteOf = (repo) => (repo.note
  ? element('p', { class: 'unit__note' },
      element('span', { class: 'unit__note-label' }, 'My note'),
      repo.note)
  : null);

const emojiOf = (repo) => repo.emoji && element('span', { class: 'unit__emoji', 'aria-hidden': 'true' }, repo.emoji);

function statusBadge(pushedAt) {
  const status = statusOf(pushedAt);
  const { label, detail } = STATUS[status];
  return element('span', { class: 'unit__status', title: detail },
    element('span', { class: `light light--${status}`, 'aria-hidden': 'true' }),
    label,
    element('span', { class: 'sr-only' }, `, ${detail}`));
}

function statList(...entries) {
  return element('dl', { class: 'unit__stats' },
    ...entries.map(([term, value]) =>
      element('div', {}, element('dt', {}, term), element('dd', {}, value))));
}

/* ---------- Manual Units ---------- */

function actionLink(href, text, name) {
  if (!safeUrl(href)) return null;
  return element('a', { href }, text, element('span', { class: 'sr-only' }, `: ${name}`));
}

function manualCard(unit, index) {
  const id = `station-${unit.id}`;
  const titleId = `${id}-title`;

  let screenshot = null;
  if (safeUrl(unit.screenshot)) {
    screenshot = image({ class: 'unit__shot', src: unit.screenshot, alt: `Screenshot of ${unit.name}`, loading: 'lazy' });
    screenshot.addEventListener('error', () => screenshot.remove());
  }

  return element('li', {},
    element('article', { class: 'unit', id, tabindex: '-1', 'aria-labelledby': titleId },
      element('div', { class: 'unit__bar' }, `Base-${String(index + 1).padStart(2, '0')}`),
      element('h3', { id: titleId, class: 'unit__title' }, emojiOf(unit), unit.name),
      screenshot,
      element('p', { class: unit.blurb ? 'unit__blurb' : 'unit__blurb unit__blurb--empty' },
        unit.blurb || 'No description on file.'),
      noteOf(unit),
      element('p', { class: 'unit__links' },
        actionLink(unit.url, 'Repo', unit.name),
        actionLink(unit.demo, 'Demo', unit.name))));
}

/* ---------- Go-To ---------- */

/** "Nov 28", with the year once it is no longer this one. */
function sinceDate(iso) {
  const date = parseDate(iso);
  if (!date) return null;
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  const text = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year }).format(date);
  return element('p', { class: 'go-to__since' },
    'Go-To since ',
    element('time', { datetime: iso, title: dateFormat.format(date) }, text));
}

// Someone else's repo that the owner has chosen on the Checklist; hidden if none.
function showGoTo(repo) {
  byId('go-to').hidden = !repo;
  if (!repo) return;
  const name = `${repo.owner}/${repo.name}`;
  byId('go-to-body').replaceChildren(...[
    element('h3', { class: 'go-to__name' },
      safeUrl(repo.url) ? element('a', { href: repo.url }, name) : name),
    element('p', { class: repo.description ? 'unit__blurb' : 'unit__blurb unit__blurb--empty' },
      repo.description || 'No description on file.'),
    noteOf(repo),
    element('div', { class: 'go-to__stats' },
      element('span', {}, element('span', { class: 'sr-only' }, 'Language: '), repo.language || 'Language not listed'),
      element('span', {},
        element('span', { 'aria-hidden': 'true' }, '★ '),
        element('span', { class: 'sr-only' }, 'GitHub stars: '),
        (repo.stars ?? 0).toLocaleString('en')),
      statusBadge(repo.pushed_at)),
    sinceDate(repo.since),
  ].filter(Boolean));
}

/* ---------- Gallery ---------- */

// "mine" holds the owner's Units; "kit" holds the Highlights, also kept grouped
// by List.
let collections = { mine: [], kit: [] };
let groups = [];
let previews = {};
const view = { tab: 'mine', demosOnly: false, query: '', sort: 'rank' };

const SORTS = {
  mine: [['rank', 'Most active'], ['pushed', 'Recently pushed']],
  kit: [['rank', 'My order'], ['stars', 'Popular'], ['pushed', 'Recently pushed']],
};
const ORDER_TEXT = {
  mine: {
    rank: 'Most active first: pinned repos, then commits in the last 12 months.',
    pushed: 'Most recently pushed first.',
  },
  kit: {
    rank: "Other people's projects I recommend, by list.",
    stars: "Other people's projects I recommend, most GitHub stars first.",
    pushed: "Other people's projects I recommend, most recently pushed first.",
  },
};

const cardId = (repo) => (repo.own ? unitId(repo) : `kit-${repo.owner}-${repo.name}`);
const blurbOf = (repo) => repo.blurb || repo.description || 'No description on file.';

/** The picture to show: the owner's own screenshot, else the Preview, if any. */
function pictureOf(repo) {
  if (safeUrl(repo.screenshot)) return { src: repo.screenshot, alt: `Screenshot of ${repo.name}` };
  const preview = previews[previewKey(repo.owner, repo.name)];
  if (!safeUrl(preview?.image)) return null;
  return { src: preview.image, alt: `${preview.shows === 'demo' ? 'Demo' : 'GitHub'} page of ${repo.name}` };
}

const avatarOf = (repo) => image({
  class: 'avatar',
  src: `https://github.com/${encodeURIComponent(repo.owner)}.png?size=64`,
  alt: '',
  width: '32',
  height: '32',
  loading: 'lazy',
});

// A Unit shows its Activity; a Highlight has none, so it shows its stars.
function measureOf(repo) {
  if (repo.own) {
    return element('span', {}, commitText(repo.commits_12mo),
      element('span', { class: 'sr-only' }, ' in the last 12 months'));
  }
  return element('span', {},
    element('span', { 'aria-hidden': 'true' }, '★ '),
    element('span', { class: 'sr-only' }, 'GitHub stars: '),
    (repo.stars ?? 0).toLocaleString('en'));
}

function lightOf(repo) {
  const status = statusOf(repo.pushed_at);
  const { label, detail } = STATUS[status];
  return element('span', { class: 'card__light', title: `${label}: ${detail}` },
    element('span', { class: `light light--${status}`, 'aria-hidden': 'true' }),
    element('span', { class: 'sr-only' }, `${label}, ${detail}. `));
}

// The card shows the picture; selecting it opens the viewer.
function galleryCard(repo, queue, heading) {
  const id = cardId(repo);
  const titleId = `${id}-title`;
  const picture = pictureOf(repo);
  const placeholder = () => element('p', { class: 'card__noshot' }, blurbOf(repo));

  let shot = placeholder();
  if (picture) {
    // Decorative here: the card is named by its title.
    const img = image({ src: picture.src, alt: '', width: '960', height: '600', loading: 'lazy' });
    img.addEventListener('error', () => img.replaceWith(placeholder()));
    shot = img;
  }

  const open = element('button', { type: 'button', class: 'card__open', 'aria-haspopup': 'dialog' },
    emojiOf(repo), repo.name);
  open.addEventListener('click', () => openViewer(queue, repo));

  const who = repo.own
    ? [repo.language || 'Language not listed', repo.pinned && 'Pinned'].filter(Boolean).join(' · ')
    : `by ${repo.owner}`;
  const demo = Boolean(safeUrl(demoUrl(repo)));

  return element('li', {},
    element('article', { class: 'card', id, tabindex: '-1', 'aria-labelledby': titleId },
      element('div', { class: 'card__shot' }, shot,
        element('span', { class: demo ? 'badge badge--demo' : 'badge' }, demo ? 'Live demo' : 'Repo')),
      element('div', { class: 'card__meta' },
        avatarOf(repo),
        element('div', { class: 'card__who' },
          element(heading, { id: titleId, class: 'card__title' }, open),
          element('p', { class: 'card__sub' }, who)),
        element('p', { class: 'card__count' }, lightOf(repo), measureOf(repo))),
      noteOf(repo)));
}

const grid = (repos, queue, heading) =>
  element('ul', { class: 'grid' }, ...repos.map((repo) => galleryCard(repo, queue, heading)));

function renderGallery() {
  const all = collections[view.tab];
  const matching = (repos) => sortRepos(filterRepos(repos, view), view.sort);
  let shown = matching(all);

  for (const button of byId('collection').children) {
    button.setAttribute('aria-pressed', String(button.dataset.tab === view.tab));
  }
  for (const button of byId('show').children) {
    button.setAttribute('aria-pressed', String((button.dataset.show === 'demos') === view.demosOnly));
  }
  byId('count-all').textContent = all.length;
  byId('count-demos').textContent = filterRepos(all, { demosOnly: true }).length;
  byId('order').textContent = ORDER_TEXT[view.tab][view.sort];

  // In the owner's order, the Field Kit is grouped under its Lists.
  if (view.tab === 'kit' && view.sort === 'rank') {
    const listed = groups.map((group) => ({ ...group, repos: matching(group.repos) }))
      .filter((group) => group.repos.length > 0);
    shown = listed.flatMap((group) => group.repos);
    byId('gallery-list').replaceChildren(...listed.map((group) => {
      const titleId = `list-${group.slug}`;
      return element('section', { class: 'kit-list', 'aria-labelledby': titleId },
        element('h3', { id: titleId }, group.name),
        group.description ? element('p', { class: 'kit-list__intro' }, group.description) : null,
        grid(group.repos, shown, 'h4'));
    }));
  } else {
    byId('gallery-list').replaceChildren(grid(shown, shown, 'h3'));
  }

  const empty = byId('empty');
  empty.textContent = all.length ? 'No matches here right now.' : 'No units reporting yet.';
  empty.hidden = shown.length > 0;
  byId('results').textContent = `${shown.length} ${shown.length === 1 ? 'repo' : 'repos'} shown`;
}

function chooseTab(tab) {
  view.tab = tab;
  view.sort = 'rank';
  byId('sort').replaceChildren(...SORTS[tab].map(([value, label]) => element('option', { value }, label)));
  renderGallery();
}

byId('collection').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) chooseTab(button.dataset.tab);
});
byId('show').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  view.demosOnly = button.dataset.show === 'demos';
  renderGallery();
});
byId('search').addEventListener('input', (event) => {
  view.query = event.target.value;
  renderGallery();
});
byId('sort').addEventListener('change', (event) => {
  view.sort = event.target.value;
  renderGallery();
});
// "/" goes to the search box, only while the focus is in the Gallery.
byId('units').addEventListener('keydown', (event) => {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest('input, select, textarea')) return;
  event.preventDefault();
  byId('search').focus();
});

/* ---------- Viewer: one repo up close ---------- */

const viewer = byId('viewer');
let viewing = { queue: [], at: 0 };

function openViewer(queue, repo) {
  viewing = { queue, at: Math.max(0, queue.indexOf(repo)) };
  drawViewer();
  viewer.showModal();
  viewer.scrollTop = 0;
}

function step(by) {
  const { length } = viewing.queue;
  viewing.at = (viewing.at + by + length) % length;
  drawViewer();
  viewer.scrollTop = 0;
}

function viewerLink(href, text, primary) {
  if (!safeUrl(href)) return null;
  const kind = primary ? 'button button--primary' : 'button';
  return element('a', { class: kind, href, target: '_blank', rel: 'noopener' },
    text,
    element('span', { 'aria-hidden': 'true' }, ' ↗'),
    element('span', { class: 'sr-only' }, ' (opens in a new tab)'));
}

function drawViewer() {
  const { queue, at } = viewing;
  const repo = queue[at];
  const demo = safeUrl(demoUrl(repo));
  const picture = pictureOf(repo);

  let shot = null;
  if (picture) {
    const img = image({ src: picture.src, alt: picture.alt, width: '960', height: '600' });
    shot = element('div', { class: 'viewer__shot' }, img);
    img.addEventListener('error', () => img.parentNode.remove());
  }
  const topics = repo.topics?.length
    ? element('ul', { class: 'unit__topics', 'aria-label': 'Topics' },
        ...repo.topics.map((topic) => element('li', {}, topic)))
    : null;

  byId('viewer-count').replaceChildren(
    `${at + 1} / ${queue.length}`,
    element('span', { class: 'sr-only' }, `: ${repo.name}`));
  byId('viewer-previous').disabled = queue.length < 2;
  byId('viewer-next').disabled = queue.length < 2;

  byId('viewer-body').replaceChildren(...[
    element('h3', { id: 'viewer-title' }, emojiOf(repo), repo.name),
    element('p', { class: 'viewer__blurb' }, blurbOf(repo)),
    element('div', { class: 'viewer__who' },
      avatarOf(repo),
      element('span', {}, repo.own ? repo.owner : `by ${repo.owner}`),
      statusBadge(repo.pushed_at),
      repo.pinned ? element('span', {}, 'Pinned') : null),
    element('p', { class: 'viewer__actions' },
      viewerLink(demo, 'Open demo', true),
      viewerLink(repo.url, 'View on GitHub', !demo)),
    noteOf(repo),
    topics,
    statList(
      ['Language', repo.language || 'Not listed'],
      ['Last push', lastPush(repo.pushed_at)],
      ...(repo.own
        ? [['Last 12 months', commitText(repo.commits_12mo)]]
        : [['GitHub stars', (repo.stars ?? 0).toLocaleString('en')], ['List', repo.list]])),
    shot,
  ].filter(Boolean));
}

byId('viewer-previous').addEventListener('click', () => step(-1));
byId('viewer-next').addEventListener('click', () => step(1));
byId('viewer-close').addEventListener('click', () => viewer.close());
// A click outside the panel lands on the dialog itself.
viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', (event) => {
  const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!by || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  step(by);
});

/** Replaces the page's own text wherever projects.yml sets something else. */
function applySiteText(site = {}) {
  for (const node of document.querySelectorAll('[data-site]')) {
    const text = site[node.dataset.site];
    if (text) node.textContent = text;
  }
}

/* ---------- Radar ---------- */

// Distances are fractions of the radar's radius.
const OUTER = 0.9;
const INNER = 0.14;
const SPACING = 0.17;
const GOLDEN_ANGLE = 137.508;

/** More Activity means closer to the center; angles only keep blips apart. */
function placeBlips(units) {
  const most = Math.max(0, ...units.map((unit) => unit.commits_12mo));
  const placed = [];
  return units.map((unit, index) => {
    const share = most ? Math.log1p(unit.commits_12mo) / Math.log1p(most) : 0;
    const radius = OUTER - share * (OUTER - INNER);
    let best;
    // Try the golden angle first, then step around the ring to the clearest spot.
    for (let step = 0; step < 36; step += 1) {
      const angle = ((index * GOLDEN_ANGLE + 40 + step * 10) * Math.PI) / 180;
      const point = { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
      point.gap = Math.min(Infinity, ...placed.map((p) => Math.hypot(p.x - point.x, p.y - point.y)));
      if (!best || point.gap > best.gap) best = point;
      if (best.gap >= SPACING) break;
    }
    placed.push(best);
    return best;
  });
}

function drawRadar(units) {
  const readout = byId('readout');
  const idle = readout.textContent;
  const points = placeBlips(units);

  byId('blips').replaceChildren(...units.map((unit, index) => {
    const status = statusOf(unit.pushed_at);
    const summary = `${unit.name}: ${commitText(unit.commits_12mo)} in the last 12 months`;
    const blip = element('a', {
      class: `blip blip--${status}`,
      href: `#${unitId(unit)}`,
      'aria-label': `${summary}, ${STATUS[status].label.toLowerCase()}`,
      title: summary,
    });
    blip.style.left = `${50 + points[index].x * 50}%`;
    blip.style.top = `${50 + points[index].y * 50}%`;
    blip.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openViewer(units, unit);
    });
    for (const type of ['pointerenter', 'focus']) {
      blip.addEventListener(type, () => { readout.textContent = summary; });
    }
    for (const type of ['pointerleave', 'blur']) {
      blip.addEventListener(type, () => { readout.textContent = idle; });
    }
    return element('li', {}, blip);
  }));
}

byId('sweep-toggle').addEventListener('click', (event) => {
  const paused = byId('radar').classList.toggle('radar--paused');
  event.currentTarget.setAttribute('aria-pressed', String(paused));
});

/* ---------- Load ---------- */

async function readJson(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

async function load() {
  const notice = byId('notice');
  try {
    const [data, pictures] = await Promise.all([
      readJson('data/repos.json'),
      // The page works without pictures: cards then show their descriptions.
      readJson('data/previews.json').catch((error) => {
        console.warn(error);
        return {};
      }),
    ]);
    const { owner, site, go_to: goTo, units, manual = [], highlights = [] } = data;

    previews = pictures;
    groups = highlights.map((list) => ({
      ...list,
      repos: list.repos.map((repo) => ({ ...repo, list: list.name })),
    }));
    collections = {
      mine: units.map((unit) => ({ ...unit, owner, own: true })),
      kit: groups.flatMap((group) => group.repos),
    };

    applySiteText(site);
    showGoTo(goTo);
    byId('manual-list').replaceChildren(...manual.map(manualCard));
    byId('station').hidden = manual.length === 0;
    byId('collection').hidden = highlights.length === 0;
    // A link to a Field Kit card opens that collection.
    const wantsKit = /^#(kit-|field-kit$)/.test(location.hash);
    chooseTab(wantsKit && highlights.length ? 'kit' : 'mine');
    byId('gallery-body').hidden = false;
    drawRadar(collections.mine);
    notice.hidden = true;

    // A link straight to a card arrives before the card exists, so go there now.
    // Setting the hash again also applies the :target highlight.
    if (location.hash) {
      // The Field Kit had its own section; old links to it lead to the Gallery.
      const hash = location.hash === '#field-kit' ? '#units' : location.hash;
      history.replaceState(null, '', location.pathname + location.search);
      location.replace(hash);
    }
  } catch (error) {
    console.error(error);
    const link = element('a', { href: 'https://github.com/jdlee77?tab=repositories' }, 'GitHub');
    notice.replaceChildren('Lost contact with the unit data. See the projects on ', link, '.');
  }
}

load();
