import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  ExternalLink,
  Handshake,
  Layers,
  Pause,
  Play,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
} from 'lucide-react';
import { Product } from '../types';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface CoordinatedPartnerOffer {
  id: string;
  partnerId: string;
  partnerName: string;
  wilaya: string;
  offerType: string;
  titleAr: string;
  detailAr: string;
  savingsLabelAr: string;
  validUntilAr: string;
  createdAtIso: string;
}

interface CoordinatedBuyerDemand {
  id: string;
  buyerName: string;
  wilaya: string;
  clothingType: string;
  saleType: 'wholesale' | 'retail';
  quantityNeeded: number;
  targetBudgetDZD: number;
  description: string;
  status: string;
  createdAt: string;
  matchedStoreIds?: string[];
  recommendedSupplierWilaya?: string;
}

interface CoordinatedFetchRunRecord {
  runId: string;
  cycleNumber: number;
  trigger: string;
  category: string;
  saleType: string;
  focusWilaya: string;
  ranAtIso: string;
  ranAtAr: string;
  aiEngineUsed: string;
  fetchedProductsCount: number;
  fetchedDemandsCount: number;
  fetchedPartnerOffersCount: number;
  googleFeedCount: number;
  summaryAr: string;
}

interface CoordinatedNewFetchSnapshot {
  coordinatedPillars: {
    google: {
      labelAr: string;
      indexedFeedItemsCount: number;
      domainFeeDZD: number;
      statusAr: string;
    };
    partners: {
      labelAr: string;
      activePartnersCount: number;
      partnerOffersCount: number;
      statusAr: string;
    };
    ai: {
      labelAr: string;
      model: string;
      statusAr: string;
    };
    bots: {
      labelAr: string;
      activeBotsCount: number;
      fetchedProductsTotal: number;
      matchedDemandsTotal: number;
      statusAr: string;
    };
  };
  cycleCount: number;
  autoPeriodicEnabled: boolean;
  intervalMinutes: 5 | 15 | 30 | 60;
  lastRunAtIso: string;
  lastRunAtAr: string;
  nextRunAtIso: string;
  lastAiEngineUsed: string;
  recentFetchedProducts: Product[];
  fetchedPartnerOffers: CoordinatedPartnerOffer[];
  recentFetchedDemands: CoordinatedBuyerDemand[];
  recentRuns: CoordinatedFetchRunRecord[];
  lawComplianceBannerAr: string;
}

interface CoordinatedNewFetchHubProps {
  onAddProduct: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number, saleType: 'wholesale' | 'retail') => void;
  onOpenCatalog?: () => void;
}

const DEFAULT_WILAYA_OPTIONS = [
  '58 ولاية جزائرية',
  '16 - الجزائر العاصمة',
  '19 - سطيف',
  '31 - وهران',
  '09 - البليدة',
  '25 - قسنطينة',
  '13 - تلمسان',
  '04 - أم البواقي',
  ...ALGERIAN_WILAYAS.slice(0, 12),
];

