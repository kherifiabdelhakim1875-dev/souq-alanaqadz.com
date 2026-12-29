import { StoreFollowSubscription, StockAlertEvent, SmartOrderNotification, Product } from '../types';

const FOLLOWED_STORES_KEY = 'dz_followed_stores_v1';
const STOCK_ALERTS_KEY = 'dz_stock_alerts_history_v1';

export const INITIAL_FOLLOWED_STORES: StoreFollowSubscription[] = [
  {
    vendorId: 'v-hafsa',
    vendorName: 'دار حفصة للأزياء والخياطة الرفيعة 🧕',
    vendorWilaya: '19 - سطيف',
    followedAt: 'منذ 3 أيام',
    notifyOnNewProduct: true,
    notifyOnPriceDrop: true,
    minDiscountPercent: 5,
    channel: 'app_inbox',
    active: true,
  },
  {
    vendorId: 'v-01',
    vendorName: 'أتيليه المتيجة للأزياء الرجالية',
    vendorWilaya: '16 - الجزائر العاصمة',
    followedAt: 'منذ أسبوع',
    notifyOnNewProduct: true,
    notifyOnPriceDrop: true,
    minDiscountPercent: 10,
    channel: 'app_inbox',
    active: true,
  },
  {
    vendorId: 'v-02',
    vendorName: 'دار الأصالة للأزياء التقليدية',
    vendorWilaya: '25 - قسنطينة',
    followedAt: 'منذ أسبوعين',
    notifyOnNewProduct: true,
    notifyOnPriceDrop: true,
    minDiscountPercent: 10,
    channel: 'app_inbox',
    active: true,
  }
];

export const INITIAL_STOCK_ALERTS: StockAlertEvent[] = [
  {
    id: 'ALERT-01-PRICE-DROP',
    type: 'price_drop',
    vendorId: 'v-hafsa',
    vendorName: 'دار حفصة للأزياء والخياطة الرفيعة 🧕',
    vendorWilaya: '19 - سطيف',
    productId: 'prod-hafsa-01',
    productName: 'حجاب ملكي كريب فاخر بقصّة واسعة ومقاسات دقيقة بالسنتيمتر',
    productImage: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg',
    category: 'women',
    saleType: 'retail',
    oldPriceDZD: 4800,
    newPriceDZD: 3900,
    discountPercent: 19,
    discountSavingsDZD: 900,
    timestamp: 'منذ 15 دقيقة',
    notifiedFollowersCount: 420,
    statutoryProof: 'المادة 18 من القانون 18-05: تخفيض فعلي مباشر بدون وسطاء مع ضمان استرجاع 100%',
    sizes: ['M (102cm)', 'L (108cm)', 'XL (114cm)'],
    fabric: 'قماش كريب ملكي تركي أصيل 100%'
  },
  {
    id: 'ALERT-02-NEW-PROD',
    type: 'new_product',
    vendorId: 'v-01',
    vendorName: 'أتيليه المتيجة للأزياء الرجالية',
    vendorWilaya: '16 - الجزائر العاصمة',
    productId: 'prod-01',
    productName: 'بدلة رجالية صيفية إيطالية قطن وكتان أصلي 2026',
    productImage: '/src/assets/images/mens_blazer_suit_1794586805012.jpg',
    category: 'men',
    saleType: 'retail',
    newPriceDZD: 12500,
    timestamp: 'منذ 45 دقيقة',
    notifiedFollowersCount: 380,
    statutoryProof: 'سلعة جديدة معتمدة بالسجل التجاري ومطابقة لمعايير السنتيمتر الوطنية',
    sizes: ['48 (96cm)', '50 (100cm)', '52 (104cm)', '54 (108cm)'],
    fabric: 'كتان طبيعي 70% + قطن جزائري 30%'
  },
  {
    id: 'ALERT-03-PRICE-DROP',
    type: 'price_drop',
    vendorId: 'v-02',
    vendorName: 'دار الأصالة للأزياء التقليدية',
    vendorWilaya: '25 - قسنطينة',
    productId: 'prod-02',
    productName: 'قفطان قسنطيني أصيل مطرز بالمجبود والفتلة الحرة باليد',
    productImage: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg',
    category: 'women',
    saleType: 'retail',
    oldPriceDZD: 28000,
    newPriceDZD: 22900,
    discountPercent: 18,
    discountSavingsDZD: 5100,
    timestamp: 'منذ ساعتين',
    notifiedFollowersCount: 295,
    statutoryProof: 'المادة 18 من القانون 18-05: تخفيض مباشر من ورشة الخياطة للمستهلك',
    sizes: ['38 (90cm)', '40 (94cm)', '42 (98cm)', '44 (102cm)'],
    fabric: 'قطيفة جنوة أصلية مطرزة بخيوط المجبود الذهبي'
  },
  {
    id: 'ALERT-04-RESTOCK',
    type: 'stock_replenished',
    vendorId: 'v-03',
    vendorName: 'مؤسسة الهضاب لتجارة الألبسة بالجملة',
    vendorWilaya: '19 - سطيف (العلمة)',
    productId: 'prod-04',
    productName: 'حزمة كراتين قمصان صيفية قطن 100% بالجملة (12 قميص)',
    productImage: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg',
    category: 'men',
    saleType: 'wholesale',
    newPriceDZD: 15600,
    timestamp: 'منذ 4 ساعات',
    notifiedFollowersCount: 512,
    statutoryProof: 'تجديد مخزون الجملة بسعر المصنع مباشرة بنسبة عمولة 1% فقط',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    fabric: 'قطن خالص 100%'
  }
];

