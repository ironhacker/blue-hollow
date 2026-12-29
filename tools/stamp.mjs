// Writes version.json: a short hash of every file the game loads. Run before publishing: npm run stamp -- "what changed"
import { createHash } from 'node:crypto'; import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), files = {};
for (const d of ['src', 'assets']) for (const f of readdirSync(new URL(d, root)).sort()) files[d+'/'+f] = createHash('sha1').update(readFileSync(new URL(d+'/'+f, root))).digest('hex').slice(0, 10);
writeFileSync(new URL('version.json', root), JSON.stringify({ news: process.argv[2] ?? '', files }, null, 1)+'\n');
let n = 7; for (const c of Object.values(files).join('')) n = (n*31+c.charCodeAt(0))%1679616; console.log(`Version ${n.toString(36).padStart(4,'0')}`);      // as shown on the start screen (index.html), the Controls page and in the notes
