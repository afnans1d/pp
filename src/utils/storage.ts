import {
  ArrowDirectionMode,
  DEFAULT_CUSTOMIZATIONS,
  PresenterCustomizations,
} from '../types/slides';

const THEME_KEY = 'mirath_theme_mode';
const ARROW_KEY = 'mirath_arrow_direction';
const CUSTOM_KEY = 'mirath_presenter_customizations';
const DB_NAME = 'mirath_media_store';
const STORE_NAME = 'videos';
const VIDEO_RECORD_KEY = 'slide_4_stats_video';

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function loadArrowMode(): ArrowDirectionMode {
  try {
    const saved = localStorage.getItem(ARROW_KEY);
    if (saved === 'rtl-left-next' || saved === 'ltr-right-next') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'rtl-left-next';
}

export function saveArrowMode(mode: ArrowDirectionMode): void {
  try {
    localStorage.setItem(ARROW_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}

export function loadCustomizations(): PresenterCustomizations {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return DEFAULT_CUSTOMIZATIONS;
    const parsed = JSON.parse(raw) as Partial<PresenterCustomizations>;
    return {
      visionText: typeof parsed.visionText === 'string' ? parsed.visionText : '',
      missionText: typeof parsed.missionText === 'string' ? parsed.missionText : '',
      teacherNames: Array.isArray(parsed.teacherNames) ? parsed.teacherNames : [],
      ceremonySegments: Array.isArray(parsed.ceremonySegments) ? parsed.ceremonySegments : [],
      customEmblemUrl:
        typeof parsed.customEmblemUrl === 'string' ? parsed.customEmblemUrl : null,
    };
  } catch {
    return DEFAULT_CUSTOMIZATIONS;
  }
}

export function saveCustomizations(data: PresenterCustomizations): void {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function openVideoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export interface StoredVideoRecord {
  blob?: Blob;
  url?: string;
  fileName: string;
}

export async function saveSlideVideo(record: StoredVideoRecord): Promise<void> {
  const db = await openVideoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(record, VIDEO_RECORD_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function loadSlideVideo(): Promise<StoredVideoRecord | null> {
  try {
    const db = await openVideoDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(VIDEO_RECORD_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredVideoRecord) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function clearSlideVideo(): Promise<void> {
  try {
    const db = await openVideoDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(VIDEO_RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore errors
  }
}
