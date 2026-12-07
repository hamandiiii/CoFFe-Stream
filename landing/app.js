const releasesRoot = document.querySelector('[data-releases]');

if (releasesRoot) {
  fetch('https://api.github.com/repos/hamandiiii/CoFFe-Stream/releases?per_page=3', {
    headers: { Accept: 'application/vnd.github+json' },
  })
    .then((response) => response.ok ? response.json() : [])
    .then((releases) => {
      if (!Array.isArray(releases) || releases.length === 0) {
        releasesRoot.innerHTML = '<div class="release"><small>آخر الإصدارات</small><h3>ستظهر الإصدارات المنشورة هنا قريبًا</h3></div>';
        return;
      }
      releasesRoot.innerHTML = releases.map((release) => `
        <div class="release">
          <small>${escapeHtml(release.tag_name || release.name || 'إصدار')}</small>
          <h3>${escapeHtml(release.name || 'إصدار جديد')}</h3>
          <p>${escapeHtml((release.body || '').split('\\n').slice(0, 3).join(' · ').slice(0, 220))}</p>
          <a class="button" href="${escapeAttribute(release.html_url)}" target="_blank" rel="noopener">عرض الإصدار</a>
        </div>
      `).join('');
    })
    .catch(() => {
      releasesRoot.innerHTML = '<div class="release"><small>GitHub Releases</small><h3>تعذر تحميل الإصدارات مؤقتًا</h3></div>';
    });
}

function escapeHtml(value) {
  const node = document.createElement('div');
  node.textContent = value;
  return node.innerHTML;
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll('"', '&quot;');
}
