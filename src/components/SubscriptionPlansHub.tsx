import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Check, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  Clock, 
  Printer, 
  Receipt, 
  HelpCircle, 
  ArrowRight, 
  CheckCircle2, 
  Coins, 
  Mail, 
  Store, 
  ShoppingBag, 
  Award, 
  RefreshCw,
  Building2,
  Lock
} from 'lucide-react';
import { SubscriptionPlan, UserSubscriptionRecord } from '../types';
import { PLATFORM_OWNER_SECURITY_PROFILE } from '../data/mockData';
import { safeReadJsonBody } from '../utils/safeFetchJson';

const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'bronze',
    nameAr: 'باقة التاجر البرونزية (الرمزية)',
    targetRole: 'merchant',
    monthlyFeeDZD: 500,
    badgeText: 'الشهر الأول معفى (0 د.ج) · 500 د.ج من الشهر 2',
    isPopular: false,
    autoDeductionPolicy: 'الشهر الأول معفى للاشتراك فقط (0 د.ج) — ثم 500 د.ج شهرياً تُقتطع آلياً من رصيد مبيعات التاجر من الشهر الثاني',
    features: [
      'الشهر الأول (30 يوماً): رسوم الاشتراك 0 د.ج معفى فقط',
      'من الشهر 2+: 0 د.ج دفع مسبق (الاقتطاع يتم من مبيعاتك بالمنصة)',
      'عمولة ربط جملة نظامية 1%–1.5% وعمولة تجزئة 3% (غير معفية من اليوم الأول)',
      'عرض ونشر منتجات وسيريات جملة ملابس غير محدودة',
      'حماية كاملة بجدول القياسات بالسنتيمتر وحماية الملكية الفكرية',
      'دخول أوتوماتيكي ومباشر بدون تعقيدات'
    ],
    maxProducts: 'unlimited',
    commissionDiscountRate: 0.015,
    marketingBoost: 'ظهور أساسي في كتالوج المنصة'
  },
  {
    id: 'silver',
    nameAr: 'باقة التاجر الفضية (الأكثر طلباً)',
    targetRole: 'merchant',
    monthlyFeeDZD: 1200,
    badgeText: 'الشهر الأول معفى (0 د.ج) · تخفيض عمولة 1.2%',
    isPopular: true,
    autoDeductionPolicy: 'الشهر الأول معفى للاشتراك فقط (0 د.ج) — ومن الشهر 2+ يُقتطع 1,200 د.ج آلياً من الأرباح بدون بطاقة بنكية',
    features: [
      'الشهر الأول (30 يوماً): رسوم الاشتراك 0 د.ج معفى فقط',
      'تخفيض عمولة ربط الجملة إلى 1.2% فقط وعمولة التجزئة إلى 2.5% (غير معفية)',
      'أولوية الظهور في مقدمة الكتالوج وعمليات البحث',
      'نشر تلقائي لمنتجاتك مع روابط فيسبوك وإنستغرام وتيك توك التاجر',
      'تنبيهات فورية عند طرح طلبات شراء جملة تناسب تخصصك (RFQs)',
      'وصل اقتطاع رسمي معتمد ومفقط بالدينار الجزائري'
    ],
    maxProducts: 'unlimited',
    commissionDiscountRate: 0.012,
    marketingBoost: 'أولوية متقدمة + ترويج فيسبوك'
  },
  {
    id: 'gold',
    nameAr: 'باقة المصنع والتاجر الذهبي',
    targetRole: 'merchant',
    monthlyFeeDZD: 2500,
    badgeText: 'الشهر الأول معفى (0 د.ج) · أقل عمولة 1.0%',
    isPopular: false,
    autoDeductionPolicy: 'الشهر الأول معفى للاشتراك فقط (0 د.ج) — ومن الشهر 2+ يُقتطع 2,500 د.ج آلياً من أرباح المبيعات بعد التسليم',
    features: [
      'الشهر الأول (30 يوماً): رسوم الاشتراك 0 د.ج معفى فقط',
      'أقل نسبة عمولة جملة في الجزائر: 1.0% فقط (تُسوى تلقائياً من اليوم الأول)',
      'إعلانات فيسبوك ممولة أسبوعياً وميزة المصنع الوطني الموثق',
      'توجيه طلبات الشراء التشاركي المليونية لورشتك مباشرة مع روابط تواصلك',
      'مدير حساب مخصص عبر واتساب للمساعدة والتنسيق اللوجستي',
      'حماية الملكية الفكرية والسرية المصرفية المشددة'
    ],
    maxProducts: 'unlimited',
    commissionDiscountRate: 0.010,
    marketingBoost: 'حملات ممولة VIP + تغطية وطنية شاملة'
  },
  {
    id: 'buyer_vip',
    nameAr: 'باقة المشتري التجاري VIP (أصحاب المحلات)',
    targetRole: 'buyer',
    monthlyFeeDZD: 300,
    badgeText: 'الشهر الأول معفى (0 د.ج) · 300 د.ج من الشهر 2',
    isPopular: false,
    autoDeductionPolicy: 'الشهر الأول معفى للاشتراك فقط (0 د.ج) — ومن الشهر 2+ يُخصم 300 د.ج آلياً من المحفظة أو أول طلبية جملة',
    features: [
      'الشهر الأول (30 يوماً): رسوم الاشتراك 0 د.ج معفى فقط',
      'تنبيهات واتساب وتليغرام فورية فور نزول بالات وسيريات الجملة الجديدة',
      'حجز مسبق للكراتين والكميات الحصرية قبل نفاذ المخزون',
      'إمكانية تقديم عروض أسعار تفاوضية مباشرة مع المصانع',
      'تأكيد فحص أبعاد السنتيمتر مجاناً مع كل طلبية'
    ],
    maxProducts: 0,
    commissionDiscountRate: 0,
    marketingBoost: 'أولوية حجز الجملة'
  }
];

