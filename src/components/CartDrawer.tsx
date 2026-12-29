import React, { useState } from 'react';
import { X, Trash2, Shield, Truck, CheckCircle2, ShoppingBag, Tag, Sparkles, CreditCard, AlertCircle, Building2, Copy, Printer, Check } from 'lucide-react';
import { Product, SaleType, Order, SmartOrderNotification } from '../types';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { 
  validateBaridiMobNoticeFormat, 
  isNoticeDuplicate, 
  registerConfirmedNotice, 
  PLATFORM_OFFICIAL_ACCOUNT 
} from '../utils/baridiMobValidator';
import { 
  applyPromoCodeCalculation, 
  getAllPromoCodes, 
  incrementPromoCodeUsage, 
  getLinkedPromoCode,
  linkActivePromoCode,
  clearLinkedPromoCode,
  syncPromoCodesFromServer,
  PromoApplicationResult 
} from '../utils/promoCodes';
import {
  COMMISSION_CONFIG_UPDATED_EVENT,
  getActiveCommissionConfig,
  INTERMEDIARY_DISCLAIMER_TEXT,
  LegalPageDocId,
  MANDATORY_TERMS_CHECKBOX_LABEL,
} from '../config/marketplaceConfig';
import { maskAlgerianIdentifier } from '../utils/algerianPrivacy';

export interface CartItem {
  product: Product;
  quantity: number;
  saleType: SaleType;
  selectedSize: string;
  selectedColor: string;
  unitPriceOverrideDZD?: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (index: number, newQty: number) => void;
  onRemoveItem: (index: number) => void;
  onCheckoutSuccess: (order: Order) => void;
  onOpenLogistics?: () => void;
  activeUserSession?: { name?: string; phone?: string; wilaya?: string } | null;
  currency?: AllowedCurrency;
  onAddNotification?: (notif: SmartOrderNotification) => void;
  onOpenLegalDoc?: (doc: LegalPageDocId) => void;
}

function resolveCartItemUnitPrice(item: CartItem): number {
  if (typeof item.unitPriceOverrideDZD === 'number' && Number.isFinite(item.unitPriceOverrideDZD) && item.unitPriceOverrideDZD > 0) {
    return Math.round(item.unitPriceOverrideDZD);
  }
  return item.saleType === 'wholesale'
    ? (item.product.wholesalePriceDZD || item.product.retailPriceDZD || 0)
    : item.product.retailPriceDZD;
}