export const CoordinatedNewFetchHub: React.FC<CoordinatedNewFetchHubProps> = ({
  onAddProduct,
  onSelectProduct,
  onAddToCart,
  onOpenCatalog,
}) => {
  const [snapshot, setSnapshot] = useState<CoordinatedNewFetchSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isTogglingAuto, setIsTogglingAuto] = useState<boolean>(false);
  const [category, setCategory] = useState<'all' | 'men' | 'women' | 'kids'>('all');
  const [saleType, setSaleType] = useState<'all' | 'wholesale' | 'retail'>('all');
  const [focusWilaya, setFocusWilaya] = useState<string>('58 ولاية جزائرية');
  const [customFocus, setCustomFocus] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const loadSnapshot = useCallback(async () => {
    try {
      const res = await fetch('/api/platform/coordinated-new-fetch');
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setSnapshot(data as CoordinatedNewFetchSnapshot);
      }
    } catch {
      // keep existing snapshot
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
    const onLiveFetch = (evt: Event) => {
      const detail = (evt as CustomEvent)?.detail;
      if (detail?.newProduct) {
        onAddProduct(detail.newProduct as Product);
      }
      if (detail?.snapshot) {
        setSnapshot(detail.snapshot as CoordinatedNewFetchSnapshot);
      } else {
        void loadSnapshot();
      }
    };
    window.addEventListener('dz_coordinated_new_fetch', onLiveFetch);
    return () => {
      window.removeEventListener('dz_coordinated_new_fetch', onLiveFetch);
    };
  }, [loadSnapshot, onAddProduct]);

  const handleRunCoordinatedFetch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsRunning(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/platform/coordinated-new-fetch/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          saleType,
          focusWilaya,
          customFocus: customFocus.trim() || undefined,
          useAi: true,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setSnapshot(data as CoordinatedNewFetchSnapshot);
        if (data.newProduct) {
          onAddProduct(data.newProduct as Product);
        }
        setFeedback({
          ok: true,
          text: data.message || 'تم جلب سلعة وعرض وطلب جديد بنجاح وإدراجه في الكتالوج وفهرس ڨوڨل.',
        });
        setCustomFocus('');
        window.dispatchEvent(new CustomEvent('dz_platform_updated_acquired'));
      } else {
        setFeedback({
          ok: false,
          text: data?.error || 'تعذر تنفيذ دورة الجلب المنسق حالياً.',
        });
      }
    } catch {
      setFeedback({
        ok: false,
        text: 'حدث انقطاع مؤقت أثناء الاتصال بمحرك الجلب المنسق.',
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleToggleAuto = async (enabled: boolean, intervalMinutes: 5 | 15 | 30 | 60) => {
    setIsTogglingAuto(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/platform/coordinated-new-fetch/toggle-auto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, intervalMinutes }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setSnapshot(data as CoordinatedNewFetchSnapshot);
        setFeedback({ ok: true, text: data.message });
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر تحديث الجدولة الدورية.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال لتحديث الجدولة الدورية.' });
    } finally {
      setIsTogglingAuto(false);
    }
  };

  const uniqueWilayas = Array.from(new Set(DEFAULT_WILAYA_OPTIONS));
  const fetchedProducts = snapshot?.recentFetchedProducts || [];
  const partnerOffers = snapshot?.fetchedPartnerOffers || [];
  const fetchedDemands = snapshot?.recentFetchedDemands || [];
  const recentRuns = snapshot?.recentRuns || [];

  return (
    <section
      data-testid="coordinated-new-fetch-hub"
      dir="rtl"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6"
    >
      {/* Top Action & Coordination Header */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="bg-stone-950 text-white px-6 py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border-b border-stone-800">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-300">
              <span className="font-bold text-amber-300">تنسيق رباعي مباشر</span>
              <span aria-hidden="true">·</span>
              <span>ڨوڨل + الشركاء + الذكاء الاصطناعي + الروبوتات</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-stone-200">
                دورة #{snapshot?.cycleCount ?? 1}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white leading-snug text-balance">
              جلب جديد في المنصة بتنسيق مع ڨوڨل والشركاء والذكاء الاصطناعي والروبوتات
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              يجلب سلع ملابس جزائرية جديدة بالدينار وقياسات السنتيمتر، ويربطها بعروض الشركاء وطلبات الشراء المطابقة، ويدرجها فوراً في الكتالوج العام وفهرس تسوق ڨوڨل دون رسوم نطاق أو ضرائب مباشرة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              data-testid="run-coordinated-fetch-btn"
              onClick={() => void handleRunCoordinatedFetch()}
              disabled={isRunning}
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-stone-700 disabled:text-stone-300 text-stone-950 text-xs font-black inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
              <span>{isRunning ? 'جارٍ الجلب المنسق الآن...' : 'تنفيذ جلب جديد منسق الآن'}</span>
            </button>

            <a
              href="/api/google/shopping-feed.json"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-100 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span>فهرس تسوق ڨوڨل JSON</span>
              <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
            </a>
          </div>
        </div>

        {/* 4-Pillar Coordination Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-stone-200 bg-stone-50 text-right">
          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span className="inline-flex items-center gap-1.5 text-stone-900">
                <Cloud className="w-4 h-4 text-sky-700 shrink-0" />
                <span>1. ڨوڨل (Google)</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-800">0 د.ج نطاق</span>
            </div>
            <div className="text-lg font-black text-stone-950 font-mono tabular-nums">
              {snapshot?.coordinatedPillars.google.indexedFeedItemsCount ?? 8} سلعة مفهرسة
            </div>
            <p className="text-[11px] text-stone-600">
              {snapshot?.coordinatedPillars.google.statusAr || 'فهرس Google Shopping و Sitemap نشط'}
            </p>
          </div>

          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span className="inline-flex items-center gap-1.5 text-stone-900">
                <Handshake className="w-4 h-4 text-amber-700 shrink-0" />
                <span>2. الشركاء (Partners)</span>
              </span>
              <span className="font-mono tabular-nums text-stone-700">
                {snapshot?.coordinatedPillars.partners.activePartnersCount ?? 8} شركاء
              </span>
            </div>
            <div className="text-lg font-black text-stone-950 font-mono tabular-nums">
              {partnerOffers.length} عرض منسق
            </div>
            <p className="text-[11px] text-stone-600">
              {snapshot?.coordinatedPillars.partners.statusAr || 'ياليدين · بريد الجزائر · CNRC · DZBuild'}
            </p>
          </div>

          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span className="inline-flex items-center gap-1.5 text-stone-900">
                <Cpu className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>3. الذكاء الاصطناعي</span>
              </span>
              <span className="font-mono text-[11px] text-stone-700">
                {snapshot?.lastAiEngineUsed === 'gemini-4-hydrogen' ? 'Gemini 4 Hydrogen' : 'المنسق المعتمد'}
              </span>
            </div>
            <div className="text-lg font-black text-stone-950 font-mono tabular-nums">
              DZD + cm + 18-05
            </div>
            <p className="text-[11px] text-stone-600">
              {snapshot?.coordinatedPillars.ai.statusAr || 'معايرة الفصول والأسعار والقياسات بالسنتيمتر'}
            </p>
          </div>

          <div className="p-4 sm:px-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-stone-600">
              <span className="inline-flex items-center gap-1.5 text-stone-900">
                <Bot className="w-4 h-4 text-stone-900 shrink-0" />
                <span>4. الروبوتات الذاتية</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-800">
                {snapshot?.coordinatedPillars.bots.activeBotsCount ?? 6} نشط
              </span>
            </div>
            <div className="text-lg font-black text-stone-950 font-mono tabular-nums">
              {fetchedProducts.length} سلعة · {fetchedDemands.length} طلب
            </div>
            <p className="text-[11px] text-stone-600">
              {snapshot?.coordinatedPillars.bots.statusAr || 'جلب ومطابقة وتطهير قانوني 18-05/18-07'}
            </p>
          </div>
        </div>

        {/* Targeting Form & Auto-Periodic Toggle */}
        <form
          onSubmit={(e) => void handleRunCoordinatedFetch(e)}
          className="p-5 sm:p-6 bg-white border-t border-stone-200 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end text-xs">
            <div className="lg:col-span-2 space-y-1">
              <label htmlFor="co-fetch-category" className="block font-bold text-stone-800">
                فئة الملابس
              </label>
              <select
                id="co-fetch-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as 'all' | 'men' | 'women' | 'kids')}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
              >
                <option value="all">كل الفئات</option>
                <option value="men">ملابس رجالية</option>
                <option value="women">ملابس نسائية</option>
                <option value="kids">ملابس أطفال وأولاد</option>
              </select>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <label htmlFor="co-fetch-saletype" className="block font-bold text-stone-800">
                نوع البيع والعمولة
              </label>
              <select
                id="co-fetch-saletype"
                value={saleType}
                onChange={(e) => setSaleType(e.target.value as 'all' | 'wholesale' | 'retail')}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
              >
                <option value="all">جملة وتجزئة</option>
                <option value="wholesale">جملة (1%–1.5%)</option>
                <option value="retail">تجزئة (3%)</option>
              </select>
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label htmlFor="co-fetch-wilaya" className="block font-bold text-stone-800">
                الولاية أو القطب المستهدف
              </label>
              <select
                id="co-fetch-wilaya"
                value={focusWilaya}
                onChange={(e) => setFocusWilaya(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
              >
                {uniqueWilayas.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label htmlFor="co-fetch-custom" className="block font-bold text-stone-800">
                توجيه خاص للجلب (اختياري)
              </label>
              <input
                id="co-fetch-custom"
                type="text"
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                placeholder="مثال: كتان العلمة أو عبايات البليدة أو شحن ياليدين"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900"
              />
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                disabled={isRunning}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 disabled:bg-stone-500 text-amber-300 font-black text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isRunning ? 'جارٍ التنسيق...' : 'جلب وإدراج الآن'}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-stone-100 text-xs">
            <div className="flex items-center gap-2 text-stone-700">
              <Clock className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                الجلب الدوري التلقائي للمنصة ({snapshot?.autoPeriodicEnabled ? 'مفعّل' : 'يدوي الآن'}) · آخر تشغيل:{' '}
                <strong className="font-mono tabular-nums">{snapshot?.lastRunAtAr || '—'}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isTogglingAuto || !snapshot}
                onClick={() =>
                  snapshot &&
                  void handleToggleAuto(!snapshot.autoPeriodicEnabled, snapshot.intervalMinutes)
                }
                className={`px-3.5 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  snapshot?.autoPeriodicEnabled
                    ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-300'
                }`}
              >
                {snapshot?.autoPeriodicEnabled ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>إيقاف الجلب التلقائي</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>تفعيل الجلب الدوري التلقائي</span>
                  </>
                )}
              </button>

              <select
                aria-label="الفاصل الزمني للجلب التلقائي"
                disabled={isTogglingAuto || !snapshot}
                value={snapshot?.intervalMinutes ?? 15}
                onChange={(e) =>
                  snapshot &&
                  void handleToggleAuto(
                    snapshot.autoPeriodicEnabled,
                    Number(e.target.value) as 5 | 15 | 30 | 60
                  )
                }
                className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-stone-900 font-bold text-xs"
              >
                <option value={5}>كل 5 دقائق</option>
                <option value={15}>كل 15 دقيقة</option>
                <option value={30}>كل 30 دقيقة</option>
                <option value={60}>كل 60 دقيقة</option>
              </select>
            </div>
          </div>
        </form>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-bold flex items-center justify-between gap-3 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] text-stone-600 hover:text-stone-950 cursor-pointer shrink-0"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Newly Fetched Clothing Arrivals Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-stone-950">
              السلع الجديدة المجلوبة والمدرجة في الكتالوج ({fetchedProducts.length})
            </h2>
            <p className="text-xs text-stone-600">
              كل سلعة تُجلب هنا تُضاف فوراً إلى الكتالوج الوطني وفهرس تسوق ڨوڨل مع قياسات السنتيمتر وحماية القانون 18-05.
            </p>
          </div>
          {onOpenCatalog && (
            <button
              type="button"
              onClick={onOpenCatalog}
              className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-bold text-stone-900 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-700" />
              <span>عرض الكل في الكتالوج الوطني</span>
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-64 rounded-2xl border border-stone-200 bg-stone-100 animate-pulse"
              />
            ))}
          </div>
        ) : fetchedProducts.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
            <Sparkles className="w-7 h-7 text-amber-600 mx-auto" />
            <h3 className="text-base font-black text-stone-950">
              جاهز لتنفيذ أول دورة جلب جديد منسق
            </h3>
            <p className="text-xs text-stone-600 max-w-xl mx-auto leading-relaxed">
              اضغط على الزر أدناه ليجلب النظام بتنسيق ڨوڨل والشركاء والذكاء الاصطناعي والروبوتات أول دفعة ملابس جديدة بالأسعار الجزائرية وقياسات السنتيمتر وإدراجها في الكتالوج مباشرة.
            </p>
            <button
              type="button"
              onClick={() => void handleRunCoordinatedFetch()}
              disabled={isRunning}
              className="px-5 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 text-amber-300 text-xs font-black inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
              <span>ابدأ أول جلب منسق الآن</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fetchedProducts.map((prod) => {
              const imgFailed = Boolean(failedImages[prod.id]);
              return (
                <article
                  key={prod.id}
                  className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-stone-100 overflow-hidden border-b border-stone-200 flex items-center justify-center">
                      {!imgFailed && prod.image ? (
                        <img
                          src={prod.image}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [prod.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 text-stone-500 p-4 text-center">
                          <Layers className="w-8 h-8 text-stone-400" />
                          <span className="text-xs font-bold">{prod.categoryLabel}</span>
                        </div>
                      )}
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-stone-600">
                        <span>{prod.categoryLabel} · {prod.originWilaya}</span>
                        <span className="font-mono tabular-nums text-emerald-800 font-bold">
                          CNRC {prod.cnrcTextileCode || '501.101'}
                        </span>
                      </div>

                      <h3 className="text-sm font-black text-stone-950 leading-snug">
                        {prod.name}
                      </h3>

                      <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                        {prod.fabric} — {prod.description}
                      </p>

                      {prod.cmDimensionsGuide && (
                        <div className="text-[11px] font-mono tabular-nums text-stone-700 border-t border-stone-100 pt-2">
                          مقاسات cm: صدر {prod.cmDimensionsGuide.chestCm || '—'} · طول{' '}
                          {prod.cmDimensionsGuide.lengthCm || '—'}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-stone-100 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-stone-500 block">سعر الجملة</span>
                        <strong className="text-base font-black text-emerald-800 font-mono tabular-nums">
                          {(prod.wholesalePriceDZD ?? prod.retailPriceDZD).toLocaleString('ar-DZ')} د.ج
                        </strong>
                      </div>
                      <div className="text-left">
                        <span className="text-[11px] text-stone-500 block">التجزئة</span>
                        <strong className="text-sm font-bold text-stone-900 font-mono tabular-nums">
                          {prod.retailPriceDZD.toLocaleString('ar-DZ')} د.ج
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(prod)}
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-bold text-stone-900 cursor-pointer whitespace-nowrap"
                      >
                        تفاصيل وقياس cm
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAddToCart(
                            prod,
                            prod.saleType === 'wholesale' ? prod.wholesaleMinPack || 6 : 1,
                            prod.saleType === 'wholesale' ? 'wholesale' : 'retail'
                          )
                        }
                        className="flex-1 px-3 py-2 rounded-xl bg-stone-950 hover:bg-stone-800 text-amber-300 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>أضف للسلة</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Partner Offers & Matched Buyer Demands Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Partner Offers */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="text-sm sm:text-base font-black text-stone-950 flex items-center gap-2">
              <Handshake className="w-4 h-4 text-amber-700 shrink-0" />
              <span>عروض ومزايا الشركاء المنسقة ({partnerOffers.length})</span>
            </h2>
            <span className="text-[11px] text-stone-500">58 ولاية</span>
          </div>

          <div className="divide-y divide-stone-100">
            {partnerOffers.slice(0, 6).map((offer) => (
              <div key={offer.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] text-stone-600">
                  <span className="font-bold text-stone-900">{offer.partnerName}</span>
                  <span>{offer.wilaya} · {offer.validUntilAr}</span>
                </div>
                <div className="text-xs font-black text-stone-950">{offer.titleAr}</div>
                <p className="text-xs text-stone-600 leading-relaxed">{offer.detailAr}</p>
                <div className="text-[11px] font-bold text-emerald-800 tabular-nums">
                  {offer.savingsLabelAr}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Matched Buyer Demands */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="text-sm sm:text-base font-black text-stone-950 flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>طلبات شراء مجلوبة ومطابقة بالروبوتات ({fetchedDemands.length})</span>
            </h2>
            <span className="text-[11px] text-stone-500">القانون 18-05</span>
          </div>

          {fetchedDemands.length === 0 ? (
            <p className="text-xs text-stone-600 py-6 text-center">
              تظهر طلبات الشراء المطابقة بالروبوتات فور تشغيل دورة الجلب المنسق.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {fetchedDemands.slice(0, 6).map((dem) => (
                <div key={dem.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-600">
                    <span className="font-bold text-stone-900">{dem.buyerName}</span>
                    <span className="font-mono tabular-nums">
                      {dem.wilaya} · {dem.quantityNeeded} قطعة
                    </span>
                  </div>
                  <div className="text-xs font-bold text-stone-800 leading-relaxed">
                    {dem.description}
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-emerald-800 font-bold">
                      المزودون المطابقون: {dem.recommendedSupplierWilaya || dem.wilaya}
                    </span>
                    <span className="font-mono tabular-nums font-black text-stone-950">
                      {dem.targetBudgetDZD.toLocaleString('ar-DZ')} د.ج
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Coordinated Fetch Audit Log */}
      {recentRuns.length > 0 && (
        <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="text-sm font-black text-stone-950">
              سجل دورات الجلب الجديد المنسق
            </h2>
            <span className="font-mono text-[11px] text-stone-500 tabular-nums">
              {recentRuns.length} عمليات حديثة
            </span>
          </div>
          <div className="divide-y divide-stone-100">
            {recentRuns.slice(0, 6).map((run) => (
              <div
                key={run.runId}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-stone-900">{run.summaryAr}</div>
                  <div className="text-[11px] text-stone-500 font-mono tabular-nums">
                    {run.runId} · {run.aiEngineUsed} · فهرس ڨوڨل: {run.googleFeedCount} سلعة
                  </div>
                </div>
                <span className="font-mono text-[11px] text-stone-600 tabular-nums shrink-0">
                  {run.ranAtAr}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
