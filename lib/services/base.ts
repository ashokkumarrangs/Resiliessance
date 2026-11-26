import { supabase } from "@/lib/supabase";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();
const DEFAULT_TTL_MS = 2 * 60 * 1000; // 2 minutes in-memory TTL

export function invalidateCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key === keyPrefix || key.startsWith(`${keyPrefix}_`) || key.startsWith(keyPrefix)) {
      memoryCache.delete(key);
    }
  }
}

export function getCachedValue<T>(key: string): T | null {
  const cached = memoryCache.get(key);
  if (!cached) return null;
  if (Date.now() - cached.timestamp > DEFAULT_TTL_MS) {
    memoryCache.delete(key);
    return null;
  }
  return cached.data;
}

export function setCachedValue<T>(key: string, data: T): void {
  memoryCache.set(key, { data, timestamp: Date.now() });
}

export async function fetchQuery<T>(
  queryFn: () => PromiseLike<{ data: T | null; error: any }> | Promise<{ data: T | null; error: any }>,
  fallbackLocalKey?: string,
  fallbackValue: T = [] as any,
  options?: { bypassCache?: boolean; ttlMs?: number }
): Promise<T> {
  // 1. Check in-memory cache first if key provided
  if (fallbackLocalKey && !options?.bypassCache) {
    const cached = memoryCache.get(fallbackLocalKey);
    const ttl = options?.ttlMs || DEFAULT_TTL_MS;
    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }
  }

  try {
    const { data, error } = await queryFn();
    if (error) {
      console.warn("Supabase query error:", error);
      throw error;
    }
    if (data !== null) {
      if (fallbackLocalKey) {
        memoryCache.set(fallbackLocalKey, { data, timestamp: Date.now() });
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(`resiliessance_${fallbackLocalKey}`, JSON.stringify(data));
          } catch {}
        }
      }
      return data;
    }
    return fallbackValue;
  } catch (err) {
    // 2. Memory cache fallback
    if (fallbackLocalKey) {
      const cached = memoryCache.get(fallbackLocalKey);
      if (cached) return cached.data;
    }

    // 3. Persistent LocalStorage fallback
    if (fallbackLocalKey && typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(`resiliessance_${fallbackLocalKey}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          memoryCache.set(fallbackLocalKey, { data: parsed, timestamp: Date.now() });
          return parsed;
        }
      } catch (localErr) {
        console.error("Local storage error:", localErr);
      }
    }
    return fallbackValue;
  }
}

export async function mutateQuery<T = any>(
  mutateFn: () => PromiseLike<{ data?: T | null; error: any }> | Promise<{ data?: T | null; error: any }>,
  localSyncKey?: string,
  localData?: any
): Promise<boolean> {
  // Invalidate in-memory cache for this domain
  if (localSyncKey) {
    invalidateCache(localSyncKey);
  }

  let localSaved = false;
  if (localSyncKey && localData !== undefined && typeof window !== "undefined") {
    try {
      localStorage.setItem(`resiliessance_${localSyncKey}`, JSON.stringify(localData));
      localSaved = true;
    } catch (e) {
      console.error("Local storage sync error:", e);
    }
  }

  try {
    const { error } = await mutateFn();
    if (error) {
      console.warn("Supabase mutation warning:", error);
      return localSaved;
    }
    return true;
  } catch (err) {
    console.error("Supabase mutation exception:", err);
    return localSaved;
  }
}
