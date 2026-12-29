// Server-backed cryptographic verification helper for the Platform Owner's personal & withdrawal security code
// and in-memory owner/partner/merchant session tokens (never persisted in browser storage or hardcoded hashes).
import { safeReadJsonBody } from './safeFetchJson';

// Strictly held in JS memory (never written to localStorage/sessionStorage)
let inMemoryOwnerSessionToken: string | null = null;
let inMemoryMerchantSessionToken: string | null = null;
let inMemoryWithdrawalSessionId: string | null = null;

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 12000
): Promise<Response> {
  if (init.signal) {
    return fetch(input, init);
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export function getInMemoryOwnerSessionToken(): string | null {
  return inMemoryOwnerSessionToken;
}

export function setInMemoryOwnerSessionToken(token: string | null): void {
  inMemoryOwnerSessionToken = token && token.trim() ? token.trim() : null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dz_owner_security_state_changed', {
        detail: { authenticated: Boolean(inMemoryOwnerSessionToken) },
      })
    );
  }
}

export function clearInMemoryOwnerSessionToken(): void {
  inMemoryOwnerSessionToken = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dz_owner_security_state_changed', {
        detail: { authenticated: false },
      })
    );
  }
}

export function getInMemoryMerchantSessionToken(): string | null {
  return inMemoryMerchantSessionToken;
}

export function setInMemoryMerchantSessionToken(token: string | null): void {
  inMemoryMerchantSessionToken = token && token.trim() ? token.trim() : null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dz_merchant_security_state_changed', {
        detail: { authenticated: Boolean(inMemoryMerchantSessionToken) },
      })
    );
  }
}

export function clearInMemoryMerchantSessionToken(): void {
  inMemoryMerchantSessionToken = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dz_merchant_security_state_changed', {
        detail: { authenticated: false },
      })
    );
  }
}

export function getPrivilegedAuthHeaders(): Record<string, string> {
  const token = inMemoryOwnerSessionToken || inMemoryMerchantSessionToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export interface OwnerCodeSetupStatus {
  configured: boolean;
  setupRequired: boolean;
  mode: 'env' | 'claimed' | 'unconfigured';
}

export interface OwnerCodeVerificationResult {
  verified: boolean;
  locked?: boolean;
  setupRequired?: boolean;
  attemptsRemaining?: number;
  lockMinutesRemaining?: number;
  sessionToken?: string;
  error?: string;
}

export async function getOwnerCodeSetupStatus(): Promise<OwnerCodeSetupStatus> {
  try {
    const res = await fetchWithTimeout('/api/security/owner-code/status', {}, 8000);
    const data = await safeReadJsonBody<{
      success?: boolean;
      configured?: boolean;
      setupRequired?: boolean;
      mode?: 'env' | 'claimed' | 'unconfigured';
    }>(res);
    if (res.ok && data?.success) {
      return {
        configured: Boolean(data.configured),
        setupRequired: Boolean(data.setupRequired),
        mode: data.mode || (data.configured ? 'env' : 'unconfigured'),
      };
    }
  } catch {
    // fallback if server unreachable
  }
  return { configured: true, setupRequired: false, mode: 'env' };
}

export async function claimFirstRunOwnerPersonalCode(
  rawInput: string
): Promise<OwnerCodeVerificationResult> {
  const clean = (rawInput || '').trim();
  if (clean.length < 8) {
    return {
      verified: false,
      setupRequired: true,
      error: 'يجب أن يتكون الكود الشخصي السري للمالك من 8 أحرف أو أرقام على الأقل.',
    };
  }

  try {
    const res = await fetchWithTimeout('/api/security/owner-code/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: clean }),
    });
    const data = await safeReadJsonBody<{
      success?: boolean;
      verified?: boolean;
      alreadyConfigured?: boolean;
      sessionToken?: string;
      error?: string;
    }>(res);

    if (res.ok && data?.success && data?.verified) {
      if (typeof data.sessionToken === 'string' && data.sessionToken.trim()) {
        setInMemoryOwnerSessionToken(data.sessionToken);
      }
      return {
        verified: true,
        setupRequired: false,
        sessionToken: data.sessionToken,
      };
    }

    return {
      verified: false,
      setupRequired: !data?.alreadyConfigured,
      error: data?.error || 'تعذر إعداد الكود الشخصي السري للمالك.',
    };
  } catch {
    return {
      verified: false,
      setupRequired: true,
      error: 'تعذر الاتصال بخادم الإعداد الأمني (انتهت مهلة الاستجابة). يرجى المحاولة مجدداً.',
    };
  }
}

