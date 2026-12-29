import React, { useEffect, useState } from 'react';
import {
  Zap,
  TrendingUp,
  Cpu,
  CheckCircle2,
  RefreshCw,
  ArrowUpLeft,
  ShieldCheck,
  Sparkles,
  Globe,
  Bot,
  Scale,
  Layers,
  Coins,
  Radio,
} from 'lucide-react';
import {
  fetchPlatformActivationBenefitAiStatus,
  runPlatformActivationBenefitAndAiHeal,
  fetchUninterruptedTriEngineStatus,
  runUninterruptedTriEngineCycle,
  PlatformActivationBenefitAiReport,
  PlatformActivationBenefitAiStatus,
  UninterruptedTriEngineSnapshot,
} from '../utils/runtimeAutoHealer';
import { getCurrentAlgerianSeasonalSnapshot, SEASONAL_MODE_EVENT } from '../utils/seasonalEngine';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface PlatformActivationBenefitAiStripProps {
  onOpenDailyUtility?: () => void;
  onOpenAiAuditor?: () => void;
  onOpenGoogle247?: () => void;
  onOpenBotControl?: () => void;
  onOpenCoordinatedFetch?: () => void;
  onOpenStreamCoordination?: () => void;
  onOpenHostartsDomain?: () => void;
}

const QUICK_WILAYAS = [
  '16 - الجزائر العاصمة',
  '19 - سطيف (سوق العلمة)',
  '31 - وهران',
  '09 - البليدة',
  '25 - قسنطينة',
  '04 - أم البواقي (عين فكرون)',
];

