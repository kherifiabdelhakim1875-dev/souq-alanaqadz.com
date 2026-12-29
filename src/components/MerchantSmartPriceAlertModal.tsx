import React, { useMemo, useState } from 'react';
import {
  X,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Award,
  SlidersHorizontal,
  ArrowDownLeft,
  Store,
  Sparkles,
} from 'lucide-react';
import { ClothingCategory, MerchantProfile, Product } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';

interface MerchantSmartPriceAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  merchant: MerchantProfile;
  vendorProducts: Product[];
  allPlatformProducts: Product[];
  currency?: AllowedCurrency;
  onApplyProductPrice: (updatedProduct: Product) => void;
}

type CompetitorFitStatus = 'needs_adjustment' | 'can_beat_tie' | 'already_most_attractive' | 'no_competitors';

interface ProductPriceAnalysis {
  product: Product;
  currentPriceDZD: number;
  competitorsCount: number;
  competitors: Array<{
    id: string;
    name: string;
    vendorName: string;
    priceDZD: number;
    originWilaya: string;
  }>;
  minCompetitorPriceDZD: number;
  avgCompetitorPriceDZD: number;
  maxCompetitorPriceDZD: number;
  suggestedPriceDZD: number;
  diffDZD: number;
  diffPct: number;
  currentRank: number;
  totalInPool: number;
  status: CompetitorFitStatus;
  competitorNote: string;
}

const CATEGORY_LABEL_AR: Record<ClothingCategory, string> = {
  men: 'ألبسة رجالية',
  women: 'ألبسة نسائية',
  kids: 'ألبسة أطفال وأولاد',
};

function getEffectiveUnitPrice(prod: Product): number {
  if (prod.saleType === 'wholesale') {
    return prod.wholesalePriceDZD || prod.retailPriceDZD;
  }
  return prod.retailPriceDZD;
}

export function analyzeProductCompetitivePricing(
  prod: Product,
  allPlatformProducts: Product[]
): ProductPriceAnalysis {
  const currentPriceDZD = getEffectiveUnitPrice(prod);

  // Prefer exact category + same saleType competitors across other stores
  let peers = allPlatformProducts.filter(
    (other) =>
      other.id !== prod.id &&
      other.vendorId !== prod.vendorId &&
      other.category === prod.category &&
      other.saleType === prod.saleType
  );

  // Fallback to same category across other stores if saleType subset has no peers
  let usedCrossSaleFallback = false;
  if (peers.length === 0) {
    peers = allPlatformProducts.filter(
      (other) =>
        other.id !== prod.id &&
        other.vendorId !== prod.vendorId &&
        other.category === prod.category
    );
    usedCrossSaleFallback = peers.length > 0;
  }

  const competitorRows = peers
    .map((c) => ({
      id: c.id,
      name: c.name,
      vendorName: c.vendorName,
      priceDZD: getEffectiveUnitPrice(c),
      originWilaya: c.originWilaya,
    }))
    .sort((a, b) => a.priceDZD - b.priceDZD);

  if (competitorRows.length === 0) {
    return {
      product: prod,
      currentPriceDZD,
      competitorsCount: 0,
      competitors: [],
      minCompetitorPriceDZD: currentPriceDZD,
      avgCompetitorPriceDZD: currentPriceDZD,
      maxCompetitorPriceDZD: currentPriceDZD,
      suggestedPriceDZD: currentPriceDZD,
      diffDZD: 0,
      diffPct: 0,
      currentRank: 1,
      totalInPool: 1,
      status: 'no_competitors',
      competitorNote: 'منتج فريد حالياً في هذه الفئة ولا يوجد منافس مباشر مسجل.',
    };
  }

  const minCompetitorPriceDZD = competitorRows[0].priceDZD;
  const maxCompetitorPriceDZD = competitorRows[competitorRows.length - 1].priceDZD;
  const avgCompetitorPriceDZD = Math.round(
    competitorRows.reduce((acc, c) => acc + c.priceDZD, 0) / competitorRows.length
  );

  const cheaperCount = competitorRows.filter((c) => c.priceDZD < currentPriceDZD).length;
  const currentRank = cheaperCount + 1;
  const totalInPool = competitorRows.length + 1;

  const stepUnit = minCompetitorPriceDZD >= 5000 ? 100 : 50;
  let suggestedPriceDZD = currentPriceDZD;
  let status: CompetitorFitStatus = 'already_most_attractive';
  let competitorNote = 'سعرك حالياً هو الأكثر جاذبية (#1) في هذه الفئة على المنصة.';

  if (currentPriceDZD > minCompetitorPriceDZD) {
    const rawTarget = Math.round((minCompetitorPriceDZD * 0.96) / stepUnit) * stepUnit;
    suggestedPriceDZD =
      rawTarget < minCompetitorPriceDZD
        ? Math.max(stepUnit, rawTarget)
        : Math.max(stepUnit, minCompetitorPriceDZD - stepUnit);
    status = 'needs_adjustment';
    competitorNote = usedCrossSaleFallback
      ? `مقارنةً بمتاجر فئة ${CATEGORY_LABEL_AR[prod.category]}، يوجد عرض منافس بسعر أقل.`
      : `أقل منافس في نفس الفئة ونمط البيع يعرض بسعر ${minCompetitorPriceDZD.toLocaleString('en-US')} د.ج.`;
  } else if (currentPriceDZD === minCompetitorPriceDZD) {
    suggestedPriceDZD = Math.max(stepUnit, minCompetitorPriceDZD - stepUnit);
    status = 'can_beat_tie';
    competitorNote = `متعادل مع أقل منافس (${competitorRows[0].vendorName}) — خفض طفيف يمنحك المركز #1.`;
  }

  const diffDZD = Math.max(0, currentPriceDZD - suggestedPriceDZD);
  const diffPct =
    currentPriceDZD > 0 ? Math.round((diffDZD / currentPriceDZD) * 1000) / 10 : 0;

  return {
    product: prod,
    currentPriceDZD,
    competitorsCount: competitorRows.length,
    competitors: competitorRows,
    minCompetitorPriceDZD,
    avgCompetitorPriceDZD,
    maxCompetitorPriceDZD,
    suggestedPriceDZD,
    diffDZD,
    diffPct,
    currentRank,
    totalInPool,
    status,
    competitorNote,
  };
}

