/**
 * Preflight for MSI builds.
 *
 * The Electron shell talks to the renderer through `window.coffeDesktop` and
 * plays HLS with hls.js. Both live in `*.web.ts(x)` files and are only present
 * when the web export is generated from this repo. A stale export (for example
 * one copied from another folder or an older branch) still boots and shows the
 * home screen, but downloads, storage settings and playback silently fail.
 *
 * Run automatically before `npm run dist:msi` / `npm run dist`.
 */
const fs = require('node:fs');
const path = require('node:path');

const webRoot = path.resolve(__dirname, '..', 'dist-web');
const indexPath = path.join(webRoot, 'index.html');
const required = [
  ['coffeDesktop', 'Electron bridge (src/**/*.web.tsx)'],
  ['hls.js', 'HLS player (VideoPlayer.web.tsx)'],
  ['[DownloadService:web]', 'desktop download service (DownloadService.web.ts)'],
  ['api.themoviedb.org', 'TMDB config (.env → EXPO_PUBLIC_TMDB_BASE_URL)'],
  ['hls-required-headers', 'header-aware HLS preflight (403 fix)'],
];

function fail(message) {
  console.error(`[check-web-bundle] ${message}`);
  process.exit(1);
}

if (!fs.existsSync(indexPath)) {
  fail(`missing ${indexPath}. Run: npx expo export --platform web --output-dir dist-web --clear`);
}

const html = fs.readFileSync(indexPath, 'utf8');
const match = html.match(/<script[^>]+src="\/?([^"]+\.js)"/);
if (!match) fail('index.html does not reference a JS bundle');

const bundlePath = path.join(webRoot, match[1]);
if (!fs.existsSync(bundlePath)) fail(`missing ${bundlePath}`);

const bundle = fs.readFileSync(bundlePath, 'utf8');
const missing = required.filter(([needle]) => !bundle.includes(needle));
if (missing.length) {
  fail(
    `${path.relative(process.cwd(), bundlePath)} is stale — missing ${missing
      .map(([needle, label]) => `${label} ("${needle}")`)
      .join(', ')}.\n` +
      'Regenerate it with: npx expo export --platform web --output-dir dist-web --clear',
  );
}

console.log(
  `[check-web-bundle] OK: ${path.relative(process.cwd(), bundlePath)} (${bundle.length} bytes)`,
);