export const PlatformActivationBenefitAiStrip: React.FC<PlatformActivationBenefitAiStripProps> = ({
  onOpenDailyUtility,
  onOpenAiAuditor,
  onOpenGoogle247,
  onOpenBotControl,
  onOpenCoordinatedFetch,
  onOpenStreamCoordination,
  onOpenHostartsDomain,
}) => {
  const [status, setStatus] = useState<PlatformActivationBenefitAiStatus | null>(null);
  const [triEngine, setTriEngine] = useState<UninterruptedTriEngineSnapshot | null>(null);
  const [lastRun, setLastRun] = useState<PlatformActivationBenefitAiReport | null>(null);
  const [selectedWilaya, setSelectedWilaya] = useState<string>(QUICK_WILAYAS[0]);
  const [errorProbe, setErrorProbe] = useState<string>('');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [seasonalSnap, setSeasonalSnap] = useState(() => getCurrentAlgerianSeasonalSnapshot());
  const [sampleOrderDZD, setSampleOrderDZD] = useState<number>(45000);
  const [sampleSaleMode, setSampleSaleMode] = useState<'wholesale' | 'retail'>('wholesale');
  const [isOptimizingBenefit, setIsOptimizingBenefit] = useState<boolean>(false);
  const [benefitOptimization, setBenefitOptimization] = useState<{
    totalMutualBenefitDZD: number;
    merchantNetDZD: number;
    merchantNetPercent: number;
    pooledShippingSavingsDZD: number;
    middlemanSavingsDZD: number;
    buyerBenefitAr: string;
    merchantBenefitAr: string;
    platformSynergyAr: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchPlatformActivationBenefitAiStatus().then((snap) => {
      if (!cancelled && snap) setStatus(snap);
    });
    fetchUninterruptedTriEngineStatus().then((tri) => {
      if (!cancelled && tri) setTriEngine(tri);
    });

    const handleSync = (evt: Event) => {
      const detail = (evt as CustomEvent).detail as PlatformActivationBenefitAiReport | undefined;
      if (detail?.success && detail.telemetry) {
        setStatus(detail);
        if (detail.report) setLastRun(detail);
      } else {
        fetchPlatformActivationBenefitAiStatus().then((snap) => {
          if (!cancelled && snap) setStatus(snap);
        });
      }
    };

    const handleTriPulse = (evt: Event) => {
      const detail = (evt as CustomEvent).detail as { triEngine?: UninterruptedTriEngineSnapshot } | undefined;
      if (!cancelled && detail?.triEngine?.success) {
        setTriEngine(detail.triEngine);
      }
    };

    const handleSeasonChange = () => {
      if (!cancelled) setSeasonalSnap(getCurrentAlgerianSeasonalSnapshot());
    };

    window.addEventListener('dz_platform_activated_benefit', handleSync);
    window.addEventListener('dz_runtime_error_healed', handleSync);
    window.addEventListener('dz_tri_engine_live_pulse', handleTriPulse);
    window.addEventListener(SEASONAL_MODE_EVENT, handleSeasonChange);
    return () => {
      cancelled = true;
      window.removeEventListener('dz_platform_activated_benefit', handleSync);
      window.removeEventListener('dz_runtime_error_healed', handleSync);
      window.removeEventListener('dz_tri_engine_live_pulse', handleTriPulse);
      window.removeEventListener(SEASONAL_MODE_EVENT, handleSeasonChange);
    };
  }, []);

  const handleRunCycle = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsRunning(true);
    try {
      const [result, triResult] = await Promise.all([
        runPlatformActivationBenefitAndAiHeal({
          focusWilaya: selectedWilaya,
          targetErrorNote: errorProbe || undefined,
        }),
        runUninterruptedTriEngineCycle({
          focusArea: 'all',
          customGoal: errorProbe || selectedWilaya,
        }),
      ]);
      setStatus(result);
      setLastRun(result);
      if (triResult?.success) setTriEngine(triResult);
      if (errorProbe.trim()) setErrorProbe('');
    } finally {
      setIsRunning(false);
    }
  };

  const handleOptimizeMutualBenefit = async () => {
    setIsOptimizingBenefit(true);
    try {
      const res = await fetch('/api/platform/optimize-mutual-benefit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusWilaya: selectedWilaya,
          orderValueDZD: sampleOrderDZD,
          saleType: sampleSaleMode,
        }),
      });
      const data = await safeReadJsonBody<{
        success?: boolean;
        telemetry?: { mutualSurplusGeneratedDZD: number };
        optimization?: {
          totalMutualBenefitDZD: number;
          merchantNetDZD: number;
          merchantNetPercent: number;
          pooledShippingSavingsDZD: number;
          middlemanSavingsDZD: number;
          buyerBenefitAr: string;
          merchantBenefitAr: string;
          platformSynergyAr: string;
        };
      }>(res);
      if (res.ok && data?.success && data.optimization) {
        setBenefitOptimization(data.optimization);
        if (typeof data.telemetry?.mutualSurplusGeneratedDZD === 'number' && status) {
          setStatus({
            ...status,
            telemetry: {
              ...status.telemetry,
              mutualSurplusGeneratedDZD: data.telemetry.mutualSurplusGeneratedDZD,
            },
          });
        }
        window.dispatchEvent(new CustomEvent('dz_platform_activated_benefit'));
      }
    } finally {
      setIsOptimizingBenefit(false);
    }
  };

  const safeSampleOrder = Number.isFinite(sampleOrderDZD) && sampleOrderDZD >= 2000 ? sampleOrderDZD : 45000;
  const previewCommRate = sampleSaleMode === 'wholesale' ? 0.015 : 0.03;
  const previewMerchantNet = Math.round(safeSampleOrder * (1 - previewCommRate));
  const previewBuyerSavings =
    Math.round(safeSampleOrder * (sampleSaleMode === 'wholesale' ? 0.14 : 0.09)) +
    Math.max(225, Math.round(safeSampleOrder * 0.012));

  const activeReport = lastRun?.report || status?.lastReport;

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3 mb-4"
      dir="rtl"
      aria-label="مركز تنشيط المنصة وجلب المنفعة وإصلاح الأخطاء بالذكاء الاصطناعي"
    >
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
        {/* Header & Primary Action */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-500">
              <span className="inline-flex items-center gap-1.5 text-emerald-800">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>محرك التشغيل الشامل 3 في 1</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-stone-700">
                الدورات: {status?.cyclesRun ?? 1}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-stone-700">
                سقف العمولة 1%–3% · 0 د.ج مسؤولية على المنصة
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-stone-950">
              تنشيط المنصة وجلب المنفعة المشتركة وإصلاح الأخطاء بالذكاء الاصطناعي
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed max-w-3xl">
              دورة موحدة ترفع جاهزية المتاجر والـ 58 ولاية، وتولّد وفراً مباشراً للمشترين والتجار بالدينار، وتفحص الأخطاء وتصلحها فورياً عبر Gemini 4 Hydrogen والقانون الجزائري 18-05.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenCoordinatedFetch && (
              <button
                type="button"
                data-testid="strip-open-coordinated-fetch-btn"
                onClick={onOpenCoordinatedFetch}
                className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-stone-900" />
                <span>جلب جديد منسق (ڨوڨل + شركاء + AI)</span>
              </button>
            )}
            {onOpenStreamCoordination && (
              <button
                type="button"
                data-testid="strip-open-stream-coordination-btn"
                onClick={onOpenStreamCoordination}
                className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-950 border border-sky-200 font-black text-xs rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Radio className="w-4 h-4 text-sky-700" />
                <span>تنسيق منصة Stream</span>
              </button>
            )}
            {onOpenHostartsDomain && (
              <button
                type="button"
                data-testid="strip-open-hostarts-domain-btn"
                onClick={onOpenHostartsDomain}
                className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border border-emerald-200 font-black text-xs rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-4 h-4 text-emerald-700" />
                <span>تسهيل نطاق souq-alanaqadz.com (Hostarts)</span>
              </button>
            )}
            {onOpenBotControl && (
              <button
                type="button"
                onClick={onOpenBotControl}
                className="px-4 py-2.5 bg-sky-700 hover:bg-sky-600 text-white font-black text-xs rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Bot className="w-4 h-4 text-amber-300" />
                <span>تحكم بالروبوتات (شتاء الأولاد والكبار) ❄️</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleRunCycle()}
              disabled={isRunning}
              className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
              <span>
                {isRunning
                  ? 'جارٍ التنشيط وجلب المنفعة والإصلاح...'
                  : 'تنشيط المنصة وجلب منفعة وإصلاح الأخطاء AI'}
              </span>
            </button>
          </div>
        </div>

        {/* 3-Pillar Telemetry Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-700 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-700" />
                <span>1. تنشيط المنصة والربط الوطني</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-emerald-800 tabular-nums">
                {status?.successEngine.ecosystemUptimePercent ?? 99.99}%
              </span>
            </div>
            <div className="text-base font-black text-stone-950 font-mono tabular-nums">
              {(status?.telemetry.merchantsCount ?? 1450).toLocaleString('ar-DZ')} تاجر ·{' '}
              {status?.telemetry.verifiedStoresCount ?? 8} متجر موثق
            </div>
            <p className="text-[11px] text-stone-600">
              تغطية 58 ولاية · {status?.telemetry.activePromoCodesCount ?? 6} أكواد شركاء فعالة
            </p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                <span>2. المنفعة المشتركة المحققة</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-emerald-800 tabular-nums">
                +{Math.round(lastRun?.capturedBenefitNowDZD ?? status?.lastBenefitCapturedDZD ?? 245000).toLocaleString('ar-DZ')} د.ج
              </span>
            </div>
            <div className="text-base font-black text-emerald-950 font-mono tabular-nums">
              {(status?.telemetry.mutualSurplusGeneratedDZD ?? 134500000).toLocaleString('ar-DZ')} د.ج
            </div>
            <p className="text-[11px] text-emerald-900">
              صافي التاجر 97%–99% + توفير مباشر للمشتري دون وسطاء
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-700 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-stone-900" />
                <span>3. إصلاح الأخطاء بالذكاء الاصطناعي</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-stone-700">
                {status?.aiRepairHealth.model || 'gemini-4-hydrogen'}
              </span>
            </div>
            <div className="text-base font-black text-stone-950 font-mono tabular-nums">
              {(status?.aiRepairHealth.autoRepairedErrorsCount ?? 4) +
                (status?.aiRepairHealth.totalWatchdogRepairs ?? 0)}{' '}
              إصلاح وتدقيق آلي
            </div>
            <p className="text-[11px] text-stone-600">
              فحص القواعد، التخزين، الواجهة، والامتثال للقانون 18-05 و 18-07
            </p>
          </div>
        </div>

        {/* Interactive Controls + Shortcuts */}
        <form
          onSubmit={(e) => void handleRunCycle(e)}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200 items-end text-xs"
        >
          <div className="md:col-span-4 space-y-1">
            <label htmlFor="activation-wilaya-select" className="block font-bold text-stone-800">
              الولاية المستهدفة بالتنشيط وجلب المنفعة:
            </label>
            <select
              id="activation-wilaya-select"
              value={selectedWilaya}
              onChange={(e) => setSelectedWilaya(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg font-bold text-stone-900 focus:outline-none focus:border-stone-900"
            >
              {QUICK_WILAYAS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5 space-y-1">
            <label htmlFor="activation-error-probe" className="block font-bold text-stone-800">
              فحص أو معالجة خطأ محدد بالذكاء الاصطناعي (اختياري):
            </label>
            <input
              id="activation-error-probe"
              type="text"
              value={errorProbe}
              onChange={(e) => setErrorProbe(e.target.value)}
              placeholder="مثال: تأكد من روابط الشركاء ياليدين وسقف عمولة الجملة..."
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              disabled={isRunning}
              className="flex-1 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              تنفيذ الدورة الآن
            </button>
            {onOpenDailyUtility && (
              <button
                type="button"
                onClick={onOpenDailyUtility}
                className="px-2.5 py-2 bg-white hover:bg-stone-100 border border-stone-300 text-stone-800 font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                title="فتح صفحة المنفعة اليومية"
              >
                <ArrowUpLeft className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        {/* Active Result Summary */}
        {activeReport && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2">
              <div className="flex items-center gap-2 font-black text-stone-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>ملخص آخر دورة تنشيط ومنفعة وإصلاح بالذكاء الاصطناعي</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-stone-600">
                  {(lastRun?.aiEngineMode || status?.lastAiEngineMode) === 'live_gemini'
                    ? 'Gemini 4 Hydrogen'
                    : 'المحرك الجزائري 18-05'}
                  {' · '}
                  {status?.lastActivatedAtAr || 'الآن'}
                </span>
                {onOpenAiAuditor && (
                  <button
                    type="button"
                    onClick={onOpenAiAuditor}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>فتح مركز المدقق</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-white rounded-lg border border-stone-200 p-3 space-y-1">
                <span className="text-[10px] font-bold text-stone-500 block">نتيجة تنشيط المنصة</span>
                <p className="text-stone-800 leading-relaxed">{activeReport.activationSummaryAr}</p>
              </div>
              <div className="bg-white rounded-lg border border-stone-200 p-3 space-y-1">
                <span className="text-[10px] font-bold text-stone-500 block">المنفعة الاقتصادية المولدة</span>
                <p className="text-emerald-950 font-medium leading-relaxed">{activeReport.benefitStrategyAr}</p>
              </div>
              <div className="bg-white rounded-lg border border-stone-200 p-3 space-y-1">
                <span className="text-[10px] font-bold text-stone-500 block">تقرير إصلاح الأخطاء AI</span>
                <p className="text-stone-800 leading-relaxed">{activeReport.aiErrorFixReportAr}</p>
              </div>
            </div>
          </div>
        )}

        {/* Uninterrupted 24/24 Tri-Engine + Daily Improvement + Near/Long-Term Benefit & Law/Partners Strip */}
        <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
            <div className="flex flex-wrap items-center gap-2 font-black text-stone-950">
              <Bot className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>التشغيل المتواصل 24/24: روبوتات ({triEngine?.triEngines.bots.activeCount ?? 6}) + AI ({triEngine?.triEngines.ai.model || 'gemini-4-hydrogen'}) + ڨوڨل ({triEngine?.triEngines.google.layersActive ?? 4} طبقات)</span>
              <span className="font-mono text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md tabular-nums">
                دورات التحسين اليومي #{triEngine?.dailyImprovement.cyclesCount ?? 6} · نبضة #{triEngine?.triEngines.bots.sweepsExecuted ?? 32}
              </span>
            </div>
            {onOpenGoogle247 && (
              <button
                type="button"
                onClick={onOpenGoogle247}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-900 hover:text-emerald-800 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-blue-700" />
                <span>فتح لوحة ڨوڨل والروبوتات 24/24</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white rounded-lg border border-stone-200 p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-black text-stone-900">المدى القريب (فوري ويومي)</span>
                <span className="font-mono text-[11px] font-black text-emerald-800 tabular-nums">
                  +{(triEngine?.benefitHorizon.nearTerm.dailyMutualSurplusTotalDZD ?? 2749000).toLocaleString('ar-DZ')} د.ج
                </span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                وفر مباشر للمشتري دون وسطاء، صافي للتاجر {triEngine?.benefitHorizon.nearTerm.merchantImmediateNetRange || '97% - 99%'}، وفحص قياسات cm والشحن اليومي.
              </p>
            </div>

            <div className="bg-white rounded-lg border border-stone-200 p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-black text-stone-900">المدى البعيد (استدامة ونمو)</span>
                <span className="font-mono text-[11px] font-black text-indigo-800 tabular-nums">
                  {(triEngine?.benefitHorizon.longTerm.projectedAnnualSharedValueDZD ?? 148500000).toLocaleString('ar-DZ')} د.ج/سنة
                </span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                نمو عضوي دائم عبر Google Shopping، رصيد ثقة رقمي للمصانع، وتمويل سحابي ذاتي 100% دون ديون.
              </p>
            </div>

            <div className="bg-white rounded-lg border border-stone-200 p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-black text-stone-900 flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5 text-amber-700" />
                  <span>احترام القانون والشركاء</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-stone-700">
                  {triEngine?.lawAndPartnersCharter.activePartnersCount ?? 8} شركاء · 0 د.ج مسؤولية
                </span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                الالتزام الكامل بالقانون 18-05 و 18-07 و 09-03 وحماية INAPI، بالشراكة مع بريد الجزائر وياليدين وCNRC.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-orange-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 text-stone-900 font-bold">
              <Layers className="w-4 h-4 text-orange-700 shrink-0" />
              <span>
                برمجة الفصول الأربعة (أزياء الأولاد والكبار): <span className="text-orange-900">{seasonalSnap.phaseLabelAr}</span>
              </span>
            </div>
            <div className="text-stone-600 font-medium flex flex-wrap items-center gap-2">
              <span>
                معيار الكثافة: <strong className="text-stone-900">{seasonalSnap.targetGsmRangeAr}</strong> · {seasonalSnap.blueprint.packagingApparelProtocol}
              </span>
              {onOpenBotControl && (
                <button
                  type="button"
                  onClick={onOpenBotControl}
                  className="text-sky-800 font-black hover:underline cursor-pointer"
                >
                  فتح تحكم الروبوتات ←
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive DZD Mutual Benefit Optimizer */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3 text-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 font-black text-stone-900">
                <Coins className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>حاسبة وتعظيم المنفعة المشتركة بالـ DZD (التاجر + المشتري + المنصة)</span>
              </div>
              <p className="text-[11px] text-stone-600">
                احسب وفر الشراء المباشر وتخفيض الشحن التجميعي (-30%) وصافي التاجر الفوري لأي طلب قبل تأكيده.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 bg-white border border-stone-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSampleSaleMode('wholesale')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                    sampleSaleMode === 'wholesale' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  جملة (صافي 98.5%)
                </button>
                <button
                  type="button"
                  onClick={() => setSampleSaleMode('retail')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                    sampleSaleMode === 'retail' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  تجزئة (صافي 97%)
                </button>
              </div>

              <input
                type="number"
                min={2000}
                max={20000000}
                step={1000}
                value={sampleOrderDZD}
                onChange={(e) => setSampleOrderDZD(Number(e.target.value) || 0)}
                aria-label="قيمة الطلب بالدينار الجزائري"
                className="w-28 px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg font-mono tabular-nums font-bold text-stone-900 text-center"
              />

              <button
                type="button"
                onClick={() => void handleOptimizeMutualBenefit()}
                disabled={isOptimizingBenefit}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isOptimizingBenefit ? 'جاري التحسين...' : 'تعظيم المنفعة الآن'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
            <div className="bg-white rounded-lg border border-stone-200 p-3">
              <span className="text-stone-500 block">وفر المشتري المباشر + الشحن التجميعي</span>
              <strong className="text-base text-emerald-800 font-mono tabular-nums">
                +{(benefitOptimization?.totalMutualBenefitDZD ?? previewBuyerSavings).toLocaleString('ar-DZ')} د.ج
              </strong>
            </div>
            <div className="bg-white rounded-lg border border-stone-200 p-3">
              <span className="text-stone-500 block">صافي التاجر المحول للمتجر</span>
              <strong className="text-base text-stone-950 font-mono tabular-nums">
                {(benefitOptimization?.merchantNetDZD ?? previewMerchantNet).toLocaleString('ar-DZ')} د.ج
              </strong>
            </div>
            <div className="bg-white rounded-lg border border-stone-200 p-3">
              <span className="text-stone-500 block">مساهمة المنصة والتشغيل الذاتي</span>
              <strong className="text-base text-stone-800 font-mono tabular-nums">
                {(safeSampleOrder - previewMerchantNet).toLocaleString('ar-DZ')} د.ج
              </strong>
            </div>
          </div>

          {benefitOptimization && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1 text-[11px]">
              <div className="bg-white rounded-lg border border-emerald-200 p-2.5 text-emerald-950">
                <span className="font-bold block text-emerald-800 mb-0.5">فائدة المشتري</span>
                {benefitOptimization.buyerBenefitAr}
              </div>
              <div className="bg-white rounded-lg border border-emerald-200 p-2.5 text-stone-800">
                <span className="font-bold block text-stone-900 mb-0.5">ربحية التاجر</span>
                {benefitOptimization.merchantBenefitAr}
              </div>
              <div className="bg-white rounded-lg border border-emerald-200 p-2.5 text-stone-800">
                <span className="font-bold block text-stone-900 mb-0.5">استدامة المنصة</span>
                {benefitOptimization.platformSynergyAr}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
