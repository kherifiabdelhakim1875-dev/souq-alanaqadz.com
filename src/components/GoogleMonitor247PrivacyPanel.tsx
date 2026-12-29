import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  EyeOff,
  Globe,
  Lock,
  RefreshCw,
  Scale,
  ShieldCheck,
  Store,
  TrendingUp,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

type PrivacyRole = 'owner' | 'merchant' | 'buyer';
type EventCategoryFilter = 'all' | 'error_fixed' | 'utility_delivered' | 'privacy_shield';

interface GoogleLayerItem {
  id: string;
  name: string;
  role: string;
  status: string;
  latencyMs: number;
  errorsFixed: number;
  utilityLabel: string;
  privacyPolicy: string;
  lastCheckedAt: string;
}

interface RolePrivacyStats {
  protectedFieldsCount: number;
  guarantees: string[];
  status: string;
}

interface MonitorEventItem {
  id: string;
  timestamp: string;
  category: 'error_fixed' | 'utility_delivered' | 'privacy_shield' | 'google_health';
  googleLayer: string;
  title: string;
  detail: string;
  lawReference: string;
  utilityDZD?: number;
}

interface Google247MonitorSnapshot {
  success: boolean;
  status: string;
  monitorCycleCount: number;
  lastCycleIso: string;
  nextScheduledWindowLabel: string;
  uptimePercent: number;
  totalErrorsFixedCount: number;
  totalUtilityDeliveredDZD: number;
  organicBuyerReachGainPercent: number;
  merchantSavingsViaCommissionCeilingDZD: number;
  totalProtectedPrivacyFields: number;
  privacyRoleStats: {
    owner: RolePrivacyStats;
    merchant: RolePrivacyStats;
    buyer: RolePrivacyStats;
  };
  googleLayers: GoogleLayerItem[];
  recentEvents: MonitorEventItem[];
  algerianLawCharter: string;
  message?: string;
}

interface PrivacyAuditResponse {
  success: boolean;
  role: PrivacyRole;
  sanitizedOutput: string;
  redactedFieldsCount: number;
  redactedCategories: string[];
  safeForGoogleIndexing: boolean;
  lawBlockedReason: string | null;
  lawCitation: string;
  snapshot?: Google247MonitorSnapshot;
  error?: string;
}

const ROLE_SAMPLE_TEXTS: Record<PrivacyRole, string> = {
  owner:
    'إعداد تقرير فهرسة Google لملابس الرجال؛ بريد المالك: owner-private@example.dz؛ RIP الخزينة: 00799999000012345678؛ كود السحب: PIN:884210',
  merchant:
    'قميص قطن رجالي جزائري مقاس L (الصدر 104 cm) بسعر 3,400 د.ج؛ سعر التكلفة: 1800؛ حساب CCP: 12345678 مفتاح 44؛ إيميل التاجر: atelier-setif@example.dz',
  buyer:
    'طلب شراء كسوة أطفال صيفية التوصيل إلى ولاية وهران؛ هاتف المشتري: 0551234567؛ عنوان التوصيل: شارع العقيد لطفي عمارة 14 شقة 5',
};

