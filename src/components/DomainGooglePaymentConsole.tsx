import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Coins,
  Cpu,
  Globe,
  Play,
  Receipt,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import type {
  DomainGoogleConsoleSnapshot,
  DomainGoogleFundingSource,
  DomainGoogleObligationSchedule,
  DomainGoogleScheduleCadence,
  DomainGoogleSmartVerificationItem,
} from '../types';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { OwnerOffPlatformConfirmedLedgerPanel } from './OwnerOffPlatformConfirmedLedgerPanel';

interface DomainGooglePaymentConsoleProps {
  onSynced?: () => void;
  onUnlockOwnerVault?: () => void;
}

const CADENCE_LABELS: Record<DomainGoogleScheduleCadence, string> = {
  before_expiry_window: 'تجديد ذكي قبل انتهاء الصلاحية',
  monthly_auto: 'جدولة شهرية تلقائية',
  on_expiry_date: 'عند حلول تاريخ الانتهاء تماماً',
  manual_only: 'تنفيذ يدوي بأمر المالك فقط',
};

export const DomainGooglePaymentConsole: React.FC<DomainGooglePaymentConsoleProps> = ({
  onSynced,
  onUnlockOwnerVault,
}) => {
  const [consoleData, setConsoleData] = useState<DomainGoogleConsoleSnapshot | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'OBL-CLOUD-RUN',
    'OBL-GEMINI-AI',
  ]);
  const [globalAutoScheduleEnabled, setGlobalAutoScheduleEnabled] = useState<boolean>(true);
  const [defaultCadence, setDefaultCadence] = useState<DomainGoogleScheduleCadence>('before_expiry_window');
  const [defaultLeadDaysBeforeExpiry, setDefaultLeadDaysBeforeExpiry] = useState<number>(14);
  const [fundingSource, setFundingSource] = useState<DomainGoogleFundingSource>('collected_balance_and_reserve');
  const [preserveMinBaridiMobThreshold, setPreserveMinBaridiMobThreshold] = useState<boolean>(true);
  const [allowEarlyRenewal, setAllowEarlyRenewal] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isSavingSchedule, setIsSavingSchedule] = useState<boolean>(false);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const applyConsoleSnapshot = (data: any, preserveLocalSelection = true) => {
    if (!data?.schedulerConfig || !Array.isArray(data?.items)) return;
    setConsoleData(data as DomainGoogleConsoleSnapshot);
    setGlobalAutoScheduleEnabled(Boolean(data.schedulerConfig.globalAutoScheduleEnabled));
    if (data.schedulerConfig.defaultCadence) {
      setDefaultCadence(data.schedulerConfig.defaultCadence);
    }
    if (typeof data.schedulerConfig.defaultLeadDaysBeforeExpiry === 'number') {
      setDefaultLeadDaysBeforeExpiry(data.schedulerConfig.defaultLeadDaysBeforeExpiry);
    }
    if (data.schedulerConfig.fundingSource) {
      setFundingSource(data.schedulerConfig.fundingSource);
    }
    if (typeof data.schedulerConfig.preserveMinBaridiMobThreshold === 'boolean') {
      setPreserveMinBaridiMobThreshold(data.schedulerConfig.preserveMinBaridiMobThreshold);
    }
    if (typeof data.schedulerConfig.allowEarlyRenewal === 'boolean') {
      setAllowEarlyRenewal(data.schedulerConfig.allowEarlyRenewal);
    }
    if (!preserveLocalSelection && Array.isArray(data.smartVerification?.selectedIds)) {
      setSelectedIds(data.smartVerification.selectedIds);
    }
  };

  const fetchConsoleState = async (customSelected?: string[]) => {
    setIsLoading(true);
    try {
      const ids = customSelected ?? selectedIds;
      const query = ids.length > 0 ? `?selectedIds=${encodeURIComponent(ids.join(','))}` : '';
      const res = await fetch(`/api/infrastructure/domain-google/console${query}`);
      if (!res.ok) return;
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        applyConsoleSnapshot(data, true);
      }
    } catch {
      // preserve current snapshot
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchConsoleState();
    const handleExternalSync = () => {
      void fetchConsoleState();
    };
    window.addEventListener('dz_domain_synced', handleExternalSync);
    window.addEventListener('dz_platform_rights_credited', handleExternalSync);
    window.addEventListener('dz_subscription_rights_collected', handleExternalSync);
    window.addEventListener('dz_zero_base_autopay_updated', handleExternalSync);
    return () => {
      window.removeEventListener('dz_domain_synced', handleExternalSync);
      window.removeEventListener('dz_platform_rights_credited', handleExternalSync);
      window.removeEventListener('dz_subscription_rights_collected', handleExternalSync);
      window.removeEventListener('dz_zero_base_autopay_updated', handleExternalSync);
    };
  }, []);

  const handleToggleSelectId = (id: string) => {
    const nextIds = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id];
    setSelectedIds(nextIds);
    void fetchConsoleState(nextIds);
  };

  const handleSelectQuickSet = (mode: 'all' | 'due_only') => {
    if (!consoleData) return;
    const nextIds =
      mode === 'all'
        ? consoleData.items.map((i) => i.id)
        : consoleData.items.filter((i) => i.isDueOrExpired || i.withinLeadWindow).map((i) => i.id);
    const finalIds = nextIds.length > 0 ? nextIds : consoleData.items.map((i) => i.id);
    setSelectedIds(finalIds);
    void fetchConsoleState(finalIds);
  };

  const handleRunSmartVerify = async (useGeminiAi = true) => {
    setIsVerifying(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/infrastructure/domain-google/smart-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          selectedIds,
          fundingSource,
          preserveMinThreshold: preserveMinBaridiMobThreshold,
          allowEarlyRenewal,
          useGeminiAi,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.status === 401 || res.status === 403) {
        setFeedback({
          ok: false,
          text: data?.error || 'يرجى فك قفل خزينة المالك بالكود الشخصي لتشغيل التحقق الذكي البرمجي.',
        });
        onUnlockOwnerVault?.();
        return;
      }
      if (data?.success) {
        applyConsoleSnapshot(data, true);
        setFeedback({
          ok: data.smartVerification?.overallVerdict !== 'insufficient_balance',
          text: data.smartVerification?.smartHeadlineAr || 'تم التحقق الذكي من الأرصدة وتواريخ الانتهاء بنجاح.',
        });
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر إتمام التحقق الذكي حالياً.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بمحرك التحقق الذكي.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSaveSchedule = async (runAutoDueCheckNow = false) => {
    setIsSavingSchedule(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/infrastructure/domain-google/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          globalAutoScheduleEnabled,
          defaultCadence,
          defaultLeadDaysBeforeExpiry,
          fundingSource,
          preserveMinBaridiMobThreshold,
          allowEarlyRenewal,
          selectedIds,
          runAutoDueCheckNow,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.status === 401 || res.status === 403) {
        setFeedback({
          ok: false,
          text: data?.error || 'يرجى فك قفل خزينة المالك لحفظ أو تشغيل الجدولة البرمجية.',
        });
        onUnlockOwnerVault?.();
        return;
      }
      if (data?.success) {
        applyConsoleSnapshot(data, true);
        setFeedback({ ok: true, text: data.message || 'تم تحديث الجدولة البرمجية بنجاح.' });
        if (data.scheduledExecutionResult?.executed) {
          onSynced?.();
          window.dispatchEvent(new CustomEvent('dz_domain_synced'));
        }
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر حفظ إعدادات الجدولة.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بمحرك الجدولة.' });
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleToggleItemSchedule = async (item: DomainGoogleObligationSchedule) => {
    setIsSavingSchedule(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/infrastructure/domain-google/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          selectedIds,
          perItemUpdates: [
            {
              id: item.id,
              autoScheduleEnabled: !item.autoScheduleEnabled,
            },
          ],
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.status === 401 || res.status === 403) {
        setFeedback({
          ok: false,
          text: data?.error || 'يرجى فتح قفل خزينة المالك لتعديل جدولة الخدمة.',
        });
        onUnlockOwnerVault?.();
        return;
      }
      if (data?.success) {
        applyConsoleSnapshot(data, true);
        setFeedback({
          ok: true,
          text: !item.autoScheduleEnabled
            ? `تم تفعيل الجدولة الآلية لـ (${item.title}).`
            : `تم تحويل (${item.title}) إلى تنفيذ يدوي فقط.`,
        });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر تحديث جدولة العنصر.' });
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleExecutePayment = async (targetIds: string[], labelKey: string) => {
    if (targetIds.length === 0) {
      setFeedback({ ok: false, text: 'يرجى تحديد نطاق أو اشتراك واحد على الأقل للتنفيذ.' });
      return;
    }
    setExecutingId(labelKey);
    setFeedback(null);
    try {
      const res = await fetch('/api/infrastructure/domain-google/execute-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          obligationIds: targetIds,
          fundingSource,
          preserveMinThreshold: preserveMinBaridiMobThreshold,
          allowEarlyRenewal,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.status === 401 || res.status === 403) {
        setFeedback({
          ok: false,
          text: data?.error || 'يرجى فتح خزينة المالك بالكود الشخصي لتنفيذ الدفع من الرصيد المحصل.',
        });
        onUnlockOwnerVault?.();
        return;
      }
      if (data?.success) {
        applyConsoleSnapshot(data, true);
        setFeedback({ ok: true, text: data.message });
        onSynced?.();
        window.dispatchEvent(new CustomEvent('dz_domain_synced'));
      } else {
        if (data?.smartVerification && consoleData) {
          setConsoleData({ ...consoleData, smartVerification: data.smartVerification });
        }
        setFeedback({ ok: false, text: data?.error || 'تعذر تنفيذ الدفع بعد التحقق الذكي.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بمحرك الدفع المباشر.' });
    } finally {
      setExecutingId(null);
    }
  };

  const verification = consoleData?.smartVerification;
  const balances = consoleData?.balances;
  const items = consoleData?.items || [];
  const receipts = consoleData?.directPaymentReceipts || [];

  const getVerifiedMeta = (id: string): DomainGoogleSmartVerificationItem | undefined =>
    verification?.items.find((v) => v.obligationId === id);

  const renderServiceIcon = (serviceType: DomainGoogleObligationSchedule['serviceType']) => {
    if (serviceType === 'domain_dz' || serviceType === 'domain_com') {
      return <Globe className="w-4 h-4 text-emerald-700 shrink-0" />;
    }
    if (serviceType === 'google_cloud') {
      return <Server className="w-4 h-4 text-sky-700 shrink-0" />;
    }
    return <Cpu className="w-4 h-4 text-amber-600 shrink-0" />;
  };

  return (
    <section
      data-testid="domain-google-scheduler-console"
      className="bg-white rounded-2xl border-2 border-stone-900/15 p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-stone-950 text-amber-300 text-[11px] font-black">
            <CalendarClock className="w-3.5 h-3.5" />
            <span>وحدة التحكم البرمجية · جدولة وتنفيذ من الرصيد المحصل</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-stone-950">
            دفع اشتراكات سيرفر ڨوڨل مباشرة (مع إلغاء رسوم النطاق حتى التوسع التدريجي) + التحقق الذكي
          </h3>
          <p className="text-xs text-stone-600 max-w-3xl leading-relaxed">
            تم إلغاء دفع رسوم النطاق من المنصة (<span className="font-mono font-bold text-emerald-800">0 د.ج</span>) والاقتصار على <span className="font-bold text-stone-900">سيرفر ڨوڨل فقط (Google Cloud Run &amp; Gemini AI)</span> إلى غاية التوسع التدريجي، مع الجدولة الذكية وفحص الأرصدة وحماية عتبة السحب الأسبوعي.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="domain-google-smart-verify-btn"
            onClick={() => void handleRunSmartVerify(true)}
            disabled={isVerifying || isLoading}
            className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-amber-300 text-xs font-black flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isVerifying ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isVerifying ? 'جارٍ التحقق الذكي...' : 'تشغيل التحقق الذكي (رصيد + انتهاء الصلاحية)'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('dz_open_hostarts_domain'))}
            className="px-3 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-700" />
            <span>تسهيل نطاق souq-alanaqadz.com (Hostarts)</span>
          </button>

          <button
            type="button"
            onClick={() => void fetchConsoleState()}
            disabled={isLoading}
            className="px-3 py-2.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="تحديث القراءات"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {/* Live Balances & Verification KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70">
          <div className="flex items-center justify-between text-emerald-900 font-bold text-[11px]">
            <span>الرصيد المحصل المتاح بالمنصة</span>
            <Wallet className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-black text-emerald-950 font-mono tabular-nums mt-1">
            {(balances?.collectedBalanceAvailableDZD ?? 0).toLocaleString('ar-DZ')} د.ج
          </p>
          <span className="text-[11px] text-emerald-800 font-medium">
            + احتياطي تشغيل: {(balances?.reserveAvailableDZD ?? 0).toLocaleString('ar-DZ')} د.ج
          </span>
        </div>

        <div className="p-4 rounded-xl border border-stone-200 bg-stone-50">
          <div className="flex items-center justify-between text-stone-700 font-bold text-[11px]">
            <span>تكلفة العناصر المحددة (المستحقة)</span>
            <Coins className="w-4 h-4 text-stone-700" />
          </div>
          <p className="text-2xl font-black text-stone-950 font-mono tabular-nums mt-1">
            {(verification?.payableTotalCostDZD ?? 0).toLocaleString('ar-DZ')} د.ج
          </p>
          <span className="text-[11px] text-stone-600 font-medium">
            {verification?.payableCount ?? 0} قابلة للدفع من أصل {selectedIds.length} محدد (تغطية {verification?.coveragePercent ?? 100}%)
          </span>
        </div>

        <div className="p-4 rounded-xl border border-stone-200 bg-white">
          <div className="flex items-center justify-between text-stone-700 font-bold text-[11px]">
            <span>الرصيد المحصل المتبقي بعد التنفيذ</span>
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-black text-stone-950 font-mono tabular-nums mt-1">
            {(verification?.postPaymentCollectedBalanceDZD ?? balances?.collectedBalanceAvailableDZD ?? 0).toLocaleString('ar-DZ')} د.ج
          </p>
          <span
            className={`text-[11px] font-bold ${
              verification?.meetsMinBaridiMobThresholdAfterPayment ?? true
                ? 'text-emerald-700'
                : 'text-amber-700'
            }`}
          >
            {verification?.meetsMinBaridiMobThresholdAfterPayment ?? true
              ? 'يحافظ على عتبة السحب ≥ 500 د.ج'
              : 'أقل من عتبة السحب الأسبوعي (500 د.ج)'}
          </span>
        </div>

        <div
          className={`p-4 rounded-xl border ${
            verification?.overallVerdict === 'insufficient_balance'
              ? 'border-rose-300 bg-rose-50/70'
              : verification?.overallVerdict === 'ready_to_execute'
              ? 'border-stone-900 bg-stone-950 text-white'
              : 'border-emerald-300 bg-emerald-50/80'
          }`}
        >
          <div className="flex items-center justify-between font-bold text-[11px]">
            <span className={verification?.overallVerdict === 'ready_to_execute' ? 'text-stone-300' : 'text-stone-700'}>
              حالة التحقق الذكي
            </span>
            <CalendarClock
              className={`w-4 h-4 ${
                verification?.overallVerdict === 'ready_to_execute' ? 'text-amber-300' : 'text-emerald-700'
              }`}
            />
          </div>
          <p
            className={`text-base font-black mt-1.5 ${
              verification?.overallVerdict === 'ready_to_execute'
                ? 'text-amber-300'
                : verification?.overallVerdict === 'insufficient_balance'
                ? 'text-rose-900'
                : 'text-emerald-950'
            }`}
          >
            {verification?.overallVerdict === 'ready_to_execute'
              ? 'جاهز للتنفيذ الفوري ✅'
              : verification?.overallVerdict === 'insufficient_balance'
              ? 'محجوب: رصيد غير كافٍ ⚠️'
              : 'مجدول وساري المفعول 🛡️'}
          </p>
          <span
            className={`text-[10px] block mt-0.5 font-mono ${
              verification?.overallVerdict === 'ready_to_execute' ? 'text-stone-300' : 'text-stone-600'
            }`}
          >
            النافذة: {defaultLeadDaysBeforeExpiry} يوم قبل الانتهاء · {verification?.aiEngineUsed === 'gemini-4-hydrogen' ? 'Gemini AI' : 'Smart Auditor'}
          </span>
        </div>
      </div>

      {/* Programmatic Scheduling Controls */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="font-black text-stone-950 flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>ضبط قواعد الجدولة التلقائية ومصدر التمويل</span>
          </span>
          <label className="inline-flex items-center gap-2 font-bold text-stone-800 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={globalAutoScheduleEnabled}
              onChange={(e) => setGlobalAutoScheduleEnabled(e.target.checked)}
              className="w-4 h-4 accent-emerald-700 rounded"
            />
            <span>تفعيل الجدولة البرمجية الآلية 24/24</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-stone-700 mb-1">نمط الجدولة</label>
            <select
              value={defaultCadence}
              onChange={(e) => setDefaultCadence(e.target.value as DomainGoogleScheduleCadence)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold text-xs"
            >
              {Object.entries(CADENCE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-700 mb-1">نافذة السداد قبل الانتهاء</label>
            <select
              value={defaultLeadDaysBeforeExpiry}
              onChange={(e) => setDefaultLeadDaysBeforeExpiry(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold text-xs"
            >
              <option value={7}>قبل الانتهاء بـ 7 أيام</option>
              <option value={14}>قبل الانتهاء بـ 14 يوماً (موصى به)</option>
              <option value={30}>قبل الانتهاء بـ 30 يوماً</option>
              <option value={60}>قبل الانتهاء بـ 60 يوماً</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-stone-700 mb-1">مصدر الدفع المعتمد</label>
            <select
              value={fundingSource}
              onChange={(e) => setFundingSource(e.target.value as DomainGoogleFundingSource)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold text-xs"
            >
              <option value="collected_balance_and_reserve">الرصيد المحصل للمنصة + الاحتياطي</option>
              <option value="reserve_only">احتياطي التشغيل فقط (دون الرصيد المحصل)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-stone-200/80">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={preserveMinBaridiMobThreshold}
                onChange={(e) => setPreserveMinBaridiMobThreshold(e.target.checked)}
                className="w-3.5 h-3.5 accent-emerald-700 rounded"
              />
              <span>حماية عتبة بريدي موب (إبقاء ≥ 500 د.ج)</span>
            </label>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={allowEarlyRenewal}
                onChange={(e) => setAllowEarlyRenewal(e.target.checked)}
                className="w-3.5 h-3.5 accent-stone-900 rounded"
              />
              <span>السماح بالتجديد المبكر قبل نافذة الانتهاء</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="domain-google-save-schedule-btn"
              onClick={() => void handleSaveSchedule(false)}
              disabled={isSavingSchedule}
              className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-900 font-bold text-xs transition-colors cursor-pointer"
            >
              {isSavingSchedule ? 'جارٍ الحفظ...' : 'حفظ الجدولة'}
            </button>

            <button
              type="button"
              data-testid="domain-google-run-scheduled-btn"
              onClick={() => void handleSaveSchedule(true)}
              disabled={isSavingSchedule || !globalAutoScheduleEnabled}
              className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-400 text-white font-black text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>حفظ وتنفيذ المستحق حسب الجدولة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Smart Verification Detailed Report */}
      {verification && (
        <div
          data-testid="domain-google-smart-report"
          className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-2.5 text-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-black text-stone-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{verification.smartHeadlineAr}</span>
            </span>
            <span className="font-mono text-[10px] text-stone-500">
              {verification.verificationId} · تغطية {verification.coveragePercent}%
            </span>
          </div>
          <p className="text-stone-700 leading-relaxed">{verification.smartExplanationAr}</p>
          {verification.smartWarningsAr.length > 0 && (
            <ul className="space-y-1 text-[11px] text-amber-900 bg-amber-50/80 border border-amber-200 rounded-lg p-2.5">
              {verification.smartWarningsAr.map((w, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Domains & Google Subscriptions Interactive Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-black text-stone-900">
            قائمة رسوم النطاق واشتراكات ڨوڨل المربوطة بالرصيد المحصل ({items.length})
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectQuickSet('all')}
              className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-[11px] font-bold cursor-pointer"
            >
              تحديد الكل
            </button>
            <button
              type="button"
              onClick={() => handleSelectQuickSet('due_only')}
              className="px-2.5 py-1 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-[11px] font-bold cursor-pointer"
            >
              تحديد المستحق فقط
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full text-right text-xs border-collapse">
            <thead className="bg-stone-100 text-stone-800 border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-3 font-black w-10 text-center">تحديد</th>
                <th className="py-2.5 px-3 font-black">الخدمة / النطاق</th>
                <th className="py-2.5 px-3 font-black whitespace-nowrap">الرسوم</th>
                <th className="py-2.5 px-3 font-black whitespace-nowrap">تاريخ الانتهاء</th>
                <th className="py-2.5 px-3 font-black whitespace-nowrap">الجدولة</th>
                <th className="py-2.5 px-3 font-black">نتيجة التحقق الذكي</th>
                <th className="py-2.5 px-3 font-black whitespace-nowrap">تنفيذ مباشر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 bg-white">
              {items.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const meta = getVerifiedMeta(item.id);
                const isBusyThis = executingId === item.id;
                return (
                  <tr key={item.id} className={isSelected ? 'bg-emerald-50/25' : 'hover:bg-stone-50'}>
                    <td className="py-3 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectId(item.id)}
                        aria-label={`تحديد ${item.title}`}
                        className="w-4 h-4 accent-stone-900 rounded cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5">{renderServiceIcon(item.serviceType)}</span>
                        <div>
                          <div className="font-bold text-stone-950">{item.title}</div>
                          <div className="text-[11px] text-stone-500">
                            {item.partner} · {item.cycleLabel}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-black text-stone-950 tabular-nums whitespace-nowrap">
                      {item.costDZD.toLocaleString('ar-DZ')} د.ج
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono text-[11px] text-stone-800 tabular-nums">
                        {item.nextDueDateDisplay}
                      </div>
                      <span
                        className={`text-[10px] font-bold ${
                          item.isDueOrExpired
                            ? 'text-rose-700'
                            : item.withinLeadWindow
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {item.isDueOrExpired
                          ? 'مستحق الآن (0 يوم)'
                          : `متبقي ${item.daysRemaining} يوم`}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleToggleItemSchedule(item)}
                        disabled={isSavingSchedule}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                          item.autoScheduleEnabled
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                            : 'bg-stone-100 border-stone-300 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {item.autoScheduleEnabled ? 'مجدول آلياً' : 'يدوي فقط'}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      {meta ? (
                        <div className="space-y-0.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-black ${
                              meta.smartStatus === 'due_and_payable' || meta.smartStatus === 'scheduled_soon_payable'
                                ? 'bg-emerald-100 text-emerald-900'
                                : meta.smartStatus === 'insufficient_balance_blocked'
                                ? 'bg-rose-100 text-rose-900'
                                : 'bg-stone-100 text-stone-800'
                            }`}
                          >
                            {meta.smartStatusLabelAr}
                          </span>
                          <div className="text-[10px] text-stone-600">{meta.actionRecommendationAr}</div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-stone-500">حدد العنصر لفحص الرصيد والانتهاء</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleExecutePayment([item.id], item.id)}
                        disabled={Boolean(executingId)}
                        className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-amber-300 disabled:text-stone-500 text-[11px] font-black transition-colors cursor-pointer"
                      >
                        {isBusyThis ? 'جارٍ الدفع...' : 'دفع الآن'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Batch Execution CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-stone-950 text-white">
          <div className="text-xs space-y-0.5">
            <div className="font-black text-amber-300">
              التنفيذ البرمجي الموحد من الرصيد المحصل ({verification?.payableCount ?? 0} عناصر قابلة للدفع)
            </div>
            <div className="text-[11px] text-stone-300 tabular-nums">
              المبلغ المقرر سداده: <strong className="text-white">{(verification?.payableTotalCostDZD ?? 0).toLocaleString('ar-DZ')} د.ج</strong> · المتبقي في رصيد المنصة المحصل: <strong className="text-emerald-400">{(verification?.postPaymentCollectedBalanceDZD ?? balances?.collectedBalanceAvailableDZD ?? 0).toLocaleString('ar-DZ')} د.ج</strong>
            </div>
          </div>

          <button
            type="button"
            data-testid="domain-google-execute-payment-btn"
            onClick={() => void handleExecutePayment(selectedIds, 'batch')}
            disabled={Boolean(executingId) || selectedIds.length === 0 || verification?.overallVerdict === 'insufficient_balance'}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-stone-700 text-stone-950 disabled:text-stone-400 text-xs font-black flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            {executingId === 'batch' ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Coins className="w-4 h-4" />
            )}
            <span>
              {executingId === 'batch'
                ? 'جارٍ التنفيذ من الرصيد المحصل...'
                : `تنفيذ دفع المحدد الآن (${(verification?.payableTotalCostDZD ?? 0).toLocaleString('ar-DZ')} د.ج)`}
            </span>
          </button>
        </div>
      </div>

      {/* Direct Payment Receipts Ledger */}
      {receipts.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between font-black text-stone-900">
            <span className="flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-emerald-700" />
              <span>سجل المدفوعات المباشرة من الرصيد المحصل (SHA-256)</span>
            </span>
            <span className="font-mono text-[11px] text-emerald-800">{receipts.length} إيصال موثق</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto">
            {receipts.map((rec) => (
              <div key={rec.receiptId} className="bg-white border border-stone-200 rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-stone-950 truncate">{rec.title}</span>
                  <span className="font-mono font-black text-emerald-800 tabular-nums shrink-0">
                    -{rec.amountDZD.toLocaleString('ar-DZ')} د.ج
                  </span>
                </div>
                <div className="text-[11px] text-stone-600 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    من الرصيد المحصل: {rec.fundedFromCollectedBalanceDZD.toLocaleString('ar-DZ')} د.ج · احتياطي: {rec.fundedFromReserveDZD.toLocaleString('ar-DZ')} د.ج
                  </span>
                  <span className="font-mono text-emerald-700 font-bold">صالح حتى {rec.nextDueDateDisplay}</span>
                </div>
                <div className="font-mono text-[10px] text-stone-400 truncate">
                  {rec.receiptId} · متبقي محصل: {rec.remainingCollectedBalanceDZD.toLocaleString('ar-DZ')} د.ج · {rec.sha256Digest}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Permanent Off-Platform Owner Payments, Real Domain, Gemini 4 Hydrogen AI & Google Rights Confirmation */}
      <OwnerOffPlatformConfirmedLedgerPanel
        onSynced={() => {
          void fetchConsoleState();
          onSynced?.();
        }}
        onUnlockOwnerVault={onUnlockOwnerVault}
      />
    </section>
  );
};
