import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Cpu,
  Factory,
  Handshake,
  RefreshCw,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import { safeReadJsonBody } from '../utils/safeFetchJson';

export type PerpetualSegmentFocus =
  | 'all'
  | 'merchants'
  | 'workshops'
  | 'artisans'
  | 'buyers'
  | 'partners';

interface PublicStorePreview {
  vendorId: string;
  storeName: string;
  wilaya: string;
  specialty: string;
  merchantType: 'merchant' | 'workshop' | 'artisan';
}

interface BotReviewMatrixEntry {
  botId: string;
  roleAr: string;
  reviewDomainAr: string;
  status: 'active_reviewing' | 'paused';
  controlMode: string;
  tasksCompleted: number;
  benefitGeneratedDZD: number;
  lastActionSummary: string;
  lastCheckedAt: string;
  repairedInLastPass: number;
}

interface AiBotReviewLogItem {
  reviewId: string;
  timestampAr: string;
  focusSegment: PerpetualSegmentFocus;
  wilayaFocus: string;
  aiModelUsed: string;
  aiEngineStatus: 'live_gemini' | 'statutory_rule_engine';
  botsStimulatedCount: number;
  checksExecutedCount: number;
  errorsRepairedCount: number;
  matchedRfqsCount: number;
  mutualBenefitAddedDZD: number;
  aiErrorReviewSummaryAr: string;
  mutualGrowthStrategyAr: string;
  nextBotDirectiveAr: string;
  partnerSynergyTipAr: string;
}

export interface PerpetualEcosystemSnapshot {
  success: boolean;
  cyclesCompleted: number;
  lastStimulatedAr: string;
  cumulativeMutualBenefitDZD: number;
  totalAiBotChecksExecuted: number;
  totalErrorsAutoPreventedOrRepaired: number;
  segments: {
    merchants: {
      count: number;
      nationalNetworkReach: number;
      commissionTerms: string;
      sampleStores: PublicStorePreview[];
    };
    workshops: {
      count: number;
      monthlyCapacityPieces: number;
      cmPrecisionRate: string;
      sampleStores: PublicStorePreview[];
    };
    artisans: {
      count: number;
      ipShieldBasis: string;
      heritageSpecialties: string;
      sampleStores: PublicStorePreview[];
    };
    buyers: {
      activeRfqsCount: number;
      totalDemandDZD: number;
      totalOffersSubmitted: number;
      coveredWilayasCount: number;
    };
    partners: {
      activePartnersCount: number;
      partnerNames: string[];
      merchantNetShareRange: string;
      buyerDirectSavingsDZD: number;
      merchantExtraMarginDZD: number;
      zeroPlatformLiabilityDZD: number;
    };
  };
  botReviewMatrix: BotReviewMatrixEntry[];
  latestReview: AiBotReviewLogItem | null;
  reviewHistory: AiBotReviewLogItem[];
  dailySelfHealScore: number;
  statutoryCharter: string;
}

interface GrowthPerpetualAiBotHubProps {
  onQuickRegisterRole?: (role: 'merchant' | 'workshop' | 'artisan' | 'buyer') => void;
  onQuickAddBuyerRequest?: () => void;
  onOpenDedicatedStore?: (vendorId: string) => void;
  onExternalSync?: (payload: {
    summary?: any;
    buyerRequests?: any[];
    pulses?: any[];
  }) => void;
}

const SEGMENT_LABELS: Record<PerpetualSegmentFocus, string> = {
  all: 'تنمية شاملة (كل الأطراف والشركاء)',
  merchants: 'التجار (جملة وتجزئة)',
  workshops: 'ورشات الخياطة والمصانع',
  artisans: 'المنتجون الحرفيون (بطاقة الحرفي)',
  buyers: 'المشترون والمحلات (58 ولاية)',
  partners: 'الشركاء والعوائد المتبادلة',
};

