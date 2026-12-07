import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const required = [
  'index.html',
  'download/index.html',
  'privacy/index.html',
  'changelog/index.html',
  'demo/index.html',
  'styles.css',
  'app.js',
  'demo.js',
  '_headers',
  '_redirects',
  'robots.txt',
  'sitemap.xml',
];

for (const file of required) {
  await access(path.join(dist, file));
}

const index = await readFile(path.join(dist, 'index.html'), 'utf8');
for (const text of ['CoFFe House', 'حمّل التطبيق', 'المميزات', 'جرّب المعاينة', 'data-en=']) {
  if (!index.includes(text)) throw new Error(`Missing landing copy: ${text}`);
}

const demo = await readFile(path.join(dist, 'demo/index.html'), 'utf8');
for (const text of ['data-view="home"', 'data-view="search"', 'data-search-input', 'ما فيه مشغّل']) {
  if (!demo.includes(text)) throw new Error(`Missing demo requirement: ${text}`);
}

const redirects = await readFile(path.join(dist, '_redirects'), 'utf8');
for (const route of ['/demo /demo/index.html 200', '/demo/ /demo/index.html 200']) {
  if (!redirects.includes(route)) throw new Error(`Missing static route mapping: ${route}`);
}

console.log(`Landing check passed: ${required.length} required files and bilingual demo markup.`);
