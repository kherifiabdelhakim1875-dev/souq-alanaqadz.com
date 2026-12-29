import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Cloud,
  FileText,
  Printer,
  Copy,
  Check,
  Plus,
  Trash2,
  Calculator,
  Globe,
  Link2,
} from 'lucide-react';
import {
  COMMISSION_CONFIG_UPDATED_EVENT,
  calculateCommissionBreakdown,
  getActiveCommissionConfig,
  PLATFORM_STATUS_DISCLAIMER_FULL,
} from '../config/marketplaceConfig';
import { formatCurrencyPrice } from '../utils/currency';
import { numberToArabicWordsDZD } from '../utils/algerianBanking';
import { maskAlgerianIdentifier } from '../utils/algerianPrivacy';
import { getInMemoryOwnerSessionToken } from '../utils/ownerSecurity';

interface DzdLedgerEntry {
  id: string;
  reference: string;
  type: 'order_confirmed' | 'tech_subscription' | 'settlement_note';
  saleType: 'retail' | 'wholesale';
  grossDZD: number;
  commissionDZD: number;
  netMerchantDZD: number;
  currency: 'DZD';
  maskedChannel: string;
  createdAtLabel: string;
  note: string;
}

const STORAGE_KEY = 'alanaqa_dzd_wallet_ledger_v1';

const ENTRY_TYPE_LABELS: Record<DzdLedgerEntry['type'], string> = {
  order_confirmed: 'قيد طلب مؤكد التسليم (DZD)',
  tech_subscription: 'رسم اشتراك / خدمة تقنية (DZD)',
  settlement_note: 'مرجع تسوية مباشرة (DZD)',
};

const PARTNER_PILLARS = [
  {
    id: 'cloud-schema',
    icon: Cloud,
    title: 'بنية بيانات سحابية مقيدة بـ DZD',
    status: 'جاهز للمعايرة',
    description:
      'تصميم سجل موحد مع شركاء ڨوڨل السحابيين يفرض حقل العملة (currency: "DZD") فقط في كل قيد وفاتورة مرجعية، لمنع أخطاء التحويل العشوائي إلى عملات أجنبية.',
  },
  {
    id: 'identity-isolation',
    icon: Lock,
    title: 'عزل الجلسات وحماية الخزينة',
    status: 'مفعّل',
    description:
      'كل تاجر يطّلع على قيود محفظته المرجعية بالدينار فقط، بينما تبقى خزينة المنصة وإحصائيات العمولات مخفية تماماً خلف رمز الأدمن السري بالذاكرة فقط.',
  },
  {
    id: 'masked-receipts',
    icon: FileText,
    title: 'وصولات DZD مقنّعة وفق القانون 18-07',
    status: 'مفعّل',
    description:
      'توليد ملخصات قابلة للطباعة تتضمن المبلغ بالأرقام والحروف العربية مع حجب أرقام الحسابات البريدية والبنكية (CCP/RIP) عن التصفح العام.',
  },
  {
    id: 'deep-links',
    icon: Link2,
    title: 'روابط مباشرة للكتالوج المسعّر بالدينار',
    status: 'مفعّل',
    description:
      'مواءمة روابط المتاجر (?store=...) مع فهرسة ڨوڨل لعرض الأسعار بالدينار الجزائري حصراً وتسهيل وصول المشتري مباشرة إلى التاجر المستقل.',
  },
];

const READINESS_CHECKS = [
  'قفل كافة قيود المحفظة على الدينار الجزائري (DZD) فقط دون أي تحويل تلقائي',
  'إظهار صافي البائع ونسبة العمولة التقنية تلقائياً بالدينار قبل تسجيل أي عملية',
  'حجب أرقام الحسابات البريدية والبنكية (RIP/CCP) والبيانات الشخصية وفق القانون 18-07',
  'ربط إتاحة سحب الأرباح بالطلبات المؤكد استلامها ودفعها فقط',
];

function loadSavedEntries(): DzdLedgerEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item.currency === 'DZD' && Number.isFinite(item.grossDZD));
  } catch {
    return [];
  }
}

