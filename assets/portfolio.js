// Renders data/repos.json as the tile wall, the Go-To card and the grid of Unit
// and Highlight cards, with the Previews listed in data/previews.json. Everything
// arrives already in display order (see scripts/build-data.mjs). All text is set
// as text, never as HTML.

import {
  countText, demoUrl, descriptionOf, filterRepos, lightLabel, parseDate, previewKey,
  relativeTime, sortRepos, statsParts, statusOf, wallColumns,
} from './rules.mjs';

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

const commitText = (count) => countText(count, 'commit');
const unitId = (unit) => `unit-${unit.name}`;

/* ---------- Shared pieces ---------- */

const image = (attributes) => element('img', { decoding: 'async', ...attributes });

// Nothing at all for a repo without a description.
const descriptionLine = (repo, className) => {
  const text = descriptionOf(repo);
  return text ? element('p', { class: className }, text) : null;
};

const noteOf = (repo) => (repo.note
  ? element('p', { class: 'unit__note' },
      element('span', { class: 'unit__note-label' }, 'My note'),
      repo.note)
  : null);

const emojiOf = (repo) => repo.emoji && element('span', { class: 'unit__emoji', 'aria-hidden': 'true' }, repo.emoji);

const light = (pushedAt) =>
  element('span', { class: `light light--${statusOf(pushedAt)}`, 'aria-hidden': 'true' });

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

function manualCard(unit) {
  const id = `station-${unit.id}`;
  const titleId = `${id}-title`;

  let screenshot = null;
  if (safeUrl(unit.screenshot)) {
    screenshot = image({ class: 'unit__shot', src: unit.screenshot, alt: `Screenshot of ${unit.name}`, loading: 'lazy' });
    screenshot.addEventListener('error', () => screenshot.remove());
  }

  return element('li', {},
    element('article', { class: 'unit', id, tabindex: '-1', 'aria-labelledby': titleId },
      element('h3', { id: titleId, class: 'unit__title' }, emojiOf(unit), unit.name),
      screenshot,
      descriptionLine(unit, 'unit__blurb'),
      noteOf(unit),
      element('p', { class: 'unit__links' },
        actionLink(unit.url, 'Repo', unit.name),
        actionLink(unit.demo, 'Demo', unit.name))));
}

/* ---------- Go-To ---------- */

/** "since Nov 28", with the year once it is no longer this one. */
function sinceDate(iso) {
  const date = parseDate(iso);
  if (!date) return null;
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  const text = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year }).format(date);
  return element('p', { class: 'go-to__since' },
    'since ',
    element('time', { datetime: iso, title: dateFormat.format(date) }, text));
}

function goToShot(repo) {
  const picture = pictureOf(repo);
  if (!picture) return null;
  const img = image({ src: picture.src, alt: '', width: '960', height: '600' });
  const shot = element('div', { class: 'go-to__shot' }, img);
  img.addEventListener('error', () => shot.remove());
  return shot;
}

