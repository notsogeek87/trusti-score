import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { mountAppPages } from '../backend/app-pages.js';

const root = new URL('../', import.meta.url);
const html = await fs.readFile(new URL('articles/messagerie-securisee-avocats.html', root), 'utf8');
const selector = /\?app=([^"]+)"><span class="grade" data-grade="([A-E])">\2<\/span><span class="app-name">[^<]+<\/span><small class="grade-status"( hidden)?>(Note provisoire)?<\/small>/g;
const displayed = [...html.matchAll(selector)].map(([, id, grade, hidden]) => ({
  id, grade, provisional: !hidden,
}));
const snapshot = JSON.parse(await fs.readFile(new URL('articles/notes.json', root), 'utf8'));
assert.equal(snapshot.source, 'snapshot');
assert.match(snapshot.asOf, /^\d{4}-\d{2}-\d{2}$/);
assert.equal(displayed.length, 6);
assert.equal(new Set(displayed.map(({ id }) => id)).size, displayed.length);
assert.deepEqual(snapshot.apps, displayed);

const routes = new Map();
let complete;
const pending = new Promise((resolve) => { complete = resolve; });
globalThis.fetch = () => pending;
const fixture = await fs.mkdtemp(path.join(os.tmpdir(), 'trusti-notes-'));
try {
  await fs.mkdir(path.join(fixture, 'assets'));
  await fs.writeFile(path.join(fixture, 'assets/config.json'), '{"criteria":{}}');
  mountAppPages({ get: (url, handler) => routes.set(url, handler) }, fixture);
} finally {
  await fs.rm(fixture, { recursive: true });
}
const read = () => {
  const result = {};
  routes.get('/articles/notes.json')({}, {
    set: (key, value) => { result[key] = value; return { json: (body) => { result.body = body; } }; },
  }, () => { result.fallback = true; });
  return result;
};
assert.deepEqual(read(), { 'Cache-Control': 'public, max-age=60', fallback: true });
complete({ ok: true, json: async () => ({ data: [
  { id: 'mailo', name: 'Mailo', grade: 'B', assessment: { provisional: true } },
  { id: 'gmail', name: 'Gmail', grade: 'D', assessment: { provisional: false } },
  { id: 'example', name: 'Example', grade: 'C' },
] }) });
await new Promise(setImmediate);
assert.deepEqual(read().body, { source: 'catalogue', apps: [
  { id: 'mailo', grade: 'B', provisional: true },
  { id: 'gmail', grade: 'D', provisional: false },
  { id: 'example', grade: 'C', provisional: null },
] });
console.log('✓ Notes de l’article : instantané cohérent, repli à froid et catalogue chargé.');
