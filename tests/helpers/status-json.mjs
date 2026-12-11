// The payload of /<code>.json (spec 0003), built from the repo's content.
// Shared by the build test and the smoke test.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import statuses from '../../lib/statuses.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function expectedStatusJson(code) {
  // the content file without its `## Description` heading
  const markdown = readFileSync(path.join(root, `content/${code}.md`), 'utf8');
  return {
    status: statuses[code].code,
    name: statuses[code].message,
    description: markdown.split('\n').slice(1).join('\n').trim(),
    image: `https://http.cat/${code}`,
    url: `https://http.cat/status/${code}`,
  };
}
