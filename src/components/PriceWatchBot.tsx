import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  Bot,
  TrendingDown,
  Heart,
  BellRing,
  ShoppingCart,
  Eye,
  Trash2,
  Plus,
  Play,
  Pause,
  RefreshCw,
  ShieldCheck,
  Check,
  Wifi,
  WifiOff,
  SlidersHorizontal,
  Tag,
  Volume2,
  Smartphone,
} from 'lucide-react';
import {
  Product,
  SaleType,
  SmartOrderNotification,
  TrackedProductWatch,
  BrowserPushPreferences,
  SimulatedPushNotificationItem,
} from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { WsConnectionStatus } from '../hooks/useRealTimeNotificationEngine';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface PriceWatchMetrics {
  alertsSent: number;
  alertClicks: number;
  cartConversions: number;
  conversionRatePct: number;
  totalSavingsDZD: number;
}

interface PriceWatchDispatchEntry {
  id: string;
  productId: string;
  productName: string;
  vendorName: string;
  oldPriceDZD: number;
  newPriceDZD: number;
  discountPercent: number;
  savingsDZD: number;
  watchersNotified: number;
  dispatchedAt: string;
  lawProof: string;
}

interface PriceWatchBotProps {
  isOpen: boolean;
  onClose: () => void;
  subscriberId: string;
  products: Product[];
  trackedWatches: TrackedProductWatch[];
  notifications: SmartOrderNotification[];
  wsStatus: WsConnectionStatus;
  currency: AllowedCurrency;
  browserPushPrefs?: BrowserPushPreferences;
  simulatedPushHistory?: SimulatedPushNotificationItem[];
  onToggleTrackProduct: (
    product: Product,
    prefs?: { notifyOnPriceDrop?: boolean; notifyOnInventoryChange?: boolean; targetMaxPriceDZD?: number }
  ) => void;
  onUpdateTrackPrefs: (
    productId: string,
    prefs: { notifyOnPriceDrop?: boolean; notifyOnInventoryChange?: boolean; targetMaxPriceDZD?: number | null }
  ) => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    saleType: SaleType,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onSelectProduct: (product: Product) => void;
  onMarkAsRead?: (notifId: string) => void;
  onUpdateBrowserPushPrefs?: (
    patch: Partial<
      Pick<
        BrowserPushPreferences,
        | 'enabled'
        | 'simulatedPushEnabled'
        | 'soundEnabled'
        | 'autoWatchDropMonitorEnabled'
        | 'notifyOnOrderStatus'
        | 'notifyOnPriceUpdates'
        | 'notifyOnLowStock'
      >
    >
  ) => Promise<BrowserPushPreferences>;
  onEnableBrowserPush?: () => Promise<{ ok: boolean }>;
  onTestSimulatedPush?: (product?: Product) => Promise<SmartOrderNotification | null>;
  onTriggeredAlerts?: (alerts: SmartOrderNotification[]) => void;
}