export const MerchantSmartPriceAlertModal: React.FC<MerchantSmartPriceAlertModalProps> = ({
  isOpen,
  onClose,
  merchant,
  vendorProducts,
  allPlatformProducts,
  currency = 'DZD',
  onApplyProductPrice,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ClothingCategory>('all');
  const [onlyNeedsOptimization, setOnlyNeedsOptimization] = useState(false);
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const [appliedProductIds, setAppliedProductIds] = useState<Record<string, boolean>>({});
  const [expandedCompetitorsId, setExpandedCompetitorsId] = useState<string | null>(null);

  const analyses = useMemo(() => {
    return vendorProducts.map((p) => analyzeProductCompetitivePricing(p, allPlatformProducts));
  }, [vendorProducts, allPlatformProducts]);

  const filteredAnalyses = useMemo(() => {
    return analyses.filter((item) => {
      if (categoryFilter !== 'all' && item.product.category !== categoryFilter) return false;
      if (
        onlyNeedsOptimization &&
        item.status !== 'needs_adjustment' &&
        item.status !== 'can_beat_tie'
      ) {
        return false;
      }
      return true;
    });
  }, [analyses, categoryFilter, onlyNeedsOptimization]);

  const summary = useMemo(() => {
    const actionable = analyses.filter(
      (a) => a.status === 'needs_adjustment' || a.status === 'can_beat_tie'
    );
    const leaders = analyses.filter(
      (a) => a.status === 'already_most_attractive' || a.status === 'no_competitors'
    );
    const avgGapPct =
      actionable.length > 0
        ? Math.round(
            (actionable.reduce((sum, a) => sum + a.diffPct, 0) / actionable.length) * 10
          ) / 10
        : 0;
    return {
      totalCount: analyses.length,
      actionableCount: actionable.length,
      leadersCount: leaders.length,
      avgGapPct,
    };
  }, [analyses]);

  if (!isOpen) return null;

  const commitPriceChange = (product: Product, nextPriceDZD: number) => {
    const sanitized = Math.max(100, Math.round(nextPriceDZD));
    const updated: Product =
      product.saleType === 'wholesale'
        ? { ...product, wholesalePriceDZD: sanitized }
        : { ...product, retailPriceDZD: sanitized };

    onApplyProductPrice(updated);
    setAppliedProductIds((prev) => ({ ...prev, [product.id]: true }));
    setCustomDrafts((prev) => {
      const copy = { ...prev };
      delete copy[product.id];
      return copy;
    });
  };

  const handleApplyAllRecommended = () => {
    analyses.forEach((item) => {
      if (
        (item.status === 'needs_adjustment' || item.status === 'can_beat_tie') &&
        item.suggestedPriceDZD < item.currentPriceDZD
      ) {
        commitPriceChange(item.product, item.suggestedPriceDZD);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تنبيه ذكي للأسعار وتحليل المنافسين"
      dir="rtl"
    >
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-stone-200 bg-stone-950 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-400">
              <TrendingDown className="w-4 h-4" />
              <span>محرك التنبيه الذكي للأسعار ومقارنة الفئات</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-300">{merchant.storeName}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              تحليل أسعار المنافسين واقتراح السعر الأكثر جاذبية
            </h2>
            <p className="text-xs text-stone-300 max-w-2xl leading-relaxed">
              يقارن المحرك كل سلعة في متجرك بأسعار المنافسين من نفس الفئة داخل المنصة، ويقترح تعديل السعر لتتصدر الترتيب وتجذب المشترين مع الحفاظ على هامش الربح.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التنبيه الذكي للأسعار"
            className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-stone-300 hover:text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary KPI Bar */}
        <div className="px-5 sm:px-6 py-4 bg-stone-50 border-b border-stone-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-stone-200 rounded-xl p-3">
            <div className="text-[11px] font-semibold text-stone-500">سلع المتجر المفحوصة</div>
            <div className="text-xl font-extrabold text-stone-950 font-mono tabular-nums mt-0.5">
              {summary.totalCount}
            </div>
          </div>

          <div className="bg-white border border-amber-200 rounded-xl p-3">
            <div className="text-[11px] font-semibold text-amber-800">فرص تحسين السعر</div>
            <div className="text-xl font-extrabold text-amber-700 font-mono tabular-nums mt-0.5">
              {summary.actionableCount}
            </div>
          </div>

          <div className="bg-white border border-emerald-200 rounded-xl p-3">
            <div className="text-[11px] font-semibold text-emerald-800">الأكثر جاذبية حالياً (#1)</div>
            <div className="text-xl font-extrabold text-emerald-700 font-mono tabular-nums mt-0.5">
              {summary.leadersCount}
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-3">
            <div className="text-[11px] font-semibold text-stone-500">متوسط التخفيض المقترح</div>
            <div className="text-xl font-extrabold text-stone-900 font-mono tabular-nums mt-0.5">
              {summary.avgGapPct > 0 ? `-${summary.avgGapPct}%` : '0%'}
            </div>
          </div>
        </div>

        {/* Filter & Batch Action Bar */}
        <div className="px-5 sm:px-6 py-3 border-b border-stone-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-stone-100 p-0.5 border border-stone-200">
              {(
                [
                  { id: 'all', label: 'كل الفئات' },
                  { id: 'men', label: 'رجال' },
                  { id: 'women', label: 'نساء' },
                  { id: 'kids', label: 'أطفال' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                    categoryFilter === tab.id
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={onlyNeedsOptimization}
                onChange={(e) => setOnlyNeedsOptimization(e.target.checked)}
                className="rounded border-stone-300 text-amber-600 focus:ring-amber-600"
              />
              <span>عرض السلع التي تحتاج تعديل سعر فقط</span>
            </label>
          </div>

          {summary.actionableCount > 0 && (
            <button
              type="button"
              onClick={handleApplyAllRecommended}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>تطبيق كل الأسعار المقترحة ({summary.actionableCount})</span>
            </button>
          )}
        </div>

        {/* Product Comparison List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-stone-50">
          {filteredAnalyses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-2">
              <Award className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="text-sm font-extrabold text-stone-900">
                لا توجد سلع مطابقة تحتاج إلى تعديل سعر ضمن هذا الفلتر.
              </p>
              <p className="text-xs text-stone-500">
                أسعار متجرك حالياً في وضع تنافسي ممتاز داخل المنصة.
              </p>
            </div>
          ) : (
            filteredAnalyses.map((item) => {
              const prod = item.product;
              const isActionable =
                item.status === 'needs_adjustment' || item.status === 'can_beat_tie';
              const isApplied = Boolean(appliedProductIds[prod.id]);
              const draftValue =
                customDrafts[prod.id] !== undefined
                  ? customDrafts[prod.id]
                  : String(item.suggestedPriceDZD);
              const parsedDraft = Number(draftValue);
              const isDraftValid = Number.isFinite(parsedDraft) && parsedDraft >= 100;
              const isPeersOpen = expandedCompetitorsId === prod.id;

              return (
                <div
                  key={prod.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Product Info + Rank */}
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={prod.image}
                        alt={prod.name}
                        className="w-16 h-16 rounded-xl object-cover border border-stone-200 shrink-0 bg-stone-100"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-stone-600">
                            {CATEGORY_LABEL_AR[prod.category]}
                          </span>
                          <span aria-hidden="true" className="text-stone-400">·</span>
                          <span className="font-bold text-stone-700">
                            {prod.saleType === 'wholesale' ? 'جملة (سيريا)' : 'تجزئة (قطعة)'}
                          </span>
                          <span aria-hidden="true" className="text-stone-400">·</span>
                          <span
                            className={`font-mono tabular-nums font-extrabold ${
                              item.currentRank === 1 ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            الترتيب السعري: #{item.currentRank} من {item.totalInPool}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-extrabold text-stone-950 truncate">
                          {prod.name}
                        </h3>

                        <p className="text-xs text-stone-600 flex items-center gap-1.5">
                          {isActionable ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                          <span>{item.competitorNote}</span>
                        </p>
                      </div>
                    </div>

                    {/* Status indicator */}
                    <div className="shrink-0 flex items-center gap-2">
                      {isApplied && (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تم تحديث السعر</span>
                        </span>
                      )}
                      {item.competitorsCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCompetitorsId((prev) => (prev === prod.id ? null : prod.id))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors"
                        >
                          <Store className="w-3.5 h-3.5 text-stone-600" />
                          <span>
                            {isPeersOpen
                              ? 'إخفاء المنافسين'
                              : `مقارنة المنافسين (${item.competitorsCount})`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Competitive Price Benchmarks Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3">
                      <div className="text-[11px] font-semibold text-stone-500">سعرك الحالي</div>
                      <div className="text-sm sm:text-base font-extrabold text-stone-950 font-mono tabular-nums mt-0.5">
                        {formatCurrencyPrice(item.currentPriceDZD, currency).formatted}
                      </div>
                    </div>

                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3">
                      <div className="text-[11px] font-semibold text-stone-500">أدنى سعر منافس</div>
                      <div className="text-sm sm:text-base font-extrabold text-stone-900 font-mono tabular-nums mt-0.5">
                        {formatCurrencyPrice(item.minCompetitorPriceDZD, currency).formatted}
                      </div>
                    </div>

                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3">
                      <div className="text-[11px] font-semibold text-stone-500">متوسط سعر الفئة</div>
                      <div className="text-sm sm:text-base font-extrabold text-stone-700 font-mono tabular-nums mt-0.5">
                        {formatCurrencyPrice(item.avgCompetitorPriceDZD, currency).formatted}
                      </div>
                    </div>

                    <div
                      className={`rounded-xl p-3 border ${
                        isActionable
                          ? 'bg-amber-50 border-amber-300'
                          : 'bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      <div
                        className={`text-[11px] font-bold flex items-center gap-1 ${
                          isActionable ? 'text-amber-900' : 'text-emerald-800'
                        }`}
                      >
                        {isActionable ? (
                          <>
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            <span>السعر المقترح (#1 جذباً)</span>
                          </>
                        ) : (
                          <>
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>وضع الصدارة السعرية</span>
                          </>
                        )}
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-stone-950 font-mono tabular-nums mt-0.5 flex items-center gap-2">
                        <span>{formatCurrencyPrice(item.suggestedPriceDZD, currency).formatted}</span>
                        {item.diffPct > 0 && (
                          <span className="text-[11px] font-bold text-amber-800">
                            (-{item.diffPct}%)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Price Apply Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-100">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500" />
                      <label htmlFor={`price-draft-${prod.id}`} className="font-bold text-stone-700">
                        تعديل السعر مباشرة (د.ج):
                      </label>
                      <input
                        id={`price-draft-${prod.id}`}
                        type="number"
                        min={100}
                        step={50}
                        value={draftValue}
                        onChange={(e) =>
                          setCustomDrafts((prev) => ({
                            ...prev,
                            [prod.id]: e.target.value,
                          }))
                        }
                        className="w-32 px-3 py-1.5 text-xs font-mono tabular-nums font-bold bg-stone-50 border border-stone-300 rounded-lg text-stone-950 focus:outline-none focus:border-stone-900"
                      />
                      <button
                        type="button"
                        disabled={!isDraftValid || parsedDraft === item.currentPriceDZD}
                        onClick={() => commitPriceChange(prod, parsedDraft)}
                        className="px-3.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        حفظ السعر المخصص
                      </button>
                    </div>

                    {isActionable && (
                      <button
                        type="button"
                        onClick={() => commitPriceChange(prod, item.suggestedPriceDZD)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
                      >
                        <TrendingDown className="w-4 h-4" />
                        <span>
                          اعتماد السعر المقترح ({formatCurrencyPrice(item.suggestedPriceDZD, currency).formatted})
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Expandable Competitor Breakdown */}
                  {isPeersOpen && item.competitors.length > 0 && (
                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2">
                      <div className="text-[11px] font-extrabold text-stone-800">
                        أسعار المنافسين في نفس الفئة داخل المنصة:
                      </div>
                      <div className="divide-y divide-stone-200/80">
                        {item.competitors.slice(0, 6).map((comp) => (
                          <div
                            key={comp.id}
                            className="py-1.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-stone-900 truncate block">
                                {comp.name}
                              </span>
                              <span className="text-[11px] text-stone-500">
                                {comp.vendorName} · {comp.originWilaya}
                              </span>
                            </div>
                            <span
                              className={`font-mono tabular-nums font-extrabold shrink-0 ${
                                comp.priceDZD < item.currentPriceDZD
                                  ? 'text-rose-700'
                                  : 'text-stone-700'
                              }`}
                            >
                              {formatCurrencyPrice(comp.priceDZD, currency).formatted}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
