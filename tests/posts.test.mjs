// The front matter of blog posts (lib/front-matter.ts), which doesn't need a
// build. See specs/0004-blog ("Front matter").

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { isValidDate, splitFrontMatter } from '../lib/front-matter.ts';

const date = '2026-11-01';
const post = '# Hello, world\n\nhttp.cat has a blog.\n';

test('a post without front matter is all Markdown', () => {
  assert.deepEqual(splitFrontMatter(post, date), { frontMatter: {}, markdown: post });
});

test('the front matter gives the updated date and the Markdown after it', () => {
  assert.deepEqual(splitFrontMatter(`---\nupdated: 2026-12-05\n---\n\n${post}`, date), {
    frontMatter: { updated: '2026-12-05' },
    markdown: post,
  });
});

test('blank lines, trailing whitespace, CRLF and a BOM read the same', () => {
  const expected = { frontMatter: { updated: '2026-12-05' }, markdown: post };
  const sources = [
    `---\n\nupdated: 2026-12-05\n\n---\n${post}`,
    `--- \nupdated: 2026-12-05 \n---\t\n \n\n${post}`,
    `---\r\nupdated: 2026-12-05\r\n---\r\n\r\n${post.replace(/\n/g, '\r\n')}`,
    `\uFEFF---\nupdated: 2026-12-05\n---\n${post}`,
  ];
  for (const source of sources) {
    assert.deepEqual(splitFrontMatter(source, date), expected, JSON.stringify(source));
  }
  // without front matter too
  assert.deepEqual(splitFrontMatter(`\uFEFF${post.replace(/\n/g, '\r\n')}`, date), {
    frontMatter: {},
    markdown: post,
  });
});

test('a --- later in the post is Markdown, not front matter', () => {
  const body = `${post}\n---\n\nMore.\n`;
  assert.equal(splitFrontMatter(body, date).markdown, body);
  assert.equal(splitFrontMatter(`---\nupdated: 2026-12-05\n---\n${body}`, date).markdown, body);
});

test('invalid front matter fails', () => {
  const cases = [
    ['unclosed', `---\nupdated: 2026-12-05\n`, /no closing ---/],
    ['empty', `---\n---\n${post}`, /is empty/],
    ['only blank lines', `---\n\n \n---\n${post}`, /is empty/],
    ['not key: value', `---\nupdated 2026-12-05\n---\n${post}`, /isn't `key: value`/],
    ['no value', `---\nupdated:\n---\n${post}`, /isn't `key: value`/],
    ['no space after the colon', `---\nupdated:2026-12-05\n---\n${post}`, /isn't `key: value`/],
    ['a comment', `---\n# note\nupdated: 2026-12-05\n---\n${post}`, /isn't `key: value`/],
    ['unknown key', `---\nupated: 2026-12-05\n---\n${post}`, /unknown front matter key: upated/],
    ['capitalised key', `---\nUpdated: 2026-12-05\n---\n${post}`, /unknown front matter key: Updated/],
    ['repeated key', `---\nupdated: 2026-12-05\nupdated: 2026-12-06\n---\n${post}`, /set twice/],
    ['quoted date', `---\nupdated: '2026-12-05'\n---\n${post}`, /isn't a valid date/],
    ['impossible date', `---\nupdated: 2026-02-30\n---\n${post}`, /isn't a valid date/],
    ['month 13', `---\nupdated: 2026-13-01\n---\n${post}`, /isn't a valid date/],
    ['same as the publication date', `---\nupdated: ${date}\n---\n${post}`, /must be after/],
    ['before the publication date', `---\nupdated: 2026-10-31\n---\n${post}`, /must be after/],
  ];
  for (const [name, source, message] of cases) {
    assert.throws(() => splitFrontMatter(source, date), message, name);
  }
});

test('isValidDate accepts real dates only, without throwing', () => {
  for (const d of ['2026-11-01', '2024-02-29', '2000-02-29']) {
    assert.equal(isValidDate(d), true, d);
  }
  for (const d of ['2026-02-29', '1900-02-29', '2026-02-30', '2026-13-01', '2026-00-10', '2026-12-00', '2026-1-01', '20261201']) {
    assert.equal(isValidDate(d), false, d);
  }
});
