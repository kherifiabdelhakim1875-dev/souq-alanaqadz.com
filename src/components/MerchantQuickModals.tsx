import React, { useState } from 'react';
import {
  MessageCircle,
  ExternalLink,
  Phone,
  Send,
  Flame,
  Check,
  ShoppingCart,
  AlertTriangle,
  Package,
  RefreshCw,
  X,
} from 'lucide-react';
import { Product, Order, SaleType } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import {
  maskAlgerianPhonePublic,
  sanitizeWhatsAppDigits,
  sanitizeTelHref,
} from '../utils/algerianPrivacy';
import { computeStoreBestsellers } from '../utils/storeBestsellers';
import {
  ALGERIAN_MERCHANT_PROFILES,
  VENDOR_REPUTATIONS,
  HISTORICAL_STORE_ORDER_LEDGER,
} from '../data/mockData';
import { safeReadJsonBody } from '../utils/safeFetchJson';

export interface MerchantQuickModalsProps {
  selectedMerchantId: string;
  effectiveProducts: Product[];
  effectiveOrders: Order[];
  currency: AllowedCurrency;
  isMerchantQuickChatOpen: boolean;
  onCloseQuickChat: () => void;
  isMerchantTopProductsOpen: boolean;
  onCloseTopProducts: () => void;
  isMerchantQuickStockOpen: boolean;
  onCloseQuickStock: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    saleType: SaleType,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
  onOpenFullStore: (merchantId: string) => void;
  onQuickStockUpdate: (prod: Product, nextStockRaw: number) => Promise<void>;
}

