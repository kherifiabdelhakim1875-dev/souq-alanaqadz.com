import React, { useState, useEffect } from 'react';
import { BellRing, ShoppingCart, Eye, X, TrendingDown, Check, Volume2, VolumeX } from 'lucide-react';
import { Product, SimulatedPushNotificationItem, SmartOrderNotification } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';

interface SimulatedPushBannerStackProps {
  items: SimulatedPushNotificationItem[];
  products: Product[];
  currency: AllowedCurrency;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onDismiss: (id: string) => void;
  onClearAll: () => void;
  onAddToCartFromPush: (notif: SmartOrderNotification, product: Product) => void;
  onInspectProductFromPush: (notif: SmartOrderNotification, product: Product) => void;
  onOpenNotificationsHub: (notif: SmartOrderNotification) => void;
}

export const SimulatedPushBannerStack: React.FC<SimulatedPushBannerStackProps> = ({
  items,
  products,
  currency,
  soundEnabled,
  onToggleSound,
  onDismiss,
  onClearAll,
  onAddToCartFromPush,
  onInspectProductFromPush,
  onOpenNotificationsHub,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [addedPushId, setAddedPushId] = useState<string | null>(null);

  // Auto-dismiss non-hovered simulated push banners gently after 11s
  useEffect(() => {
    if (items.length === 0) return;
    const activeIds = items.filter((item) => item.id !== hoveredId).map((item) => item.id);
    if (activeIds.length === 0) return;
    const oldestId = activeIds[activeIds.length - 1];
    const timer = setTimeout(() => {
      onDismiss(oldestId);
    }, 11000);
    return () => clearTimeout(timer);
  }, [items, hoveredId, onDismiss]);

  if (items.length === 0) return null;

  const visibleItems = items.slice(0, 3);

  return (
    <aside
      aria-label="إشعارات الأسعار الفورية المحاكية"
      aria-live="polite"
      dir="rtl"
      className="fixed top-20 left-3 sm:left-5 z-[60] w-[min(24rem,calc(100vw-1.5rem))] space-y-2.5 pointer-events-none"
    >
      {visibleItems.length > 1 && (
        <div className="pointer-events-auto flex items-center justify-between px-3.5 py-2 rounded-xl bg-stone-950/95 text-stone-100 border border-stone-800 shadow-lg text-xs">
          <span className="font-bold tabular-nums">
            إشعارات PriceWatchBot ({items.length})
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              className="p-1 text-stone-300 hover:text-white transition-colors"
              title={soundEnabled ? 'كتم صوت التنبيه' : 'تفعيل صوت التنبيه'}
              aria-label={soundEnabled ? 'كتم صوت التنبيه' : 'تفعيل صوت التنبيه'}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="text-amber-300 hover:text-amber-200 font-bold whitespace-nowrap shrink-0"
            >
              مسح الكل
            </button>
          </div>
        </div>
      )}

      {visibleItems.map((pushItem, idx) => {
        const { notification: notif } = pushItem;
        const matchedProduct = notif.productId
          ? products.find((p) => p.id === notif.productId)
          : undefined;
        const isPriceDrop =
          notif.type === 'stock_alert_price_drop' ||
          notif.alertKind === 'price_drop' ||
          (typeof notif.newPriceDZD === 'number' &&
            typeof notif.oldPriceDZD === 'number' &&
            notif.newPriceDZD < notif.oldPriceDZD);
        const imgSrc = (notif.productImage || matchedProduct?.image || '').trim() || null;
        const isJustAdded = addedPushId === pushItem.id;

        return (
          <div
            key={pushItem.id}
            onMouseEnter={() => setHoveredId(pushItem.id)}
            onMouseLeave={() => setHoveredId(null)}
            className={`pointer-events-auto rounded-2xl shadow-2xl border p-3.5 transition-all duration-200 ${
              idx > 0 ? 'hidden sm:block' : ''
            } ${
              isPriceDrop
                ? 'bg-stone-950 text-white border-emerald-500/50'
                : 'bg-white text-stone-900 border-stone-200'
            }`}
          >
            {/* Top Notification Origin Row */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-current/10">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    isPriceDrop
                      ? 'bg-emerald-500 text-stone-950'
                      : 'bg-amber-400 text-stone-950'
                  }`}
                >
                  {isPriceDrop ? (
                    <TrendingDown className="w-3.5 h-3.5" />
                  ) : (
                    <BellRing className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] truncate">
                  <span className={`font-black ${isPriceDrop ? 'text-emerald-300' : 'text-stone-900'}`}>
                    PriceWatchBot
                  </span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className="opacity-75 truncate">
                    {isPriceDrop ? 'إشعار انخفاض سعر فوري' : 'تنبيه لحظي'}
                  </span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                  <span className="opacity-65 shrink-0">الآن</span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {visibleItems.length === 1 && (
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className="p-1 opacity-70 hover:opacity-100 transition-opacity"
                    title={soundEnabled ? 'كتم صوت التنبيه' : 'تفعيل صوت التنبيه'}
                    aria-label={soundEnabled ? 'كتم صوت التنبيه' : 'تفعيل صوت التنبيه'}
                  >
                    {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDismiss(pushItem.id)}
                  className="p-1 opacity-70 hover:opacity-100 transition-opacity"
                  aria-label="إغلاق الإشعار"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Main Push Body */}
            <div className="mt-2.5 flex items-start gap-3">
              {imgSrc ? (
                <img
                  src={imgSrc}
                  alt={notif.productName || notif.title}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover border border-current/15 shrink-0 bg-stone-100"
                />
              ) : (
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    isPriceDrop ? 'bg-stone-800 text-emerald-400' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  <BellRing className="w-5 h-5" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-black leading-snug line-clamp-1">
                  {notif.productName || notif.title}
                </h4>

                <p className={`text-[11px] mt-0.5 line-clamp-2 leading-relaxed ${isPriceDrop ? 'text-stone-300' : 'text-stone-600'}`}>
                  {notif.message}
                </p>

                {isPriceDrop &&
                  typeof notif.newPriceDZD === 'number' &&
                  typeof notif.oldPriceDZD === 'number' && (
                    <div className="mt-2 flex items-center gap-2 flex-wrap font-mono tabular-nums text-xs">
                      <span className="text-stone-400 line-through">
                        {formatCurrencyPrice(notif.oldPriceDZD, currency).formatted}
                      </span>
                      <span className="font-black text-emerald-300">
                        {formatCurrencyPrice(notif.newPriceDZD, currency).formatted}
                      </span>
                      {typeof notif.discountPercent === 'number' && notif.discountPercent > 0 && (
                        <span className="font-black text-amber-300">
                          -{notif.discountPercent}%
                        </span>
                      )}
                      {pushItem.targetPriceReached && (
                        <>
                          <span aria-hidden="true" className="text-stone-500">·</span>
                          <span className="font-sans font-bold text-[11px] text-emerald-300">
                            تحقق سعرك المستهدف
                          </span>
                        </>
                      )}
                    </div>
                  )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-3 pt-2.5 border-t border-current/10 flex items-center justify-end gap-2">
              {isPriceDrop && matchedProduct && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onInspectProductFromPush(notif, matchedProduct);
                      onDismiss(pushItem.id);
                    }}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Eye className="w-3 h-3" />
                    <span>معاينة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCartFromPush(notif, matchedProduct);
                      setAddedPushId(pushItem.id);
                      setTimeout(() => {
                        onDismiss(pushItem.id);
                      }, 700);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      isJustAdded
                        ? 'bg-emerald-400 text-stone-950'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-stone-950'
                    }`}
                  >
                    {isJustAdded ? (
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
                </>
              )}

              {(!isPriceDrop || !matchedProduct) && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenNotificationsHub(notif);
                    onDismiss(pushItem.id);
                  }}
                  className="px-3 py-1.5 rounded-lg text-[11px] font-black bg-amber-400 hover:bg-amber-300 text-stone-950 whitespace-nowrap shrink-0 transition-colors"
                >
                  عرض في مركز الإشعارات
                </button>
              )}
            </div>
          </div>
        );
      })}
    </aside>
  );
};