interface AutoSubscriptionRightItem {
  subscriptionId: string;
  receiptNumber: string;
  planId: 'bronze' | 'silver' | 'gold' | 'buyer_vip';
  planName: string;
  userNameOrBusiness: string;
  wilaya: string;
  monthlyFeeDZD: number;
  standardMonthlyFeeDZD?: number;
  ifuTaxOnlyDZD?: number;
  autoEntrepreneurAnAeDZD?: number;
  gradualRatePct?: number;
  gradualStageLabelAr?: string;
  threeMonthFreeExemptionApplied?: boolean;
  firstMonthSubscriptionExemptApplied?: boolean;
  exemptScopeAr?: string;
  billingCycleLabelAr?: string;
  ifuAndComplianceDZD: number;
  netOwnerSubscriptionRightDZD: number;
  deductionStatus: 'auto_deducted_from_balance' | 'grace_period_first_payout' | 'first_month_exempt_only';
  deductedAtDisplay: string;
  nextRenewalDate: string;
  sha256Digest: string;
}

interface AutoSubscriptionSummary {
  entriesCount: number;
  paidCollectionsCount: number;
  firstMonthExemptSubscribersCount?: number;
  gracePeriodSubscribersCount: number;
  totalCollectedFeesDZD: number;
  totalIfuTaxOnlyDZD?: number;
  totalAutoEntrepreneurAnAeDZD?: number;
  totalComplianceAndInfraDZD: number;
  totalNetOwnerSubscriptionRightsDZD: number;
  zeroOutOfPocketGuaranteeDZD: number;
  freeExemptionMonths?: number;
  gracePeriodDays?: number;
  firstMonthSubscriptionsOnlyExempt?: boolean;
  exemptScopeSummaryAr?: string;
  threeMonthFreeExemptionActive?: boolean;
  activeGradualPhase?: {
    id: string;
    monthRangeAr: string;
    labelAr: string;
    shortLabelAr: string;
    detailAr: string;
    ifuTaxPct: number;
    autoEntrepreneurAnAePct: number;
    totalGradualLevyPct: number;
    threeMonthFreeExemptionActive: boolean;
  };
  gradualStagesSchedule?: Array<{
    id: string;
    monthRangeAr: string;
    shortLabelAr: string;
    ifuTaxPct: number;
    autoEntrepreneurAnAePct: number;
    totalGradualLevyPct: number;
    threeMonthFreeExemptionActive: boolean;
  }>;
}

