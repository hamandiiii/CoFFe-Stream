import { getUpdateStorage, setUpdateStorage } from './storage';

export type ReleaseInfo = {
  tag_name: string;
  name?: string;
  body?: string;
  html_url?: string;
  assets?: Array<{ name: string; browser_download_url: string }>;
  published_at?: string;
};

const releaseEndpoint = 'https://coffe-house-stream.pages.dev/api/releases';

export const fetchLatestRelease = async (): Promise<ReleaseInfo | null> => {
  const storage = await getUpdateStorage();
  if (Date.now() - storage.lastCheckedAt < 60 * 60 * 1000) {
    return null;
  }

  try {
    const response = await fetch(releaseEndpoint, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;
    const release = (await response.json()) as ReleaseInfo;
    await setUpdateStorage({ lastCheckedAt: Date.now(), lastVersion: release.tag_name || '' });
    return release.tag_name ? release : null;
  } catch {
    return null;
  }
};
