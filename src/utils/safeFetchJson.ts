/**
 * Safely parses JSON from a Fetch Response without throwing SyntaxError
 * if an upstream gateway/proxy returns an HTML error page (e.g., 502/504/404).
 */
export async function safeReadJsonBody<T = any>(res: Response): Promise<T | null> {
  try {
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const rawText = await res.text();
    const trimmed = rawText.trimStart();

    if (!trimmed || trimmed.startsWith('<')) {
      return null;
    }

    if (!contentType.includes('application/json') && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      return null;
    }

    return JSON.parse(trimmed) as T;
  } catch {
    return null;
  }
}