export const PriceWatchBot: React.FC<PriceWatchBotProps> = ({
  isOpen,
  onClose,
  subscriberId,
  products,
  trackedWatches,
  notifications,
  wsStatus,
  currency,
  browserPushPrefs,
  simulatedPushHistory = [],
  onToggleTrackProduct,
  onUpdateTrackPrefs,
  onAddToCart,
  onSelectProduct,
  onMarkAsRead,
  onUpdateBrowserPushPrefs,
  onEnableBrowserPush,
  onTestSimulatedPush,
  onTriggeredAlerts,
}) => {
  const [botActive, setBotActive] = useState<boolean>(true);
  const [isTestingPush, setIsTestingPush] = useState<boolean>(false);
  const [lastScanAt, setLastScanAt] = useState<string>('');
  const [metrics, setMetrics] = useState<PriceWatchMetrics>({
    alertsSent: 0,
    alertClicks: 0,
    cartConversions: 0,
    conversionRatePct: 0,
    totalSavingsDZD: 0,
  });
  const [recentDispatches, setRecentDispatches] = useState<PriceWatchDispatchEntry[]>([]);
  const [selectedAddProductId, setSelectedAddProductId] = useState<string>('');
  const [targetPriceDrafts, setTargetPriceDrafts] = useState<Record<string, string>>({});
  const [savedTargetId, setSavedTargetId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isToggling, setIsToggling] = useState<boolean>(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [addedCartAlertId, setAddedCartAlertId] = useState<string | null>(null);

  const fetchBotStatus = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/price-watch-bot/status?subscriberId=${encodeURIComponent(subscriberId)}`
      );
      if (!res.ok) return;
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        setBotActive(Boolean(data.active));
        if (data.lastScanAt) setLastScanAt(data.lastScanAt);
        if (data.metrics) setMetrics(data.metrics);
        if (Array.isArray(data.recentDispatches)) {
          setRecentDispatches(data.recentDispatches);
        }
      }
    } catch {
      // Keep current state until next sync
    }
  }, [subscriberId]);

  useEffect(() => {
    if (!isOpen) return;
    fetchBotStatus();
  }, [isOpen, fetchBotStatus]);

  const untrackedProducts = useMemo(
    () => products.filter((p) => !trackedWatches.some((w) => w.productId === p.id)),
    [products, trackedWatches]
  );

  useEffect(() => {
    if (untrackedProducts.length > 0 && !untrackedProducts.some((p) => p.id === selectedAddProductId)) {
      setSelectedAddProductId(untrackedProducts[0].id);
    }
  }, [untrackedProducts, selectedAddProductId]);

  useEffect(() => {
    setTargetPriceDrafts((prev) => {
      const next = { ...prev };
      for (const w of trackedWatches) {
        if (next[w.productId] === undefined) {
          next[w.productId] = w.targetMaxPriceDZD ? String(w.targetMaxPriceDZD) : '';
        }
      }
      return next;
    });
  }, [trackedWatches]);

  const priceDropNotifications = useMemo(
    () => notifications.filter((n) => n.type === 'stock_alert_price_drop'),
    [notifications]
  );

  // Merge live WebSocket notifications with server dispatch history deduplicated by ID
  const unifiedPriceDropFeed = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{
      id: string;
      productId: string;
      productName: string;
      productImage?: string;
      vendorName: string;
      oldPriceDZD?: number;
      newPriceDZD?: number;
      discountPercent?: number;
      savingsDZD?: number;
      timestamp: string;
      read: boolean;
      watchersNotified?: number;
    }> = [];

    for (const n of priceDropNotifications) {
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      const matchedProduct = products.find((p) => p.id === n.productId);
      items.push({
        id: n.id,
        productId: n.productId || '',
        productName: n.productName || matchedProduct?.name || n.title,
        productImage: n.productImage || matchedProduct?.image,
        vendorName: n.senderMerchantName || matchedProduct?.vendorName || 'تاجر معتمد',
        oldPriceDZD: n.oldPriceDZD,
        newPriceDZD: n.newPriceDZD,
        discountPercent: n.discountPercent,
        savingsDZD: n.discountSavingsDZD,
        timestamp: n.timestamp,
        read: n.read,
        watchersNotified: n.clientWatchersNotified,
      });
    }

    for (const d of recentDispatches) {
      if (seen.has(d.id)) continue;
      seen.add(d.id);
      const matchedProduct = products.find((p) => p.id === d.productId);
      items.push({
        id: d.id,
        productId: d.productId,
        productName: d.productName,
        productImage: matchedProduct?.image,
        vendorName: d.vendorName,
        oldPriceDZD: d.oldPriceDZD,
        newPriceDZD: d.newPriceDZD,
        discountPercent: d.discountPercent,
        savingsDZD: d.savingsDZD,
        timestamp: d.dispatchedAt,
        read: false,
        watchersNotified: d.watchersNotified,
      });
    }

    return items;
  }, [priceDropNotifications, recentDispatches, products]);

  const handleToggleBot = async () => {
    if (isToggling) return;
    setIsToggling(true);
    try {
      const res = await fetch('/api/price-watch-bot/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !botActive }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        setBotActive(Boolean(data.active));
        setStatusFeedback(
          data.active
            ? 'تم تفعيل روبوت PriceWatchBot للمراقبة التلقائية وبث التنبيهات الفورية.'
            : 'تم إيقاف المسح التلقائي مؤقتاً مع الاحتفاظ بقائمة المفضلة.'
        );
      }
    } catch {
      setStatusFeedback('تعذر تحديث حالة الروبوت حالياً.');
    } finally {
      setIsToggling(false);
    }
  };

  const handleRunScan = async (specificProduct?: TrackedProductWatch, dropPercent = 12) => {
    if (isScanning) return;
    setIsScanning(true);
    setStatusFeedback(null);

    try {
      const catalogSnapshot = products.map((p) => ({
        productId: p.id,
        name: p.name,
        image: p.image,
        vendorId: p.vendorId,
        vendorName: p.vendorName,
        priceDZD:
          p.saleType === 'wholesale'
            ? p.wholesalePriceDZD || p.retailPriceDZD
            : p.retailPriceDZD,
        stock: p.stock,
      }));

      const res = await fetch('/api/price-watch-bot/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscriberId,
          productId: specificProduct?.productId,
          dropPercent,
          productsCatalog: catalogSnapshot,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (data.metrics) setMetrics(data.metrics);
        if (data.lastScanAt) setLastScanAt(data.lastScanAt);
        if (Array.isArray(data.recentDispatches)) {
          setRecentDispatches(data.recentDispatches);
        }
        if (Array.isArray(data.triggeredAlerts) && data.triggeredAlerts.length > 0 && onTriggeredAlerts) {
          onTriggeredAlerts(data.triggeredAlerts);
        }
        if (data.paused) {
          setStatusFeedback(data.message || 'الروبوت متوقف مؤقتاً.');
        } else if (data.alertsTriggeredCount > 0) {
          setStatusFeedback(
            `أرسل PriceWatchBot ${data.alertsTriggeredCount} إشعار Push فوري للمتابعين عن انخفاض السعر.`
          );
        } else {
          setStatusFeedback(
            data.message || 'أضف منتجات مفضلة ليقوم الروبوت بمراقبة أسعارها وإرسال إشعارات Push تلقائياً.'
          );
        }
      }
    } catch {
      setStatusFeedback('تعذر الاتصال بخادم مراقبة الأسعار.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleTriggerSamplePush = async () => {
    if (!onTestSimulatedPush || isTestingPush) return;
    setIsTestingPush(true);
    try {
      const watchedProd = trackedWatches[0]
        ? products.find((p) => p.id === trackedWatches[0].productId)
        : products[0];
      const sent = await onTestSimulatedPush(watchedProd);
      if (sent) {
        setStatusFeedback(`تم إرسال إشعار Push محاكى بنجاح لمنتج "${sent.productName || watchedProd?.name || 'المراقبة'}"`);
        await fetchBotStatus();
      }
    } finally {
      setIsTestingPush(false);
    }
  };

  const handleSaveTargetPrice = (watch: TrackedProductWatch) => {
    const raw = (targetPriceDrafts[watch.productId] || '').trim();
    const numeric = Number(raw);
    if (!raw) {
      onUpdateTrackPrefs(watch.productId, { targetMaxPriceDZD: null });
    } else if (Number.isFinite(numeric) && numeric > 0) {
      onUpdateTrackPrefs(watch.productId, { targetMaxPriceDZD: Math.round(numeric) });
    } else {
      return;
    }
    setSavedTargetId(watch.productId);
    setTimeout(() => setSavedTargetId(null), 2000);
  };

  const recordConversion = async (action: 'view' | 'add_to_cart', productId: string, alertId: string) => {
    try {
      const res = await fetch('/api/price-watch-bot/conversion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, productId, alertId }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.metrics) {
        setMetrics(data.metrics);
      }
    } catch {
      // ignore non-blocking telemetry
    }
  };

  const handleConvertToCart = (item: (typeof unifiedPriceDropFeed)[number]) => {
    const prod = products.find((p) => p.id === item.productId);
    if (!prod) return;
    if (onMarkAsRead) onMarkAsRead(item.id);
    onAddToCart(
      prod,
      1,
      prod.saleType,
      prod.sizes?.[0] || 'M',
      prod.colors?.[0] || 'عادي'
    );
    setAddedCartAlertId(item.id);
    setTimeout(() => setAddedCartAlertId(null), 1800);
    recordConversion('add_to_cart', prod.id, item.id);
  };

  const handleInspectProduct = (item: (typeof unifiedPriceDropFeed)[number]) => {
    const prod = products.find((p) => p.id === item.productId);
    if (!prod) return;
    if (onMarkAsRead) onMarkAsRead(item.id);
    recordConversion('view', prod.id, item.id);
    onClose();
    onSelectProduct(prod);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 text-right"
      dir="rtl"
    >
      <div className="relative bg-white rounded-3xl max-w-6xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[94vh] flex flex-col">
        {/* Top Header */}
        <div className="bg-stone-950 text-white p-5 sm:p-6 border-b border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-stone-950 flex items-center justify-center shrink-0">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-white">
                  نظام مراقبة الأسعار الفوري (PriceWatchBot)
                </h2>
                <span className="text-xs text-stone-300 flex items-center gap-1.5">
                  {wsStatus === 'connected' ? (
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>{wsStatus === 'connected' ? 'بث WebSocket متصل' : 'جاري المزامنة'}</span>
                  <span aria-hidden="true">·</span>
                  <span className={botActive ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                    {botActive ? 'المراقبة التلقائية نشطة' : 'متوقف مؤقتاً'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1">
                يرسل تنبيهات فورية للمشترين المتابعين فور انخفاض أسعار منتجاتهم المفضلة لتعزيز التحويل الفوري للسلة · وفق المادة 18 من القانون 18-05
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              disabled={isToggling}
              onClick={handleToggleBot}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                botActive
                  ? 'bg-stone-900 hover:bg-stone-800 text-stone-200 border-stone-700'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 border-emerald-400'
              }`}
            >
              {botActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{botActive ? 'إيقاف مؤقت' : 'تشغيل الروبوت'}</span>
            </button>

            <button
              type="button"
              disabled={isScanning}
              onClick={() => handleRunScan(undefined, 12)}
              className="px-4 py-2 rounded-xl text-xs font-black bg-amber-400 hover:bg-amber-300 text-stone-950 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{isScanning ? 'جاري فحص الأسعار...' : 'فحص وبث تنبيهات الأسعار الآن'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4-Column Conversion & Watch Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-stone-200 border-b border-stone-200 shrink-0">
          <div className="bg-stone-50 px-5 py-3.5">
            <div className="text-[11px] font-semibold text-stone-500">المفضلة قيد المراقبة</div>
            <div className="text-xl font-black text-stone-900 font-mono tabular-nums mt-0.5">
              {trackedWatches.length}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">منتج في قائمة المتابعة</div>
          </div>

          <div className="bg-stone-50 px-5 py-3.5">
            <div className="text-[11px] font-semibold text-stone-500">تنبيهات انخفاض السعر المرسلة</div>
            <div className="text-xl font-black text-stone-900 font-mono tabular-nums mt-0.5">
              {metrics.alertsSent}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">إشعار فوري للمتابعين</div>
          </div>

          <div className="bg-stone-50 px-5 py-3.5">
            <div className="text-[11px] font-semibold text-stone-500">التحويلات للسلة والشراء</div>
            <div className="text-xl font-black text-emerald-700 font-mono tabular-nums mt-0.5">
              {metrics.cartConversions}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">
              معاينة {metrics.alertClicks} · إضافة للسلة {metrics.cartConversions}
            </div>
          </div>

          <div className="bg-stone-50 px-5 py-3.5">
            <div className="text-[11px] font-semibold text-stone-500">معدل التحويل والتوفير المحقق</div>
            <div className="text-xl font-black text-emerald-700 font-mono tabular-nums mt-0.5">
              {metrics.conversionRatePct}%
            </div>
            <div className="text-[11px] text-stone-600 font-mono tabular-nums mt-0.5">
              إجمالي التوفير: {formatCurrencyPrice(metrics.totalSavingsDZD, currency).formatted}
            </div>
          </div>
        </div>

        {/* Simulated Push Notifications Control Bar */}
        <div className="px-5 py-3 bg-white border-b border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-black text-stone-900">
              <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>تنبيهات Push المحاكية التلقائية</span>
            </div>

            {onUpdateBrowserPushPrefs && (
              <div className="flex items-center gap-3 flex-wrap text-xs text-stone-700">
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={browserPushPrefs?.simulatedPushEnabled !== false}
                    onChange={(e) =>
                      void onUpdateBrowserPushPrefs({ simulatedPushEnabled: e.target.checked })
                    }
                    className="rounded accent-emerald-600"
                  />
                  <span>إشعارات Push الفورية</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={browserPushPrefs?.autoWatchDropMonitorEnabled !== false}
                    onChange={(e) =>
                      void onUpdateBrowserPushPrefs({ autoWatchDropMonitorEnabled: e.target.checked })
                    }
                    className="rounded accent-emerald-600"
                  />
                  <span>فحص تلقائي عند الإضافة للمراقبة</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={browserPushPrefs?.soundEnabled !== false}
                    onChange={(e) =>
                      void onUpdateBrowserPushPrefs({ soundEnabled: e.target.checked })
                    }
                    className="rounded accent-emerald-600"
                  />
                  <Volume2 className="w-3.5 h-3.5 text-stone-500" />
                  <span>نغمة تنبيه</span>
                </label>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <span className="text-[11px] font-mono tabular-nums text-stone-500">
              إشعارات Push المستلمة: {simulatedPushHistory.length}
            </span>

            {browserPushPrefs &&
              browserPushPrefs.permission !== 'unsupported' &&
              browserPushPrefs.permission !== 'granted' &&
              onEnableBrowserPush && (
                <button
                  type="button"
                  onClick={() => void onEnableBrowserPush()}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 whitespace-nowrap shrink-0 transition-colors"
                >
                  ربط إشعارات المتصفح أيضاً
                </button>
              )}

            {onTestSimulatedPush && (
              <button
                type="button"
                disabled={isTestingPush}
                onClick={() => void handleTriggerSamplePush()}
                className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-emerald-700 hover:bg-emerald-600 text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{isTestingPush ? 'جاري الإرسال...' : 'تجربة إشعار Push محاكى'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Feedback Line */}
        {statusFeedback && (
          <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{statusFeedback}</span>
            </div>
            {lastScanAt && (
              <span className="text-[11px] font-mono text-emerald-700 shrink-0">
                آخر فحص: {new Date(lastScanAt).toLocaleTimeString('ar-DZ')}
              </span>
            )}
          </div>
        )}

        {/* Main 2-Column Workspace */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white">
          {/* Column 1: Watchlist Favorites & Target Prices */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
              <div>
                <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-600" />
                  <span>المنتجات المفضلة وقواعد السعر المستهدف</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  حدد السعر المستهدف لكل منتج ليصلك التنبيه الفوري فور تحققه.
                </p>
              </div>
            </div>

            {/* Add Product to Favorites Watchlist */}
            {untrackedProducts.length > 0 && (
              <div className="flex items-center gap-2 bg-stone-50 p-3 rounded-2xl border border-stone-200">
                <select
                  value={selectedAddProductId}
                  onChange={(e) => setSelectedAddProductId(e.target.value)}
                  className="flex-1 min-w-0 text-xs bg-white border border-stone-300 rounded-xl px-3 py-2 text-stone-900 font-semibold focus:outline-none focus:border-stone-900"
                  aria-label="اختر منتجاً للمتابعة"
                >
                  {untrackedProducts.map((p) => {
                    const basePrice =
                      p.saleType === 'wholesale'
                        ? p.wholesalePriceDZD || p.retailPriceDZD
                        : p.retailPriceDZD;
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name.slice(0, 46)} ({formatCurrencyPrice(basePrice, currency).formatted})
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const target = products.find((p) => p.id === selectedAddProductId);
                    if (target) {
                      onToggleTrackProduct(target, { notifyOnPriceDrop: true, notifyOnInventoryChange: true });
                    }
                  }}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>أضف للمفضلة</span>
                </button>
              </div>
            )}

            {trackedWatches.length === 0 ? (
              <div className="p-8 bg-stone-50 rounded-2xl border border-stone-200 text-center space-y-3">
                <Heart className="w-8 h-8 text-stone-300 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-stone-800">قائمة المنتجات المفضلة المراقَبة فارغة</p>
                  <p className="text-xs text-stone-500">
                    اختر منتجاً أعلاه أو اضغط زر متابعة السعر على أي سلعة في الكتالوج لبدء المراقبة اللحظية.
                  </p>
                </div>
                {products[0] && (
                  <button
                    type="button"
                    onClick={() =>
                      onToggleTrackProduct(products[0], {
                        notifyOnPriceDrop: true,
                        notifyOnInventoryChange: true,
                      })
                    }
                    className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-amber-300 rounded-xl text-xs font-black"
                  >
                    ابدأ بمراقبة {products[0].name.slice(0, 28)}
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {trackedWatches.map((watch) => {
                  const matchedProd = products.find((p) => p.id === watch.productId);
                  const livePriceDZD = matchedProd
                    ? matchedProd.saleType === 'wholesale'
                      ? matchedProd.wholesalePriceDZD || matchedProd.retailPriceDZD
                      : matchedProd.retailPriceDZD
                    : watch.trackedPriceDZD;
                  const imgSrc = (watch.productImage || matchedProd?.image || '').trim() || null;
                  const targetReached =
                    typeof watch.targetMaxPriceDZD === 'number' &&
                    watch.targetMaxPriceDZD > 0 &&
                    livePriceDZD <= watch.targetMaxPriceDZD;

                  return (
                    <div
                      key={watch.productId}
                      className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={watch.productName}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-xl object-cover border border-stone-200 bg-white shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-stone-200 flex items-center justify-center shrink-0">
                            <Tag className="w-5 h-5 text-stone-500" />
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs sm:text-sm font-black text-stone-900 line-clamp-1">
                              {watch.productName}
                            </h4>
                            <button
                              type="button"
                              onClick={() => {
                                if (matchedProd) onToggleTrackProduct(matchedProd);
                              }}
                              className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg transition-colors shrink-0"
                              title="إزالة من المفضلة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-stone-600 mt-1 flex-wrap">
                            <span>{watch.vendorName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums font-black text-stone-900">
                              {formatCurrencyPrice(livePriceDZD, currency).formatted}
                            </span>
                            {targetReached && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-700 font-bold">السعر المستهدف تحقق</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Target Max Price Rule + Instant Bot Drop Action */}
                      <div className="pt-2.5 border-t border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                          <input
                            type="number"
                            min={100}
                            step={100}
                            value={targetPriceDrafts[watch.productId] ?? ''}
                            onChange={(e) =>
                              setTargetPriceDrafts((prev) => ({
                                ...prev,
                                [watch.productId]: e.target.value,
                              }))
                            }
                            placeholder="سعر مستهدف (د.ج)"
                            className="w-32 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveTargetPrice(watch)}
                            className="px-2.5 py-1.5 bg-white hover:bg-stone-100 border border-stone-300 rounded-lg text-[11px] font-bold text-stone-800 whitespace-nowrap shrink-0"
                          >
                            {savedTargetId === watch.productId ? 'تم الحفظ ✓' : 'حفظ الهدف'}
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label className="flex items-center gap-1 text-[11px] font-bold text-stone-700 cursor-pointer ml-1">
                            <input
                              type="checkbox"
                              checked={watch.notifyOnPriceDrop}
                              onChange={(e) =>
                                onUpdateTrackPrefs(watch.productId, { notifyOnPriceDrop: e.target.checked })
                              }
                              className="rounded accent-emerald-600"
                            />
                            <span>تنبيه السعر</span>
                          </label>

                          <button
                            type="button"
                            disabled={isScanning}
                            onClick={() => handleRunScan(watch, 15)}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-[11px] font-black whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
                            title="تطبيق خفض سعر حقيقي -15% وبث تنبيه فوري للمتابعين"
                          >
                            بث خفض -15%
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Column 2: Instant Price-Drop Alerts & 1-Click Cart Conversion */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200">
              <div>
                <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-emerald-700" />
                  <span>تنبيهات انخفاض الأسعار الفورية والتحويل للسلة</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  اطلب فور وصول التنبيه بالسعر المخفّض مباشرة لضمان الاستفادة قبل نفاد الكمية.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums font-bold text-stone-600 shrink-0">
                {unifiedPriceDropFeed.length} تنبيه
              </span>
            </div>

            {unifiedPriceDropFeed.length === 0 ? (
              <div className="p-8 bg-stone-50 rounded-2xl border border-stone-200 text-center space-y-3">
                <BellRing className="w-8 h-8 text-stone-300 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-stone-800">لا توجد تنبيهات انخفاض سعر مسجلة بعد</p>
                  <p className="text-xs text-stone-500">
                    اضغط &quot;فحص وبث تنبيهات الأسعار الآن&quot; أو &quot;بث خفض -15%&quot; على أحد المنتجات المفضلة لرؤية التنبيه الفوري.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {unifiedPriceDropFeed.map((item) => {
                  const imgSrc = item.productImage?.trim() || null;
                  const isAdded = addedCartAlertId === item.id;
                  const matchedProd = products.find((p) => p.id === item.productId);

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl border transition-colors space-y-3 ${
                        item.read ? 'bg-white border-stone-200' : 'bg-emerald-50/40 border-emerald-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={item.productName}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                            <TrendingDown className="w-6 h-6" />
                          </div>
                        )}

                        <div className="flex-1 min-w-0 space-y-1">
                          <h4 className="text-xs sm:text-sm font-black text-stone-900 line-clamp-1">
                            {item.productName}
                          </h4>

                          <div className="flex items-center gap-2 text-[11px] text-stone-600 flex-wrap">
                            <span>{item.vendorName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 font-bold">Push محاكى فوري</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{item.timestamp}</span>
                            {typeof item.watchersNotified === 'number' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>أُرسل لـ {item.watchersNotified} متابع</span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-2.5 flex-wrap pt-1 font-mono tabular-nums">
                            {typeof item.oldPriceDZD === 'number' && item.oldPriceDZD > 0 && (
                              <span className="text-xs text-stone-400 line-through">
                                {formatCurrencyPrice(item.oldPriceDZD, currency).formatted}
                              </span>
                            )}
                            {typeof item.newPriceDZD === 'number' && item.newPriceDZD > 0 && (
                              <span className="text-sm font-black text-emerald-700">
                                {formatCurrencyPrice(item.newPriceDZD, currency).formatted}
                              </span>
                            )}
                            {typeof item.discountPercent === 'number' && item.discountPercent > 0 && (
                              <span className="text-xs font-black text-emerald-800">
                                (-{item.discountPercent}%)
                              </span>
                            )}
                            {typeof item.savingsDZD === 'number' && item.savingsDZD > 0 && (
                              <span className="text-[11px] font-sans font-bold text-stone-700">
                                وفر {formatCurrencyPrice(item.savingsDZD, currency).formatted}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-stone-200/80 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] text-stone-600 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>تخفيض حقيقي مطابق للمادة 18 (قانون 18-05)</span>
                        </span>

                        {matchedProd && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleInspectProduct(item)}
                              className="px-3 py-1.5 bg-white hover:bg-stone-100 border border-stone-300 rounded-xl text-xs font-bold text-stone-800 flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>معاينة</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleConvertToCart(item)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                                isAdded
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-stone-900 hover:bg-stone-800 text-amber-300'
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>أُضيف للسلة</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                  <span>أضف للسلة بالسعر الجديد</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
