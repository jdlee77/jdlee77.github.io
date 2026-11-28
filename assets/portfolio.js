// Renders data/repos.json as Radar blips, the Go-To, Unit cards and the Field Kit.
// Everything arrives already in display order (see scripts/build-data.mjs). All
// text is set through textContent, never as HTML.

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

/* ---------- Cards ---------- */

function actionLink(href, text, name) {
  if (!safeUrl(href)) return null;
  return element('a', { href }, text, element('span', { class: 'sr-only' }, `: ${name}`));
}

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

function card(unit, { id, callsign, status, stats, heading = 'h3' }) {
  const titleId = `${id}-title`;
  const emoji = unit.emoji && element('span', { class: 'unit__emoji', 'aria-hidden': 'true' }, unit.emoji);

  let screenshot = null;
  if (safeUrl(unit.screenshot)) {
    screenshot = element('img', {
      class: 'unit__shot',
      src: unit.screenshot,
      alt: `Screenshot of ${unit.name}`,
      loading: 'lazy',
      decoding: 'async',
    });
    screenshot.addEventListener('error', () => screenshot.remove());
  }

  const blurb = unit.blurb || unit.description;
  const topics = unit.topics?.length
    ? element('ul', { class: 'unit__topics', 'aria-label': 'Topics' },
        ...unit.topics.map((topic) => element('li', {}, topic)))
    : null;

  const note = unit.note
    ? element('p', { class: 'unit__note' },
        element('span', { class: 'unit__note-label' }, 'My note'),
        unit.note)
    : null;

  const links = element('p', { class: 'unit__links' },
    actionLink(unit.url, 'Repo', unit.name),
    actionLink(unit.demo || unit.homepage, 'Demo', unit.name));

  return element('li', {},
    element('article', { class: 'unit', id, tabindex: '-1', 'aria-labelledby': titleId },
      element('div', { class: 'unit__bar' },
        element('span', { class: 'unit__callsign' }, callsign),
        status),
      element(heading, { id: titleId, class: 'unit__title' }, emoji, unit.name),
      screenshot,
      element('p', { class: blurb ? 'unit__blurb' : 'unit__blurb unit__blurb--empty' },
        blurb || 'No description on file.'),
      note,
      topics,
      stats,
      links));
}

function repoCard(unit, index) {
  const number = String(index + 1).padStart(2, '0');
  return card(unit, {
    id: unitId(unit),
    callsign: `Unit-${number}${unit.pinned ? ' · pinned' : ''}`,
    status: statusBadge(unit.pushed_at),
    stats: statList(
      ['Language', unit.language || 'Not listed'],
      ['Last push', lastPush(unit.pushed_at)],
      ['Last 12 months', commitText(unit.commits_12mo)]),
  });
}

function manualCard(unit, index) {
  return card(unit, {
    id: `station-${unit.id}`,
    callsign: `Base-${String(index + 1).padStart(2, '0')}`,
  });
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
  const note = repo.note
    ? element('p', { class: 'unit__note' },
        element('span', { class: 'unit__note-label' }, 'My note'),
        repo.note)
    : null;

  byId('go-to-body').replaceChildren(...[
    element('h3', { class: 'go-to__name' },
      safeUrl(repo.url) ? element('a', { href: repo.url }, name) : name),
    element('p', { class: repo.description ? 'unit__blurb' : 'unit__blurb unit__blurb--empty' },
      repo.description || 'No description on file.'),
    note,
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

/* ---------- Field Kit ---------- */

// A Highlight is someone else's repo, so it names its author and has no Activity.
function highlightCard(repo) {
  return card(repo, {
    id: `kit-${repo.owner}-${repo.name}`,
    heading: 'h4',
    callsign: `by ${repo.owner}`,
    status: statusBadge(repo.pushed_at),
    stats: statList(
      ['Language', repo.language || 'Not listed'],
      ['Last push', lastPush(repo.pushed_at)],
      ['GitHub stars', (repo.stars ?? 0).toLocaleString('en')]),
  });
}

function kitList(list) {
  const titleId = `list-${list.slug}`;
  return element('section', { class: 'kit-list', 'aria-labelledby': titleId },
    element('h3', { id: titleId }, list.name),
    list.description ? element('p', { class: 'kit-list__intro' }, list.description) : null,
    element('ul', { class: 'units' }, ...list.repos.map(highlightCard)));
}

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

async function load() {
  const notice = byId('notice');
  try {
    const response = await fetch('data/repos.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`data/repos.json: HTTP ${response.status}`);
    const { site, go_to: goTo, units, manual = [], highlights = [] } = await response.json();

    applySiteText(site);
    showGoTo(goTo);
    byId('manual-list').replaceChildren(...manual.map(manualCard));
    byId('station').hidden = manual.length === 0;
    byId('unit-list').replaceChildren(...units.map(repoCard));
    byId('kit-lists').replaceChildren(...highlights.map(kitList));
    byId('field-kit').hidden = highlights.length === 0;
    drawRadar(units);

    notice.textContent = units.length ? '' : 'No units reporting yet.';
    notice.hidden = units.length > 0;

    // A link straight to a card arrives before the card exists, so go there now.
    // Setting the hash again also applies the :target highlight.
    if (location.hash) {
      const hash = location.hash;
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
