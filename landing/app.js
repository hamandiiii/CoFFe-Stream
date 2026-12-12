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
    element.textContent = element.getAttribute(`data-${currentLanguage}`);
  });
  document.querySelectorAll('[data-ar-placeholder][data-en-placeholder]').forEach((element) => {
    element.setAttribute('placeholder', element.getAttribute(`data-${currentLanguage}-placeholder`));
  });
  document.querySelectorAll('[data-ar-label][data-en-label]').forEach((element) => {
    element.setAttribute('aria-label', element.getAttribute(`data-${currentLanguage}-label`));
  });
  document.querySelectorAll('[data-ar-alt][data-en-alt]').forEach((element) => {
    element.setAttribute('alt', element.getAttribute(`data-${currentLanguage}-alt`));
  });
  document.querySelectorAll('[data-language-toggle]').forEach((button) => {
    button.textContent = currentLanguage === 'ar' ? 'EN' : 'عربي';
    button.setAttribute('aria-label', currentLanguage === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
  });
  document.dispatchEvent(new CustomEvent('coffe-language-change', { detail: { language: currentLanguage } }));
  renderReleases();
}

document.querySelectorAll('[data-language-toggle]').forEach((button) => {
  button.addEventListener('click', () => applyLanguage(currentLanguage === 'ar' ? 'en' : 'ar'));
});

try {
  const savedLanguage = localStorage.getItem(languageKey);
  if (savedLanguage === 'ar' || savedLanguage === 'en') currentLanguage = savedLanguage;
} catch (error) {
  // ignore storage errors
}

const releasesRoot = document.querySelector('[data-releases]');
let releases = null;

function renderReleases() {
  if (!releasesRoot) return;
  if (releases === null) {
    releasesRoot.innerHTML = `<div class="release"><small>${currentLanguage === 'ar' ? 'آخر الإصدارات' : 'Latest releases'}</small><h3>${currentLanguage === 'ar' ? 'جارٍ تحميل التحديثات...' : 'Loading updates...'}</h3><p>${currentLanguage === 'ar' ? 'لحظات بسيطة.' : 'Just a moment.'}</p></div>`;
    return;
  }
  if (releases.length === 0) {
    releasesRoot.innerHTML = `<div class="release"><small>${currentLanguage === 'ar' ? 'الإصدارات' : 'Releases'}</small><h3>${currentLanguage === 'ar' ? 'قريبًا' : 'Coming soon'}</h3><p>${currentLanguage === 'ar' ? 'سيتم نشر الإصدارات الرسمية هنا قريبًا.' : 'Official releases will appear here soon.'}</p></div>`;
    return;
  }
  releasesRoot.innerHTML = releases.map((release) => `
    <div class="release">
      <small>${escapeHtml(release.tag_name || release.name || (currentLanguage === 'ar' ? 'إصدار' : 'Release'))}</small>
      <h3>${escapeHtml(release.name || (currentLanguage === 'ar' ? 'إصدار جديد' : 'New release'))}</h3>
      <p>${escapeHtml((release.body || '').split('\n').filter(Boolean).slice(0, 2).join(' · ').slice(0, 180) || (currentLanguage === 'ar' ? 'تفاصيل الإصدار ستتوفر قريبًا.' : 'Release details will be available soon.'))}</p>
    </div>
  `).join('');
}

if (releasesRoot) {
  renderReleases();
  fetch('./api/releases', { headers: { Accept: 'application/vnd.github+json' } })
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
      releasesRoot.innerHTML = `<div class="release"><small>${currentLanguage === 'ar' ? 'الإصدارات' : 'Releases'}</small><h3>${currentLanguage === 'ar' ? 'قريبًا' : 'Coming soon'}</h3><p>${currentLanguage === 'ar' ? 'سيتم نشر الإصدارات الرسمية هنا قريبًا.' : 'Official releases will appear here soon.'}</p></div>`;
    });
}

function escapeHtml(value) {
  const node = document.createElement('div');
  node.textContent = value == null ? '' : String(value);
  return node.innerHTML;
}

applyLanguage(currentLanguage);
