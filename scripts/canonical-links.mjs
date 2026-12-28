// Au build, pointer directement sur les pages indexables, y compris les liens de langue.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] || 'public';
const site = 'https://trusti-score.eu';
const xml = readFileSync(join(root, 'sitemap.xml'), 'utf8');
const targets = new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]));
for (const name of readdirSync(root, { recursive: true })) {
    if (!name.endsWith('.html')) continue;
    const file = join(root, name);
    const html = readFileSync(file, 'utf8');
    const linked = html.replace(/(<a\b[^>]*?\shref=")([^"]+\.html(?:[?#][^"]*)?)"/gi, (original, start, href) => {
        const url = new URL(href, site + '/' + name);
        const path = url.pathname.replace(/(\/)(?:index)\.html$/, '$1').replace(/\.html$/, '');
        if (url.origin !== site || !targets.has(site + path)) return original;
        return start + path + url.search + url.hash + '"';
    });
    if (linked !== html) writeFileSync(file, linked);
}
