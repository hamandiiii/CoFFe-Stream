import { cp, mkdir, rm, copyFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(root, '..');
const out = path.join(root, 'dist');

await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'download'), { recursive: true });
await mkdir(path.join(out, 'privacy'), { recursive: true });
await mkdir(path.join(out, 'changelog'), { recursive: true });
await mkdir(path.join(out, 'demo'), { recursive: true });
await mkdir(path.join(out, 'assets'), { recursive: true });

for (const file of ['index.html', 'download/index.html', 'privacy/index.html', 'changelog/index.html', 'demo/index.html', 'styles.css', 'app.js', 'demo.js', '_headers', '_redirects', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest']) {
  const source = path.join(root, file);
  if (existsSync(source)) {
    const target = path.join(out, file);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target);
  }
}

await cp(path.join(repo, 'docs', 'screenshots'), path.join(out, 'assets', 'screenshots'), { recursive: true });
await cp(path.join(repo, 'assets', 'applogo'), path.join(out, 'assets', 'applogo'), { recursive: true });
await mkdir(path.join(out, 'assets', 'images'), { recursive: true });
await copyFile(
  path.join(repo, 'assets', 'images', 'coffe-house-iptv.webp'),
  path.join(out, 'assets', 'images', 'coffe-house-iptv.webp'),
);

const htmlFiles = ['index.html', 'download/index.html', 'privacy/index.html', 'changelog/index.html', 'demo/index.html'];
for (const file of htmlFiles) {
  const target = path.join(out, file);
  const html = await readFile(target, 'utf8');
  await writeFile(target, html.replaceAll('https://coffe-house-stream.pages.dev', 'https://coffe-house-stream.pages.dev'), 'utf8');
}
