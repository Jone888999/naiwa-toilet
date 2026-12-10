// Thin, typed wrapper around browser localStorage.
//
// Only UI preferences, the last account name and a read-only profile snapshot
// live here. Business data is persisted by the Gin service in data/naiwa.json;
// the snapshot exists to paint the app instantly and to stay readable offline.

const PREFIX = "naiwa";
const VERSION = 1;

interface Envelope<T> {
  v: number;
  savedAt: number;
  data: T;
}

export const KEYS = {
  theme: "ui.theme",
  largeMode: "ui.large",
  location: "ui.location",
  lastAccount: "auth.lastAccount",
  cachedProfile: "cache.profile",
} as const;

function fullKey(key: string): string {
  return `${PREFIX}:${key}`;
}

function storageAvailable(): boolean {
  try {
    const probe = `${PREFIX}:__probe`;
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

const available = typeof window !== "undefined" && storageAvailable();

export const localStore = {
  get<T>(key: string, fallback: T): T {
    if (!available) return fallback;
    try {
      const raw = window.localStorage.getItem(fullKey(key));
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Envelope<T>;
      if (!parsed || parsed.v !== VERSION) return fallback;
      return parsed.data;
    } catch {
      return fallback;
    }
  },

  set<T>(key: string, data: T): void {
    if (!available) return;
    try {
      const envelope: Envelope<T> = { v: VERSION, savedAt: Date.now(), data };
      window.localStorage.setItem(fullKey(key), JSON.stringify(envelope));
    } catch {
      // Quota or private mode: preferences are best-effort, never fatal.
    }
  },

  remove(key: string): void {
    if (!available) return;
    try {
      window.localStorage.removeItem(fullKey(key));
    } catch {
      // ignore
    }
  },

  /** Clears cached account data but keeps theme and UI preferences. */
  clearUserCache(): void {
    this.remove(KEYS.cachedProfile);
    this.remove(KEYS.lastAccount);
  },
};

export const isStorageAvailable = available;
