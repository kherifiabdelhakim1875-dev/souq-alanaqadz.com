import React from 'react';

const CHUNK_RELOAD_GUARD_KEY = 'dz_chunk_reload_guard_ts';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error ?? '');
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('error loading dynamically imported module') ||
    lower.includes('loading chunk') ||
    lower.includes('chunkloaderror') ||
    lower.includes('failed to load module script') ||
    lower.includes('invalid hook call') ||
    lower.includes('more than one copy of react') ||
    lower.includes("reading 'usecontext'") ||
    lower.includes("reading 'usestate'") ||
    lower.includes("reading 'useeffect'") ||
    lower.includes("reading 'usememo'")
  );
}

export async function purgeStaleServiceWorkerCaches(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        regs.map((reg) =>
          import.meta.env.DEV ? reg.unregister() : reg.update().catch(() => undefined)
        )
      );
    }
  } catch {
    // Ignore cache/SW cleanup errors in restricted iframe contexts
  }
}

export function attemptOneTimeReloadForChunkError(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const rawLast = window.sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY);
    const lastTs = rawLast ? Number(rawLast) : 0;
    const now = Date.now();
    if (Number.isFinite(lastTs) && lastTs > 0 && now - lastTs < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(now));
    void purgeStaleServiceWorkerCaches().finally(() => {
      window.location.reload();
    });
    return true;
  } catch {
    return false;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/**
 * Wraps React.lazy dynamic imports with automatic transient retry and
 * safe stale-cache cleanup to prevent sporadic module fetch crashes.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  moduleLabel?: string,
  retries = 2
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (!isDynamicImportError(err) || attempt === retries) {
          break;
        }
        await purgeStaleServiceWorkerCaches();
        await delay(300 * (attempt + 1));
      }
    }

    if (moduleLabel && lastError instanceof Error && !lastError.message.includes(moduleLabel)) {
      lastError.message = `${lastError.message} (${moduleLabel})`;
    }
    throw lastError;
  });
}