/**
 * Retrieve followed stores from localStorage or defaults
 */
export function getFollowedStores(): StoreFollowSubscription[] {
  if (typeof window === 'undefined') return INITIAL_FOLLOWED_STORES;
  try {
    const raw = localStorage.getItem(FOLLOWED_STORES_KEY);
    if (!raw) {
      localStorage.setItem(FOLLOWED_STORES_KEY, JSON.stringify(INITIAL_FOLLOWED_STORES));
      return INITIAL_FOLLOWED_STORES;
    }
    return JSON.parse(raw);
  } catch (e) {
    return INITIAL_FOLLOWED_STORES;
  }
}

/**
 * Save followed stores to localStorage
 */
export function saveFollowedStores(stores: StoreFollowSubscription[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FOLLOWED_STORES_KEY, JSON.stringify(stores));
  } catch (e) {
    console.error('Failed to save followed stores', e);
  }
}

/**
 * Check if a specific vendor store is followed
 */
export function isStoreFollowed(vendorId: string): boolean {
  const stores = getFollowedStores();
  return stores.some(s => s.vendorId === vendorId && s.active);
}

/**
 * Toggle follow status for a store
 */
export function toggleFollowStore(
  vendorId: string,
  vendorName: string,
  vendorWilaya: string
): { isNowFollowed: boolean; allStores: StoreFollowSubscription[] } {
  const current = getFollowedStores();
  const existingIdx = current.findIndex(s => s.vendorId === vendorId);

  let updated: StoreFollowSubscription[];
  let isNowFollowed = false;

  if (existingIdx > -1) {
    if (current[existingIdx].active) {
      // Deactivate / unfollow
      updated = current.map((s, idx) => idx === existingIdx ? { ...s, active: false } : s);
      isNowFollowed = false;
    } else {
      // Re-activate
      updated = current.map((s, idx) => idx === existingIdx ? { ...s, active: true } : s);
      isNowFollowed = true;
    }
  } else {
    // Add new follow
    const newSubscription: StoreFollowSubscription = {
      vendorId,
      vendorName,
      vendorWilaya,
      followedAt: 'الآن',
      notifyOnNewProduct: true,
      notifyOnPriceDrop: true,
      minDiscountPercent: 5,
      channel: 'app_inbox',
      active: true,
    };
    updated = [newSubscription, ...current];
    isNowFollowed = true;
  }

  saveFollowedStores(updated);
  return { isNowFollowed, allStores: updated };
}

/**
 * Update preferences for a followed store
 */
