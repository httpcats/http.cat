# 0004: Blog

- **Status:** implemented (amended: front matter with an `updated` date,
  see "Front matter"; drafted 2026-12-05, implemented 2026-12-09)
- **Issue:** —
- **Affects:** site (Next.js), content

## Problem

The site has no place for writing that isn't about a single status code:
announcements (new cats, the JSON API from spec 0003), stories behind the
images, notes on HTTP itself. Today that goes in the README or on social
media, where most visitors to the site never see it.

A blog gives it a home on the site: a page listing the posts, newest first,
and a page per post.

## Behavior

`<slug>` is a post's file name in `content/blog/` without its date prefix
(see "Content").

### Pages

| Request | Response |
|---|---|
| `GET /blog` | `200`, `text/html`, the list of posts, newest first |
| `GET /blog/<slug>` | `200`, `text/html`, the post |
| `GET /blog/` | `301` to `/blog` (the existing trailing-slash rewrite) |
| `GET /blog/<slug>/` | `301` to `/blog/<slug>` (same) |
| `GET /blog/<slug that doesn't exist>` (e.g. `/blog/nope`) | `404`, `image/jpeg`, the 404 cat, like every other unknown URL |
| `GET /blog/<slug>/<file>` for a file in `public/blog/<slug>/` | `200`, the file (images used by the post, see "Images"). Not in the smoke test, since it depends on which posts have images |

Everything else is unchanged.

### The list page (`/blog`)

Under a "Latest Posts" heading, a bulleted list of the posts, newest first,
one line each: the title, linking to `/blog/<slug>`, and the date
(e.g. "Hello, world · 1 November 2026"). The description isn't shown.

No pagination: one page with every post. Revisit when the list gets long.

The page has the same header and footer as the rest of the site, and a
"back to home" link like the status pages.

### The post page (`/blog/<slug>`)

- the date, and the post's Markdown (the whole file after its front matter,
  title heading included) rendered with
  the same pipeline as the status descriptions (`lib/status-info.ts`:
  external links open in a new tab, inline HTML allowed). No author is shown.
- for a post with an `updated` date (see "Front matter"), the update after
  the date: "1 November 2026 · Updated 5 December 2026", both in `<time>`
  elements with their `YYYY-MM-DD` as `dateTime`. A post without one shows
  only its date, as before. (Added 2026-12-05.)
- a link back to `/blog`
- `<title>`: `<post title> | HTTP Cats`
- `description`, Open Graph and Twitter metadata: the post's description, and
  the site's default image (`https://http.cat/100.jpg`)
- `article:published_time`: the date; and, only for a post with an
  `updated` date, `article:modified_time`: that date (added 2026-12-05)

### Getting to the blog

A "Blog" link in the footer, after the language link (and, since spec 0007,
the About link), on every page,
including the Catalan ones. The blog itself is English only, so the link
points to `/blog` in both languages. It needs a new `BLOG_LINK_TEXT` key in
both `locales/en/common.json` and `locales/ca/common.json`: `Blog` in
English and `Blog (en anglès)` ("Blog (in English)") in Catalan, so Catalan
readers know before clicking that it isn't translated. The link has
`hreflang="en"` in both languages, since the page it opens is English.
(The Catalan text and `hreflang` were added 2026-11-11; the link was `Blog`
in both languages before.)

### Content

One Markdown file per post, `content/blog/<YYYY-MM-DD>-<slug>.md`, with
optional front matter (see "Front matter") and no separate index. Everything
the site needs comes from the file itself:

`content/blog/2026-11-01-hello-world.md`:

```markdown
# Hello, world

http.cat has a blog.

This is where I'll post news about the site...
```

| What | Where it comes from |
|---|---|
| URL | the file name without the date: `/blog/hello-world` |
| date | the file name's `YYYY-MM-DD` prefix, the publication date. Sorts the list; ties broken by slug |
| title | the first line (after the front matter, if any), which must be a `# ` heading (plain text, no links) |
| description | the first paragraph after the title, as plain text (Markdown formatting removed). Used in the page's metadata (search results and link previews), so it should be a sentence or two |
| last updated | `updated` in the front matter, optional. Shown on the post page and used for the sitemap's `lastmod` (spec 0005) |