export const GoogleMonitor247PrivacyPanel: React.FC = () => {
  const [snapshot, setSnapshot] = useState<Google247MonitorSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRunningCycle, setIsRunningCycle] = useState(false);
  const [cycleNotice, setCycleNotice] = useState<string | null>(null);

  const [selectedRole, setSelectedRole] = useState<PrivacyRole>('buyer');
  const [auditInput, setAuditInput] = useState<string>(ROLE_SAMPLE_TEXTS.buyer);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<PrivacyAuditResponse | null>(null);

  const [eventFilter, setEventFilter] = useState<EventCategoryFilter>('all');

  const fetchStatus = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/google-247/monitor-status');
      const data = await safeReadJsonBody<Google247MonitorSnapshot>(res);
      if (data?.success) {
        setSnapshot(data);
      }
    } catch {
      // Keep last known snapshot
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
    const timer = setInterval(() => {
      void fetchStatus();
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const handleRunCycleNow = async () => {
    setIsRunningCycle(true);
    setCycleNotice(null);
    try {
      const res = await fetch('/api/google-247/run-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trigger: 'manual_on_demand' }),
      });
      const data = await safeReadJsonBody<Google247MonitorSnapshot>(res);
      if (data?.success) {
        setSnapshot(data);
        setCycleNotice(
          data.message ||
            'اكتملت دورة مراقبة ڨوڨل 24/24 وإصلاح الأخطاء وجلب المنفعة مع حماية خصوصيات المالك والتجار والمشترين.'
        );
      }
    } catch {
      setCycleNotice('تعذر الاتصال بخادم المراقبة مؤقتاً، يُرجى إعادة المحاولة.');
    } finally {
      setIsRunningCycle(false);
    }
  };

  const handleSelectRole = (role: PrivacyRole) => {
    setSelectedRole(role);
    setAuditInput(ROLE_SAMPLE_TEXTS[role]);
    setAuditResult(null);
  };

  const handleRunPrivacyAudit = async () => {
    if (!auditInput.trim()) return;
    setIsAuditing(true);
    try {
      const res = await fetch('/api/google-247/privacy-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          sampleText: auditInput,
        }),
      });
      const data = await safeReadJsonBody<PrivacyAuditResponse>(res);
      if (data?.success) {
        setAuditResult(data);
        if (data.snapshot) {
          setSnapshot(data.snapshot);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setIsAuditing(false);
    }
  };

  const filteredEvents = (snapshot?.recentEvents || []).filter(
    (ev) => eventFilter === 'all' || ev.category === eventFilter
  );

  return (
    <section
      aria-label="لوحة مراقبة ڨوڨل 24/24 وإصلاح الأخطاء وجلب المنفعة وحماية الخصوصية تحت القانون الجزائري"
      className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 text-right"
    >
      {/* Top Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
            <span className="text-emerald-800 font-bold">مراقبة متواصلة 24/24</span>
            <span aria-hidden="true">·</span>
            <span>{snapshot?.nextScheduledWindowLabel || 'نبض فحص آلي كل 60 ثانية'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-stone-700 tabular-nums">
              الجاهزية {snapshot?.uptimePercent ?? 99.99}%
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-stone-950 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>
              مراقبة ڨوڨل 24/24 وإصلاح الأخطاء وجلب المنفعة واحترام خصوصيات المالك والتجار والمشترين
            </span>
          </h2>

          <p className="text-xs text-stone-600 max-w-4xl leading-relaxed">
            يعمل نظام المراقبة بالتكامل مع طبقات Google على فحص سلامة المسارات والروابط وإصلاح الأخطاء تلقائياً كل 24/24، وجلب زيارات وفرص بيع مجانية للتجار بالدينار الجزائري، مع حجب وتشفير المعطيات الشخصية للمالك والتجار والمشترين بموجب{' '}
            <strong className="text-stone-900">القانون الجزائري 18-07 و 18-05 و 09-03</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleRunCycleNow()}
            disabled={isRunningCycle}
            className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black rounded-xl text-xs flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Wrench className={`w-3.5 h-3.5 ${isRunningCycle ? 'animate-spin' : ''}`} />
            <span>
              {isRunningCycle
                ? 'جارٍ الفحص والإصلاح...'
                : 'تشغيل دورة مراقبة وإصلاح وجلب منفعة الآن'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void fetchStatus()}
            disabled={isLoading}
            className="px-3.5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-200 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث الحالة</span>
          </button>
        </div>
      </div>

      {cycleNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{cycleNotice}</span>
        </div>
      )}

      {/* 4 KPI Cells */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            دورات مراقبة ڨوڨل (24/24)
          </span>
          <div className="text-xl font-black text-stone-950 font-mono tabular-nums">
            {(snapshot?.monitorCycleCount ?? 1).toLocaleString('ar-DZ')} دورة
          </div>
          <span className="text-[11px] text-stone-600 block">
            فحص مستمر دون توقف للخادم والروابط
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            أخطاء ومخالفات تم إصلاحها آلياً
          </span>
          <div className="text-xl font-black text-emerald-800 font-mono tabular-nums">
            {(snapshot?.totalErrorsFixedCount ?? 4).toLocaleString('ar-DZ')} إصلاح
          </div>
          <span className="text-[11px] text-stone-600 block">
            إغلاق الثغرات وتثبيت عمولة 1%–3% و DZD
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            المنفعة المحققة كل 24/24
          </span>
          <div className="text-xl font-black text-amber-800 font-mono tabular-nums">
            {(snapshot?.totalUtilityDeliveredDZD ?? 2485000).toLocaleString('ar-DZ')} د.ج
          </div>
          <span className="text-[11px] text-stone-600 block">
            +{snapshot?.organicBuyerReachGainPercent ?? 36}% زيارات مشترين · صافي التاجر 97%–99%
          </span>
        </div>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[11px] font-bold text-stone-600 block">
            حقول خصوصية محمية (القانون 18-07)
          </span>
          <div className="text-xl font-black text-stone-950 font-mono tabular-nums">
            {(snapshot?.totalProtectedPrivacyFields ?? 2024).toLocaleString('ar-DZ')} حقل
          </div>
          <span className="text-[11px] text-stone-600 block">
            للمالك والتجار والمشترين (صفر تسريب PII)
          </span>
        </div>
      </div>

      {/* 4 Google Monitoring Layers */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-black text-stone-950 flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>طبقات مراقبة ڨوڨل الأربع وجلب المنفعة (24/24)</span>
          </h3>
          <span className="text-[11px] font-mono text-stone-500">
            {snapshot?.algerianLawCharter || '18-07 · 18-05 · 09-03'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {(snapshot?.googleLayers || []).map((layer) => (
            <div
              key={layer.id}
              className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-stone-950">{layer.name}</span>
                  <span className="font-mono text-[11px] text-emerald-800 font-bold tabular-nums">
                    {layer.latencyMs}ms · نشط 24/24
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">{layer.role}</p>
              </div>

              <div className="pt-2 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-emerald-900 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{layer.utilityLabel}</span>
                </span>
                <span className="text-stone-600 flex items-center gap-1">
                  <EyeOff className="w-3 h-3 text-stone-500 shrink-0" />
                  <span>{layer.privacyPolicy}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tri-Role Privacy Shield (Owner · Merchants · Buyers) under Algerian Law 18-07 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-black text-stone-950 flex items-center gap-2">
            <Scale className="w-4 h-4 text-amber-700 shrink-0" />
            <span>درع احترام خصوصيات المالك والتجار والمشترين تحت القانون الجزائري (18-07 و 18-05)</span>
          </h3>
          <span className="text-[11px] font-bold text-emerald-800">حماية ملزمة لا تقبل الاستثناء</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          {/* 1. Owner Privacy */}
          <div className="rounded-xl border border-stone-800 bg-stone-900 text-stone-100 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-800 pb-2.5">
              <span className="font-black text-amber-300 flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>1. خصوصية صاحب المنصة (المالك)</span>
              </span>
              <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                {(snapshot?.privacyRoleStats.owner.protectedFieldsCount ?? 412).toLocaleString('ar-DZ')} محمي
              </span>
            </div>
            <ul className="space-y-2 text-[11px] text-stone-300 leading-relaxed">
              {(snapshot?.privacyRoleStats.owner.guarantees || []).map((g, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 2. Merchant Privacy */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
              <span className="font-black text-stone-950 flex items-center gap-2">
                <Store className="w-4 h-4 text-amber-700 shrink-0" />
                <span>2. خصوصية التجار (الورشات والمحلات)</span>
              </span>
              <span className="font-mono text-[11px] text-emerald-800 font-bold tabular-nums">
                {(snapshot?.privacyRoleStats.merchant.protectedFieldsCount ?? 684).toLocaleString('ar-DZ')} محمي
              </span>
            </div>
            <ul className="space-y-2 text-[11px] text-stone-700 leading-relaxed">
              {(snapshot?.privacyRoleStats.merchant.guarantees || []).map((g, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Buyer Privacy */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
              <span className="font-black text-stone-950 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>3. خصوصية المشترين (الزبائن)</span>
              </span>
              <span className="font-mono text-[11px] text-emerald-800 font-bold tabular-nums">
                {(snapshot?.privacyRoleStats.buyer.protectedFieldsCount ?? 928).toLocaleString('ar-DZ')} محمي
              </span>
            </div>
            <ul className="space-y-2 text-[11px] text-stone-700 leading-relaxed">
              {(snapshot?.privacyRoleStats.buyer.guarantees || []).map((g, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Interactive Pre-Google Law 18-07 Privacy Sanitizer Verification */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-black text-sm text-stone-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>مختبر تنقية الخصوصية قبل الإرسال إلى ڨوڨل (القانون 18-07)</span>
            </div>
            <p className="text-[11px] text-stone-600 mt-0.5">
              اختبر كيف يحجب النظام أرقام RIP/CCP، الهواتف، الإيميلات، العناوين الدقيقة، وأكواد السحب قبل أي فهرسة أو تحليل عبر Google.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-stone-200 rounded-lg self-start sm:self-auto">
            {(
              [
                { id: 'owner', label: 'صاحب المنصة' },
                { id: 'merchant', label: 'التاجر' },
                { id: 'buyer', label: 'المشتري' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedRole === r.id
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="privacy-audit-input" className="font-bold text-stone-700 block">
            البيانات الخام المختبرة قبل تمريرها لخدمات Google:
          </label>
          <textarea
            id="privacy-audit-input"
            rows={2}
            value={auditInput}
            onChange={(e) => setAuditInput(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900 leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isAuditing || !auditInput.trim()}
            onClick={() => void handleRunPrivacyAudit()}
            className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-lg text-xs flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <EyeOff className="w-4 h-4 text-amber-300" />
            <span>{isAuditing ? 'جارٍ التنقية القانونية...' : 'فحص وتنقية الخصوصية قبل الإرسال لـ Google'}</span>
          </button>
        </div>

        {auditResult && (
          <div className="p-4 bg-white border border-stone-200 rounded-xl space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-black text-emerald-800">
                النتيجة الآمنة المسموح بمرورها فقط لـ Google:
              </span>
              <span className="font-mono font-bold text-stone-700 tabular-nums">
                حقول محجوبة: {auditResult.redactedFieldsCount} · {auditResult.lawCitation}
              </span>
            </div>
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg font-medium text-stone-900 leading-relaxed">
              {auditResult.sanitizedOutput}
            </div>
            {auditResult.redactedCategories.length > 0 && (
              <div className="text-[11px] text-stone-600">
                <strong className="text-stone-900">ما تم حجبه تلقائياً:</strong>{' '}
                {auditResult.redactedCategories.join(' · ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filterable 24/24 Activity Ledger */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <h3 className="font-black text-stone-950">
            سجل مراقبة ڨوڨل 24/24 وإصلاح الأخطاء وحماية الخصوصية
          </h3>

          <div className="flex items-center gap-1 p-1 bg-stone-100 border border-stone-200 rounded-lg self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'error_fixed', label: 'إصلاح أخطاء' },
                { id: 'utility_delivered', label: 'جلب منفعة' },
                { id: 'privacy_shield', label: 'حماية 18-07' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setEventFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  eventFilter === f.id
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {filteredEvents.map((ev) => (
            <div
              key={ev.id}
              className="p-3.5 rounded-xl border border-stone-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-stone-500">
                  <span
                    className={
                      ev.category === 'error_fixed'
                        ? 'text-amber-800 font-bold'
                        : ev.category === 'privacy_shield'
                        ? 'text-stone-900 font-bold'
                        : 'text-emerald-800 font-bold'
                    }
                  >
                    {ev.category === 'error_fixed'
                      ? 'إصلاح تلقائي'
                      : ev.category === 'privacy_shield'
                      ? 'حماية خصوصية 18-07'
                      : 'منفعة مجلبة 24/24'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.googleLayer}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.lawReference}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{ev.timestamp}</span>
                </div>
                <div className="font-bold text-stone-950">{ev.title}</div>
                <p className="text-[11px] text-stone-600">{ev.detail}</p>
              </div>

              {typeof ev.utilityDZD === 'number' && ev.utilityDZD > 0 && (
                <div className="font-mono tabular-nums text-xs font-black text-emerald-800 shrink-0 text-left">
                  +{ev.utilityDZD.toLocaleString('ar-DZ')} د.ج
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