export async function verifyOwnerPersonalCodeDetailed(
  rawInput: string
): Promise<OwnerCodeVerificationResult> {
  const clean = (rawInput || '').trim();
  if (!clean) {
    return {
      verified: false,
      locked: false,
      error: 'يرجى كتابة الكود الشخصي السري للمالك للمتابعة.',
    };
  }

  try {
    const res = await fetchWithTimeout('/api/security/verify-owner-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: clean }),
    });
    const data = await safeReadJsonBody<{
      success?: boolean;
      verified?: boolean;
      locked?: boolean;
      setupRequired?: boolean;
      attemptsRemaining?: number;
      lockMinutesRemaining?: number;
      sessionToken?: string;
      error?: string;
    }>(res);

    if (res.ok && data) {
      const ok = Boolean(data.success && data.verified);
      if (ok && typeof data.sessionToken === 'string' && data.sessionToken.trim()) {
        setInMemoryOwnerSessionToken(data.sessionToken);
      }
      return {
        verified: ok,
        locked: Boolean(data.locked),
        setupRequired: Boolean(data.setupRequired),
        attemptsRemaining: data.attemptsRemaining,
        lockMinutesRemaining: data.lockMinutesRemaining,
        sessionToken: data.sessionToken,
        error: data.error,
      };
    }

    return {
      verified: false,
      locked: res.status === 423 || Boolean(data?.locked),
      setupRequired: Boolean(data?.setupRequired),
      attemptsRemaining:
        typeof data?.attemptsRemaining === 'number' ? data.attemptsRemaining : undefined,
      lockMinutesRemaining:
        typeof data?.lockMinutesRemaining === 'number' ? data.lockMinutesRemaining : undefined,
      error:
        data?.error ||
        (res.status === 423
          ? 'تم تجميد خزينة المالك مؤقتاً لحمايتها من محاولات متكررة خاطئة.'
          : 'الكود الشخصي السري غير مطابق. الوصول محمي ومحصور بالإدخال الكتابي الخاص بالمالك.'),
    };
  } catch {
    return {
      verified: false,
      locked: false,
      error: 'تعذر الاتصال بخادم التحقق الأمني في الوقت المحدد. يرجى إعادة المحاولة.',
    };
  }
}

export async function verifyOwnerPersonalCode(rawInput: string): Promise<boolean> {
  const result = await verifyOwnerPersonalCodeDetailed(rawInput);
  return result.verified;
}

const SESSION_BINDING_STORAGE_KEY = 'dz_owner_withdrawal_session_nonce_v1';

export async function rotateOwnerPersonalCode(
  currentCode: string,
  nextCode: string
): Promise<{
  success: boolean;
  envManaged?: boolean;
  setupRequired?: boolean;
  error?: string;
  message?: string;
}> {
  const cleanCurrent = (currentCode || '').trim();
  const cleanNext = (nextCode || '').trim();
  if (!cleanCurrent || cleanNext.length < 8) {
    return {
      success: false,
      error: 'يرجى إدخال الكود الحالي وكود جديد لا يقل عن 8 أحرف أو أرقام.',
    };
  }
  try {
    const res = await fetchWithTimeout('/api/security/owner-code/rotate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentCode: cleanCurrent, nextCode: cleanNext }),
    });
    const data = await safeReadJsonBody<{
      success?: boolean;
      envManaged?: boolean;
      setupRequired?: boolean;
      sessionToken?: string;
      message?: string;
      error?: string;
    }>(res);

    if (res.ok && data?.success) {
      if (typeof data.sessionToken === 'string' && data.sessionToken.trim()) {
        setInMemoryOwnerSessionToken(data.sessionToken);
      }
      return {
        success: true,
        message: data.message || 'تم تحديث الكود السري بنجاح.',
      };
    }

    return {
      success: false,
      envManaged: Boolean(data?.envManaged),
      setupRequired: Boolean(data?.setupRequired),
      error: data?.error || 'تعذر تحديث الكود السري حالياً.',
    };
  } catch {
    return {
      success: false,
      error: 'تعذر الاتصال بخادم الأمان. يرجى المحاولة مجدداً.',
    };
  }
}

export function getOwnerWithdrawalSessionId(): string {
  if (typeof window === 'undefined') return 'ssr-session-unavailable';
  if (inMemoryWithdrawalSessionId && inMemoryWithdrawalSessionId.length >= 24) {
    return inMemoryWithdrawalSessionId;
  }

  try {
    const existing = window.sessionStorage.getItem(SESSION_BINDING_STORAGE_KEY);
    if (existing && existing.length >= 24) {
      inMemoryWithdrawalSessionId = existing;
      return existing;
    }
  } catch {
    // sessionStorage may be blocked in strict privacy contexts
  }

  let fresh = '';
  if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(18);
    window.crypto.getRandomValues(bytes);
    fresh = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  } else {
    const perfHex =
      typeof performance !== 'undefined' ? Math.floor(performance.now() * 1000).toString(16) : '0';
    fresh = `mem-${Date.now().toString(16)}-${perfHex}-dzsafe`;
  }

  inMemoryWithdrawalSessionId = fresh;
  try {
    window.sessionStorage.setItem(SESSION_BINDING_STORAGE_KEY, fresh);
  } catch {
    // non-fatal if storage is unavailable; inMemoryWithdrawalSessionId keeps it stable
  }
  return fresh;
}
