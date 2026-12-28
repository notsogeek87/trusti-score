// Exécuter depuis la racine avant publication.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const read = file => readFileSync(file, 'utf8');
const root = 'https://trusti-score.eu/';
const sitemap = read('sitemap.xml');
const listing = read('articles/index.html');
const urls = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]));
const robots = read('robots.txt');
for (const name of ['sitemap.xml', 'sitemap-applications.xml']) {
    assert(robots.includes('Sitemap: ' + root + name), name);
}
assert.equal(urls.size, [...sitemap.matchAll(/<loc>/g)].length);
for (const url of urls) assert(url.startsWith(root) && !url.includes('.html'), url);

function check(file, slug) {
    const html = read(file);
    const url = root + slug;
    assert(urls.has(url), file + ' absent du sitemap');
    assert(html.includes('rel="canonical" href="' + url + '"'), file + ' canonique');
    assert.doesNotMatch(html, /<meta\b[^>]*(noindex|nofollow|nosnippet)/i, file);
    assert.match(html, /<meta name="description" content="[^"]+"/, file);
    assert.match(html, /<title>[^<]+<\/title>/, file);
    return html;
}
for (const prefix of ['', 'de/', 'en/', 'es/', 'it/', 'nl/', 'pl/', 'pt/']) {
    const home = read(prefix + 'index.html');
    assert(home.includes('<!-- popular-apps -->') && home.includes('<!-- latest-articles -->'));
    assert.doesNotMatch(home, /<h1>TrustiScore<\/h1>|trustiConfig\.applyToHeader/);
    for (const page of ['index','simulateur','developpeurs','mentions-legales','confidentialite'])
        check(prefix + page + '.html', prefix + (page === 'index' ? '' : page));
    for (const page of ['liens','presentation'])
        assert.match(read(prefix + page + '.html'), /<meta name="robots" content="noindex/);
}
check('articles/index.html', 'articles');
for (const name of readdirSync('articles').filter(n => n.endsWith('.html') && n !== 'index.html')) {
    const slug = 'articles/' + name.slice(0,-5);
    const html = check('articles/' + name, slug);
    assert(listing.includes('href="/' + slug + '"'), name + ' absent de la rubrique');
    const article = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
        .map(m => JSON.parse(m[1])).find(x => x['@type'] === 'Article');
    assert(article?.headline && article.description && article.author?.name, name + ' JSON-LD');
    assert.equal(article.mainEntityOfPage, root + slug);
    assert.match(article.datePublished, /^\d{4}-\d\d-\d\d$/);
    assert(html.includes('datetime="' + article.datePublished + '"'), name + ' date');
    assert.match(html, /<h2>Sources[^<]*<\/h2>[\s\S]*?href="https:\/\//, name);
}
const dataPage = check('donnees-ouvertes.html', 'donnees-ouvertes');
const dataset = JSON.parse(dataPage.match(/application\/ld\+json">(.+?)<\/script>/)[1]);
assert.equal(dataset['@type'], 'Dataset');
assert.equal(dataset['@id'], root + 'donnees-ouvertes#dataset');
assert(read('llms.txt').includes(dataset.url));
for (const lang of ['fr','en','de','es','it','nl','pl','pt']) {
    const endpoint = 'https://api.trusti-score.eu/api/v1/export?lang=' + lang;
    assert(dataset.distribution.some(d => d.inLanguage === lang && d.contentUrl === endpoint));
    assert(dataPage.includes('href="' + endpoint + '"'));
    assert(read((lang === 'fr' ? '' : lang + '/') + 'developpeurs.html').includes(endpoint));
}
console.log('SEO OK · pages publiques, exclusions, articles et données ouvertes');