// Someone else's repo that the owner has chosen on the Checklist; hidden if none.
function showGoTo(repo) {
  byId('go-to').hidden = !repo;
  if (!repo) return;
  const name = `${repo.owner}/${repo.name}`;
  const demo = safeUrl(demoUrl(repo));
  const url = safeUrl(repo.url);
  // Plain links rather than buttons, which would draw the eye from the projects.
  const link = (href, text) => (href
    ? element('a', { href }, text, element('span', { class: 'sr-only' }, `: ${name}`))
    : null);

  const shot = goToShot(repo);
  if (shot) byId('go-to').prepend(shot);
  const since = sinceDate(repo.since);
  if (since) byId('go-to-title').after(since);
  byId('go-to-body').append(...[
    element('p', { class: 'go-to__name' },
      element('span', { class: 'go-to__owner' }, `${repo.owner}/`), repo.name),
    descriptionLine(repo, 'go-to__blurb'),
    noteOf(repo),
    element('p', { class: 'go-to__facts' },
      element('span', { class: 'go-to__status' }, light(repo.pushed_at), lightLabel(repo.pushed_at)),
      repo.language ? element('span', {}, repo.language) : null,
      element('span', {},
        element('span', { 'aria-hidden': 'true' }, '★ '),
        element('span', { class: 'sr-only' }, 'GitHub stars: '),
        (repo.stars ?? 0).toLocaleString('en'))),
    element('p', { class: 'go-to__links' },
      link(demo, 'Open demo'),
      link(url, 'View on GitHub')),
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

/** The picture to show: the owner's own screenshot, else the Preview, if any. */
function pictureOf(repo) {
  if (safeUrl(repo.screenshot)) return { src: repo.screenshot, alt: `Screenshot of ${repo.name}` };
  const preview = previews[previewKey(repo.owner, repo.name)];
  if (!safeUrl(preview?.image)) return null;
  const subject = { demo: 'Demo page', readme: 'Picture from the README' }[preview.shows] ?? 'GitHub page';
  return { src: preview.image, alt: `${subject} of ${repo.name}` };
}

function avatarOf(repo) {
  const avatar = image({
    class: 'avatar',
    src: `https://github.com/${encodeURIComponent(repo.owner)}.png?size=64`,
    alt: '',
    width: '32',
    height: '32',
    loading: 'lazy',
  });
  // Better none than the browser's sign for a broken picture.
  avatar.addEventListener('error', () => avatar.remove());
  return avatar;
}

// A Unit shows its Activity, or with no commits to show, its last push; a
// Highlight has no Activity, so it shows its stars.
function measureOf(repo) {
  if (repo.own && !repo.commits_12mo) {
    const date = parseDate(repo.pushed_at);
    return date ? element('span', {}, `pushed ${relativeTime(date)}`) : null;
  }
  if (repo.own) {
    return element('span', {}, commitText(repo.commits_12mo),
      element('span', { class: 'sr-only' }, ' in the last 12 months'));
  }
  return element('span', {},
    element('span', { 'aria-hidden': 'true' }, '★ '),
    element('span', { class: 'sr-only' }, 'GitHub stars: '),
    (repo.stars ?? 0).toLocaleString('en'));
}

// Above the card's button, so that its tooltip can be read.
function lightOf(repo) {
  const label = lightLabel(repo.pushed_at);
  return element('span', { class: 'card__light', role: 'img', 'aria-label': label, title: label },
    light(repo.pushed_at));
}

// The card shows the picture; selecting it opens the lightbox.
function galleryCard(repo, queue, heading) {
  const id = cardId(repo);
  const titleId = `${id}-title`;
  const picture = pictureOf(repo);
  // Stands in for a missing picture, with the description if there is one. The
  // card also holds that as text, so this copy is not read out as well.
  const placeholder = () => element('p', { class: 'card__noshot', 'aria-hidden': 'true' }, descriptionOf(repo));

  let shot = placeholder();
  if (picture) {
    // Decorative here: the card is named by its title.
    const img = image({ src: picture.src, alt: '', width: '960', height: '600', loading: 'lazy' });
    img.addEventListener('error', () => img.replaceWith(placeholder()));
    shot = img;
  }

  const open = element('button', { type: 'button', class: 'card__open', 'aria-haspopup': 'dialog' },
    emojiOf(repo), repo.name);
  open.addEventListener('click', (event) => openViewer(queue, repo, open, event));
  const status = lightOf(repo);
  status.addEventListener('click', (event) => openViewer(queue, repo, open, event));

  const who = repo.own
    ? [repo.language || 'Language not listed', repo.pinned && 'Pinned'].filter(Boolean).join(' · ')
    : `by ${repo.owner}`;
  const demo = Boolean(safeUrl(demoUrl(repo)));

  const card = element('article', { class: 'card', id, tabindex: '-1', 'aria-labelledby': titleId },
    element('div', { class: 'card__shot' }, shot,
      demo ? element('span', { class: 'badge' }, 'Live demo') : null),
    element('div', { class: 'card__meta' },
      repo.own ? null : avatarOf(repo), // the owner's own would be the same on every card
      element('div', { class: 'card__who' },
        element(heading, { id: titleId, class: 'card__title' }, open),
        element('p', { class: 'card__sub' }, who)),
      element('p', { class: 'card__count' }, status, measureOf(repo))),
    noteOf(repo));
  openers.set(card, (event) => openViewer(queue, repo, open, event));
  addPeek(card, open, repo);
  return element('li', {}, card);
}

const grid = (repos, queue, heading) =>
  element('ul', { class: 'grid' }, ...repos.map((repo) => galleryCard(repo, queue, heading)));

function renderGallery() {
  hidePeek(); // its card is about to be replaced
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
  empty.textContent = all.length ? 'No matching repos.' : 'No projects to show yet.';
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
  if (button && button.dataset.tab !== view.tab) chooseTab(button.dataset.tab);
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

/* ---------- Description window ---------- */

// A small window holding a repo's description, up while the pointer or the
// keyboard focus is on its card or wall tile. One element serves them all.
const PEEK_DELAY = 250; // so that passing over the pictures opens nothing
const PEEK_WARM = 400; // moving on this soon after one closes, the next opens at once
let peekTimer;
let peekClosedAt = -Infinity;
let shownOn = null; // the card or tile the window is up on
let dismissedOn = null; // closed with Esc while the pointer was still there
let focused = null; // the card or tile the keyboard is on, until Esc
const openers = new WeakMap(); // what a click on the window does, for each

const unmarkTile = () => document.querySelector('.tile--peeking')?.classList.remove('tile--peeking');
const releaseColumn = (node) => node.closest('.wall__column')?.classList.remove('wall__column--held');

function hidePeek() {
  clearTimeout(peekTimer);
  if (!byId('peek').hidden) peekClosedAt = performance.now();
  byId('peek').hidden = true;
  // From the window past its tile, the pointer never reports leaving the tile. If
  // it is over the tile after all, the tile holds its column again as this goes.
  if (shownOn && !shownOn.matches(':hover')) releaseColumn(shownOn);
  shownOn = null;
  unmarkTile();
}

// A card or tile and its window count as one place, which the pointer has left.
function pointerGone(node) {
  releaseColumn(node);
  if (dismissedOn === node) dismissedOn = null;
  hidePeek();
  // A passing pointer must not take away the keyboard's window.
  if (focused?.node.isConnected) openPeek(focused.node, focused.repo, 0);
}

function openForFocus(node, repo) {
  focused = { node, repo };
  openPeek(node, repo, 0);
}

function leaveFocus() {
  focused = null;
  hidePeek();
}

const CARD_INSET = 12; // from a card's left edge
const BADGE_ROOM = 44; // from its top, clear of the "Live demo" badge

// The part of a wall tile inside the wall.
function inWall(tile) {
  const box = tile.getBoundingClientRect();
  const wall = byId('wall').getBoundingClientRect();
  const left = Math.max(box.left, wall.left);
  const top = Math.max(box.top, wall.top);
  return {
    wall,
    left,
    top,
    width: Math.min(box.right, wall.right) - left,
    height: Math.min(box.bottom, wall.bottom) - top,
  };
}

// The wall fades out at its top and bottom, and on wide screens a shade covers its
// left (portfolio.css). A tile centered this far into either can hardly be seen.
const FADE_TOP = 0.15; // of the wall's height
const FADE_BOTTOM = 0.18;

function isFaded(tile) {
  const { wall, top, height } = inWall(tile);
  const middle = top + height / 2;
  return middle < wall.top + wall.height * FADE_TOP || middle > wall.bottom - wall.height * FADE_BOTTOM;
}
const SHADED = 0.4; // of the hero's width, from the left

function isShaded(tile) {
  const hero = byId('hero');
  if (getComputedStyle(hero, '::before').content === 'none') return false;
  const box = tile.getBoundingClientRect();
  const area = hero.getBoundingClientRect();
  return box.left + box.width / 2 < area.left + area.width * SHADED;
}

const LEAST_TILE = 24; // pixels of a tile that must be on the screen

const offScreen = (tile) => {
  const box = tile.getBoundingClientRect();
  return Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0) < LEAST_TILE;
};

// In the top half of the card or tile, as wide as its text up to a limit. On a
// card it starts under the badge and needs no name, which the card shows. It
// never leaves its card: if too little of the card is on the screen to hold it,
// there is no window. A tile is small, so its window is centered on the part in
// view, may be wider than it, and is named. It sits outside the wall and the
// cards, so neither of them cuts it off.
function showPeek(node, repo) {
  const onTile = node.classList.contains('tile');
  if (onTile && (isShaded(node) || isFaded(node) || offScreen(node))) return;
  const peek = byId('peek');
  peek.classList.toggle('peek--card', !onTile);
  byId('peek-bar').replaceChildren(light(repo.pushed_at), repo.name);
  byId('peek-text').textContent = descriptionOf(repo);

  const gap = 8;
  const box = onTile ? inWall(node) : node.getBoundingClientRect();
  peek.style.maxWidth = onTile
    ? 'min(18rem, 100% - 1rem)'
    : `min(22rem, ${box.width - 2 * CARD_INSET}px)`;
  peek.hidden = false;
  unmarkTile();
  if (onTile) node.classList.add('tile--peeking'); // its own name tag would stick out
  shownOn = node;
  const { offsetWidth: width, offsetHeight: height } = peek;
  const { clientWidth, clientHeight } = document.documentElement;
  const wantedLeft = onTile ? box.left + (box.width - width) / 2 : box.left + CARD_INSET;
  const left = Math.max(gap, Math.min(wantedLeft, clientWidth - width - gap));
  // On a tile, centered in the top half, or from the top if too tall for that, and
  // kept on the screen. On a card, kept on the part of the card that is on it.
  const wanted = box.top + (onTile ? Math.max(gap, (box.height / 2 - height) / 2) : BADGE_ROOM);
  const first = onTile ? gap : Math.max(box.top + gap, gap);
  const last = onTile ? clientHeight - height - gap : Math.min(box.bottom, clientHeight) - height - gap;
  if (!onTile && last < first) {
    hidePeek();
    return;
  }
  const top = Math.max(first, Math.min(wanted, last));
  // Placed on the page, not the screen, so that it scrolls along with its card.
  peek.style.left = `${left + window.scrollX}px`;
  peek.style.top = `${top + window.scrollY}px`;
}

function openPeek(node, repo, delay) {
  clearTimeout(peekTimer);
  peekTimer = setTimeout(showPeek, delay, node, repo);
}

// A touch screen has no hover: there a tap opens the lightbox, which has the text.
function peekAtPointer(node, repo) {
  node.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    if (shownOn === node || dismissedOn === node) return; // back from its window, or closed by Esc
    const warm = performance.now() - peekClosedAt < PEEK_WARM;
    openPeek(node, repo, warm ? 0 : PEEK_DELAY);
  });
  node.addEventListener('pointerleave', (event) => {
    if (!byId('peek').contains(event.relatedTarget)) pointerGone(node);
  });
}

byId('peek').addEventListener('pointerleave', (event) => {
  if (shownOn && !shownOn.contains(event.relatedTarget)) pointerGone(shownOn);
});
// The window may reach past its card or tile, so a click on it opens that repo,
// not whatever lies underneath.
byId('peek').addEventListener('click', (event) => openers.get(shownOn)?.(event));

function addPeek(card, button, repo) {
  const text = descriptionOf(repo);
  if (!text) return;
  const id = `${cardId(repo)}-description`;
  card.append(element('p', { id, class: 'sr-only' }, text));
  button.setAttribute('aria-describedby', id);

  peekAtPointer(card, repo);
  button.addEventListener('focus', () => {
    if (!button.matches(':focus-visible')) return;
    // The window is placed by where the card is, so a smooth scroll to it is cut short.
    card.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    openForFocus(card, repo);
  });
  button.addEventListener('blur', leaveFocus);
}

// Every wall tile opens the window under the pointer, copies too, since they look
// alike. Only a named tile, the one assistive technology and the keyboard meet,
// carries the description.
function addTilePeek(tile, repo, copy) {
  const text = descriptionOf(repo);
  if (!text) return;
  peekAtPointer(tile, repo);
  if (copy) return;
  const id = `wall-${repo.name}-description`;
  tile.append(element('span', { id, hidden: '' }, text));
  tile.setAttribute('aria-describedby', id);
  // The window opens after the wall has brought the tile into view (see below).
  tile.addEventListener('focus', () => {
    if (tile.matches(':focus-visible')) openForFocus(tile, repo);
  });
  tile.addEventListener('blur', leaveFocus);
}

// The column under the pointer stands still, so that its window stays on its tile.
function holdColumn(tile) {
  tile.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') tile.closest('.wall__column').classList.add('wall__column--held');
  });
  tile.addEventListener('pointerleave', (event) => {
    if (!byId('peek').contains(event.relatedTarget)) releaseColumn(tile);
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  focused = null; // dismissed: a passing pointer does not bring it back
  if (!shownOn) return;
  const node = shownOn;
  if (node.matches(':hover') || byId('peek').matches(':hover')) dismissedOn = node;
  hidePeek();
});
window.addEventListener('resize', hidePeek);