function isValidAlgerianPhone(rawPhone: string): boolean {
  const digits = rawPhone.replace(/\D/g, '');
  if (/^0[567]\d{8}$/.test(digits)) return true;
  if (/^(?:213|00213)[567]\d{8}$/.test(digits)) return true;
  return false;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckoutSuccess,
  onOpenLogistics,
  activeUserSession,
  currency = 'DZD',
  onAddNotification,
  onOpenLegalDoc,
}) => {

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [selectedWilaya, setSelectedWilaya] = useState('16 - الجزائر العاصمة');
  const [deliveryMode, setDeliveryMode] = useState<'home' | 'desk'>('home');
  const [shippingAddress, setShippingAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState<Order | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [commissionConfig, setCommissionConfig] = useState(() => getActiveCommissionConfig());

  // Partner Promo Code State & Real-time Codes List
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoApplicationResult | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [availablePromoCodes, setAvailablePromoCodes] = useState(() => getAllPromoCodes());

  // Payment Method & BaridiMob Notice Validation
  const [paymentMethod, setPaymentMethod] = useState<'baridimob' | 'cod'>('baridimob');
  const [baridiMobNoticeId, setBaridiMobNoticeId] = useState('');
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [isNoticeVerified, setIsNoticeVerified] = useState(false);

  // Totals
  const subtotalDZD = items.reduce((acc, item) => {
    const price = resolveCartItemUnitPrice(item);
    return acc + price * item.quantity;
  }, 0);

  // Prefill buyer details from activeUserSession when opening CartDrawer
  React.useEffect(() => {
    if (!isOpen || !activeUserSession) return;
    if (!customerName && activeUserSession.name) {
      setCustomerName(activeUserSession.name);
    }
    if (!customerPhone && activeUserSession.phone) {
      setCustomerPhone(activeUserSession.phone);
    }
    if (activeUserSession.wilaya && ALGERIAN_WILAYAS.includes(activeUserSession.wilaya)) {
      setSelectedWilaya(activeUserSession.wilaya);
    }
  }, [isOpen, activeUserSession]);

  // Close drawer on Escape key
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const isAnyWholesale = items.some((i) => i.saleType === 'wholesale');
  const totalCartUnits = items.reduce((sum, i) => sum + Math.max(1, i.quantity), 0);

  // Shipping estimate based on wilaya and mode, with automatic 30% pooled corridor savings on wholesale or 2+ items
  const rawBaseShippingFeeDZD = items.length === 0 ? 0 : deliveryMode === 'desk' ? 450 : 750;
  const corridorPoolingActive = items.length > 0 && (isAnyWholesale || totalCartUnits >= 2);
  const corridorPoolDiscountDZD = corridorPoolingActive ? Math.round(rawBaseShippingFeeDZD * 0.3) : 0;
  const baseShippingFeeDZD = Math.max(0, rawBaseShippingFeeDZD - corridorPoolDiscountDZD);

  // Listen for custom promo codes & linked cart codes across the app
  React.useEffect(() => {
    syncPromoCodesFromServer();
    const handleUpdate = () => {
      setAvailablePromoCodes(getAllPromoCodes());
    };
    const handleLinked = (e: Event) => {
      const detailCode = (e as CustomEvent)?.detail?.code;
      if (detailCode && subtotalDZD > 0) {
        const res = applyPromoCodeCalculation(detailCode, subtotalDZD, baseShippingFeeDZD, isAnyWholesale);
        if (res.valid) {
          setAppliedPromo(res);
          setPromoError(null);
        }
      } else if (detailCode === null) {
        setAppliedPromo(null);
      }
    };
    const handleCommissionUpdate = () => setCommissionConfig(getActiveCommissionConfig());
    window.addEventListener('dz_promo_codes_updated', handleUpdate);
    window.addEventListener('dz_active_promo_linked', handleLinked);
    window.addEventListener(COMMISSION_CONFIG_UPDATED_EVENT, handleCommissionUpdate);
    return () => {
      window.removeEventListener('dz_promo_codes_updated', handleUpdate);
      window.removeEventListener('dz_active_promo_linked', handleLinked);
      window.removeEventListener(COMMISSION_CONFIG_UPDATED_EVENT, handleCommissionUpdate);
    };
  }, [subtotalDZD, baseShippingFeeDZD, isAnyWholesale]);

  // Auto-apply linked promo code whenever Cart opens or subtotal updates
  React.useEffect(() => {
    if (!isOpen || subtotalDZD <= 0) return;
    const activeCode = appliedPromo?.code || getLinkedPromoCode();
    if (activeCode) {
      const result = applyPromoCodeCalculation(activeCode, subtotalDZD, baseShippingFeeDZD, isAnyWholesale);
      if (result.valid) {
        setAppliedPromo(result);
        setPromoError(null);
      }
    }
  }, [isOpen, subtotalDZD, baseShippingFeeDZD, isAnyWholesale]);

  const shippingFeeDZD = appliedPromo?.isFreeShipping ? 0 : baseShippingFeeDZD;

  const promoDiscountDZD = appliedPromo ? appliedPromo.discountDZD : 0;
  const grandTotalDZD = Math.max(0, subtotalDZD + shippingFeeDZD - promoDiscountDZD);
  const effectiveCommRate =
    appliedPromo?.commissionRateOverride !== undefined
      ? appliedPromo.commissionRateOverride
      : isAnyWholesale
      ? commissionConfig.wholesaleCommissionPct / 100
      : commissionConfig.retailCommissionPct / 100;
  const merchantNetShareDZD = Math.max(0, subtotalDZD - Math.round(subtotalDZD * effectiveCommRate));
  const buyerTotalBenefitDZD =
    Math.round(subtotalDZD * 0.08) + (appliedPromo?.isFreeShipping ? rawBaseShippingFeeDZD : corridorPoolDiscountDZD) + promoDiscountDZD;

  const handleApplyPromoCode = (codeToApply?: string) => {
    const code = (codeToApply || promoCodeInput).trim().toUpperCase();
    setPromoError(null);
    if (!code) return;

    const result = applyPromoCodeCalculation(code, subtotalDZD, baseShippingFeeDZD, isAnyWholesale);
    if (result.valid) {
      linkActivePromoCode(code);
      setAppliedPromo(result);
      setPromoCodeInput('');
      setPromoError(null);
    } else {
      setPromoError(result.errorMessage || 'الكود غير معتمد أو منتهي الصلاحية');
    }
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || !customerName.trim() || !customerPhone.trim() || !agreedToTerms) return;

    setNoticeError(null);
    setPhoneError(null);

    if (!isValidAlgerianPhone(customerPhone)) {
      setPhoneError('يرجى إدخال رقم هاتف جزائري صحيح (10 أرقام يبدأ بـ 05 أو 06 أو 07) لتنسيق التسليم.');
      return;
    }

    // Algorithmic validation of BaridiMob notice ID before accepting the order
    if (paymentMethod === 'baridimob') {
      const formatCheck = validateBaridiMobNoticeFormat(baridiMobNoticeId);
      if (!formatCheck.isValid) {
        setNoticeError(formatCheck.reason || 'رقم إشعار الحوالة غير صحيح أو غير معتمد.');
        return;
      }
      if (isNoticeDuplicate(baridiMobNoticeId)) {
        setNoticeError('رقم إشعار الحوالة مستعمل مسبقاً بالمنصة! لا يمكن قبول نفس المعاملة مرتين.');
        return;
      }
      registerConfirmedNotice(baridiMobNoticeId);
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const primaryItem = items[0];
      const isWholesale = primaryItem.saleType === 'wholesale';
      // Commission rates: promo override if active, otherwise live admin config percentages
      const commRate = appliedPromo?.commissionRateOverride !== undefined
        ? appliedPromo.commissionRateOverride
        : isWholesale
        ? commissionConfig.wholesaleCommissionPct / 100
        : commissionConfig.retailCommissionPct / 100;
      const platformFee = Math.round(subtotalDZD * commRate);
      const vendorPayout = subtotalDZD - platformFee;

      // Increment promo usage counter if applied
      if (appliedPromo) {
        incrementPromoCodeUsage(appliedPromo.code);
      }

      const randomCodeSuffix = Math.floor(10000 + Math.random() * 90000);
      const courier = isWholesale ? 'Yalidine Fast Logistics' : 'ZR Express';
      const trackingCode = `DZ-${isWholesale ? 'YAL' : 'ZR'}-${randomCodeSuffix}-${selectedWilaya.substring(0, 2)}`;

      const newOrder: Order = {
        id: `DZ-ORD-${randomCodeSuffix}`,
        trackingCode,
        productName: items.map((i) => `${i.product.name} (x${i.quantity})`).join(' + '),
        productId: primaryItem.product.id,
        productImage: primaryItem.product.image,
        category: primaryItem.product.category,
        saleType: primaryItem.saleType,
        quantity: primaryItem.quantity,
        totalAmountDZD: grandTotalDZD,
        commissionPercentage: Math.round(commRate * 1000) / 10,
        platformFeeDZD: platformFee,
        vendorPayoutDZD: vendorPayout,
        buyerName: customerName,
        buyerPhone: customerPhone,
        shippingWilaya: selectedWilaya,
        shippingAddress: shippingAddress || 'العنوان الرئيسي للولاية',
        courierCompany: courier,
        deliveryMode,
        status: 'escrow_held',
        statusLabel: 'المبلغ محجوز في الضمان - قيد تجهيز البائع',
        createdAt: new Date().toLocaleString('ar-DZ'),
        escrowStatus: 'locked',
        trackingSteps: [
          {
            title: 'تأكيد الطلب وحجز المبلغ في الضمان المحايد',
            description: `تم تسجيل الطلب وحجز مبلغ ${grandTotalDZD.toLocaleString()} د.ج لحماية الطرفين مع ضمان حق المعاينة.`,
            timestamp: 'الآن',
            location: selectedWilaya,
            completed: true,
            current: true,
          },
          {
            title: 'تجهيز السلعة ومطابقة المقاسات من البائع',
            description: 'يقوم التاجر المستقل بإعداد الطرد والتغليف وفق بطاقة الوصف المعتمدة.',
            timestamp: 'خلال 24 ساعة',
            location: 'مستودع التاجر',
            completed: false,
            current: false,
          },
          {
            title: 'تسليم لشركة الشحن ' + courier,
            description: 'فحص الوزن وتوليد بوليصة التتبع الرسمية لنقل الطرد.',
            timestamp: 'غداً',
            location: 'وكالة الشحن',
            completed: false,
            current: false,
          },
          {
            title: 'المعاينة عند الاستلام وتسوية الحسابات',
            description: 'يقوم الزبون بفحص السلعة قبل دفع القيمة للعون، ثم تُحوّل أرباح البائع وتقتطع نسبة المنصة.',
            timestamp: 'خلال 48-72 ساعة',
            location: selectedWilaya,
            completed: false,
            current: false,
          }
        ]
      };

      if (onAddNotification) {
        onAddNotification({
          id: `NOTIF-${Date.now()}`,
          orderId: newOrder.id,
          type: 'order_linked',
          title: '🔗 تم الربط التلقائي 24/24',
          message: `تم ربط طلبك (${primaryItem.product.name}) وتثبيت المواصفات بالسنتيمتر cm.`,
          timestamp: 'الآن',
          read: false,
          statusIcon: 'link',
          courierName: courier,
          trackingCode,
          productName: primaryItem.product.name
        });
      }

      setOrderConfirmed(newOrder);
      onCheckoutSuccess(newOrder);
      setIsSubmitting(false);
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="سلة المشتريات وصندوق الضمان"
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-hidden bg-stone-900/60 backdrop-blur-xs flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto"
      >
        
        {/* Drawer Header */}
        <div className="p-6 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-stone-900" />
            <h3 className="text-base font-bold text-stone-900">
              سلة المشتريات وصندوق الضمان
            </h3>
            <span className="text-xs bg-stone-100 text-stone-700 font-bold px-2 py-0.5 rounded-full tabular-nums">
              {items.length}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          
          {orderConfirmed ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <h4 className="text-lg font-bold text-stone-900">
                تم تسجيل طلبك بنجاح!
              </h4>

              <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
                تم إيداع طلبك في نظام الوساطة المحايدة. رقم التتبع الخاص بك هو:
              </p>

              <div className="p-3 bg-stone-100 rounded-xl flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-stone-900 select-all">
                  {orderConfirmed.trackingCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                        void navigator.clipboard.writeText(orderConfirmed.trackingCode);
                      }
                    } catch {
                      // ignore clipboard errors
                    }
                    setCopiedTracking(true);
                    window.setTimeout(() => setCopiedTracking(false), 2200);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 hover:bg-stone-200 text-xs font-bold text-stone-800 flex items-center gap-1 transition-colors shrink-0"
                >
                  {copiedTracking ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ الرمز</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 text-xs text-right space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-stone-500">المنتج:</span>
                  <strong className="text-stone-900 truncate max-w-[60%]">{orderConfirmed.productName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">الولاية والناقل:</span>
                  <strong className="text-stone-900">{orderConfirmed.shippingWilaya} · {orderConfirmed.courierCompany}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">المبلغ الإجمالي المحجوز:</span>
                  <strong className="text-emerald-700 font-mono tabular-nums">{orderConfirmed.totalAmountDZD.toLocaleString()} د.ج</strong>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200/80 text-xs text-amber-900 space-y-1 text-right">
                <div className="font-bold">حق المعاينة مكفول:</div>
                <p className="text-[11px] leading-relaxed">
                  عند وصول عون التوصيل، يحق لك فتح الطرد ومعاينة نوعية القماش والمقاس قبل تسليم المبلغ. أموالك في أمان تام مع المنصة.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full py-3 text-xs font-bold text-stone-900 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-stone-700" />
                  <span>طباعة وصل الطلب</span>
                </button>

                <button
                  onClick={() => {
                    setOrderConfirmed(null);
                    onClose();
                    if (onOpenLogistics) {
                      onOpenLogistics();
                    }
                  }}
                  className="w-full py-3 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors"
                >
                  متابعة التتبع في لوحة الشحنات
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto" />
              <p className="text-sm font-bold text-stone-800">سلة المشتريات فارغة</p>
              <p className="text-xs text-stone-500">
                تصفح الكتالوج لاختيار ملابس رجالية، نسائية، أو أطفال بالجملة والتجزئة.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Items List */}
              <div className="space-y-3 divide-y divide-stone-100">
                {items.map((item, idx) => {
                  const price = resolveCartItemUnitPrice(item);

                  return (
                    <div key={idx} className="pt-3 first:pt-0 flex items-start gap-3">
                      {item.product.image?.trim() && (
                        <img
                          src={item.product.image.trim()}
                          alt=""
                          className="w-16 h-16 rounded-lg object-cover bg-stone-100 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-stone-900 line-clamp-1">
                            {item.product.name}
                          </h4>
                          <button
                            onClick={() => onRemoveItem(idx)}
                            className="text-stone-400 hover:text-rose-600 transition-colors p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                          <span>{item.saleType === 'wholesale' ? 'حزمة جملة' : 'قطعة'}</span>
                          <span aria-hidden="true">·</span>
                          <span>المقاس: {item.selectedSize}</span>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center border border-stone-200 rounded-md bg-stone-50 text-xs">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(idx, Math.max(1, item.quantity - 1))}
                              className="px-2 py-0.5 hover:bg-stone-200 font-bold"
                            >
                              -
                            </button>
                            <span className="px-2 font-bold tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(idx, item.quantity + 1)}
                              className="px-2 py-0.5 hover:bg-stone-200 font-bold"
                            >
                              +
                            </button>
                          </div>

                          <span className="text-xs font-extrabold text-stone-900 tabular-nums">
                            {(price * item.quantity).toLocaleString()} د.ج
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Delivery and Customer Form */}
              <form onSubmit={handleCheckout} className="space-y-4 pt-4 border-t border-stone-200">
                <div className="text-xs font-bold text-stone-900">
                  بيانات التوصيل والمعاينة:
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    الاسم الكامل: *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: عبد القادر بوعلام"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    رقم الهاتف الجزائري (للتنسيق مع المندوب): *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="05 / 06 / 07 XX XX XX XX"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (phoneError) setPhoneError(null);
                    }}
                    className={`w-full px-3 py-2 text-xs bg-stone-50 border rounded-lg text-stone-900 font-mono ${
                      phoneError ? 'border-rose-400 bg-rose-50/50' : 'border-stone-200'
                    }`}
                  />
                  {phoneError && (
                    <p className="text-[11px] font-bold text-rose-700 mt-1">{phoneError}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      الولاية (58 ولاية):
                    </label>
                    <select
                      value={selectedWilaya}
                      onChange={(e) => setSelectedWilaya(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
                    >
                      {ALGERIAN_WILAYAS.map((w) => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                      نوع الاستلام:
                    </label>
                    <select
                      value={deliveryMode}
                      onChange={(e) => setDeliveryMode(e.target.value as 'home' | 'desk')}
                      className="w-full px-2.5 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
                    >
                      <option value="home">توصيل للباب (750 د.ج)</option>
                      <option value="desk">استلام من المكتب (450 د.ج)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    العنوان أو البلدية بالتفصيل:
                  </label>
                  <input
                    type="text"
                    placeholder="الحي، الشارع، أو اسم أقرب نقطة دالة"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900"
                  />
                </div>

                {/* Payment Method & BaridiMob Notice Section */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                  <div className="text-xs font-bold text-stone-900 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      <span>طريقة الدفع وتوثيق الحوالة:</span>
                    </span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                      تفعيل درجة الثقة 99%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('baridimob');
                        setNoticeError(null);
                      }}
                      className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                        paymentMethod === 'baridimob'
                          ? 'border-emerald-500 bg-emerald-50/80 text-emerald-950 font-bold shadow-xs'
                          : 'border-stone-200 bg-white text-stone-600'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-extrabold text-[11px]">بريدي موب (BaridiMob)</span>
                        <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <span className="text-[10px] text-stone-500 leading-tight">
                        تحويل رقمي فوري ومباشر إلى الحساب الجاري
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('cod');
                        setNoticeError(null);
                      }}
                      className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between ${
                        paymentMethod === 'cod'
                          ? 'border-stone-900 bg-stone-100 text-stone-900 font-bold shadow-xs'
                          : 'border-stone-200 bg-white text-stone-600'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-extrabold text-[11px]">عند الاستلام (COD)</span>
                        <Truck className="w-3.5 h-3.5 text-stone-600" />
                      </div>
                      <span className="text-[10px] text-stone-500 leading-tight">
                        معاينة السلعة حضورياً قبل دفع الثمن
                      </span>
                    </button>
                  </div>

                  {paymentMethod === 'baridimob' && (
                    <div className="p-3 bg-white rounded-xl border border-emerald-300 space-y-2.5 animate-fade-in text-right">
                      <div className="text-[11px] text-stone-600 leading-relaxed">
                        تُحجب أرقام الحسابات عن التصفح العام وفق القانون الجزائري 18-07. لتنسيق الدفع المباشر مع البائع أو استخدام رمز مرجعي مؤقت:
                        <div className="mt-1 p-2 bg-stone-50 rounded-lg font-mono text-[11px] text-stone-800 space-y-0.5 border border-stone-200">
                          <div>RIP: <strong className="text-emerald-700">{maskAlgerianIdentifier(PLATFORM_OFFICIAL_ACCOUNT.rip, 4, 3)}</strong></div>
                          <div>CCP: <strong className="text-stone-900">{maskAlgerianIdentifier(PLATFORM_OFFICIAL_ACCOUNT.ccpNumber, 3, 2)}</strong> (مفتاح محمي)</div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-800 mb-1">
                          رقم إشعار الحوالة (معرف المعاملة / Réf. Transaction) *
                        </label>
                        <input
                          type="text"
                          required
                          value={baridiMobNoticeId}
                          onChange={(e) => {
                            setBaridiMobNoticeId(e.target.value);
                            setNoticeError(null);
                          }}
                          placeholder="مثال: 2026110309148201 أو BM-881299"
                          className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-900 font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          dir="ltr"
                        />
                        <p className="text-[10px] text-stone-500 mt-1">
                          تقوم المنصة بفحص الرقم برمجياً للتأكد من صحته ولن يُقبل الطلب إلا بعد التحقق.
                        </p>
                      </div>

                      {noticeError && (
                        <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-[11px] flex items-start gap-1.5 font-bold">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                          <span>{noticeError}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Mandatory Terms & Privacy Consent (Unchecked by Default) */}
                <div className="p-3 bg-stone-50 rounded-xl text-[11px] text-stone-900 space-y-1.5 border border-stone-200">
                  <label className="flex items-start gap-2.5 text-stone-900 font-bold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      required
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded text-stone-900 focus:ring-stone-900 border-stone-400 shrink-0"
                    />
                    <span className="text-xs leading-relaxed">
                      {MANDATORY_TERMS_CHECKBOX_LABEL}
                      {onOpenLegalDoc && (
                        <span className="inline-flex flex-wrap items-center gap-1.5 mr-1.5 text-[11px] font-semibold text-emerald-800">
                          (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              onOpenLegalDoc('terms');
                            }}
                            className="hover:underline cursor-pointer"
                          >
                            شروط الاستخدام
                          </button>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              onOpenLegalDoc('privacy');
                            }}
                            className="hover:underline cursor-pointer"
                          >
                            سياسة الخصوصية
                          </button>
                          )
                        </span>
                      )}
                    </span>
                  </label>
                  {!agreedToTerms && (
                    <p className="text-[10.5px] text-stone-500 mr-6">
                      خانة إلزامية لتفعيل زر تأكيد الطلب.
                    </p>
                  )}
                </div>

                {/* Partner Promo Code Activation Box */}
                <div className="p-3 bg-stone-100 rounded-xl border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-900">
                    <span className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-amber-600" />
                      <span>كود الشريك / قسيمة التخفيض:</span>
                    </span>
                    {appliedPromo && (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          clearLinkedPromoCode();
                        }}
                        className="text-[10px] text-rose-600 hover:underline font-bold"
                      >
                        إلغاء الكود
                      </button>
                    )}
                  </div>

                  {appliedPromo ? (
                    <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-300 text-xs text-emerald-950 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{appliedPromo.label}</span>
                      </div>
                      <span className="font-mono bg-white px-1.5 py-0.5 rounded text-[10px] font-bold text-stone-700">
                        {appliedPromo.code}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="مثال: DZ-PARTNER-2026"
                          value={promoCodeInput}
                          onChange={(e) => setPromoCodeInput(e.target.value)}
                          className="flex-1 px-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg text-stone-900 font-mono uppercase font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyPromoCode()}
                          className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap"
                        >
                          تطبيق الكود
                        </button>
                      </div>

                      {/* Quick Code Pills with all active Algerian partner codes */}
                      <div className="flex items-center gap-1.5 overflow-x-auto text-[10px] pt-1 pb-0.5 scrollbar-none">
                        <span className="text-stone-500 font-semibold shrink-0">أكواد نشطة:</span>
                        {availablePromoCodes.filter((c) => c.active).slice(0, 5).map((pc) => (
                          <button
                            key={pc.code}
                            type="button"
                            onClick={() => handleApplyPromoCode(pc.code)}
                            className="px-2 py-0.5 bg-white hover:bg-stone-200/80 rounded border border-stone-300 font-mono text-stone-900 shrink-0 font-bold transition-colors flex items-center gap-1 shadow-2xs"
                            title={pc.description}
                          >
                            <span>{pc.code}</span>
                            <span className="text-[9px] text-emerald-800 font-sans">
                              {pc.discountType === 'free_shipping' 
                                ? '(شحن 0 د.ج)' 
                                : pc.discountType === 'percentage'
                                ? `(-${pc.discountValue}%)`
                                : pc.discountType === 'wholesale_commission_waiver'
                                ? '(عمولة 1%)'
                                : `(-${pc.discountValue} د.ج)`}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {promoError && (
                    <div className="text-[10px] text-rose-600 font-bold">{promoError}</div>
                  )}
                </div>

                {/* Cost Breakdown */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>مجموع السلع:</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {formatCurrencyPrice(subtotalDZD, currency).formatted}
                      {currency !== 'DZD' && <span className="text-[10px] text-stone-500 font-normal mr-1">({subtotalDZD.toLocaleString()} د.ج)</span>}
                    </span>
                  </div>

                  <div className="flex justify-between text-stone-600">
                    <span>مصاريف التوصيل ({deliveryMode === 'desk' ? 'مكتب' : 'منزل'}):</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {shippingFeeDZD === 0 && appliedPromo?.code === 'YALIDINE-EXP-0DZD' ? (
                        <span className="text-emerald-700 font-bold">مجاني (برعاية ياليدين)</span>
                      ) : (
                        <>
                          {formatCurrencyPrice(shippingFeeDZD, currency).formatted}
                          {currency !== 'DZD' && <span className="text-[10px] text-stone-500 font-normal mr-1">({shippingFeeDZD.toLocaleString()} د.ج)</span>}
                        </>
                      )}
                    </span>
                  </div>

                  {corridorPoolDiscountDZD > 0 && !appliedPromo?.isFreeShipping && (
                    <div className="flex justify-between text-emerald-800 text-[11px] font-semibold">
                      <span>تخفيض الشحن التجميعي المشترك (-30%):</span>
                      <span className="tabular-nums font-mono">
                        - {formatCurrencyPrice(corridorPoolDiscountDZD, currency).formatted}
                      </span>
                    </div>
                  )}

                  {promoDiscountDZD > 0 && (
                    <div className="flex justify-between text-emerald-800 font-bold bg-emerald-50/80 p-1.5 rounded-lg border border-emerald-200">
                      <span>خصم كود الشريك ({appliedPromo?.code}):</span>
                      <span className="tabular-nums">- {formatCurrencyPrice(promoDiscountDZD, currency).formatted}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-stone-200 flex justify-between items-baseline text-stone-950 font-black text-sm">
                    <div>
                      <span>المجموع الإجمالي المستحق:</span>
                      {currency !== 'DZD' && (
                        <span className="block text-[10px] font-normal text-emerald-800">
                          المرجع الإلزامي (قانون 18-05): {grandTotalDZD.toLocaleString()} د.ج
                        </span>
                      )}
                    </div>
                    <span className="tabular-nums text-base text-stone-950">
                      {formatCurrencyPrice(grandTotalDZD, currency).formatted}
                    </span>
                  </div>

                  {subtotalDZD > 0 && buyerTotalBenefitDZD > 0 && (
                    <div className="pt-2 border-t border-stone-200 text-[11px] text-stone-600 flex items-center justify-between gap-2">
                      <span>وفر المشتري المباشر:</span>
                      <strong className="text-emerald-800 font-mono tabular-nums">
                        {buyerTotalBenefitDZD.toLocaleString('ar-DZ')} د.ج
                      </strong>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !agreedToTerms}
                  className="w-full py-3.5 text-xs font-black text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? 'جارٍ تسجيل الطلب...' : 'تأكيد الطلب'}
                </button>

                <p
                  data-testid="cart-order-disclaimer"
                  className="p-3 bg-amber-50/90 border border-amber-200 rounded-xl text-[11px] leading-relaxed text-amber-950 font-semibold text-center"
                >
                  {INTERMEDIARY_DISCLAIMER_TEXT}
                </p>

              </form>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
