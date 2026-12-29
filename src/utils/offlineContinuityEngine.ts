import { SaleType } from '../types';
import { validateClothingOnlyProduct } from './clothingLegalAuthorization';
import { redactPrivateStatutoryNumbersForVisitors } from './algerianPrivacy';

const API_SNAPSHOT_CACHE_KEY = 'dz_api_snapshot_cache_v1';
const OFFLINE_OUTBOX_KEY = 'dz_offline_outbox_v1';
const MAX_SNAPSHOT_ENTRIES = 35;

export interface OfflineOutboxItem {
  id: string;
  url: string;
  method: 'POST' | 'PUT' | 'PATCH';
  bodyJson: string;
  labelAr: string;
  createdAtIso: string;
  retries: number;
  lastError?: string;
}

export interface PrePublishAuditIssue {
  field: string;
  code: string;
  severity: 'error' | 'warning';
  messageAr: string;
  suggestionAr?: string;
}

export interface PrePublishAuditInput {
  productName: string;
  fabric: string;
  description?: string;
  packDescription?: string;
  saleType: SaleType;
  priceDZD: number;
  minPack?: number;
  stock: number;
  commissionRate?: number;
  phone?: string;
  whatsapp?: string;
  chestCm?: string;
  waistCm?: string;
  lengthCm?: string;
  sizes?: string;
  cnrcCode?: string;
  freePublishMode?: boolean;
}

export interface PrePublishAuditReport {
  passed: boolean;
  canPublish: boolean;
  score: number;
  hardErrors: PrePublishAuditIssue[];
  warnings: PrePublishAuditIssue[];
  privacyFindings: PrePublishAuditIssue[];
  sanitizedFields: {
    name: string;
    fabric: string;
    description: string;
    packDescription?: string;
    normalizedPhone?: string;
    normalizedWhatsapp?: string;
  };
  numbersSummary: {
    priceDZD: number;
    stock: number;
    minPack: number;
    impliedUnitPriceDZD: number;
    commissionPercent: number;
    platformFeeDZD: number;
    merchantNetDZD: number;
    solidarityPartnerBenefitDZD: number;
  };
}

let fetchGuardInstalled = false;
let isFlushingOutbox = false;

function readJsonStore<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStore<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Trim snapshot cache on quota pressure
    if (key === API_SNAPSHOT_CACHE_KEY) {
      try {
        localStorage.removeItem(API_SNAPSHOT_CACHE_KEY);
      } catch {
        // ignore
      }
    }
  }
}

export function getOfflineOutboxItems(): OfflineOutboxItem[] {
  const list = readJsonStore<OfflineOutboxItem[]>(OFFLINE_OUTBOX_KEY, []);
  return Array.isArray(list) ? list : [];
}

function saveOfflineOutboxItems(items: OfflineOutboxItem[]): void {
  writeJsonStore(OFFLINE_OUTBOX_KEY, items.slice(0, 60));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('dz_offline_outbox_updated', {
        detail: { pendingCount: items.length, items },
      })
    );
  }
}

function classifyOutboxLabel(url: string): string {
  if (url.includes('/api/products/publish')) return 'نشر سلعة ملابس مرخصة';
  if (url.includes('/api/products/update-media-and-contact')) return 'تحديث صور وروابط التاجر';
  if (url.includes('/api/notifications/product-event')) return 'تحديث فوري للمخزون أو السعر';
  if (url.includes('/api/buyers/live-requests')) return 'طلب شراء أو عرض سعر حي';
  if (url.includes('/api/orders/')) return 'مزامنة حالة الطلب والشحن';
  if (url.includes('/api/ai/review-and-heal-with-partners')) return 'مراجعة وإصلاح فوري مع الشركاء';
  return 'مزامنة عملية تجارية';
}

const OFFLINE_QUEUEABLE_PATHS = [
  '/api/products/publish',
  '/api/products/update-media-and-contact',
  '/api/notifications/product-event',
  '/api/buyers/live-requests',
  '/api/orders/realtime-progress',
  '/api/orders/checkpoint-sync',
  '/api/merchants/news-broadcast',
];

