import { writeFileSync } from 'node:fs';
import { downloadCatalogue, readSnapshot } from '../backend/app-pages.js';

const file = new URL('../backend/catalogue.json', import.meta.url);
const exports = await downloadCatalogue();
writeFileSync(file, JSON.stringify({ at: Date.now(), exports }));
readSnapshot(file);