/* ---------- Tile wall ---------- */

const WALL_COLUMNS = 7; // narrower screens show fewer (portfolio.css)
const TILES_PER_SET = 8; // enough to fill a column from top to bottom
const SECONDS_PER_TILE = 8; // columns differ a little, so they never march in step

// A tile is a copy of a card below. The first of each can be reached by keyboard
// and is named; the others are hidden from assistive technology.
function wallTile(repo, copy) {
  const tile = element('button', {
    type: 'button',
    class: 'tile',
    ...(copy
      ? { tabindex: '-1', 'aria-hidden': 'true' }
      : { 'aria-label': repo.name, 'aria-haspopup': 'dialog' }),
  });
  const img = image({ src: pictureOf(repo).src, alt: '', width: '960', height: '600', draggable: 'false' });
  img.addEventListener('error', () => {
    img.remove();
    tile.classList.add('tile--blank');
  });
  tile.append(img, element('span', { class: 'tile__name', 'aria-hidden': 'true' }, repo.name));
  tile.addEventListener('click', (event) => openViewer(collections.mine, repo, tile, event));
  openers.set(tile, (event) => openViewer(collections.mine, repo, tile, event));
  holdColumn(tile);
  addTilePeek(tile, repo, copy);
  return tile;
}

// Each column is two identical sets, so that sliding by one set loops unseen.
// The second set of the first column holds the named tiles: portfolio.css puts
// that column where the headline never covers it, and a whole set stands above.
function buildWall() {
  const pictured = collections.mine.filter(pictureOf);
  const columns = wallColumns(pictured, WALL_COLUMNS, TILES_PER_SET);

  const stage = element('div', { class: 'wall__stage' }, ...columns.map((repos, column) => {
    const set = (named) => element('div', { class: 'wall__set' },
      ...repos.map((repo, at) => wallTile(repo, !(named && repos.indexOf(repo) === at))));
    const track = element('div', { class: 'wall__track' }, set(false), set(column === 0));
    track.style.animationDuration = `${repos.length * (SECONDS_PER_TILE + (column % 3))}s`;
    return element('div', { class: 'wall__column' }, track);
  }));
  byId('wall').replaceChildren(...(columns.length ? [stage] : []));

  byId('hero').classList.toggle('hero--bare', columns.length === 0);
  byId('wall-toggle').hidden = columns.length === 0;
}