function isQueueableMutation(urlPath: string, method: string): boolean {
  if (method.toUpperCase() !== 'POST') return false;
  return OFFLINE_QUEUEABLE_PATHS.some((prefix) => urlPath.startsWith(prefix));
}

function normalizeUrlKey(input: RequestInfo | URL): string {
  try {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const parsed = new URL(raw, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return String(input || '');
  }
}

function saveApiGetSnapshot(urlKey: string, jsonText: string): void {
  if (!jsonText || jsonText.length > 260_000) return;
  const store = readJsonStore<Record<string, { ts: number; body: string }>>(API_SNAPSHOT_CACHE_KEY, {});
  store[urlKey] = { ts: Date.now(), body: jsonText };
  const keys = Object.keys(store);
  if (keys.length > MAX_SNAPSHOT_ENTRIES) {
    keys
      .sort((a, b) => (store[a]?.ts || 0) - (store[b]?.ts || 0))
      .slice(0, keys.length - MAX_SNAPSHOT_ENTRIES)
      .forEach((oldestKey) => {
        delete store[oldestKey];
      });
  }
  writeJsonStore(API_SNAPSHOT_CACHE_KEY, store);
}

function readApiGetSnapshot(urlKey: string): string | null {
  const store = readJsonStore<Record<string, { ts: number; body: string }>>(API_SNAPSHOT_CACHE_KEY, {});
  return store[urlKey]?.body || null;
}

export function enqueueOfflineMutation(url: string, bodyJson: string, labelAr?: string): OfflineOutboxItem {
  const items = getOfflineOutboxItems();
  const item: OfflineOutboxItem = {
    id: `OUTBOX-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    url,
    method: 'POST',
    bodyJson,
    labelAr: labelAr || classifyOutboxLabel(url),
    createdAtIso: new Date().toISOString(),
    retries: 0,
  };
  items.push(item);
  saveOfflineOutboxItems(items);
  return item;
}

export async function flushOfflineOutboxNow(): Promise<{
  syncedCount: number;
  remainingCount: number;
  failedItems: OfflineOutboxItem[];
}> {
  if (isFlushingOutbox) {
    const cur = getOfflineOutboxItems();
    return { syncedCount: 0, remainingCount: cur.length, failedItems: [] };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const cur = getOfflineOutboxItems();
    return { syncedCount: 0, remainingCount: cur.length, failedItems: cur };
  }

  const queue = getOfflineOutboxItems();
  if (queue.length === 0) {
    return { syncedCount: 0, remainingCount: 0, failedItems: [] };
  }

  isFlushingOutbox = true;
  let syncedCount = 0;
  const remaining: OfflineOutboxItem[] = [];

  try {
    for (const item of queue) {
      try {
        const res = await fetch(item.url, {
          method: item.method,
          headers: {
            'Content-Type': 'application/json',
            'X-DZ-Outbox-Replay': 'true',
          },
          body: item.bodyJson,
        });
        if (res.ok) {
          syncedCount += 1;
        } else if (res.status >= 400 && res.status < 500) {
          // Drop malformed client item instead of blocking outbox forever
          syncedCount += 0;
        } else {
          remaining.push({ ...item, retries: item.retries + 1, lastError: `HTTP ${res.status}` });
        }
      } catch (err: any) {
        remaining.push({
          ...item,
          retries: item.retries + 1,
          lastError: String(err?.message || 'تعذر الوصول للخادم'),
        });
      }
    }

    saveOfflineOutboxItems(remaining);
    if (typeof window !== 'undefined' && syncedCount > 0) {
      window.dispatchEvent(
        new CustomEvent('dz_offline_sync_completed', {
          detail: { syncedCount, remainingCount: remaining.length },
        })
      );
    }
    return { syncedCount, remainingCount: remaining.length, failedItems: remaining };
  } finally {
    isFlushingOutbox = false;
  }
}

/**
 * Installs a resilient window.fetch guard so GET /api/* calls retain local cached snapshots
 * when data coverage drops, and critical POST mutations queue in the Offline Outbox cleanly.
 */
export function installGlobalOfflineFetchGuard(): void {
  if (typeof window === 'undefined' || fetchGuardInstalled || typeof window.fetch !== 'function') return;
  fetchGuardInstalled = true;

  const nativeFetch = window.fetch.bind(window);

  const guardedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlKey = normalizeUrlKey(input);
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const isApi = urlKey.startsWith('/api/');
    const isReplay =
      init?.headers &&
      ((init.headers as Record<string, string>)['X-DZ-Outbox-Replay'] === 'true' ||
        (init.headers instanceof Headers && init.headers.get('X-DZ-Outbox-Replay') === 'true'));

    const isCriticalGet =
      urlKey.startsWith('/api/security/') ||
      urlKey.startsWith('/api/finance/') ||
      urlKey.startsWith('/api/treasury/') ||
      urlKey.startsWith('/api/merchants/store-login');

    // Offline pre-check for queueable mutations
    if (isApi && !isReplay && isQueueableMutation(urlKey, method) && navigator.onLine === false) {
      const rawBody = typeof init?.body === 'string' ? init.body : '{}';
      const queued = enqueueOfflineMutation(urlKey, rawBody);
      let parsedProduct: any = undefined;
      try {
        const parsed = JSON.parse(rawBody);
        parsedProduct = parsed?.product;
      } catch {
        // ignore
      }
      return new Response(
        JSON.stringify({
          success: true,
          queuedOffline: true,
          offlineQueueId: queued.id,
          product: parsedProduct,
          message: 'تم الحفظ في طابور الاستمرارية بدون إنترنت؛ ستتم المزامنة التلقائية فور عودة تغطية البيانات.',
        }),
        { status: 202, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
      );
    }

    let timeoutId: number | undefined;
    let effectiveInit = init;
    if (isApi && !init?.signal) {
      const timeoutController = new AbortController();
      const timeoutMs = method === 'GET' ? 15000 : 25000;
      timeoutId = window.setTimeout(() => timeoutController.abort(), timeoutMs);
      effectiveInit = { ...(init || {}), signal: timeoutController.signal };
    }

    try {
      const response = await nativeFetch(input, effectiveInit);
      if (isApi && method === 'GET' && response.ok && !isCriticalGet) {
        response
          .clone()
          .text()
          .then((txt) => saveApiGetSnapshot(urlKey, txt))
          .catch(() => {});
      }
      return response;
    } catch (networkErr) {
      // Never synthesize optimistic 200 OK fallbacks for critical security, withdrawal, or login endpoints
      if (isApi && method === 'GET' && !isCriticalGet) {
        const cachedBody = readApiGetSnapshot(urlKey);
        if (cachedBody) {
          return new Response(cachedBody, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-Offline-Snapshot': 'true',
            },
          });
        }
        return new Response(
          JSON.stringify({
            success: false,
            offlineFallback: true,
            error: 'تعذر الوصول للخادم مؤقتاً مع عدم وجود نسخة مخبأة محلياً.',
          }),
          { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }

      if (isApi && !isReplay && isQueueableMutation(urlKey, method)) {
        const rawBody = typeof init?.body === 'string' ? init.body : '{}';
        const queued = enqueueOfflineMutation(urlKey, rawBody);
        let parsedProduct: any = undefined;
        try {
          const parsed = JSON.parse(rawBody);
          parsedProduct = parsed?.product;
        } catch {
          // ignore
        }
        return new Response(
          JSON.stringify({
            success: true,
            queuedOffline: true,
            offlineQueueId: queued.id,
            product: parsedProduct,
            message: 'انقطعت الشبكة لحظياً؛ تم تأمين العملية محلياً وستُرسل تلقائياً فور عودة الاتصال.',
          }),
          { status: 202, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
        );
      }

      throw networkErr;
    } finally {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    }
  };

  try {
    const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!ownDesc || ownDesc.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: guardedFetch,
        configurable: true,
        writable: true,
        enumerable: ownDesc?.enumerable ?? true,
      });
    } else if (ownDesc.writable) {
      window.fetch = guardedFetch;
    }
  } catch {
    // Getter-only non-configurable window.fetch (e.g. strict iframe container):
    // Service Worker (/sw.js) still provides offline GET caching cleanly without startup crash.
  }

  window.addEventListener('online', () => {
    void flushOfflineOutboxNow();
  });
}

function hasCmNumericMeasure(text?: string): boolean {
  const s = String(text || '').trim();
  if (!s) return false;
  const nums = s.match(/\d{2,3}/g);
  if (!nums) return false;
  return nums.some((n) => {
    const val = Number(n);
    return val >= 20 && val <= 260;
  });
}

function detectPrivateStatutoryLeak(text: string): string | null {
  if (!text) return null;
  const patterns = [
    /\b(?:RC|CNRC|ART|ANAE?|NIF|NIS|AI)[\s:/-]*[A-Z0-9./-]{4,28}\b/i,
    /\b00799999\d{10,14}\b/,
    /\bCCP[\s:/-]*\d{5,14}\b/i,
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[0];
  }
  return null;
}

/**
 * Verifies every number, measurement, clothing scope (Law 18-05),
 * and personal/statutory privacy guard (Law 18-07) BEFORE publishing to catalog.
 */
export function runPrePublishVerificationAudit(input: PrePublishAuditInput): PrePublishAuditReport {
  const hardErrors: PrePublishAuditIssue[] = [];
  const warnings: PrePublishAuditIssue[] = [];
  const privacyFindings: PrePublishAuditIssue[] = [];

  const rawName = String(input.productName || '').trim();
  const rawFabric = String(input.fabric || '').trim() || (input.freePublishMode ? 'نسيج ملابس معتمد' : '');
  const rawDesc = String(input.description || '').trim();
  const rawPackDesc = input.packDescription ? String(input.packDescription).trim() : '';

  // 1. Clothing-only legal verification (Law 18-05)
  const clothingCheck = validateClothingOnlyProduct(rawName, `${rawDesc} ${rawPackDesc}`, rawFabric);
  if (!clothingCheck.isValid && rawName.length > 0) {
    hardErrors.push({
      field: 'productName',
      code: 'LAW_1805_NON_CLOTHING',
      severity: 'error',
      messageAr: clothingCheck.reason,
      suggestionAr: 'اقصر العرض على الملابس والأنسجة الجاهزة أو التفصيل الحرفي فقط.',
    });
  } else if (rawName.length >= 2) {
    const combinedLower = `${rawName} ${rawDesc} ${rawPackDesc} ${input.fabric || ''}`.toLowerCase();
    const clothingGroundTerms = [
      'ملابس', 'لباس', 'ألبسة', 'قميص', 'أقمصة', 'بدلة', 'بليزر', 'جينز', 'دينيم',
      'عباية', 'عبايات', 'فستان', 'فساتين', 'كاراكو', 'كراكو', 'قفطان', 'كريب', 'قطن', 'صوف',
      'تريكو', 'هودي', 'سيري', 'سيريا', 'سيريات', 'بنطلون', 'سروال', 'حجاب', 'خمار',
      'طقم', 'أطقم', 'بيجام', 'معطف', 'جاكيت', 'سترة', 'قماش', 'أقمشة', 'نسيج',
      'خياطة', 'تفصيل', 'قطيفة', 'مخمل', 'كتان', 'فسكوز', 'حرير', 'بولو', 'تيشيرت',
      'حذاء', 'أحذية', 'شال', 'عباءة', 'قندورة', 'جبادور', 'برنوس', 'تلبسة', 'كولون'
    ];
    if (!clothingGroundTerms.some((t) => combinedLower.includes(t))) {
      hardErrors.push({
        field: 'productName',
        code: 'LAW_1805_CLOTHING_REQUIRED',
        severity: 'error',
        messageAr: 'متطلبات الملابس فقط: يرجى إدخال اسم يدل بوضوح على نوع الملابس أو النسيج (مثل: قميص، عباية، فستان، سيري جينز، بدلة، حذاء، طقم أطفال).',
        suggestionAr: 'اذكر نوع قطعة الملابس بوضوح ليتم قبول النشر فوراً.',
      });
    }
  }

  // 2. Price & Unit Math Verification
  const price = Number(input.priceDZD);
  const safeMinPack = input.saleType === 'wholesale' ? Math.max(1, Math.round(Number(input.minPack || 12))) : 1;
  if (!Number.isFinite(price) || price < 100 || price > 50_000_000) {
    hardErrors.push({
      field: 'priceDZD',
      code: 'INVALID_PRICE_DZD',
      severity: 'error',
      messageAr: 'السعر بالدينار الجزائري يجب أن يكون رقماً صحيحاً بين 100 د.ج و 50,000,000 د.ج.',
      suggestionAr: input.saleType === 'wholesale' ? 'أدخل سعر الكرتون/السيريا الإجمالي مثلاً 18500' : 'أدخل سعر القطعة مثلاً 3500',
    });
  }

  if (input.saleType === 'wholesale' && safeMinPack < 2) {
    hardErrors.push({
      field: 'minPack',
      code: 'INVALID_WHOLESALE_PACK',
      severity: 'error',
      messageAr: 'سيريا الجملة يجب أن تضم قطعتين (2) على الأقل.',
      suggestionAr: 'اضبط عدد القطع في السيريا بين 6 و 24 قطعة.',
    });
  }

  const impliedUnit = Number.isFinite(price) && price > 0 ? Math.round(price / safeMinPack) : 0;
  if (input.saleType === 'wholesale' && Number.isFinite(price) && price > 0 && impliedUnit < 250) {
    warnings.push({
      field: 'priceDZD',
      code: 'LOW_WHOLESALE_UNIT_PRICE',
      severity: 'warning',
      messageAr: `تنبيه تدقيق الأرقام: سعر القطعة الواحدة المحسوب (${impliedUnit.toLocaleString('ar-DZ')} د.ج) منخفض جداً؛ تأكد أنك لم تدخل سعر القطعة بدل سعر الكرتون الكامل.`,
      suggestionAr: 'تحقق من ضرب سعر القطعة × عدد القطع في السيريا.',
    });
  }
  if (input.saleType === 'retail' && Number.isFinite(price) && price > 180_000) {
    warnings.push({
      field: 'priceDZD',
      code: 'HIGH_RETAIL_PRICE_CHECK',
      severity: 'warning',
      messageAr: `تنبيه تدقيق الأرقام: سعر التجزئة المدخل (${price.toLocaleString('ar-DZ')} د.ج) مرتفع؛ يرجى التأكد من عدم وجود صفر زائد.`,
    });
  }

  // 3. Stock Verification
  const safeStock = Number(input.stock);
  if (!Number.isFinite(safeStock) || safeStock < 0 || safeStock > 100_000) {
    hardErrors.push({
      field: 'stock',
      code: 'INVALID_STOCK_COUNT',
      severity: 'error',
      messageAr: 'كمية المخزون يجب أن تكون رقماً موجباً بين 0 و 100,000 قطعة.',
    });
  } else if (safeStock > 0 && safeStock < 5) {
    warnings.push({
      field: 'stock',
      code: 'LOW_INITIAL_STOCK',
      severity: 'warning',
      messageAr: `المخزون المعلن (${Math.round(safeStock)} قطع) أقل من 5 قطع؛ سيظهر تنبيه تزويد سريع في متجرك.`,
    });
  }

  // 4. Algerian Phone Validation (only commerce phone allowed)
  const rawPhoneDigits = String(input.phone || '').replace(/\D/g, '');
  const localDzDigits = rawPhoneDigits.startsWith('213') ? `0${rawPhoneDigits.slice(3)}` : rawPhoneDigits;
  if (rawPhoneDigits.length > 0 && !/^0[567]\d{8}$/.test(localDzDigits)) {
    warnings.push({
      field: 'phone',
      code: 'ALGERIAN_PHONE_FORMAT',
      severity: 'warning',
      messageAr: 'تنسيق رقم الهاتف التجاري غير قياسي (المعيار الجزائري: 10 أرقام تبدأ بـ 05 أو 06 أو 07).',
      suggestionAr: 'مثال صحيح: 0550 88 99 11',
    });
  }

  // 5. Metrology cm check (Law 09-03)
  const cmChecks = [
    { key: 'chestCm', val: input.chestCm, label: 'محيط الصدر' },
    { key: 'lengthCm', val: input.lengthCm, label: 'الطول الإجمالي' },
  ];
  for (const cmItem of cmChecks) {
    if (cmItem.val !== undefined && !hasCmNumericMeasure(cmItem.val)) {
      warnings.push({
        field: cmItem.key,
        code: 'CM_MEASUREMENT_MISSING',
        severity: 'warning',
        messageAr: `حقل "${cmItem.label}" يفتقر لقيمة رقمية واضحة بالسنتيمتر (20–260 cm) لتفادي النزاعات.`,
        suggestionAr: 'أدخل أرقاماً واضحة مثل: 104 - 114 سم',
      });
    }
  }

  // 6. Privacy Check (Law 18-07): prevent leaking personal/tax/bank digits in public listing text
  const textChecks = [
    { field: 'productName', value: rawName, label: 'اسم السلعة' },
    { field: 'fabric', value: rawFabric, label: 'القماش' },
    { field: 'description', value: rawDesc, label: 'الوصف العام' },
    { field: 'packDescription', value: rawPackDesc, label: 'وصف الحزمة' },
  ];
  for (const item of textChecks) {
    const leak = detectPrivateStatutoryLeak(item.value);
    if (leak) {
      privacyFindings.push({
        field: item.field,
        code: 'LAW_1807_PUBLIC_PII_REDACTION',
        severity: 'warning',
        messageAr: `تم رصد بيانات رسمية/شخصية خاصة (${leak}) في "${item.label}" — سيتم حجبها تلقائياً قبل النشر احتراماً للقانون 18-07 (التنسيق التجاري فقط).`,
        suggestionAr: 'استخدم زر "تصحيح ومراجعة الأرقام والخصوصية" لتنقية النص فوراً.',
      });
    }
  }

  // 7. Commission & Platform / Partner Entitlements
  const maxCommission = input.saleType === 'wholesale' ? 0.015 : 0.03;
  const requestedComm = Number(input.commissionRate ?? maxCommission);
  const clampedCommission = Number.isFinite(requestedComm)
    ? Math.max(0.01, Math.min(maxCommission, requestedComm))
    : maxCommission;
  const safePrice = Number.isFinite(price) && price > 0 ? Math.round(price) : 0;
  const platformFeeDZD = Math.round(safePrice * clampedCommission);
  const merchantNetDZD = Math.max(0, safePrice - platformFeeDZD);
  const solidarityPartnerBenefitDZD = Math.round(safePrice * 0.005);

  const sanitizedName = redactPrivateStatutoryNumbersForVisitors(rawName) || rawName;
  const sanitizedFabric = redactPrivateStatutoryNumbersForVisitors(rawFabric) || rawFabric;
  const sanitizedDesc = redactPrivateStatutoryNumbersForVisitors(rawDesc);
  const sanitizedPack = rawPackDesc ? redactPrivateStatutoryNumbersForVisitors(rawPackDesc) : undefined;

  const penalty = hardErrors.length * 30 + warnings.length * 6 + privacyFindings.length * 5;
  const score = Math.max(40, Math.min(100, 100 - penalty));

  return {
    passed: hardErrors.length === 0 && warnings.length === 0 && privacyFindings.length === 0,
    canPublish: hardErrors.length === 0,
    score,
    hardErrors,
    warnings,
    privacyFindings,
    sanitizedFields: {
      name: sanitizedName,
      fabric: sanitizedFabric,
      description: sanitizedDesc,
      packDescription: sanitizedPack,
      normalizedPhone: /^0[567]\d{8}$/.test(localDzDigits) ? localDzDigits : input.phone?.trim(),
      normalizedWhatsapp:
        /^0[567]\d{8}$/.test(localDzDigits) ? `213${localDzDigits.slice(1)}` : input.whatsapp?.replace(/\D/g, ''),
    },
    numbersSummary: {
      priceDZD: safePrice,
      stock: Number.isFinite(safeStock) ? Math.max(0, Math.round(safeStock)) : 0,
      minPack: safeMinPack,
      impliedUnitPriceDZD: impliedUnit,
      commissionPercent: Number((clampedCommission * 100).toFixed(1)),
      platformFeeDZD,
      merchantNetDZD,
      solidarityPartnerBenefitDZD,
    },
  };
}
