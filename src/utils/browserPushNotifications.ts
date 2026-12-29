import {
  BrowserPushPermissionState,
  BrowserPushPreferences,
  SmartOrderNotification,
} from '../types';

const PUSH_PREFS_STORAGE_KEY = 'dz_browser_push_prefs_v1';

const ORDER_STATUS_TYPES = new Set([
  'new_order_received',
  'order_linked',
  'order_processing',
  'order_shipped',
  'order_delivered',
  'payment_escrow_held',
  'payment_settled',
]);

const PRICE_UPDATE_TYPES = new Set(['stock_alert_price_drop']);

const STOCK_ALERT_TYPES = new Set([
  'stock_alert_low_stock',
  'stock_alert_out_of_stock',
  'stock_alert_replenished',
  'stock_alert_new_product',
]);

const dispatchedBrowserPushIds = new Set<string>();

export function getBrowserNotificationPermission(): BrowserPushPermissionState {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  const perm = window.Notification.permission;
  if (perm === 'granted' || perm === 'denied' || perm === 'default') {
    return perm;
  }
  return 'default';
}

export function loadStoredPushPreferences(): BrowserPushPreferences {
  const permission = getBrowserNotificationPermission();
  const fallback: BrowserPushPreferences = {
    enabled: false,
    simulatedPushEnabled: true,
    soundEnabled: true,
    autoWatchDropMonitorEnabled: true,
    notifyOnOrderStatus: true,
    notifyOnPriceUpdates: true,
    notifyOnLowStock: true,
    permission,
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(PUSH_PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed?.enabled) && permission === 'granted',
      simulatedPushEnabled: parsed?.simulatedPushEnabled !== false,
      soundEnabled: parsed?.soundEnabled !== false,
      autoWatchDropMonitorEnabled: parsed?.autoWatchDropMonitorEnabled !== false,
      notifyOnOrderStatus: parsed?.notifyOnOrderStatus !== false,
      notifyOnPriceUpdates: parsed?.notifyOnPriceUpdates !== false,
      notifyOnLowStock: parsed?.notifyOnLowStock !== false,
      permission,
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return fallback;
  }
}

export function saveStoredPushPreferences(prefs: BrowserPushPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PUSH_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export async function requestBrowserPushPermission(): Promise<BrowserPushPermissionState> {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  if (window.Notification.permission === 'granted') {
    return 'granted';
  }
  if (window.Notification.permission === 'denied') {
    return 'denied';
  }
  try {
    const result = await window.Notification.requestPermission();
    if (result === 'granted' || result === 'denied' || result === 'default') {
      return result;
    }
    return getBrowserNotificationPermission();
  } catch {
    return getBrowserNotificationPermission();
  }
}

export function shouldTriggerSimulatedPush(
  notif: SmartOrderNotification,
  prefs: BrowserPushPreferences
): boolean {
  if (prefs.simulatedPushEnabled === false) return false;
  if (!notif || !notif.id) return false;

  const isPriceUpdate =
    PRICE_UPDATE_TYPES.has(notif.type) ||
    notif.alertKind === 'price_drop' ||
    (typeof notif.newPriceDZD === 'number' &&
      typeof notif.oldPriceDZD === 'number' &&
      notif.newPriceDZD < notif.oldPriceDZD);

  if (isPriceUpdate) {
    return prefs.notifyOnPriceUpdates !== false;
  }

  const isOrderStatus =
    ORDER_STATUS_TYPES.has(notif.type) ||
    notif.smartCategory === 'new_orders' ||
    notif.smartCategory === 'payment_status';

  if (isOrderStatus) {
    return prefs.notifyOnOrderStatus !== false;
  }

  const isStockAlert = STOCK_ALERT_TYPES.has(notif.type);
  if (isStockAlert) {
    return prefs.notifyOnLowStock !== false;
  }

  return Boolean(notif.isRealTimeWs);
}

export function playSimulatedPushChime(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(880, now);
    osc1.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.25);
    osc1.onended = () => {
      try {
        void ctx.close();
      } catch {
        // ignore close errors
      }
    };
    return true;
  } catch {
    return false;
  }
}

export function shouldTriggerBrowserPush(
  notif: SmartOrderNotification,
  prefs: BrowserPushPreferences
): boolean {
  if (!prefs.enabled) return false;
  if (getBrowserNotificationPermission() !== 'granted') return false;
  if (!notif || !notif.id || dispatchedBrowserPushIds.has(notif.id)) return false;

  const isOrderStatus =
    ORDER_STATUS_TYPES.has(notif.type) ||
    notif.smartCategory === 'new_orders' ||
    notif.smartCategory === 'payment_status';

  const isPriceUpdate =
    PRICE_UPDATE_TYPES.has(notif.type) ||
    notif.alertKind === 'price_drop' ||
    (typeof notif.newPriceDZD === 'number' && typeof notif.oldPriceDZD === 'number');

  const isStockAlert = STOCK_ALERT_TYPES.has(notif.type);

  if (isOrderStatus && prefs.notifyOnOrderStatus) return true;
  if (isPriceUpdate && prefs.notifyOnPriceUpdates) return true;
  if (isStockAlert && prefs.notifyOnLowStock) return true;

  return false;
}

export async function showBrowserPushNotification(
  notif: SmartOrderNotification,
  onClick?: (notif: SmartOrderNotification) => void
): Promise<boolean> {
  if (getBrowserNotificationPermission() !== 'granted') return false;
  if (dispatchedBrowserPushIds.has(notif.id)) return false;
  dispatchedBrowserPushIds.add(notif.id);
  if (dispatchedBrowserPushIds.size > 200) {
    const first = dispatchedBrowserPushIds.values().next().value;
    if (first) dispatchedBrowserPushIds.delete(first);
  }

  const title = notif.title || 'تحديث من الأناقة';
  const body = notif.message || 'يوجد تحديث جديد في مركز الإشعارات.';
  const options: NotificationOptions = {
    body,
    icon: '/og-preview.jpg',
    badge: '/og-preview.jpg',
    dir: 'rtl',
    lang: 'ar-DZ',
    tag: `dz-elegance-${notif.id}`,
    requireInteraction: false,
  };

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fallback to standard Window Notification constructor
  }

  try {
    const instance = new window.Notification(title, options);
    instance.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore focus restriction
      }
      instance.close();
      onClick?.(notif);
    };
    return true;
  } catch {
    return false;
  }
}

export async function sendTestBrowserPushNotification(
  onClick?: (notif: SmartOrderNotification) => void
): Promise<boolean> {
  const testNotif: SmartOrderNotification = {
    id: `PUSH-TEST-${Date.now()}`,
    orderId: 'DZ-PUSH-TEST',
    type: 'stock_alert_price_drop',
    title: 'تم تفعيل إشعارات المتصفح بنجاح 🔔',
    message: 'ستصلك الآن تنبيهات فورية عند تغيّر حالة الطلب أو انخفاض أسعار السلع التي تتابعها.',
    timestamp: new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' }),
    read: false,
    statusIcon: 'bell',
    isRealTimeWs: true,
    alertKind: 'price_drop',
  };
  return showBrowserPushNotification(testNotif, onClick);
}