export const SubscriptionPlansHub: React.FC = () => {
  const [selectedPlanId, setSelectedPlanId] = useState<'bronze' | 'silver' | 'gold' | 'buyer_vip'>('silver');
  const [billingMode, setBillingMode] = useState<'month1_exempt' | 'month2_renewal'>('month1_exempt');
  const [vendorBalanceDZD, setVendorBalanceDZD] = useState<number>(104200);
  const [isProcessingDeduction, setIsProcessingDeduction] = useState<boolean>(false);
  const [lastDeductionReceipt, setLastDeductionReceipt] = useState<any | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [activeSubscriptionStatus, setActiveSubscriptionStatus] = useState<string>('الشهر الأول معفى للاشتراكات فقط (0 د.ج)');
  const [subSummary, setSubSummary] = useState<AutoSubscriptionSummary | null>(null);
  const [subEntries, setSubEntries] = useState<AutoSubscriptionRightItem[]>([]);
  const [isRunningCycle, setIsRunningCycle] = useState<boolean>(false);
  const [cycleNotice, setCycleNotice] = useState<string | null>(null);

  const loadAutoSubscriptionRights = async () => {
    try {
      const res = await fetch('/api/subscriptions/auto-rights');
      if (!res.ok) return;
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (data.summary) setSubSummary(data.summary);
        if (Array.isArray(data.entries)) setSubEntries(data.entries);
      }
    } catch {
      // ignore transient network errors
    }
  };

  useEffect(() => {
    void loadAutoSubscriptionRights();
    const handleSubCollected = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail) return;
      if (detail.summary) setSubSummary(detail.summary);
      if (detail.entry?.subscriptionId) {
        setSubEntries((prev) => {
          const withoutDup = prev.filter((item) => item.subscriptionId !== detail.entry.subscriptionId);
          return [detail.entry as AutoSubscriptionRightItem, ...withoutDup].slice(0, 12);
        });
      }
    };
    window.addEventListener('dz_subscription_rights_collected', handleSubCollected);
    return () => {
      window.removeEventListener('dz_subscription_rights_collected', handleSubCollected);
    };
  }, []);

  const handleRunAutoCollectionCycle = async () => {
    setIsRunningCycle(true);
    setCycleNotice(null);
    try {
      const res = await fetch('/api/subscriptions/collect-rights-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (data.summary) setSubSummary(data.summary);
        if (Array.isArray(data.entries)) setSubEntries(data.entries);
        setCycleNotice(data.message || 'تم تنفيذ دورة تحصيل اشتراكات الشهر 2+ أوتوماتيكياً.');
      }
    } catch {
      setCycleNotice('تعذر الاتصال بالخادم لإتمام الدورة الآن.');
    } finally {
      setIsRunningCycle(false);
    }
  };

  const handleExecuteAutoDeduction = async (plan: SubscriptionPlan) => {
    const isFirstMonth = billingMode === 'month1_exempt';
    setIsProcessingDeduction(true);
    setCycleNotice(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/subscriptions/auto-deduct', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          businessName: 'ورشة ومصنع الأناقة الجزائرية (العلمة)',
          phone: '0661 45 88 12',
          wilaya: '19 - سطيف',
          currentPlatformBalanceDZD: vendorBalanceDZD,
          isFirstMonthSubscription: isFirstMonth,
        })
      });

      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success && data.deductionRecord) {
        setLastDeductionReceipt(data.deductionRecord);
        setVendorBalanceDZD(data.deductionRecord.newRemainingBalanceDZD);
        setActiveSubscriptionStatus(
          isFirstMonth
            ? `مفعل للشهر الأول (معفى 0 د.ج — الاشتراكات فقط): ${plan.nameAr}`
            : `مفعل للشهر 2+: ${plan.nameAr} (اقتطاع آلي من رصيد المنصة)`
        );
        if (data.summary) setSubSummary(data.summary);
        if (data.subscriptionRightEntry) {
          setSubEntries((prev) => [data.subscriptionRightEntry, ...prev.filter((i) => i.subscriptionId !== data.subscriptionRightEntry.subscriptionId)].slice(0, 12));
        }
        setShowReceiptModal(true);
      } else {
        setCycleNotice(
          data?.error ||
            `تعذر تفعيل اشتراك ${plan.nameAr}: يرجى التحقق من كفاية الرصيد المتاح.`
        );
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setCycleNotice('انتهت مهلة الاتصال بخادم الاشتراكات؛ يرجى إعادة المحاولة.');
      } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const effectiveFee = isFirstMonth ? 0 : plan.monthlyFeeDZD;
        const fallbackRecord = {
          subscriptionId: `DZ-SUB-${Math.floor(100000 + Math.random() * 900000)}`,
          receiptNumber: `SUB-DZ-${Date.now().toString().slice(-6)}`,
          planId: plan.id,
          planName: plan.nameAr,
          monthlyFeeDZD: effectiveFee,
          standardMonthlyFeeDZD: plan.monthlyFeeDZD,
          firstMonthSubscriptionExemptApplied: isFirstMonth,
          exemptScopeAr: isFirstMonth
            ? 'الشهر الأول (30 يوماً): الاشتراكات فقط معفية (0 د.ج) · عمولات 1%–3% وسيرفر ڨوڨل غير معفية'
            : 'الشهر 2+: اقتطاع آلي من الأرباح',
          discountBenefit: plan.badgeText,
          userNameOrBusiness: 'ورشة ومصنع الأناقة الجزائرية (العلمة)',
          phone: '0661 45 88 12',
          wilaya: '19 - سطيف',
          deductionStatus: isFirstMonth ? 'first_month_exempt_only' : 'auto_deducted_from_balance',
          deductedAt: new Date().toLocaleString('ar-DZ'),
          nextRenewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('ar-DZ'),
          previousBalanceDZD: vendorBalanceDZD,
          newRemainingBalanceDZD: Math.max(0, vendorBalanceDZD - effectiveFee),
          advanceOutOfPocketPaidDZD: 0,
          treasuryBeneficiary: PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail,
          officialStamp: 'مصلحة الاشتراكات - الأناقة 🇩🇿'
        };
        setLastDeductionReceipt(fallbackRecord);
        setVendorBalanceDZD(prev => Math.max(0, prev - effectiveFee));
        setActiveSubscriptionStatus(`مفعل محلياً: ${plan.nameAr}`);
        setShowReceiptModal(true);
      } else {
        setCycleNotice('تعذر الاتصال بخادم الاشتراكات لإتمام العملية بالدينار الجزائري.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsProcessingDeduction(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950 text-white rounded-3xl p-6 sm:p-10 border border-amber-600/30 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 space-y-4 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black shadow-xs">
            <Coins className="w-4 h-4 text-stone-950" />
            <span>الشهر الأول: الاشتراكات فقط معفية (0 د.ج) · ثم اقتطاع آلي رمزي</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-snug">
            الشهر الأول معفى للاشتراكات فقط (0 د.ج) — ثم اقتطاع آلي من الأرباح
          </h1>

          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
            خلال <strong className="text-emerald-300 font-bold">الشهر الأول (30 يوماً)</strong> تكون <strong className="text-amber-400 font-bold">اشتراكات المنصة فقط معفية (0 د.ج)</strong>، وبعده تُقتطع الباقة آلياً من رصيد المبيعات (<strong className="text-white font-bold">0 د.ج دفع مسبق</strong>). أما <strong className="text-white font-bold">عمولة البيع (1%–1.5% جملة و3% تجزئة) وسيرفر ڨوڨل فهي غير معفية</strong> وتُحصّل وتُسدد من اليوم الأول.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
            <div className="inline-flex items-center gap-2 bg-stone-900/80 border border-amber-500/30 px-3.5 py-1.5 rounded-xl font-mono text-stone-200">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              <span>عوائد اشتراكات الشهر 2+ تصب في خزينة المالك:</span>
              <strong className="text-amber-300 font-bold">{PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail}</strong>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-3 py-1.5 rounded-xl font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>حالة حسابك الحالي: {activeSubscriptionStatus}</span>
            </div>
          </div>
        </div>

        <div className="hidden lg:block absolute -left-10 -bottom-10 opacity-10 pointer-events-none select-none text-[200px] font-black font-sans text-amber-400">
          DZD
        </div>
      </div>

      {/* Live Merchant Balance & Auto-Deduction Wallet Widget */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
            <Store className="w-7 h-7 text-amber-700" />
          </div>
          <div>
            <span className="text-xs font-bold text-stone-500 block">رصيد مبيعات متجرك المتاح في المنصة (المصدر لاقتطاع الشهر 2+):</span>
            <div className="text-2xl sm:text-3xl font-black text-stone-900 tabular-nums">
              {vendorBalanceDZD.toLocaleString('ar-DZ')} <span className="text-base font-bold text-amber-700">د.ج</span>
            </div>
            <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>0 د.ج في الشهر الأول للاشتراك · واقتطاع آلي من رصيدك بدءاً من الشهر الثاني</span>
            </span>
          </div>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs text-stone-700 space-y-1 w-full md:w-auto md:max-w-md">
          <div className="font-bold text-stone-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>نطاق الإعفاء الدقيق (الشهر الأول فقط للاشتراكات):</span>
          </div>
          <p className="text-[11px] text-stone-600 leading-relaxed">
            الشهر الأول (30 يوماً) يعفي رسوم الاشتراك فقط (0 د.ج). من الشهر 2+ يُقتطع الاشتراك من الأرباح، وإذا لم يتوفر رصيد يُؤجل لأول مبيعة (المادة 6) بينما تستمر عمولة 1%–3% وسيرفر ڨوڨل دون إعفاء.
          </p>
        </div>
      </div>

      {/* Live Autonomous Subscription Rights Collection Console */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <Zap className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>محرك الاشتراكات · الشهر الأول معفى (0 د.ج) ثم تحصيل آلي من الشهر 2+</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-stone-950 mt-0.5">
              سجل الاشتراكات (الشهر الأول المعفى + تجديدات الشهر الثاني+)
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleRunAutoCollectionCycle}
              disabled={isRunningCycle}
              className="px-4 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 disabled:bg-stone-400 text-amber-300 text-xs font-black transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningCycle ? 'animate-spin' : ''}`} />
              <span>{isRunningCycle ? 'جارٍ تحصيل تجديد الشهر 2+...' : 'تنفيذ دورة تحصيل الشهر 2+ الآن'}</span>
            </button>
          </div>
        </div>

        {cycleNotice && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-950 flex items-center justify-between gap-2">
            <span>{cycleNotice}</span>
            <button
              type="button"
              onClick={() => setCycleNotice(null)}
              className="text-stone-500 hover:text-stone-900 text-[11px] whitespace-nowrap shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Month 1 Subscription-Only Exemption Schedule Banner */}
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black text-emerald-950">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                الشهر الأول (30 يوماً): الاشتراكات في المنصة فقط معفية (0 د.ج) — العمولات (1%–3%) وسيرفر ڨوڨل غير معفية وتستمر من اليوم الأول
              </span>
            </div>
            <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-700 text-white">
              إعفاء الشهر الأول: الاشتراكات فقط (0 د.ج) ✓
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
            {(subSummary?.gradualStagesSchedule || [
              { id: 'months_1_to_3_exempt', monthRangeAr: 'الشهر الأول فقط (30 يوماً)', shortLabelAr: 'الاشتراكات فقط معفية (0 د.ج)', ifuTaxPct: 0, autoEntrepreneurAnAePct: 0, totalGradualLevyPct: 0, threeMonthFreeExemptionActive: true },
              { id: 'month_4_gradual_1_pct', monthRangeAr: 'الشهر 2 (انتهاء الإعفاء)', shortLabelAr: 'اقتطاع آلي للاشتراك من الأرباح', ifuTaxPct: 0, autoEntrepreneurAnAePct: 0, totalGradualLevyPct: 0, threeMonthFreeExemptionActive: false },
              { id: 'month_5_gradual_2_5_pct', monthRangeAr: 'الشهر 3+ (استقرار مستمر)', shortLabelAr: 'اشتراكات وعمولات 1%–3% منتظمة', ifuTaxPct: 0, autoEntrepreneurAnAePct: 0, totalGradualLevyPct: 0, threeMonthFreeExemptionActive: false },
              { id: 'month_6_plus_steady_5_pct', monthRangeAr: 'سيرفر ڨوڨل + سحب يدوي', shortLabelAr: 'تسوية ڨوڨل أولاً · سحب بريدي موب', ifuTaxPct: 0, autoEntrepreneurAnAePct: 0, totalGradualLevyPct: 0, threeMonthFreeExemptionActive: false },
            ]).map((st) => {
              const isCurrent = (subSummary?.activeGradualPhase?.id || 'months_1_to_3_exempt') === st.id;
              return (
                <div
                  key={st.id}
                  className={`rounded-lg border p-2.5 space-y-0.5 ${
                    isCurrent
                      ? 'border-emerald-600 bg-white shadow-xs'
                      : 'border-emerald-200/80 bg-white/60 text-stone-600'
                  }`}
                >
                  <div className="font-black text-stone-900">{st.monthRangeAr}</div>
                  <div className="text-stone-700 font-semibold">{st.shortLabelAr}</div>
                  <div className="font-mono text-[10px] text-emerald-800 font-bold">
                    {st.threeMonthFreeExemptionActive
                      ? 'رسوم الاشتراك: 0 د.ج (معفى)'
                      : 'الضرائب المباشرة بالمنصة: 0 د.ج'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70">
            <span className="text-[11px] font-bold text-stone-500">مدة إعفاء الاشتراكات فقط</span>
            <p className="text-xl font-black text-stone-950 tabular-nums mt-1">
              الشهر الأول فقط <span className="text-xs font-bold text-emerald-700">({subSummary?.gracePeriodDays ?? 30} يوماً)</span>
            </p>
            <div className="text-[10px] text-stone-600 font-bold mt-0.5">
              مستفيدو الشهر الأول (0 د.ج): {(subSummary?.firstMonthExemptSubscribersCount ?? 1).toLocaleString('ar-DZ')}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70">
            <span className="text-[11px] font-bold text-stone-500">مداخيل اشتراكات الشهر 2+ (غير معفية)</span>
            <p className="text-xl font-black text-stone-950 tabular-nums mt-1">
              {(subSummary?.totalCollectedFeesDZD ?? 0).toLocaleString('ar-DZ')} <span className="text-xs font-bold text-stone-500">د.ج</span>
            </p>
            <div className="text-[10px] text-stone-500 mt-0.5">تُحصّل آلياً بعد انقضاء الشهر الأول</div>
          </div>
          <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/60">
            <span className="text-[11px] font-bold text-emerald-900">صافي عوائد الاشتراكات للمالك</span>
            <p className="text-xl font-black text-emerald-950 tabular-nums mt-1">
              {(subSummary?.totalNetOwnerSubscriptionRightsDZD ?? 0).toLocaleString('ar-DZ')} <span className="text-xs font-bold text-emerald-700">د.ج</span>
            </p>
            <div className="text-[10px] text-emerald-800 font-bold mt-0.5">ضرائب مباشرة بالمنصة: 0 د.ج</div>
          </div>
          <div className="p-4 rounded-xl border border-stone-200 bg-white">
            <span className="text-[11px] font-bold text-stone-500">العمولات وسيرفر ڨوڨل</span>
            <p className="text-base font-black text-stone-950 mt-1">
              غير معفية من اليوم الأول
            </p>
            <div className="text-[10px] text-amber-800 font-bold mt-0.5">
              عمولة 1%–1.5% جملة و3% تجزئة + تسوية ڨوڨل أولاً
            </div>
          </div>
        </div>

        {subEntries.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-stone-200">
            <table className="w-full text-right text-xs">
              <thead className="bg-stone-100 text-stone-700 font-bold">
                <tr>
                  <th className="px-3 py-2.5">رقم الوصل</th>
                  <th className="px-3 py-2.5">التاجر / الورشة</th>
                  <th className="px-3 py-2.5">الباقة</th>
                  <th className="px-3 py-2.5">دورة الاشتراك</th>
                  <th className="px-3 py-2.5">المقتطع من الرصيد</th>
                  <th className="px-3 py-2.5">الصافي للمنصة</th>
                  <th className="px-3 py-2.5">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 bg-white">
                {subEntries.slice(0, 6).map((entry) => {
                  const isFirstMonth =
                    entry.deductionStatus === 'first_month_exempt_only' ||
                    Boolean(entry.firstMonthSubscriptionExemptApplied);
                  return (
                    <tr key={entry.subscriptionId} className="hover:bg-stone-50/70">
                      <td className="px-3 py-2.5 font-mono font-bold text-stone-800">{entry.receiptNumber}</td>
                      <td className="px-3 py-2.5 font-bold text-stone-900">
                        {entry.userNameOrBusiness} <span className="text-stone-400 font-normal">· {entry.wilaya}</span>
                      </td>
                      <td className="px-3 py-2.5 text-stone-700">{entry.planName}</td>
                      <td className="px-3 py-2.5 font-bold text-stone-700">
                        {isFirstMonth ? (
                          <span className="text-emerald-700">الشهر الأول (معفى — اشتراك فقط)</span>
                        ) : (
                          <span>الشهر 2+ (اقتطاع آلي)</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-black text-stone-900 tabular-nums">
                        {isFirstMonth ? (
                          <span className="text-emerald-700">0 د.ج (بدلاً من {(entry.standardMonthlyFeeDZD ?? 1200).toLocaleString('ar-DZ')} د.ج)</span>
                        ) : (
                          `${entry.monthlyFeeDZD.toLocaleString('ar-DZ')} د.ج`
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-black text-emerald-700 tabular-nums">
                        +{entry.netOwnerSubscriptionRightDZD.toLocaleString('ar-DZ')} د.ج
                      </td>
                      <td className="px-3 py-2.5 text-stone-500 font-mono text-[11px]">{entry.deductedAtDisplay}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Plans Pricing Grid */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-stone-900">باقات الاشتراكات الشهرية الرمزية</h2>
            <p className="text-xs text-stone-500">الشهر الأول (30 يوماً) معفى للاشتراك فقط (0 د.ج) — ثم يُقتطع تلقائياً من رصيد أرباح المنصة بدءاً من الشهر الثاني</p>
          </div>

          <div className="inline-flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setBillingMode('month1_exempt')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors ${
                billingMode === 'month1_exempt'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              الشهر الأول (معفى: 0 د.ج)
            </button>
            <button
              type="button"
              onClick={() => setBillingMode('month2_renewal')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors ${
                billingMode === 'month2_renewal'
                  ? 'bg-stone-900 text-amber-300 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              الشهر 2+ (اقتطاع آلي)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const isSelected = selectedPlanId === plan.id;
            const isMonth1Mode = billingMode === 'month1_exempt';
            return (
              <div 
                key={plan.id}
                className={`relative rounded-3xl p-6 transition-all flex flex-col justify-between border ${
                  plan.isPopular 
                    ? 'bg-stone-900 text-white border-amber-500 shadow-xl ring-2 ring-amber-400/50' 
                    : 'bg-white text-stone-900 border-stone-200 hover:border-stone-400 shadow-xs'
                }`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3.5 right-6 px-3 py-1 rounded-full bg-amber-400 text-stone-950 font-black text-[11px] shadow-sm">
                    ⭐ الأكثر اختياراً للورشات
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-block mb-2 ${
                      plan.isPopular ? 'bg-amber-400/20 text-amber-300' : 'bg-stone-100 text-stone-700'
                    }`}>
                      {plan.badgeText}
                    </span>
                    <h3 className="text-lg font-black">{plan.nameAr}</h3>
                  </div>

                  {/* Pricing Box */}
                  <div className="py-2 border-y border-stone-200/20 space-y-1">
                    {isMonth1Mode ? (
                      <>
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-black tabular-nums text-emerald-500">0 د.ج</span>
                          <span className={`text-xs font-bold line-through tabular-nums ${plan.isPopular ? 'text-stone-400' : 'text-stone-400'}`}>
                            {plan.monthlyFeeDZD.toLocaleString('ar-DZ')} د.ج
                          </span>
                        </div>
                        <div className={`text-[11px] font-bold ${plan.isPopular ? 'text-emerald-300' : 'text-emerald-700'}`}>
                          معفى للشهر الأول فقط · ثم {plan.monthlyFeeDZD.toLocaleString('ar-DZ')} د.ج من الشهر 2
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-black tabular-nums">{plan.monthlyFeeDZD.toLocaleString('ar-DZ')}</span>
                          <span className="text-xs font-bold text-amber-500">د.ج / الشهر 2+</span>
                        </div>
                        <div className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
                          <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                          <span>اقتطاع آلي من الأرباح (0 د.ج دفع مسبق)</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className={`p-2.5 rounded-xl text-[11px] leading-relaxed ${
                    plan.isPopular ? 'bg-stone-800 text-stone-300' : 'bg-stone-50 text-stone-600 border border-stone-200'
                  }`}>
                    {plan.autoDeductionPolicy}
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <span className={`text-[11px] font-bold block ${plan.isPopular ? 'text-amber-300' : 'text-stone-700'}`}>
                      المزايا المتضمنة:
                    </span>
                    <ul className="space-y-2 text-xs">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            plan.isPopular ? 'text-amber-400' : 'text-emerald-600'
                          }`} />
                          <span className={plan.isPopular ? 'text-stone-300 text-[11px]' : 'text-stone-600 text-[11px]'}>
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Action Button */}
                <div className="pt-6">
                  <button
                    type="button"
                    disabled={isProcessingDeduction}
                    onClick={() => {
                      setSelectedPlanId(plan.id);
                      handleExecuteAutoDeduction(plan);
                    }}
                    className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
                      isMonth1Mode
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white font-black'
                        : plan.isPopular
                        ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 font-black'
                        : 'bg-stone-900 hover:bg-stone-800 text-white'
                    }`}
                  >
                    {isProcessingDeduction && selectedPlanId === plan.id ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{isMonth1Mode ? 'جارٍ تفعيل الشهر الأول المعفى...' : 'جارٍ الاقتطاع من الرصيد...'}</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        <span>
                          {isMonth1Mode
                            ? 'تفعيل الشهر الأول معفى (0 د.ج)'
                            : 'تجديد واقتطاع الشهر 2+ من الرصيد'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* How the Low-Cost Auto-Deduction Engine Works */}
      <div className="bg-stone-50 border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-stone-200">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center font-bold">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-stone-900">
              كيف يعمل نظام إعفاء الشهر الأول للاشتراكات فقط والاقتطاع من الشهر الثاني؟
            </h3>
            <p className="text-xs text-stone-500">
              أطر واضحة تحمي التاجر في بدايته وتضمن استمرارية عمولات المنصة وسيرفر ڨوڨل وفق المادة 6
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-white border border-stone-200 p-4 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center font-black">
              1
            </div>
            <h4 className="font-bold text-stone-900">الشهر الأول: الاشتراك فقط معفى (0 د.ج)</h4>
            <p className="text-stone-600 text-[11px] leading-relaxed">
              خلال الشهر الأول (30 يوماً) لا يُخصم أي رسم اشتراك (0 د.ج) لاختبار المنصة، بينما تبقى عمولات المبيعات (1%–3%) وسيرفر ڨوڨل غير معفية من اليوم الأول.
            </p>
          </div>

          <div className="bg-white border border-stone-200 p-4 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center font-black">
              2
            </div>
            <h4 className="font-bold text-stone-900">تحصيل الأرباح والعمولة من المبيعات</h4>
            <p className="text-stone-600 text-[11px] leading-relaxed">
              عند تسليم الطرد وتوقيع محضر المعاينة الثنائية، تودع أموال المبيعات في رصيد التاجر بعد خصم عمولة الربط النظامية (1%–1.5% جملة و3% تجزئة والتاجر يحتفظ بـ 97%–99%).
            </p>
          </div>

          <div className="bg-white border border-stone-200 p-4 rounded-2xl space-y-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-900 flex items-center justify-center font-black">
              3
            </div>
            <h4 className="font-bold text-stone-900">من الشهر 2+: اقتطاع آلي من الأرباح</h4>
            <p className="text-stone-600 text-[11px] leading-relaxed">
              بدءاً من الشهر الثاني تُخصم قيمة الاشتراك الرمزي (300 إلى 2,500 د.ج) آلياً من الأرباح المتجمعة (0 د.ج من جيب التاجر)، مع إصدار وصل رسمي بالعملية.
            </p>
          </div>
        </div>
      </div>

      {/* MODAL: Printable Official Subscription Receipt */}
      {showReceiptModal && lastDeductionReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-6 text-right max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-4 border-b border-stone-200">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center font-black">
                  DZ
                </span>
                <div>
                  <h3 className="text-base font-black text-stone-900">
                    {lastDeductionReceipt.firstMonthSubscriptionExemptApplied
                      ? 'وصل تفعيل الشهر الأول المعفى (الاشتراكات فقط)'
                      : 'وصل اقتطاع اشتراك الشهر 2+ المعتمد'}
                  </h3>
                  <span className="text-[11px] text-stone-500 font-mono">
                    الجمهورية الجزائرية الديمقراطية الشعبية · منصة الأناقة
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl space-y-3 font-mono text-xs">
              <div className="flex justify-between items-center text-stone-600">
                <span>رقم الوصل الرسمي:</span>
                <strong className="text-stone-900 font-bold">{lastDeductionReceipt.receiptNumber}</strong>
              </div>

              <div className="flex justify-between items-center text-stone-600">
                <span>تاريخ وتوقيت التفعيل:</span>
                <span className="text-stone-900">{lastDeductionReceipt.deductedAt}</span>
              </div>

              <div className="flex justify-between items-center text-stone-600">
                <span>اسم التاجر / الورشة:</span>
                <strong className="text-stone-900">{lastDeductionReceipt.userNameOrBusiness}</strong>
              </div>

              <div className="flex justify-between items-center text-stone-600">
                <span>الولاية:</span>
                <span className="text-stone-900">{lastDeductionReceipt.wilaya}</span>
              </div>

              <div className="flex justify-between items-center text-stone-600">
                <span>الباقة المختارة:</span>
                <strong className="text-amber-800">{lastDeductionReceipt.planName}</strong>
              </div>

              <div className="pt-2 border-t border-stone-200 flex justify-between items-center text-stone-900 text-sm">
                <span className="font-bold">المبلغ المقتطع للاشتراك الآن:</span>
                <strong className="text-emerald-700 font-black text-base tabular-nums">
                  {lastDeductionReceipt.monthlyFeeDZD.toLocaleString('ar-DZ')} د.ج
                  {lastDeductionReceipt.firstMonthSubscriptionExemptApplied ? ' (الشهر الأول معفى فقط)' : ''}
                </strong>
              </div>

              {lastDeductionReceipt.exemptScopeAr && (
                <div className="text-[11px] font-sans font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                  {lastDeductionReceipt.exemptScopeAr}
                </div>
              )}

              <div className="flex justify-between items-center text-stone-500 text-[11px]">
                <span>التجديد الآلي القادم (الشهر 2+):</span>
                <span className="font-bold text-stone-900">
                  {lastDeductionReceipt.nextRenewalDate}
                  {lastDeductionReceipt.standardMonthlyFeeDZD
                    ? ` (${lastDeductionReceipt.standardMonthlyFeeDZD.toLocaleString('ar-DZ')} د.ج)`
                    : ''}
                </span>
              </div>

              <div className="flex justify-between items-center text-stone-500 text-[11px]">
                <span>الرصيد المتبقي بالمنصة:</span>
                <span className="font-bold text-stone-900 tabular-nums">{lastDeductionReceipt.newRemainingBalanceDZD.toLocaleString('ar-DZ')} د.ج</span>
              </div>

              <div className="flex justify-between items-center text-stone-500 text-[11px]">
                <span>الجهة المستفيدة (الخزينة المركزية):</span>
                <span className="text-stone-900 font-bold">{lastDeductionReceipt.treasuryBeneficiary}</span>
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span className="font-bold">{lastDeductionReceipt.officialStamp}</span>
              </div>
              <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-amber-300">
                مصدق وموثق
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة الوصل</span>
              </button>

              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition-colors"
              >
                إغلاق والعودة
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
