import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const required = [
  'index.html','download/index.html','privacy/index.html','changelog/index.html','demo/index.html',
  'styles.css','app.js','demo.js','_headers','_redirects','robots.txt','sitemap.xml','manifest.webmanifest',
];
for (const file of required) await access(path.join(dist, file));

const read = (file) => readFile(path.join(dist, file), 'utf8');
const index = await read('index.html');
const download = await read('download/index.html');
const privacy = await read('privacy/index.html');
const changelog = await read('changelog/index.html');
const demo = await read('demo/index.html');
const styles = await read('styles.css');
const appJs = await read('app.js');
const manifest = JSON.parse(await read('manifest.webmanifest'));

const must = (html, text, label) => { if (!html.includes(text)) throw new Error(`Missing ${label}: ${text}`); };
const mustNot = (html, text, label) => { if (html.includes(text)) throw new Error(`Unexpected ${label}: ${text}`); };

for (const t of ['CoFFe House','data-language-toggle','Explore Web Preview','Discover Features','lang="ar"','dir="rtl"']) must(index,t,'index');
for (const route of ['href="#features"','href="#showcase"','href="#platforms"','href="#updates"','href="#faq"','href="./demo/"','href="./privacy/"','href="./changelog/"']) must(index,route,'index route');
for (const id of ['id="features"','id="showcase"','id="platforms"','id="updates"','id="faq"']) must(index,id,'section');

for (const feature of ['Movies','TV Shows','Live TV','Advanced Video Player','Offline Downloads','Watchlist','Continue Watching','Release Reminders','Multiple Browsing Layouts','Android TV','Remote Navigation']) must(index,feature,'feature');
for (const name of ['>Android<','iPhone','iPad','data-en="Web"','data-en="Desktop"','>Android TV<']) must(index,name,'platform');
must(index,'Available now','platform status');
must(index,'Coming soon','platform status');

for (const img of ['./assets/screenshots/home.jpeg','./assets/screenshots/new.jpeg','./assets/screenshots/downloads.jpeg']) must(index,img,'screenshot');
must(index,'./assets/images/coffe-house-hero.jpg','hero image');

for (const t of ['instagram.com/3vyz','snapchat.com/add/hamandiiii','Powered by','Hamad']) must(index,t,'footer');
for (const page of [download,privacy,changelog,demo]) must(page,'Powered by','footer');

for (const page of [index,download,privacy,changelog,demo]) {
  must(page,'data-ar=','bilingual'); must(page,'data-en=','bilingual'); must(page,'data-language-toggle','language toggle');
}
for (const page of [index,download,privacy,changelog,demo]) { mustNot(page,'????','mojibake'); mustNot(page,'ط¨ط','mojibake'); }

must(download,'Official releases are coming soon.','download');
must(download,'Back to home','download');
must(privacy,'Privacy Policy','privacy');
must(privacy,'CoFFe House does not require an account.','privacy');
must(changelog,'data-releases','changelog');
must(changelog,"What's new in CoFFe House?",'changelog');
for (const t of ['data-demo','data-view="home"','data-view="search"','data-search-input','data-filters','data-title-list','data-detail-dialog','Preview only']) must(demo,t,'demo');

for (const file of ['assets/images/coffe-house-hero.jpg','assets/applogo/coffe-house-icon-192.png','assets/applogo/coffe-house-icon-512.png','assets/applogo/coffe-house-maskable.png','assets/screenshots/home.jpeg','assets/screenshots/new.jpeg','assets/screenshots/downloads.jpeg']) await access(path.join(dist,file));

if (manifest.theme_color !== '#0b0d10') throw new Error(`Unexpected theme_color: ${manifest.theme_color}`);
if (!manifest.icons?.some((icon) => icon.sizes === '192x192')) throw new Error('Missing 192px icon');
if (!manifest.icons?.some((icon) => icon.purpose === 'maskable')) throw new Error('Missing maskable icon');

const redirects = await read('_redirects');
for (const route of ['/demo /demo/index.html 200','/demo/ /demo/index.html 200','/privacy /privacy/index.html 200','/changelog /changelog/index.html 200']) must(redirects,route,'redirect');

for (const t of ['[data-language-toggle]','data-mobile-panel','IntersectionObserver','prefers-reduced-motion','coffe-language-change']) must(appJs,t,'app.js');
for (const t of ['.site-header','.btn-primary','.features-grid','.platforms-grid','.faq-item','.demo-shell','prefers-reduced-motion']) must(styles,t,'styles');

const catalogSource = await readFile(path.join(root,'..','functions','api','demo-catalog.js'),'utf8');
for (const t of ['TMDB_API_KEY','/trending/all/week','/search/multi']) must(catalogSource,t,'demo catalog');
await access(path.join(root,'..','functions','api','releases.js'));

console.log(`Landing check passed (${required.length} required files verified).`);
