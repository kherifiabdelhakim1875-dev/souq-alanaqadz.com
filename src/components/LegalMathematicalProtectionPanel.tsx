import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Mail,
  Lock,
  Scale,
  Calculator,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  UserCheck,
  ShoppingBag,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface OwnerWithdrawalStatusResponse {
  success: boolean;
  authorizedEmailMasked: string;
  smtpConfigured: boolean;
  lastEmailDeliveryMode: 'smtp_live' | 'server_outbox_pending_smtp' | 'pending';
  vaultLocked: boolean;
  lockMinutesRemaining: number;
  activeChallengesCount: number;
  metrics: {
    antiCloneReplayBlockedCount: number;
    deviceMismatchBlockedCount: number;
    otpDispatchCount: number;
    verifiedWithdrawalsCount: number;
    xssAndInjectionBlocked: number;
    rateLimitedAttempts: number;
  };
  recentAntiCloneEvents: Array<{
    id: string;
    timestamp: string;
    eventType: string;
    detail: string;
    severity: 'critical' | 'high' | 'info';
  }>;
}

interface LegalMathematicalProtectionPanelProps {
  context?: 'treasury' | 'security_hub';
}

export const LegalMathematicalProtectionPanel: React.FC<LegalMathematicalProtectionPanelProps> = ({
  context = 'treasury',
}) => {
  const [status, setStatus] = useState<OwnerWithdrawalStatusResponse | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadStatus = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/security/owner-withdrawal-status');
      if (res.ok) {
        const data = await safeReadJsonBody<OwnerWithdrawalStatusResponse>(res);
        if (data?.success) {
          setStatus(data);
        }
      }
    } catch {
      // Keep last known snapshot on transient network hiccup
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  return (
    <section
      className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6 text-right"
      aria-label="منظومة حماية كود السحب وحماية التجار والمشترين"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-stone-500 flex flex-wrap items-center gap-2">
            <span className="text-stone-900">حماية ضد الاستنساخ (Anti-Clone HMAC)</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-800">القانون 18-05 · 18-07 · 09-03</span>
            <span aria-hidden="true">·</span>
            <span>{context === 'treasury' ? 'خزينة المالك المربوطة بالإيميل' : 'درع المنصة الموحد'}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-stone-950 tracking-tight flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-700 shrink-0" />
            <span>حماية كود سحب المال (مضاد للاستنساخ ومربوط بالإيميل) وحماية التجار والمشترين</span>
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed max-w-4xl">
            يُفرض كود السحب عبر تحدي خادم وحيد الاستعمال مربوط حصرياً ببريد المالك المعتمد وبصمة الجلسة والمبلغ، دون أي كشف للرمز داخل الشبكة أو المتصفح؛ مع حماية التجار والمشترين بأطر قانونية وعلمية ورياضية معتمدة ضد السرقة والتزوير.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStatus()}
          disabled={isRefreshing}
          className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-200 font-bold rounded-xl text-xs transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>تحديث عداد الحماية</span>
        </button>
      </div>

      {/* Live Anti-Cloning Telemetry Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-1">
          <div className="text-[11px] font-bold text-stone-600 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-amber-700" />
            <span>البريد المرتبط بالسحب</span>
          </div>
          <div className="font-mono font-black text-stone-950 text-sm" dir="ltr">
            {status?.authorizedEmailMasked || 'محمي (القانون 18-07)'}
          </div>
          <div className="text-[11px] text-stone-600">
            {status?.smtpConfigured ? 'قناة SMTP مفعلة للإرسال الفعلي' : 'تحدي خادم مشفر · بانتظار أسرار SMTP للبريد الحقيقي'}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-1">
          <div className="text-[11px] font-bold text-stone-600 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>محاولات الاستنساخ المصدودة</span>
          </div>
          <div className="font-mono font-black text-stone-950 text-xl tabular-nums">
            {status?.metrics.antiCloneReplayBlockedCount ?? 0}
          </div>
          <div className="text-[11px] text-stone-600 tabular-nums">
            تطابق الجهاز/المبلغ المرفوض: {status?.metrics.deviceMismatchBlockedCount ?? 0}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-1">
          <div className="text-[11px] font-bold text-stone-600 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            <span>عمليات السحب المصادق عليها</span>
          </div>
          <div className="font-mono font-black text-emerald-900 text-xl tabular-nums">
            {status?.metrics.verifiedWithdrawalsCount ?? 0}
          </div>
          <div className="text-[11px] text-stone-600 tabular-nums">
            رموز OTP الصادرة: {status?.metrics.otpDispatchCount ?? 0} · صلاحية 300 ثانية
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 space-y-1 ${
            status?.vaultLocked ? 'border-red-300 bg-red-50' : 'border-emerald-200 bg-emerald-50/70'
          }`}
        >
          <div className="text-[11px] font-bold text-stone-700 flex items-center gap-1.5">
            {status?.vaultLocked ? (
              <AlertTriangle className="w-3.5 h-3.5 text-red-700" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-emerald-800" />
            )}
            <span>حالة قفل خزينة السحب</span>
          </div>
          <div className={`font-black text-sm ${status?.vaultLocked ? 'text-red-900' : 'text-emerald-950'}`}>
            {status?.vaultLocked
              ? `مجمد أمنياً (${status.lockMinutesRemaining} د)`
              : 'محمي ومؤمن · حد 3 محاولات'}
          </div>
          <div className="text-[11px] text-stone-600 tabular-nums">
            هجمات XSS/حقن محجوبة: {status?.metrics.xssAndInjectionBlocked ?? 0}
          </div>
        </div>
      </div>

      {/* 3-Pillar Legal, Scientific & Mathematical Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pillar 1: Owner Withdrawal Zero-Cloning Vault */}
        <div className="rounded-xl border border-stone-200 bg-stone-900 text-stone-100 p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
            <Lock className="w-4 h-4 shrink-0" />
            <span>1. حماية كود سحب المالك (ممنوع الاستنساخ)</span>
          </div>
          <ul className="space-y-2 text-xs text-stone-300 leading-relaxed">
            <li>
              <strong className="text-white">• استخدام وحيد وحرق فوري:</strong> يُحرق الرمز برمجياً فور الاستعمال الأول وأي محاولة إعادة إرسال أو استنساخ تُرفض وتُسجل.
            </li>
            <li>
              <strong className="text-white">• ربط تشفيري HMAC-SHA256:</strong> الكود مربوط بالبريد <span className="font-mono text-amber-300">{status?.authorizedEmailMasked || 'محمي (القانون 18-07)'}</span> وبصمة المتصفح والمبلغ ورقم الحساب؛ تغيير أي حرف يبطله فوراً.
            </li>
            <li>
              <strong className="text-white">• سرية مطلقة ومؤقت 5 دقائق:</strong> لا يُعاد الرمز أبداً في استجابات HTTP ولا المتصفح، ويُجمّد الحساب 15 دقيقة بعد 3 محاولات خاطئة.
            </li>
          </ul>
        </div>

        {/* Pillar 2: Merchant Legal & Mathematical Protection */}
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-3">
          <div className="flex items-center gap-2 text-stone-950 font-black text-sm">
            <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>2. حماية التجار (القانون والمعادلات الرياضية)</span>
          </div>
          <ul className="space-y-2 text-xs text-stone-700 leading-relaxed">
            <li>
              <strong className="text-stone-950">• معادلة صافي الربح المضمون:</strong>{' '}
              <span className="font-mono text-emerald-900 font-bold" dir="ltr">
                R = P × (1 - r)
              </span>{' '}
              حيث صافي التاجر بين <strong>97% و 99%</strong> ومقفل خوارزمياً ضد أي اقتطاع تعسفي.
            </li>
            <li>
              <strong className="text-stone-950">• منع الإرجاع الكيدي والسرقة:</strong> محضر معاينة بالسنتيمتر (تفاوت{' '}
              <span className="font-mono font-bold" dir="ltr">
                |Δ| ≤ 1.5 cm
              </span>
              ) وتوثيق الاستلام قبل الإرجاع، ما يمنع استبدال أو سرقة الطرود.
            </li>
            <li>
              <strong className="text-stone-950">• كشف اللصوص رياضياً:</strong> نموذج وزن المخاطر{' '}
              <span className="font-mono font-bold" dir="ltr">
                S = Σ wᵢxᵢ ≥ 70%
              </span>{' '}
              يعزل المشترين الكيديين وتكرار الإلغاء الوهمي تلقائياً، مع سندات صرف موقعة بـ SHA-256.
            </li>
          </ul>
        </div>

        {/* Pillar 3: Buyer Legal & Scientific Protection */}
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-3">
          <div className="flex items-center gap-2 text-stone-950 font-black text-sm">
            <ShoppingBag className="w-4 h-4 text-amber-700 shrink-0" />
            <span>3. حماية المشترين (الضمان والعلم والإحصاء)</span>
          </div>
          <ul className="space-y-2 text-xs text-stone-700 leading-relaxed">
            <li>
              <strong className="text-stone-950">• حساب الضمان المحايد (Escrow Lock):</strong> تُحجز أموال المشتري ولا تُحرر للبائع إلا بعد المعاينة الفعلية ومطابقة القياس وفق القانون 18-05.
            </li>
            <li>
              <strong className="text-stone-950">• المعايرة الفيزيائية (القانون 09-03):</strong> مطابقة جدول المقاسات بالسنتيمتر وكثافة القماش (<span className="font-mono font-bold">GSM</span>) لمنع الغش التجاري.
            </li>
            <li>
              <strong className="text-stone-950">• الكشف الإحصائي وحماية البيانات (18-07):</strong> كشف التلاعب بالأسعار عبر الانحراف المعياري{' '}
              <span className="font-mono font-bold" dir="ltr">
                Z = (x - μ) / σ
              </span>{' '}
              وإخفاء أرقام الهواتف والحسابات مع جدار XSS و Rate-Limit.
            </li>
          </ul>
        </div>
      </div>

      {/* Footer note & Recent Anti-Clone Audit Events */}
      {status?.recentAntiCloneEvents && status.recentAntiCloneEvents.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-2">
          <div className="text-xs font-black text-stone-900 flex items-center gap-1.5">
            <Calculator className="w-4 h-4 text-stone-700" />
            <span>سجل المراقبة الأمنية المباشر لعمليات السحب والاستنساخ</span>
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {status.recentAntiCloneEvents.slice(0, 5).map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] bg-white border border-stone-200 rounded-lg px-3 py-2"
              >
                <span className="font-semibold text-stone-800">{ev.detail}</span>
                <span className="font-mono text-stone-500 shrink-0 tabular-nums">
                  {ev.eventType} · {ev.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500 pt-1">
        <Scale className="w-3.5 h-3.5 text-stone-600 shrink-0" />
        <span>
          جميع الآليات مطابقة للمعايير القياسية العالمية لحماية التجارة الإلكترونية (HMAC Single-Use OTP · Escrow Settlement · Constant-Time Verification · Z-Score Anti-Fraud) والقانون الجزائري 18-05 و 18-07 و 09-03.
        </span>
      </div>
    </section>
  );
};
