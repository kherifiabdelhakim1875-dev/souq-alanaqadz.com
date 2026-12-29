import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  FileCheck2,
  Globe,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Wallet,
  AlertTriangle,
} from 'lucide-react';
import type {
  OffPlatformOwnerConfirmedRecord,
  OffPlatformOwnerLedgerSummary,
  OffPlatformPaymentCategory,
  OffPlatformPaymentChannel,
} from '../types';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface OwnerOffPlatformConfirmedLedgerPanelProps {
  onSynced?: () => void;
  onUnlockOwnerVault?: () => void;
}

const CATEGORY_OPTIONS: Array<{
  id: OffPlatformPaymentCategory;
  labelAr: string;
  defaultProvider: string;
  defaultTitle: string;
  defaultChannel: OffPlatformPaymentChannel;
  defaultAmountDZD: number;
}> = [
  {
    id: 'off_platform_owner_payout',
    labelAr: 'دفع أموال خارج المنصة للمالك',
    defaultProvider: 'حساب المالك الشخصي المعتمد (خارج المنصة)',
    defaultTitle: 'تحويل ودفع مالي خارج المنصة متفق عليه للمالك',
    defaultChannel: 'baridimob_external',
    defaultAmountDZD: 25000,
  },
  {
    id: 'real_domain_purchase',
    labelAr: 'شراء دومين / نطاق حقيقي (.dz / .com)',
    defaultProvider: 'CERIST / NIC.dz & Google Cloud Domains',
    defaultTitle: 'شراء وتفعيل نطاق المنصة الرسمي الحقيقي',
    defaultChannel: 'visa_mastercard_google',
    defaultAmountDZD: 2400,
  },
  {
    id: 'gemini_4_hydrogen_ai_rights',
    labelAr: 'حقوق الذكاء الاصطناعي (Gemini 4 Hydrogen)',
    defaultProvider: 'Google AI / Gemini 4 Hydrogen Services',
    defaultTitle: 'تجديد واقتناء حقوق استخدام نموذج Gemini 4 Hydrogen',
    defaultChannel: 'visa_mastercard_google',
    defaultAmountDZD: 3500,
  },
  {
    id: 'google_cloud_and_rights',
    labelAr: 'حقوق واشتراكات ڨوڨل الحقيقية (Google Cloud & Services)',
    defaultProvider: 'Google Cloud EMEA / Google Workspace',
    defaultTitle: 'تسديد حقوق الاستضافة والخدمات الرسمية لدى Google',
    defaultChannel: 'visa_mastercard_google',
    defaultAmountDZD: 4200,
  },
];

const CHANNEL_OPTIONS: Array<{ id: OffPlatformPaymentChannel; labelAr: string }> = [
  { id: 'baridimob_external', labelAr: 'بريدي موب (خارج المنصة)' },
  { id: 'ccp_external', labelAr: 'بريد الجزائر CCP (خارج المنصة)' },
  { id: 'bank_rib_external', labelAr: 'تحويل بنكي RIB وطني (خارج المنصة)' },
  { id: 'visa_mastercard_google', labelAr: 'بطاقة دفع دولية لڨوڨل / النطاقات (متفق عليها)' },
  { id: 'cash_hand_to_owner', labelAr: 'دفع نقدي مباشر وموثق للمالك' },
  { id: 'platform_treasury_reserve', labelAr: 'رصيد ومخصصات الخزينة المعتمدة' },
];

