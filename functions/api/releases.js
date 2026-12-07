export async function onRequestGet(context) {
  const token = context.env?.GITHUB_TOKEN || context.env?.github_token;
  if (!token) {
    return Response.json({ error: 'GITHUB_TOKEN is not configured' }, { status: 503 });
  }

  try {
    const response = await fetch(
      'https://api.github.com/repos/hamandiiii/CoFFe-Stream/releases/latest',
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

    if (response.status === 404) {
      return Response.json({ tag_name: '', body: '', html_url: '' });
    }
    if (!response.ok) {
      return Response.json({ error: 'GitHub release check failed' }, { status: 502 });
    }

    const release = await response.json();
    return Response.json({
      tag_name: release.tag_name || '',
      name: release.name || '',
      body: release.body || '',
      html_url: release.html_url || '',
      assets: Array.isArray(release.assets)
        ? release.assets.map((asset) => ({ name: asset.name, browser_download_url: asset.browser_download_url }))
        : [],
      published_at: release.published_at || '',
    }, {
      headers: {
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=300',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return Response.json({ error: 'Release service unavailable' }, { status: 503 });
  }
}