// A tile reached by keyboard may have drifted out of sight, so its column, which
// is paused while the wall has the focus, is shifted to bring it to the middle.
byId('wall').addEventListener('focusin', (event) => {
  const tile = event.target;
  if (!tile.matches(':focus-visible')) return;
  const wall = byId('wall').getBoundingClientRect();
  const box = tile.getBoundingClientRect();
  const shift = wall.top + (wall.height - box.height) / 2 - box.top;
  tile.closest('.wall__track').style.translate = `0 ${shift}px`;
  // The browser has already scrolled to where the tile was.
  tile.scrollIntoView({ block: 'center', behavior: 'instant' });
});
byId('wall').addEventListener('focusout', (event) => {
  event.target.closest('.wall__track').style.translate = '';
});

byId('wall-toggle').addEventListener('click', (event) => {
  const paused = byId('hero').classList.toggle('hero--paused');
  event.currentTarget.setAttribute('aria-pressed', String(paused));
});

/* ---------- Lightbox: one repo up close ---------- */

const viewer = byId('viewer');
let viewing = { queue: [], at: 0 };
let opener = null;

// The focus returns to what opened the lightbox only if the keyboard did. After
// a click or tap it would draw a ring there and hold the wall still, so it is
// dropped before opening, which also stops the browser putting it back.
function openViewer(queue, repo, from, event) {
  hidePeek();
  const byPointer = event.detail > 0; // a click made by the keyboard counts none
  if (byPointer) document.activeElement?.blur();
  opener = byPointer ? null : from;
  viewing = { queue, at: Math.max(0, queue.indexOf(repo)) };
  byId('viewer-body').classList.remove('viewer__body--stepped');
  drawViewer();
  viewer.showModal();
  if (byPointer) viewer.focus(); // else the Close button keeps the focus and its ring
  viewer.scrollTop = 0;
}