export const MerchantQuickModals: React.FC<MerchantQuickModalsProps> = ({
  selectedMerchantId,
  effectiveProducts,
  effectiveOrders,
  currency,
  isMerchantQuickChatOpen,
  onCloseQuickChat,
  isMerchantTopProductsOpen,
  onCloseTopProducts,
  isMerchantQuickStockOpen,
  onCloseQuickStock,
  onAddToCart,
  onOpenFullStore,
  onQuickStockUpdate,
}) => {
  const [quickChatDraft, setQuickChatDraft] = useState('');
  const [quickChatHistoryByVendor, setQuickChatHistoryByVendor] = useState<
    Record<string, Array<{ id: string; sender: 'user' | 'merchant'; text: string; time: string }>>
  >({});
  const [quickTopAddedId, setQuickTopAddedId] = useState<string | null>(null);
  const [quickStockDrafts, setQuickStockDrafts] = useState<Record<string, number>>({});
  const [quickStockUpdatedId, setQuickStockUpdatedId] = useState<string | null>(null);

  const handleStockCommit = async (prod: Product, nextStockRaw: number) => {
    const nextStock = Math.max(0, Math.round(Number.isFinite(nextStockRaw) ? nextStockRaw : 0));
    setQuickStockDrafts((prev) => ({ ...prev, [prod.id]: nextStock }));
    setQuickStockUpdatedId(prod.id);
    window.setTimeout(() => {
      setQuickStockUpdatedId((curr) => (curr === prod.id ? null : curr));
    }, 1800);
    await onQuickStockUpdate(prod, nextStock);
  };

  return (
    <>
      {isMerchantQuickChatOpen &&
        (() => {
          const activeMerchant =
            ALGERIAN_MERCHANT_PROFILES[selectedMerchantId] || ALGERIAN_MERCHANT_PROFILES['v-01'];
          const isAcceptedMerchant = Boolean(activeMerchant?.verifiedAlgerianLaw);
          const privateFrameId = `PRV-FRAME-${activeMerchant?.id || selectedMerchantId}`;
          const activeReputation = VENDOR_REPUTATIONS[selectedMerchantId];
          const reputationScore =
            activeReputation?.reputationScore ?? activeMerchant?.reputationScore ?? 98;
          const onTimeRate = activeReputation?.deliveryOnTimeRate ?? 98.2;
          const avgHours = Math.max(14, Math.min(48, Math.round(36 - (onTimeRate - 90) * 1.8)));
          const maskedMerchantPhone = maskAlgerianPhonePublic(
            activeMerchant?.phone || '0550123456'
          );
          const cleanWhatsapp = sanitizeWhatsAppDigits(
            activeMerchant?.whatsappPhone || activeMerchant?.phone || '0550123456'
          );
          const cleanTelHref = sanitizeTelHref(activeMerchant?.phone || '0550123456');
          const prefilledWaText = `السلام عليكم، أتواصل في الإطار الخاص (${privateFrameId}) مع متجر "${activeMerchant?.storeName || 'التاجر'}" بخصوص المنتجات وتفاصيل التوصيل والمقاسات بالسنتيمتر.`;
          const waHref = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(prefilledWaText)}`;
          const messages = quickChatHistoryByVendor[selectedMerchantId] || [
            {
              id: 'welcome-msg',
              sender: 'merchant' as const,
              text: isAcceptedMerchant
                ? `مرحباً بكم في الإطار الخاص (${privateFrameId}) لمتجر ${activeMerchant?.storeName}! نحن متاحون للرد على استفساراتكم حول المقاسات بالـ cm وأسعار التجزئة والجملة والتوصيل (~${avgHours} ساعة).`
                : `ترحب المنصة بهذا المتجر المرخص وطنياً؛ يرجى إتمام تفعيل ملفه بالسجل التجاري أو بطاقة الحرفي لفتح التواصل المباشر فوراً.`,
              time: 'الآن',
            },
          ];

          const handleSendQuickMessage = async (textToSend?: string) => {
            const finalMsg = (textToSend ?? quickChatDraft).trim();
            if (!finalMsg || !isAcceptedMerchant) return;
            const timeLabel = new Date().toLocaleTimeString('ar-DZ', {
              hour: '2-digit',
              minute: '2-digit',
            });
            const userEntry = {
              id: `u-${Date.now()}`,
              sender: 'user' as const,
              text: finalMsg,
              time: timeLabel,
            };

            let replyText = `تم تمرير رسالتكم حصرياً داخل الإطار الخاص (${privateFrameId}) لـ "${activeMerchant?.storeName}". للتواصل الهاتفي المحمي (18-07): ${maskedMerchantPhone}.`;
            try {
              const res = await fetch('/api/merchants/private-contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  vendorId: activeMerchant.id,
                  senderName: 'مشتري بالمنصة',
                  channel: 'direct_chat',
                  message: finalMsg,
                }),
              });
              const data = await safeReadJsonBody<any>(res);
              if (!res.ok && res.status === 403) {
                replyText = data?.error || 'تم رفض الرسالة لمخالفة قواعد القبول أو القانون 18-05.';
              } else if (data?.message) {
                replyText = data.message;
              }
            } catch {
              // graceful local private-frame confirmation
            }

            const replyEntry = {
              id: `m-${Date.now() + 1}`,
              sender: 'merchant' as const,
              text: replyText,
              time: timeLabel,
            };
            setQuickChatHistoryByVendor((prev) => ({
              ...prev,
              [selectedMerchantId]: [
                ...(prev[selectedMerchantId] || messages),
                userEntry,
                replyEntry,
              ],
            }));
            if (textToSend === undefined) {
              setQuickChatDraft('');
            }
          };

          return (
            <div
              className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label={`دردشة وتواصل خاص مع ${activeMerchant?.storeName}`}
              dir="rtl"
            >
              <div className="w-full max-w-lg bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden">
                <div className="bg-stone-900 text-white px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black truncate">{activeMerchant?.storeName}</h3>
                      <div className="flex items-center gap-2 text-[11px] text-stone-300 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                          {isAcceptedMerchant ? `مقبول · ${privateFrameId}` : 'غير مقبول بعد'}
                        </span>
                        <span>·</span>
                        <span>السمعة {reputationScore}%</span>
                        <span>·</span>
                        <span>التوصيل ~{avgHours} س</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseQuickChat}
                    className="p-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-colors"
                    aria-label="إغلاق نافذة مراسلة التاجر"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {isAcceptedMerchant ? (
                  <div className="p-4 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>واتساب خاص ({maskedMerchantPhone})</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </a>
                    <a
                      href={cleanTelHref}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-900 border border-stone-300 text-xs font-bold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-amber-600" />
                      <span>اتصال محمي: {maskedMerchantPhone}</span>
                    </a>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50 border-b border-amber-200 text-xs font-bold text-amber-900">
                    المنصة ترحب بالتجار المرخصين وطنياً؛ يمكن تفعيل التواصل المباشر فور تأكيد السجل التجاري أو بطاقة الحرفي.
                  </div>
                )}

                <div className="p-4 max-h-64 overflow-y-auto space-y-2.5 bg-white">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.sender === 'user' ? 'items-start' : 'items-end'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-stone-900 text-white rounded-tr-sm'
                            : 'bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-tl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="text-[10px] text-stone-400 mt-1 px-1">{msg.time}</span>
                    </div>
                  ))}
                </div>

                <div className="px-4 py-2 bg-stone-50 border-t border-stone-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  {[
                    'استفسار عن مقاسات السنتيمتر cm',
                    'تسعير طلبية جملة بالكمية',
                    'مدة وتكلفة التوصيل لولايتي',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={!isAcceptedMerchant}
                      onClick={() => void handleSendQuickMessage(preset)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 text-stone-700 border border-stone-200 text-[10px] font-bold whitespace-nowrap transition-colors disabled:opacity-40"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendQuickMessage();
                  }}
                  className="p-3 bg-white border-t border-stone-200 flex items-center gap-2"
                >
                  <input
                    type="text"
                    disabled={!isAcceptedMerchant}
                    value={quickChatDraft}
                    onChange={(e) => setQuickChatDraft(e.target.value)}
                    placeholder={`اكتب رسالتك داخل الإطار الخاص (${privateFrameId})...`}
                    className="flex-1 px-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!isAcceptedMerchant || !quickChatDraft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-amber-300 text-xs font-black transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال</span>
                  </button>
                </form>
              </div>
            </div>
          );
        })()}

      {isMerchantTopProductsOpen &&
        (() => {
          const activeMerchant =
            ALGERIAN_MERCHANT_PROFILES[selectedMerchantId] || ALGERIAN_MERCHANT_PROFILES['v-01'];
          const storeProducts = effectiveProducts.filter((p) => p.vendorId === selectedMerchantId);
          const summary = computeStoreBestsellers(
            storeProducts,
            effectiveOrders,
            HISTORICAL_STORE_ORDER_LEDGER,
            'all'
          );
          const topProducts =
            summary.bestsellers.length > 0
              ? summary.bestsellers
              : summary.allRankedProducts.slice(0, 4);

          return (
            <div
              className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label={`أكثر المنتجات طلباً لدى ${activeMerchant?.storeName}`}
              dir="rtl"
            >
              <div className="w-full max-w-2xl bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden">
                <div className="bg-stone-900 text-white px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black truncate">
                        أكثر المنتجات طلباً — {activeMerchant?.storeName}
                      </h3>
                      <p className="text-[11px] text-stone-300">
                        مرتبة تلقائياً حسب بيانات الطلبات الفعلية ({summary.totalHistoricalOrders} طلب مؤكد · {summary.totalUnitsSold} قطعة/حزمة)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseTopProducts}
                    className="p-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-colors"
                    aria-label="إغلاق نافذة أكثر المنتجات طلباً"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 max-h-[65vh] overflow-y-auto space-y-3 bg-stone-50">
                  {topProducts.length === 0 ? (
                    <div className="p-6 text-center text-xs font-bold text-stone-500 bg-white rounded-2xl border border-stone-200">
                      لا توجد منتجات مسجلة لهذا المتجر حالياً.
                    </div>
                  ) : (
                    topProducts.map((item) => {
                      const prod = item.product;
                      const priceDZD =
                        prod.saleType === 'wholesale'
                          ? prod.wholesalePriceDZD || prod.retailPriceDZD
                          : prod.retailPriceDZD;
                      const formatted = formatCurrencyPrice(priceDZD, currency).formatted;
                      const justAdded = quickTopAddedId === prod.id;

                      return (
                        <div
                          key={prod.id}
                          className="bg-white rounded-2xl border border-stone-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-amber-300 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={prod.image}
                              alt={prod.name}
                              loading="lazy"
                              decoding="async"
                              className="w-16 h-16 rounded-xl object-cover border border-stone-200 shrink-0 bg-stone-100"
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="px-2 py-0.5 rounded bg-stone-900 text-amber-300 text-[10px] font-black tabular-nums">
                                  #{item.rank}
                                </span>
                                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 tabular-nums">
                                  {item.ordersCount} طلب · {item.unitsSold}{' '}
                                  {prod.saleType === 'wholesale' ? 'حزمة' : 'قطعة'}
                                </span>
                              </div>
                              <h4 className="text-xs sm:text-sm font-black text-stone-950 truncate">
                                {prod.name}
                              </h4>
                              <p className="text-[11px] text-stone-500 truncate">
                                {prod.fabric} · الأكثر طلباً في: {item.topWilaya}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                            <div className="text-right">
                              <span className="block text-[10px] text-stone-500">
                                {prod.saleType === 'wholesale' ? 'سعر الجملة' : 'سعر التجزئة'}
                              </span>
                              <span className="text-sm font-black text-stone-950 tabular-nums">
                                {formatted}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onAddToCart(
                                  prod,
                                  1,
                                  prod.saleType,
                                  prod.sizes?.[0] || 'M',
                                  prod.colors?.[0] || 'عادي'
                                );
                                setQuickTopAddedId(prod.id);
                                window.setTimeout(() => setQuickTopAddedId(null), 1500);
                              }}
                              disabled={prod.stock <= 0}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-colors shrink-0 ${
                                justAdded
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-stone-900 hover:bg-stone-800 text-amber-300 disabled:opacity-40'
                              }`}
                            >
                              {justAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>تمت الإضافة ✓</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                  <span>إضافة للسلة</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-5 py-3 bg-white border-t border-stone-200 flex items-center justify-between gap-3 text-xs">
                  <span className="text-stone-500">
                    معاينة حضورية مكفولة بالـ cm قبل الدفع (القانون 18-05)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseTopProducts();
                      onOpenFullStore(selectedMerchantId);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black transition-colors"
                  >
                    فتح صفحة المتجر الكاملة
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {isMerchantQuickStockOpen &&
        (() => {
          const activeMerchant =
            ALGERIAN_MERCHANT_PROFILES[selectedMerchantId] || ALGERIAN_MERCHANT_PROFILES['v-01'];
          const storeProductsSorted = effectiveProducts
            .filter((p) => p.vendorId === selectedMerchantId)
            .slice()
            .sort((a, b) => Number(a.stock ?? 0) - Number(b.stock ?? 0));
          const lowCount = storeProductsSorted.filter((p) => Number(p.stock ?? 0) < 5).length;

          return (
            <div
              className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label={`تحديث المخزون السريع — ${activeMerchant?.storeName}`}
              dir="rtl"
            >
              <div className="w-full max-w-2xl bg-white rounded-3xl border border-stone-200 shadow-2xl overflow-hidden">
                <div className="bg-stone-900 text-white px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-5 h-5 text-rose-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black truncate">
                        تنبيه المخزون والتحديث السريع — {activeMerchant?.storeName}
                      </h3>
                      <p className="text-[11px] text-stone-300 tabular-nums">
                        {lowCount > 0
                          ? `يوجد ${lowCount} منتج مخزونه أقل من 5 قطع — حدّث الكمية فوراً لتفادي نفاد العرض`
                          : 'جميع منتجات المتجر في مستوى مخزون آمن (5 قطع فأكثر)'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseQuickStock}
                    className="p-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-colors"
                    aria-label="إغلاق نافذة تحديث المخزون السريع"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 max-h-[65vh] overflow-y-auto space-y-3 bg-stone-50">
                  {storeProductsSorted.length === 0 ? (
                    <div className="p-6 text-center text-xs font-bold text-stone-500 bg-white rounded-2xl border border-stone-200">
                      لا توجد منتجات مسجلة لهذا المتجر حالياً.
                    </div>
                  ) : (
                    storeProductsSorted.map((prod) => {
                      const currentStock = Number(prod.stock ?? 0);
                      const isLow = currentStock < 5;
                      const draftValue = quickStockDrafts[prod.id] ?? currentStock;
                      const justUpdated = quickStockUpdatedId === prod.id;

                      return (
                        <div
                          key={prod.id}
                          className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            isLow ? 'bg-rose-50/70 border-rose-300' : 'bg-white border-stone-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={prod.image}
                              alt={prod.name}
                              loading="lazy"
                              decoding="async"
                              className="w-14 h-14 rounded-xl object-cover border border-stone-200 shrink-0 bg-stone-100"
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {isLow ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black tabular-nums">
                                    <AlertTriangle className="w-3 h-3" />
                                    <span>
                                      {currentStock === 0
                                        ? 'نفد المخزون (0 قطعة)'
                                        : `مخزون منخفض (${currentStock} قطع)`}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold tabular-nums">
                                    <Package className="w-3 h-3" />
                                    <span>متوفر: {currentStock} قطعة</span>
                                  </span>
                                )}
                                <span className="text-[10px] font-bold text-stone-500">
                                  {prod.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}
                                </span>
                              </div>
                              <h4 className="text-xs sm:text-sm font-black text-stone-950 truncate">
                                {prod.name}
                              </h4>
                            </div>
                          </div>

                          <div className="flex items-center flex-wrap gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-200/70">
                            {[5, 10, 25].map((delta) => (
                              <button
                                key={delta}
                                type="button"
                                onClick={() => void handleStockCommit(prod, currentStock + delta)}
                                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-stone-300 text-stone-900 text-[11px] font-black tabular-nums transition-colors"
                                title={`إضافة ${delta} قطعة للمخزون فوراً`}
                              >
                                +{delta}
                              </button>
                            ))}
                            <input
                              type="number"
                              min={0}
                              aria-label={`الكمية الجديدة لمنتج ${prod.name}`}
                              value={draftValue}
                              onChange={(e) => {
                                const parsed = Math.max(0, Number(e.target.value || 0));
                                setQuickStockDrafts((prev) => ({
                                  ...prev,
                                  [prod.id]: Number.isFinite(parsed) ? parsed : 0,
                                }));
                              }}
                              className="w-16 px-2 py-1.5 text-xs font-black text-center bg-white border border-stone-300 rounded-lg text-stone-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400"
                            />
                            <button
                              type="button"
                              onClick={() => void handleStockCommit(prod, draftValue)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-black transition-colors shrink-0 ${
                                justUpdated
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-stone-900 hover:bg-stone-800 text-amber-300'
                              }`}
                            >
                              {justUpdated ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>تم ✓</span>
                                </>
                              ) : (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  <span>تحديث</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="px-5 py-3 bg-white border-t border-stone-200 flex items-center justify-between gap-3 text-xs">
                  <span className="text-stone-500">
                    يظهر تنبيه الشريط تلقائياً لأي منتج ينخفض مخزونه عن 5 قطع
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseQuickStock();
                      onOpenFullStore(selectedMerchantId);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black transition-colors"
                  >
                    عرض المتجر الكامل
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </>
  );
};
