// Front matter of blog posts: an optional block at the top of a post with its
// `updated` date. A strict `key: value` format, not YAML. No imports, so the
// unit tests can load it directly. See specs/0004-blog ("Front matter").
export type FrontMatter = { updated?: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// a real YYYY-MM-DD date (rejects 2026-02-30 and 2026-13-01)
export function isValidDate(d: string) {
  const t = new Date(`${d}T00:00:00Z`);
  return DATE.test(d) && !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

// Splits a post into its front matter and Markdown. `date` is the file
// name's publication date. Throws on invalid front matter; the caller adds
// the file name to the message.
export function splitFrontMatter(
  source: string,
  date: string,
): { frontMatter: FrontMatter; markdown: string } {
  // a BOM or Windows line endings shouldn't change how a post is read
  const lines = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  if (lines[0].trimEnd() !== '---') return { frontMatter: {}, markdown: lines.join('\n') };

  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---');
  if (end === -1) throw new Error('the front matter has no closing ---');
  const entries = lines.slice(1, end).map((line) => line.trimEnd()).filter((line) => line !== '');
  if (entries.length === 0) throw new Error('the front matter is empty');

  const frontMatter: FrontMatter = {};
  for (const line of entries) {
    const match = /^([\w-]+): (\S+)$/.exec(line);
    if (!match) throw new Error(`front matter line isn't \`key: value\`: ${JSON.stringify(line)}`);
    const [, key, value] = match;
    if (key !== 'updated') throw new Error(`unknown front matter key: ${key}`);
    if (frontMatter.updated) throw new Error('updated is set twice');
    if (!isValidDate(value)) throw new Error(`updated: ${value} isn't a valid date`);
    if (value <= date) throw new Error(`updated (${value}) must be after the publication date (${date})`);
    frontMatter.updated = value;
  }

  // blank lines between the front matter and the title are ignored
  const markdown = lines.slice(end + 1).join('\n').replace(/^(?:[ \t]*\n)+/, '');
  return { frontMatter, markdown };
}
