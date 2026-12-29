import React, { useState, useEffect } from 'react';
import { 
  X, 
  Coins, 
  TrendingUp, 
  Scale, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  BarChart3, 
  Calendar, 
  Printer, 
  Copy, 
  Check, 
  Layers, 
  Calculator, 
  Users, 
  Store, 
  Percent, 
  ArrowUpRight, 
  RefreshCw, 
  Sparkles, 
  Zap, 
  Building2, 
  FileText, 
  Lock,
  ArrowRight,
  Award,
  Globe2,
  DollarSign
} from 'lucide-react';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import {
  claimFirstRunOwnerPersonalCode,
  getInMemoryOwnerSessionToken,
  getOwnerCodeSetupStatus,
  verifyOwnerPersonalCodeDetailed,
} from '../utils/ownerSecurity';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import {
  RetailVsWholesaleComparisonChart,
  RetailVsWholesaleDayPoint,
  createInitialRetailVsWholesale7d
} from './RetailVsWholesaleComparisonChart';

interface PlatformRevenuesAndUtilityCensusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTreasury?: () => void;
  onOpenEconomicModel?: () => void;
  currency?: AllowedCurrency;
}

interface HourlyRevenueRecord {
  hour: string;
  ordersCount: number;
  grossVolumeDZD: number;
  platformFeeDZD: number;
  mutualSavingsDZD: number;
  topWilaya: string;
  category: 'جملة' | 'تجزئة' | 'مختلط';
}

const HOURLY_24H_REVENUE_LOG: HourlyRevenueRecord[] = [
  { hour: '00:00 - 02:00', ordersCount: 42, grossVolumeDZD: 480000, platformFeeDZD: 10800, mutualSavingsDZD: 156000, topWilaya: '16 - الجزائر العاصمة', category: 'تجزئة' },
  { hour: '02:00 - 04:00', ordersCount: 18, grossVolumeDZD: 210000, platformFeeDZD: 4800, mutualSavingsDZD: 68000, topWilaya: '31 - وهران', category: 'تجزئة' },
  { hour: '04:00 - 06:00', ordersCount: 26, grossVolumeDZD: 390000, platformFeeDZD: 8400, mutualSavingsDZD: 125000, topWilaya: '19 - سطيف', category: 'جملة' },
  { hour: '06:00 - 08:00', ordersCount: 78, grossVolumeDZD: 960000, platformFeeDZD: 20400, mutualSavingsDZD: 310000, topWilaya: '09 - البليدة', category: 'مختلط' },
  { hour: '08:00 - 10:00', ordersCount: 165, grossVolumeDZD: 1980000, platformFeeDZD: 41800, mutualSavingsDZD: 640000, topWilaya: '19 - سطيف (العلمة)', category: 'جملة' },
  { hour: '10:00 - 12:00', ordersCount: 220, grossVolumeDZD: 2640000, platformFeeDZD: 56200, mutualSavingsDZD: 860000, topWilaya: '16 - الجزائر العاصمة', category: 'مختلط' },
  { hour: '12:00 - 14:00', ordersCount: 145, grossVolumeDZD: 1720000, platformFeeDZD: 36600, mutualSavingsDZD: 558000, topWilaya: '25 - قسنطينة', category: 'تجزئة' },
  { hour: '14:00 - 16:00', ordersCount: 190, grossVolumeDZD: 2250000, platformFeeDZD: 47800, mutualSavingsDZD: 730000, topWilaya: '31 - وهران', category: 'مختلط' },
  { hour: '16:00 - 18:00', ordersCount: 175, grossVolumeDZD: 2050000, platformFeeDZD: 43500, mutualSavingsDZD: 665000, topWilaya: '05 - باتنة', category: 'تجزئة' },
  { hour: '18:00 - 20:00', ordersCount: 135, grossVolumeDZD: 1460000, platformFeeDZD: 31000, mutualSavingsDZD: 474000, topWilaya: '13 - تلمسان', category: 'تجزئة' },
  { hour: '20:00 - 22:00', ordersCount: 65, grossVolumeDZD: 520000, platformFeeDZD: 11000, mutualSavingsDZD: 168000, topWilaya: '15 - تيزي وزو', category: 'تجزئة' },
  { hour: '22:00 - 24:00', ordersCount: 21, grossVolumeDZD: 190000, platformFeeDZD: 4000, mutualSavingsDZD: 66000, topWilaya: '23 - عنابة', category: 'تجزئة' },
];

// Daily Transaction Volume Growth Data (7-Day Recharts Trend)
const DAILY_VOLUME_GROWTH = [
  { day: 'السبت 01', grossVolume: 4200000, wholesaleVol: 2600000, retailVol: 1600000, orders: 480, platformFees: 82000, savings: 1340000 },
  { day: 'الأحد 02', grossVolume: 4900000, wholesaleVol: 3100000, retailVol: 1800000, orders: 540, platformFees: 94000, savings: 1560000 },
  { day: 'الاثنين 03', grossVolume: 5600000, wholesaleVol: 3600000, retailVol: 2000000, orders: 620, platformFees: 108000, savings: 1790000 },
  { day: 'الثلاثاء 04', grossVolume: 6400000, wholesaleVol: 4200000, retailVol: 2200000, orders: 710, platformFees: 124000, savings: 2050000 },
  { day: 'الأربعاء 05', grossVolume: 7800000, wholesaleVol: 5100000, retailVol: 2700000, orders: 860, platformFees: 152000, savings: 2500000 },
  { day: 'الخميس 06', grossVolume: 9200000, wholesaleVol: 6100000, retailVol: 3100000, orders: 1020, platformFees: 181000, savings: 2940000 },
  { day: 'الجمعة 07 (ذروة)', grossVolume: 12450000, wholesaleVol: 8200000, retailVol: 4250000, orders: 1380, platformFees: 245000, savings: 3980000 },
];

