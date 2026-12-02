// Kontrola nové verze APK na GitHub Releases (jen když je repo veřejné; jinak se tiše nic nestane).
import { settingsStore } from './store/storage';

export const APP_VERSION: string = __APP_VERSION__;
const REPO = 'Vanousek29/Mat';

export interface UpdateInfo {
  version: string;
  url: string;
  apk?: string;
}

function newer(a: string, b: string) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return true;
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return false;
  }
  return false;
}

export async function checkUpdate(): Promise<UpdateInfo | null> {
  if (!settingsStore.get().checkUpdates || !navigator.onLine) return null;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) return null;
    const j = await r.json();
    const v = String(j.tag_name ?? '').replace(/^v/, '');
    if (!v || !newer(v, APP_VERSION)) return null;
    const apk = (j.assets ?? []).find((a: { name: string }) => a.name.endsWith('.apk'));
    return { version: v, url: j.html_url, apk: apk?.browser_download_url };
  } catch {
    return null;
  }
}