The build fails if a file doesn't match the name pattern, has invalid front
matter, doesn't start with a `# ` heading (after the front matter), or has no
paragraph after it.

Slugs are lowercase letters, digits and hyphens (`^[a-z0-9]+(-[a-z0-9]+)*$`),
not all digits (so a post URL can never look like a status code), and unique
across dates. The slug is the URL: renaming a file after publishing breaks its
link. Changing the date prefix doesn't.

`content/blog/` is a subdirectory, so the existing check for orphan files in
`content/` (which only looks at `*.md` directly in `content/` and
`content/ca/`) isn't affected.

### Front matter

(Added 2026-12-05. Posts had no front matter before; a post without it works
exactly as it did.)

A post can start with a front matter block holding its `updated` date, the
date of its last significant change:

`content/blog/2026-11-01-hello-world.md`:

```markdown
---
updated: 2026-12-05
---

# Hello, world

http.cat has a blog.
```

- The block is optional. If present, the file's first line is `---`, then
  one `key: value` per line, then a `---` line. Blank lines inside the
  block and between it and the title are ignored, as is trailing
  whitespace on its lines.
- It's a strict `key: value` format, not YAML: one space after the colon,
  an unquoted value with no spaces, no comments. `updated: '2026-12-05'` or
  `# note` fail the build.
- A post's line endings (LF or CRLF) and a leading byte order mark don't
  matter, with or without front matter.
- A post whose first line is `---` is read as front matter, so a post
  can't start with a `---` thematic break (it couldn't before either: the
  first line had to be the title).
- `updated` is the only key, and the only one the build accepts: an unknown
  key fails the build, so a typo (`upated:`) can't be silently ignored.
  Adding a key is a change to this spec.
- `updated` is a real `YYYY-MM-DD` date, later than the publication date in
  the file name. Not checked against today's date, so the build doesn't
  depend on when it runs.
- The build fails on: an unclosed block, an empty block, a line that isn't
  `key: value`, an unknown or repeated key, an invalid date, or an
  `updated` that isn't after the publication date.
- The front matter is never rendered: the title check, the description and
  the rendered post all use the Markdown after it.

Setting `updated` is up to whoever edits the post, and nothing sets it
automatically. Set it for changes a reader would care about (a correction,
a new section, changed instructions), not for typos or formatting. It's
what tells search engines the post changed (spec 0005), and Google stops
trusting dates that change without the page changing in a meaningful way.

The list page (`/blog`) keeps showing only the publication date, and the
list order doesn't change: updating a post doesn't move it up.

### Posts are content

Which posts exist isn't part of this spec. Adding, editing or removing a post
is a content change, like adding a cat image, and doesn't need a spec. The
post names in this spec (e.g. `hello-world`) are only examples.

The one rule is that there's always at least one post: the list page would
be empty without one, and the build may fail (see "Implementation"). The
build test checks it.

### Images

Post images go in `public/blog/<slug>/` and are referenced as
`/blog/<slug>/<file>`. They can't go in `public/images/`: the build test
allows only status images there, because everything in it is served at
`/images/<name>`. Cats themselves are referenced by their image file (e.g.
`![](/images/418.jpg)`), not their API URL (`/418`): the API URL only works
through Nginx, so the image would be broken in `npm run dev`.

### Implementation

- `app/blog/page.tsx` (list) and `app/blog/[slug]/page.tsx` (post), with
  `generateStaticParams` over `content/blog/*.md` and `dynamicParams = false`.
- A `lib/posts.ts` that lists `content/blog/`, takes the date and slug from
  each file name, reads the title and description from the Markdown with the
  `remark-parse` parser the site already uses, and fails the build on an
  invalid post. No new dependency.
- The front matter (added 2026-12-05) is split off and parsed by a small,
  strict parser in its own module, `lib/front-matter.ts`, with no imports,
  so the unit tests can load it directly. No YAML dependency: the format is
  flat `key: value` lines with one known key, which YAML would only make
  more permissive (quoted strings, dates parsed as timestamps, nested
  values). If a later key needs real YAML, that's the time to add one.
  `lib/posts.ts` passes only the Markdown after the front matter to the
  title check and to `renderMarkdown`, adds the file name to the parser's
  errors, and uses its `isValidDate` for the file-name date too. `openGraphFor` in `lib/site.ts` gets
  a `modifiedTime`, next to `publishedTime`.
