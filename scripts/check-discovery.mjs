// node scripts/check-discovery.mjs /chemin/export-fr.json
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildSlugs, mountAppPages } from '../backend/app-pages.js';

const express = createRequire(new URL('../backend/package.json', import.meta.url))('express');
const catalog = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { byId, bySlug } = buildSlugs(catalog.data);
const request = globalThis.fetch;
// Facultatif : répertoire contenant les huit exports fr.json, en.json, etc.
const exportsByLang = new Map();
for (const lang of ['fr','en','de','es','it','nl','pl','pt']) {
    exportsByLang.set(lang, process.argv[3] ? JSON.parse(readFileSync(process.argv[3] + '/' + lang + '.json', 'utf8')) : catalog);
}
const source = catalog.data.find(a => ['C','D','E'].includes(a.grade) && a.trustiUrl);
const target = catalog.data.find(a => a.grade === 'A');
assert(source && target);
globalThis.fetch = async url => {
    if (url.includes('/export?')) return { ok: true, json: async () => exportsByLang.get(new URL(url).searchParams.get('lang')) };
    const id = new URL(url).pathname.split('/').at(-2);
    if (id === String(target.id)) throw new Error('API indisponible');
    return { ok: true, json: async () => ({ data: id === String(source.id) ? [target] : [] }) };
};
process.env.TRUSTI_PUBLIC_API = 'https://test.invalid';
const app = express();
mountAppPages(app, process.cwd());
const server = app.listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const get = path => request('http://127.0.0.1:' + server.address().port + path, { redirect: 'manual' });
try {
    const profile = async a => (await get('/applications/' + byId.get(String(a.id)))).text();
    const linked = await profile(source);
    assert(linked.includes('view=alternatives') && linked.includes('view=migration'));
    const offline = await profile(target);
    assert(offline.includes('view=alternatives') && !offline.includes('view=migration'));
    const empty = await profile(catalog.data.find(a => a !== source && a !== target));
    assert(!empty.includes('view=alternatives') && !empty.includes('view=migration'));
    for (const [alias, target] of [
        ['/index.html','/'], ['/de/index.html','/de/'], ['/articles/', '/articles'],
        ['/articles/index.html','/articles'], ['/simulateur.html','/simulateur'],
        ['/articles/sauvegarder-google-drive.html','/articles/sauvegarder-google-drive'],
        ['/applications/gmail/', '/applications/gmail'], ['/en/applications/GMAIL', '/en/applications/gmail'],
    ]) {
        const response = await get(alias + '?src=site&lang=fr');
        assert.equal(response.status, 301, alias);
        assert.equal(response.headers.get('location'), target + '?src=site&lang=fr');
    }
    const metadata = new Map();
    for (const lang of exportsByLang.keys()) {
        const base = lang === 'fr' ? '/' : '/' + lang + '/';
        const home = await (await get(base)).text();
        assert(home.includes('(' + byId.size + ')</a>'), base);
        assert(home.includes('href="' + base + 'applications/gmail"'), base);
        assert.equal((home.match(/<time datetime=/g) || []).length, 3, base);
        assert(!home.includes('trustiConfig.applyToHeader()'), base);
        const page = JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'].find(o => o['@type'] === 'WebPage');
        assert.equal(page.name, home.match(/<title>(.*?)<\/title>/)[1], base);
        metadata.set(base, { titles: new Set(), descriptions: new Set() });
    }
    const xml = await (await get('/sitemap-applications.xml')).text();
    const urls = new Set([...xml.matchAll(/<loc>https:\/\/trusti-score.eu([^<]+)<\/loc>/g)].map(m => m[1]));
    assert.equal(urls.size, (byId.size + 1) * 8);
    for (const path of ['/alternatives', '/alternatives/gmail', '/categories', '/comparatifs', '/en/comparatifs/gmail-vs-proton-mail', '/migrations/gmail-vers-proton-mail']) {
        assert.equal((await get(path)).status, 404, path);
    }
    for (const path of urls) {
        const response = await get(path);
        assert.equal(response.status, 200, path);
        const html = await response.text();
        assert(html.includes('rel="canonical" href="https://trusti-score.eu' + path + '"'), path);
        if (path.includes('/applications/')) {
            const base = path.split('applications/')[0];
            const { titles, descriptions } = metadata.get(base);
            const title = html.match(/<title>(.*?)<\/title>/)[1];
            const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
            assert(!titles.has(title), title);
            assert(!descriptions.has(desc), desc);
            assert(!/undefined|\bnull\b/.test(desc), desc);
            titles.add(title);
            descriptions.add(desc);
            const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
            const page = graph.find(o => o['@type'] === 'WebPage');
            assert.equal(page.isBasedOn['@id'], 'https://trusti-score.eu/donnees-ouvertes#dataset');
            const citation = html.match(/<details class="citation">([\s\S]*?)<\/details>/)[1];
            assert(citation.includes(page.url) && !/undefined|null\/100/.test(citation));
            assert.equal(page.mainEntity['@id'], graph[0]['@id']);
            assert.equal(page.url, 'https://trusti-score.eu' + path);
        }
        if (path === '/applications/gmail') assert(html.includes('href="/articles/quitter-gmail-sans-perdre-ses-mails"'));
        if (path === '/applications/google-drive') assert(html.includes('href="/articles/sauvegarder-google-drive"'));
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
        for (const [,slug] of html.matchAll(/href="\/applications\/([^"#?]+)"/g)) assert(bySlug.has(slug), slug);
        for (const [,slug,id] of html.matchAll(/href="\/applications\/([^"]+)" data-app="([^"]+)"/g)) assert.equal(byId.get(id), slug);
    }
    assert.equal((await get('/alternatives/inconnue')).status, 404);
    console.log(urls.size, 'URL,', redirects, 'redirections,');
} finally {
    server.close();
}
