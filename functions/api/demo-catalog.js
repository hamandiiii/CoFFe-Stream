const TMDB_API = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';
const MAX_RESULTS = 20;

async function fetchCatalog(apiKey, query, language) {
  const endpoint = query ? '/search/multi' : '/trending/all/week';
  const url = new URL(`${TMDB_API}${endpoint}`);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('language', language);
  url.searchParams.set('page', '1');
  if (query) {
    url.searchParams.set('query', query);
    url.searchParams.set('include_adult', 'false');
  }

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10000),
    cf: { cacheTtl: 900, cacheEverything: true },
  });
  if (!response.ok) {
    throw new Error(`TMDB request failed with status ${response.status}`);
  }
  const body = await response.json();
  return Array.isArray(body.results) ? body.results : [];
}

function mergeCatalog(englishItems, arabicItems) {
  const merged = new Map();
  const add = (item, language) => {
    if (!['movie', 'tv'].includes(item.media_type) || !Number.isInteger(item.id)) return;
    const key = `${item.media_type}:${item.id}`;
    const current = merged.get(key) || {
      id: item.id,
      media_type: item.media_type,
      title_en: '',
      title_ar: '',
      overview_en: '',
      overview_ar: '',
      poster_path: '',
      backdrop_path: '',
      release_date: '',
      vote_average: 0,
      popularity: 0,
    };
    const title = item.title || item.name || item.original_title || item.original_name || '';
    const overview = item.overview || '';
    if (language === 'en') {
      current.title_en = title;
      current.overview_en = overview;
    } else {
      current.title_ar = title;
      current.overview_ar = overview;
    }
    current.poster_path ||= item.poster_path || '';
    current.backdrop_path ||= item.backdrop_path || '';
    current.release_date ||= item.release_date || item.first_air_date || '';
    current.vote_average = Math.max(current.vote_average, Number(item.vote_average) || 0);
    current.popularity = Math.max(current.popularity, Number(item.popularity) || 0);
    merged.set(key, current);
  };

  englishItems.forEach((item) => add(item, 'en'));
  arabicItems.forEach((item) => add(item, 'ar'));

  return [...merged.values()]
    .map((item) => ({
      ...item,
      title_en: item.title_en || item.title_ar,
      title_ar: item.title_ar || item.title_en,
      overview_en: item.overview_en || item.overview_ar,
      overview_ar: item.overview_ar || item.overview_en,
      poster_url: item.poster_path ? `${IMAGE_BASE}${item.poster_path}` : '',
      backdrop_url: item.backdrop_path
        ? `https://image.tmdb.org/t/p/w780${item.backdrop_path}`
        : '',
    }))
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, MAX_RESULTS);
}

export async function onRequestGet({ request, env }) {
  const apiKey = env?.TMDB_API_KEY || env?.tmdb_api_key || env?.TMDB || env?.tmdb;
  if (!apiKey) {
    return Response.json(
      { error: 'TMDB_API_KEY is not configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100) || '';
  try {
    const [englishItems, arabicItems] = await Promise.all([
      fetchCatalog(apiKey, query, 'en-US'),
      fetchCatalog(apiKey, query, 'ar-SA'),
    ]);
    return Response.json(mergeCatalog(englishItems, arabicItems), {
      headers: {
        'Cache-Control': 'public, max-age=900, stale-while-revalidate=1800',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return Response.json(
      { error: 'TMDB catalog request failed' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
