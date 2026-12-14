// Composants communs à la rubrique et aux articles, ajoutés lors du build Docker.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = process.argv[2] || 'articles';
for (const name of readdirSync(directory)) {
    if (!name.endsWith('.html')) continue;
    const path = join(directory, name);
    const html = readFileSync(path, 'utf8');
    const tags = [];
    if (name !== 'index.html' && !html.includes('/assets/article-share.js')) {
        tags.push('<script defer src="/assets/article-share.js"></script>');
    }
    if (!html.includes('stats.trusti-score.eu/script.js')) {
        tags.push('<script defer src="https://stats.trusti-score.eu/script.js" data-website-id="24fd6658-d4a6-4fd6-9fc6-410264c3a02c" data-domains="trusti-score.eu" data-exclude-search="true" data-exclude-hash="true" referrerpolicy="no-referrer"></script>');
    }
    if (!html.includes('/assets/article-analytics.js')) {
        tags.push('<script defer src="/assets/article-analytics.js"></script>');
    }
    if (tags.length) writeFileSync(path, html.replace(/<\/head>/i, tags.join('\n') + '\n</head>'));
}
