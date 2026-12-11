# http.cat

The website at https://http.cat: a static Next.js site with a cat image for each
HTTP status code. There's no server-side code: the "API" (e.g. `/404` returning
the 404 cat image) is implemented in the Nginx config.

## Spec-driven development

New features and behavior changes start as a spec in `specs/`. Read
`specs/README.md` for the process before working on one.

- Don't implement a feature or behavior change until its spec has
  `Status: approved`. If there's no spec yet, write a draft and ask for review.
- Behavior is "done" when the spec's acceptance checks pass. Update the spec in
  the same change if the implementation had to deviate from it.
- `specs/0000-baseline/spec.md` describes the URLs the site serves today and the
  invariants they rely on. Any change that alters those tables must update them.
- Small changes (new cat images, blog posts, typos, translations, dependency
  bumps) and infrastructure or tooling changes that don't change what a URL
  returns (e.g. Nginx syntax updates, scripts) don't need a spec.

## Commands

- `npm run dev`: local dev server
- `npm run build`: static export to `out/` (runs `scripts/post-build.js` after)
- `npm test`: content and build output checks (run `npm run build` first)
- `npm run lint`: ESLint
- `npm run nginx:up` / `nginx:down`: serve `out/` through the production Nginx
  config in Docker (`scripts/local-nginx.sh`). Uses `sudo docker` when the
  socket isn't writable, so it needs the user to run it (`! npm run nginx:up`).
- `npm run test:smoke`: checks the spec URL tables against the container, or
  against production with `SMOKE_URL=https://http.cat` (GET requests only)

## How it fits together

- `lib/statuses.js`: the list of statuses shown on the site. It's plain
  JavaScript so the Node scripts in `scripts/` can import it too. The repo is
  ES modules throughout (`"type": "module"`), so Node loads the `.ts` files
  the tests import without warnings.
- `content/<code>.md` and `content/ca/<code>.md`: status descriptions (English
  and Catalan), rendered by `lib/status-info.ts`.
- `locales/{en,ca}/common.json`: UI strings. Both files must have the same keys.
- `public/images/` (served) and `public/images-original/` (originals): one
  `<code>.jpg` per status. `0.jpg` is a hidden easter egg not in `statuses.js`.
- `app/`: pages, in two route groups with one root layout each, so each
  language gets its own `<html lang>`: `app/(en)/` and `app/(ca)/ca/`, which
  mirrors the English pages for Catalan. Both layouts render
  `components/SiteLayout.tsx`. With no top-level layout, the not-found page
  is `app/global-not-found.tsx` (experimental `globalNotFound` flag).
  `app/[file]/route.ts` generates the JSON API (`out/<code>.json`) and
  `app/sitemap.ts` the sitemap. `lib/site.ts` has the site URL and each
  page's canonical/language URLs, shared by the pages and the sitemap, and
  builds every page's Open Graph tags (`openGraphFor`) and X card.
- `deploy/nginx/http.cat.conf`: production Nginx config, the source of truth.
  Its `try_files` order is load-bearing (see the comments in the file and
  issue #267). It isn't deployed automatically: changes have to be copied to
  the server by the maintainer.
- `integrations/`: snippets for using HTTP Cats in other tools (not deployed).

## Deploying

`npm run deploy` (`scripts/deploy.sh`) rsyncs `out/` to the server and purges
the Cloudflare cache. Without a purge, Cloudflare keeps serving old responses,
including old redirects and 404s. Never run a deploy or purge without the
maintainer asking for it.

## Adding a status

Follow the README: add the image to both `public/images/` and
`public/images-original/`, add the status to `lib/statuses.js`, and add
`content/<code>.md` plus a Catalan translation in `content/ca/<code>.md`.
`npm test` checks that all of these exist.
