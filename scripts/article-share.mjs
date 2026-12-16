// Composants communs à la rubrique et aux articles, ajoutés lors du build Docker.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = process.argv[2] || 'articles';
for (const name of readdirSync(directory)) {
    if (!name.endsWith('.html')) continue;
    const path = join(directory, name);
    let html = readFileSync(path, 'utf8');
    const tags = [];
    if (name !== 'index.html') {
        // Même composant pour les anciens guides et les nouvelles pages.
        html = html.replace(/<script\b[^>]*\bsrc=["']\/assets\/article-share\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>\s*/gi, '');
        if (!html.includes('/assets/article-share.css')) {
            tags.push('<link rel="stylesheet" href="/assets/article-share.css?v=1">');
        }
        tags.push('<script defer src="/assets/article-share.js?v=5"></script>');
    }
    if (!html.includes('stats.trusti-score.eu/script.js')) {
        tags.push('<script defer src="https://stats.trusti-score.eu/script.js" data-website-id="24fd6658-d4a6-4fd6-9fc6-410264c3a02c" data-domains="trusti-score.eu" data-exclude-search="true" data-exclude-hash="true" referrerpolicy="no-referrer"></script>');
    }
    if (!html.includes('/assets/article-analytics.js')) {
        tags.push('<script defer src="/assets/article-analytics.js"></script>');
    }
    if (!tags.length) continue;
    const insert = tags.join('\n') + '\n';
    const anchor = /<\/head>/i.test(html) ? /<\/head>/i : /<body\b/i;
    writeFileSync(path, anchor.test(html) ? html.replace(anchor, match => insert + match) : html + insert);
}
