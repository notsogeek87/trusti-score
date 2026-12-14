// Ajouter le composant commun aux articles qui ne le chargent pas déjà.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = process.argv[2] || 'articles';
for (const name of readdirSync(directory)) {
    if (!name.endsWith('.html') || name === 'index.html') continue;
    const path = join(directory, name);
    const html = readFileSync(path, 'utf8');
    if (html.includes('/assets/article-share.js')) continue;
    const tag = '<script defer src="/assets/article-share.js"></script>';
    writeFileSync(path, html.replace(/<\/head>/i, tag + '\n</head>'));
}
