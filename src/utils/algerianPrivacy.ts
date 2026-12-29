/**
 * Algerian Law 18-07 (Personal Data Protection) & Ordinances 03-05 / 03-07
 * (Workshop & Artisan Intellectual Property Protection) client-side helpers.
 */

export function maskAlgerianIdentifier(value?: string | null, visiblePrefix = 4, visibleSuffix = 3): string {
  const clean = String(value || '').trim();
  if (!clean) return 'محمي (قانون 18-07)';
  if (clean.length <= visiblePrefix + visibleSuffix) {
    return `${clean.slice(0, 2)}••••${clean.slice(-2)}`;
  }
  return `${clean.slice(0, visiblePrefix)}••••••${clean.slice(-visibleSuffix)}`;
}

export function maskAlgerianPhonePublic(phone?: string | null): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 6) return '•••• •• •• •• (محمي 18-07)';
  const local = digits.startsWith('213') && digits.length >= 12 ? `0${digits.slice(3)}` : digits;
  return `${local.slice(0, 4)} •• •• ${local.slice(-2)}`;
}

export function maskPersonalOwnerName(name?: string | null): string {
  const clean = String(name || '').trim();
  if (!clean) return 'المسير المعتمد (محمي 18-07)';
  if (/^(إدارة|شركة|مؤسسة|ورشة|دار|أتيليه|مصنع)/.test(clean)) {
    return clean;
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return `${parts[0].slice(0, 2)}••••`;
  }
  return parts
    .map((part, idx) => (idx === 0 ? part : `${part.slice(0, 1)}•••`))
    .join(' ');
}

export function sanitizeWhatsAppDigits(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '213550000000';
  if (digits.startsWith('0') && digits.length === 10) {
    return `213${digits.slice(1)}`;
  }
  return digits.slice(0, 15);
}

export const HIDDEN_FROM_VISITORS_REGISTRY_LABEL =
  'غير مرئي للزوار والمشترين (موثق — القانون 18-07)';

export const HIDDEN_FROM_VISITORS_TAX_LABEL =
  'الرقم الضريبي غير مرئي للزوار والمشترين (موثق جبائياً — القانون 18-07)';

/**
 * Scrubs any commercial register (RC/ART/ANAE), tax number (NIF/NIS/AI),
 * banking RIP/CCP, or national ID digits from public visitor/buyer text.
 */
export function redactPrivateStatutoryNumbersForVisitors(value?: string | null): string {
  const raw = String(value || '');
  if (!raw.trim()) return '';
  return raw
    .replace(/\b(?:RC|CNRC|ART|ANAE?|NIF|NIS|AI)[\s:/-]*[A-Z0-9./-]{4,28}\b/gi, '[بيانات رسمية مخفية عن الزوار 18-07]')
    .replace(/(?:رقم\s*)?(?:السجل التجاري|القيد التجاري|التعريف الجبائي|الرقم الضريبي|الرقم الإحصائي|بطاقة الحرفي|المقاول الذاتي|الحساب البريدي)\s*[:\-]?\s*[A-Z0-9./-]{4,28}/gi, '[بيانات رسمية مخفية عن الزوار 18-07]')
    .replace(/\b00799999\d{12}\b/g, '[RIP مخفي 18-07]')
    .replace(/\b00\d{13,18}\b/g, '[معرّف جبائي مخفي 18-07]')
    .replace(/\bCCP[\s:/-]*\d{5,14}\b/gi, '[CCP مخفي 18-07]')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function sanitizePublicMerchandiseText(value?: string | null): string {
  return redactPrivateStatutoryNumbersForVisitors(value);
}

export function sanitizeTelHref(raw?: string | null): string {
  const clean = String(raw || '').replace(/[^\d+]/g, '');
  return clean ? `tel:${clean}` : '#';
}
