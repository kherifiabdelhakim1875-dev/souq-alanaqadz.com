import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  Coins,
  Store,
  Users,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
  UserPlus,
  Lock,
  Truck,
  Calculator
} from 'lucide-react';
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
  Legend
} from 'recharts';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface DailyUtilityStreamEntry {
  id: string;
  timestamp: string;
  dateISO: string;
  wilaya: string;
  channel: 'wholesale_direct' | 'retail_cm_verified' | 'shipping_contract' | 'auto_entrepreneur_tax';
  channelLabel: string;
  description: string;
  buyerSavingsDZD: number;
  merchantSurplusDZD: number;
  platformFeeDZD: number;
  ordersMatched: number;
}

interface DailyUtilityDaySummary {
  dayLabel: string;
  dateISO: string;
  buyerSavingsDZD: number;
  merchantSurplusDZD: number;
  shippingSavingsDZD: number;
  totalUtilityDZD: number;
  activeMerchants: number;
  matchedBuyers: number;
}

interface AcquiredParticipant {
  id: string;
  role: 'merchant' | 'buyer';
  businessName: string;
  wilaya: string;
  specialty: string;
  maskedContact: string;
  projectedMonthlyDZD: number;
  acquiredVia: string;
  integrityHash: string;
  joinedAt: string;
}

interface MutualBenefitCorridor {
  id: string;
  routeLabel: string;
  hubWilaya: string;
  destinationWilayas: string;
  shippingDiscountPercent: number;
  merchantNetRetentionPercent: number;
  activeParticipantsCount: number;
  pooledOrdersDZD: number;
  courierPartner: string;
  dispatchWindow: string;
}

interface DailyUtilityHubProps {
  currency?: AllowedCurrency;
  onNavigateToTab?: (tab: any) => void;
}

const TARGET_WILAYAS = [
  '16 - الجزائر العاصمة',
  '19 - سطيف (سوق العلمة)',
  '31 - وهران',
  '25 - قسنطينة',
  '09 - البليدة',
  '13 - تلمسان',
  '05 - باتنة',
  '15 - تيزي وزو'
];