export function updateStoreFollowPreferences(
  vendorId: string,
  updates: Partial<StoreFollowSubscription>
): StoreFollowSubscription[] {
  const current = getFollowedStores();
  const updated = current.map(s => {
    if (s.vendorId === vendorId) {
      return { ...s, ...updates };
    }
    return s;
  });
  saveFollowedStores(updated);
  return updated;
}

/**
 * Retrieve Stock Alert events history
 */
export function getStockAlertHistory(): StockAlertEvent[] {
  if (typeof window === 'undefined') return INITIAL_STOCK_ALERTS;
  try {
    const raw = localStorage.getItem(STOCK_ALERTS_KEY);
    if (!raw) {
      localStorage.setItem(STOCK_ALERTS_KEY, JSON.stringify(INITIAL_STOCK_ALERTS));
      return INITIAL_STOCK_ALERTS;
    }
    return JSON.parse(raw);
  } catch (e) {
    return INITIAL_STOCK_ALERTS;
  }
}

/**
 * Save stock alert history
 */
export function saveStockAlertHistory(alerts: StockAlertEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STOCK_ALERTS_KEY, JSON.stringify(alerts));
  } catch (e) {
    console.error('Failed to save stock alerts history', e);
  }
}

/**
 * Add a new alert to history
 */
export function addStockAlertEvent(event: StockAlertEvent): StockAlertEvent[] {
  const current = getStockAlertHistory();
  const updated = [event, ...current];
  saveStockAlertHistory(updated);
  return updated;
}

/**
 * Convert a StockAlertEvent into a SmartOrderNotification
 */
export function createNotificationFromAlert(alert: StockAlertEvent): SmartOrderNotification {
  const isPriceDrop = alert.type === 'price_drop';
  const isNewProd = alert.type === 'new_product';

  const type = isPriceDrop 
    ? 'stock_alert_price_drop' 
    : isNewProd 
      ? 'stock_alert_new_product' 
      : 'stock_alert_replenished';

  let title = '';
  let message = '';

  if (isPriceDrop) {
    title = `📉 تخفيض سعر (${alert.discountPercent}%): ${alert.vendorName}`;
    message = `تم تخفيض سعر "${alert.productName}" من ${alert.oldPriceDZD?.toLocaleString()} دج إلى ${alert.newPriceDZD.toLocaleString()} دج (وفر: ${alert.discountSavingsDZD?.toLocaleString()} دج مباشر).`;
  } else if (isNewProd) {
    title = `✨ سلعة جديدة مضافة: ${alert.vendorName}`;
    message = `أضاف المتجر سلعة جديدة "${alert.productName}" بسعر ${alert.newPriceDZD.toLocaleString()} دج مع مطابقة السنتيمتر وحق المعاينة.`;
  } else {
    title = `📦 تجديد مخزون متوفر: ${alert.vendorName}`;
    message = `تم تجديد مخزون "${alert.productName}" وجاهز للشحن الفوري لـ 58 ولاية.`;
  }

  return {
    id: `notif-alert-${alert.id}-${Date.now()}`,
    orderId: alert.productId || 'STOCK-ALERT',
    type,
    title,
    message,
    timestamp: 'الآن',
    read: false,
    statusIcon: isPriceDrop ? 'tag' : isNewProd ? 'sparkles' : 'package',
    productName: alert.productName,
    vendorId: alert.vendorId,
    productId: alert.productId,
    productImage: alert.productImage,
    oldPriceDZD: alert.oldPriceDZD,
    newPriceDZD: alert.newPriceDZD,
    discountPercent: alert.discountPercent,
    discountSavingsDZD: alert.discountSavingsDZD,
    alertKind: alert.type,
    senderMerchantName: alert.vendorName,
    senderMerchantWilaya: alert.vendorWilaya,
    documentedTimestamp: new Date().toISOString(),
    isLegalCertified: true,
  };
}

/**
 * Audio Chime via Web Audio API (gentle pleasant double-tone notification)
 */
export function playChimeSound(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc1.frequency.setValueAtTime(880, now + 0.12); // A5

    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.46);
  } catch (e) {
    // Audio context may be restricted before user gesture, safely ignore
  }
}