function step(by) {
  const { length } = viewing.queue;
  viewing.at = (viewing.at + by + length) % length;
  // A focused link is about to be replaced. Focus left on the body would stop the
  // arrow keys, so it goes to the same link of the next repo, or the lightbox.
  const inBody = byId('viewer-body').contains(document.activeElement);
  const action = inBody ? document.activeElement.dataset.action : undefined;
  drawViewer();
  if (inBody) (viewer.querySelector(`[data-action="${action}"]`) ?? viewer).focus();
  viewer.scrollTop = 0;
  // A short cross-fade, so that the change reads as moving on to the next repo.
  const body = byId('viewer-body');
  body.classList.remove('viewer__body--stepped');
  void body.offsetWidth; // lets the same animation start again
  body.classList.add('viewer__body--stepped');
}

function viewerLink(action, href, text, primary) {
  if (!safeUrl(href)) return null;
  const kind = primary ? 'button button--primary' : 'button';
  return element('a', { class: kind, href, target: '_blank', rel: 'noopener', 'data-action': action },
    text,
    element('span', { 'aria-hidden': 'true' }, ' ↗'),
    element('span', { class: 'sr-only' }, ' (opens in a new tab)'));
}

function drawViewer() {
  const { queue, at } = viewing;
  const repo = queue[at];
  const demo = safeUrl(demoUrl(repo));
  const picture = pictureOf(repo);

  const shot = element('div', { class: 'viewer__shot' });
  const noPicture = () => shot.replaceChildren(element('p', {}, 'No picture yet'));
  if (picture) {
    const img = image({ src: picture.src, alt: picture.alt, width: '960', height: '600' });
    img.addEventListener('error', noPicture);
    shot.append(img);
  } else {
    noPicture();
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

  // The Status row says when the last push was; no stars is not worth a row of
  // the owner's own.
  const stats = [
    ['Status', element('span', { class: 'viewer__status' }, light(repo.pushed_at), lightLabel(repo.pushed_at))],
    ['Language', repo.language || 'Not listed'],
    repo.own && !repo.stars ? null : ['GitHub stars', element('span', {},
      element('span', { 'aria-hidden': 'true' }, '★ '),
      (repo.stars ?? 0).toLocaleString('en'))],
    repo.own
      ? ['Activity', `${commitText(repo.commits_12mo)} in the last 12 months`]
      : ['List', repo.list],
  ].filter(Boolean);

  byId('viewer-body').replaceChildren(...[
    shot,
    element('div', { class: 'viewer__head' },
      element('h2', { id: 'viewer-title' }, emojiOf(repo), repo.name),
      element('p', { class: 'viewer__actions' },
        viewerLink('demo', demo, 'Open demo', true),
        viewerLink('repo', repo.url, 'View on GitHub', !demo))),
    descriptionLine(repo, 'viewer__blurb'),
    repo.own ? null : element('div', { class: 'viewer__who' },
      avatarOf(repo),
      element('span', {}, `by ${repo.owner}`)),
    noteOf(repo),
    topics,
    statList(...stats),
  ].filter(Boolean));
}

byId('viewer-previous').addEventListener('click', () => step(-1));
byId('viewer-next').addEventListener('click', () => step(1));
byId('viewer-close').addEventListener('click', () => viewer.close());
// A click outside the panel lands on the dialog itself. So does a drag with one
// end inside, as when text is selected past the edge, and that leaves it open:
// both the press and the release must be outside.
let outside = false;
viewer.addEventListener('pointerdown', (event) => { outside = event.target === viewer; });
viewer.addEventListener('pointerup', (event) => { outside &&= event.target === viewer; });
viewer.addEventListener('click', (event) => {
  if (outside && event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => {
  if (opener?.isConnected) opener.focus({ preventScroll: true });
});
// Tab stays among the lightbox's own controls.
viewer.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const controls = [...viewer.querySelectorAll('button:not(:disabled), a[href]')];
  const edge = event.shiftKey ? controls[0] : controls.at(-1);
  if (document.activeElement !== edge && controls.includes(document.activeElement)) return;
  event.preventDefault();
  (event.shiftKey ? controls.at(-1) : controls[0]).focus();
});
viewer.addEventListener('keydown', (event) => {
  const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!by || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  step(by);
});

// Replaces the unseen stand-ins, which hold the room so that nothing moves.
function showStats(parts) {
  byId('stats').replaceChildren(...parts.flatMap(({ count, label }) => [
    element('span', { class: 'stat' }, element('b', {}, count), ` ${label}`),
    ' ',
  ]));
  byId('stats').removeAttribute('data-loading');
}

/** Replaces the page's own text wherever projects.yml sets something else. */
function applySiteText(site = {}) {
  for (const node of document.querySelectorAll('[data-site]')) {
    const text = site[node.dataset.site];
    if (text) node.textContent = text;
  }
}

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
    // With both collections, their tabs are the visible headings.
    byId('units-title').classList.toggle('sr-only', highlights.length > 0);
    showStats(statsParts(collections.mine, manual.length));
    // A link to a Field Kit card opens that collection.
    const wantsKit = /^#(kit-|field-kit$)/.test(location.hash);
    chooseTab(wantsKit && highlights.length ? 'kit' : 'mine');
    byId('gallery-body').hidden = false;
    buildWall();
    notice.hidden = true;

    // A link straight to a card arrives before the card exists, so go there now.
    // Setting the hash again also applies the :target highlight.
    if (location.hash) {
      // The Field Kit had its own section; old links to it lead to the grid.
      const hash = location.hash === '#field-kit' ? '#units' : location.hash;
      history.replaceState(null, '', location.pathname + location.search);
      // The browser may still be scrolling smoothly to where the place was on the
      // short page, which would win over a second smooth scroll, so this one jumps.
      const root = document.documentElement;
      root.style.scrollBehavior = 'auto';
      location.replace(hash);
      byId(hash.slice(1))?.scrollIntoView();
      requestAnimationFrame(() => { root.style.scrollBehavior = ''; });
    }
  } catch (error) {
    console.error(error);
    const link = element('a', { href: 'https://github.com/jdlee77?tab=repositories' }, 'GitHub');
    notice.replaceChildren('The projects could not be loaded. See them on ', link, '.');
    byId('hero').classList.add('hero--bare');
  } finally {
    document.body.removeAttribute('data-loading');
  }
}

load();
