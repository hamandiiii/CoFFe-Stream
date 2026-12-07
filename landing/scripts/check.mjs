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
for (const text of ['CoFFe House', 'data-ar="قريبًا" data-en="Coming soon"', 'المميزات', 'معاينة الويب', 'data-en=']) {
  if (!index.includes(text)) throw new Error(`Missing landing copy: ${text}`);
}
for (const route of [
  'href="#features"',
  'href="#screens"',
  'href="#platforms"',
  'href="/demo/"',
  'href="/privacy/"',
  'href="/changelog/"',
]) {
  if (!index.includes(route)) throw new Error(`Missing landing route: ${route}`);
}
if (!index.includes('/assets/images/coffe-house-iptv.webp')) {
  throw new Error('Missing new CoFFe House brand art in the landing page.');
}
for (const text of ['CoFFe House']) {
  if (!index.includes(text)) throw new Error(`Missing landing brand: ${text}`);
}
for (const text of ['أفلامك ومسلسلاتك، في مكان واحد.', 'Movies and series, all in one place.']) {
  if (index.includes(text)) throw new Error(`Outdated landing headline: ${text}`);
}
for (const text of [
  'Every story.',
  'One quest.',
  'Movies, series and live TV in one free app. Download offline, watch with subtitles and pick up where you left off.',
  '100% free',
  'No account needed',
  'Phones, Windows &amp; TV',
  'class="hero-highlights"',
]) {
  if (!index.includes(text)) throw new Error(`Missing hero promotional copy: ${text}`);
}
for (const text of ['بيانات العناوين والصور في المعاينة من TMDB', 'Preview titles and images are from TMDB', 'تفاصيل نسخة سطح المكتب قريبًا', 'desktop release details are coming soon']) {
  if (index.includes(text)) throw new Error(`Outdated landing copy: ${text}`);
}
for (const text of ['هل أحتاج إلى إنشاء حساب لاستخدام التطبيق؟', 'Do I need an account to use the app?', 'لا، لا يتطلب التطبيق إنشاء حساب.', 'No, the app does not require an account.']) {
  if (!index.includes(text)) throw new Error(`Missing account FAQ: ${text}`);
}
for (const text of ['instagram.com/3vyz', 'snapchat.com/add/hamandiiii', 'social-link--instagram', 'social-link--snapchat', '<svg viewBox="0 0 24 24" aria-hidden="true">']) {
  if (!index.includes(text)) throw new Error(`Missing social link: ${text}`);
}
const expectedFeatures = [
  ['مكتبة العناوين', 'Title library', 'أفلام ومسلسلات مرتبة حسب التصنيف.', 'Browse movies and series by category.'],
  ['الجديد والقادم', 'New and upcoming', 'تابع الإضافات ومواعيد العرض.', 'Keep up with new and upcoming titles.'],
  ['الأكثر رواجًا', 'Trending', 'اكتشف العناوين التي تحظى بالاهتمام.', 'Explore titles gaining attention.'],
  ['تذكيرات الإصدار', 'Release reminders', 'احفظ مواعيد عرض الأعمال القادمة.', 'Save release dates for upcoming titles.'],
  ['تنزيلات داخل التطبيق', 'In-app downloads', 'احفظ المحتوى للمشاهدة لاحقًا.', 'Save content to watch later.'],
  ['قنوات مباشرة', 'Live TV', 'تابع القنوات التلفزيونية من التطبيق.', 'Watch live television channels in the app.'],
  ['بحث العناوين', 'Title search', 'ابحث عن الأفلام والمسلسلات.', 'Search across movies and series.'],
  ['قائمتي', 'My List', 'احفظ عناوينك وتابع تقدم المشاهدة.', 'Save titles and track your watch progress.'],
  ['على عدة أجهزة', 'Across devices', 'تجربة ملائمة للهاتف والكمبيوتر والتلفزيون.', 'Designed for mobile, desktop, and TV.'],
  ['إعدادات المشاهدة', 'Playback settings', 'اضبط الترجمة والجودة ونسبة العرض.', 'Adjust subtitles, quality, and aspect ratio.'],
  ['واجهة واضحة', 'Clear interface', 'تصفح منظم وسهل الاستخدام.', 'Organized browsing, designed to be clear.'],
];
const featureCards = [...index.matchAll(/<article class="card feature-card" data-reveal>([\s\S]*?)<\/article>/g)];
if (featureCards.length !== expectedFeatures.length) {
  throw new Error(`Expected ${expectedFeatures.length} feature cards, found ${featureCards.length}.`);
}
for (const [index, [arTitle, enTitle, arDescription, enDescription]] of expectedFeatures.entries()) {
  const card = featureCards[index][1];
  const title = card.match(/<h3 data-ar="([^"]*)" data-en="([^"]*)">/);
  const description = card.match(/<p data-ar="([^"]*)" data-en="([^"]*)">/);
  const decodeAttribute = (value) => value.replaceAll('&amp;', '&');
  if (!title || !description ||
      decodeAttribute(title[1]) !== arTitle ||
      decodeAttribute(title[2]) !== enTitle ||
      decodeAttribute(description[1]) !== arDescription ||
      decodeAttribute(description[2]) !== enDescription) {
    throw new Error(`Feature card ${index + 1} has missing or incorrect bilingual copy.`);
  }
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
for (const text of ['data-view="home"', 'data-view="search"', 'data-search-input', 'للعرض فقط']) {
  if (!demo.includes(text)) throw new Error(`Missing demo requirement: ${text}`);
}
for (const text of ['بيانات العناوين والصور مقدمة من TMDB', 'Movie and TV titles and images are provided by TMDB', 'هذا المنتج غير معتمد أو مدعوم من TMDB', 'This product is not endorsed or supported by TMDB']) {
  if (demo.includes(text)) throw new Error(`Outdated demo attribution: ${text}`);
}
for (const text of ['بيانات تجريبية', 'بيانات محلية فقط', 'ما فيه مشغّل']) {
  if (demo.includes(text)) throw new Error(`Outdated demo copy: ${text}`);
}

const privacy = await readFile(path.join(dist, 'privacy/index.html'), 'utf8');
for (const text of [
  'data-ar="سياسة الخصوصية" data-en="Privacy Policy"',
  'يحفظ التطبيق تفضيلاتك، مثل المفضلة وتقدم المشاهدة والتنزيلات والإعدادات، على جهازك.',
  'The app stores preferences such as favorites, watch progress, downloads, and settings on your device.',
  'الحساب والبيانات',
  'لا يتطلب التطبيق إنشاء حساب. تُحفظ تفضيلاتك، مثل المفضلة وتقدم المشاهدة، على جهازك.',
  'Accounts and data',
  'The app does not require an account. Your preferences, such as favorites and watch progress, are stored on your device.',
  'تحديث سياسة الخصوصية',
  'إذا تغيّرت سياسة الخصوصية، سننشر النسخة المحدّثة في هذه الصفحة.',
  'Privacy policy updates',
  'If this privacy policy changes, we will publish the updated version on this page.',
]) {
  if (!privacy.includes(text)) throw new Error(`Missing privacy policy copy: ${text}`);
}
for (const text of ['سياسة خصوصية واضحة ومختصرة', 'A clear, short privacy note', 'قد يحفظ التطبيق', 'The app may store']) {
  if (privacy.includes(text)) throw new Error(`Outdated privacy policy copy: ${text}`);
}
for (const text of ['قد يتصل التطبيق بخدمات خارجية', 'The app may contact third-party services', 'قد تتحقق الصفحة والتطبيق من GitHub Releases', 'The page and app may check GitHub Releases']) {
  if (privacy.includes(text)) throw new Error(`Outdated privacy policy copy: ${text}`);
}
for (const text of ['قد يسجل مزود الاستضافة بيانات تقنية أساسية لطلبات الموقع', 'The hosting provider may log basic technical information about site requests']) {
  if (privacy.includes(text)) throw new Error(`Outdated hosting disclosure: ${text}`);
}

const download = await readFile(path.join(dist, 'download/index.html'), 'utf8');
for (const text of ['التنزيل قريبًا.', 'Downloads are coming soon.', 'العودة إلى الرئيسية', 'Back to home', 'href="/"']) {
  if (!download.includes(text)) throw new Error(`Missing download status: ${text}`);
}
for (const text of ['تنزيل APK', 'Download APK']) {
  if (download.includes(text)) throw new Error(`Outdated download copy: ${text}`);
}

const redirects = await readFile(path.join(dist, '_redirects'), 'utf8');
for (const route of ['/demo /demo/index.html 200', '/demo/ /demo/index.html 200']) {
  if (!redirects.includes(route)) throw new Error(`Missing static route mapping: ${route}`);
}

const appJs = await readFile(path.join(dist, 'app.js'), 'utf8');
for (const text of ["[data-language-toggle]", '[data-ar-alt][data-en-alt]', 'IntersectionObserver', 'prefers-reduced-motion']) {
  if (!appJs.includes(text)) throw new Error(`Missing landing interaction: ${text}`);
}
const styles = await readFile(path.join(dist, 'styles.css'), 'utf8');
for (const text of ['.feature-grid', 'scroll-snap-type', 'prefers-reduced-motion', '.hero-backdrop', 'body:not(.demo-page) main { flex: 1 0 auto; }', 'calc(100vh - 72px)', 'width: min(480px, 100%)', 'height: auto; object-fit: contain', 'width: min(320px, 86vw)']) {
  if (!styles.includes(text)) throw new Error(`Missing landing styling: ${text}`);
}

const catalogFunction = path.join(root, '..', 'functions', 'api', 'demo-catalog.js');
await access(catalogFunction);
const catalogSource = await readFile(catalogFunction, 'utf8');
for (const text of ['TMDB_API_KEY', 'env?.TMDB', '/trending/all/week', '/search/multi']) {
  if (!catalogSource.includes(text)) throw new Error(`Missing TMDB catalog behavior: ${text}`);
}

console.log(`Landing check passed: ${required.length} required files, TMDB catalog function, and demo markup.`);
