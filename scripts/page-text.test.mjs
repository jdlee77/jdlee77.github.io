import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { DEFAULT_TEXT, withPageText } from './page-text.mjs';

const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const marked = (html, key) =>
  [...html.matchAll(new RegExp(`data-site="${key}"[^>]*>([^<]*)<`, 'g'))].map((match) => match[1]);

test('every piece of page text has somewhere in index.html to go', () => {
  for (const key of Object.keys(DEFAULT_TEXT)) {
    const places = marked(withPageText(index, { [key]: 'Changed' }), key);
    assert.ok(places.length > 0, key);
    assert.ok(places.every((text) => text === 'Changed'), key);
  }
});

test('the tagline is also the description search engines read', () => {
  assert.match(withPageText(index, { tagline: 'New words' }), /<meta name="description" content="New words">/);
});

test('text that is not set returns to the default', () => {
  const changed = withPageText(index, { units_heading: 'Mine' });
  assert.deepEqual([...new Set(marked(withPageText(changed, {}), 'units_heading'))], [DEFAULT_TEXT.units_heading]);
});

test('owner text is written as text, never as markup', () => {
  const html = withPageText(index, { tagline: 'A "<script>" & $& more' });
  assert.ok(!html.includes('<script>"'));
  assert.match(html, /content="A &quot;&lt;script&gt;&quot; &amp; \$&amp; more"/);
});

test('writing the same text twice changes nothing, and nothing else is touched', () => {
  const once = withPageText(index, { tagline: 'Same' });
  assert.equal(withPageText(once, { tagline: 'Same' }), once);
  assert.equal(once.split('\n').length, index.split('\n').length);
});
