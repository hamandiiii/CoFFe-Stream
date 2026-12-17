const languageKey = 'coffe-house-language';
let currentLanguage = document.documentElement.lang === 'en' ? 'en' : 'ar';

document.documentElement.classList.add('js');

const revealTargets = document.querySelectorAll('[data-reveal]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!('IntersectionObserver' in window) || reducedMotion) {
  revealTargets.forEach((element) => element.classList.add('is-visible'));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -36px 0px', threshold: 0.12 });
  revealTargets.forEach((element) => revealObserver.observe(element));
}

function applyLanguage(language) {
  currentLanguage = language === 'en' ? 'en' : 'ar';
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === 'ar' ? 'rtl' : 'ltr';
  try {
    localStorage.setItem(languageKey, currentLanguage);
  } catch (error) {
    // ignore storage errors
  }

  document.querySelectorAll('[data-ar][data-en]').forEach((element) => {
    const value = element.getAttribute(`data-${currentLanguage}`);
    if (value != null) element.textContent = value;
  });
  document.querySelectorAll('[data-ar-placeholder][data-en-placeholder]').forEach((element) => {
    const value = element.getAttribute(`data-${currentLanguage}-placeholder`);
    if (value != null) element.setAttribute('placeholder', value);
  });
  document.querySelectorAll('[data-ar-label][data-en-label]').forEach((element) => {
    const value = element.getAttribute(`data-${currentLanguage}-label`);
    if (value != null) element.setAttribute('aria-label', value);
  });
  document.querySelectorAll('[data-ar-alt][data-en-alt]').forEach((element) => {
    const value = element.getAttribute(`data-${currentLanguage}-alt`);
    if (value != null) element.setAttribute('alt', value);
  });

  document.querySelectorAll('[data-language-toggle]').forEach((button) => {
    button.textContent = currentLanguage === 'ar' ? 'EN' : 'AR';
    button.setAttribute(
      'aria-label',
      currentLanguage === 'ar' ? 'Switch to English' : 'التبديل إلى العربية',
    );
  });

  syncMenuLabel();
  document.dispatchEvent(new CustomEvent('coffe-language-change', { detail: { language: currentLanguage } }));
  renderReleases();
}

document.querySelectorAll('[data-language-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    applyLanguage(currentLanguage === 'ar' ? 'en' : 'ar');
  });
});

try {
  const savedLanguage = localStorage.getItem(languageKey);
  if (savedLanguage === 'ar' || savedLanguage === 'en') currentLanguage = savedLanguage;
} catch (error) {
  // ignore storage errors
}

/* Header / mobile menu */
const header = document.querySelector('[data-header]');
const menuToggle = document.querySelector('[data-menu-toggle]');
const mobilePanel = document.querySelector('[data-mobile-panel]');

function syncMenuLabel() {
  if (!menuToggle) return;
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  if (currentLanguage === 'ar') {
    menuToggle.setAttribute('aria-label', isOpen ? 'إغلاق القائمة' : 'فتح القائمة');
  } else {
    menuToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  }
}

function setMenu(open) {
  if (!menuToggle || !mobilePanel) return;
  menuToggle.setAttribute('aria-expanded', String(open));
  mobilePanel.classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
  syncMenuLabel();
}

if (menuToggle && mobilePanel) {
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    setMenu(!isOpen);
  });

  mobilePanel.querySelectorAll('[data-mobile-link], a[href]').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 980) setMenu(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });
}

function syncHeader() {
  if (!header) return;
  header.classList.toggle('scrolled', window.scrollY > 10);
}
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });

/* Releases */
const releasesRoot = document.querySelector('[data-releases]');
let releases = null;

function renderReleases() {
  if (!releasesRoot) return;
  if (releases === null) {
    releasesRoot.innerHTML = `<div class="release"><div class="release-meta"><span class="release-tag">${currentLanguage === 'ar' ? 'جارٍ التحميل' : 'Loading'}</span></div><h3>${currentLanguage === 'ar' ? 'جارٍ تحميل آخر التحديثات...' : 'Loading latest updates...'}</h3><p>${currentLanguage === 'ar' ? 'لحظات بسيطة.' : 'Just a moment.'}</p></div>`;
    return;
  }
  if (releases.length === 0) {
    releasesRoot.innerHTML = `<div class="release"><div class="release-meta"><span class="release-tag">${currentLanguage === 'ar' ? 'قريبًا' : 'Coming soon'}</span></div><h3>${currentLanguage === 'ar' ? 'ستظهر الإصدارات الرسمية هنا قريبًا' : 'Official releases will appear here soon'}</h3><p>${currentLanguage === 'ar' ? 'تابع هذه الصفحة لمعرفة آخر الإصدارات والملاحظات.' : 'Check back here for the latest releases and notes.'}</p></div>`;
    return;
  }

  releasesRoot.innerHTML = releases.map((release) => {
    const tag = release.tag_name || release.name || (currentLanguage === 'ar' ? 'إصدار' : 'Release');
    const title = release.name || tag;
    const body = (release.body || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(' • ')
      .slice(0, 180);
    return `
      <article class="release">
        <div class="release-meta"><span class="release-tag">${escapeHtml(tag)}</span></div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(body || (currentLanguage === 'ar' ? 'تفاصيل هذا الإصدار متاحة في سجل التحديثات.' : 'Details for this release are available in the changelog.'))}</p>
      </article>
    `;
  }).join('');
}

if (releasesRoot) {
  renderReleases();
  fetch('./api/releases', { headers: { Accept: 'application/json' } })
    .then((response) => {
      if (!response.ok) throw new Error(`Release request failed: ${response.status}`);
      return response.json();
    })
    .then((data) => {
      releases = Array.isArray(data) ? data : [];
      renderReleases();
    })
    .catch(() => {
      releases = [];
      renderReleases();
    });
}

function escapeHtml(value) {
  const node = document.createElement('div');
  node.textContent = value == null ? '' : String(value);
  return node.innerHTML;
}

applyLanguage(currentLanguage);
