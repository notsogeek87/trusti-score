// node scripts/check-discovery.mjs /chemin/export-fr.json
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildSlugs, mountAppPages } from '../backend/app-pages.js';
import selections from '../backend/selections.js';

const express = createRequire(new URL('../backend/package.json', import.meta.url))('express');
const catalog = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { byId, bySlug } = buildSlugs(catalog.data);
const request = globalThis.fetch;
// Facultatif : répertoire contenant les huit exports fr.json, en.json, etc.
const exportsByLang = new Map();
for (const lang of ['fr','en','de','es','it','nl','pl','pt']) {
    exportsByLang.set(lang, process.argv[3] ? JSON.parse(readFileSync(process.argv[3] + '/' + lang + '.json', 'utf8')) : catalog);
}
globalThis.fetch = async url => ({ ok: true, json: async () => url.includes('/export?') ? exportsByLang.get(new URL(url).searchParams.get('lang')) : { data: [] } });
process.env.TRUSTI_PUBLIC_API = 'https://test.invalid';
const app = express();
mountAppPages(app, process.cwd());
const server = app.listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const get = path => request('http://127.0.0.1:' + server.address().port + path, { redirect: 'manual' });
try {
    const xml = await (await get('/sitemap-applications.xml')).text();
    const urls = new Set([...xml.matchAll(/<loc>https:\/\/trusti-score.eu([^<]+)<\/loc>/g)].map(m => m[1]));
    for (const [key,,from,to] of selections) {
        assert(urls.has('/alternatives/' + key), key);
        for (const slug of (from + ' ' + to).split(' ')) assert(bySlug.has(slug), slug);
    }
    assert(urls.has('/migrations/gmail-vers-proton-mail'));
    assert(urls.has('/comparatifs/gmail-vs-proton-mail'));
    for (const path of urls) {
        const response = await get(path);
        assert.equal(response.status, 200, path);
        const html = await response.text();
        assert(html.includes('rel="canonical" href="https://trusti-score.eu' + path + '"'), path);
        if (path.includes('/comparatifs/')) {
            assert.equal((html.match(/<th scope="row">/g) || []).length, 9, path);
            assert.equal((html.match(/rel="alternate" hreflang=/g) || []).length, 9, path);
        }
        if (path.startsWith('/migrations/')) {
            assert(html.includes('<ol><li>') && html.includes('Source —'), path);
            assert(!html.includes('[object Object]') && !html.includes('**'), path);
        }
        for (const [,link] of html.matchAll(/href="(\/(?:[a-z]{2}\/)?(?:applications|categories|alternatives|comparatifs|migrations)[^"]*)"/g)) assert(urls.has(link), link);
    }
    let redirects = 0;
    for (const [id,slug] of byId) {
        if (!/^[a-f][a-f0-9-]{35}$/.test(id)) continue;
        assert.notEqual(id, slug);
        for (const lang of ['', '/en','/de','/es','/it','/nl','/pl','/pt']) {
            const response = await get(lang + '/applications/' + id);
            assert.equal(response.status, 301);
            assert.equal(response.headers.get('location'), lang + '/applications/' + slug);
            await response.text();
            redirects++;
        }
    }
    for (const file of readdirSync('articles').filter(f => f.endsWith('.html'))) {
        const html = readFileSync('articles/' + file, 'utf8');
        assert(!html.includes('app.trusti-score.eu/?app='));
        for (const [,slug,id] of html.matchAll(/href="\/applications\/([^"]+)" data-app="([^"]+)"/g)) assert.equal(byId.get(id), slug);
    }
    assert.equal((await get('/alternatives/inconnue')).status, 404);
    console.log(urls.size, 'URL,', redirects, 'redirections,', selections.length, 'sélections');
} finally {
    server.close();
}
