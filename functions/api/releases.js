async function fetchReleases(context, path) {
  const token = context.env?.GITHUB_TOKEN || context.env?.github_token;
  if (!token) {
    return Response.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 503 });
  }

  try {
    const response = await fetch(
      `https://api.github.com/repos/hamandiiii/CoFFe-Stream/${path}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'CoFFe-House-Release-Proxy',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        cf: { cacheTtl: 3600, cacheEverything: true },
      },
    );

    if (response.status === 404) return Response.json(path === 'releases' ? [] : null);
    if (!response.ok) {
      return Response.json({ error: 'GitHub release check failed' }, { status: 502 });
    }

    const body = await response.json();
    const mapRelease = (item) => ({
      tag_name: item.tag_name || '',
      name: item.name || '',
      body: item.body || '',
      html_url: item.html_url || '',
      assets: Array.isArray(item.assets)
        ? item.assets.map((asset) => ({ name: asset.name, browser_download_url: asset.browser_download_url }))
        : [],
      published_at: item.published_at || '',
    });
    const data = Array.isArray(body) ? body.map(mapRelease) : body ? mapRelease(body) : null;
    return Response.json(data, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=300',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return Response.json({ error: 'Release service unavailable' }, { status: 503 });
  }
}

export async function onRequestGet(context) {
  const search = new URL(context.request.url).searchParams;
  const latest = search.get('latest') === '1';
  return fetchReleases(context, latest ? 'releases/latest' : 'releases?per_page=3');
}
