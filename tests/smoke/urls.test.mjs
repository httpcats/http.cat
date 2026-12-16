// Smoke test of the URLs described in specs/0000-baseline/spec.md, against a
// running server. Not part of `npm test`:
//
//   npm run nginx:up && npm run test:smoke          the local container
//   SMOKE_URL=https://http.cat npm run test:smoke   production
//
// Redirects aren't followed, so their Location can be checked. For absolute
// redirects only the path is compared: Nginx builds the host and port.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pMap from 'p-map';

import { expectedStatusJson } from '../helpers/status-json.mjs';
import { listPosts } from '../helpers/posts.mjs';
import statuses from '../../lib/statuses.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const codes = Object.keys(statuses);
const slugs = listPosts().map((post) => post.slug);

// 127.0.0.1 rather than localhost: the container only listens on IPv4
const base = new URL(process.env.SMOKE_URL ?? 'https://127.0.0.1:8443');
const local = ['localhost', '127.0.0.1'].includes(base.hostname);
const httpBase = new URL(local ? `http://${base.hostname}:8080` : `http://${base.hostname}`);

const cat404 = readFileSync(path.join(root, 'public/images/404.jpg'));
const json404 = expectedStatusJson(404);

function request(target, from = base, method = 'GET') {
  const url = new URL(target, from);
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    // the local certificate is self-signed
    client
      .request(url, { method, rejectUnauthorized: !local }, (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () =>
          resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }),
        );
      })
      .on('error', reject)
      .end();
  });
}

async function check(target, expected, from = base) {
  const res = await request(target, from);
  assert.equal(res.status, expected.status, `${target}: status`);
  if (expected.type) {
    assert.equal(res.headers['content-type']?.split(';')[0], expected.type, `${target}: content type`);
  }
  if (expected.location) {
    assert.equal(new URL(res.headers.location, from).pathname, expected.location, `${target}: location`);
  }
  if (expected.body) {
    assert.ok(res.body.equals(expected.body), `${target}: body`);
  }
  if (expected.json) {
    assert.deepEqual(JSON.parse(res.body), expected.json, `${target}: body`);
  }
  if (expected.cors === true) {
    assert.equal(res.headers['access-control-allow-origin'], '*', `${target}: CORS header`);
  }
  if (expected.cors === false) {
    assert.equal(res.headers['access-control-allow-origin'], undefined, `${target}: unexpected CORS header`);
  }
  return res;
}

// one request per status is ~80 requests, so run a few at a time
const checkAll = (items, fn) => pMap(items, fn, { concurrency: 8 });

describe('pages', () => {
  test('home pages', async () => {
    await check('/', { status: 200, type: 'text/html' });
    await check('/ca', { status: 200, type: 'text/html' });
  });

  test('every status page', async () => {
    await checkAll(codes, async (code) => {
      await check(`/status/${code}`, { status: 200, type: 'text/html' });
      await check(`/ca/status/${code}`, { status: 200, type: 'text/html' });
    });
  });
});

describe('blog (spec 0004)', () => {
  test('list and posts', async () => {
    await check('/blog', { status: 200, type: 'text/html' });
    await checkAll(slugs, (slug) => check(`/blog/${slug}`, { status: 200, type: 'text/html' }));
  });

  test('trailing slashes are stripped', async () => {
    await check('/blog/', { status: 301, location: '/blog' });
    await checkAll(slugs, (slug) =>
      check(`/blog/${slug}/`, { status: 301, location: `/blog/${slug}` }),
    );
  });

  test('unknown posts are the 404 cat', async () => {
    await check('/blog/nope', { status: 404, type: 'image/jpeg', body: cat404 });
  });
});

describe('about page (spec 0007)', () => {
  test('in English and Catalan', async () => {
    await check('/about', { status: 200, type: 'text/html' });
    await check('/ca/about', { status: 200, type: 'text/html' });
  });

  test('trailing slashes are stripped', async () => {
    await check('/about/', { status: 301, location: '/about' });
    await check('/ca/about/', { status: 301, location: '/ca/about' });
  });
});

describe('sitemap and language tags (spec 0005)', () => {
  test('the sitemap', async () => {
    // Nginx's default mime.types serves .xml as text/xml
    const res = await check('/sitemap.xml', { status: 200, type: 'text/xml' });
    const body = res.body.toString();
    assert.ok(body.includes('<loc>https://http.cat/status/404</loc>'), '/sitemap.xml: no status pages');
    assert.ok(body.includes('<loc>https://http.cat/ca/status/404</loc>'), '/sitemap.xml: no Catalan pages');
    assert.match(
      body,
      /<loc>https:\/\/http\.cat\/blog<\/loc>\n<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/,
      '/sitemap.xml: no lastmod on /blog',
    );
    await check('/sitemap.xml/', { status: 301, location: '/sitemap.xml' });
  });

  test('robots.txt points to the sitemap', async () => {
    const res = await check('/robots.txt', { status: 200, type: 'text/plain' });
    assert.match(res.body.toString(), /^Sitemap: https:\/\/http\.cat\/sitemap\.xml$/m);
  });

  test('pages declare their language', async () => {
    for (const [target, lang] of [
      ['/status/404', 'en'],
      ['/ca/status/404', 'ca'],
      ['/ca', 'ca'],
      ['/about', 'en'],
      ['/ca/about', 'ca'],
    ]) {
      const res = await check(target, { status: 200, type: 'text/html' });
      assert.ok(res.body.toString().includes(`<html lang="${lang}"`), `${target}: <html lang>`);
    }
  });
});

