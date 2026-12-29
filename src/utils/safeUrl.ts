/**
 * Sanitization helpers for dynamic URLs and domain hostnames before binding to href attributes.
 * Prevents javascript:, data:, vbscript:, and malformed URI injection.
 */

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['https:', 'http:']);

export function sanitizeExternalHttpUrl(rawUrl?: string | null): string | undefined {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  // Reject control characters or whitespace inside scheme/authority
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return undefined;

  const normalizedCandidate =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : trimmed.startsWith('//')
        ? `https:${trimmed}`
        : /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
          ? trimmed
          : `https://${trimmed}`;

  try {
    const parsed = new URL(normalizedCandidate);
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
      return undefined;
    }
    if (!parsed.hostname) {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function sanitizeDomainHost(rawHost?: string | null): string | undefined {
  if (!rawHost || typeof rawHost !== 'string') return undefined;
  const cleaned = rawHost
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .toLowerCase();

  if (!cleaned || cleaned.length > 253) return undefined;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(cleaned)) {
    return undefined;
  }
  return cleaned;
}