export const GrowthPerpetualAiBotHub: React.FC<GrowthPerpetualAiBotHubProps> = ({
  onQuickRegisterRole,
  onQuickAddBuyerRequest,
  onOpenDedicatedStore,
  onExternalSync,
}) => {
  const [ecosystem, setEcosystem] = useState<PerpetualEcosystemSnapshot | null>(null);
  const [focusSegment, setFocusSegment] = useState<PerpetualSegmentFocus>('all');
  const [wilayaFocus, setWilayaFocus] = useState<string>('كافة الـ 58 ولاية جزائرية');
  const [errorReviewPrompt, setErrorReviewPrompt] = useState<string>('');
  const [isStimulating, setIsStimulating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const loadEcosystem = useCallback(async () => {
    try {
      const res = await fetch('/api/growth/perpetual-ecosystem');
      const data = await safeReadJsonBody<PerpetualEcosystemSnapshot>(res);
      if (data?.success) {
        setEcosystem(data);
      }
    } catch {
      // keep silent offline fallback until stimulated
    }
  }, []);

  useEffect(() => {
    void loadEcosystem();

    const handleWsCycle = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (detail?.ecosystem?.success) {
        setEcosystem(detail.ecosystem);
      }
    };

    const handleGenericRefresh = () => {
      void loadEcosystem();
    };

    window.addEventListener('dz_perpetual_growth_updated', handleWsCycle);
    window.addEventListener('dz_merchant_store_registered', handleGenericRefresh);
    window.addEventListener('dz_buyer_rfq_updated', handleGenericRefresh);
    window.addEventListener('dz_platform_updated_acquired', handleGenericRefresh);

    return () => {
      window.removeEventListener('dz_perpetual_growth_updated', handleWsCycle);
      window.removeEventListener('dz_merchant_store_registered', handleGenericRefresh);
      window.removeEventListener('dz_buyer_rfq_updated', handleGenericRefresh);
      window.removeEventListener('dz_platform_updated_acquired', handleGenericRefresh);
    };
  }, [loadEcosystem]);

  const handleStimulateGrowthAndReview = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsStimulating(true);
    setErrorBanner(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/growth/perpetual-expand-and-stimulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusSegment,
          wilayaFocus,
          errorReviewPrompt: errorReviewPrompt.trim() || undefined,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setErrorBanner(data?.error || 'تعذر تنفيذ دورة التنمية والمراجعة الآن.');
        return;
      }

      if (data.ecosystem?.success) {
        setEcosystem(data.ecosystem);
      }
      if (onExternalSync) {
        onExternalSync({
          summary: data.summary,
          buyerRequests: data.buyerRequests,
          pulses: data.pulses,
        });
      }
      const review: AiBotReviewLogItem | undefined = data.latestReview;
      setStatusMessage(
        review
          ? `اكتملت الدورة #${data.ecosystem?.cyclesCompleted ?? ''}: تحفيز ${review.botsStimulatedCount} روبوتات وفحص ${review.checksExecutedCount} نقطة، وإضافة منفعة متبادلة +${review.mutualBenefitAddedDZD.toLocaleString('ar-DZ')} د.ج.`
          : 'تم تنشيط التنمية الدائمة ومراجعة الأخطاء بالذكاء الاصطناعي والروبوتات بنجاح.'
      );
      if (errorReviewPrompt.trim()) {
        setErrorReviewPrompt('');
      }
    } catch {
      setErrorBanner('تعذر الاتصال بالخادم لتنفيذ مراجعة الأخطاء والتنمية.');
    } finally {
      setIsStimulating(false);
    }
  };

  const latestReview = ecosystem?.latestReview || null;
  const merchantsCount = ecosystem?.segments.merchants.count ?? 5;
  const workshopsCount = ecosystem?.segments.workshops.count ?? 2;
  const artisansCount = ecosystem?.segments.artisans.count ?? 1;
  const buyersRfqsCount = ecosystem?.segments.buyers.activeRfqsCount ?? 4;
  const partnersCount = ecosystem?.segments.partners.activePartnersCount ?? 8;

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Unified Command & AI/Bot Error-Review Stimulus Header */}
      <div className="bg-stone-900 text-white rounded-2xl p-6 sm:p-7 border border-stone-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 border-b border-stone-800 pb-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-300">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>محرك التنمية المستدامة والمراجعة الدائمة للأخطاء</span>
              <span className="text-stone-500" aria-hidden="true">·</span>
              <span className="font-mono text-stone-300 tabular-nums">
                الدورات: {ecosystem?.cyclesCompleted ?? 1}
              </span>
              <span className="text-stone-500" aria-hidden="true">·</span>
              <span className="font-mono text-emerald-300 tabular-nums">
                الفحوصات: {ecosystem?.totalAiBotChecksExecuted ?? 186}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              توسيع التجار والورشات والحرفيين والمشترين مع الشركاء + تحفيز AI والروبوتات
            </h2>
            <p className="text-xs text-stone-300 max-w-3xl leading-relaxed">
              المنصة لا تحظر التجار المرخصين وطنياً بل ترحب بهم وتدعم نموهم عبر الـ 58 ولاية؛ تنمية مستمرة لقطاع الألبسة والنسيج بالدينار الجزائري تضمن عوائد متبادلة لجميع الشركاء (صافي التاجر 97%–99% و0 د.ج مسؤولية)، مع تحفيز دوري للذكاء الاصطناعي والروبوتات الـ 6 لمراجعة الأخطاء البرمجية والتشغيلية والقانونية تلقائياً.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleStimulateGrowthAndReview()}
            disabled={isStimulating}
            className="px-5 py-3.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isStimulating ? 'animate-spin' : ''}`} />
            <span>
              {isStimulating
                ? 'جارٍ التحفيز ومراجعة الأخطاء...'
                : 'تحفيز التنمية الدائمة ومراجعة الأخطاء AI والروبوتات'}
            </span>
          </button>
        </div>

        {/* Stimulus Targeting Controls */}
        <form
          onSubmit={(e) => void handleStimulateGrowthAndReview(e)}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-end"
        >
          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="perpetual-segment-select" className="block font-bold text-stone-300">
              محور التوسيع والنمو المستهدف:
            </label>
            <select
              id="perpetual-segment-select"
              value={focusSegment}
              onChange={(e) => setFocusSegment(e.target.value as PerpetualSegmentFocus)}
              className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white focus:outline-none focus:border-amber-400"
            >
              {(Object.keys(SEGMENT_LABELS) as PerpetualSegmentFocus[]).map((key) => (
                <option key={key} value={key}>
                  {SEGMENT_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="perpetual-wilaya-select" className="block font-bold text-stone-300">
              القطب / الولاية (58 ولاية):
            </label>
            <select
              id="perpetual-wilaya-select"
              value={wilayaFocus}
              onChange={(e) => setWilayaFocus(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white focus:outline-none focus:border-amber-400"
            >
              <option value="كافة الـ 58 ولاية جزائرية">كافة الـ 58 ولاية جزائرية</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="perpetual-review-directive" className="block font-bold text-stone-300">
              توجيه مخصص لفحص الأخطاء أو تنمية قطاع (اختياري):
            </label>
            <input
              id="perpetual-review-directive"
              type="text"
              value={errorReviewPrompt}
              onChange={(e) => setErrorReviewPrompt(e.target.value)}
              placeholder="مثال: مراجعة مقاسات cm لورشات القفطان أو تسريع ربط مشترين جدد..."
              className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white placeholder:text-stone-400 focus:outline-none focus:border-amber-400"
            />
          </div>
        </form>

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-700 text-emerald-100 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorBanner && (
          <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-700 text-rose-100 text-xs font-bold">
            {errorBanner}
          </div>
        )}
      </div>

      {/* 5-Segment Ecosystem Expansion Cards (Merchants, Workshops, Artisans, Buyers, Partners) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* 1. Merchants */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-stone-700">
              <span className="flex items-center gap-1.5">
                <Store className="w-4 h-4 text-amber-700" />
                <span>التجار والأسواق</span>
              </span>
              <span className="font-mono text-stone-500 tabular-nums">{merchantsCount} موثق</span>
            </div>
            <div className="text-xl font-black text-stone-950 font-mono tabular-nums">
              {(ecosystem?.segments.merchants.nationalNetworkReach ?? 1455).toLocaleString('ar-DZ')}
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              تجار جملة وتجزئة بعمولة 1%–1.5% جملة و3% تجزئة مع 0% انطلاقة.
            </p>
          </div>
          {onQuickRegisterRole && (
            <button
              type="button"
              onClick={() => onQuickRegisterRole('merchant')}
              className="w-full py-2 px-3 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>استقطاب وتسجيل تاجر</span>
            </button>
          )}
        </div>

        {/* 2. Tailoring Workshops */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-stone-700">
              <span className="flex items-center gap-1.5">
                <Factory className="w-4 h-4 text-emerald-700" />
                <span>ورشات الخياطة</span>
              </span>
              <span className="font-mono text-emerald-800 tabular-nums">{workshopsCount} ورشة</span>
            </div>
            <div className="text-xl font-black text-stone-950 font-mono tabular-nums">
              {(ecosystem?.segments.workshops.monthlyCapacityPieces ?? 29000).toLocaleString('ar-DZ')} ق/ش
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              {ecosystem?.segments.workshops.cmPrecisionRate ?? '99.4% التزام بالسنتيمتر'} وتفصيل مباشر للـ 58 ولاية.
            </p>
          </div>
          {onQuickRegisterRole && (
            <button
              type="button"
              onClick={() => onQuickRegisterRole('workshop')}
              className="w-full py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>تسجيل ورشة خياطة</span>
            </button>
          )}
        </div>

        {/* 3. Artisanal Producers / Craftsmen */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-stone-700">
              <span className="flex items-center gap-1.5">
                <Scissors className="w-4 h-4 text-amber-800" />
                <span>المنتجون الحرفيون</span>
              </span>
              <span className="font-mono text-amber-900 tabular-nums">{artisansCount} حرفي</span>
            </div>
            <div className="text-sm font-black text-stone-950 leading-snug">
              كاراكو · قفطان · قندورة · برنوس
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              توثيق ببطاقة الحرفي وحماية تصاميم INAPI (الأمران 03-05 و 03-07).
            </p>
          </div>
          {onQuickRegisterRole && (
            <button
              type="button"
              onClick={() => onQuickRegisterRole('artisan')}
              className="w-full py-2 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>تسجيل منتج حرفي</span>
            </button>
          )}
        </div>

        {/* 4. Buyers & Retail Shops */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-stone-700">
              <span className="flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-stone-900" />
                <span>المشترون والمحلات</span>
              </span>
              <span className="font-mono text-stone-600 tabular-nums">{buyersRfqsCount} طلب حي</span>
            </div>
            <div className="text-xl font-black text-stone-950 font-mono tabular-nums">
              {(ecosystem?.segments.buyers.totalDemandDZD ?? 548000).toLocaleString('ar-DZ')} د.ج
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              ربط مباشر بأقرب ورشة وحرفي مع حق المعاينة الحضورية عند الاستلام.
            </p>
          </div>
          {onQuickAddBuyerRequest && (
            <button
              type="button"
              onClick={onQuickAddBuyerRequest}
              className="w-full py-2 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
              <span>نشر طلب شراء جديد</span>
            </button>
          )}
        </div>

        {/* 5. Partners & Mutual Benefit */}
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
              <span className="flex items-center gap-1.5">
                <Handshake className="w-4 h-4 text-emerald-700" />
                <span>الشركاء والعوائد</span>
              </span>
              <span className="font-mono text-emerald-800 tabular-nums">{partnersCount} شركاء</span>
            </div>
            <div className="text-xl font-black text-emerald-950 font-mono tabular-nums">
              +{(ecosystem?.cumulativeMutualBenefitDZD ?? 2480000).toLocaleString('ar-DZ')} د.ج
            </div>
            <p className="text-[11px] text-emerald-900 leading-relaxed">
              صافي للتاجر {ecosystem?.segments.partners.merchantNetShareRange ?? '97% - 99%'} · وفر للمشتري · 0 د.ج مسؤولية.
            </p>
          </div>
          <div className="text-[10px] font-bold text-emerald-900 border-t border-emerald-200/80 pt-2 truncate">
            بريدي موب · ياليدين · زاد آر · CNRC · Google
          </div>
        </div>
      </div>

      {/* Quick Store Directory Shortcuts for Workshops & Artisans */}
      {(ecosystem?.segments.workshops.sampleStores?.length || ecosystem?.segments.artisans.sampleStores?.length) && (
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="font-bold text-stone-800 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>ورشات خياطة ومنتجون حرفيون موثقون (حماية 18-07 مفعّلة):</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              ...(ecosystem?.segments.workshops.sampleStores || []),
              ...(ecosystem?.segments.artisans.sampleStores || []),
            ]
              .slice(0, 5)
              .map((st) => (
                <button
                  key={st.vendorId}
                  type="button"
                  onClick={() => onOpenDedicatedStore && onOpenDedicatedStore(st.vendorId)}
                  className="px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-900 font-bold text-[11px] transition-colors cursor-pointer"
                >
                  {st.storeName} · <span className="text-stone-500">{st.wilaya}</span>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* AI Audit Synthesis + 6-Bot Continuous Error Review Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: AI Synthesis & Strategy */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-stone-900" />
              <div>
                <h3 className="text-sm font-black text-stone-950">
                  تقرير مراجعة الأخطاء والنمو الذكي
                </h3>
                <span className="text-[11px] text-stone-500 font-mono">
                  {latestReview?.aiEngineStatus === 'live_gemini'
                    ? 'Gemini 4 Hydrogen (متصل)'
                    : 'محرك القواعد الجزائري 18-05'}
                  {' · '}
                  {latestReview?.timestampAr || ecosystem?.lastStimulatedAr || 'الآن'}
                </span>
              </div>
            </div>
            <div className="text-left font-mono text-xs font-black text-emerald-800 tabular-nums">
              صحة {ecosystem?.dailySelfHealScore ?? 100}%
            </div>
          </div>

          {latestReview && (
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                <span className="text-[10px] font-bold text-stone-500 block">
                  نتيجة فحص الأخطاء ({latestReview.checksExecutedCount} نقطة · {latestReview.errorsRepairedCount} إصلاح):
                </span>
                <p className="text-stone-900 leading-relaxed font-medium">
                  {latestReview.aiErrorReviewSummaryAr}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                <span className="text-[10px] font-bold text-emerald-900 block">
                  خطة توسيع التجار والورشات والحرفيين والمشترين:
                </span>
                <p className="text-emerald-950 leading-relaxed font-medium">
                  {latestReview.mutualGrowthStrategyAr}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                <span className="text-[10px] font-bold text-amber-900 block">
                  توجيه الروبوتات القادم وتكامل الشركاء:
                </span>
                <p className="text-stone-900 leading-relaxed">
                  {latestReview.nextBotDirectiveAr}
                </p>
                <p className="text-[11px] text-stone-700 pt-1 border-t border-amber-200/70">
                  {latestReview.partnerSynergyTipAr}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-stone-600 pt-1 border-t border-stone-100">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{ecosystem?.statutoryCharter || 'امتثال كامل للقانون 18-05 و 18-07 و 09-03'}</span>
          </div>
        </div>

        {/* Right: 6-Bot Continuous Error Review Matrix */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-emerald-700" />
              <div>
                <h3 className="text-sm font-black text-stone-950">
                  أسطول الروبوتات الـ 6 للمراجعة المستمرة للأخطاء وتنمية العوائد
                </h3>
                <p className="text-[11px] text-stone-500">
                  مراقبة متواصلة لحدود العمولات، مقاسات cm، الشحن عبر 58 ولاية، وخصوصية 18-07
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] font-bold text-stone-700 tabular-nums">
              {ecosystem?.totalErrorsAutoPreventedOrRepaired ?? 14} منع/إصلاح
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {(ecosystem?.botReviewMatrix || []).map((bot) => (
              <div
                key={bot.botId}
                className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-stone-950 text-[11px] line-clamp-1">
                    {bot.roleAr}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-emerald-800 shrink-0 tabular-nums">
                    {bot.status === 'paused' ? 'متوقف' : 'نشط'} · {bot.tasksCompleted} مهمة
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed line-clamp-2">
                  {bot.lastActionSummary}
                </p>
                <div className="flex items-center justify-between text-[10px] text-stone-500 pt-1 border-t border-stone-200/70 font-mono tabular-nums">
                  <span>{bot.botId}</span>
                  <span className="text-emerald-800 font-bold">
                    +{bot.benefitGeneratedDZD.toLocaleString('ar-DZ')} د.ج
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