- The Markdown pipeline in `lib/status-info.ts` is extracted into
  `lib/markdown.ts` so posts and statuses render the same way.
- Dates are shown as e.g. "2 November 2026", formatted in UTC so the build
  machine's timezone can't change them.
- Code blocks in posts with a language (` ```js `) are syntax highlighted at
  build time with Shiki (`@shikijs/rehype`, a new dependency; Next has no
  highlighter of its own). The output is static HTML with no client-side
  JavaScript. Each token gets its light and dark colors (GitHub's themes) as
  CSS variables, and the post styles pick one with the site's theme, like
  the rest of the site (the system's, or the one chosen in the settings,
  spec 0006). Only the languages used are loaded, and an
  unknown language is shown as plain text. Status descriptions aren't
  highlighted.
- **Nginx: no change expected.** `/blog` and `/blog/<slug>` are served by
  `location /` through `$uri.html` (`out/blog.html`, `out/blog/<slug>.html`),
  exactly like `/status/<code>`. The image location (`^/(\d+)(\.jpg)?$`) and
  the JSON location (`^/\d+\.json$`) are anchored at `/` and can't match
  anything under `/blog/`. Confirmed against the local container on
  2026-11-04 (smoke test).
- The static `app/blog` segment takes precedence over the dynamic
  `app/[file]` route (as `/status` and `/ca` already do), so the JSON API is
  unaffected.
- With `output: 'export'`, a dynamic route whose `generateStaticParams`
  returns nothing may fail the build, which is one more reason there must
  always be at least one post.

## Consequences in the repo

- `specs/0000-baseline/spec.md`: the "Pages" table gets the `/blog` rows, and
  the invariants get the post rules (file name, title heading, first
  paragraph).
- `tests/smoke/urls.test.mjs`: the new rows.
- README: a "Writing a blog post" section (file name, title heading, first
  paragraph, images).
- Front matter (2026-12-05): the baseline invariant on `content/blog/`
  allows the optional front matter before the title; the README's "Writing
  a blog post" section explains `updated` and when to set it;
  `tests/helpers/posts.mjs` and the blog build tests read the title after
  the front matter; a new `tests/posts.test.mjs` unit-tests
  `lib/front-matter.ts`.

## Out of scope

- **Catalan** (`/ca/blog`, translated posts). Can be added later under
  `/ca/blog` without changing the English URLs.
- **RSS or Atom feed.** Can be added later as a static route handler (e.g.
  `/blog/feed.xml`).
- **Sitemap.** The site has none today (nothing in the build generates one,
  and `/sitemap.xml` is a 404 in production). One would cover the whole site,
  so it gets its own spec.
- **Dated URLs** (`/blog/2026/11/<slug>`): posts are `/blog/<slug>`.
- **Authors:** no author field or author pages.
- **Per-post metadata** other than `updated` (e.g. a custom Open Graph
  image, tags). The front matter could carry it since 2026-12-05, but each
  new key is a change to this spec.
- **Moving the date, title or description into the front matter.** They stay
  where they are (file name, heading, first paragraph), so existing posts
  need no change and there's one source for each.
- **An update history** or showing what changed: only the latest `updated`
  date.
- Comments, tags or categories, search, pagination.
- Drafts or scheduled posts: an unpublished post lives on a branch.
- A JSON version of posts or of the list.
- Changing the 404 for unknown posts: it's the 404 cat image like everywhere
  else (spec 0002 already covers the HTML not-found page).

## Acceptance checks

- [x] Build test: every `content/blog/*.md` has a valid file name (date and
      slug, slugs unique), starts with a `# ` heading followed by a
      paragraph, and produces `out/blog/<slug>.html`; `out/blog.html` exists
      and links to every post, newest first. (2026-11-02; also checked by
      hand that a post without a title fails the build, and that a second,
      newer post is listed first)
- [x] Build test: the existing JSON and image checks still pass (no
      `out/<digits>.*` introduced by the blog). (2026-11-02)
- [x] Build test: both locale files have `BLOG_LINK_TEXT` (the existing
      same-keys check), and the home, Catalan home, status and blog pages
      link to `/blog`. (2026-11-02; 2026-11-11: the link has
      `hreflang="en"`, and its text is `Blog (en anglès)` on the Catalan
      home and status pages)
- [x] Smoke test (local container, then production after deploy):
      `/blog` (200 html), `/blog/<slug>` for every post (200 html), `/blog/`
      (301 → `/blog`), `/blog/<slug>/` (301), `/blog/nope` (404 jpeg), and
      `/500`, `/500.json` unchanged. (2026-11-04: all 16 smoke checks pass
      against the local container. 2026-11-05: all pass against
      production, in the smoke run for spec 0005)
- [ ] Manual: the post's Open Graph card renders (e.g. a link preview in a
      chat app). Needs production. (2026-11-05: the Open Graph and Twitter
      tags are in the production HTML of `/blog/hello-world`; the spec was
      marked implemented without checking a rendered card)
- [x] Baseline, README and smoke test updated. (2026-11-02)

Front matter (amendment of 2026-12-05):

- [x] Unit test (`lib/front-matter.ts`, no build needed): no block gives no
      `updated` and the whole file as the Markdown; a valid block gives the
      date and the Markdown after it; each failure case under "Front
      matter" throws (unclosed, empty, not `key: value`, unknown key,
      repeated key, invalid date, `updated` not after the publication
      date); CRLF, a BOM and trailing whitespace parse the same as the
      plain version; `isValidDate` returns false (doesn't throw) for
      `2026-13-01` and `2026-02-30`. (2026-12-08, `tests/posts.test.mjs`)
- [x] Build test: for every post, `out/blog/<slug>.html` shows the update
      (`Updated` with a `<time dateTime="<updated>">`) and has
      `article:modified_time` if and only if the post has `updated`; and no
      post's HTML contains its front matter: nothing (such as an `<hr>` or
      `updated:` text) between the dates and the title. (2026-12-08)
- [x] Manual: add `updated` to a post, build, and check the post page and
      the sitemap entry (spec 0005); remove it again unless the post really
      changed. Needed while no post has `updated`, since the build test
      only covers the posts that exist. (2026-12-08, with `updated:
      2026-12-08` on `vim-mode`: the page showed "11 November 2026 ·
      Updated 8 December 2026" with `article:modified_time`, the sitemap
      entry had `<lastmod>2026-12-08</lastmod>`, `/blog` kept the newest
      publication date, and all tests passed. With the key misspelled
      `upated`, the build failed with the file name and the key, and so did
      the tests. The post was restored afterwards.)
- [x] Baseline invariants and README "Writing a blog post" updated.
      (2026-12-08)

## Open questions

None. Resolved 2026-11-02:

- **Posts:** not part of the spec; they're content (decided 2026-11-04).
- **Catalan:** English only for now; the Catalan pages link to `/blog`,
  labelled `Blog (en anglès)` (decided 2026-11-11, instead of removing the
  link from the Catalan pages, which would hide the blog from them).
- **Feed:** no RSS or Atom for now.
- **Link:** in the footer.
- **Post metadata:** plain Markdown, no front matter and no index file like
  `lib/statuses.js`. The date comes from the file name, the title from the
  first heading, the description from the first paragraph. (2026-12-05:
  front matter added for one key, `updated`, so the sitemap can say when a
  post changed. The rest stays as decided.)
- **URLs:** `/blog/<slug>`, not dated.
- **Author:** none.
- **Sitemap:** out of scope (there isn't one today).

Resolved for the 2026-12-05 amendment:

- **Parser:** a strict hand-written parser (decided 2026-12-08). A YAML
  dependency would save only the few lines that split the block off; the
  validation is the same either way, and common YAML parsers (`js-yaml`,
  so `gray-matter`) turn an unquoted `2026-12-05` into a `Date`, which
  would have to be turned back into a string for the sitemap (spec 0005).
- **Showing the update on the page:** yes, "Updated <date>" after the date
  (decided 2026-12-08), so readers can see the post changed and the visible
  date agrees with the sitemap's `lastmod`.
