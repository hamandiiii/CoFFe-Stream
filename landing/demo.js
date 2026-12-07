const demoRoot = document.querySelector('[data-demo]');

if (demoRoot) {
  const titles = [
    { id: 'afterglow', icon: '🌆', colors: 'sunset', genres: ['Drama', 'Romance'], year: 2025, duration: '1h 48m', ar: 'بعد الغروب', en: 'Afterglow', descriptionAr: 'حكاية هادئة عن فرصة ثانية ومدينة لا تنام.', descriptionEn: 'A quiet story about second chances in a city that never sleeps.' },
    { id: 'orbit', icon: '🪐', colors: 'space', genres: ['Sci-Fi', 'Adventure'], year: 2024, duration: '2h 06m', ar: 'مدار بعيد', en: 'Far Orbit', descriptionAr: 'رحلة إلى المجهول تغيّر كل ما عرفه طاقم صغير عن موطنه.', descriptionEn: 'A journey into the unknown changes what a small crew knows about home.' },
    { id: 'old-town', icon: '🏙️', colors: 'city', genres: ['Mystery', 'Drama'], year: 2023, duration: '6 episodes', ar: 'حكايات الحيّ القديم', en: 'Tales of Old Town', descriptionAr: 'رسالة مجهولة تعيد فتح أسرار حيّ يعرفه الجميع، ولا يعرفه أحد.', descriptionEn: 'An anonymous letter reopens the secrets of a neighborhood everyone knows.' },
    { id: 'wild-trail', icon: '🏔️', colors: 'mountain', genres: ['Adventure', 'Drama'], year: 2025, duration: '1h 56m', ar: 'آخر الطريق', en: 'The Last Trail', descriptionAr: 'صديقان وطريق طويل واختيار يحدد وجهتهما القادمة.', descriptionEn: 'Two friends, one long road, and a choice that sets their next direction.' },
    { id: 'blue-hour', icon: '🌊', colors: 'ocean', genres: ['Romance', 'Drama'], year: 2022, duration: '8 episodes', ar: 'الساعة الزرقاء', en: 'Blue Hour', descriptionAr: 'لقاءات عابرة على الساحل تتحول إلى حكاية لا تُنسى.', descriptionEn: 'Chance meetings on the coast become a story worth remembering.' },
    { id: 'paper-moon', icon: '🌙', colors: 'moon', genres: ['Mystery', 'Sci-Fi'], year: 2024, duration: '1h 42m', ar: 'قمر من ورق', en: 'Paper Moon', descriptionAr: 'إشارة غريبة في السماء تقود إلى إجابات لم يطلبها أحد.', descriptionEn: 'A strange signal in the sky leads to answers nobody asked for.' },
  ];
  const genres = [
    { key: 'all', ar: 'الكل', en: 'All' },
    { key: 'Drama', ar: 'دراما', en: 'Drama' },
    { key: 'Mystery', ar: 'غموض', en: 'Mystery' },
    { key: 'Adventure', ar: 'مغامرة', en: 'Adventure' },
    { key: 'Romance', ar: 'رومانسي', en: 'Romance' },
    { key: 'Sci-Fi', ar: 'خيال علمي', en: 'Sci-Fi' },
  ];
  const state = { language: document.documentElement.lang === 'en' ? 'en' : 'ar', query: '', genre: 'all' };
  const searchInput = demoRoot.querySelector('[data-search-input]');
  const dialog = document.querySelector('[data-detail-dialog]');
  const favoriteIds = new Set();

  function escapeText(value) {
    const node = document.createElement('span');
    node.textContent = value;
    return node.innerHTML;
  }

  function titleCard(title) {
    const name = title[state.language];
    const genresLabel = title.genres.map((genre) => {
      const localized = genres.find((item) => item.key === genre);
      return localized ? localized[state.language] : genre;
    }).join(' · ');
    const saved = favoriteIds.has(title.id);
    return `<article class="demo-card">
      <button class="demo-poster ${title.colors}" type="button" data-title="${title.id}" aria-label="${escapeText(state.language === 'ar' ? `تفاصيل ${name}` : `Details for ${name}`)}">
        <span class="demo-poster-icon" aria-hidden="true">${title.icon}</span>
        <span class="demo-poster-label" data-ar="عرض تجريبي" data-en="Sample">${state.language === 'ar' ? 'عرض تجريبي' : 'Sample'}</span>
        <span class="demo-poster-title">${escapeText(name)}</span>
      </button>
      <div class="demo-card-info"><div><h4>${escapeText(name)}</h4><p>${title.year} <span>·</span> ${escapeText(genresLabel)}</p></div>
        <button class="demo-favorite${saved ? ' is-saved' : ''}" type="button" data-favorite="${title.id}" aria-label="${escapeText(state.language === 'ar' ? (saved ? 'إزالة من المفضلة' : 'أضف للمفضلة') : (saved ? 'Remove from favorites' : 'Add to favorites'))}" aria-pressed="${saved}">${saved ? '♥' : '♡'}</button>
      </div>
    </article>`;
  }

  function renderTitles() {
    demoRoot.querySelectorAll('[data-title-list]').forEach((list) => {
      list.innerHTML = titles.slice(0, 4).map(titleCard).join('');
    });

    const results = titles.filter((title) => {
      const matchesGenre = state.genre === 'all' || title.genres.includes(state.genre);
      const query = state.query.trim().toLocaleLowerCase();
      const searchableGenres = title.genres.flatMap((genre) => {
        const localized = genres.find((item) => item.key === genre);
        return localized ? [localized.ar, localized.en] : [genre];
      });
      const matchesQuery = !query || [title.ar, title.en, ...searchableGenres].join(' ').toLocaleLowerCase().includes(query);
      return matchesGenre && matchesQuery;
    });
    const searchList = demoRoot.querySelector('[data-view="search"] [data-title-list]');
    searchList.innerHTML = results.map(titleCard).join('');
    const empty = demoRoot.querySelector('[data-empty-results]');
    empty.hidden = results.length !== 0;
    empty.textContent = state.language === 'ar' ? 'ما لقينا نتيجة. جرّب كلمة ثانية أو غيّر التصنيف.' : 'No matches. Try another search or choose a different genre.';
    demoRoot.querySelector('[data-results-count]').textContent = state.language === 'ar'
      ? `${results.length} ${results.length === 1 ? 'عنوان' : 'عناوين'}`
      : `${results.length} ${results.length === 1 ? 'title' : 'titles'}`;
  }

  function renderFilters() {
    demoRoot.querySelector('[data-filters]').innerHTML = genres.map((genre) =>
      `<button type="button" class="demo-filter${state.genre === genre.key ? ' is-active' : ''}" data-genre="${genre.key}">${genre[state.language]}</button>`
    ).join('');
  }

  function showView(name) {
    demoRoot.querySelectorAll('[data-view]').forEach((view) => {
      const active = view.dataset.view === name;
      view.hidden = !active;
      view.classList.toggle('is-active', active);
    });
    demoRoot.querySelectorAll('[data-nav]').forEach((button) => {
      const active = button.dataset.nav === name;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    if (name === 'search') searchInput.focus({ preventScroll: true });
  }

  function showDetails(id) {
    const title = titles.find((item) => item.id === id);
    if (!title) return;
    const art = dialog.querySelector('[data-detail-art]');
    art.className = `demo-detail-art ${title.colors}`;
    art.textContent = title.icon;
    dialog.querySelector('[data-detail-meta]').textContent = `${title.year} · ${title.duration}`;
    dialog.querySelector('[data-detail-title]').textContent = title[state.language];
    dialog.querySelector('[data-detail-description]').textContent = state.language === 'ar' ? title.descriptionAr : title.descriptionEn;
    if (!dialog.open) dialog.showModal();
  }

  demoRoot.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.nav) showView(target.dataset.nav);
    if (target.hasAttribute('data-open-search')) showView('search');
    if (target.dataset.title) showDetails(target.dataset.title);
    if (target.dataset.genre) {
      state.genre = target.dataset.genre;
      renderFilters();
      renderTitles();
    }
    if (target.dataset.favorite) {
      favoriteIds.has(target.dataset.favorite) ? favoriteIds.delete(target.dataset.favorite) : favoriteIds.add(target.dataset.favorite);
      renderTitles();
    }
  });
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    renderTitles();
  });
  demoRoot.querySelector('[data-clear-search]').addEventListener('click', () => {
    searchInput.value = '';
    state.query = '';
    renderTitles();
    searchInput.focus();
  });
  document.querySelector('[data-close-detail]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.addEventListener('coffe-language-change', (event) => {
    state.language = event.detail.language;
    renderFilters();
    renderTitles();
  });

  renderFilters();
  renderTitles();
}
