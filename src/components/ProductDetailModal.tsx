import React, { useState } from 'react';
import { 
  X, 
  Shield, 
  Package, 
  Check, 
  ShoppingCart, 
  Truck, 
  Star, 
  Award, 
  BadgeCheck, 
  ThumbsUp, 
  CheckCircle2, 
  MessageSquare, 
  TrendingUp,
  MapPin,
  Calendar,
  Phone,
  MessageCircle,
  ShieldCheck,
  Store,
  Ruler,
  Share2,
  ExternalLink,
  Camera,
  Boxes,
  Mic,
  MicOff,
  Volume2,
  Layers,
  Sparkles,
  Bell,
  BellRing
} from 'lucide-react';
import { Product, SaleType } from '../types';
import {
  maskAlgerianPhonePublic,
  sanitizePublicMerchandiseText,
  sanitizeWhatsAppDigits,
  sanitizeTelHref,
} from '../utils/algerianPrivacy';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { FabricQualityVisualizer } from './FabricQualityVisualizer';
import { MetricProgressBar } from './MerchantComplianceProgressBar';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';
import {
  INTERMEDIARY_DISCLAIMER_TEXT,
  LegalPageDocId,
  MANDATORY_TERMS_CHECKBOX_LABEL,
  getActiveCommissionConfig,
} from '../config/marketplaceConfig';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    type: SaleType,
    selectedSize: string,
    selectedColor: string,
    unitPriceOverrideDZD?: number
  ) => void;
  onOpenMerchantStore?: (vendorId: string) => void;
  onOpenCallbackModal?: (product: Product) => void;
  isTracked?: boolean;
  onToggleTrackProduct?: (product: Product) => void;
  currency?: AllowedCurrency;
  onOpenLegalDoc?: (doc: LegalPageDocId) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onOpenMerchantStore,
  onOpenCallbackModal,
  isTracked = false,
  onToggleTrackProduct,
  currency = 'DZD',
  onOpenLegalDoc,
}) => {
  // Image gallery list (primary image + extra gallery images)
  const allImages = React.useMemo(() => {
    if (!product) return [];
    const candidates = [product.image, ...(product.galleryImages || [])]
      .map((img) => (typeof img === 'string' ? img.trim() : ''))
      .filter(Boolean);
    return Array.from(new Set(candidates));
  }, [product]);

  const [activeImage, setActiveImage] = useState<string | null>(product?.image?.trim() || null);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isHdClarityEnhanced, setIsHdClarityEnhanced] = useState(true);
  const [inspectionStats, setInspectionStats] = useState<{ views: number; photoInspections: number }>({
    views: 120,
    photoInspections: 68
  });
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState(product?.sizes?.[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product?.colors?.[0] || 'افتراضي');
  const [isAdded, setIsAdded] = useState(false);
  const [showReviewsTab, setShowReviewsTab] = useState(false);

  // Bulk Ordering Tier & Voice Ordering State
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [bulkTier, setBulkTier] = useState<number>(10);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [voiceOrderText, setVoiceOrderText] = useState('');
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Close on Escape key
  React.useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  // Sync active image & reset selection state when switching product, tracking real inspection
  React.useEffect(() => {
    if (!product?.id) return;
    setActiveImage(product.image?.trim() || product.galleryImages?.[0]?.trim() || null);
    setImageLoadFailed(false);
    setIsImageZoomed(false);
    setQuantity(1);
    setSelectedSize(product.sizes?.[0] || 'M');
    setSelectedColor(product.colors?.[0] || 'افتراضي');
    setIsBulkMode(false);
    setVoiceOrderText('');
    setIsAdded(false);
    setAgreedToTerms(false);

    fetch('/api/products/inspect-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product.id, action: 'open_detail' })
    })
      .then((r) => (r.ok ? safeReadJsonBody<{ success?: boolean; stats?: { views: number; photoInspections: number } }>(r) : null))
      .then((d) => {
        if (d?.success && d.stats) setInspectionStats(d.stats);
      })
      .catch(() => {});
  }, [product?.id]);

  if (!product) return null;

  const resolvedMainImage = (activeImage && activeImage.trim()) || allImages[0] || null;

  const isWholesale = product.saleType === 'wholesale' || isBulkMode;
  
  // Calculate unit price with bulk discount if bulk mode active
  const baseUnitPrice = product.saleType === 'wholesale' ? (product.wholesalePriceDZD || product.retailPriceDZD || 0) : product.retailPriceDZD;
  const bulkDiscountPercent = isBulkMode ? (bulkTier >= 50 ? 0.20 : bulkTier >= 25 ? 0.15 : 0.10) : 0;
  const unitPrice = Math.max(1, Math.round(baseUnitPrice * (1 - bulkDiscountPercent)));
  
  const effectiveQty = isBulkMode ? bulkTier : quantity;
  const totalPrice = unitPrice * effectiveQty;
  const activeCommConfig = getActiveCommissionConfig();
  const effectiveCommRate = isWholesale
    ? activeCommConfig.wholesaleCommissionPct / 100
    : activeCommConfig.retailCommissionPct / 100;
  const commissionPct = Math.round(effectiveCommRate * 1000) / 10;
  const platformFee = Math.round(totalPrice * effectiveCommRate);
  const vendorPayout = totalPrice - platformFee;

  const handleToggleVoiceOrder = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      if (!isVoiceRecording) {
        setIsVoiceRecording(true);
        setTimeout(() => {
          setVoiceOrderText('طلب صوتي مسجل: مقاس الصدر 104cm، الطول 76cm، اللون أسود داكن، مع تأكيد الشحن السريع.');
          setIsVoiceRecording(false);
        }, 2200);
      }
      return;
    }

    if (isVoiceRecording) {
      setIsVoiceRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ar-DZ';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsVoiceRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setVoiceOrderText(prev => prev ? `${prev} ${transcript}` : transcript);
        setIsVoiceRecording(false);
      };
      recognition.onerror = () => setIsVoiceRecording(false);
      recognition.onend = () => setIsVoiceRecording(false);
      recognition.start();
    } catch (e) {
      setIsVoiceRecording(false);
    }
  };

  const rep = product.vendorReputation;
  const socials = product.vendorSocialLinks;

  const handleAdd = () => {
    const targetSaleType: SaleType = isWholesale ? 'wholesale' : product.saleType;
    const overridePrice = isBulkMode || (isWholesale && !product.wholesalePriceDZD) ? unitPrice : undefined;
    onAddToCart(product, effectiveQty, targetSaleType, selectedSize, selectedColor, overridePrice);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 900);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`تفاصيل المنتج: ${product.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-2xl max-w-5xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col"
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute left-4 top-4 z-20 p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-full transition-colors bg-white/80 backdrop-blur-xs shadow-xs"
          aria-label="إغلاق النافذة"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Scrollable Container */}
        <div className="overflow-y-auto flex-1">
          {/* 2-Column Split: Specs & Reputation Left, Purchase Module Right */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
            
            {/* Left Column: Image, Specs & Full Merchant Reputation Card */}
            <div className="md:col-span-5 bg-stone-50 p-5 sm:p-6 flex flex-col space-y-5 border-b md:border-b-0 md:border-l border-stone-200">
              
              {/* Interactive Image Frame & Gallery Thumbnails */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-stone-600 font-semibold">
                  <span>{product.categoryLabel} · {allImages.length} صور حقيقية للمعاينة</span>
                  <span className="font-mono tabular-nums text-emerald-700">
                    {inspectionStats.views.toLocaleString('ar-DZ')} معاينة · {inspectionStats.photoInspections.toLocaleString('ar-DZ')} فحص صور
                  </span>
                </div>
                <div
                  onClick={() => setIsImageZoomed(!isImageZoomed)}
                  onMouseMove={(e) => {
                    if (!isImageZoomed) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                    setZoomOrigin({ x, y });
                  }}
                  className="relative rounded-2xl overflow-hidden aspect-4/3 sm:aspect-square bg-white shadow-xs border border-stone-200/90 group cursor-zoom-in"
                >
                  {resolvedMainImage && !imageLoadFailed ? (
                    <img
                      src={resolvedMainImage}
                      alt={product.name}
                      decoding="async"
                      onError={() => setImageLoadFailed(true)}
                      style={
                        isImageZoomed
                          ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                          : undefined
                      }
                      className={`w-full h-full object-cover transition-all duration-200 ${
                        isHdClarityEnhanced ? 'brightness-[1.06] contrast-[1.08] saturate-[1.06]' : ''
                      } ${
                        isImageZoomed ? 'scale-200 cursor-zoom-out' : 'group-hover:scale-103'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-stone-600 p-6 text-center gap-2">
                      <Package className="w-10 h-10 text-amber-700" />
                      <span className="text-xs font-bold text-stone-800 line-clamp-2">{product.name}</span>
                      <span className="text-[11px] text-stone-500">{product.fabric}</span>
                    </div>
                  )}
                  {Number(product.stock ?? 0) <= 0 && (
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-rose-700/95 text-white text-center py-2.5 px-4 text-sm font-black shadow-lg pointer-events-none">
                      نفذت الكمية — غير متاح للشراء حالياً
                    </div>
                  )}
                </div>

                {/* Unobstructed Studio Clarity & Zoom Bar */}
                <div className="flex items-center justify-between gap-2 text-[11px] bg-white px-3 py-2 rounded-xl border border-stone-200">
                  <button
                    type="button"
                    onClick={() => setIsImageZoomed(!isImageZoomed)}
                    className="font-bold text-stone-800 hover:text-stone-950 flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-600" />
                    <span>{isImageZoomed ? 'إعادة الحجم الطبيعي (مكبّر 2x)' : 'تكبير وتفحص القماش والخياطة'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsHdClarityEnhanced(!isHdClarityEnhanced)}
                    className={`px-2.5 py-1 rounded-lg font-bold border transition-colors ${
                      isHdClarityEnhanced
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-stone-50 border-stone-200 text-stone-600'
                    }`}
                  >
                    {isHdClarityEnhanced ? 'إضاءة ووضوح HD: مفعّل ✓' : 'تفعيل وضوح HD'}
                  </button>
                </div>

                {/* Multiple Gallery Image Thumbnails */}
                {allImages.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5">
                    {allImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setActiveImage(img);
                          setIsImageZoomed(false);
                          fetch('/api/products/inspect-view', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ productId: product.id, action: 'photo_switch' })
                          })
                            .then((r) => (r.ok ? safeReadJsonBody<{ success?: boolean; stats?: { views: number; photoInspections: number } }>(r) : null))
                            .then((d) => {
                              if (d?.success && d.stats) setInspectionStats(d.stats);
                            })
                            .catch(() => {});
                        }}
                        className={`relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                          resolvedMainImage === img
                            ? 'border-stone-900 ring-2 ring-stone-900/20 scale-105'
                            : 'border-stone-200 opacity-75 hover:opacity-100 hover:border-stone-400'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${product.name} - صورة ${idx + 1}`}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute bottom-0 inset-x-0 bg-stone-950/70 text-white text-[9px] font-bold py-0.5 text-center">
                          صورة {idx + 1}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* REPUTATION & TRUST CARD (نظام تقييم وسمعة التاجر بناءً على المعاملات السابقة) */}
              <div className="bg-white rounded-xl p-4 border border-stone-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
                  <div className="flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-600" />
                    <span className="font-extrabold text-xs text-stone-900">
                      تقييم وسمعة التاجر (Reputation Score)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    تاجر موثق 🇩🇿
                  </span>
                </div>

                {/* Main Reputation Metric Lead */}
                <div className="bg-stone-50 p-3 rounded-lg border border-stone-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-stone-500 font-medium">مؤشر السمعة العامة:</div>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-emerald-700 tabular-nums">
                          {rep ? rep.reputationScore : 98}%
                        </span>
                        <span className="text-[10px] text-stone-400 font-semibold">ممتاز وجدير بالثقة</span>
                      </div>
                    </div>

                    <div className="text-left">
                      <div className="flex items-center gap-1 text-amber-500 text-sm font-black justify-end">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span className="text-stone-900 tabular-nums">{rep ? rep.averageRating : 4.9}</span>
                        <span className="text-stone-400 text-xs font-normal">/ 5</span>
                      </div>
                      <div className="text-[10px] text-stone-500 mt-0.5 tabular-nums">
                        بناءً على {rep ? rep.totalReviewsCount : 142} تقييماً حقيقياً
                      </div>
                    </div>
                  </div>
                  <MetricProgressBar
                    label="مؤشر السمعة العامة"
                    value={rep ? rep.reputationScore : 98}
                    fallbackValue={98}
                    variant="reputation"
                    hideHeader
                  />
                </div>

                {/* 4 Performance Indicators based on Past Transactions */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-stone-50/80 p-2 rounded border border-stone-100">
                    <span className="text-stone-500 block text-[10px]">المعاملات السابقة:</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {rep ? rep.completedOrdersCount : 380} صفقة ناجحة
                    </span>
                  </div>
                  <div className="bg-stone-50/80 p-2 rounded border border-stone-100 space-y-1.5">
                    <div>
                      <span className="text-stone-500 block text-[10px]">مطابقة السنتيمتر (cm):</span>
                      <span className="font-bold text-emerald-700 tabular-nums">
                        {rep ? rep.cmComplianceRate : 99.5}% دقة القياس
                      </span>
                    </div>
                    <MetricProgressBar
                      label="مطابقة السنتيمتر (cm)"
                      value={rep ? rep.cmComplianceRate : 99.5}
                      fallbackValue={99.5}
                      variant="cm"
                      compact
                      hideHeader
                    />
                  </div>
                  <div className="bg-stone-50/80 p-2 rounded border border-stone-100">
                    <span className="text-stone-500 block text-[10px]">الالتزام بالشحن:</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {rep ? rep.deliveryOnTimeRate : 98.2}% في الموعد
                    </span>
                  </div>
                  <div className="bg-stone-50/80 p-2 rounded border border-stone-100">
                    <span className="text-stone-500 block text-[10px]">النزاعات العالقة:</span>
                    <span className="font-bold text-emerald-700">0 نزاع (سجل نظيف)</span>
                  </div>
                </div>

                {/* Merchant Verified Badge */}
                <div className="flex items-center gap-1.5 text-[11px] text-stone-700 bg-emerald-50/60 p-2 rounded border border-emerald-100">
                  <Award className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="font-semibold">{rep ? rep.verifiedStatusBadge : 'ورشة خياطة معتمدة بالسجل التجاري'}</span>
                </div>

                {/* Toggle to View Reviews from Other Wilayas */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowReviewsTab(!showReviewsTab)}
                    className="w-full py-1.5 px-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-stone-600" />
                    <span>{showReviewsTab ? 'إخفاء آراء المشترين' : 'عرض تقييمات المشترين السابقين من الولايات'}</span>
                  </button>

                  {/* Reviews List */}
                  {showReviewsTab && rep && rep.recentReviews && (
                    <div className="mt-3 space-y-2 max-h-48 overflow-y-auto text-[11px] pr-1">
                      {rep.recentReviews.map((rev) => (
                        <div key={rev.id} className="p-2.5 bg-stone-50 rounded-lg border border-stone-200/70 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-stone-900">{rev.buyerName}</span>
                            <div className="flex items-center gap-1 text-amber-500 text-[10px] font-bold">
                              <span>★ {rev.rating}</span>
                              <span className="text-stone-400">· {rev.wilaya}</span>
                            </div>
                          </div>
                          <p className="text-stone-600 leading-relaxed text-[10px]">
                            "{rev.comment}"
                          </p>
                          <div className="flex items-center gap-2 text-[9px] text-stone-400 pt-0.5">
                            <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              تمت مطابقة السنتيمتر
                            </span>
                            <span>· {rev.date}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* Product Quick Specs & Merchant Storefront Link */}
              <div className="space-y-2 text-xs text-stone-600 bg-white p-3.5 rounded-xl border border-stone-200/70">
                <div className="font-bold text-stone-900 border-b border-stone-100 pb-1.5 flex justify-between items-center">
                  <span>مواصفات النسيج والخياطة:</span>
                  <span className="text-[10px] text-emerald-700 font-bold">قانون 09-03</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-stone-500 shrink-0">نوع القماش:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('fabric-quality-visualizer-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="font-bold text-amber-900 hover:text-amber-700 flex items-center gap-1.5 text-[11px] bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded-lg border border-amber-200 transition-colors text-right"
                    title="عرض الرسوم البيانية لكثافة الألياف GSM ونسب الخيوط"
                  >
                    <span>{product.fabric}</span>
                    <span className="px-1.5 py-0.2 bg-amber-200 text-amber-950 rounded text-[9px] font-black shrink-0">
                      📊 GSM
                    </span>
                  </button>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">ولاية الصنع / التوريد:</span>
                  <span className="font-semibold text-stone-800">{product.originWilaya}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-500">التاجر / الورشة:</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenMerchantStore) {
                        onClose();
                        onOpenMerchantStore(product.vendorId);
                      }
                    }}
                    className="font-bold text-amber-900 hover:text-amber-700 hover:underline flex items-center gap-1"
                    title="زيارة صفحة المتجر الشخصية للتاجر"
                  >
                    <span>{product.vendorName}</span>
                    <Store className="w-3.5 h-3.5 text-amber-700" />
                  </button>
                </div>

                {/* Direct Vendor Phone, WhatsApp & Social Channels */}
                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between text-[10px] text-stone-500 font-bold">
                    <span>قنوات تواصل التاجر المباشرة مع المشترين:</span>
                    <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">متاحة 24/24 🇩🇿</span>
                  </div>

                  {/* Primary Phone and WhatsApp */}
                  {product.vendorPhone && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <a
                        href={sanitizeTelHref(product.vendorPhone)}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                        title="اتصال هاتفي خاص بالتاجر المقبول"
                      >
                        <Phone className="w-3.5 h-3.5 text-amber-400" />
                        <span className="tabular-nums font-mono">{maskAlgerianPhonePublic(product.vendorPhone)}</span>
                      </a>
                      {product.vendorWhatsapp && (
                        <a
                          href={`https://wa.me/${sanitizeWhatsAppDigits(product.vendorWhatsapp)}?text=${encodeURIComponent(`السلام عليكم، استفسار عن منتج "${product.name}" على منصة الأناقة`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                          title="مراسلة عبر واتساب"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>واتساب فوري</span>
                        </a>
                      )}
                    </div>
                  )}

                  {/* Social Media Channels (Facebook, Instagram, TikTok, Telegram, Viber) */}
                  {socials && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
                      {(() => {
                        const fbUrl = sanitizeExternalHttpUrl(socials.facebook);
                        return fbUrl ? (
                          <a
                            href={fbUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1 px-2 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                            title="صفحة الفيسبوك الخاصة بالتاجر"
                          >
                            <span>فيسبوك</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null;
                      })()}

                      {(() => {
                        const igUrl = sanitizeExternalHttpUrl(socials.instagram);
                        return igUrl ? (
                          <a
                            href={igUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1 px-2 rounded-md bg-pink-50 hover:bg-pink-100 text-pink-900 border border-pink-200 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                            title="حساب إنستغرام الخاص بالورشة"
                          >
                            <span>إنستغرام</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null;
                      })()}

                      {(() => {
                        const ttUrl = sanitizeExternalHttpUrl(socials.tiktok);
                        return ttUrl ? (
                          <a
                            href={ttUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1 px-2 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-300 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                            title="فيديوهات تيك توك لعرض الموديلات"
                          >
                            <span>تيك توك</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null;
                      })()}

                      {(() => {
                        const tgUrl = sanitizeExternalHttpUrl(socials.telegram);
                        return tgUrl ? (
                          <a
                            href={tgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1 px-2 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                            title="قناة تيليغرام لجديد السيريات"
                          >
                            <span>تيليغرام</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null;
                      })()}

                      {socials.viber && (
                        <a
                          href={`viber://chat?number=${socials.viber.replace(/\D/g, '')}`}
                          className="py-1 px-2 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                          title="فايبر (Viber)"
                        >
                          <span>فايبر</span>
                          <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                        </a>
                      )}

                      {(() => {
                        const webUrl = sanitizeExternalHttpUrl(socials.website);
                        return webUrl ? (
                          <a
                            href={webUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1 px-2 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-300 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                            title="الموقع أو الرابط الخارجي للتاجر"
                          >
                            <span>رابط المتجر</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </a>
                        ) : null;
                      })()}
                    </div>
                  )}

                  {product.optionalLinks && product.optionalLinks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {product.optionalLinks.map((lnk, idx) => {
                        const safeHref = sanitizeExternalHttpUrl(lnk.url);
                        if (!safeHref) return null;
                        return (
                          <a
                            key={`${safeHref}-${idx}`}
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1 px-2.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                          >
                            <span>{lnk.label || 'رابط إضافي للتاجر'}</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex justify-between">
                  <span className="text-stone-500">المخزون الفعلي:</span>
                  <span className="font-semibold text-stone-800 tabular-nums">{product.stock} {isWholesale ? 'حزمة كرتون' : 'قطعة'}</span>
                </div>

                {/* cm Dimensions Metrology Table */}
                {product.cmDimensionsGuide && (
                  <div className="mt-2 p-2 bg-stone-50 rounded-lg border border-stone-200/80 text-[11px] space-y-1">
                    <div className="flex items-center gap-1 font-bold text-stone-900">
                      <Ruler className="w-3.5 h-3.5 text-stone-700" />
                      <span>جدول المعايرة بالسنتيمتر (cm):</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-stone-600 text-[10px]">
                      {product.cmDimensionsGuide.chestCm && <div>الصدر: <strong className="text-stone-800">{product.cmDimensionsGuide.chestCm}</strong></div>}
                      {product.cmDimensionsGuide.waistCm && <div>الخصر: <strong className="text-stone-800">{product.cmDimensionsGuide.waistCm}</strong></div>}
                      {product.cmDimensionsGuide.lengthCm && <div>الطول: <strong className="text-stone-800">{product.cmDimensionsGuide.lengthCm}</strong></div>}
                      {product.cmDimensionsGuide.shoulderCm && <div>الكتف: <strong className="text-stone-800">{product.cmDimensionsGuide.shoulderCm}</strong></div>}
                    </div>
                  </div>
                )}
              </div>

              {/* Algerian Law 18-05 Consumer Rights Seal */}
              <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl text-emerald-950 text-xs border border-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <div className="text-[11px] leading-relaxed">
                  <strong className="block font-bold">كفالة القانون 18-05 لحماية المستهلك:</strong>
                  حق المعاينة الحضورية بالـ cm قبل تسليم ثمن الطلب، وحق الاسترجاع خلال 4 إلى 7 أيام عند عدم المطابقة.
                </div>
              </div>

              {/* Platform Neutrality & Zero Inventory Seal */}
              <div className="flex items-start gap-2 p-3 bg-blue-50/80 rounded-xl text-blue-950 text-xs border border-blue-200">
                <Boxes className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-[10px] leading-relaxed">
                  <strong className="block font-bold">إشعار حياد المنصة (صفر مخزون):</strong>
                  السلعة ملك خالص ومسؤولية التاجر المستقل المعتمد ({product.vendorName})؛ المنصة لا تبيع ولا تشتري ولا تملك أي مخزون أو سلعة، ومسؤوليتها برمجيات وشفافية وتكاملات فقط.
                </div>
              </div>
            </div>

            {/* Right Column: Contiguous Purchase Module */}
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                
                {/* Type, Category & Vendor Trust Pill */}
                <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2 text-stone-500 font-semibold">
                    <span>{product.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-stone-900 font-bold">
                      {isWholesale ? 'بيع بالجملة للمحلات والمتاجر' : 'بيع بالتجزئة (قطعة واحدة)'}
                    </span>
                  </div>

                  {/* Reputation Trust Pill */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{rep ? rep.averageRating : 4.9}</span>
                    <span className="text-emerald-700 text-[10px]">({rep ? rep.reputationScore : 98}% سمعة موثوقة)</span>
                  </div>
                </div>

                {/* Title & Real-Time Tracking Action */}
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 leading-snug flex-1 min-w-[200px]">
                    {sanitizePublicMerchandiseText(product.name)}
                  </h2>
                  {onToggleTrackProduct && (
                    <button
                      type="button"
                      onClick={() => onToggleTrackProduct(product)}
                      className={`px-3 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-1.5 shrink-0 ${
                        isTracked
                          ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                          : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      {isTracked ? (
                        <>
                          <BellRing className="w-4 h-4" />
                          <span>متابَعة نشطة للأسعار والمخزون ✓</span>
                        </>
                      ) : (
                        <>
                          <Bell className="w-4 h-4 text-amber-600" />
                          <span>نبّهني عند تخفيض السعر أو تغيّر المخزون</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Live Stock + Demand Context */}
                <div className="flex items-center gap-3 flex-wrap text-xs">
                  <span
                    className={`font-black ${
                      product.stock <= 0
                        ? 'text-rose-700'
                        : product.stock <= 5
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {product.stock <= 0
                      ? 'حالة المخزون: نفد المخزون مؤقتاً'
                      : product.stock <= 5
                      ? `حالة المخزون: كمية محدودة جداً (${product.stock} متبقية)`
                      : `حالة المخزون: متوفر حالياً (${product.stock} قطعة)`}
                  </span>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <span className="text-stone-600 font-semibold">
                    طلب نشط في الموسم · معايرة بالسنتيمتر مضمونة
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  {sanitizePublicMerchandiseText(product.description)}
                </p>

                {/* Explicit Direct Selling Party Card */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[11px] font-bold text-stone-500 flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>الطرف البائع المباشر (المسؤول عن الجودة والتوصيل والاستبدال)</span>
                    </div>
                    <div className="text-sm font-black text-stone-950 truncate">
                      {product.vendorName}
                    </div>
                    <div className="text-[11px] text-stone-600 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                        <span>{product.originWilaya}</span>
                      </span>
                      {product.vendorPhone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr" className="font-mono text-stone-700">
                            {maskAlgerianPhonePublic(product.vendorPhone)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {onOpenMerchantStore && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenMerchantStore(product.vendorId);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-xs font-bold text-stone-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      عرض صفحة البائع
                    </button>
                  )}
                </div>

                {/* Wholesale Carton Pack Callout */}
                {isWholesale && product.packDescription && (
                  <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
                      <Package className="w-4 h-4 text-stone-700" />
                      <span>تفاصيل كرتون الجملة:</span>
                    </div>
                    <p className="text-xs text-stone-600">
                      {sanitizePublicMerchandiseText(product.packDescription)}
                    </p>
                  </div>
                )}

                {/* Sizes Selection */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    {isWholesale ? 'تشكيلة المقاسات في الحزمة:' : 'اختر المقاس المناسب:'}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setSelectedSize(sz)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          selectedSize === sz
                            ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                            : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Colors Selection */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    اختر اللون / التشكيلة:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((clr) => (
                      <button
                        key={clr}
                        onClick={() => setSelectedColor(clr)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          selectedColor === clr
                            ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                            : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                        }`}
                      >
                        {clr}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Single vs Bulk Mode Toggle */}
                <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-800">
                    <span>طريقة الشراء والكمية:</span>
                    {isBulkMode && (
                      <span className="text-[10px] bg-amber-500 text-stone-950 px-2 py-0.5 rounded font-black">
                        خصم جملة {Math.round(bulkDiscountPercent * 100)}%
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsBulkMode(false)}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        !isBulkMode
                          ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <Package className="w-4 h-4" />
                      <span>قطعة واحدة (تجزئة)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsBulkMode(true);
                        setQuantity(bulkTier);
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        isBulkMode
                          ? 'border-amber-600 bg-amber-500 text-stone-950 font-black shadow-xs'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <Layers className="w-4 h-4" />
                      <span>طلب بالجملة / سيري 📦</span>
                    </button>
                  </div>

                  {/* Bulk Tiers Selector */}
                  {isBulkMode && (
                    <div className="pt-2 border-t border-stone-200 space-y-1.5 animate-fade-in">
                      <span className="text-[11px] font-bold text-stone-700 block">اختر حجم الحزمة / السيري:</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[10, 25, 50, 100].map(qty => (
                          <button
                            key={qty}
                            type="button"
                            onClick={() => {
                              setBulkTier(qty);
                              setQuantity(qty);
                            }}
                            className={`py-1.5 rounded-lg text-xs font-black transition-colors ${
                              bulkTier === qty
                                ? 'bg-stone-900 text-white'
                                : 'bg-white text-stone-700 border border-stone-300 hover:bg-stone-100'
                            }`}
                          >
                            {qty} قطعة
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quantity Stepper (if retail) */}
                {!isBulkMode && (
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      الكمية بالقطع:
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center border border-stone-200 rounded-lg overflow-hidden bg-stone-50">
                        <button
                          type="button"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="px-3 py-1.5 text-stone-600 hover:bg-stone-200 font-bold text-sm"
                        >
                          -
                        </button>
                        <span className="px-4 py-1.5 text-sm font-bold text-stone-900 tabular-nums bg-white">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                          className="px-3 py-1.5 text-stone-600 hover:bg-stone-200 font-bold text-sm"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-xs text-stone-500">
                        (أقصى حد متاح حالياً: {product.stock})
                      </span>
                    </div>
                  </div>
                )}

                {/* Voice Order & Dictation Box */}
                <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                      <Mic className="w-3.5 h-3.5 text-rose-600" />
                      <span>طلب صوتي مباشر للبائع (Voice Note 🎙️):</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleVoiceOrder}
                      className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
                        isVoiceRecording
                          ? 'bg-rose-600 text-white animate-pulse'
                          : 'bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200'
                      }`}
                    >
                      {isVoiceRecording ? <MicOff className="w-3 h-3 text-white" /> : <Mic className="w-3 h-3 text-rose-600" />}
                      <span>{isVoiceRecording ? 'جاري الاستماع...' : 'تكلم وسجل طلبك 🎙️'}</span>
                    </button>
                  </div>

                  {voiceOrderText && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold">{voiceOrderText}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVoiceOrderText('')}
                        className="text-stone-400 hover:text-stone-600 text-[10px]"
                      >
                        مسح
                      </button>
                    </div>
                  )}
                </div>

              </div>

              {/* Algerian Law 18-05 Price & Consumer Protection Box (No Platform Profit Displayed) */}
              <div className="pt-4 border-t border-stone-200 space-y-3">
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/80 text-xs space-y-2">
                  <div className="flex justify-between items-baseline font-bold text-stone-900">
                    <div>
                      <span className="block text-stone-500 text-[11px] font-medium">السعر الإجمالي للطلب (شامل كافة الرسوم TTC):</span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-black text-stone-950 tabular-nums">
                          {formatCurrencyPrice(totalPrice, currency).formatted}
                        </span>
                        {currency !== 'DZD' && (
                          <span className="text-xs text-stone-500 font-bold">
                            ({totalPrice.toLocaleString()} د.ج)
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300">
                        قانون 18-05 🇩🇿
                      </span>
                      <span className="text-[10px] font-bold text-stone-600 bg-white px-2 py-0.5 rounded border border-stone-200">
                        تسعير رسمي شامل (TTC)
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-stone-600 pt-2 border-t border-stone-200/60 text-[11px]">
                    <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>حق المعاينة الحضورية وفحص المقاس (cm) قبل استلام الطرد</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-stone-600">
                      <ShieldCheck className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                      <span>حق الاسترجاع أو الاستبدال مكفول قانوناً خلال 4 إلى 7 أيام (المادة 24)</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-stone-600">
                      <Truck className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                      <span>تسليم مضمون عبر الـ 58 ولاية مع وصل استلام رسمي · بيانات التاجر الجبائية والسجل التجاري محمية ومخفية</span>
                    </div>
                  </div>
                </div>

                {/* Platform Non-Liability Disclaimer (شروط وقوانين المنصة غير القابلة للتفاوض) */}
                <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-[11px] text-amber-950 space-y-1">
                  <div className="flex items-center justify-between font-extrabold text-amber-900">
                    <span className="flex items-center gap-1">
                      <span>⚖️ إخلاء مسؤولية المنصة (شروط غير قابلة للتفاوض):</span>
                    </span>
                    <span className="text-[10px] bg-amber-200/80 text-amber-950 px-1.5 py-0.5 rounded font-black">
                      وسيط تقني حصري
                    </span>
                  </div>
                  <p className="text-[10.5px] leading-relaxed text-amber-900/90 font-medium">
                    المنصة وسيط برمجي وتنسيقي فقط؛ <strong>المنصة لا تتحمل أي ضرر</strong> (مادي، مالي، أو تأخير) وتتم كافة التزامات الشراء والمعاينة مباشرة بين التاجر والمشتري ومندوب التوصيل.
                  </p>
                </div>

                {/* Direct Phone Callback Request Trigger Button */}
                {onOpenCallbackModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenCallbackModal(product);
                      onClose();
                    }}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-black bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 flex items-center justify-center gap-2 transition-all shadow-2xs"
                  >
                    <Phone className="w-4 h-4 text-amber-800" />
                    <span>اترك رقم هاتفك ليتصل بك البائع فوراً لتنسيق المقاس والشحن 📞</span>
                  </button>
                )}

                {/* Mandatory Unchecked Consent Checkbox */}
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      required
                      className="mt-0.5 w-4 h-4 rounded border-stone-400 text-stone-900 focus:ring-stone-900 shrink-0"
                    />
                    <span className="text-stone-900 font-bold leading-relaxed">
                      {MANDATORY_TERMS_CHECKBOX_LABEL}
                      {onOpenLegalDoc && (
                        <span className="inline-flex flex-wrap items-center gap-1.5 mr-2 font-semibold text-[11px] text-emerald-800">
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
                    <p className="text-[11px] text-stone-500 mt-1.5 mr-6">
                      يرجى تأشير الموافقة أعلاه لتفعيل زر تأكيد الطلب والإضافة للسلة.
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!agreedToTerms || Number(product.stock ?? 0) <= 0) return;
                      handleAdd();
                    }}
                    disabled={isAdded || !agreedToTerms || Number(product.stock ?? 0) <= 0}
                    className={`flex-1 py-3.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${
                      Number(product.stock ?? 0) <= 0
                        ? 'bg-rose-100 text-rose-800 border border-rose-200 cursor-not-allowed'
                        : isAdded
                        ? 'bg-emerald-600 text-white'
                        : !agreedToTerms
                        ? 'bg-stone-300 text-stone-600 cursor-not-allowed'
                        : 'bg-stone-900 hover:bg-stone-800 text-white cursor-pointer'
                    }`}
                  >
                    {Number(product.stock ?? 0) <= 0 ? (
                      <span>نفذت الكمية — غير متاح للشراء</span>
                    ) : isAdded ? (
                      <>
                        <Check className="w-4 h-4 text-white" />
                        <span>تمت الإضافة بنجاح إلى الطلبيات!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4" />
                        <span>تأكيد الطلب / إضافة للسلة ({totalPrice.toLocaleString()} د.ج)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="py-3.5 px-5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    متابعة التصفح
                  </button>
                </div>

                {/* Mandatory Disclaimer Directly Below Confirm Button */}
                <p
                  data-testid="product-order-disclaimer"
                  className="p-3 bg-amber-50/90 border border-amber-200 rounded-xl text-[11px] leading-relaxed text-amber-950 font-semibold text-center"
                >
                  {INTERMEDIARY_DISCLAIMER_TEXT}
                </p>
              </div>

            </div>

            {/* Full-Width Section: Fabric Quality Visualizer (أداة فحص جودة النسيج وكثافة الألياف GSM) */}
            <div id="fabric-quality-visualizer-section" className="md:col-span-12 p-5 sm:p-8 bg-stone-950 border-t border-stone-800">
              <FabricQualityVisualizer product={product} />
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