export const DzdWalletGooglePartnersPanel: React.FC = () => {
  const [commissionConfig, setCommissionConfig] = useState(() => getActiveCommissionConfig());
  const [isOwnerAuthenticated, setIsOwnerAuthenticated] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );

  // DZD-only calculator state
  const [amountInput, setAmountInput] = useState<string>('12500');
  const [selectedCurrencyAttempt, setSelectedCurrencyAttempt] = useState<'DZD' | 'EUR' | 'USD'>('DZD');
  const [saleType, setSaleType] = useState<'retail' | 'wholesale'>('retail');
  const [entryType, setEntryType] = useState<DzdLedgerEntry['type']>('order_confirmed');
  const [channelInput, setChannelInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Local personal ledger entries
  const [entries, setEntries] = useState<DzdLedgerEntry[]>(() => loadSavedEntries());
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Readiness checklist state
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
    3: true,
  });

  useEffect(() => {
    const onCommUpdate = () => setCommissionConfig(getActiveCommissionConfig());
    const onOwnerAuth = () => setIsOwnerAuthenticated(Boolean(getInMemoryOwnerSessionToken()));
    window.addEventListener(COMMISSION_CONFIG_UPDATED_EVENT, onCommUpdate);
    window.addEventListener('dz_owner_security_state_changed', onOwnerAuth);
    return () => {
      window.removeEventListener(COMMISSION_CONFIG_UPDATED_EVENT, onCommUpdate);
      window.removeEventListener('dz_owner_security_state_changed', onOwnerAuth);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // ignore storage quota errors
    }
  }, [entries]);

  const numericAmountDZD = useMemo(() => {
    const parsed = Math.round(Number(amountInput));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [amountInput]);

  const activeRatePct =
    saleType === 'wholesale'
      ? commissionConfig.wholesaleCommissionPct
      : commissionConfig.retailCommissionPct;

  const breakdown = useMemo(
    () => calculateCommissionBreakdown(numericAmountDZD, activeRatePct),
    [numericAmountDZD, activeRatePct]
  );

  const amountWordsAr = useMemo(
    () => (numericAmountDZD > 0 ? numberToArabicWordsDZD(numericAmountDZD) : 'صفر دينار جزائري'),
    [numericAmountDZD]
  );

  const ledgerTotals = useMemo(() => {
    return entries.reduce(
      (acc, item) => ({
        grossDZD: acc.grossDZD + item.grossDZD,
        commissionDZD: acc.commissionDZD + item.commissionDZD,
        netMerchantDZD: acc.netMerchantDZD + item.netMerchantDZD,
      }),
      { grossDZD: 0, commissionDZD: 0, netMerchantDZD: 0 }
    );
  }, [entries]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSavedNotice(null);

    if (selectedCurrencyAttempt !== 'DZD') {
      setValidationError(
        'مرفوض قانونياً: تعمل محفظة المنصة بالدينار الجزائري (DZD) حصراً وفق الأمر 03-11 والقانون 18-05. يرجى اختيار DZD للمتابعة.'
      );
      return;
    }

    if (numericAmountDZD < 100) {
      setValidationError('يرجى إدخال مبلغ صحيح لا يقل عن 100 د.ج.');
      return;
    }

    const refCode = `DZD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const maskedChannel = channelInput.trim()
      ? maskAlgerianIdentifier(channelInput.trim(), 3, 2)
      : 'تنسيق مباشر (محمي 18-07)';

    const nextEntry: DzdLedgerEntry = {
      id: `ledger-${Date.now()}`,
      reference: refCode,
      type: entryType,
      saleType,
      grossDZD: breakdown.grossPriceDZD,
      commissionDZD: breakdown.commissionAmountDZD,
      netMerchantDZD: breakdown.netSellerPayoutDZD,
      currency: 'DZD',
      maskedChannel,
      createdAtLabel: new Date().toLocaleString('ar-DZ'),
      note: noteInput.trim().slice(0, 140) || 'قيد مرجعي محلي بالدينار الجزائري',
    };

    setEntries((prev) => [nextEntry, ...prev].slice(0, 40));
    setChannelInput('');
    setNoteInput('');
    setSavedNotice(`تم حفظ القيد المرجعي ${refCode} بالدينار الجزائري بنجاح.`);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearEntries = () => {
    setEntries([]);
    setSavedNotice('تم مسح السجل المحلي بنجاح.');
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleCopySpec = () => {
    const summaryText = [
      'ملخص محفظة المنصة (الدينار الجزائري فقط — DZD) بالتنسيق مع شركاء ڨوڨل',
      `العملة المعتمدة حصراً: DZD (د.ج)`,
      `نسبة العمولة التقنية المعلنة: تجزئة ${commissionConfig.retailCommissionPct}% | جملة ${commissionConfig.wholesaleCommissionPct}%`,
      `عدد القيود المحفوظة محلياً: ${entries.length}`,
      `إجمالي القيود المسجلة: ${formatCurrencyPrice(ledgerTotals.grossDZD, 'DZD').formatted}`,
      'الخصوصية: أرقام الحسابات محجوبة وفق القانون الجزائري 18-07.',
    ].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(summaryText).catch(() => {});
    }
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 2500);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header & Strict DZD-Only Currency Lock */}
      <section className="bg-stone-900 text-white rounded-3xl p-6 sm:p-8 border border-stone-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-amber-300">
              <Wallet className="w-4 h-4 shrink-0" />
              <span>محفظة المنصة · الدينار الجزائري فقط (DZD)</span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-emerald-300">تسهيلات شركاء ڨوڨل</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              تنظيم محفظة الدينار الجزائري (DZD فقط) مع شركاء ڨوڨل
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              فضاء برمجي مساعد يسهّل على التجار والشركاء توثيق القيود المرجعية وحساب العمولات التقنية بالدينار الجزائري حصراً وفق الأمر 03-11 والقانون 18-05، مع بنية سحابية مهيأة لشركاء ڨوڨل وحماية كاملة للبيانات الشخصية وفق القانون 18-07.
            </p>
          </div>

          <div className="bg-stone-950 border border-emerald-500/40 rounded-2xl p-4 min-w-[240px] shrink-0 space-y-1.5">
            <span className="text-[11px] text-stone-400 font-semibold block">العملة المعتمدة حصراً</span>
            <div className="text-2xl font-black text-emerald-400 font-mono" dir="ltr">
              DZD (د.ج)
            </div>
            <p className="text-[11px] text-stone-300 leading-snug">
              يُمنع أي تحويل أو تسجيل بعملات أجنبية (USD / EUR) داخل محفظة المنصة.
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-stone-950/70 border border-stone-800 text-[11px] text-stone-300 leading-relaxed">
          {PLATFORM_STATUS_DISCLAIMER_FULL}
        </div>
      </section>

      {/* Google Partners Facilitation Pillars (4 Clean Cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PARTNER_PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <article
              key={pillar.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-stone-100 text-stone-900 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                      pillar.status === 'مفعّل'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-900 border border-amber-200'
                    }`}
                  >
                    {pillar.status}
                  </span>
                </div>
                <h3 className="text-sm font-black text-stone-950">{pillar.title}</h3>
                <p className="text-xs text-stone-600 leading-relaxed">{pillar.description}</p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Main Split: DZD-Only Wallet Entry & Calculator | Personal DZD Reference Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form & Live DZD Commission Calculator */}
        <form
          onSubmit={handleAddEntry}
          className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-amber-700" />
              <h3 className="text-base font-black text-stone-950">
                حاسبة وتسجيل قيد جديد (دينار جزائري فقط)
              </h3>
            </div>
            <span className="text-[11px] font-mono font-bold text-stone-500">محلي / آمن</span>
          </div>

          <p className="text-[11px] text-stone-600 leading-relaxed">
            أداة تنظيمية وتخطيطية تعمل محلياً على جهازك لحساب العمولة التقنية وصافي البائع بالدينار وحفظ المراجع دون ربط مباشر أو خصم بنكي آلي.
          </p>

          {/* Currency Guard Selector (actively demonstrates rejection of non-DZD) */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-stone-800 block">فحص العملة (مسموح DZD فقط):</span>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['DZD', 'EUR', 'USD'] as const).map((curr) => {
                const isActive = selectedCurrencyAttempt === curr;
                return (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => {
                      setSelectedCurrencyAttempt(curr);
                      if (curr !== 'DZD') {
                        setValidationError(
                          'مرفوض: لا تقبل محفظة المنصة عملة أجنبية (' +
                            curr +
                            '). التعامل محصور في الدينار الجزائري (DZD) فقط.'
                        );
                      } else {
                        setValidationError(null);
                      }
                    }}
                    className={`py-2 px-3 rounded-lg border font-bold transition-colors cursor-pointer ${
                      isActive && curr === 'DZD'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : isActive
                        ? 'bg-rose-50 text-rose-800 border-rose-300'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {curr === 'DZD' ? 'DZD (د.ج) ✓' : `${curr} (ممنوع)`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">نوع القيد المرجعي:</span>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as DzdLedgerEntry['type'])}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
              >
                <option value="order_confirmed">طلب مؤكد التسليم</option>
                <option value="tech_subscription">رسم اشتراك / خدمة تقنية</option>
                <option value="settlement_note">مرجع تسوية مباشرة</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">فئة المعاملة:</span>
              <select
                value={saleType}
                onChange={(e) => setSaleType(e.target.value as 'retail' | 'wholesale')}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
              >
                <option value="retail">تجزئة ({commissionConfig.retailCommissionPct}%)</option>
                <option value="wholesale">جملة ({commissionConfig.wholesaleCommissionPct}%)</option>
              </select>
            </label>
          </div>

          <label className="space-y-1 block text-xs">
            <span className="font-bold text-stone-700 block">المبلغ بالدينار الجزائري (DZD) *</span>
            <input
              type="number"
              min={100}
              step={50}
              dir="ltr"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="مثال: 12500"
              className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-stone-50 font-mono text-base font-black text-stone-950 focus:outline-none focus:border-emerald-600"
            />
          </label>

          {/* Live Breakdown Box */}
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-stone-600">المبلغ الإجمالي (DZD):</span>
              <strong className="font-mono text-stone-950 tabular-nums">
                {formatCurrencyPrice(breakdown.grossPriceDZD, 'DZD').formatted}
              </strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-stone-600">عمولة المنصة التقنية ({activeRatePct}%):</span>
              <strong className="font-mono text-amber-800 tabular-nums">
                - {formatCurrencyPrice(breakdown.commissionAmountDZD, 'DZD').formatted}
              </strong>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-stone-200">
              <span className="font-bold text-stone-900">صافي البائع المقدر (DZD):</span>
              <strong className="font-mono text-base text-emerald-800 tabular-nums">
                {formatCurrencyPrice(breakdown.netSellerPayoutDZD, 'DZD').formatted}
              </strong>
            </div>
            <div className="text-[11px] text-stone-600 pt-1">
              <span className="font-bold text-stone-800">المبلغ بالحروف: </span>
              <span>{amountWordsAr}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">رقم مرجع قناة (اختياري — يُحجب آلياً):</span>
              <input
                type="text"
                dir="ltr"
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                placeholder="مثال: CCP أو RIP للترتيب فقط"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono text-stone-900"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">ملاحظة مختصرة:</span>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="مثال: طلبية قميص رجالي — سطيف"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 text-stone-900"
              />
            </label>
          </div>

          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
              <span>{validationError}</span>
            </div>
          )}

          {savedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
              <span>{savedNotice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={selectedCurrencyAttempt !== 'DZD'}
            className="w-full py-3 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 disabled:text-stone-600 text-white text-xs font-black flex items-center justify-center gap-2 transition-colors disabled:cursor-not-allowed cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>حفظ القيد في سجل محفظة الدينار (DZD)</span>
          </button>
        </form>

        {/* Right Column: Personal Ledger + Readiness + Owner Lock Notice */}
        <div className="lg:col-span-6 space-y-5">
          {/* Owner Treasury Privacy Boundary */}
          <div
            className={`rounded-2xl border p-4 text-xs flex items-start gap-3 ${
              isOwnerAuthenticated
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-stone-100 border-stone-200 text-stone-800'
            }`}
          >
            <ShieldCheck
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                isOwnerAuthenticated ? 'text-emerald-700' : 'text-stone-600'
              }`}
            />
            <div className="space-y-0.5">
              <strong className="block font-black">
                {isOwnerAuthenticated
                  ? 'جلسة الأدمن مفعّلة — عرض خزينة المنصة متاح داخل لوحة الخزينة فقط'
                  : 'خزينة المنصة وأرباح العمولات محجوبة عن الزوار والتجار'}
              </strong>
              <p className="text-[11px] leading-relaxed opacity-90">
                يعرض هذا السجل قيودك الشخصية المحفوظة محلياً بالدينار الجزائري فقط، ولا يكشف أي أرباح عامة أو حسابات تجار آخرين.
              </p>
            </div>
          </div>

          {/* Saved DZD Ledger */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-sm font-black text-stone-950">
                  سجل قيود محفظة الدينار ({entries.length})
                </h3>
                <span className="text-[11px] text-stone-500">
                  الإجمالي المسجل: {formatCurrencyPrice(ledgerTotals.grossDZD, 'DZD').formatted} · صافي البائع:{' '}
                  {formatCurrencyPrice(ledgerTotals.netMerchantDZD, 'DZD').formatted}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopySpec}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-[11px] font-bold text-stone-800 cursor-pointer"
                >
                  {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSummary ? 'تم النسخ' : 'نسخ الملخص'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-[11px] font-bold text-stone-800 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
                {entries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearEntries}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>مسح</span>
                  </button>
                )}
              </div>
            </div>

            {entries.length === 0 ? (
              <p className="text-xs text-stone-500 py-6 text-center leading-relaxed">
                لا توجد قيود محفوظة محلياً بعد. استخدم الحاسبة لإضافة أول قيد مرجعي بالدينار الجزائري (DZD).
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pl-1">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-black text-stone-900">{entry.reference}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          DZD فقط
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          aria-label={`حذف القيد ${entry.reference}`}
                          className="text-stone-400 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[11px] text-stone-700 font-semibold">
                      {ENTRY_TYPE_LABELS[entry.type]} · {entry.note}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-stone-200/70">
                      <span className="font-mono text-stone-900">
                        إجمالي: <strong>{entry.grossDZD.toLocaleString('ar-DZ')} د.ج</strong>
                      </span>
                      <span className="font-mono text-amber-800">
                        عمولة: -{entry.commissionDZD.toLocaleString('ar-DZ')} د.ج
                      </span>
                      <span className="font-mono text-emerald-800">
                        صافي: <strong>{entry.netMerchantDZD.toLocaleString('ar-DZ')} د.ج</strong>
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-stone-500 font-mono">
                      <span>{entry.maskedChannel}</span>
                      <span>{entry.createdAtLabel}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Partner Readiness Checklist */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-stone-950">
              <Globe className="w-4 h-4 text-emerald-700" />
              <span>قائمة التحقق للمحفظة مع شركاء ڨوڨل</span>
            </div>
            <ul className="space-y-2 text-xs">
              {READINESS_CHECKS.map((label, idx) => (
                <li key={label}>
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedItems[idx])}
                      onChange={(e) =>
                        setCheckedItems((prev) => ({ ...prev, [idx]: e.target.checked }))
                      }
                      className="mt-0.5 w-4 h-4 rounded border-stone-400 text-emerald-700 focus:ring-emerald-700 shrink-0"
                    />
                    <span className="text-stone-700 leading-relaxed">{label}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
