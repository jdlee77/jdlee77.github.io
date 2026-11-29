// The owner's page text, written into index.html itself, so that it is right from
// the first paint and for search engines and link previews, which may run no
// script (docs/adr/0016).

/** What the page says where projects.yml sets nothing. */
export const DEFAULT_TEXT = {
  tagline: 'I build field-ready tech: mesh radios, emergency dashboards, and tools for the people who run toward trouble.',
  go_to_heading: 'Currently reaching for',
  station_heading: 'Live on this site',
  units_heading: 'Projects',
  field_kit_heading: 'Worth a look',
};

const escape = (text) => String(text)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// An element marked data-site holds that one piece of text and nothing else.
const MARKED = /(<([a-z0-9]+)\b[^>]*\bdata-site="([a-z_]+)"[^>]*>)[^<]*(<\/\2>)/g;
const SUMMARY = /(<meta name="description" content=")[^"]*(")/;

/**
 * @param html the contents of index.html
 * @param site the `site` section of data/repos.json
 * @returns the page with each marked text, and its description, set
 */
export function withPageText(html, site = {}) {
  const textFor = (key) => escape(site[key] || DEFAULT_TEXT[key]);
  return html
    .replace(MARKED, (whole, open, tag, key, close) =>
      (Object.hasOwn(DEFAULT_TEXT, key) ? `${open}${textFor(key)}${close}` : whole))
    .replace(SUMMARY, (whole, open, close) => `${open}${textFor('tagline')}${close}`);
}