export const OwnerOffPlatformConfirmedLedgerPanel: React.FC<OwnerOffPlatformConfirmedLedgerPanelProps> = ({
  onSynced,
  onUnlockOwnerVault,
}) => {
  const [records, setRecords] = useState<OffPlatformOwnerConfirmedRecord[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('dz_owner_off_platform_confirmed_cache_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // non-fatal cache error
    }
    return [];
  });
  const [summary, setSummary] = useState<OffPlatformOwnerLedgerSummary | null>(null);

  const [category, setCategory] = useState<OffPlatformPaymentCategory>('off_platform_owner_payout');
  const [title, setTitle] = useState<string>('تحويل ودفع مالي خارج المنصة متفق عليه للمالك');
  const [providerOrRecipient, setProviderOrRecipient] = useState<string>('حساب المالك الشخصي المعتمد (خارج المنصة)');
  const [domainName, setDomainName] = useState<string>('algerie-elegance.dz');
  const [amountDZD, setAmountDZD] = useState<number>(25000);
  const [paymentChannel, setPaymentChannel] = useState<OffPlatformPaymentChannel>('baridimob_external');
  const [externalReceiptCode, setExternalReceiptCode] = useState<string>('');
  const [agreementNotes, setAgreementNotes] = useState<string>('');
  const [ownerAgreed, setOwnerAgreed] = useState<boolean>(true);
  const [useGemini4HydrogenAudit, setUseGemini4HydrogenAudit] = useState<boolean>(true);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const submitInFlightRef = useRef<boolean>(false);

  const persistLocalMirror = (nextRecords: OffPlatformOwnerConfirmedRecord[]) => {
    try {
      localStorage.setItem('dz_owner_off_platform_confirmed_cache_v1', JSON.stringify(nextRecords.slice(0, 60)));
    } catch {
      // non-fatal storage error
    }
  };

  const fetchLedger = async () => {
    const authHeaders = getPrivilegedAuthHeaders();
    if (!authHeaders.Authorization) return;
    setIsLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch('/api/finance/off-platform-owner-ledger', {
        headers: authHeaders,
        signal: controller.signal,
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success && Array.isArray(data.records)) {
        setRecords(data.records);
        persistLocalMirror(data.records);
        if (data.summary) setSummary(data.summary);
      }
    } catch {
      // keep existing UI state cleanly
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchLedger();
    const onSecurityChange = () => void fetchLedger();
    window.addEventListener('dz_owner_security_state_changed', onSecurityChange);
    return () => {
      window.removeEventListener('dz_owner_security_state_changed', onSecurityChange);
    };
  }, []);

  const handleCategoryChange = (nextCat: OffPlatformPaymentCategory) => {
    setCategory(nextCat);
    const meta = CATEGORY_OPTIONS.find((c) => c.id === nextCat);
    if (meta) {
      setTitle(meta.defaultTitle);
      setProviderOrRecipient(meta.defaultProvider);
      setPaymentChannel(meta.defaultChannel);
      setAmountDZD(meta.defaultAmountDZD);
    }
    setFeedback(null);
  };

  const handleRecordEntry = async (confirmImmediately: boolean) => {
    if (submitInFlightRef.current) return;
    if (!ownerAgreed) {
      setFeedback({
        ok: false,
        text: 'يرجى تأشير موافقة وتأكيد المالك قبل حفظ القيد.',
      });
      return;
    }
    if (!title.trim() || title.trim().length < 3) {
      setFeedback({ ok: false, text: 'يرجى كتابة بيان واضح للمعاملة أو الشراء.' });
      return;
    }
    if (!Number.isFinite(amountDZD) || amountDZD < 100) {
      setFeedback({ ok: false, text: 'يرجى إدخال مبلغ صحيح بالدينار الجزائري (100 د.ج فأكثر).' });
      return;
    }
    const cleanReceipt = externalReceiptCode.trim();
    if (cleanReceipt.length < 3) {
      setFeedback({ ok: false, text: 'يرجى إدخال رقم الإيصال أو المرجع المالي الحقيقي للمعاملة.' });
      return;
    }
    if (category === 'real_domain_purchase' && !domainName.trim()) {
      setFeedback({ ok: false, text: 'يرجى إدخال اسم النطاق الحقيقي (مثال: algerie-elegance.dz).' });
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmitting(true);
    setFeedback(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);

    try {
      const res = await fetch('/api/finance/off-platform-owner-ledger/record', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          category,
          title: title.trim(),
          providerOrRecipient: providerOrRecipient.trim(),
          domainName: category === 'real_domain_purchase' ? domainName.trim() : undefined,
          amountDZD: Math.round(amountDZD),
          paymentChannel,
          externalReceiptCode: cleanReceipt,
          agreementNotes: agreementNotes.trim(),
          ownerAgreed,
          confirmImmediately,
          useGemini4HydrogenAudit,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.status === 401 || res.status === 403) {
        setFeedback({
          ok: false,
          text: data?.error || 'يرجى فتح قفل خزينة المالك بالكود الشخصي لإتمام التوثيق والتأكيد.',
        });
        onUnlockOwnerVault?.();
        return;
      }
      if (!res.ok || !data?.success) {
        setFeedback({
          ok: false,
          text: data?.error || 'تعذر تسجيل وتأكيد القيد؛ يرجى التحقق من البيانات المدخلة.',
        });
        return;
      }

      if (Array.isArray(data.records)) {
        setRecords(data.records);
        persistLocalMirror(data.records);
      }
      if (data.summary) setSummary(data.summary);

      setExternalReceiptCode('');
      setAgreementNotes('');
      setFeedback({
        ok: true,
        text: data.message || 'تم تسجيل وتأكيد القيد وحفظه نهائياً على الخادم.',
      });
      onSynced?.();
      window.dispatchEvent(new CustomEvent('dz_domain_synced'));
    } catch (err: any) {
      setFeedback({
        ok: false,
        text:
          err?.name === 'AbortError'
            ? 'انتهت مهلة الاتصال؛ يرجى إعادة المحاولة.'
            : 'تعذر الاتصال بخادم الخزينة الدائم.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleConfirmPendingRecord = async (recordId: string) => {
    if (confirmingId) return;
    setConfirmingId(recordId);
    setFeedback(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch('/api/finance/off-platform-owner-ledger/confirm', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          recordId,
          ownerAgreedConfirmation: true,
          useGemini4HydrogenAudit,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.status === 401 || res.status === 403) {
        setFeedback({
          ok: false,
          text: data?.error || 'يرجى فك قفل خزينة المالك لتأكيد القيد نهائياً.',
        });
        onUnlockOwnerVault?.();
        return;
      }
      if (res.ok && data?.success) {
        if (Array.isArray(data.records)) {
          setRecords(data.records);
          persistLocalMirror(data.records);
        }
        if (data.summary) setSummary(data.summary);
        setFeedback({
          ok: true,
          text: data.message || 'تم التأكيد النهائي وقفل القيد ضد الحذف بنجاح.',
        });
        onSynced?.();
        window.dispatchEvent(new CustomEvent('dz_domain_synced'));
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر تأكيد القيد.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بخادم التأكيد النهائي.' });
    } finally {
      window.clearTimeout(timeoutId);
      setConfirmingId(null);
    }
  };

  const confirmedRecords = records.filter((r) => r.status === 'confirmed_permanent_locked');
  const pendingRecords = records.filter((r) => r.status !== 'confirmed_permanent_locked');
  const confirmedTotalDZD =
    summary?.confirmedTotalDZD ??
    confirmedRecords.reduce((acc, r) => acc + r.amountDZD, 0);

  return (
    <section
      data-testid="owner-off-platform-confirmed-ledger"
      className="bg-white rounded-2xl border-2 border-emerald-700/25 p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-950 text-amber-300 text-[11px] font-black">
            <Lock className="w-3.5 h-3.5" />
            <span>حفظ دائم على الخادم · تأكيد نهائي محمي من الحذف (Gemini 4 Hydrogen)</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-stone-950">
            سجل الدفع خارج المنصة للمالك + شراء النطاقات وحقوق الذكاء الاصطناعي وڨوڨل المؤكدة
          </h3>
          <p className="text-xs text-stone-600 max-w-3xl leading-relaxed">
            تُسجل هنا وتُؤكد نهائياً جميع الأموال المدفوعة خارج المنصة للمالك، وعمليات الشراء الحقيقية للدومين (<span className="font-mono font-bold">.dz / .com</span>)، وحقوق <span className="font-bold text-stone-900">Gemini 4 Hydrogen AI</span> و <span className="font-bold text-stone-900">Google Cloud</span> المتفق عليها. بمجرد التأكيد يُقفل القيد ببصمة SHA-256 ويُحفظ دائماً على الخادم دون أي حذف.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchLedger()}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث السجل الدائم</span>
          </button>
        </div>
      </div>

      {/* Persistent Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70">
          <div className="flex items-center justify-between font-bold text-emerald-900 text-[11px]">
            <span>إجمالي المؤكد والمقفل نهائياً</span>
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-black text-emerald-950 font-mono tabular-nums mt-1">
            {confirmedTotalDZD.toLocaleString('ar-DZ')} د.ج
          </p>
          <span className="text-[11px] text-emerald-800 font-semibold">
            {confirmedRecords.length} سجل مؤكد ومقفل ضد الحذف
          </span>
        </div>

        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70">
          <div className="flex items-center justify-between font-bold text-amber-900 text-[11px]">
            <span>بانتظار التأكيد النهائي للمالك</span>
            <FileCheck2 className="w-4 h-4 text-amber-700" />
          </div>
          <p className="text-2xl font-black text-amber-950 font-mono tabular-nums mt-1">
            {pendingRecords.length} قيود
          </p>
          <span className="text-[11px] text-amber-800 font-semibold">
            تبقى محفوظة حتى يضغط المالك تأكيد نهائي
          </span>
        </div>

        <div className="p-4 rounded-xl border border-stone-200 bg-stone-950 text-white">
          <div className="flex items-center justify-between font-bold text-amber-300 text-[11px]">
            <span>التخزين الدائم والمدقق الذكي</span>
            <Cpu className="w-4 h-4 text-amber-300" />
          </div>
          <p className="text-base font-black text-white mt-1.5">
            محفوظ فعلياً على قرص الخادم ✅
          </p>
          <span className="text-[10px] text-stone-300 font-mono block mt-0.5">
            {summary?.vaultLastSavedAtIso
              ? `آخر حفظ: ${summary.vaultLastSavedAtIso.slice(0, 19).replace('T', ' ')}`
              : 'مزامنة محلية + خادم دائمة (لا يحذف)'}
          </span>
        </div>
      </div>

      {/* Recording & Confirmation Form */}
      <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5 space-y-4 text-xs">
        <div className="font-black text-stone-950 flex items-center gap-2 text-sm">
          <Wallet className="w-4 h-4 text-emerald-700" />
          <span>تسجيل وتأكيد معاملة مالية جديدة (متفق عليها من المالك)</span>
        </div>

        {/* Category Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {CATEGORY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleCategoryChange(opt.id)}
              className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                category === opt.id
                  ? 'border-stone-900 bg-stone-900 text-amber-300 font-black shadow-xs'
                  : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-100 font-bold'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs">
                {opt.id === 'real_domain_purchase' && <Globe className="w-3.5 h-3.5 shrink-0" />}
                {opt.id === 'gemini_4_hydrogen_ai_rights' && <Sparkles className="w-3.5 h-3.5 shrink-0" />}
                {opt.id === 'google_cloud_and_rights' && <Server className="w-3.5 h-3.5 shrink-0" />}
                {opt.id === 'off_platform_owner_payout' && <Wallet className="w-3.5 h-3.5 shrink-0" />}
                <span>{opt.labelAr}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">بيان المعاملة / الحقوق</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: شراء نطاق algerie-elegance.dz أو تحويل للمالك"
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">الجهة المستفيدة / المزود المعتمد</label>
            <input
              type="text"
              value={providerOrRecipient}
              onChange={(e) => setProviderOrRecipient(e.target.value)}
              placeholder="NIC.dz / Google AI / حساب المالك"
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
            />
          </div>

          {category === 'real_domain_purchase' && (
            <div>
              <label className="block font-bold text-stone-700 mb-1">اسم النطاق الحقيقي (Domain)</label>
              <input
                type="text"
                dir="ltr"
                value={domainName}
                onChange={(e) => setDomainName(e.target.value)}
                placeholder="algerie-elegance.dz"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-mono"
              />
            </div>
          )}

          <div>
            <label className="block font-bold text-stone-700 mb-1">المبلغ الحقيقي المدفوع (د.ج)</label>
            <input
              type="number"
              min={100}
              value={amountDZD}
              onChange={(e) => setAmountDZD(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-mono font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">قناة الدفع المتفق عليها</label>
            <select
              value={paymentChannel}
              onChange={(e) => setPaymentChannel(e.target.value as OffPlatformPaymentChannel)}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
            >
              {CHANNEL_OPTIONS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.labelAr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">رقم الإيصال / المرجع المالي الحقيقي</label>
            <input
              type="text"
              dir="ltr"
              value={externalReceiptCode}
              onChange={(e) => setExternalReceiptCode(e.target.value)}
              placeholder="INV-2026-8841 / BARIDI-EXT-771"
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">ملاحظات الاتفاق والشروط المؤكدة (اختياري)</label>
          <input
            type="text"
            value={agreementNotes}
            onChange={(e) => setAgreementNotes(e.target.value)}
            placeholder="تفاصيل الاتفاق وتاريخ الدفع الفعلي خارج المنصة أو مدة صلاحية النطاق واشتراكات جوجل..."
            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900"
          />
        </div>

        {/* Owner Agreement & Gemini 4 Hydrogen Audit Toggles */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-200">
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 font-black text-stone-900 cursor-pointer">
              <input
                type="checkbox"
                checked={ownerAgreed}
                onChange={(e) => setOwnerAgreed(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 rounded"
              />
              <span>موافقة وإقرار المالك: هذه المعاملة حقيقية ومتفق عليها وتُحفظ دائماً بدون حذف</span>
            </label>

            <label className="flex items-center gap-2 font-bold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={useGemini4HydrogenAudit}
                onChange={(e) => setUseGemini4HydrogenAudit(e.target.checked)}
                className="w-4 h-4 accent-stone-900 rounded"
              />
              <span>توثيق ومراجعة القيد عبر نموذج Gemini 4 Hydrogen قبل الحفظ الدائم</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRecordEntry(false)}
              disabled={isSubmitting}
              className="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-50 text-stone-900 font-bold text-xs cursor-pointer"
            >
              تسجيل للمراجعة (قبل القفل)
            </button>

            <button
              type="button"
              data-testid="off-platform-confirm-save-btn"
              onClick={() => void handleRecordEntry(true)}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-400 text-white font-black text-xs flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {isSubmitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>{isSubmitting ? 'جارٍ التوثيق والحفظ الدائم...' : 'تسجيل وتأكيد نهائي محمي من الحذف'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Persistent Confirmed & Pending Records List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-black text-stone-900">
          <span>السجلات المحفوظة على الخادم ({records.length})</span>
          <span className="text-[11px] font-bold text-emerald-800">
            القيود المؤكدة مقفلة برمجياً ضد أي حذف
          </span>
        </div>

        {records.length === 0 ? (
          <div className="p-5 rounded-xl border border-dashed border-stone-300 bg-stone-50 text-center text-xs text-stone-600">
            لا توجد قيود مالية خارجية مسجلة بعد. استخدم النموذج أعلاه لتسجيل وتأكيد المدفوعات الخارجية للمالك أو مشتريات النطاقات وحقوق Gemini 4 Hydrogen و Google.
          </div>
        ) : (
          <div className="space-y-2.5">
            {records.map((rec) => {
              const isConfirmed = rec.status === 'confirmed_permanent_locked' && rec.lockedPermanent;
              return (
                <div
                  key={rec.id}
                  className={`p-4 rounded-xl border text-xs space-y-2 ${
                    isConfirmed
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-amber-300 bg-amber-50/50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-black text-[10px] ${
                            isConfirmed
                              ? 'bg-emerald-800 text-white'
                              : 'bg-amber-300 text-stone-950'
                          }`}
                        >
                          {isConfirmed ? '🔒 مؤكد ومحفوظ نهائياً (غير قابل للحذف)' : '⏳ مسجل بانتظار التأكيد النهائي'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-800 font-bold text-[10px]">
                          {rec.categoryLabelAr}
                        </span>
                        {rec.domainName && (
                          <span className="px-2 py-0.5 rounded bg-stone-900 text-amber-300 font-mono font-bold text-[10px]">
                            {rec.domainName}
                          </span>
                        )}
                      </div>
                      <h4 className="font-black text-stone-950 text-sm pt-1">{rec.title}</h4>
                      <div className="text-[11px] text-stone-600">
                        الجهة/المزود: <strong className="text-stone-900">{rec.providerOrRecipient}</strong> · القناة: <strong>{rec.paymentChannelLabelAr}</strong> · المرجع: <span className="font-mono">{rec.externalReceiptCode}</span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0 space-y-1">
                      <div className="text-lg font-black text-emerald-900 font-mono tabular-nums">
                        {rec.amountDZD.toLocaleString('ar-DZ')} د.ج
                      </div>
                      {!isConfirmed && (
                        <button
                          type="button"
                          onClick={() => void handleConfirmPendingRecord(rec.id)}
                          disabled={confirmingId === rec.id}
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-black text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {confirmingId === rec.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>تأكيد نهائي وقفل ضد الحذف</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {rec.geminiAiAuditSummaryAr && (
                    <div className="p-2.5 rounded-lg bg-white border border-stone-200 text-[11px] text-stone-700 leading-relaxed">
                      <span className="font-black text-stone-900 inline-flex items-center gap-1 ml-1">
                        <Sparkles className="w-3 h-3 text-amber-600" />
                        <span>[{rec.aiEngineUsed === 'gemini-4-hydrogen' ? 'Gemini 4 Hydrogen' : 'توثيق الخزينة'}]:</span>
                      </span>
                      <span>{rec.geminiAiAuditSummaryAr}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-stone-500 pt-1 border-t border-black/5">
                    <span>
                      {rec.confirmationCode ? `ختم التأكيد: ${rec.confirmationCode}` : `معرف القيد: ${rec.id}`} · {rec.confirmedAtDisplay || rec.createdAtDisplay}
                    </span>
                    <span className="truncate max-w-xs">{rec.sha256Digest}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
