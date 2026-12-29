import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Wrench,
  Scale,
  Code2,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Lock,
  Layers,
  Ruler,
  Globe,
  Trash2,
  Bot,
  Handshake,
  FlaskConical,
  EyeOff,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

type AuditDomain = 'all' | 'programming' | 'engineering' | 'legal' | 'scientific';

interface AuditCheckItem {
  id: string;
  title: string;
  status: 'passed' | 'needs_remediation';
  metric: string;
  detail: string;
}

interface SolutionBlueprint {
  id: string;
  domain: 'programming' | 'engineering' | 'legal' | 'scientific';
  title: string;
  summary: string;
  impact: string;
}

interface EngineSummaryItem {
  id: 'google' | 'partners' | 'ai' | 'bots';
  nameAr: string;
  status: 'active' | 'standby';
  metric: string;
  scopeAr: string;
}

interface ExcludedPrivacyZone {
  id: string;
  labelAr: string;
  inspected: boolean;
  isolated: boolean;
  statusAr: string;
}

interface AuditSnapshot {
  auditedAt: string;
  overallIntegrityScore: number;
  pendingFixesCount: number;
  privacyExclusionBoundary?: {
    enforced: boolean;
    lawReference: string;
    policySummaryAr: string;
    excludedZones: ExcludedPrivacyZone[];
  };
  enginesSummary?: EngineSummaryItem[];
  liveStats: {
    verifiedAssetsCount: number;
    duplicatePhotosCount: number;
    staleRateWindowCount: number;
    staleWsCount: number;
    commissionBoundsViolations: number;
    invalidPricingCount: number;
    lawViolationsDetected: number;
    missingCmGuideCount?: number;
    missingGsmSpecCount?: number;
    cmCoveragePct?: number;
    gsmCoveragePct?: number;
    sitemapRoutesCount?: number;
    swPrivacyGuardActive?: boolean;
    activeSubscribersWs: number;
    totalPublishedProducts: number;
    totalClothingPosts: number;
  };
  pillars: {
    programming: AuditCheckItem[];
    engineering: AuditCheckItem[];
    legal: AuditCheckItem[];
    scientific?: AuditCheckItem[];
  };
  availableSolutions: SolutionBlueprint[];
}

interface RemediationOutcome {
  duplicatesRemoved: number;
  memoryCleanedCount: number;
  legalFixesCount: number;
  scientificGapsFilled?: number;
  totalActionsExecuted: number;
  aiRecommendationAr: string;
}

