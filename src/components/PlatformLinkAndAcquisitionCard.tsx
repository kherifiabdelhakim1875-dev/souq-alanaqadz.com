import React, { useState, useEffect, useCallback } from 'react';
import {
  Globe,
  Link2,
  Copy,
  Check,
  Share2,
  UserPlus,
  ShoppingBag,
  Sparkles,
  Bot,
  Camera,
  Trash2,
  ShieldCheck,
  RefreshCw,
  MessageCircle,
  Send,
  ExternalLink,
  CheckCircle2,
  MapPin,
  Gauge,
} from 'lucide-react';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';

interface PlatformLinkAcquisitionSnapshot {
  mainUrl: string;
  sellerInviteUrl: string;
  buyerWholesaleUrl: string;
  buyerRetailUrl: string;
  sitemapUrl: string;
  robotsUrl: string;
  googleShoppingFeedUrl: string;
  verifiedStoresCount: number;
  activeBuyerRequestsCount: number;
  totalDemandDZD: number;
  clothingPhotoShowcasesCount: number;
  totalLinkVisits: number;
  sellerInviteVisits: number;
  buyerInviteVisits: number;
  kitsGenerated: number;
  recentArrivals: Array<{
    id: string;
    join: string;
    source: string;
    wilaya: string;
    timestampAr: string;
  }>;
}

interface GeneratedPitchKit {
  modelUsed: string;
  targetUrl: string;
  headlineAr: string;
  whatsappMessageAr: string;
  facebookPostAr: string;
  telegramPostAr: string;
  smsShortAr: string;
  hashtags: string[];
  whatsappShareHref: string;
  telegramShareHref: string;
  facebookShareHref: string;
}

interface UnifiedBenefitCleanseResult {
  executedAtAr: string;
  modelUsed: string;
  aiInsightAr: string;
  googleIndexStatusAr: string;
  botsMatchedCount: number;
  newSellersAndBuyersSnapshot: {
    verifiedStoresCount: number;
    activeBuyerRequestsCount: number;
    googleFeedItemsCount: number;
    clothingPhotosPublishedCount: number;
  };
  cleanseSummary: {
    excessDataPrunedCount: number;
    duplicatePhotosDeletedCount?: number;
    aiErrorsFixedCount?: number;
    freedKbEstimate: number;
    lawViolationsDeletedCount: number;
    sellerBuyerProtectionActionsCount: number;
    detailsAr: string[];
  };
}

interface PlatformLinkAndAcquisitionCardProps {
  onOpenAutoRegisterMerchant?: () => void;
  onOpenVendorPhotoSpace?: () => void;
  onOpenGrowthCenter?: () => void;
  onOpenBuyerCatalogWholesale?: () => void;
  compactHeader?: boolean;
}

const DEFAULT_FALLBACK_SITE_URL = 'https://souq-alanaqadz.com';

