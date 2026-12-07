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
if (!index.includes('/assets/images/coffe-house-iptv.webp')) {
  throw new Error('Missing new CoFFe House brand art in the landing page.');
}
for (const file of [
  'assets/images/coffe-house-iptv.webp',
  'assets/applogo/coffe-house-icon-192.png',
  'assets/applogo/coffe-house-icon-512.png',
  'assets/applogo/coffe-house-maskable.png',
]) {
  await access(path.join(dist, file));
}

const manifest = JSON.parse(await readFile(path.join(dist, 'manifest.webmanifest'), 'utf8'));
if (!manifest.icons.some((icon) => icon.sizes === '192x192')) {
  throw new Error('Missing 192px CoFFe House PWA icon.');
}
if (!manifest.icons.some((icon) => icon.purpose === 'maskable')) {
  throw new Error('Missing maskable CoFFe House PWA icon.');
}

const demo = await readFile(path.join(dist, 'demo/index.html'), 'utf8');
for (const text of ['data-view="home"', 'data-view="search"', 'data-search-input', 'للعرض فقط', 'TMDB']) {
  if (!demo.includes(text)) throw new Error(`Missing demo requirement: ${text}`);
}
for (const text of ['بيانات تجريبية', 'بيانات محلية فقط', 'ما فيه مشغّل']) {
  if (demo.includes(text)) throw new Error(`Outdated demo copy: ${text}`);
}

const redirects = await readFile(path.join(dist, '_redirects'), 'utf8');
for (const route of ['/demo /demo/index.html 200', '/demo/ /demo/index.html 200']) {
  if (!redirects.includes(route)) throw new Error(`Missing static route mapping: ${route}`);
}

const catalogFunction = path.join(root, '..', 'functions', 'api', 'demo-catalog.js');
await access(catalogFunction);
const catalogSource = await readFile(catalogFunction, 'utf8');
for (const text of ['TMDB_API_KEY', 'env?.TMDB', '/trending/all/week', '/search/multi']) {
  if (!catalogSource.includes(text)) throw new Error(`Missing TMDB catalog behavior: ${text}`);
}

console.log(`Landing check passed: ${required.length} required files, TMDB catalog function, and demo markup.`);