export const DailyUtilityHub: React.FC<DailyUtilityHubProps> = ({
  currency = 'DZD',
  onNavigateToTab
}) => {
  const [history, setHistory] = useState<DailyUtilityDaySummary[]>([]);
  const [stream, setStream] = useState<DailyUtilityStreamEntry[]>([]);
  const [cumulativeSurplus, setCumulativeSurplus] = useState<number>(134500000);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastCaptureNotice, setLastCaptureNotice] = useState<string | null>(null);

  // AI Recommendation & Acquired Participants inside platform
  const [aiRecommendation, setAiRecommendation] = useState<string>(
    'توصية الذكاء الاصطناعي: توجيه حملات الربط اليومية نحو أقطاب سطيف ووهران والعاصمة لزيادة وفر المشترين وحماية هوامش أرباح الورشات.'
  );
  const [aiEngine, setAiEngine] = useState<string>('gemini-4-hydrogen');
  const [integrityHash, setIntegrityHash] = useState<string>('');
  const [acquiredParticipants, setAcquiredParticipants] = useState<AcquiredParticipant[]>([]);
  const [merchantsTotal, setMerchantsTotal] = useState<number>(458);
  const [buyersTotal, setBuyersTotal] = useState<number>(1415);

  // Direct Merchant / Buyer Onboarding Inside Platform
  const [newRole, setNewRole] = useState<'merchant' | 'buyer'>('merchant');
  const [newBusinessName, setNewBusinessName] = useState<string>('');
  const [newWilaya, setNewWilaya] = useState<string>(TARGET_WILAYAS[0]);
  const [newSpecialty, setNewSpecialty] = useState<string>('ملابس جاهزة جملة وتجزئة بمقاسات cm');
  const [newPhone, setNewPhone] = useState<string>('');
  const [isAcquiring, setIsAcquiring] = useState<boolean>(false);
  const [acquireNotice, setAcquireNotice] = useState<string | null>(null);

  // Interactive Cycle Acquisition Controls
  const [selectedWilaya, setSelectedWilaya] = useState<string>(TARGET_WILAYAS[0]);
  const [selectedChannel, setSelectedChannel] = useState<DailyUtilityStreamEntry['channel']>('wholesale_direct');
  const [streamFilter, setStreamFilter] = useState<'all' | DailyUtilityStreamEntry['channel']>('all');

  // Mutual Benefit Corridors & Live Savings Calculator
  const [corridors, setCorridors] = useState<MutualBenefitCorridor[]>([]);
  const [selectedCorridorId, setSelectedCorridorId] = useState<string>('CORRIDOR-SETIF-ALGIERS');
  const [corridorRole, setCorridorRole] = useState<'buyer' | 'merchant'>('buyer');
  const [corridorOrderAmountDZD, setCorridorOrderAmountDZD] = useState<number>(50000);
  const [isJoiningCorridor, setIsJoiningCorridor] = useState<boolean>(false);
  const [corridorJoinResult, setCorridorJoinResult] = useState<{
    message: string;
    totalMutualBenefitDZD: number;
    buyerShippingSavedDZD: number;
    wholesaleMiddlemanSavedDZD: number;
    merchantNetRetainedDZD: number;
  } | null>(null);

  const fetchDailyUtility = async () => {
    try {
      const [res, corridorsRes] = await Promise.all([
        fetch('/api/platform/daily-utility'),
        fetch('/api/platform/mutual-benefit-corridors')
      ]);
      if (res.ok) {
        const data = await safeReadJsonBody<any>(res);
        if (data?.success) {
          setHistory(data.history || []);
          setStream(data.stream || []);
          setCumulativeSurplus(data.cumulativeMutualSurplusDZD || 134500000);
          setLastUpdatedAt(data.lastUpdatedAt || new Date().toISOString());
          if (data.aiRecommendation) setAiRecommendation(data.aiRecommendation);
          if (data.acquiredParticipants) setAcquiredParticipants(data.acquiredParticipants);
          if (typeof data.merchantsTotal === 'number') setMerchantsTotal(data.merchantsTotal);
          if (typeof data.buyersTotal === 'number') setBuyersTotal(data.buyersTotal);
          if (data.integrityHash) setIntegrityHash(data.integrityHash);
        }
      }
      if (corridorsRes.ok) {
        const cData = await safeReadJsonBody<any>(corridorsRes);
        if (cData?.success && Array.isArray(cData.corridors)) {
          setCorridors(cData.corridors);
        }
      }
    } catch (e) {
      console.error('Failed to load daily utility:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyUtility();
    const interval = setInterval(fetchDailyUtility, 15000);
    const onActivatedBenefit = () => {
      void fetchDailyUtility();
    };
    window.addEventListener('dz_platform_activated_benefit', onActivatedBenefit);
    return () => {
      clearInterval(interval);
      window.removeEventListener('dz_platform_activated_benefit', onActivatedBenefit);
    };
  }, []);

  const handleRunDailyCapture = async () => {
    setIsRefreshing(true);
    setLastCaptureNotice(null);
    try {
      const res = await fetch('/api/platform/daily-utility/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wilaya: selectedWilaya,
          channel: selectedChannel
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        setHistory(data.history || []);
        setStream(data.stream || []);
        setCumulativeSurplus(data.cumulativeMutualSurplusDZD);
        setLastUpdatedAt(data.lastUpdatedAt);
        if (data.aiRecommendation) setAiRecommendation(data.aiRecommendation);
        if (data.engine) setAiEngine(data.engine);
        if (data.acquiredParticipants) setAcquiredParticipants(data.acquiredParticipants);
        if (typeof data.merchantsTotal === 'number') setMerchantsTotal(data.merchantsTotal);
        if (typeof data.buyersTotal === 'number') setBuyersTotal(data.buyersTotal);
        if (data.integrityHash) setIntegrityHash(data.integrityHash);
        setLastCaptureNotice(
          `تم تحقيق عوائد يومية بالذكاء الاصطناعي بقيمة ${Number(data.capturedUtilityDZD).toLocaleString('ar-DZ')} د.ج في ${selectedWilaya} واستقطاب تاجر ومشتري جديدين`
        );
      }
    } catch (e) {
      console.error('Daily utility refresh failed:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleAcquireParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBusinessName.trim()) return;
    setIsAcquiring(true);
    setAcquireNotice(null);
    try {
      const res = await fetch('/api/platform/acquire-participant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: newRole,
          businessName: newBusinessName.trim(),
          wilaya: newWilaya,
          specialty: newSpecialty.trim(),
          phone: newPhone.trim() || '0550123456'
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.participant) {
        setAcquiredParticipants((prev) => [data.participant, ...prev].slice(0, 10));
        if (typeof data.merchantsTotal === 'number') setMerchantsTotal(data.merchantsTotal);
        if (typeof data.buyersTotal === 'number') setBuyersTotal(data.buyersTotal);
        setNewBusinessName('');
        setNewPhone('');
        setAcquireNotice(
          `تم ضم ${data.participant.role === 'merchant' ? 'التاجر' : 'المشتري'} «${data.participant.businessName}» داخل المنصة مع إخفاء بيانات الاتصال (القانون 18-07)`
        );
      }
    } catch (err) {
      console.error('Failed to acquire participant:', err);
    } finally {
      setIsAcquiring(false);
    }
  };

  const selectedCorridor = useMemo(() => {
    return corridors.find((c) => c.id === selectedCorridorId) || corridors[0] || null;
  }, [corridors, selectedCorridorId]);

  const corridorPreview = useMemo(() => {
    const safeAmount = Number.isFinite(corridorOrderAmountDZD) && corridorOrderAmountDZD >= 1000
      ? Math.min(corridorOrderAmountDZD, 50000000)
      : 25000;
    const shippingPct = selectedCorridor?.shippingDiscountPercent ?? 35;
    const retentionPct = selectedCorridor?.merchantNetRetentionPercent ?? 98.8;
    const baseShipping = Math.max(550, Math.round(safeAmount * 0.025));
    const shippingSaved = Math.round((baseShipping * shippingPct) / 100);
    const middlemanSaved = Math.round(safeAmount * 0.08);
    const merchantNet = Math.round((safeAmount * retentionPct) / 100);
    return {
      safeAmount,
      shippingSaved,
      middlemanSaved,
      totalMutual: shippingSaved + middlemanSaved,
      merchantNet
    };
  }, [corridorOrderAmountDZD, selectedCorridor]);

  const handleJoinCorridor = async () => {
    setIsJoiningCorridor(true);
    setCorridorJoinResult(null);
    try {
      const res = await fetch('/api/platform/mutual-benefit-join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          corridorId: selectedCorridor?.id || selectedCorridorId,
          role: corridorRole,
          orderValueDZD: corridorPreview.safeAmount
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (data.corridor) {
          setCorridors((prev) => prev.map((c) => (c.id === data.corridor.id ? data.corridor : c)));
        }
        if (typeof data.cumulativeMutualSurplusDZD === 'number') {
          setCumulativeSurplus(data.cumulativeMutualSurplusDZD);
        }
        setCorridorJoinResult({
          message: data.message,
          totalMutualBenefitDZD: data.totalMutualBenefitDZD,
          buyerShippingSavedDZD: data.buyerShippingSavedDZD,
          wholesaleMiddlemanSavedDZD: data.wholesaleMiddlemanSavedDZD,
          merchantNetRetainedDZD: data.merchantNetRetainedDZD
        });
        void fetchDailyUtility();
      }
    } catch (err) {
      console.error('Failed to join mutual benefit corridor:', err);
    } finally {
      setIsJoiningCorridor(false);
    }
  };

  const todaySummary = useMemo(() => {
    return history[history.length - 1] || {
      dayLabel: 'اليوم',
      dateISO: new Date().toISOString().slice(0, 10),
      buyerSavingsDZD: 728000,
      merchantSurplusDZD: 946000,
      shippingSavingsDZD: 215000,
      totalUtilityDZD: 1889000,
      activeMerchants: 458,
      matchedBuyers: 1415
    };
  }, [history]);

  const filteredStream = useMemo(() => {
    if (streamFilter === 'all') return stream;
    return stream.filter((entry) => entry.channel === streamFilter);
  }, [stream, streamFilter]);

  return (
    <div className="bg-stone-50 text-stone-900 min-h-screen py-10 px-4 sm:px-6 lg:px-8" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Page Header & Primary Action */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-stone-500 flex flex-wrap items-center gap-2">
              <span>محرك الذكاء الاصطناعي ({aiEngine})</span>
              <span aria-hidden="true">·</span>
              <span>تغطية 58 ولاية جزائرية</span>
              <span aria-hidden="true">·</span>
              <span>القانون 18-05 و 18-07 (DZD)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-stone-950 tracking-tight">
              تعظيم العوائد بالذكاء الاصطناعي واستقطاب التجار والمشترين
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              توليد يومي للفائض الاقتصادي المشترك بين التجار والمشترين بمساعدة الذكاء الاصطناعي، وضبط العمولة القانونية الرمزية (1%–1.5% جملة و3% تجزئة) مع استقطاب مستمر للورشات والمحلات داخل المنصة وحماية بياناتها.
            </p>
          </div>

          {/* Interactive Daily Capture Trigger */}
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 sm:p-5 w-full lg:w-96 space-y-3 shrink-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-stone-600 font-bold mb-1">الولاية المستهدفة:</label>
                <select
                  value={selectedWilaya}
                  onChange={(e) => setSelectedWilaya(e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-2 text-xs font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {TARGET_WILAYAS.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-stone-600 font-bold mb-1">مسار العوائد:</label>
                <select
                  value={selectedChannel}
                  onChange={(e) => setSelectedChannel(e.target.value as DailyUtilityStreamEntry['channel'])}
                  className="w-full bg-white border border-stone-300 rounded-lg px-2.5 py-2 text-xs font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="wholesale_direct">جملة مباشر (1%–1.5% عمولة)</option>
                  <option value="retail_cm_verified">تجزئة بجدول cm (3% عمولة)</option>
                  <option value="shipping_contract">تخفيض الشحن التعاقدي</option>
                  <option value="auto_entrepreneur_tax">ضريبة المقاول الذاتي 0.5%</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRunDailyCapture}
              disabled={isRefreshing}
              className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'جاري التحليل وتعظيم العوائد والتجار...' : 'تحقيق عوائد واستقطاب تجار ومشترين بالـ AI'}</span>
            </button>
          </div>
        </div>

        {/* AI Recommendation & Integrity Seal Banner */}
        <div className="bg-stone-900 text-stone-100 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-xs font-bold text-amber-300">
                توجيه الذكاء الاصطناعي للمنصة
              </div>
              <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
                {aiRecommendation}
              </p>
            </div>
          </div>
          {integrityHash && (
            <div className="flex items-center gap-2 bg-stone-800 border border-stone-700 rounded-lg px-3 py-2 text-[11px] font-mono text-emerald-300 shrink-0">
              <Lock className="w-3.5 h-3.5" />
              <span>ختم SHA-256: {integrityHash}</span>
            </div>
          )}
        </div>

        {/* Live Feedback Banner */}
        {lastCaptureNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-5 py-3.5 rounded-xl flex items-center justify-between gap-3 text-xs font-bold">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{lastCaptureNotice}</span>
            </div>
            <span className="text-emerald-700 font-mono tabular-nums">
              {new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        )}

        {/* Primary 4 Daily Utility KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-1.5">
            <div className="text-xs font-medium text-stone-500 flex items-center justify-between">
              <span>عوائد اليوم الإجمالية (24 ساعة)</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-stone-950 font-mono tabular-nums">
              {formatCurrencyPrice(todaySummary.totalUtilityDZD, currency).formatted}
            </div>
            <div className="text-xs text-emerald-700 font-semibold">
              صافي الفائض المشترك للتاجر والمشتري
            </div>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-1.5">
            <div className="text-xs font-medium text-stone-500 flex items-center justify-between">
              <span>المشترون داخل المنصة ووفرهم</span>
              <Users className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-stone-950 font-mono tabular-nums">
              {formatCurrencyPrice(todaySummary.buyerSavingsDZD, currency).formatted}
            </div>
            <div className="text-xs text-stone-600 font-mono tabular-nums">
              {buyersTotal.toLocaleString('ar-DZ')} مشتري مسجل داخل المنصة
            </div>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-1.5">
            <div className="text-xs font-medium text-stone-500 flex items-center justify-between">
              <span>التجار داخل المنصة وفائضهم</span>
              <Store className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-stone-950 font-mono tabular-nums">
              {formatCurrencyPrice(todaySummary.merchantSurplusDZD, currency).formatted}
            </div>
            <div className="text-xs text-stone-600 font-mono tabular-nums">
              {merchantsTotal.toLocaleString('ar-DZ')} تاجر وورشة نشطة
            </div>
          </div>

          <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-1.5">
            <div className="text-xs font-medium text-stone-500 flex items-center justify-between">
              <span>إجمالي العوائد التراكمية بالمنصة</span>
              <Coins className="w-4 h-4 text-stone-700" />
            </div>
            <div className="text-2xl font-black text-emerald-700 font-mono tabular-nums">
              {formatCurrencyPrice(cumulativeSurplus, currency).formatted}
            </div>
            <div className="text-xs text-stone-500">
              آخر تحديث: {lastUpdatedAt ? new Date(lastUpdatedAt).toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' }) : 'الآن'}
            </div>
          </div>
        </div>

        {/* Analytics Charts Row (Recharts) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 7-Day Utility Trend AreaChart */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black text-stone-950">
                  نمو العوائد اليومية المحققة خلال الأسبوع (د.ج)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  مقارنة يومية بين وفورات المشترين وفائض أرباح التجار المحتفظ به (97%–99%)
                </p>
              </div>
              <span className="text-xs font-semibold text-stone-500">
                دورة يومية مستمرة
              </span>
            </div>

            <div className="h-72 w-full pt-2">
              {isLoading ? (
                <div className="h-full flex items-center justify-center text-xs text-stone-500">
                  جاري تحميل المخطط البياني...
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <defs>
                      <linearGradient id="merchantSurplusGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="buyerSavingsGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis dataKey="dayLabel" stroke="#6b7280" tick={{ fontSize: 11, fill: '#4b5563' }} />
                    <YAxis
                      stroke="#6b7280"
                      tick={{ fontSize: 10, fill: '#6b7280' }}
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1c1917', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                      formatter={(val: any, name?: any) => {
                        const formatted = `${Number(val).toLocaleString('ar-DZ')} د.ج`;
                        if (name === 'merchantSurplusDZD') return [formatted, 'فائض أرباح التجار'];
                        if (name === 'buyerSavingsDZD') return [formatted, 'وفورات المشترين'];
                        if (name === 'shippingSavingsDZD') return [formatted, 'تخفيض الشحن'];
                        return [formatted, String(name || '')];
                      }}
                    />
                    <Legend
                      verticalAlign="top"
                      height={34}
                      formatter={(val) => {
                        if (val === 'merchantSurplusDZD') return 'فائض أرباح التجار (د.ج)';
                        if (val === 'buyerSavingsDZD') return 'وفورات المشترين (د.ج)';
                        return val;
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="merchantSurplusDZD"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#merchantSurplusGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="buyerSavingsDZD"
                      stroke="#f59e0b"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#buyerSavingsGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Daily Utility Sources Breakdown BarChart */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div>
              <h2 className="text-base font-black text-stone-950">
                توزيع مصادر العوائد اليومية
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                حصة التخفيض اللوجستي والربط المباشر في إجمالي فائض كل يوم
              </p>
            </div>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={history} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis dataKey="dayLabel" stroke="#6b7280" tick={{ fontSize: 11, fill: '#4b5563' }} />
                  <YAxis
                    stroke="#6b7280"
                    tick={{ fontSize: 10, fill: '#6b7280' }}
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1c1917', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                    formatter={(val: any, name?: any) => {
                      const formatted = `${Number(val).toLocaleString('ar-DZ')} د.ج`;
                      if (name === 'totalUtilityDZD') return [formatted, 'إجمالي العوائد اليومية'];
                      if (name === 'shippingSavingsDZD') return [formatted, 'وفر عقود الشحن'];
                      return [formatted, String(name || '')];
                    }}
                  />
                  <Legend
                    verticalAlign="top"
                    height={34}
                    formatter={(val) =>
                      val === 'totalUtilityDZD' ? 'إجمالي العوائد اليومية' : 'توفير عقود الشحن (58 ولاية)'
                    }
                  />
                  <Bar dataKey="totalUtilityDZD" fill="#292524" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="shippingSavingsDZD" fill="#0284c7" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Bring Merchants & Buyers Inside Platform Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Quick AI-Protected Onboarding Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-stone-950 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-emerald-600" />
                  <span>إدخال تاجر أو مشتري جديد داخل المنصة</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  انضمام فوري مع تعمية رقم الهاتف تلقائياً وفق القانون 18-07 وتوثيق SHA-256
                </p>
              </div>
            </div>

            <form onSubmit={handleAcquireParticipant} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewRole('merchant')}
                  className={`py-2 px-3 rounded-lg font-bold border transition-colors ${
                    newRole === 'merchant'
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-700 border-stone-200'
                  }`}
                >
                  تاجر / ورشة خياطة
                </button>
                <button
                  type="button"
                  onClick={() => setNewRole('buyer')}
                  className={`py-2 px-3 rounded-lg font-bold border transition-colors ${
                    newRole === 'buyer'
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-700 border-stone-200'
                  }`}
                >
                  مشتري / محل تجزئة
                </button>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">اسم الورشة / المحل / المشتري:</label>
                <input
                  type="text"
                  value={newBusinessName}
                  onChange={(e) => setNewBusinessName(e.target.value)}
                  placeholder="مثال: ورشة النور للألبسة أو بوتيك الأمل"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الولاية:</label>
                  <select
                    value={newWilaya}
                    onChange={(e) => setNewWilaya(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-900"
                  >
                    {TARGET_WILAYAS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم الهاتف (يُشفّر آلياً):</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="0550XXXXXX"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">التخصص والنشاط:</label>
                <input
                  type="text"
                  value={newSpecialty}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900"
                />
              </div>

              <button
                type="submit"
                disabled={isAcquiring}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-400 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isAcquiring ? 'جاري التوثيق والحفظ المحمي...' : 'ضمّ المشارك إلى المنصة الآن'}</span>
              </button>

              {acquireNotice && (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold">
                  {acquireNotice}
                </div>
              )}
            </form>
          </div>

          {/* Live List of AI-Acquired Merchants & Buyers Inside Platform */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
              <div>
                <h2 className="text-base font-black text-stone-950">
                  التجار والمشترون المستقطبون داخل المنصة (محميو البيانات)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  يُحدّث تلقائياً مع كل دورة ذكاء اصطناعي مع تعمية أرقام الهاتف وتوقيع SHA-256
                </p>
              </div>
              <div className="text-xs font-mono font-bold text-stone-700">
                {merchantsTotal} تاجر · {buyersTotal} مشتري
              </div>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {acquiredParticipants.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                          p.role === 'merchant'
                            ? 'bg-blue-100 text-blue-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {p.role === 'merchant' ? 'تاجر / ورشة' : 'مشتري جملة/تجزئة'}
                      </span>
                      <span className="font-bold text-stone-950">{p.businessName}</span>
                      <span className="text-stone-500 font-mono text-[11px]">{p.joinedAt}</span>
                    </div>
                    <div className="text-[11px] text-stone-600 flex flex-wrap items-center gap-2">
                      <span>{p.wilaya}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.specialty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-stone-700">هاتف محمي: {p.maskedContact}</span>
                    </div>
                  </div>
                  <div className="text-left sm:text-left shrink-0 space-y-1">
                    <div className="font-mono font-bold text-emerald-700 tabular-nums">
                      {formatCurrencyPrice(p.projectedMonthlyDZD, currency).formatted}/شهر
                    </div>
                    <div className="text-[10px] font-mono text-stone-500 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      <span>{p.integrityHash}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Utility Acquisition Stream Table */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-100">
            <div>
              <h2 className="text-base sm:text-lg font-black text-stone-950">
                سجل تحقيق وتحديث العوائد اليومي المباشر عبر الولايات
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                تتبع العمليات اليومية التي جلبت وفراً مالياً حقيقياً للمشترين وحمت هامش ربح التجار والورشات
              </p>
            </div>

            {/* Channel Filter Controls */}
            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'wholesale_direct', label: 'جملة مباشر' },
                { id: 'retail_cm_verified', label: 'تجزئة بالـ cm' },
                { id: 'shipping_contract', label: 'الشحن المخفض' },
                { id: 'auto_entrepreneur_tax', label: 'المقاول الذاتي' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStreamFilter(tab.id as any)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    streamFilter === tab.id
                      ? 'bg-white text-stone-950 shadow-xs font-bold'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 font-semibold">
                  <th className="py-3 px-3">المرجع والتوقيت</th>
                  <th className="py-3 px-3">الولاية</th>
                  <th className="py-3 px-3">مسار العوائد والتفاصيل</th>
                  <th className="py-3 px-3">الطلبيات</th>
                  <th className="py-3 px-3">وفر المشترين</th>
                  <th className="py-3 px-3">فائض التجار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredStream.map((entry) => (
                  <tr key={entry.id} className="hover:bg-stone-50 transition-colors">
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-stone-900">{entry.id}</div>
                      <div className="text-[11px] text-stone-500">{entry.timestamp}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap font-semibold text-stone-800">
                      {entry.wilaya}
                    </td>
                    <td className="py-3.5 px-3 max-w-md">
                      <div className="font-bold text-stone-900">{entry.channelLabel}</div>
                      <div className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
                        {entry.description}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono tabular-nums font-bold text-stone-800">
                      {entry.ordersMatched} طلب
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono tabular-nums font-bold text-amber-700">
                      {formatCurrencyPrice(entry.buyerSavingsDZD, currency).formatted}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap font-mono tabular-nums font-black text-emerald-700">
                      {formatCurrencyPrice(entry.merchantSurplusDZD, currency).formatted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {onNavigateToTab && (
            <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-stone-500">
                جميع الحسابات مسعرة بالدينار الجزائري (DZD) مع مسؤولية مادية صفرية للمنصة (المادة 18-05).
              </span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigateToTab('growth')}
                  className="text-stone-900 font-bold hover:underline flex items-center gap-1"
                >
                  <span>قناص التجار والمشترين AI</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateToTab('security')}
                  className="text-stone-900 font-bold hover:underline flex items-center gap-1"
                >
                  <span>درع حماية البيانات</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateToTab('treasury')}
                  className="text-stone-900 font-bold hover:underline flex items-center gap-1"
                >
                  <span>لوحة الخزينة</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mutual Benefit Logistics Corridors & Live Savings Calculator */}
        <div
          data-testid="mutual-benefit-corridors-section"
          className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <Truck className="w-3.5 h-3.5" />
                <span>ميزة جديدة للتطوير والعوائد المشتركة بدون انقطاع</span>
              </div>
              <h2 className="text-xl font-black text-stone-950">
                ممرات وحاسبة العوائد المشتركة (التاجر + المشتري + اللوجستيك التجميعي)
              </h2>
              <p className="text-xs text-stone-600 leading-relaxed max-w-3xl">
                انضم لممرات الشحن التجميعي بين أقطاب النسيج (العلمة، وهران، عين فكرون) لتخفيض تكاليف التوصيل بنسبة تصل إلى 38% مع صافي ربح محفوظ للتاجر يصل إلى 99% ومعاينة بالمقاس (cm) قبل التسليم.
              </p>
            </div>
            <div className="bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 text-right shrink-0">
              <div className="text-[11px] font-semibold text-stone-500">الممرات النشطة حالياً</div>
              <div className="text-lg font-black text-stone-950 font-mono tabular-nums">
                {corridors.length || 3} ممرات وطنية مترابطة
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {corridors.map((corridor) => {
              const isSelected = selectedCorridor?.id === corridor.id;
              return (
                <button
                  key={corridor.id}
                  type="button"
                  onClick={() => setSelectedCorridorId(corridor.id)}
                  className={`text-right rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                      : 'border-stone-200 bg-stone-50/40 hover:border-stone-300 hover:bg-white'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-stone-900 text-white">
                        {corridor.hubWilaya}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                        خصم شحن {corridor.shippingDiscountPercent}%
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-stone-900 leading-snug">
                      {corridor.routeLabel}
                    </h3>
                    <p className="text-[11px] text-stone-600">{corridor.destinationWilayas}</p>
                  </div>
                  <div className="pt-3 border-t border-stone-200/70 space-y-1.5 text-[11px] w-full">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">صافي التاجر/الورشة:</span>
                      <span className="font-mono font-black text-emerald-700">{corridor.merchantNetRetentionPercent}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">المشاركون والسيولة المجمّعة:</span>
                      <span className="font-mono font-bold text-stone-900">
                        {corridor.activeParticipantsCount} مشارك · {formatCurrencyPrice(corridor.pooledOrdersDZD, currency).formatted}
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">{corridor.dispatchWindow}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
            <div className="lg:col-span-3 space-y-1.5">
              <label className="block text-xs font-bold text-stone-700">الصفة في الممر</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCorridorRole('buyer')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                    corridorRole === 'buyer'
                      ? 'bg-stone-950 text-white border-stone-950'
                      : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  مشتري / محل
                </button>
                <button
                  type="button"
                  onClick={() => setCorridorRole('merchant')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                    corridorRole === 'merchant'
                      ? 'bg-stone-950 text-white border-stone-950'
                      : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  تاجر / ورشة
                </button>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-1.5">
              <label className="block text-xs font-bold text-stone-700">قيمة الطلبية المقدرة (د.ج)</label>
              <div className="relative">
                <Calculator className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={1000}
                  max={50000000}
                  step={1000}
                  value={corridorOrderAmountDZD}
                  onChange={(e) => setCorridorOrderAmountDZD(Number(e.target.value) || 0)}
                  className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm font-mono font-bold text-stone-900 focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="lg:col-span-4 grid grid-cols-2 gap-3">
              <div className="bg-white border border-stone-200 rounded-xl p-3">
                <div className="text-[11px] text-stone-500">إجمالي وفر المشتري</div>
                <div className="text-sm font-black font-mono text-amber-700 mt-0.5">
                  {formatCurrencyPrice(corridorPreview.totalMutual, currency).formatted}
                </div>
                <div className="text-[10px] text-stone-500">
                  شحن: {formatCurrencyPrice(corridorPreview.shippingSaved, currency).formatted}
                </div>
              </div>
              <div className="bg-white border border-stone-200 rounded-xl p-3">
                <div className="text-[11px] text-stone-500">صافي دخل التاجر</div>
                <div className="text-sm font-black font-mono text-emerald-700 mt-0.5">
                  {formatCurrencyPrice(corridorPreview.merchantNet, currency).formatted}
                </div>
                <div className="text-[10px] text-stone-500">
                  حفظ {selectedCorridor?.merchantNetRetentionPercent ?? 98.8}% بدون وسطاء
                </div>
              </div>
            </div>

            <div className="lg:col-span-2">
              <button
                type="button"
                onClick={handleJoinCorridor}
                disabled={isJoiningCorridor}
                data-testid="join-mutual-benefit-corridor-btn"
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-black transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isJoiningCorridor ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جاري التفعيل...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تفعيل والانضمام</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {corridorJoinResult && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{corridorJoinResult.message}</span>
              </div>
              <div className="flex items-center gap-3 font-mono font-bold text-emerald-800 shrink-0">
                <span>وفر الشحن: {formatCurrencyPrice(corridorJoinResult.buyerShippingSavedDZD, currency).formatted}</span>
                <span>·</span>
                <span>صافي التاجر: {formatCurrencyPrice(corridorJoinResult.merchantNetRetainedDZD, currency).formatted}</span>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