export const PlatformLinkAndAcquisitionCard: React.FC<PlatformLinkAndAcquisitionCardProps> = ({
  onOpenAutoRegisterMerchant,
  onOpenVendorPhotoSpace,
  onOpenGrowthCenter,
  onOpenBuyerCatalogWholesale,
  compactHeader = false,
}) => {
  const rawOrigin =
    typeof window !== 'undefined' &&
    window.location.origin &&
    window.location.origin !== 'null' &&
    !window.location.origin.startsWith('file:')
      ? window.location.origin
      : DEFAULT_FALLBACK_SITE_URL;
  const browserOrigin =
    rawOrigin.includes('ais-dev-') || rawOrigin.includes('localhost') || rawOrigin.startsWith('http://127.')
      ? DEFAULT_FALLBACK_SITE_URL
      : rawOrigin;

  const [snapshot, setSnapshot] = useState<PlatformLinkAcquisitionSnapshot>({
    mainUrl: browserOrigin,
    sellerInviteUrl: `${browserOrigin}/?join=seller&source=direct_invite`,
    buyerWholesaleUrl: `${browserOrigin}/?join=buyer&sale=wholesale&source=direct_invite`,
    buyerRetailUrl: `${browserOrigin}/?join=buyer&sale=retail&source=direct_invite`,
    sitemapUrl: `${browserOrigin}/sitemap.xml`,
    robotsUrl: `${browserOrigin}/robots.txt`,
    googleShoppingFeedUrl: `${browserOrigin}/api/google/shopping-feed.json`,
    verifiedStoresCount: 16,
    activeBuyerRequestsCount: 4,
    totalDemandDZD: 548000,
    clothingPhotoShowcasesCount: 8,
    totalLinkVisits: 0,
    sellerInviteVisits: 0,
    buyerInviteVisits: 0,
    kitsGenerated: 0,
    recentArrivals: [],
  });

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Unified AI + Google + Bots + Photo Showcase + Excess Data & Law Purge State
  const [isRunningUnified, setIsRunningUnified] = useState(false);
  const [unifiedResult, setUnifiedResult] = useState<UnifiedBenefitCleanseResult | null>(null);
  const [unifiedError, setUnifiedError] = useState<string | null>(null);

  // AI Recruitment Kit State
  const [targetRole, setTargetRole] = useState<'seller' | 'buyer'>('seller');
  const [selectedWilaya, setSelectedWilaya] = useState<string>(ALGERIAN_WILAYAS[15] || '16 - الجزائر العاصمة');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'men' | 'women' | 'kids'>('all');
  const [selectedSaleType, setSelectedSaleType] = useState<'wholesale' | 'retail'>('wholesale');
  const [isGeneratingKit, setIsGeneratingKit] = useState(false);
  const [generatedKit, setGeneratedKit] = useState<GeneratedPitchKit | null>(null);
  const [kitError, setKitError] = useState<string | null>(null);

  const [seoHealth, setSeoHealth] = useState<{
    totalSitemapUrls: number;
    totalIndexedImages: number;
    shoppingFeedItemsCount: number;
    activeBotsCount: number;
  } | null>(null);

  const [isOptimizingWork, setIsOptimizingWork] = useState(false);
  const [workOptError, setWorkOptError] = useState<string | null>(null);
  const [workOptResult, setWorkOptResult] = useState<{
    executedAtAr: string;
    durationMs: number;
    freedEntries: number;
    matchedRequests: number;
    repairedItems: number;
    deduplicatedMedia: number;
    verifiedStoresCount: number;
    summaryAr: string;
    totalRuns?: number;
    roleOptimizations?: Array<{ role: string; roleLabelAr: string; actionAr: string }>;
  } | null>(null);

  const loadSnapshot = useCallback(async () => {
    try {
      const [res, seoRes] = await Promise.all([
        fetch('/api/platform/site-link-and-acquisition'),
        fetch('/api/google/seo-indexing-health'),
      ]);
      const [data, seoData] = await Promise.all([
        safeReadJsonBody<any>(res),
        safeReadJsonBody<any>(seoRes),
      ]);
      if (data?.success && data.links) {
        setSnapshot({
          mainUrl: data.links.mainUrl || browserOrigin,
          sellerInviteUrl: data.links.sellerInviteUrl || `${browserOrigin}/?join=seller`,
          buyerWholesaleUrl: data.links.buyerWholesaleUrl || `${browserOrigin}/?join=buyer&sale=wholesale`,
          buyerRetailUrl: data.links.buyerRetailUrl || `${browserOrigin}/?join=buyer&sale=retail`,
          sitemapUrl: data.links.sitemapUrl || `${browserOrigin}/sitemap.xml`,
          robotsUrl: data.links.robotsUrl || `${browserOrigin}/robots.txt`,
          googleShoppingFeedUrl: data.links.googleShoppingFeedUrl || `${browserOrigin}/api/google/shopping-feed.json`,
          verifiedStoresCount: Number(data.metrics?.verifiedStoresCount ?? 16),
          activeBuyerRequestsCount: Number(data.metrics?.activeBuyerRequestsCount ?? 4),
          totalDemandDZD: Number(data.metrics?.totalDemandDZD ?? 548000),
          clothingPhotoShowcasesCount: Number(data.metrics?.clothingPhotoShowcasesCount ?? 8),
          totalLinkVisits: Number(data.telemetry?.totalLinkVisits ?? 0),
          sellerInviteVisits: Number(data.telemetry?.sellerInviteVisits ?? 0),
          buyerInviteVisits: Number(data.telemetry?.buyerInviteVisits ?? 0),
          kitsGenerated: Number(data.telemetry?.kitsGenerated ?? 0),
          recentArrivals: Array.isArray(data.telemetry?.recentArrivals) ? data.telemetry.recentArrivals : [],
        });
      }
      if (seoData?.success && seoData.googleSeo) {
        setSeoHealth({
          totalSitemapUrls: Number(seoData.googleSeo.totalSitemapUrls ?? 29),
          totalIndexedImages: Number(seoData.googleSeo.totalIndexedImages ?? 26),
          shoppingFeedItemsCount: Number(seoData.googleSeo.shoppingFeedItemsCount ?? 8),
          activeBotsCount: Number(seoData.aiAndBots?.activeBotsCount ?? 6),
        });
      }
    } catch {
      // Keep local fallback seamlessly
    }
  }, [browserOrigin]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const handleCopyValue = (key: string, textToCopy: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2400);
  };

  const handleNativeShare = async (urlToShare: string, title: string, text: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url: urlToShare });
        setShareFeedback('تمت مشاركة رابط المنصة بنجاح.');
        setTimeout(() => setShareFeedback(null), 3000);
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyValue('native-share', `${text}\n${urlToShare}`);
    setShareFeedback('تم نسخ الرابط والرسالة للمشاركة الفورية في واتساب وفيسبوك وتيليغرام.');
    setTimeout(() => setShareFeedback(null), 3000);
  };

  const handleRunWorkOptimization = async () => {
    setIsOptimizingWork(true);
    setWorkOptError(null);
    try {
      const res = await fetch('/api/platform/optimize-work', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ focusRole: 'all' }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success || !data.optimization) {
        setWorkOptError(data?.error || 'تعذر تنفيذ تحسين العمل الآن.');
        return;
      }
      setWorkOptResult({
        ...data.optimization,
        totalRuns: Number(data.status?.totalRuns ?? 1),
      });
      await loadSnapshot();
    } catch {
      setWorkOptError('تعذر الاتصال بالخادم لتنفيذ تحسين العمل.');
    } finally {
      setIsOptimizingWork(false);
    }
  };

  const handleRunUnifiedBenefitAndCleanse = async () => {
    setIsRunningUnified(true);
    setUnifiedError(null);
    try {
      const res = await fetch('/api/platform/unified-benefit-and-cleanse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusWilaya: selectedWilaya,
          category: selectedCategory,
          saleType: selectedSaleType,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setUnifiedError(data?.error || 'تعذر تنفيذ دورة التنشيط والتطهير الآن.');
        return;
      }
      setUnifiedResult(data.report);
      await loadSnapshot();
      window.dispatchEvent(new CustomEvent('dz_platform_updated_acquired', { detail: data.acquisitionUpdate || {} }));
    } catch {
      setUnifiedError('تعذر الاتصال بالخادم لتنفيذ التنشيط والتطهير.');
    } finally {
      setIsRunningUnified(false);
    }
  };

  const handleGenerateKit = async () => {
    setIsGeneratingKit(true);
    setKitError(null);
    try {
      const res = await fetch('/api/growth/generate-acquisition-kit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole,
          wilaya: selectedWilaya,
          category: selectedCategory,
          saleType: selectedSaleType,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success || !data.kit) {
        setKitError(data?.error || 'تعذر توليد رسالة الاستقطاب الآن.');
        return;
      }
      setGeneratedKit(data.kit);
      void loadSnapshot();
    } catch {
      setKitError('تعذر الاتصال بالخادم لتوليد رسالة الاستقطاب.');
    } finally {
      setIsGeneratingKit(false);
    }
  };

  const linkItems = [
    {
      key: 'main',
      label: 'الرابط الرئيسي للمنصة',
      sub: 'يدعم البحث والفهرسة عبر ڨوڨل في 58 ولاية',
      url: snapshot.mainUrl,
      accent: 'border-stone-300 bg-white',
    },
    {
      key: 'seller',
      label: 'رابط استقطاب بائعي الملابس (قبول أوتوماتيكي)',
      sub: 'يفتح فورياً نافذة تسجيل التاجر/الورشة بالقانون 18-05',
      url: snapshot.sellerInviteUrl,
      accent: 'border-amber-300 bg-amber-50/60',
    },
    {
      key: 'buyer-wholesale',
      label: 'رابط مشتري الملابس بالجملة (كراتين وسيريات)',
      sub: 'يوجه المحلات للكتالوج بأسعار الجملة 1%–1.5% عمولة',
      url: snapshot.buyerWholesaleUrl,
      accent: 'border-emerald-300 bg-emerald-50/50',
    },
    {
      key: 'buyer-retail',
      label: 'رابط مشتري الملابس بالتجزئة (58 ولاية)',
      sub: 'عرض الأزياء الجاهزة بالقطعة ومقاييس السنتيمتر',
      url: snapshot.buyerRetailUrl,
      accent: 'border-blue-200 bg-blue-50/40',
    },
  ];

  return (
    <section
      id="platform-link-acquisition-card"
      dir="rtl"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 scroll-mt-28"
    >
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Header Bar */}
        <div className="bg-stone-900 text-white px-5 sm:px-7 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-800">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-amber-300">
              <span>رابط الموقع الموحد</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span>Gemini 4 Hydrogen + Google + بوتات ذاتية</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span>حذف البيانات الزائدة ومخالفات القانون 18-05/18-07</span>
            </div>
            <h2 className={`${compactHeader ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'} font-black text-white leading-snug`}>
              مركز رابط المنصة وجلب بائعي ومشتري الملابس + نشر الصور وتطهير البيانات
            </h2>
            <p className="text-xs text-stone-300 max-w-3xl leading-relaxed">
              شارك الروابط المباشرة المفهرسة على ڨوڨل لجلب التجار والمشترين، وانشر صور الملابس الموثقة، وشغّل دورة الذكاء الاصطناعي والروبوتات لحذف البيانات الزائدة ومنع أي مخالفة للقانون الجزائري أو إضرار بالبائعين والمشترين.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="optimize-work-btn"
              onClick={handleRunWorkOptimization}
              disabled={isOptimizingWork}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-colors shadow-xs disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gauge className={`w-4 h-4 ${isOptimizingWork ? 'animate-spin' : ''}`} />
              <span>{isOptimizingWork ? 'جارٍ تحسين العمل...' : 'تحسين العمل وتسريع الأداء'}</span>
            </button>
            <button
              type="button"
              onClick={handleRunUnifiedBenefitAndCleanse}
              disabled={isRunningUnified}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black transition-colors shadow-xs disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isRunningUnified ? 'animate-spin' : ''}`} />
              <span>
                {isRunningUnified
                  ? 'جارٍ الفحص الشامل والتطهير...'
                  : 'فحص كلي وإزالة الأخطاء بالـ AI + حذف الصور المتكررة'}
              </span>
            </button>
            {onOpenAutoRegisterMerchant && (
              <button
                type="button"
                onClick={onOpenAutoRegisterMerchant}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-amber-300" />
                <span>انضم كبائع ملابس</span>
              </button>
            )}
            {onOpenVendorPhotoSpace && (
              <button
                type="button"
                onClick={onOpenVendorPhotoSpace}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white border border-stone-700 text-xs font-bold transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-amber-400" />
                <span>نشر صور ملابس</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Telemetry Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-stone-200 bg-stone-50 border-b border-stone-200 text-right">
          <div className="p-3.5 sm:px-5">
            <span className="text-[11px] font-semibold text-stone-500 block">متاجر ملابس موثقة</span>
            <span className="text-base sm:text-lg font-black text-stone-950 tabular-nums">
              {snapshot.verifiedStoresCount.toLocaleString('ar-DZ')} متجر
            </span>
          </div>
          <div className="p-3.5 sm:px-5">
            <span className="text-[11px] font-semibold text-stone-500 block">طلبات مشترين حية</span>
            <span className="text-base sm:text-lg font-black text-emerald-700 tabular-nums">
              {snapshot.activeBuyerRequestsCount.toLocaleString('ar-DZ')} طلب نشط
            </span>
          </div>
          <div className="p-3.5 sm:px-5">
            <span className="text-[11px] font-semibold text-stone-500 block">حزم صور ملابس منشورة</span>
            <span className="text-base sm:text-lg font-black text-amber-700 tabular-nums">
              {snapshot.clothingPhotoShowcasesCount.toLocaleString('ar-DZ')} عرض مصور
            </span>
          </div>
          <div className="p-3.5 sm:px-5">
            <span className="text-[11px] font-semibold text-stone-500 block">زيارات الروابط المشتركة</span>
            <span className="text-base sm:text-lg font-black text-stone-900 tabular-nums">
              {snapshot.totalLinkVisits.toLocaleString('ar-DZ')} زيارة
            </span>
          </div>
          <div className="p-3.5 sm:px-5 col-span-2 md:col-span-1">
            <span className="text-[11px] font-semibold text-stone-500 block">فهرسة ڨوڨل والروبوتات</span>
            <span className="text-xs font-extrabold text-emerald-800 inline-flex items-center gap-1 mt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {seoHealth
                  ? `${seoHealth.shoppingFeedItemsCount} سلع Google · ${seoHealth.totalIndexedImages} صورة · ${seoHealth.activeBotsCount} روبوت`
                  : 'Sitemap + Shopping + 6 روبوت'}
              </span>
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Work Optimization Measured Result */}
          {workOptError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold">
              {workOptError}
            </div>
          )}

          {workOptResult && (
            <div
              data-testid="work-optimization-result"
              className="p-4 sm:p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
                <div className="flex items-center gap-2 text-stone-950 font-black text-xs sm:text-sm">
                  <Gauge className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>نتيجة تحسين العمل وتسريع سير العمليات — {workOptResult.executedAtAr}</span>
                </div>
                <span className="text-[11px] font-bold text-stone-600 tabular-nums">
                  زمن التنفيذ: {workOptResult.durationMs} ms <span aria-hidden="true">·</span> دورات التحسين: {workOptResult.totalRuns ?? 1}
                </span>
              </div>
              <p className="text-xs text-stone-700 font-semibold">{workOptResult.summaryAr}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="bg-white border border-stone-200 rounded-xl p-2.5">
                  <div className="text-[11px] text-stone-500 font-bold">سجلات ذاكرة محررة</div>
                  <div className="text-sm font-black text-stone-950 tabular-nums mt-0.5">{workOptResult.freedEntries}</div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-2.5">
                  <div className="text-[11px] text-stone-500 font-bold">طلبات مشترين مطابقة</div>
                  <div className="text-sm font-black text-emerald-800 tabular-nums mt-0.5">{workOptResult.matchedRequests}</div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-2.5">
                  <div className="text-[11px] text-stone-500 font-bold">عناصر وعمولات مضبوطة</div>
                  <div className="text-sm font-black text-stone-950 tabular-nums mt-0.5">{workOptResult.repairedItems}</div>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-2.5">
                  <div className="text-[11px] text-stone-500 font-bold">صور مكررة محذوفة</div>
                  <div className="text-sm font-black text-amber-800 tabular-nums mt-0.5">{workOptResult.deduplicatedMedia}</div>
                </div>
              </div>
              {Array.isArray(workOptResult.roleOptimizations) && workOptResult.roleOptimizations.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] pt-1">
                  {workOptResult.roleOptimizations.map((ro) => (
                    <div key={ro.role} className="bg-white border border-stone-200 rounded-xl p-2.5 space-y-0.5">
                      <div className="font-black text-stone-950">{ro.roleLabelAr}</div>
                      <div className="text-stone-600 leading-relaxed">{ro.actionAr}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Unified Result Feedback Banner */}
          {unifiedError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold">
              {unifiedError}
            </div>
          )}

          {unifiedResult && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-950 font-black text-xs sm:text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>نتيجة التنشيط الموحد (AI + ڨوڨل + الروبوتات + تطهير البيانات) — {unifiedResult.executedAtAr}</span>
                </div>
                <span className="text-[11px] font-bold text-emerald-800">
                  المحرك: {unifiedResult.modelUsed === 'gemini-4-hydrogen' ? 'Gemini 4 Hydrogen' : 'المنسق الآلي الجزائري'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-white rounded-xl border border-emerald-200 p-3 space-y-1">
                  <div className="font-black text-stone-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>منفعة الذكاء الاصطناعي وڨوڨل</span>
                  </div>
                  <p className="text-stone-700 leading-relaxed">{unifiedResult.aiInsightAr}</p>
                  <p className="text-[11px] font-semibold text-emerald-800">{unifiedResult.googleIndexStatusAr}</p>
                </div>

                <div className="bg-white rounded-xl border border-emerald-200 p-3 space-y-1">
                  <div className="font-black text-stone-900 flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>مطابقة الروبوتات وصور الملابس</span>
                  </div>
                  <p className="text-stone-700 leading-relaxed">
                    طابقت الروبوتات <strong className="text-stone-950">{unifiedResult.botsMatchedCount}</strong> طلب شراء مباشر مع{' '}
                    <strong className="text-stone-950">{unifiedResult.newSellersAndBuyersSnapshot.verifiedStoresCount}</strong> متجر ملابس، وتحديث{' '}
                    <strong className="text-stone-950">{unifiedResult.newSellersAndBuyersSnapshot.clothingPhotosPublishedCount}</strong> عرض صور ملابس وفهرس{' '}
                    <strong className="text-stone-950">{unifiedResult.newSellersAndBuyersSnapshot.googleFeedItemsCount}</strong> سلعة على ڨوڨل.
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-emerald-200 p-3 space-y-1">
                  <div className="font-black text-stone-900 flex items-center gap-1.5">
                    <Trash2 className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                    <span>تطهير الأخطاء والصور المتكررة والبيانات</span>
                  </div>
                  <p className="text-stone-700 leading-relaxed">
                    إزالة <strong className="text-stone-950">{unifiedResult.cleanseSummary.aiErrorsFixedCount ?? 0}</strong> خطأ بالذكاء الاصطناعي، وحذف{' '}
                    <strong className="text-amber-800">{unifiedResult.cleanseSummary.duplicatePhotosDeletedCount ?? 0}</strong> صورة متكررة، وتطهير{' '}
                    <strong className="text-stone-950">{unifiedResult.cleanseSummary.excessDataPrunedCount}</strong> سجل زائد و{' '}
                    <strong className="text-rose-800">{unifiedResult.cleanseSummary.lawViolationsDeletedCount}</strong> مخالفة مع تطبيق{' '}
                    <strong className="text-emerald-800">{unifiedResult.cleanseSummary.sellerBuyerProtectionActionsCount}</strong> حماية للتجار والمشترين.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Shareable Live Site & Deep Links Grid */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-amber-600 shrink-0" />
                <span>روابط المنصة المباشرة لجلب البائعين والمشترين</span>
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-stone-600">
                <a
                  href={sanitizeExternalHttpUrl(snapshot.sitemapUrl) || '/sitemap.xml'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-800 hover:underline"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>خريطة الموقع Sitemap</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span aria-hidden="true" className="text-stone-300">·</span>
                <a
                  href={sanitizeExternalHttpUrl(snapshot.robotsUrl) || '/robots.txt'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-stone-700 hover:underline"
                >
                  <span>ملف Robots.txt</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <span aria-hidden="true" className="text-stone-300">·</span>
                <a
                  href={sanitizeExternalHttpUrl(snapshot.googleShoppingFeedUrl) || '/api/google/shopping-feed.json'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-800 hover:underline"
                >
                  <span>فهرس تسوق ڨوڨل JSON</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {shareFeedback && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                {shareFeedback}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {linkItems.map((item) => {
                const isCopied = copiedKey === item.key;
                const waUrl = `https://wa.me/?text=${encodeURIComponent(`${item.label}\n${item.url}`)}`;
                const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(item.url)}&text=${encodeURIComponent(item.label)}`;
                const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(item.url)}`;
                return (
                  <div key={item.key} className={`rounded-xl border p-3.5 space-y-2 ${item.accent}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-black text-stone-900">{item.label}</div>
                        <div className="text-[11px] text-stone-600">{item.sub}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleNativeShare(item.url, item.label, `${item.label} — الأناقة للملابس`)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-200 hover:border-stone-400 text-[11px] font-bold text-stone-800 shrink-0 cursor-pointer"
                      >
                        <Share2 className="w-3 h-3 text-emerald-700" />
                        <span>مشاركة</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-lg px-2.5 py-1.5">
                      <code
                        dir="ltr"
                        className="text-[11px] font-mono text-stone-800 truncate flex-1 text-left select-all"
                      >
                        {item.url}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyValue(item.key, item.url)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-700 text-white'
                            : 'bg-stone-900 hover:bg-stone-800 text-white'
                        }`}
                      >
                        {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{isCopied ? 'تم النسخ' : 'نسخ'}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] font-bold">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>واتساب</span>
                      </a>
                      <a
                        href={tgUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-700 hover:bg-sky-800 text-white"
                      >
                        <Send className="w-3 h-3" />
                        <span>تيليغرام</span>
                      </a>
                      <a
                        href={fbUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white"
                      >
                        <Globe className="w-3 h-3" />
                        <span>فيسبوك</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Recruitment Pitch Generator + Action Links */}
          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>مولّد حملات استقطاب بائعي ومشتري الملابس عبر الذكاء الاصطناعي (Gemini 4 Hydrogen)</span>
                </h3>
                <p className="text-[11px] text-stone-600 mt-0.5">
                  ينشئ رسائل دعوة جزائرية مخصصة بالرابط العميق للولاية والفئة (جملة أو تجزئة) جاهزة للنشر في مجموعات التجار والمشترين.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onOpenBuyerCatalogWholesale && (
                  <button
                    type="button"
                    onClick={onOpenBuyerCatalogWholesale}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 text-xs font-bold text-stone-800 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
                    <span>تصفح طلبات الجملة</span>
                  </button>
                )}
                {onOpenGrowthCenter && (
                  <button
                    type="button"
                    onClick={onOpenGrowthCenter}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-xs font-bold text-white cursor-pointer"
                  >
                    <span>فتح مركز النمو الكامل</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">الجمهور المستهدف</label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value === 'buyer' ? 'buyer' : 'seller')}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-900"
                >
                  <option value="seller">بائعو وورشات الملابس</option>
                  <option value="buyer">مشترو وتجار الألبسة</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-amber-600" />
                  <span>الولاية (58 ولاية)</span>
                </label>
                <select
                  value={selectedWilaya}
                  onChange={(e) => setSelectedWilaya(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-900"
                >
                  {ALGERIAN_WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">فئة الملابس</label>
                <select
                  value={selectedCategory}
                  onChange={(e) =>
                    setSelectedCategory(
                      e.target.value === 'men' || e.target.value === 'women' || e.target.value === 'kids'
                        ? e.target.value
                        : 'all'
                    )
                  }
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-900"
                >
                  <option value="all">جميع الملابس</option>
                  <option value="men">ملابس رجالية</option>
                  <option value="women">ملابس نسائية</option>
                  <option value="kids">ملابس أطفال</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">نوع البيع</label>
                <select
                  value={selectedSaleType}
                  onChange={(e) => setSelectedSaleType(e.target.value === 'retail' ? 'retail' : 'wholesale')}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-900"
                >
                  <option value="wholesale">جملة (سيريات 1%–1.5%)</option>
                  <option value="retail">تجزئة (بالقطعة 3%)</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleGenerateKit}
                  disabled={isGeneratingKit}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isGeneratingKit ? 'animate-spin' : ''}`} />
                  <span>{isGeneratingKit ? 'جارٍ التوليد...' : 'توليد حملة استقطاب بالرابط'}</span>
                </button>
              </div>
            </div>

            {kitError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {kitError}
              </div>
            )}

            {generatedKit && (
              <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                  <div className="text-xs font-black text-stone-950">{generatedKit.headlineAr}</div>
                  <code dir="ltr" className="text-[11px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                    {generatedKit.targetUrl}
                  </code>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="border border-stone-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-800">رسالة واتساب وتيليغرام جاهزة</span>
                      <button
                        type="button"
                        onClick={() => handleCopyValue('wa-kit', generatedKit.whatsappMessageAr)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-700 hover:text-stone-950 cursor-pointer"
                      >
                        {copiedKey === 'wa-kit' ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'wa-kit' ? 'تم النسخ' : 'نسخ النص'}</span>
                      </button>
                    </div>
                    <p className="text-stone-700 whitespace-pre-line leading-relaxed text-[11px]">
                      {generatedKit.whatsappMessageAr}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={sanitizeExternalHttpUrl(generatedKit.whatsappShareHref) || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-bold"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>إرسال في واتساب</span>
                      </a>
                      <a
                        href={sanitizeExternalHttpUrl(generatedKit.telegramShareHref) || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-700 text-white text-[11px] font-bold"
                      >
                        <Send className="w-3 h-3" />
                        <span>نشر في تيليغرام</span>
                      </a>
                    </div>
                  </div>

                  <div className="border border-stone-200 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-800">منشور مجموعات فيسبوك التجارية</span>
                      <button
                        type="button"
                        onClick={() => handleCopyValue('fb-kit', generatedKit.facebookPostAr)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-700 hover:text-stone-950 cursor-pointer"
                      >
                        {copiedKey === 'fb-kit' ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'fb-kit' ? 'تم النسخ' : 'نسخ المنشور'}</span>
                      </button>
                    </div>
                    <p className="text-stone-700 whitespace-pre-line leading-relaxed text-[11px]">
                      {generatedKit.facebookPostAr}
                    </p>
                    <div className="text-[11px] text-stone-500 font-semibold">
                      {generatedKit.hashtags.join(' ')}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
