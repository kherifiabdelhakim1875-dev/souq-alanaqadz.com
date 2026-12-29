import React, { useEffect, useState } from 'react';
import {
  Code2,
  Compass,
  Cpu,
  Globe,
  Link2,
  RefreshCw,
  CheckCircle2,
  TrendingUp,
  Wrench,
  Sparkles,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import {
  runClientUnifiedFivePillarCheck,
  UnifiedFivePillarConvergenceReport,
  runFreshDataAndMutualBenefitSync,
  FreshDataAndShieldSyncReport,
} from '../utils/runtimeAutoHealer';

const PILLAR_ICONS: Record<'codes' | 'engineering' | 'ai' | 'google' | 'links', React.ReactNode> = {
  codes: <Code2 className="w-4 h-4 text-amber-700 shrink-0" />,
  engineering: <Compass className="w-4 h-4 text-stone-800 shrink-0" />,
  ai: <Cpu className="w-4 h-4 text-emerald-700 shrink-0" />,
  google: <Globe className="w-4 h-4 text-blue-700 shrink-0" />,
  links: <Link2 className="w-4 h-4 text-rose-700 shrink-0" />,
};

export const UnifiedFivePillarConvergencePanel: React.FC = () => {
  const [report, setReport] = useState<UnifiedFivePillarConvergenceReport | null>(null);
  const [shieldSync, setShieldSync] = useState<FreshDataAndShieldSyncReport | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [probeInput, setProbeInput] = useState('');

  const handleRunConvergence = async (probe?: string) => {
    setIsRunning(true);
    try {
      const [next, nextShield] = await Promise.all([
        runClientUnifiedFivePillarCheck(probe),
        runFreshDataAndMutualBenefitSync(),
      ]);
      setReport(next);
      if (nextShield) setShieldSync(nextShield);
      if (probe && probe.trim()) {
        setProbeInput('');
      }
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setIsRunning(true);
    Promise.all([
      runClientUnifiedFivePillarCheck(),
      runFreshDataAndMutualBenefitSync(),
    ])
      .then(([res, shieldRes]) => {
        if (!cancelled) {
          setReport(res);
          if (shieldRes) setShieldSync(shieldRes);
        }
      })
      .finally(() => {
        if (!cancelled) setIsRunning(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      aria-label="المجمّع الموحد للأكواد والهندسة والذكاء الاصطناعي وغوغل والوصلات"
      className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 text-right"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
            <span className="text-stone-900 font-bold">تشغيل مشترك 5 في 1</span>
            <span aria-hidden="true">·</span>
            <span>الأكواد · الهندسة · الذكاء الاصطناعي · Google · الوصلات</span>
            {report && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-emerald-800 font-bold">
                  كفاءة {report.continuousImprovements.afterEfficiencyScore}%
                </span>
              </>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-stone-950 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-700 shrink-0" />
            <span>توحيد الأكواد والهندسة والذكاء الاصطناعي و Google والوصلات لكشف الأخطاء وجلب المنفعة والتحسين</span>
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed max-w-4xl">
            حلقة تكاملية واحدة تربط سلامة الأكواد الترويجية والبرمجية، الانضباط الهندسي والرياضي، ذكاء Gemini 4، فهرسة غوغل، ووصلات المتاجر والتوصيل في مسار مشترك يكشف الأعطال ويصلحها، ويولّد المنفعة، ويرفع الكفاءة دورياً.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRunConvergence()}
          disabled={isRunning}
          className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-amber-400 ${isRunning ? 'animate-spin' : ''}`} />
          <span>{isRunning ? 'جارٍ التنسيق وتحديث البيانات...' : 'تحديث البيانات والتكامل الآن'}</span>
        </button>
      </div>

      {/* 5-Pillar Convergence Strip */}
      {report ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {report.pillars.map((pillar) => (
            <div
              key={pillar.id}
              className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-stone-950 flex items-center gap-1.5">
                    {PILLAR_ICONS[pillar.id]}
                    <span>{pillar.title}</span>
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-emerald-800 font-bold">
                  {pillar.metricLabel}
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">{pillar.detail}</p>
              </div>
              <div className="pt-2 border-t border-stone-200 text-[10px] font-bold text-stone-700">
                {pillar.status === 'auto_fixed' ? 'تم الكشف والإصلاح التلقائي ✓' : 'متصل ومنضبط 100% ✓'}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" aria-busy="true">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-28 rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-500">
              جارٍ تجميع الركائز الخمس...
            </div>
          ))}
        </div>
      )}

      {/* Anti-Piracy, Partner Data Shield & Live Google Shopping Feed Strip */}
      {shieldSync && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200/80 pb-2.5">
            <div className="flex items-center gap-2 font-black text-emerald-950">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>درع مكافحة القرصنة (03-05 / 03-07) وحماية بيانات الشركاء (قانون 18-07)</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-emerald-900">
              <span>تحديث: {shieldSync.syncedAtAr}</span>
              <span aria-hidden="true">·</span>
              <span>محرك: {shieldSync.aiEngineUsed === 'gemini-4-hydrogen' ? 'Gemini 4 Live' : 'المحرك التشريعي الحتمي'}</span>
              <a
                href={shieldSync.googleShoppingFeedSummary.endpoint}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-sans font-bold text-blue-800 hover:text-blue-950 underline"
              >
                <span>فهرس Google الحي ({shieldSync.googleShoppingFeedSummary.itemsCount} سلع DZD)</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums text-[11px]">
            <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
              <span className="font-sans text-stone-500 block">منفعة مشتركة مولّدة:</span>
              <strong className="text-emerald-900">{shieldSync.mutualBenefitGeneratedNowDZD.toLocaleString('ar-DZ')} د.ج</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
              <span className="font-sans text-stone-500 block">صد القرصنة والكشط:</span>
              <strong className="text-stone-950">{shieldSync.shield.antiPiracyShield.scraperBotsBlocked} محاولة مصدودة</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
              <span className="font-sans text-stone-500 block">حقول الشركاء المحجوبة:</span>
              <strong className="text-stone-950">{shieldSync.shield.partnerDataShield.partnerPiiMasksEnforced.toLocaleString('ar-DZ')} حقل</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-emerald-200/80">
              <span className="font-sans text-stone-500 block">أطر 1-إلى-1 المعزولة:</span>
              <strong className="text-stone-950">{shieldSync.shield.partnerDataShield.isolated1To1FramesCount} متاجر معتمدة</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-stone-700 leading-relaxed">
            <div className="p-2.5 rounded-lg bg-white/90 border border-stone-200">
              <strong className="text-stone-900 block mb-0.5">غوغل والذكاء الاصطناعي وتحديث البيانات:</strong>
              <span>{shieldSync.synthesis.googleAiBenefitAr}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-white/90 border border-stone-200">
              <strong className="text-stone-900 block mb-0.5">حماية الشركاء ومنع القرصنة:</strong>
              <span>{shieldSync.synthesis.antiPiracyPartnerActionAr}</span>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Unified Test Probe */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!probeInput.trim()) return;
          void handleRunConvergence(probeInput);
        }}
        className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 p-4 rounded-xl border border-stone-200 bg-stone-50 text-xs"
      >
        <div className="flex-1 space-y-1">
          <label htmlFor="unified-probe-input" className="font-bold text-stone-800 block">
            اختبار كشف خطأ برمجي أو وصلة أو مخالفة عبر منظومة الـ 5 ركائز معاً:
          </label>
          <input
            id="unified-probe-input"
            type="text"
            value={probeInput}
            onChange={(e) => setProbeInput(e.target.value)}
            placeholder="مثال: اختبار وصلة مكسورة، أو فحص منتج ملابس بقياس cm، أو صد محاولة تغيير عمولة..."
            className="w-full px-3.5 py-2 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
          />
        </div>
        <button
          type="submit"
          disabled={isRunning || !probeInput.trim()}
          className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-amber-300 font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          فحص وتحسين عبر الـ 5 ركائز
        </button>
      </form>

      {/* 3 Outcome Columns: 1. Error Detection & Auto-Fix | 2. Unified Benefit | 3. Continuous Improvement */}
      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          {/* Outcome 1: Error Detection & Fix */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
              <h3 className="font-black text-stone-950 text-sm flex items-center gap-2">
                <Wrench className="w-4 h-4 text-rose-700 shrink-0" />
                <span>1. كشف الأخطاء وإصلاحها</span>
              </h3>
              <span className="font-mono tabular-nums text-[11px] font-bold text-stone-700">
                {report.detectedAndFixedErrors.autoFixedNow} الآن · {report.detectedAndFixedErrors.cumulativeRepairsTotal} إجمالي
              </span>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {report.detectedAndFixedErrors.findings.map((f, idx) => (
                <div key={idx} className="p-2.5 rounded-lg border border-stone-200 bg-stone-50 space-y-0.5">
                  <div className="font-bold text-stone-900">
                    [{f.pillar.toUpperCase()}] {f.issue}
                  </div>
                  <div className="text-[11px] text-emerald-800 font-medium">{f.fixApplied}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Outcome 2: Unified Benefit */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
              <h3 className="font-black text-stone-950 text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>2. جلب المنفعة المشتركة</span>
              </h3>
              <span className="font-mono tabular-nums text-xs font-black text-emerald-800">
                {report.unifiedBenefits.totalConvergedBenefitDZD.toLocaleString('ar-DZ')} د.ج
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-[11px]">
              <div className="p-2 rounded-lg bg-stone-50 border border-stone-200">
                <span className="text-stone-500 block font-sans">صافي التاجر:</span>
                <strong className="text-stone-950">{report.unifiedBenefits.merchantNetRetentionRange}</strong>
              </div>
              <div className="p-2 rounded-lg bg-stone-50 border border-stone-200">
                <span className="text-stone-500 block font-sans">وصلات المتاجر والأكواد:</span>
                <strong className="text-stone-950">
                  {report.unifiedBenefits.verifiedStoreLinksCount} متجر · {report.unifiedBenefits.activePromoLinksCount} كود
                </strong>
              </div>
            </div>
            <ul className="space-y-1.5 text-stone-700 leading-relaxed">
              {report.unifiedBenefits.highlights.map((hl, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{hl}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Outcome 3: Continuous Improvement */}
          <div className="rounded-xl border border-stone-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2.5">
              <h3 className="font-black text-stone-950 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
                <span>3. التحسين المستمر</span>
              </h3>
              <span className="font-mono tabular-nums text-[11px] font-bold text-amber-800">
                {report.continuousImprovements.beforeEfficiencyScore}% ← {report.continuousImprovements.afterEfficiencyScore}%
              </span>
            </div>
            <ul className="space-y-1.5 text-stone-700 leading-relaxed">
              {report.continuousImprovements.actions.map((act, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-amber-700 font-bold shrink-0">↑</span>
                  <span>{act}</span>
                </li>
              ))}
            </ul>
            {report.recentConvergenceRuns.length > 0 && (
              <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500 font-mono tabular-nums">
                آخر دورة (#{report.continuousImprovements.convergenceRunCount}): {report.recentConvergenceRuns[0].timestamp}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
