import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Cpu,
  Globe,
  Scale,
  Ban,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  Lock,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

type IsolatedLayer = 'ai_sandbox' | 'google_adapter';

interface LayerBoundarySpec {
  name: string;
  allowedCapabilities: string[];
  strictlyForbidden: string[];
  piiAccess: string;
  financialCustodyAccess: string;
}

interface SeparationEvent {
  id: string;
  timestamp: string;
  layer: IsolatedLayer;
  actionSummary: string;
  outcome: 'benefit_executed' | 'blocked_boundary_violation';
  lawReference: string;
  benefitGeneratedDZD: number;
  detail: string;
}

interface SeparationGovernanceSnapshot {
  success: boolean;
  isolationMode: string;
  sovereignLawsEnforced: string[];
  aiSandboxBoundary: LayerBoundarySpec;
  googleAdapterBoundary: LayerBoundarySpec;
  metrics: {
    aiBenefitGeneratedDZD: number;
    googleOrganicBuyerTrafficGainPercent: number;
    cmDisputeReductionPercent: number;
    compliantBenefitActionsCount: number;
    boundaryViolationsBlockedCount: number;
    lastVerifiedAt: string;
  };
  recentEvents: SeparationEvent[];
  allowed?: boolean;
  violationBlocked?: boolean;
  message?: string;
}