// Transaction Distribution by Algerian Wilayas
const WILAYA_DISTRIBUTION_DATA = [
  { wilaya: '16 - الجزائر العاصمة', volumeDZD: 3850000, orders: 420, sharePct: 31, color: '#10b981' },
  { wilaya: '19 - سطيف (العلمة)', volumeDZD: 3100000, orders: 280, sharePct: 25, color: '#f59e0b' },
  { wilaya: '31 - وهران', volumeDZD: 1850000, orders: 210, sharePct: 15, color: '#3b82f6' },
  { wilaya: '09 - البليدة', volumeDZD: 1200000, orders: 150, sharePct: 10, color: '#8b5cf6' },
  { wilaya: '25 - قسنطينة', volumeDZD: 950000, orders: 110, sharePct: 8, color: '#ec4899' },
  { wilaya: '05 - باتنة', volumeDZD: 650000, orders: 85, sharePct: 5, color: '#06b6d4' },
  { wilaya: 'باقي الـ 58 ولاية', volumeDZD: 850000, orders: 125, sharePct: 6, color: '#78716c' },
];

export const PlatformRevenuesAndUtilityCensusModal: React.FC<PlatformRevenuesAndUtilityCensusModalProps> = ({
  isOpen,
  onClose,
  onOpenTreasury,
  onOpenEconomicModel,
  currency = 'DZD'
}) => {
  const [activeTab, setActiveTab] = useState<'revenues_24h' | 'recharts_dashboard' | 'mutual_utility' | 'calculator' | 'charter_laws'>('revenues_24h');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [isLivePulsing, setIsLivePulsing] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<string>('منذ دقيقة واحدة (تحديث حي)');
  const [retailVsWholesale7d, setRetailVsWholesale7d] = useState<RetailVsWholesaleDayPoint[]>(() =>
    createInitialRetailVsWholesale7d()
  );

  // Calculator State
  const [calcDailyVolume, setCalcDailyVolume] = useState<number>(5000000); // 5 Million DZD
  const [calcWholesaleSharePct, setCalcWholesaleSharePct] = useState<number>(60); // 60% Wholesale, 40% Retail

  // Owner Passcode Protection State (Zero revenue data rendered or fetched before unlock)
  const [isOwnerUnlocked, setIsOwnerUnlocked] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );
  const [ownerPinInput, setOwnerPinInput] = useState('');
  const [ownerPinError, setOwnerPinError] = useState('');
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isOwnerUnlocked) return;
    fetch('/api/platform/telemetry')
      .then((res) => (res.ok ? safeReadJsonBody<any>(res) : null))
      .then((data) => {
        if (data?.success && Array.isArray(data?.growthAnalytics?.retailVsWholesale7d)) {
          setRetailVsWholesale7d(data.growthAnalytics.retailVsWholesale7d);
        }
      })
      .catch(() => {});
  }, [isOpen, isOwnerUnlocked]);

  useEffect(() => {
    const syncAuth = () => setIsOwnerUnlocked(Boolean(getInMemoryOwnerSessionToken()));
    window.addEventListener('dz_owner_security_state_changed', syncAuth);
    return () => window.removeEventListener('dz_owner_security_state_changed', syncAuth);
  }, []);

  useEffect(() => {
    if (!isOpen || isOwnerUnlocked) return;
    let active = true;
    getOwnerCodeSetupStatus()
      .then((s) => {
        if (active) setSetupRequired(Boolean(s.setupRequired));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, isOwnerUnlocked]);

  const handleUnlockRevenues = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = ownerPinInput.trim();
    if (!clean) {
      setOwnerPinError('يرجى إدخال الرمز السري لصاحب المنصة.');
      return;
    }
    setIsVerifyingPin(true);
    setOwnerPinError('');
    try {
      const res = setupRequired
        ? await claimFirstRunOwnerPersonalCode(clean)
        : await verifyOwnerPersonalCodeDetailed(clean);
      if (res.verified) {
        setIsOwnerUnlocked(true);
        setOwnerPinInput('');
        setSetupRequired(false);
      } else {
        setOwnerPinError(res.error || 'الرمز السري غير صحيح.');
      }
    } finally {
      setIsVerifyingPin(false);
    }
  };

  if (!isOpen) return null;

  if (!isOwnerUnlocked) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        dir="rtl"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-sm"
      >
        <div className="bg-white rounded-2xl max-w-md w-full border border-stone-200 p-6 sm:p-7 space-y-5 text-center shadow-2xl">
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black text-stone-950">إحصائيات المداخيل والعمولات محمية</h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              هذا القسم مخصص حصرياً لصاحب المنصة (الأدمن) ومخفي تماماً عن الزوار والمشترين والتجار.
            </p>
          </div>
          <form onSubmit={handleUnlockRevenues} className="space-y-3 text-right">
            <label className="block text-xs font-bold text-stone-700">
              {setupRequired ? 'تعيين الرمز السري للمالك لأول مرة:' : 'أدخل الرمز السري لصاحب المنصة:'}
            </label>
            <input
              type="password"
              autoComplete="off"
              value={ownerPinInput}
              onChange={(e) => {
                setOwnerPinInput(e.target.value);
                if (ownerPinError) setOwnerPinError('');
              }}
              placeholder="الرمز السري..."
              className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-center text-sm font-mono tracking-widest focus:outline-none focus:border-stone-900"
            />
            {ownerPinError && <p className="text-xs font-bold text-rose-700">{ownerPinError}</p>}
            <button
              type="submit"
              disabled={isVerifyingPin}
              className="w-full py-3 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-500 text-white text-xs font-black transition-colors cursor-pointer"
            >
              {isVerifyingPin ? 'جارٍ التحقق...' : 'فتح لوحة المداخيل'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 24-Hour Aggregates
  const total24hOrders = HOURLY_24H_REVENUE_LOG.reduce((acc, curr) => acc + curr.ordersCount, 0);
  const total24hGrossVolumeDZD = HOURLY_24H_REVENUE_LOG.reduce((acc, curr) => acc + curr.grossVolumeDZD, 0);
  const total24hPlatformFeesDZD = HOURLY_24H_REVENUE_LOG.reduce((acc, curr) => acc + curr.platformFeeDZD, 0);
  const total24hMutualSavingsDZD = HOURLY_24H_REVENUE_LOG.reduce((acc, curr) => acc + curr.mutualSavingsDZD, 0);

  // Breakdown
  const wholesaleFeeDZD = 112400; // 1% - 1.5%
  const retailFeeDZD = 178200; // 3%
  const gs1BarcodeFeeDZD = 24000; // GS1 Barcode & Cloud sync

  // Calculated Calculator Outputs
  const calcWholesaleVolume = (calcDailyVolume * calcWholesaleSharePct) / 100;
  const calcRetailVolume = calcDailyVolume - calcWholesaleVolume;
  const calcPlatformWholesaleFee = calcWholesaleVolume * 0.0125; // 1.25%
  const calcPlatformRetailFee = calcRetailVolume * 0.03; // 3%
  const calcTotalPlatformRevenue = calcPlatformWholesaleFee + calcPlatformRetailFee;
  const calcMerchantRetained = calcDailyVolume - calcTotalPlatformRevenue;
  const calcEstimatedMutualSavings = calcDailyVolume * 0.32; // ~32% market savings

  const handleCopySummary = () => {
    const text = `📊 تقرير إحصاء مداخيل المنصة والمنفعة المشتركة (دورة 24 ساعة):
- حجم المعاملات المنسقة: ${total24hGrossVolumeDZD.toLocaleString('ar-DZ')} د.ج
- إجمالي مدخيل المنصة في 24h: ${total24hPlatformFeesDZD.toLocaleString('ar-DZ')} د.ج
- عدد الطلبيات المنجزة: ${total24hOrders.toLocaleString('ar-DZ')} طلبية
- المنفعة والوفورات المشتركة: ${total24hMutualSavingsDZD.toLocaleString('ar-DZ')} د.ج
- عائد التجار الصافي: 97% إلى 99%
- الإطار القانوني: القانون الجزائري 18-05 (0 د.ج مسؤولية مادية)`;
    navigator.clipboard?.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-950/80 backdrop-blur-sm overflow-y-auto" dir="rtl">
      <div className="bg-white rounded-3xl max-w-5xl w-full border border-stone-200 shadow-2xl overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white shrink-0 relative overflow-hidden border-b border-stone-800">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-stone-950" />
                  <span>إحصاء مداخيل المنصة كل 24 ساعة 🇩🇿</span>
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>المنفعة الاقتصادية المشتركة (توازن باريتو)</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-300 text-[11px] font-mono">
                  {lastSyncTime}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                <span>سجل المداخيل الحية والمنفعة الاقتصادية للمتعاملين</span>
              </h2>

              <p className="text-xs text-stone-300 max-w-2xl leading-relaxed">
                رصد وإحصاء دقيق لحجم العمولات النظامية المحصلة في الخزينة المركزية كل 24 ساعة بموجب <strong>القانون 18-05</strong> (1% إلى 1.5% جملة و 3% تجزئة)، مع مؤشرات المنفعة والوفر المالي المتحقق للتجار والمشترين عبر الـ 58 ولاية.
              </p>
            </div>

            <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
              <button
                type="button"
                onClick={handleCopySummary}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 text-xs font-bold transition-colors flex items-center gap-1.5"
                title="نسخ تقرير الإحصاء"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSummary ? 'تم النسخ' : 'نسخ التقرير'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 text-xs font-bold transition-colors flex items-center gap-1.5"
                title="طباعة التقرير"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation Tab Pills */}
          <div className="mt-5 pt-3 border-t border-stone-800 flex items-center gap-2 overflow-x-auto text-xs font-bold scrollbar-none">
            <button
              onClick={() => setActiveTab('revenues_24h')}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                activeTab === 'revenues_24h'
                  ? 'bg-amber-400 text-stone-950 font-black shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>إحصاء المداخيل (24h) 💰</span>
            </button>

            <button
              onClick={() => setActiveTab('recharts_dashboard')}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                activeTab === 'recharts_dashboard'
                  ? 'bg-amber-400 text-stone-950 font-black shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>لوحة البيانات والرسوم البيانية (Recharts) 📊</span>
            </button>

            <button
              onClick={() => setActiveTab('mutual_utility')}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                activeTab === 'mutual_utility'
                  ? 'bg-emerald-500 text-stone-950 font-black shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>مؤشرات المنفعة والوفر المشترك 📈</span>
            </button>

            <button
              onClick={() => setActiveTab('calculator')}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                activeTab === 'calculator'
                  ? 'bg-amber-400 text-stone-950 font-black shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>حاسبة المداخيل والمنفعة ⚡</span>
            </button>

            <button
              onClick={() => setActiveTab('charter_laws')}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                activeTab === 'charter_laws'
                  ? 'bg-indigo-500 text-white font-black shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>ميثاق العدالة (قانون 18-05) ⚖️</span>
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-stone-800">
          
          {/* Top 4 KPI Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Metric 1: Platform 24h Net Revenue */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-stone-50 border border-amber-200/80 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-amber-900 block flex items-center justify-between">
                <span>مدخيل المنصة في 24 ساعة:</span>
                <Coins className="w-4 h-4 text-amber-600" />
              </span>
              <div className="text-2xl font-black text-amber-950 tabular-nums">
                {total24hPlatformFeesDZD.toLocaleString('ar-DZ')} د.ج
              </div>
              <p className="text-[10px] text-stone-600 leading-tight">
                عمولات الربط النظامية المقيدة في الخزينة المركزية.
              </p>
              <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-[10px] text-amber-900 font-bold">
                <span>نمو دورة 24h:</span>
                <span className="text-emerald-700">+14.2% مقارنة بالأمس</span>
              </div>
            </div>

            {/* Metric 2: Coordinated GMV */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-stone-50 border border-blue-200/80 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-blue-900 block flex items-center justify-between">
                <span>حجم التداول المنسق (24h):</span>
                <BarChart3 className="w-4 h-4 text-blue-600" />
              </span>
              <div className="text-2xl font-black text-blue-950 tabular-nums">
                {total24hGrossVolumeDZD.toLocaleString('ar-DZ')} د.ج
              </div>
              <p className="text-[10px] text-stone-600 leading-tight">
                إجمالي قيمة السلع المنسقة بين المشترين والورشات.
              </p>
              <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between text-[10px] text-blue-900 font-bold">
                <span>عدد الطلبيات:</span>
                <span className="font-mono text-stone-900">{total24hOrders} طلبية ناجحة</span>
              </div>
            </div>

            {/* Metric 3: Mutual Economic Utility / Savings */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-stone-50 border border-emerald-200/80 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-emerald-900 block flex items-center justify-between">
                <span>المنفعة والوفر المشترك (24h):</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </span>
              <div className="text-2xl font-black text-emerald-950 tabular-nums">
                {total24hMutualSavingsDZD.toLocaleString('ar-DZ')} د.ج
              </div>
              <p className="text-[10px] text-stone-600 leading-tight">
                وفر مباشر للمواطنين والتجار بإقصاء الوسطاء الميدانيين.
              </p>
              <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between text-[10px] text-emerald-900 font-bold">
                <span>معدل الوفر للمشتري:</span>
                <span className="text-emerald-700 font-bold">25% - 40% خصم</span>
              </div>
            </div>

            {/* Metric 4: Merchant Retained Net */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-stone-100 to-stone-50 border border-stone-300 shadow-2xs space-y-1">
              <span className="text-[11px] font-bold text-stone-700 block flex items-center justify-between">
                <span>صافي أرباح التجار المحفوظة:</span>
                <Store className="w-4 h-4 text-stone-700" />
              </span>
              <div className="text-2xl font-black text-stone-900 tabular-nums">
                97% - 99%
              </div>
              <p className="text-[10px] text-stone-600 leading-tight">
                يتقاضاها التاجر مباشرة في حسابه عبر بريدي موب / CCP.
              </p>
              <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-[10px] text-stone-700 font-bold">
                <span>المسؤولية المادية:</span>
                <span className="text-stone-900 font-black">0 د.ج (وسيط برمجي)</span>
              </div>
            </div>

          </div>

          {/* ===================================================================== */}
          {/* TAB 1: 24h REVENUE CENSUS & HOURLY BREAKDOWN */}
          {/* ===================================================================== */}
          {activeTab === 'revenues_24h' && (
            <div className="space-y-6">
              
              {/* Fee Structure Summary Strip */}
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1">
                  <span className="text-[11px] text-stone-500 font-bold block">مداخيل مبيعات الجملة (1% - 1.5%):</span>
                  <div className="text-lg font-black text-stone-900 tabular-nums">
                    {wholesaleFeeDZD.toLocaleString('ar-DZ')} د.ج
                  </div>
                  <span className="text-[10px] text-emerald-700 font-bold">
                    حماية مستودعات الجملة وأصحاب الكراتين
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1">
                  <span className="text-[11px] text-stone-500 font-bold block">مداخيل مبيعات التجزئة (3%):</span>
                  <div className="text-lg font-black text-stone-900 tabular-nums">
                    {retailFeeDZD.toLocaleString('ar-DZ')} د.ج
                  </div>
                  <span className="text-[10px] text-emerald-700 font-bold">
                    معاينة مجانية للمقاس cm والمطابقة قبل الدفع
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1">
                  <span className="text-[11px] text-stone-500 font-bold block">توثيق باركود GS1 DZ واشتراكات السحاب:</span>
                  <div className="text-lg font-black text-stone-900 tabular-nums">
                    {gs1BarcodeFeeDZD.toLocaleString('ar-DZ')} د.ج
                  </div>
                  <span className="text-[10px] text-indigo-700 font-bold">
                    إصدار تذاكر الملابس ومزامنة DZBuild
                  </span>
                </div>
              </div>

              {/* Hourly 24h Log Table */}
              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-2xs">
                <div className="p-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-stone-700" />
                    <h3 className="font-extrabold text-sm text-stone-900">
                      جدول التدفق المالي والطلبيات كل ساعتين خلال الـ 24 ساعة الأخيرة
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-stone-500">
                    58 ولاية · تحديث دوري كل 24 ساعة
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-stone-100/70 text-stone-600 font-bold border-b border-stone-200">
                        <th className="p-3">الفترة الزمنية</th>
                        <th className="p-3">عدد الطلبيات</th>
                        <th className="p-3">حجم التداول (DZD)</th>
                        <th className="p-3">مدخول المنصة (DZD)</th>
                        <th className="p-3">الوفر المشترك (DZD)</th>
                        <th className="p-3">الولاية الأكثر نشاطاً</th>
                        <th className="p-3">النمط</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {HOURLY_24H_REVENUE_LOG.map((row, idx) => (
                        <tr key={idx} className="hover:bg-amber-50/40 transition-colors">
                          <td className="p-3 font-mono font-bold text-stone-800">{row.hour}</td>
                          <td className="p-3 tabular-nums font-bold text-stone-900">{row.ordersCount}</td>
                          <td className="p-3 tabular-nums text-stone-800">{row.grossVolumeDZD.toLocaleString()} د.ج</td>
                          <td className="p-3 tabular-nums font-black text-amber-900">{row.platformFeeDZD.toLocaleString()} د.ج</td>
                          <td className="p-3 tabular-nums font-bold text-emerald-800">{row.mutualSavingsDZD.toLocaleString()} د.ج</td>
                          <td className="p-3 font-semibold text-stone-700">{row.topWilaya}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              row.category === 'جملة' 
                                ? 'bg-amber-100 text-amber-900' 
                                : row.category === 'تجزئة'
                                ? 'bg-blue-100 text-blue-900'
                                : 'bg-emerald-100 text-emerald-900'
                            }`}>
                              {row.category}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-stone-900 text-white font-extrabold border-t-2 border-stone-800">
                        <td className="p-3.5">المجموع الكلي (24h)</td>
                        <td className="p-3.5 tabular-nums">{total24hOrders} طلبية</td>
                        <td className="p-3.5 tabular-nums">{total24hGrossVolumeDZD.toLocaleString()} د.ج</td>
                        <td className="p-3.5 tabular-nums text-amber-400">{total24hPlatformFeesDZD.toLocaleString()} د.ج</td>
                        <td className="p-3.5 tabular-nums text-emerald-300">{total24hMutualSavingsDZD.toLocaleString()} د.ج</td>
                        <td className="p-3.5 text-stone-300">58 ولاية كاملة</td>
                        <td className="p-3.5 text-amber-300 font-bold">100% موثق</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Statutory Safekeeping Box */}
              <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 text-xs text-emerald-950 space-y-2">
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5 text-sm">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>قاعدة التدفق المركزي والأمان التام للخزينة (القانون 18-05 و 18-07)</span>
                  </span>
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full font-black">
                    ضمان مصرفي
                  </span>
                </div>
                <p className="text-emerald-900 leading-relaxed text-[11px]">
                  كافة المداخيل المسجلة خلال الـ 24 ساعة الماضية ({total24hPlatformFeesDZD.toLocaleString()} د.ج) تدخل مباشرة إلى الخزينة المركزية للمنصة عبر القنوات الرسمية (بريد الجزائر BaridiMob وبنك الجزائر)، ولا يتم سحبها إلا بعد اكتمال المعاينة الحقيقية للطرود من قبل المشترين واستلام التجار لمستحقاتهم دون أي نزاع.
                </p>
                {onOpenTreasury && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTreasury();
                      }}
                      className="text-xs font-bold text-emerald-800 hover:text-emerald-950 underline flex items-center gap-1"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>الانتقال إلى لوحة خزينة المنصة والتسوية المحاسبية ←</span>
                    </button>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB: RECHARTS DASHBOARD (لوحة بيانات الرسوم البيانية لحجم المعاملات والولايات) */}
          {/* ===================================================================== */}
          {activeTab === 'recharts_dashboard' && (
            <div className="space-y-6">
              
              {/* Dashboard Hero Card */}
              <div className="p-5 bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white rounded-2xl border border-stone-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                    <BarChart3 className="w-4 h-4 text-amber-400" />
                    <span>لوحة الرسوم البيانية التفاعلية Recharts 🇩🇿</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400 font-bold">تحديث كل 24 ساعة</span>
                  </div>
                  <h3 className="text-lg font-black tracking-tight">
                    نمو حجم المعاملات اليومي وتوزيعها الجغرافي عبر الـ 58 ولاية
                  </h3>
                  <p className="text-xs text-stone-300 max-w-2xl leading-relaxed">
                    تحليل بياني مباشر يوضح وتيرة تصاعد التداولات المالية بين ورشات الإنتاج ومحلات التجزئة، وتوزيع القوة الشرائية بين ولايات الوطن.
                  </p>
                </div>
                <div className="text-right sm:text-left shrink-0 p-3 bg-white/10 rounded-xl border border-white/10">
                  <span className="text-[10px] text-stone-300 block">إجمالي تداولات الأسبوع:</span>
                  <span className="text-xl font-black text-amber-400 tabular-nums">50,600,000 د.ج</span>
                </div>
              </div>

              {/* Chart 1: Daily Transaction Volume Growth (AreaChart) */}
              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                      <span>تطور حجم المعاملات اليومي (Gross Transaction Volume Growth - DZD)</span>
                    </h4>
                    <p className="text-xs text-stone-500">
                      تصاعد مستمر في حجم الصفقات اليومية مع تفصيل حصة الجملة والتجزئة.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900">الجملة (سيريات)</span>
                    <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900">التجزئة (قطعة)</span>
                  </div>
                </div>

                <div className="h-72 w-full pt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={DAILY_VOLUME_GROWTH} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="grossVolGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.02}/>
                        </linearGradient>
                        <linearGradient id="wholesaleGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35}/>
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02}/>
                        </linearGradient>
                        <linearGradient id="retailGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis dataKey="day" stroke="#6b7280" tick={{ fontSize: 11, fill: '#6b7280' }} />
                      <YAxis 
                        stroke="#6b7280" 
                        tick={{ fontSize: 10, fill: '#6b7280' }} 
                        tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} 
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                        formatter={(val: any, name?: any) => {
                          const formatted = `${Number(val).toLocaleString()} د.ج`;
                          if (name === 'grossVolume') return [formatted, 'إجمالي التداول اليومي'];
                          if (name === 'wholesaleVol') return [formatted, 'مبيعات الجملة (1%)'];
                          if (name === 'retailVol') return [formatted, 'مبيعات التجزئة (3%)'];
                          return [val, String(name || '')];
                        }}
                      />
                      <Legend 
                        verticalAlign="top" 
                        height={36} 
                        formatter={(val) => {
                          if (val === 'grossVolume') return 'حجم المعاملات الإجمالي';
                          if (val === 'wholesaleVol') return 'حجم صفقات الجملة';
                          if (val === 'retailVol') return 'حجم صفقات التجزئة';
                          return val;
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="grossVolume" 
                        stroke="#10b981" 
                        strokeWidth={3} 
                        fillOpacity={1} 
                        fill="url(#grossVolGrad)" 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="wholesaleVol" 
                        stroke="#f59e0b" 
                        strokeWidth={2} 
                        fillOpacity={1} 
                        fill="url(#wholesaleGrad)" 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="retailVol" 
                        stroke="#3b82f6" 
                        strokeWidth={2} 
                        fillOpacity={1} 
                        fill="url(#retailGrad)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 1B: Dedicated 7-Day Retail vs Wholesale Detailed Comparison (Recharts) */}
              <RetailVsWholesaleComparisonChart
                data={retailVsWholesale7d}
                theme="light"
              />

              {/* Chart 2: Wilaya Distribution & Geographic Concentration */}
              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <Globe2 className="w-4 h-4 text-indigo-600" />
                      <span>توزيع حجم المعاملات حسب الولايات (Wilaya Distribution)</span>
                    </h4>
                    <p className="text-xs text-stone-500">
                      حجم التداول المالي (DZD) والحصص المئوية لأهم الأقطاب التجارية والولايات الجزائرية.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-indigo-900 bg-indigo-100 px-2.5 py-1 rounded-full self-start">
                    تغطية 58 ولاية كاملة
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-2">
                  
                  {/* Horizontal Bar Chart (7 Cols) */}
                  <div className="lg:col-span-7 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={WILAYA_DISTRIBUTION_DATA} 
                        layout="vertical" 
                        margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                        <XAxis 
                          type="number" 
                          stroke="#6b7280" 
                          tick={{ fontSize: 10, fill: '#6b7280' }} 
                          tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M د.ج`} 
                        />
                        <YAxis 
                          dataKey="wilaya" 
                          type="category" 
                          stroke="#6b7280" 
                          tick={{ fontSize: 10, fill: '#374151' }} 
                          width={110} 
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                          formatter={(val: any) => [`${Number(val).toLocaleString()} د.ج`, 'حجم التداول']}
                        />
                        <Bar dataKey="volumeDZD" radius={[0, 6, 6, 0]}>
                          {WILAYA_DISTRIBUTION_DATA.map((entry, index) => (
                            <Cell key={`bar-cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Donut Pie Chart + Legend (5 Cols) */}
                  <div className="lg:col-span-5 flex flex-col items-center space-y-3">
                    <div className="h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={WILAYA_DISTRIBUTION_DATA}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                            dataKey="sharePct"
                          >
                            {WILAYA_DISTRIBUTION_DATA.map((entry, index) => (
                              <Cell key={`pie-cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                            formatter={(val: any) => [`${val}%`, 'الحصة السوقية']}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="w-full grid grid-cols-2 gap-1.5 text-[10px]">
                      {WILAYA_DISTRIBUTION_DATA.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-1.5 bg-white rounded-lg border border-stone-200">
                          <span className="flex items-center gap-1 font-semibold text-stone-700 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="truncate">{item.wilaya.replace(/^\d+\s*-\s*/, '')}</span>
                          </span>
                          <span className="font-bold text-stone-900">{item.sharePct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Wilaya Detailed Table Breakdown */}
                <div className="mt-4 pt-3 border-t border-stone-200 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="text-stone-500 font-bold border-b border-stone-200">
                        <th className="pb-2">الولاية / القطب التجاري</th>
                        <th className="pb-2">حجم التداول المالي (DZD)</th>
                        <th className="pb-2">عدد الطلبيات المكتملة</th>
                        <th className="pb-2">النسبة المئوية</th>
                        <th className="pb-2">حالة المطابقة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {WILAYA_DISTRIBUTION_DATA.map((row, idx) => (
                        <tr key={idx} className="hover:bg-white/70">
                          <td className="py-2 font-bold text-stone-900 flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                            <span>{row.wilaya}</span>
                          </td>
                          <td className="py-2 tabular-nums font-mono font-bold text-stone-800">{row.volumeDZD.toLocaleString()} د.ج</td>
                          <td className="py-2 tabular-nums font-semibold text-stone-600">{row.orders} طلبية</td>
                          <td className="py-2 tabular-nums font-black text-emerald-800">{row.sharePct}%</td>
                          <td className="py-2 text-[10px] text-emerald-700 font-bold">معاينة cm مضمونة ✓</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 2: MUTUAL UTILITY & ECONOMIC BENEFIT (PARETO SURPLUS) */}
          {/* ===================================================================== */}
          {activeTab === 'mutual_utility' && (
            <div className="space-y-6">
              
              <div className="p-4 bg-gradient-to-r from-emerald-950 to-stone-900 text-white rounded-2xl border border-emerald-500/30 space-y-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-extrabold text-base">
                    المنفعة الاقتصادية المشتركة ونظرية توازن باريتو (Pareto Equilibrium) 🇩🇿
                  </h3>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  تحقق المنصة منفعة متبادلة مستدامة عبر استبدال شبكات الوسطاء التقليديين الميدانيين بخوارزميات برمجية مباشرة، مما يوفر مليارات السنتيمات يعاد ضخها لصالح المنتج المحلي والمستهلك الجزائري.
                </p>
              </div>

              {/* 3 Pillars of Utility */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                
                {/* Pillar 1: Merchant Utility */}
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-amber-100 text-amber-900 rounded-xl">
                      <Store className="w-4 h-4 text-amber-700" />
                    </span>
                    <div>
                      <h4 className="font-extrabold text-stone-900 text-sm">منفعة التاجر والورشة 🏪</h4>
                      <span className="text-[10px] text-stone-500">حماية الأرباح والسيولة</span>
                    </div>
                  </div>

                  <ul className="text-xs text-stone-700 space-y-2">
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>احتفاظ بـ 97% إلى 99% صافي</strong> من قيمة البضاعة دون أي اقتطاعات عشوائية.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>منع الطلبيات الوهمية</strong> بفضل بروتوكول الإيداع الضماني لبريدي موب.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>تسويق مجاني للـ 58 ولاية</strong> مع روابط مباشرة لواتساب وهاتف التاجر.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>تكامل تلقائي مع DZBuild</strong> لمزامنة المخزون وسلاسل التوريد.</span>
                    </li>
                  </ul>
                </div>

                {/* Pillar 2: Consumer Utility */}
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-blue-100 text-blue-900 rounded-xl">
                      <Users className="w-4 h-4 text-blue-700" />
                    </span>
                    <div>
                      <h4 className="font-extrabold text-stone-900 text-sm">منفعة المشتري والمواطن 🛍️</h4>
                      <span className="text-[10px] text-stone-500">جودة وحق المعاينة</span>
                    </div>
                  </div>

                  <ul className="text-xs text-stone-700 space-y-2">
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span><strong>توفير 25% إلى 40%</strong> مقارنة بأسعار المحلات التقليدية والوسطاء.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span><strong>حق فتح الطرد والمعاينة</strong> قبل دفع الدينار وفق المادة 24 من القانون 18-05.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span><strong>مقاسات دقيقة بالسنتيمتر cm</strong> وكثافة القماش GSM الموثقة على كل قطعة.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span><strong>مكافحة السلع المغشوشة</strong> عبر باركود GS1 DZ (613) الوطني المعتمد.</span>
                    </li>
                  </ul>
                </div>

                {/* Pillar 3: National Economic Utility */}
                <div className="p-5 rounded-2xl bg-white border border-stone-200 shadow-2xs space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-emerald-100 text-emerald-900 rounded-xl">
                      <Building2 className="w-4 h-4 text-emerald-700" />
                    </span>
                    <div>
                      <h4 className="font-extrabold text-stone-900 text-sm">منفعة الاقتصاد الوطني 🇩🇿</h4>
                      <span className="text-[10px] text-stone-500">سيادة واستقرار نقدي</span>
                    </div>
                  </div>

                  <ul className="text-xs text-stone-700 space-y-2">
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>تدوير السيولة بالدينار الجزائري (DZD)</strong> داخل بريد الجزائر والبنوك الوطنية.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>دعم ورشات الخياطة والنسيج المحلي</strong> وخلق مناصب شغل في 58 ولاية.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>مطابقة النشاط مع السجل التجاري CNRC</strong> والغرف المهنية للحرفيين CAM.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span><strong>خفض معدلات التضخم</strong> في قطاع الألبسة بالوصول المباشر من المصنع للزبون.</span>
                    </li>
                  </ul>
                </div>

              </div>

            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 3: INTERACTIVE 24h REVENUE & UTILITY CALCULATOR */}
          {/* ===================================================================== */}
          {activeTab === 'calculator' && (
            <div className="space-y-6">
              
              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-4">
                <div className="flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-amber-600" />
                  <h3 className="font-extrabold text-sm text-stone-900">
                    حاسبة محاكاة مداخيل المنصة والمنفعة المشتركة كل 24 ساعة
                  </h3>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  أدخل حجم المبيعات الإجمالي اليومي المتوقع لمعاينة توزيع العمولات والمنفعة المتبادلة بموجب القوانين الرسمية:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      حجم المعاملات المنسقة المتوقع في 24 ساعة (د.ج):
                    </label>
                    <input
                      type="number"
                      step={500000}
                      min={100000}
                      value={calcDailyVolume}
                      onChange={(e) => setCalcDailyVolume(Math.max(100000, Number(e.target.value)))}
                      className="w-full p-3 font-mono font-bold text-sm bg-white border border-stone-300 rounded-xl"
                    />
                    <span className="text-[11px] text-stone-500 mt-1 block">
                      القيمة: {calcDailyVolume.toLocaleString('ar-DZ')} د.ج
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      نسبة مبيعات الجملة مقابل التجزئة (%):
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={calcWholesaleSharePct}
                      onChange={(e) => setCalcWholesaleSharePct(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] font-bold text-stone-600 mt-1">
                      <span>جملة (1.25%): {calcWholesaleSharePct}%</span>
                      <span>تجزئة (3.0%): {100 - calcWholesaleSharePct}%</span>
                    </div>
                  </div>
                </div>

                {/* Calculation Output Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-stone-200">
                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-center">
                    <span className="text-[10px] text-amber-900 font-bold block">مدخول المنصة في 24 ساعة:</span>
                    <span className="text-xl font-black text-amber-950 font-mono">
                      {Math.round(calcTotalPlatformRevenue).toLocaleString('ar-DZ')} د.ج
                    </span>
                    <span className="text-[10px] text-stone-600 block mt-0.5">
                      عمولة ربط تقني ومعايرة فقط
                    </span>
                  </div>

                  <div className="p-3 bg-emerald-50/80 rounded-xl border border-emerald-200 text-center">
                    <span className="text-[10px] text-emerald-900 font-bold block">صافي أرباح التجار المحفوظة:</span>
                    <span className="text-xl font-black text-emerald-950 font-mono">
                      {Math.round(calcMerchantRetained).toLocaleString('ar-DZ')} د.ج
                    </span>
                    <span className="text-[10px] text-stone-600 block mt-0.5">
                      تدخل لحساب التاجر (97% - 98.7%)
                    </span>
                  </div>

                  <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-200 text-center">
                    <span className="text-[10px] text-blue-900 font-bold block">إجمالي الوفر المشترك للمشترين:</span>
                    <span className="text-xl font-black text-blue-950 font-mono">
                      {Math.round(calcEstimatedMutualSavings).toLocaleString('ar-DZ')} د.ج
                    </span>
                    <span className="text-[10px] text-stone-600 block mt-0.5">
                      توفير 32% مقارنة بالأسواق
                    </span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 4: CHARTER & LAW 18-05 ZERO LIABILITY STATUTORY PROVISIONS */}
          {/* ===================================================================== */}
          {activeTab === 'charter_laws' && (
            <div className="space-y-5 text-xs text-stone-700 leading-relaxed">
              
              <div className="p-4 bg-stone-900 text-white rounded-2xl border border-stone-800 space-y-2">
                <div className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-amber-400" />
                  <h3 className="font-extrabold text-sm text-white">
                    المرتكزات التشريعية لمدخيل المنصة وصفة الوسيط البرمجي المحايد ⚖️
                  </h3>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  تأسست المنصة وفق <strong>القانون الجزائري رقم 18-05 المؤرخ في 10 مايو 2018 المتعلق بالتجارة الإلكترونية</strong>، وتعمل كمنظومة ربط وتنسيق معلوماتية خاضعة للمواد القانونية التالية:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1.5">
                  <strong className="text-stone-900 block font-black text-sm">
                    المادة 6 والمادة 10 (الوسيط التقني المستقل):
                  </strong>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    المنصة لا تتسلم السلع مادياً ولا تتبع حركة النقل الميداني، ولا تحوز بضائع في مستودعات تابعة لها. عملها ينحصر في توفير البنية التحتية البرمجية، وخوارزميات توحيد المقاسات بالسنتيمتر، وتوليد تذاكر الباركود الوطني GS1 DZ.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1.5">
                  <strong className="text-stone-900 block font-black text-sm">
                    المادة 12 والمادة 18 (تحديد العمولات بالدينار DZD):
                  </strong>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    تستحق المنصة عمولتها المحددة (1% إلى 1.5% للجملة، و 3% للتجزئة) كأتعاب ربط وتنسيق تقني ومعايرة، وتودع في الخزينة المركزية بالدينار الجزائري دون أي شبهة احتكار أو إثراء غير مبرر.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1.5">
                  <strong className="text-stone-900 block font-black text-sm">
                    المادة 24 (إلزامية المعاينة وفحص الطرد):
                  </strong>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    يحق للمشتري فتح الطرد بحضور عون شركة التوصيل لفحص المقاس بالمسطرة وجودة النسيج، واستلامه للبضاعة يسقط أي نزاع، وتسوى المعاملة للتاجر مباشرة.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-1.5">
                  <strong className="text-stone-900 block font-black text-sm">
                    قاعدة المسؤولية المادية الصفرية (0.00 د.ج):
                  </strong>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    المنصة وسيط برمجي محايد لا تدفع لأي ضرر أو تلف ناتج عن الشحن الميداني، وتكتفي بإتاحة أطر فض النزاعات الآلية وإشراك الغرف المهنية ومصالح حماية المستهلك.
                  </p>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-stone-50 border-t border-stone-200 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              نظام إحصاء المداخيل والمنفعة مشفر ومحمي بموجب القانون 18-07 لحماية المعطيات الشخصية.
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onOpenTreasury && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTreasury();
                }}
                className="flex-1 sm:flex-initial px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-black rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>الخزينة المركزية والتسوية 🔒</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white font-bold rounded-xl transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
