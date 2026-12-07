const demoRoot = document.querySelector('[data-demo]');

if (demoRoot) {
  const filters = [
    { key: 'all', ar: 'الكل', en: 'All' },
    { key: 'movie', ar: 'أفلام', en: 'Movies' },
    { key: 'tv', ar: 'مسلسلات', en: 'Series' },
  ];
  const state = {
    language: document.documentElement.lang === 'en' ? 'en' : 'ar',
    query: '',
    type: 'all',
    items: [],
    loading: true,
    error: '',
  };
  const searchInput = demoRoot.querySelector('[data-search-input]');
  const dialog = document.querySelector('[data-detail-dialog]');
  let requestController;
  let searchTimer;
  let selectedTitle;
  const favoriteIds = new Set();

  function escapeText(value) {
    const node = document.createElement('span');
    node.textContent = String(value ?? '');
    return node.innerHTML;
  }

  function localizedTitle(item) {
    return item[state.language === 'ar' ? 'title_ar' : 'title_en'] || item.title_en || item.title_ar || '';
  }

  function localizedOverview(item) {
    return item[state.language === 'ar' ? 'overview_ar' : 'overview_en'] || item.overview_en || item.overview_ar || '';
  }

  function mediaLabel(type) {
    if (state.language === 'ar') return type === 'tv' ? 'مسلسل' : 'فيلم';
    return type === 'tv' ? 'Series' : 'Movie';
  }

  function formatYear(item) {
    const year = item.release_date?.slice(0, 4);
    return /^\d{4}$/.test(year || '') ? year : '';
  }

  function formatRating(item) {
    const rating = Number(item.vote_average);
    if (!Number.isFinite(rating) || rating <= 0) return '';
    return new Intl.NumberFormat(state.language, { maximumFractionDigits: 1 }).format(rating);
  }

  function titleCard(item) {
    const title = localizedTitle(item);
    const poster = item.poster_url
      ? `<img class="demo-poster-image" src="${escapeText(item.poster_url)}" alt="" loading="lazy">`
      : '';
    const year = formatYear(item);
    const rating = formatRating(item);
    const saved = favoriteIds.has(item.id);
    const meta = [year, mediaLabel(item.media_type), rating ? `★ ${rating}` : ''].filter(Boolean).join(' · ');
    return `<article class="demo-card">
      <button class="demo-poster${item.poster_url ? ' has-image' : ''}" type="button" data-title="${item.id}" aria-label="${escapeText(state.language === 'ar' ? `تفاصيل ${title}` : `Details for ${title}`)}">
        ${poster}
        <span class="demo-poster-type">${mediaLabel(item.media_type)}</span>
        <span class="demo-poster-title">${escapeText(title)}</span>
      </button>
      <div class="demo-card-info"><div><h4>${escapeText(title)}</h4><p>${escapeText(meta)}</p></div>
        <button class="demo-favorite${saved ? ' is-saved' : ''}" type="button" data-favorite="${item.id}" aria-label="${escapeText(state.language === 'ar' ? (saved ? 'إزالة من المفضلة' : 'أضف للمفضلة') : (saved ? 'Remove from favorites' : 'Add to favorites'))}" aria-pressed="${saved}">${saved ? '♥' : '♡'}</button>
      </div>
    </article>`;
  }

  function renderLists() {
    const homeItems = state.items.slice(0, 6);
    const searchItems = state.items.filter((item) => state.type === 'all' || item.media_type === state.type);
    demoRoot.querySelector('[data-view="home"] [data-title-list]').innerHTML = homeItems.map(titleCard).join('');
    demoRoot.querySelector('[data-view="search"] [data-title-list]').innerHTML = searchItems.map(titleCard).join('');

    const loadingText = state.language === 'ar' ? 'جارٍ تحميل العناوين…' : 'Loading titles…';
    const errorText = state.language === 'ar'
      ? 'تعذّر تحميل العناوين الآن. تحقّق من إعداد مصدر TMDB.'
      : 'Titles are unavailable right now. Check the TMDB configuration.';
    const emptyText = state.language === 'ar' ? 'ما لقينا عناوين بهذا التصنيف.' : 'No titles found for this category.';
    demoRoot.querySelector('[data-home-message]').textContent = state.loading ? loadingText : state.error ? errorText : homeItems.length ? '' : emptyText;
    demoRoot.querySelector('[data-search-message]').textContent = state.loading ? loadingText : state.error ? errorText : '';
    const empty = demoRoot.querySelector('[data-empty-results]');
    empty.hidden = state.loading || Boolean(state.error) || searchItems.length > 0;
    empty.textContent = emptyText;
    demoRoot.querySelector('[data-results-count]').textContent = state.language === 'ar'
      ? `${searchItems.length} ${searchItems.length === 1 ? 'عنوان' : 'عناوين'}`
      : `${searchItems.length} ${searchItems.length === 1 ? 'title' : 'titles'}`;
  }

  function renderFilters() {
    demoRoot.querySelector('[data-filters]').innerHTML = filters.map((filter) =>
      `<button type="button" class="demo-filter${state.type === filter.key ? ' is-active' : ''}" data-type="${filter.key}">${filter[state.language]}</button>`
    ).join('');
  }

  async function loadCatalog(query = '') {
    requestController?.abort();
    const controller = new AbortController();
    requestController = controller;
    state.loading = true;
    state.error = '';
    renderLists();

    const url = new URL('/api/demo-catalog', window.location.origin);
    if (query.trim()) url.searchParams.set('q', query.trim());
    try {
      const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Catalog request failed (${response.status})`);
      if (!Array.isArray(data)) throw new Error('Invalid catalog response');
      state.items = data;
    } catch (error) {
      if (error.name === 'AbortError') return;
      state.error = error.message || 'Catalog request failed';
      state.items = [];
      console.error('Could not load TMDB demo catalog:', error);
    } finally {
      if (requestController === controller) {
        state.loading = false;
        renderLists();
      }
    }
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
    selectedTitle = state.items.find((item) => item.id === Number(id));
    if (!selectedTitle) return;
    const art = dialog.querySelector('[data-detail-art]');
    const backdrop = selectedTitle.backdrop_url || selectedTitle.poster_url;
    art.innerHTML = backdrop
      ? `<img src="${escapeText(backdrop)}" alt="" loading="lazy">`
      : '';
    dialog.querySelector('[data-detail-meta]').textContent = [
      formatYear(selectedTitle),
      mediaLabel(selectedTitle.media_type),
      formatRating(selectedTitle) ? `★ ${formatRating(selectedTitle)}` : '',
    ].filter(Boolean).join(' · ');
    dialog.querySelector('[data-detail-title]').textContent = localizedTitle(selectedTitle);
    dialog.querySelector('[data-detail-description]').textContent = localizedOverview(selectedTitle);
    dialog.querySelector('[data-detail-source]').href = `https://www.themoviedb.org/${selectedTitle.media_type}/${selectedTitle.id}`;
    if (!dialog.open) dialog.showModal();
  }

  demoRoot.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.nav) showView(target.dataset.nav);
    if (target.hasAttribute('data-open-search')) showView('search');
    if (target.dataset.title) showDetails(target.dataset.title);
    if (target.dataset.type) {
      state.type = target.dataset.type;
      renderFilters();
      renderLists();
    }
    if (target.dataset.favorite) {
      const id = Number(target.dataset.favorite);
      favoriteIds.has(id) ? favoriteIds.delete(id) : favoriteIds.add(id);
      renderLists();
    }
  });

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadCatalog(state.query), 350);
  });
  demoRoot.querySelector('[data-clear-search]').addEventListener('click', () => {
    searchInput.value = '';
    state.query = '';
    clearTimeout(searchTimer);
    loadCatalog();
    searchInput.focus();
  });
  document.querySelector('[data-close-detail]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.addEventListener('coffe-language-change', (event) => {
    state.language = event.detail.language;
    renderFilters();
    renderLists();
    if (dialog.open && selectedTitle) showDetails(selectedTitle.id);
  });

  renderFilters();
  renderLists();
  loadCatalog();
}