describe('images (spec 0001)', () => {
  test('every status image, with and without .jpg', async () => {
    await checkAll(codes, async (code) => {
      await check(`/${code}`, { status: 200, type: 'image/jpeg' });
      await check(`/${code}.jpg`, { status: 200, type: 'image/jpeg' });
    });
  });

  test('/404 is the 404 cat, whatever the build output contains', async () => {
    await check('/404', { status: 200, type: 'image/jpeg', body: cat404 });
  });

  test('hidden image and easter egg', async () => {
    await check('/0', { status: 200, type: 'image/jpeg' });
    await check('/dog', { status: 302, location: '/400' });
    await check('/dog.jpg', { status: 302, location: '/400.jpg' });
  });
});

describe('random image (spec 0009)', () => {
  function randomCode(res) {
    assert.equal(res.status, 302, '/random: status');
    assert.equal(res.headers['cache-control'], 'no-store', '/random: cache policy');
    assert.equal(res.headers['access-control-allow-origin'], '*', '/random: CORS header');
    assert.notEqual(res.headers['cf-cache-status'], 'HIT', '/random: cached redirect');
    const location = res.headers.location;
    assert.match(location, /^\/\d+$/, '/random: relative image URL');
    const code = location.slice(1);
    assert.ok(codes.includes(code), `/random: unknown image ${location}`);
    return code;
  }

  test('repeated requests select different valid JPEGs', async () => {
    const samples = await checkAll(Array.from({ length: 24 }), async () =>
      randomCode(await request('/random')),
    );
    const targets = [...new Set(samples)];
    assert.ok(targets.length > 1, '/random: every request chose the same image');
    await checkAll(targets, (code) =>
      check(`/${code}`, {
        status: 200,
        type: 'image/jpeg',
        cors: true,
        body: readFileSync(path.join(root, `public/images/${code}.jpg`)),
      }),
    );
  });

  test('HEAD returns the same headers without a body', async () => {
    const res = await request('/random', base, 'HEAD');
    randomCode(res);
    assert.equal(res.body.length, 0);
  });

  test('trailing slash is stripped', async () => {
    await check('/random/', { status: 301, location: '/random' });
  });
});

describe('image CORS (spec 0008)', () => {
  test('every status image has the header', async () => {
    await checkAll(codes, async (code) => {
      await check(`/${code}`, { status: 200, type: 'image/jpeg', cors: true });
      await check(`/${code}.jpg`, { status: 200, type: 'image/jpeg', cors: true });
    });
    await check('/0', { status: 200, type: 'image/jpeg', cors: true });
  });

  test('unknown codes are the 404 cat, with the header', async () => {
    for (const target of ['/999', '/999.jpg']) {
      await check(target, { status: 404, type: 'image/jpeg', body: cat404, cors: true });
    }
  });

  test('other pages and redirects omit the header', async () => {
    await check('/nope', { status: 404, type: 'image/jpeg', body: cat404, cors: false });
    await check('/images/404.jpg', { status: 200, type: 'image/jpeg', cors: false });
    await check('/dog', { status: 302, location: '/400', cors: false });
    await check('/404/', { status: 301, location: '/404', cors: false });
    await check('/status/404', { status: 200, type: 'text/html', cors: false });
  });
});

describe('JSON (spec 0003)', () => {
  test('every status', async () => {
    await checkAll(codes, (code) =>
      check(`/${code}.json`, {
        status: 200,
        type: 'application/json',
        cors: true,
        json: expectedStatusJson(code),
      }),
    );
  });

  test('unknown codes get the 404 JSON', async () => {
    for (const target of ['/999.json', '/0.json']) {
      await check(target, { status: 404, type: 'application/json', cors: true, json: json404 });
    }
  });

  test('not JSON URLs', async () => {
    await check('/ca/500.json', { status: 404, type: 'image/jpeg', body: cat404 });
    await check('/dog.json', { status: 404, type: 'image/jpeg', body: cat404 });
  });
});

describe('static files', () => {
  test('files in public/', async () => {
    await check('/robots.txt', { status: 200, type: 'text/plain' });
    await check('/manifest.json', { status: 200, type: 'application/json' });
    await check('/favicon.ico', { status: 200 });
    await check('/opensearch.xml', { status: 200 });
  });

  test("Next's not-found page (spec 0002)", async () => {
    await check('/404.html', { status: 200, type: 'text/html' });
    await check('/_not-found', { status: 200, type: 'text/html' });
  });
});

describe('not found', () => {
  test('unknown URLs and directories are the 404 cat', async () => {
    for (const target of ['/999', '/nope', '/status', '/images']) {
      await check(target, { status: 404, type: 'image/jpeg', body: cat404 });
    }
  });
});

describe('redirects', () => {
  test('trailing slashes are stripped', async () => {
    await check('/status/404/', { status: 301, location: '/status/404' });
    await check('/404/', { status: 301, location: '/404' });
    await check('/500.json/', { status: 301, location: '/500.json' });
    await check('/nope/', { status: 301, location: '/nope' });
  });

  test('http redirects to https', async () => {
    const res = await check('/status/404', { status: 301, location: '/status/404' }, httpBase);
    assert.equal(new URL(res.headers.location).protocol, 'https:');
  });
});