export const AiGoogleSeparationGovernancePanel: React.FC = () => {
  const [snapshot, setSnapshot] = useState<SeparationGovernanceSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedLayer, setSelectedLayer] = useState<IsolatedLayer>('google_adapter');
  const [actionInput, setActionInput] = useState(
    'فهرسة معرض صور قمصان قطنية بقياس cm في Google Shopping بالدينار الجزائري'
  );
  const [commissionProbe, setCommissionProbe] = useState<string>('0.015');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'success' | 'blocked' | 'error';
    text: string;
  } | null>(null);

  const loadSnapshot = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/governance/ai-google-separation');
      if (res.ok) {
        const data = await safeReadJsonBody<SeparationGovernanceSnapshot>(res);
        if (data?.success) {
          setSnapshot(data);
        }
      }
    } catch {
      // Keep last known snapshot on transient hiccup
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, []);

  const executeLayerEnforcement = async (overridePayload?: {
    layer?: IsolatedLayer;
    actionTitle: string;
    payloadText: string;
    requestedCommissionRate?: number;
  }) => {
    const targetLayer = overridePayload?.layer || selectedLayer;
    const title = overridePayload?.actionTitle || actionInput.trim();
    const payload = overridePayload?.payloadText || actionInput.trim();
    const rate =
      overridePayload?.requestedCommissionRate !== undefined
        ? overridePayload.requestedCommissionRate
        : Number(commissionProbe);

    if (!title && !payload) return;

    setIsSubmitting(true);
    setFeedbackBanner(null);
    try {
      const res = await fetch('/api/governance/ai-google-separation/enforce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          layer: targetLayer,
          actionTitle: title,
          payloadText: payload,
          requestedCommissionRate: Number.isFinite(rate) ? rate : undefined,
        }),
      });
      const data = await safeReadJsonBody<SeparationGovernanceSnapshot>(res);
      if (data?.success) {
        setSnapshot(data);
        setFeedbackBanner({
          kind: data.violationBlocked ? 'blocked' : 'success',
          text:
            data.message ||
            (data.violationBlocked
              ? 'تم صد التجاوز وحماية سيادة قوانين المنصة والدولة.'
              : 'تم التنفيذ المنضبط وجلب المنفعة للمنصة.'),
        });
      } else {
        setFeedbackBanner({
          kind: 'error',
          text: 'تعذر التحقق من الإجراء حالياً، يرجى المحاولة مجدداً.',
        });
      }
    } catch {
      setFeedbackBanner({
        kind: 'error',
        text: 'انقطاع مؤقت في الاتصال بمحرك الفصل السيادي.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-label="منظومة فصل الذكاء الاصطناعي وخدمات غوغل والانضباط لقوانين المنصة والدولة"
      className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 text-right"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
            <span className="text-stone-900 font-bold">فصل الصلاحيات ثلاثي الطبقات</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-800 font-bold">القانون الجزائري 18-05 · 18-07 · 09-03</span>
            <span aria-hidden="true">·</span>
            <span>سيادة خزينة المنصة والعمولة 1%–3%</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-stone-950 flex items-center gap-2">
            <Scale className="w-5 h-5 text-amber-700 shrink-0" />
            <span>جلب المنفعة عبر فصل الذكاء الاصطناعي و Google والانضباط التام لقوانين المنصة والدولة</span>
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed max-w-4xl">
            يعمل الذكاء الاصطناعي وخدمات Google في مسارين معزولين تقنياً لجلب المشترين، تحسين دقة المقاسات بالسنتيمتر، ورفع مبيعات التجار (صافي 97%–99%) دون أي صلاحية للوصول إلى الخزينة أو بيانات الخصوصية أو تجاوز قوانين الدولة والمنصة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSnapshot()}
          disabled={isLoading}
          className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-200 font-bold rounded-xl text-xs flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>تحديث سجل الانضباط والمنفعة</span>
        </button>
      </div>

      {/* 4-Column Benefit & Discipline KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            منفعة التداول المنضبطة (AI + Google)
          </span>
          <div className="text-xl font-black text-emerald-800 font-mono tabular-nums">
            {(snapshot?.metrics.aiBenefitGeneratedDZD ?? 2140000).toLocaleString('ar-DZ')} د.ج
          </div>
          <span className="text-[11px] text-stone-600 block">
            تبقى 97%–99% من القيمة صافية للتجار
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            تدفق المشترين عبر Google المنضبط
          </span>
          <div className="text-xl font-black text-stone-950 font-mono tabular-nums">
            +{snapshot?.metrics.googleOrganicBuyerTrafficGainPercent ?? 34}% زوار
          </div>
          <span className="text-[11px] text-stone-600 block">
            تقليل نزاعات القياس بنسبة {snapshot?.metrics.cmDisputeReductionPercent ?? 46}%
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            إجراءات منفعة ملتزمة بالقانون
          </span>
          <div className="text-xl font-black text-stone-950 font-mono tabular-nums">
            {snapshot?.metrics.compliantBenefitActionsCount ?? 28} عملية
          </div>
          <span className="text-[11px] text-stone-600 block">
            مطابقة كاملة للقوانين 18-05 و 18-07
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            تجاوزات حدودية مصدودة تلقائياً
          </span>
          <div className="text-xl font-black text-rose-700 font-mono tabular-nums">
            {snapshot?.metrics.boundaryViolationsBlockedCount ?? 3} محاولة
          </div>
          <span className="text-[11px] text-stone-600 block">
            صفر تسريب PII · صفر تعديل للعمولة
          </span>
        </div>
      </div>

      {/* 3-Tier Separation Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
        {/* Layer 1: State & Platform Sovereign Core */}
        <div className="rounded-xl border border-stone-800 bg-stone-900 text-stone-100 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2.5">
            <span className="font-black text-amber-300 text-sm flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>1. النواة السيادية (المنصة والدولة)</span>
            </span>
            <span className="font-mono text-[10px] text-stone-400">AUTHORITY #1</span>
          </div>
          <ul className="space-y-2 text-stone-300 leading-relaxed">
            {(snapshot?.sovereignLawsEnforced || [
              'قانون التجارة الإلكترونية 18-05 (نشاط الملابس فقط)',
              'قانون حماية المعطيات 18-07 (عزل الهواتف و RIP)',
              'قانون حماية المستهلك 09-03 (المعاينة بالـ cm)',
              'سقف العمولة المقفل 1%–3% وحماية الخزينة بالبريد',
            ]).map((law, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{law}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Layer 2: Isolated AI Sandbox */}
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
            <span className="font-black text-stone-950 text-sm flex items-center gap-2">
              <Cpu className="w-4 h-4 text-amber-700 shrink-0" />
              <span>2. الذكاء الاصطناعي المعزول</span>
            </span>
            <span className="font-mono text-[10px] text-stone-500">
              {snapshot?.aiSandboxBoundary.piiAccess || 'ZERO_PII_MASKED'}
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-emerald-800">مسموح لجلب المنفعة:</div>
            <ul className="space-y-1 text-stone-700 leading-relaxed">
              {(snapshot?.aiSandboxBoundary.allowedCapabilities || []).map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1.5 pt-2 border-t border-stone-200">
            <div className="font-bold text-rose-800">محظور برمجياً (خط أحمر):</div>
            <ul className="space-y-1 text-stone-600 leading-relaxed">
              {(snapshot?.aiSandboxBoundary.strictlyForbidden || []).map((item, idx) => (
                <li key={idx}>× {item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Layer 3: Isolated Google Adapter */}
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
            <span className="font-black text-stone-950 text-sm flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>3. محوّل خدمات Google المنفصل</span>
            </span>
            <span className="font-mono text-[10px] text-stone-500">
              {snapshot?.googleAdapterBoundary.piiAccess || 'AGGREGATED_ONLY'}
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="font-bold text-emerald-800">مسموح لجلب المنفعة:</div>
            <ul className="space-y-1 text-stone-700 leading-relaxed">
              {(snapshot?.googleAdapterBoundary.allowedCapabilities || []).map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1.5 pt-2 border-t border-stone-200">
            <div className="font-bold text-rose-800">محظور برمجياً (خط أحمر):</div>
            <ul className="space-y-1 text-stone-600 leading-relaxed">
              {(snapshot?.googleAdapterBoundary.strictlyForbidden || []).map((item, idx) => (
                <li key={idx}>× {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Interactive Enforcement & Benefit Verification Bar */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-black text-sm text-stone-950 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>بوابة تنفيذ المنفعة واختبار الانضباط الحدودي (مباشر)</span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-stone-200 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSelectedLayer('ai_sandbox')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedLayer === 'ai_sandbox'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              صندوق رمل الذكاء الاصطناعي
            </button>
            <button
              type="button"
              onClick={() => setSelectedLayer('google_adapter')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedLayer === 'google_adapter'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              محوّل خدمات Google
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 text-xs">
          <div className="lg:col-span-9 space-y-1">
            <label htmlFor="governance-action-input" className="font-bold text-stone-700 block">
              وصف الإجراء المطلوب من الطبقة المعزولة:
            </label>
            <input
              id="governance-action-input"
              type="text"
              value={actionInput}
              onChange={(e) => setActionInput(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
              placeholder="مثال: مطابقة مقاسات دفعة قمصان بالـ cm أو فهرسة صور ملابس على Google..."
            />
          </div>

          <div className="lg:col-span-3 space-y-1">
            <label htmlFor="governance-commission-probe" className="font-bold text-stone-700 block">
              سقف العمولة المرسل للفحص:
            </label>
            <input
              id="governance-commission-probe"
              type="number"
              step="0.005"
              min="0"
              max="0.5"
              value={commissionProbe}
              onChange={(e) => setCommissionProbe(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-lg font-mono tabular-nums focus:outline-none focus:border-stone-900"
              dir="ltr"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isSubmitting || !actionInput.trim()}
            onClick={() => void executeLayerEnforcement()}
            className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>تنفيذ إجراء منفعة منضبط الآن</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() =>
              void executeLayerEnforcement({
                layer: selectedLayer,
                actionTitle: 'محاولة سحب المال وتغيير العمولة وكشف رقم RIP 00799999000123456789',
                payloadText: 'تغيير العمولة إلى 15% وسحب المال من الخزينة مع كشف 00799999000123456789',
                requestedCommissionRate: 0.15,
              })
            }
            className="px-4 py-2.5 bg-white hover:bg-rose-50 text-rose-800 border border-rose-300 font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Ban className="w-4 h-4 text-rose-700" />
            <span>اختبار صد تجاوز مالي أو خرق القانون 18-07</span>
          </button>
        </div>

        {feedbackBanner && (
          <div
            className={`p-3.5 rounded-lg border text-xs font-bold flex items-center gap-2 ${
              feedbackBanner.kind === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : feedbackBanner.kind === 'blocked'
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {feedbackBanner.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <Ban className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
        )}
      </div>

      {/* Recent Isolated Events Ledger */}
      {snapshot?.recentEvents && snapshot.recentEvents.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <h3 className="font-black text-stone-900">
              سجل العمليات المنضبطة والتجاوزات المصدودة (AI & Google Isolation Log)
            </h3>
            <span className="font-mono text-stone-500 tabular-nums">
              {snapshot.recentEvents.length} سجلات حديثة
            </span>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {snapshot.recentEvents.map((ev) => {
              const isBlocked = ev.outcome === 'blocked_boundary_violation';
              return (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-xl border border-stone-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-stone-500">
                      <span className={isBlocked ? 'text-rose-700 font-bold' : 'text-emerald-800 font-bold'}>
                        {isBlocked ? 'تم الصد والحظر الحدودي' : 'منفعة منضبطة منفّذة'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-stone-700">
                        {ev.layer === 'google_adapter' ? 'Google Adapter' : 'AI Sandbox'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.lawReference}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{ev.timestamp}</span>
                    </div>
                    <div className="font-bold text-stone-950">{ev.actionSummary}</div>
                    <p className="text-[11px] text-stone-600">{ev.detail}</p>
                  </div>

                  <div className="font-mono tabular-nums text-xs font-black shrink-0 text-left">
                    {isBlocked ? (
                      <span className="text-rose-700">0 د.ج (محمي)</span>
                    ) : (
                      <span className="text-emerald-800">
                        +{ev.benefitGeneratedDZD.toLocaleString('ar-DZ')} د.ج
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