export const PlatformSolutionsAndRemediationHub: React.FC = () => {
  const [audit, setAudit] = useState<AuditSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [isPurgingLaw, setIsPurgingLaw] = useState<boolean>(false);
  const [activeSolutionId, setActiveSolutionId] = useState<string | null>(null);
  const [domainFilter, setDomainFilter] = useState<AuditDomain>('all');
  const [outcome, setOutcome] = useState<RemediationOutcome | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAudit = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/platform/engineering-legal-audit');
      const data = await safeReadJsonBody<{ success?: boolean; audit?: AuditSnapshot; error?: string }>(res);
      if (res.ok && data?.success && data.audit) {
        setAudit(data.audit);
      } else {
        setErrorMessage(data?.error || 'تعذر قراءة تقرير الفحص الشامل الآن.');
      }
    } catch {
      setErrorMessage('تعذر الاتصال بمحرك الفحص، يرجى إعادة المحاولة.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAudit();
  }, []);

  const handleApplySolutions = async (
    solutionId = 'comprehensive_remediation',
    focusArea: AuditDomain = domainFilter
  ) => {
    setIsApplying(true);
    setActiveSolutionId(solutionId);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/platform/quad-engine-audit-and-remediate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ solutionId, focusArea }),
      });
      const data = await safeReadJsonBody<{
        success?: boolean;
        remediationResult?: RemediationOutcome;
        audit?: AuditSnapshot;
        error?: string;
      }>(res);
      if (res.ok && data?.success) {
        if (data.remediationResult) setOutcome(data.remediationResult);
        if (data.audit) setAudit(data.audit);
      } else {
        setErrorMessage(data?.error || 'تعذر تنفيذ الفحص الرباعي واستكمال النقائص الآن.');
      }
    } catch {
      setErrorMessage('تعذر الاتصال بخادم الحلول، يرجى التحقق وإعادة المحاولة.');
    } finally {
      setIsApplying(false);
      setActiveSolutionId(null);
    }
  };

  const handlePermanentLawPurge = async () => {
    setIsPurgingLaw(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/law/purge-all-prohibited', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await safeReadJsonBody<{
        success?: boolean;
        purgedCount?: number;
        collectionsSweptCount?: number;
        cleanRecordsVerified?: number;
        message?: string;
        error?: string;
      }>(res);
      if (res.ok && data?.success) {
        setOutcome({
          duplicatesRemoved: 0,
          memoryCleanedCount: data.collectionsSweptCount ?? 13,
          legalFixesCount: data.purgedCount ?? 0,
          scientificGapsFilled: 0,
          totalActionsExecuted: (data.collectionsSweptCount ?? 13) + (data.purgedCount ?? 0),
          aiRecommendationAr:
            data.message ||
            'تم تطهير المنصة كلياً وحذف أي محتوى أو معاملة يمنعها القانون الجزائري بلا رجعة.',
        });
        await loadAudit();
      } else {
        setErrorMessage(data?.error || 'تعذر تنفيذ التطهير القانوني الكلي الآن.');
      }
    } catch {
      setErrorMessage('تعذر الاتصال بمحرك التطهير القانوني، يرجى إعادة المحاولة.');
    } finally {
      setIsPurgingLaw(false);
    }
  };

  const getSolutionIcon = (id: string, domain: SolutionBlueprint['domain']) => {
    if (domain === 'scientific') return <FlaskConical className="w-4 h-4 text-emerald-700" />;
    if (id.includes('runtime')) return <Code2 className="w-4 h-4 text-emerald-700" />;
    if (id.includes('dedup')) return <Layers className="w-4 h-4 text-emerald-700" />;
    if (id.includes('1805')) return <Scale className="w-4 h-4 text-emerald-700" />;
    if (id.includes('1807')) return <Lock className="w-4 h-4 text-emerald-700" />;
    if (id.includes('cm')) return <Ruler className="w-4 h-4 text-emerald-700" />;
    return <Globe className="w-4 h-4 text-emerald-700" />;
  };

  const getEngineIcon = (id: EngineSummaryItem['id']) => {
    if (id === 'google') return <Globe className="w-4 h-4 text-emerald-700" />;
    if (id === 'partners') return <Handshake className="w-4 h-4 text-emerald-700" />;
    if (id === 'ai') return <Sparkles className="w-4 h-4 text-emerald-700" />;
    return <Bot className="w-4 h-4 text-emerald-700" />;
  };

  const domainLabel = (domain: 'programming' | 'engineering' | 'legal' | 'scientific') => {
    if (domain === 'programming') return 'برمجي';
    if (domain === 'engineering') return 'هندسي ومعماري';
    if (domain === 'scientific') return 'علمي للتعامل';
    return 'قانوني جزائري';
  };

  const allChecks: Array<
    AuditCheckItem & { domain: 'programming' | 'engineering' | 'legal' | 'scientific' }
  > = audit
    ? [
        ...audit.pillars.programming.map((c) => ({ ...c, domain: 'programming' as const })),
        ...audit.pillars.engineering.map((c) => ({ ...c, domain: 'engineering' as const })),
        ...audit.pillars.legal.map((c) => ({ ...c, domain: 'legal' as const })),
        ...(audit.pillars.scientific || []).map((c) => ({ ...c, domain: 'scientific' as const })),
      ]
    : [];

  const visibleChecks =
    domainFilter === 'all' ? allChecks : allChecks.filter((c) => c.domain === domainFilter);

  const visibleSolutions = (audit?.availableSolutions || []).filter(
    (s) => domainFilter === 'all' || s.domain === domainFilter
  );

  return (
    <section
      id="platform-solutions-hub"
      dir="rtl"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 scroll-mt-28"
    >
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 pb-6 border-b border-stone-100">
          <div className="space-y-2 text-right">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 font-medium">
              <span>الفحص الرباعي المنسّق: ڨوڨل · الشركاء · الذكاء الصناعي · الروبوتات</span>
              <span aria-hidden="true">·</span>
              <span>إلا الخصوصية (18-07)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                {audit ? `جاهزية ${audit.overallIntegrityScore}%` : 'جاري الفحص...'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              الفحص الشامل وإضافة النقائص البرمجية والهندسية والقانونية والعلمية للتعامل
            </h2>
            <p className="text-sm text-stone-600 max-w-3xl leading-relaxed">
              تقييم موحد للمنصة بأكملها عبر محركات ڨوڨل والشركاء والذكاء الصناعي والروبوتات 24/24 مع استبعاد وعزل الخصوصية التام، واستكمال النقائص الضرورية من مقاسات السنتيمتر (cm)، كثافة النسيج (GSM)، خرائط الفهرسة ومواصفات الشركاء.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadAudit()}
              disabled={isLoading || isApplying || isPurgingLaw}
              className="px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>إعادة الفحص الشامل</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePermanentLawPurge()}
              disabled={isApplying || isPurgingLaw}
              className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Trash2 className={`w-4 h-4 ${isPurgingLaw ? 'animate-pulse' : ''}`} />
              <span>
                {isPurgingLaw ? 'جاري حذف المخالفات...' : 'تطهير القانون الجزائري 18-05'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void handleApplySolutions('comprehensive_remediation', domainFilter)}
              disabled={isApplying || isPurgingLaw}
              className="px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Wrench
                className={`w-4 h-4 ${
                  isApplying && activeSolutionId === 'comprehensive_remediation' ? 'animate-spin' : ''
                }`}
              />
              <span>
                {isApplying && activeSolutionId === 'comprehensive_remediation'
                  ? 'جاري الفحص وإضافة النقائص...'
                  : 'فحص وإضافة كافة النقائص الضرورية الآن'}
              </span>
            </button>
          </div>
        </div>

        {/* 4 Coordinated Engines Status Strip */}
        {audit?.enginesSummary && audit.enginesSummary.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 py-5 border-b border-stone-100">
            {audit.enginesSummary.map((engine) => (
              <div
                key={engine.id}
                className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/60 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
                    {getEngineIcon(engine.id)}
                    <span>{engine.nameAr}</span>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-emerald-700">
                    {engine.status === 'active' ? 'نشط' : 'جاهز'}
                  </span>
                </div>
                <div className="text-[11px] text-stone-600 leading-relaxed">{engine.scopeAr}</div>
                <div className="text-xs font-mono tabular-nums font-bold text-stone-800 pt-1 border-t border-stone-200/60">
                  {engine.metric}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Strict Law 18-07 Privacy Exclusion Firewall */}
        {audit?.privacyExclusionBoundary && (
          <div className="my-5 p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                <EyeOff className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>جدار استثناء الخصوصية الصارم (إلا الخصوصية — {audit.privacyExclusionBoundary.lawReference})</span>
              </div>
              <span className="text-xs font-semibold text-emerald-800 font-mono">
                {audit.privacyExclusionBoundary.excludedZones.length} مناطق محظورة على الفحص الخارجي
              </span>
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed">
              {audit.privacyExclusionBoundary.policySummaryAr}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {audit.privacyExclusionBoundary.excludedZones.map((zone) => (
                <div
                  key={zone.id}
                  className="px-3 py-2 rounded-lg bg-white border border-emerald-100 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-stone-800 font-medium truncate">{zone.labelAr}</span>
                  <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                    {zone.statusAr}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Telemetry Summary Row */}
        {audit && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-stone-100">
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-100">
              <div className="text-xs text-stone-500">الأصول وفهرسة ڨوڨل</div>
              <div className="text-xl font-bold text-stone-900 font-mono tabular-nums mt-1">
                {audit.liveStats.verifiedAssetsCount} صورة · {audit.liveStats.sitemapRoutesCount ?? 29} مسار
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
                تكرار متبقي: {audit.liveStats.duplicatePhotosCount}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-100">
              <div className="text-xs text-stone-500">المعايرة العلمية للتعامل (cm / GSM)</div>
              <div className="text-xl font-bold text-stone-900 font-mono tabular-nums mt-1">
                {audit.liveStats.cmCoveragePct ?? 100}% / {audit.liveStats.gsmCoveragePct ?? 100}%
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
                نقص مقاسات/نسيج: {(audit.liveStats.missingCmGuideCount ?? 0) + (audit.liveStats.missingGsmSpecCount ?? 0)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-100">
              <div className="text-xs text-stone-500">الامتثال القانوني والذاكرة (18-05/07)</div>
              <div className="text-xl font-bold text-stone-900 font-mono tabular-nums mt-1">
                {audit.overallIntegrityScore}%
              </div>
              <div className="text-[11px] text-stone-600 mt-0.5">
                {audit.liveStats.swPrivacyGuardActive ? 'عزل Service Worker v2 نشط' : 'بحاجة تحديث العزل'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-100">
              <div className="text-xs text-stone-500">النقائص والأخطاء المعلقة</div>
              <div className="text-xl font-bold text-stone-900 font-mono tabular-nums mt-1">
                {audit.pendingFixesCount}
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5 font-medium">
                {audit.pendingFixesCount === 0 ? 'كافة الركائز الأربع مكتملة' : 'جاهز للإضافة والإصلاح الفوري'}
              </div>
            </div>
          </div>
        )}

        {/* 4-Dimension Domain Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl">
            {(
              [
                { id: 'all', label: 'جميع الركائز (4)' },
                { id: 'programming', label: 'البرمجة' },
                { id: 'engineering', label: 'الهندسة' },
                { id: 'legal', label: 'القانونية' },
                { id: 'scientific', label: 'العلمية للتعامل' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDomainFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  domainFilter === tab.id
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
            <span>حصرية الملابس DZD · عمولة 1%–3% · حياد 0 د.ج</span>
            <a
              href="/api/v1/spec.json"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-700 hover:underline font-medium"
            >
              مواصفة OpenAPI
            </a>
            <a
              href="/api/platform/privacy-legal-certificate"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-700 hover:underline font-medium"
            >
              شهادة الخصوصية 18-07
            </a>
          </div>
        </div>

        {/* Remediation Result Banner */}
        {outcome && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-stone-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-emerald-900">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>نتيجة الفحص الرباعي واستكمال النقائص</span>
              </div>
              <div className="text-xs text-emerald-800 font-mono tabular-nums">
                إجمالي الإجراءات المنفذة: {outcome.totalActionsExecuted}
              </div>
            </div>
            <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed">
              {outcome.aiRecommendationAr}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-emerald-800 pt-1">
              <span>تكرارات محذوفة: {outcome.duplicatesRemoved}</span>
              <span aria-hidden="true">·</span>
              <span>تنظيف الذاكرة: {outcome.memoryCleanedCount}</span>
              <span aria-hidden="true">·</span>
              <span>نقائص علمية مستكملة (cm/GSM): {outcome.scientificGapsFilled ?? 0}</span>
              <span aria-hidden="true">·</span>
              <span>تعديلات قانونية وهيكلية: {outcome.legalFixesCount}</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Live Audit Checks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {visibleChecks.map((check) => (
            <div
              key={check.id}
              className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 flex flex-col justify-between gap-2"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                  <span>{domainLabel(check.domain)}</span>
                  <span className="font-mono tabular-nums font-semibold text-stone-700">
                    {check.metric}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-stone-900 leading-snug">
                  {check.title}
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">{check.detail}</p>
              </div>
              <div className="pt-2 border-t border-stone-100 flex items-center gap-1.5 text-xs font-semibold">
                {check.status === 'passed' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700">مكتمل وسليم 100%</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-amber-700">نقص مرصود — جاهز للإضافة</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Actionable Platform Solutions Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-stone-700" />
              <span>حزمة الإضافات والحلول الاحترافية الجاهزة للمنصة</span>
            </h3>
            <span className="text-xs text-stone-500 font-mono tabular-nums">
              {visibleSolutions.length} حلول متاحة
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleSolutions.map((sol) => (
              <div
                key={sol.id}
                className="p-4 rounded-xl border border-stone-200 bg-white flex flex-col justify-between gap-4 hover:border-stone-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                    <span>{domainLabel(sol.domain)}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5 shrink-0">{getSolutionIcon(sol.id, sol.domain)}</div>
                    <h4 className="text-sm font-bold text-stone-900 leading-snug">{sol.title}</h4>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">{sol.summary}</p>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-stone-500 line-clamp-1">{sol.impact}</span>
                  <button
                    type="button"
                    onClick={() => void handleApplySolutions(sol.id, sol.domain)}
                    disabled={isApplying}
                    className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-900 hover:text-white text-stone-800 text-xs font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {isApplying && activeSolutionId === sol.id ? 'جاري التنفيذ...' : 'تطبيق وإضافة'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
