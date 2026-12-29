import React, { useMemo, useState } from 'react';
import {
  GitCompareArrows,
  MapPin,
  Store,
  Phone,
  MessageCircle,
  ArrowUpRight,
  ShoppingBag,
  Layers,
  CheckCircle2,
  ShieldCheck,
  Filter,
  RotateCcw,
  Eye,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import {
  ALGERIAN_MERCHANT_PROFILES,
  ALGERIAN_WILAYAS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from '../data/mockData';
import { ClothingCategory, MerchantProfile, Order, Product, SaleType } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { maskAlgerianPhonePublic, maskPersonalOwnerName, sanitizeWhatsAppDigits, sanitizeTelHref } from '../utils/algerianPrivacy';
import { MerchantStoreScoreBars } from './MerchantComplianceProgressBar';

interface DirectConnectionOptimizerProps {
  orders?: Order[];
  products?: Product[];
  currency?: AllowedCurrency;
  onOpenDedicatedStore?: (vendorId: string) => void;
  onSelectProduct?: (product: Product) => void;
  onAddToCart?: (
    product: Product,
    quantity: number,
    saleType: SaleType,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
}

interface CandidateStoreRecommendation {
  merchant: MerchantProfile;
  totalScore: number;
  geoScore: number;
  categoryScore: number;
  trustScore: number;
  geoMatchReason: string;
  categoryMatchReason: string;
  matchingProducts: Product[];
  pastOrdersHandled: number;
}

const REGION_GROUPS: Record<string, string[]> = {
  center: ['16', '09', '35', '42', '15', '06', '10', '26', '44'],
  east: ['19', '25', '04', '34', '23', '05', '21', '24', '36', '41', '43', '12', '40'],
  west: ['31', '13', '22', '27', '29', '46', '14', '38', '48', '02', '20'],
  south: ['07', '30', '47', '39', '11', '01', '08', '32', '33', '37', '45', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58'],
};

function extractWilayaCode(wilayaStr: string): string {
  const match = (wilayaStr || '').match(/^(\d{2})/);
  if (match) return match[1];
  const lower = (wilayaStr || '').trim();
  if (lower.includes('الجزائر')) return '16';
  if (lower.includes('وهران')) return '31';
  if (lower.includes('سطيف') || lower.includes('العلمة')) return '19';
  if (lower.includes('قسنطينة')) return '25';
  if (lower.includes('البليدة')) return '09';
  if (lower.includes('تلمسان')) return '13';
  if (lower.includes('أم البواقي') || lower.includes('عين فكرون')) return '04';
  if (lower.includes('برج بوعريريج')) return '34';
  if (lower.includes('بومرداس')) return '35';
  return '';
}

function getRegionForCode(code: string): string | null {
  for (const [region, codes] of Object.entries(REGION_GROUPS)) {
    if (codes.includes(code)) return region;
  }
  return null;
}

const CATEGORY_LABELS: Record<'all' | ClothingCategory, string> = {
  all: 'جميع الفئات',
  men: 'رجال',
  women: 'نساء',
  kids: 'أولاد وأطفال',
};

const SALE_TYPE_LABELS: Record<'all' | SaleType, string> = {
  all: 'جملة وتجزئة',
  wholesale: 'جملة (سيريات)',
  retail: 'تجزئة (بالقطعة)',
};

export const DirectConnectionOptimizer: React.FC<DirectConnectionOptimizerProps> = ({
  orders = INITIAL_ORDERS,
  products = INITIAL_PRODUCTS,
  currency = 'DZD',
  onOpenDedicatedStore,
  onSelectProduct,
  onAddToCart,
}) => {
  const effectiveOrders = orders.length > 0 ? orders : INITIAL_ORDERS;
  const effectiveProducts = products.length > 0 ? products : INITIAL_PRODUCTS;

  // Analyze historical orders baseline
  const orderInsights = useMemo(() => {
    const wilayaCounts: Record<string, number> = {};
    const catCounts: Record<ClothingCategory, number> = { men: 0, women: 0, kids: 0 };
    const saleCounts: Record<SaleType, number> = { wholesale: 0, retail: 0 };
    let totalSpendDZD = 0;

    for (const ord of effectiveOrders) {
      if (ord.shippingWilaya) {
        wilayaCounts[ord.shippingWilaya] = (wilayaCounts[ord.shippingWilaya] || 0) + 1;
      }
      if (ord.category) {
        catCounts[ord.category] = (catCounts[ord.category] || 0) + 1;
      }
      if (ord.saleType) {
        saleCounts[ord.saleType] = (saleCounts[ord.saleType] || 0) + 1;
      }
      totalSpendDZD += Number(ord.totalAmountDZD || 0);
    }

    const topWilaya =
      Object.entries(wilayaCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '16 - الجزائر العاصمة';
    const topCategory =
      (Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as ClothingCategory) || 'men';
    const topSaleType =
      (Object.entries(saleCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as SaleType) || 'wholesale';
    const avgOrderDZD = effectiveOrders.length > 0 ? Math.round(totalSpendDZD / effectiveOrders.length) : 0;

    return {
      totalOrders: effectiveOrders.length,
      avgOrderDZD,
      topWilaya,
      topCategory,
      topSaleType,
      wilayaCounts,
      catCounts,
    };
  }, [effectiveOrders]);

  const [selectedOrderId, setSelectedOrderId] = useState<string>('all');
  const [targetWilaya, setTargetWilaya] = useState<string>('all');
  const [targetCategory, setTargetCategory] = useState<'all' | ClothingCategory>('all');
  const [targetSaleType, setTargetSaleType] = useState<'all' | SaleType>('all');
  const [connectedStoreIds, setConnectedStoreIds] = useState<Record<string, boolean>>({});
  const [connectionFeedback, setConnectionFeedback] = useState<string | null>(null);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  const handleSelectOrderProfile = (ord: Order) => {
    setSelectedOrderId(ord.id);
    setTargetWilaya(ord.shippingWilaya || 'all');
    setTargetCategory(ord.category || 'all');
    setTargetSaleType(ord.saleType || 'all');
  };

  const handleResetFilters = () => {
    setSelectedOrderId('all');
    setTargetWilaya('all');
    setTargetCategory('all');
    setTargetSaleType('all');
  };

  // Compute ranked candidate stores from past order affinity + geo + category + trust
  const candidateStores = useMemo<CandidateStoreRecommendation[]>(() => {
    const merchantsList = Object.values(ALGERIAN_MERCHANT_PROFILES).filter(
      (m) => m.verifiedAlgerianLaw === true
    );
    const activeWilayaFilter =
      targetWilaya !== 'all' ? targetWilaya : selectedOrderId !== 'all' ? orderInsights.topWilaya : 'all';
    const targetCode = activeWilayaFilter !== 'all' ? extractWilayaCode(activeWilayaFilter) : '';
    const targetRegion = targetCode ? getRegionForCode(targetCode) : null;

    // Historical vendor order count inferred from matching productIds in orders
    const vendorPastOrderMap: Record<string, number> = {};
    for (const ord of effectiveOrders) {
      const matchedProd = effectiveProducts.find((p) => p.id === ord.productId);
      if (matchedProd?.vendorId) {
        vendorPastOrderMap[matchedProd.vendorId] = (vendorPastOrderMap[matchedProd.vendorId] || 0) + 1;
      }
    }

    const scored = merchantsList.map((merchant) => {
      const storeProducts = effectiveProducts.filter((p) => p.vendorId === merchant.id);

      // 1. Geographical Match Score (0 - 35)
      const merchantCode = extractWilayaCode(merchant.wilaya);
      const merchantRegion = merchantCode ? getRegionForCode(merchantCode) : null;
      let geoScore = 14;
      let geoMatchReason = `شحن موثق لـ 58 ولاية انطلاقاً من ${merchant.wilaya}`;

      if (activeWilayaFilter !== 'all') {
        if (merchantCode && targetCode && merchantCode === targetCode) {
          geoScore = 35;
          geoMatchReason = `تطابق جغرافي مباشر داخل ولاية ${merchant.wilaya} (تسليم فوري وتكلفة شحن دنيا)`;
        } else if (merchantRegion && targetRegion && merchantRegion === targetRegion) {
          geoScore = 25;
          geoMatchReason = `قرب جغرافي إقليمي بين ${merchant.wilaya} و${activeWilayaFilter} (وصول خلال 24 ساعة)`;
        } else {
          geoScore = 15;
          geoMatchReason = `تغطية سريعة بين الولايات من ${merchant.wilaya} إلى ${activeWilayaFilter}`;
        }
      } else {
        // When viewing overall history, reward alignment with top historical order wilayas
        const servesTopOrderWilaya = effectiveOrders.some(
          (o) => extractWilayaCode(o.shippingWilaya) === merchantCode
        );
        if (servesTopOrderWilaya) {
          geoScore = 32;
          geoMatchReason = `تمركز في ولاية عالية الطلب بالمنصة (${merchant.wilaya})`;
        } else {
          geoScore = 22;
        }
      }

      // 2. Category & SaleType Match Score (0 - 35)
      const matchingProds = storeProducts.filter((p) => {
        const catOk = targetCategory === 'all' || p.category === targetCategory;
        const saleOk = targetSaleType === 'all' || p.saleType === targetSaleType;
        return catOk && saleOk;
      });

      const specialtyText = (merchant.specialties || []).join(' ') + ' ' + merchant.bio;
      let categoryScore = 12;
      let categoryMatchReason = 'تنوع في الملابس المعتمدة بالكتالوج';

      if (targetCategory !== 'all' || targetSaleType !== 'all') {
        if (matchingProds.length > 0) {
          categoryScore = 35;
          categoryMatchReason = `يوفر ${matchingProds.length} منتجاً مطابقاً لفئة ${CATEGORY_LABELS[targetCategory]} (${SALE_TYPE_LABELS[targetSaleType]})`;
        } else {
          const hasCatKeyword =
            (targetCategory === 'men' && /رجالي|بدلات|قمصان|تريكو|جينز/.test(specialtyText)) ||
            (targetCategory === 'women' && /نسائ|فستان|عباي|كاراكو|كراكو|قفطان|قنادر|حجاب/.test(specialtyText)) ||
            (targetCategory === 'kids' && /اطفال|أطفال|ولاد|صغار|بيجامات/.test(specialtyText));
          const hasSaleKeyword =
            (targetSaleType === 'wholesale' && /جمله|جملة|سيري|كراتين|مستودع/.test(specialtyText)) ||
            (targetSaleType === 'retail' && /تجزئه|تجزئة|خياط|بوتيك|تفصيل/.test(specialtyText));

          if (hasCatKeyword && hasSaleKeyword) {
            categoryScore = 30;
            categoryMatchReason = `تخصص مباشر في ${CATEGORY_LABELS[targetCategory]} بنظام ${SALE_TYPE_LABELS[targetSaleType]}`;
          } else if (hasCatKeyword || hasSaleKeyword) {
            categoryScore = 22;
            categoryMatchReason = `تخصص جزئي متوافق مع تفضيلاتك النوعية`;
          } else {
            categoryScore = 8;
            categoryMatchReason = `متجر عام خارج التخصص المحدد حالياً`;
          }
        }
      } else {
        // Align with historical order categories & sale types
        const alignsWithHistory = storeProducts.some(
          (p) => p.category === orderInsights.topCategory || p.saleType === orderInsights.topSaleType
        );
        if (alignsWithHistory) {
          categoryScore = 33;
          categoryMatchReason = `متوافق مع الطلب التاريخي السائد (${CATEGORY_LABELS[orderInsights.topCategory]} · ${SALE_TYPE_LABELS[orderInsights.topSaleType]})`;
        } else {
          categoryScore = 24;
        }
      }

      // 3. Trust, CM Compliance & Past Order Fulfillment Score (0 - 30)
      const pastHandled = vendorPastOrderMap[merchant.id] || 0;
      const cmComponent = Math.min(12, Math.round(((merchant.cmComplianceRate || 95) / 100) * 12));
      const ratingComponent = Math.min(10, Math.round(((merchant.averageRating || 4.5) / 5) * 10));
      const historyComponent = Math.min(
        8,
        pastHandled * 3 + Math.min(5, Math.floor((merchant.completedOrdersCount || 0) / 100))
      );
      const trustScore = Math.min(30, cmComponent + ratingComponent + historyComponent);

      const totalScore = Math.min(100, geoScore + categoryScore + trustScore);

      return {
        merchant,
        totalScore,
        geoScore,
        categoryScore,
        trustScore,
        geoMatchReason,
        categoryMatchReason,
        matchingProducts: matchingProds.length > 0 ? matchingProds.slice(0, 2) : storeProducts.slice(0, 2),
        pastOrdersHandled: pastHandled + (merchant.completedOrdersCount || 0),
      };
    });

    return scored.sort((a, b) => b.totalScore - a.totalScore);
  }, [
    effectiveOrders,
    effectiveProducts,
    targetWilaya,
    targetCategory,
    targetSaleType,
    selectedOrderId,
    orderInsights,
  ]);

  const handleRecordDirectConnection = (merchant: MerchantProfile, channel: string) => {
    setConnectedStoreIds((prev) => ({ ...prev, [merchant.id]: true }));
    setConnectionFeedback(`تم تسجيل ربط مباشر مع "${merchant.storeName}" عبر ${channel}.`);
    setTimeout(() => setConnectionFeedback(null), 4000);
  };

  const totalConnectionsTriggered = Object.keys(connectedStoreIds).length;
  const topCandidate = candidateStores[0];

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header Banner */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
            <GitCompareArrows className="w-4 h-4 text-emerald-700" />
            <span>محسّن الربط المباشر للمشترين والمتاجر (DirectConnectionOptimizer)</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-stone-900">
            ترشيح أفضل المتاجر بناءً على سجل الطلبات السابقة والتفضيلات الجغرافية والنوعية
          </h2>
          <p className="text-xs text-stone-600 max-w-3xl leading-relaxed">
            يحلل المحرك بيانات الطلبات السابقة للمشترين (الولاية، فئة الملابس، ونمط الشراء جملة/تجزئة) لمطابقتهم مع أعلى المتاجر كفاءة والتزاماً بقياسات السنتيمتر (cm)، مما يرفع معدل التحويل ويقلص تكلفة ومدة التوصيل.
          </p>
        </div>

        {(targetWilaya !== 'all' || targetCategory !== 'all' || targetSaleType !== 'all' || selectedOrderId !== 'all') && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة ضبط المعايير</span>
          </button>
        )}
      </div>

      {/* 4-Column Order History Insights Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-stone-500">الطلبات السابقة المحلَّلة</div>
          <div className="text-xl font-black text-stone-900 font-mono tabular-nums mt-1">
            {orderInsights.totalOrders}
          </div>
          <div className="text-[11px] text-stone-600 font-mono tabular-nums mt-0.5">
            متوسط السلة: {formatCurrencyPrice(orderInsights.avgOrderDZD, currency).formatted}
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-stone-500">التركّز الجغرافي الأعلى</div>
          <div className="text-sm sm:text-base font-black text-stone-900 mt-1 truncate">
            {targetWilaya !== 'all' ? targetWilaya : orderInsights.topWilaya}
          </div>
          <div className="text-[11px] text-stone-500 mt-0.5">حسب ولايات التسليم التاريخية</div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-stone-500">التفضيل النوعي السائد</div>
          <div className="text-sm sm:text-base font-black text-stone-900 mt-1 truncate">
            {CATEGORY_LABELS[targetCategory !== 'all' ? targetCategory : orderInsights.topCategory]} ·{' '}
            {SALE_TYPE_LABELS[targetSaleType !== 'all' ? targetSaleType : orderInsights.topSaleType]}
          </div>
          <div className="text-[11px] text-stone-500 mt-0.5">الفئة ونمط التوريد المفضل</div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-stone-500">أعلى تطابق مرشّح وربط مباشر</div>
          <div className="text-xl font-black text-emerald-700 font-mono tabular-nums mt-1">
            {topCandidate ? `${topCandidate.totalScore}%` : '—'}
          </div>
          <div className="text-[11px] text-stone-600 font-mono tabular-nums mt-0.5">
            {candidateStores.length} متجر مرشّح · {totalConnectionsTriggered} تواصل مباشر
          </div>
        </div>
      </div>

      {/* Buyer Preference & Historical Order Filter Controls */}
      <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-black text-stone-800">
          <Filter className="w-3.5 h-3.5 text-amber-700" />
          <span>تخصيص التحليل الجغرافي والنوعي أو محاكاة ملف مشتري من الطلبات السابقة:</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              ملف طلب تاريخي (استيراد تلقائي للتفضيلات):
            </label>
            <select
              value={selectedOrderId}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'all') {
                  handleResetFilters();
                } else {
                  const found = effectiveOrders.find((o) => o.id === val);
                  if (found) handleSelectOrderProfile(found);
                }
              }}
              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-semibold"
            >
              <option value="all">تحليل جميع الطلبات السابقة ({effectiveOrders.length})</option>
              {effectiveOrders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  {maskPersonalOwnerName(ord.buyerName)} ({ord.shippingWilaya})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              الولاية الجغرافية للمشتري (58 ولاية):
            </label>
            <select
              value={targetWilaya}
              onChange={(e) => setTargetWilaya(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-semibold"
            >
              <option value="all">جميع الولايات (تفضيل التاريخ العام)</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              التفضيل النوعي (فئة الملابس):
            </label>
            <select
              value={targetCategory}
              onChange={(e) => setTargetCategory(e.target.value as 'all' | ClothingCategory)}
              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-semibold"
            >
              <option value="all">جميع الفئات</option>
              <option value="men">ملابس رجالية (Men)</option>
              <option value="women">ملابس نسائية ومحتشمة (Women)</option>
              <option value="kids">ملابس أطفال وأولاد (Kids)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              صيغة الشراء المطلوبة:
            </label>
            <select
              value={targetSaleType}
              onChange={(e) => setTargetSaleType(e.target.value as 'all' | SaleType)}
              className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-stone-900 font-semibold"
            >
              <option value="all">الجملة والتجزئة</option>
              <option value="wholesale">جملة (سيريات وكراتين)</option>
              <option value="retail">تجزئة (بالقطعة)</option>
            </select>
          </div>
        </div>
      </div>

      {connectionFeedback && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{connectionFeedback}</span>
        </div>
      )}

      {/* Analyzed Past Orders Table */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-black text-stone-900">
            <ShoppingBag className="w-4 h-4 text-stone-700" />
            <span>سجل الطلبات السابقة المُغذّي لخوارزمية الترشيح</span>
          </div>
          <span className="text-[11px] text-stone-500">انقر على أي طلب لمطابقة متاجر هذا المشتري</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-stone-50 text-stone-600 border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-4 font-bold">رقم الطلب</th>
                <th className="py-2.5 px-4 font-bold">المشتري</th>
                <th className="py-2.5 px-4 font-bold">الولاية</th>
                <th className="py-2.5 px-4 font-bold">الفئة والنمط</th>
                <th className="py-2.5 px-4 font-bold">قيمة الطلب</th>
                <th className="py-2.5 px-4 font-bold">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {effectiveOrders.slice(0, 6).map((ord) => {
                const isActive = selectedOrderId === ord.id;
                return (
                  <tr
                    key={ord.id}
                    className={`transition-colors ${isActive ? 'bg-amber-50/70' : 'hover:bg-stone-50'}`}
                  >
                    <td className="py-2.5 px-4 font-mono tabular-nums font-bold text-stone-800 whitespace-nowrap">
                      {ord.id}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-stone-900">
                      <div className="truncate max-w-[200px]">{maskPersonalOwnerName(ord.buyerName)}</div>
                      <div className="text-[11px] text-stone-500 truncate max-w-[200px]">{ord.productName}</div>
                    </td>
                    <td className="py-2.5 px-4 text-stone-700 whitespace-nowrap">{ord.shippingWilaya}</td>
                    <td className="py-2.5 px-4 text-stone-700 whitespace-nowrap">
                      {CATEGORY_LABELS[ord.category]} · {ord.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums font-bold text-stone-900 whitespace-nowrap">
                      {formatCurrencyPrice(ord.totalAmountDZD, currency).formatted}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSelectOrderProfile(ord)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                          isActive
                            ? 'bg-stone-900 text-amber-300 border-stone-900'
                            : 'bg-white hover:bg-stone-100 text-stone-800 border-stone-300'
                        }`}
                      >
                        {isActive ? 'مُحدَّد للتحليل' : 'تحليل وترشيح متاجر'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Candidate Stores Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-700" />
            <span>أفضل المتاجر المرشحة للربط المباشر (مرتّبة حسب التوافق ومعدل التحويل المتوقع)</span>
          </h3>
          <span className="text-xs font-mono tabular-nums text-stone-500">
            {candidateStores.length} متجر موثق
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {candidateStores.map((rec, idx) => {
            const { merchant } = rec;
            const imgSrc = merchant.avatarImage?.trim() || null;
            const isConnected = Boolean(connectedStoreIds[merchant.id]);

            return (
              <div
                key={merchant.id}
                className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top Row: Store Identity + Match Score */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={merchant.storeName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center shrink-0">
                          <Store className="w-5 h-5 text-stone-600" />
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-stone-500">
                          <span className="font-mono tabular-nums font-black text-stone-900">
                            المرشح #{idx + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-rose-600 shrink-0" />
                            {merchant.wilaya}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-stone-900 truncate mt-0.5">
                          {merchant.storeName}
                        </h4>
                        <div className="text-[11px] text-stone-600 flex items-center gap-2 flex-wrap mt-0.5">
                          <span>تقييم {merchant.averageRating.toFixed(1)}/5</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            مطابقة cm {merchant.cmComplianceRate}%
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {rec.pastOrdersHandled} طلب منجز
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      <div className="text-xl font-black text-emerald-700 font-mono tabular-nums">
                        {rec.totalScore}%
                      </div>
                      <div className="text-[10px] font-bold text-stone-500">توافق التحويل</div>
                    </div>
                  </div>

                  {/* Visual CM Compliance & Reputation Progress Bars */}
                  <div className="pt-1">
                    <MerchantStoreScoreBars
                      reputationScore={merchant.reputationScore}
                      cmComplianceRate={merchant.cmComplianceRate}
                      showTierText
                    />
                  </div>

                  {/* Score Breakdown Bar */}
                  <div className="grid grid-cols-3 gap-2 text-[11px] bg-stone-50 border border-stone-200/80 rounded-xl p-2.5">
                    <div>
                      <span className="text-stone-500 block">التوافق الجغرافي</span>
                      <strong className="font-mono tabular-nums text-stone-900">{rec.geoScore}/35</strong>
                    </div>
                    <div>
                      <span className="text-stone-500 block">التوافق النوعي</span>
                      <strong className="font-mono tabular-nums text-stone-900">{rec.categoryScore}/35</strong>
                    </div>
                    <div>
                      <span className="text-stone-500 block">الثقة والسجل</span>
                      <strong className="font-mono tabular-nums text-stone-900">{rec.trustScore}/30</strong>
                    </div>
                  </div>

                  {/* Match Reasons */}
                  <div className="text-xs text-stone-700 space-y-1">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{rec.geoMatchReason}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span>{rec.categoryMatchReason}</span>
                    </div>
                  </div>

                  {/* Top Matching Catalog Products from this Store */}
                  {rec.matchingProducts.length > 0 && (
                    <div className="pt-2 border-t border-stone-100 space-y-2">
                      <div className="text-[11px] font-bold text-stone-500">
                        منتجات متوفرة مطابقة لدى هذا المتجر:
                      </div>
                      <div className="space-y-1.5">
                        {rec.matchingProducts.map((prod) => {
                          const unitPrice =
                            prod.saleType === 'wholesale'
                              ? prod.wholesalePriceDZD || prod.retailPriceDZD
                              : prod.retailPriceDZD;
                          const prodImg = prod.image?.trim() || null;
                          const isAdded = addedProductId === prod.id;

                          return (
                            <div
                              key={prod.id}
                              className="flex items-center justify-between gap-2 bg-stone-50 px-2.5 py-2 rounded-xl border border-stone-200/70"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {prodImg && (
                                  <img
                                    src={prodImg}
                                    alt={prod.name}
                                    referrerPolicy="no-referrer"
                                    className="w-9 h-9 rounded-lg object-cover shrink-0"
                                  />
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-stone-900 truncate">
                                    {prod.name}
                                  </div>
                                  <div className="text-[11px] font-mono tabular-nums text-emerald-800 font-bold">
                                    {formatCurrencyPrice(unitPrice, currency).formatted} ·{' '}
                                    {prod.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {onSelectProduct && (
                                  <button
                                    type="button"
                                    onClick={() => onSelectProduct(prod)}
                                    className="p-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-700"
                                    title="معاينة التفاصيل والمقاسات"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {onAddToCart && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onAddToCart(prod, 1, prod.saleType);
                                      setAddedProductId(prod.id);
                                      handleRecordDirectConnection(merchant, 'الإضافة المباشرة للسلة');
                                      setTimeout(() => setAddedProductId(null), 1600);
                                    }}
                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black flex items-center gap-1 whitespace-nowrap shrink-0 ${
                                      isAdded
                                        ? 'bg-emerald-700 text-white'
                                        : 'bg-stone-900 hover:bg-stone-800 text-amber-300'
                                    }`}
                                  >
                                    <ShoppingCart className="w-3 h-3" />
                                    <span>{isAdded ? 'أُضيف' : 'للسلة'}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Direct Connection Action Row */}
                <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>تاجر مقبول · إطار تواصل خاص 1-إلى-1 (PRV-FRAME-{merchant.id})</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <a
                      href={sanitizeTelHref(merchant.phone)}
                      onClick={() => handleRecordDirectConnection(merchant, 'اتصال هاتفي خاص (مقبول)')}
                      className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
                      title={`اتصال مباشر محمي (18-07): ${maskAlgerianPhonePublic(merchant.phone)}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>

                    <a
                      href={`https://wa.me/${sanitizeWhatsAppDigits(merchant.whatsappPhone || merchant.phone)}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => handleRecordDirectConnection(merchant, 'واتساب خاص (مقبول)')}
                      className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-colors"
                      title="تنسيق مباشر عبر واتساب داخل الإطار الخاص"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>

                    {onOpenDedicatedStore && (
                      <button
                        type="button"
                        onClick={() => {
                          handleRecordDirectConnection(merchant, 'زيارة المتجر المباشر');
                          onOpenDedicatedStore(merchant.id);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                          isConnected
                            ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                            : 'bg-stone-900 hover:bg-stone-800 text-white'
                        }`}
                      >
                        <Store className="w-3.5 h-3.5 text-amber-400" />
                        <span>{isConnected ? 'تم الربط · دخول المتجر' : 'ربط وزيارة المتجر'}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
