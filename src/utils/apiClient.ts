export interface SafeJsonResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  routeUnavailable: boolean;
}

export function resolveApiUrl(path: string): string {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL).trim()
      : '';
  const base = rawBase.replace(/\/+$/, '');
  if (!base) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function safeJsonFetch<T = Record<string, unknown>>(
  url: string,
  options?: RequestInit,
): Promise<SafeJsonResult<T>> {
  try {
    const res = await fetch(resolveApiUrl(url), options);
    const rawText = await res.text();
    let parsed: T | null = null;

    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as T;
      } catch {
        parsed = null;
      }
    }

    if (res.ok && parsed !== null) {
      return {
        ok: true,
        status: res.status,
        data: parsed,
        error: null,
        routeUnavailable: false,
      };
    }

    const parsedObj = parsed as {error?: string; message?: string} | null;
    const trimmedRaw = rawText.trim();
    const isHtmlOrPageMissing =
      res.status === 404 ||
      /^the page could not be found/i.test(trimmedRaw) ||
      /^<!doctype html/i.test(trimmedRaw) ||
      /^<html/i.test(trimmedRaw);

    const friendlyError =
      parsedObj?.error ||
      parsedObj?.message ||
      (isHtmlOrPageMissing
        ? 'Studio backend route is unavailable on this static deployment.'
        : trimmedRaw && trimmedRaw.length < 220
          ? trimmedRaw
          : `Request failed with status ${res.status}.`);

    return {
      ok: false,
      status: res.status,
      data: parsed,
      error: friendlyError,
      routeUnavailable: isHtmlOrPageMissing,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Network error reaching studio backend.',
      routeUnavailable: false,
    };
  }
}
