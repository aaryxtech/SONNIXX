export interface SafeJsonResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

export interface AudioBlobResult {
  ok: boolean;
  status: number;
  blob: Blob | null;
  mimeType: string | null;
  error: string | null;
}

export async function safeJsonFetch<T = Record<string, unknown>>(
  url: string,
  options?: RequestInit,
): Promise<SafeJsonResult<T>> {
  try {
    const res = await fetch(url, options);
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
      };
    }

    const parsedObj = parsed as {error?: string; message?: string} | null;
    const trimmedRaw = rawText.trim();
    const isHtmlResponse =
      /^<!doctype html/i.test(trimmedRaw) ||
      /^<html/i.test(trimmedRaw) ||
      /^the page could not be found/i.test(trimmedRaw);

    const friendlyError =
      parsedObj?.error ||
      parsedObj?.message ||
      (isHtmlResponse
        ? `API endpoint returned an unexpected response (HTTP ${res.status}). Please retry or verify deployment.`
        : trimmedRaw && trimmedRaw.length < 220
          ? trimmedRaw
          : `Request failed with status ${res.status}.`);

    return {
      ok: false,
      status: res.status,
      data: parsed,
      error: friendlyError,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Network error reaching studio backend.',
    };
  }
}

export async function fetchAudioBlob(
  url: string,
  options?: RequestInit,
): Promise<AudioBlobResult> {
  try {
    const res = await fetch(url, options);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    if (!res.ok) {
      let errMsg = `Audio download failed with status ${res.status}.`;
      try {
        const json = (await res.json()) as {error?: string; message?: string};
        if (json?.error || json?.message) {
          errMsg = json.error || json.message || errMsg;
        }
      } catch {
        // Leave HTTP status message
      }
      return {ok: false, status: res.status, blob: null, mimeType: null, error: errMsg};
    }

    if (!contentType.startsWith('audio/')) {
      return {
        ok: false,
        status: res.status,
        blob: null,
        mimeType: contentType || null,
        error: 'Server did not return a valid audio file.',
      };
    }

    const blob = await res.blob();
    if (!blob || blob.size === 0) {
      return {
        ok: false,
        status: res.status,
        blob: null,
        mimeType: contentType,
        error: 'Downloaded audio file was empty.',
      };
    }

    return {
      ok: true,
      status: res.status,
      blob,
      mimeType: contentType.split(';')[0].trim(),
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      blob: null,
      mimeType: null,
      error: err instanceof Error ? err.message : 'Network error downloading audio.',
    };
  }
}
