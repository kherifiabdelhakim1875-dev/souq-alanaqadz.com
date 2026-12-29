import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import {
  TrendingUp,
  Calculator,
  Scale,
  Server,
  Landmark,
  Coins,
  SlidersHorizontal,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { Order } from '../types';

export type ProfitDivisionPhase = 'initial_50_50' | 'full_scale_30_owner';

interface TreasuryCashflowSimulatorProps {
  profitDivisionPhase: ProfitDivisionPhase;
  onChangeDivisionPhase?: (phase: ProfitDivisionPhase) => void;
  currentSettledCommissionsDZD: number;
  currentPendingCommissionsDZD: number;
  orders: Order[];
}

type HorizonDays = 30 | 90 | 180 | 365;

interface SimulationPoint {
  label: string;
  periodGmvDZD: number;
  periodGrossCommissionDZD: number;
  periodOwnerNetDZD: number;
  periodStateIfuDZD: number;
  periodCloudDomainDZD: number;
  periodGrowthReserveDZD: number;
  periodTotalDeductionsDZD: number;
  cumGrossCommissionDZD: number;
  cumOwnerNetDZD: number;
  cumTotalDeductionsDZD: number;
}

const SCENARIO_PRESETS = [
  {
    id: 'quiet_launch',
    label: 'انطلاق هادئ',
    dailyGmvDZD: 180000,
    wholesaleRatioPct: 35,
    monthlyGrowthPct: 6
  },
  {
    id: 'national_growth',
    label: 'نمو متوازن (58 ولاية)',
    dailyGmvDZD: 750000,
    wholesaleRatioPct: 50,
    monthlyGrowthPct: 12
  },
  {
    id: 'eid_peak',
    label: 'ذروة المواسم والأعياد',
    dailyGmvDZD: 2400000,
    wholesaleRatioPct: 65,
    monthlyGrowthPct: 18
  }
] as const;

const STATE_IFU_RATE = 0; // تم إلغاء اقتطاع الضرائب المباشرة من المنصة (0 د.ج)
const CLOUD_DOMAIN_RATE = 0.002; // 0.2% اقتطاع تلقائي لسيرفر Google Cloud فقط (دفع النطاق ملغى 0 د.ج)
const ANNUAL_DOMAIN_COST_DZD = 2400; // CERIST / NIC.dz
const MONTHLY_CLOUD_CAP_DZD = 4200; // Google Cloud Run

const formatCompactDZD = (value: number): string => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}م`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}ك`;
  return `${Math.round(value)}`;
};

const formatFullDZD = (value: number): string => {
  return `${Math.round(value).toLocaleString('ar-DZ')} د.ج`;
};

export const TreasuryCashflowSimulator: React.FC<TreasuryCashflowSimulatorProps> = ({
  profitDivisionPhase,
  onChangeDivisionPhase,
  currentSettledCommissionsDZD,
  currentPendingCommissionsDZD,
  orders
}) => {
  const [dailyGmvDZD, setDailyGmvDZD] = useState<number>(650000);
  const [wholesaleRatioPct, setWholesaleRatioPct] = useState<number>(45);
  const [monthlyGrowthPct, setMonthlyGrowthPct] = useState<number>(10);
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(90);
  const [activePresetId, setActivePresetId] = useState<string>('national_growth');

  // Weighted platform commission rate: Retail 3.0% vs Wholesale 1.5% (Law 18-05 fixed transparent rates)
  const weightedCommissionRate = useMemo(() => {
    const wholesaleFraction = wholesaleRatioPct / 100;
    const retailFraction = 1 - wholesaleFraction;
    return wholesaleFraction * 0.015 + retailFraction * 0.03;
  }, [wholesaleRatioPct]);

  // Statutory & operational deduction ratios over Gross Commissions
  const phaseRates = useMemo(() => {
    const ownerRate = profitDivisionPhase === 'initial_50_50' ? 0.5 : 0.3;
    const stateIfuRate = STATE_IFU_RATE;
    const cloudDomainRate = CLOUD_DOMAIN_RATE;
    const growthReserveRate = Math.max(0, 1 - ownerRate - stateIfuRate - cloudDomainRate);
    return {
      ownerRate,
      stateIfuRate,
      cloudDomainRate,
      growthReserveRate,
      totalDeductionsRate: stateIfuRate + cloudDomainRate + growthReserveRate
    };
  }, [profitDivisionPhase]);

  // Baseline settled velocity derived from live platform orders if present
  const liveOrdersSummary = useMemo(() => {
    const settledOrders = orders.filter(
      (o) => o.status === 'settled' || o.status === 'delivered_inspected' || o.escrowStatus === 'released_to_seller'
    );
    const totalGmv = settledOrders.reduce((sum, o) => sum + (o.totalAmountDZD || 0), 0);
    return {
      settledCount: settledOrders.length,
      totalGmv
    };
  }, [orders]);

  // Compute day-by-day projection and aggregate into crisp chart buckets
  const simulation = useMemo(() => {
    const bucketSizeDays = horizonDays === 30 ? 3 : horizonDays === 90 ? 7 : horizonDays === 180 ? 15 : 30;
    const bucketCount = Math.ceil(horizonDays / bucketSizeDays);
    const points: SimulationPoint[] = [];

    let totalProjectedGmvDZD = 0;
    let totalGrossCommissionsDZD = 0;
    let totalOwnerNetProfitDZD = 0;
    let totalStateIfuDZD = 0;
    let totalCloudDomainDZD = 0;
    let totalGrowthReserveDZD = 0;

    for (let b = 0; b < bucketCount; b++) {
      const startDay = b * bucketSizeDays;
      const endDay = Math.min(horizonDays, startDay + bucketSizeDays);

      let periodGmv = 0;
      let periodGrossComm = 0;

      for (let d = startDay; d < endDay; d++) {
        const growthFactor = Math.pow(1 + monthlyGrowthPct / 100, d / 30);
        const dayGmv = dailyGmvDZD * growthFactor;
        const dayCommission = dayGmv * weightedCommissionRate;
        periodGmv += dayGmv;
        periodGrossComm += dayCommission;
      }

      const periodOwnerNet = Math.round(periodGrossComm * phaseRates.ownerRate);
      const periodStateIfu = Math.round(periodGrossComm * phaseRates.stateIfuRate);
      const periodCloudDomain = Math.round(periodGrossComm * phaseRates.cloudDomainRate);
      const periodGrowthReserve = Math.max(0, Math.round(periodGrossComm) - periodOwnerNet - periodStateIfu - periodCloudDomain);
      const periodTotalDeductions = periodStateIfu + periodCloudDomain + periodGrowthReserve;

      totalProjectedGmvDZD += periodGmv;
      totalGrossCommissionsDZD += periodGrossComm;
      totalOwnerNetProfitDZD += periodOwnerNet;
      totalStateIfuDZD += periodStateIfu;
      totalCloudDomainDZD += periodCloudDomain;
      totalGrowthReserveDZD += periodGrowthReserve;

      const labelPrefix =
        horizonDays === 30
          ? `يوم ${endDay}`
          : horizonDays === 90
          ? `أسبوع ${b + 1}`
          : horizonDays === 180
          ? `نصف شهر ${b + 1}`
          : `شهر ${b + 1}`;

      points.push({
        label: labelPrefix,
        periodGmvDZD: Math.round(periodGmv),
        periodGrossCommissionDZD: Math.round(periodGrossComm),
        periodOwnerNetDZD: periodOwnerNet,
        periodStateIfuDZD: periodStateIfu,
        periodCloudDomainDZD: periodCloudDomain,
        periodGrowthReserveDZD: periodGrowthReserve,
        periodTotalDeductionsDZD: periodTotalDeductions,
        cumGrossCommissionDZD: Math.round(totalGrossCommissionsDZD),
        cumOwnerNetDZD: Math.round(totalOwnerNetProfitDZD),
        cumTotalDeductionsDZD: Math.round(totalStateIfuDZD + totalCloudDomainDZD + totalGrowthReserveDZD)
      });
    }

    const avgBasketDZD = wholesaleRatioPct >= 50 ? 22500 : 6800;
    const estimatedDailyOrders = Math.max(1, Math.round(dailyGmvDZD / avgBasketDZD));
    const totalDeductionsDZD = totalStateIfuDZD + totalCloudDomainDZD + totalGrowthReserveDZD;

    // Self-funding coverage for .dz domain + annual Google Cloud baseline
    const annualInfraTargetDZD = ANNUAL_DOMAIN_COST_DZD + MONTHLY_CLOUD_CAP_DZD * 12;
    const annualizedCloudDeductionDZD = Math.round((totalCloudDomainDZD / horizonDays) * 365);
    const infraCoverageRatio = annualInfraTargetDZD > 0 ? Math.min(999, Math.round((annualizedCloudDeductionDZD / annualInfraTargetDZD) * 100)) : 100;

    return {
      points,
      totalProjectedGmvDZD: Math.round(totalProjectedGmvDZD),
      totalGrossCommissionsDZD: Math.round(totalGrossCommissionsDZD),
      totalOwnerNetProfitDZD: Math.round(totalOwnerNetProfitDZD),
      totalStateIfuDZD: Math.round(totalStateIfuDZD),
      totalCloudDomainDZD: Math.round(totalCloudDomainDZD),
      totalGrowthReserveDZD: Math.round(totalGrowthReserveDZD),
      totalDeductionsDZD: Math.round(totalDeductionsDZD),
      estimatedDailyOrders,
      infraCoverageRatio,
      annualizedCloudDeductionDZD
    };
  }, [dailyGmvDZD, horizonDays, monthlyGrowthPct, phaseRates, weightedCommissionRate, wholesaleRatioPct]);

  const applyPreset = (preset: (typeof SCENARIO_PRESETS)[number]) => {
    setActivePresetId(preset.id);
    setDailyGmvDZD(preset.dailyGmvDZD);
    setWholesaleRatioPct(preset.wholesaleRatioPct);
    setMonthlyGrowthPct(preset.monthlyGrowthPct);
  };

  const applyLiveVaultVelocity = () => {
    const baseline = Math.max(50000, Math.round((currentSettledCommissionsDZD + currentPendingCommissionsDZD) / 0.025));
    setActivePresetId('live_vault');
    setDailyGmvDZD(Math.min(5000000, baseline));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Live Baseline Strip */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap text-xs font-semibold text-stone-500">
              <span className="inline-flex items-center gap-1.5 text-emerald-800 font-bold">
                <Calculator className="w-4 h-4 text-emerald-600" />
                محاكي التدفقات النقدية وتوقعات الأرباح
              </span>
              <span aria-hidden="true">·</span>
              <span>خاضع للقانون الجزائري 18-05</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-stone-700">
                رصيد الخزينة الفعلي الحالي: {formatFullDZD(currentSettledCommissionsDZD)}
              </span>
            </div>
            <h2 className="text-xl font-black text-stone-900 tracking-tight">
              محاكاة التدفقات النقدية المتوقعة ونمو صافي الأرباح بعد الحصص القانونية
            </h2>
            <p className="text-xs text-stone-600 max-w-3xl leading-relaxed">
              اضبط حجم المبيعات اليومي المتغير ومزيج الجملة والتجزئة لمحاكاة تطور العمولات وتغطية سيرفر Google Cloud مع <strong>إلغاء الضرائب المباشرة من المنصة (0 د.ج)</strong> والسحب اليدوي عبر بريدي موب.
            </p>
          </div>

          {/* Preset Scenarios + Horizon Selector */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl p-1 bg-stone-100 border border-stone-200 text-xs font-bold">
              {([30, 90, 180, 365] as HorizonDays[]).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setHorizonDays(days)}
                  className={`px-3 py-1.5 rounded-lg transition-colors font-mono tabular-nums ${
                    horizonDays === days
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {days} يوم
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Presets & Statutory Phase Switcher */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-stone-700 flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500" />
              سيناريو جاهز:
            </span>
            {SCENARIO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                  activePresetId === preset.id
                    ? 'bg-amber-50 border-amber-400 text-amber-950'
                    : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
            {(currentSettledCommissionsDZD > 0 || liveOrdersSummary.settledCount > 0) && (
              <button
                type="button"
                onClick={applyLiveVaultVelocity}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                  activePresetId === 'live_vault'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                    : 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                }`}
              >
                وتيرة الخزينة الحية
              </button>
            )}
          </div>

          {onChangeDivisionPhase && (
            <div className="inline-flex rounded-xl p-1 bg-stone-100 border border-stone-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => onChangeDivisionPhase('initial_50_50')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  profitDivisionPhase === 'initial_50_50'
                    ? 'bg-amber-400 text-stone-950 font-black'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                طور التأسيس (50% مالك)
              </button>
              <button
                type="button"
                onClick={() => onChangeDivisionPhase('full_scale_30_owner')}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  profitDivisionPhase === 'full_scale_30_owner'
                    ? 'bg-emerald-600 text-white font-black'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                الانطلاق الكامل (30% مالك)
              </button>
            </div>
          )}
        </div>

        {/* Interactive Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* Control 1: Variable Daily Sales Volume */}
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="sim-daily-gmv" className="text-xs font-bold text-stone-800">
                حجم المبيعات اليومي (GMV)
              </label>
              <span className="text-xs font-mono font-black tabular-nums text-emerald-800">
                {formatFullDZD(dailyGmvDZD)}
              </span>
            </div>
            <input
              id="sim-daily-gmv"
              type="range"
              min={50000}
              max={5000000}
              step={25000}
              value={dailyGmvDZD}
              onChange={(e) => {
                setActivePresetId('custom');
                setDailyGmvDZD(Number(e.target.value));
              }}
              className="w-full accent-stone-900 cursor-pointer"
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
              <span className="font-mono tabular-nums">~{simulation.estimatedDailyOrders.toLocaleString('ar-DZ')} طلبية / يوم</span>
              <input
                type="number"
                min={10000}
                max={20000000}
                step={10000}
                value={dailyGmvDZD}
                onChange={(e) => {
                  const val = Math.max(10000, Number(e.target.value) || 10000);
                  setActivePresetId('custom');
                  setDailyGmvDZD(val);
                }}
                aria-label="إدخال حجم المبيعات اليومي بالدينار"
                className="w-28 px-2 py-1 rounded-md border border-stone-300 bg-white text-stone-900 font-mono tabular-nums text-left text-xs focus:outline-none focus:ring-1 focus:ring-stone-900"
              />
            </div>
          </div>

          {/* Control 2: Wholesale vs Retail Share */}
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="sim-wholesale-mix" className="text-xs font-bold text-stone-800">
                حصة الجملة (1.5%) مقابل التجزئة (3%)
              </label>
              <span className="text-xs font-mono font-black tabular-nums text-stone-900">
                {wholesaleRatioPct}% جملة
              </span>
            </div>
            <input
              id="sim-wholesale-mix"
              type="range"
              min={0}
              max={100}
              step={5}
              value={wholesaleRatioPct}
              onChange={(e) => {
                setActivePresetId('custom');
                setWholesaleRatioPct(Number(e.target.value));
              }}
              className="w-full accent-stone-900 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-stone-500 font-mono tabular-nums">
              <span>تجزئة: {100 - wholesaleRatioPct}%</span>
              <span className="font-bold text-amber-800">
                العمولة المرجّحة: {(weightedCommissionRate * 100).toFixed(2)}%
              </span>
            </div>
          </div>

          {/* Control 3: Monthly Organic Growth Rate */}
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="sim-monthly-growth" className="text-xs font-bold text-stone-800">
                معدل النمو الشهري المتوقع
              </label>
              <span className="text-xs font-mono font-black tabular-nums text-emerald-700">
                +{monthlyGrowthPct}% / شهر
              </span>
            </div>
            <input
              id="sim-monthly-growth"
              type="range"
              min={0}
              max={30}
              step={1}
              value={monthlyGrowthPct}
              onChange={(e) => {
                setActivePresetId('custom');
                setMonthlyGrowthPct(Number(e.target.value));
              }}
              className="w-full accent-emerald-700 cursor-pointer"
            />
            <div className="flex items-center justify-between text-[11px] text-stone-500">
              <span>توسع طبيعي عبر 58 ولاية</span>
              <span className="font-mono tabular-nums text-stone-700">
                أفق: {horizonDays} يوم
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Single-Elevation KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-stone-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span>إجمالي المبيعات المتوقعة ({horizonDays} يوم)</span>
            <Coins className="w-4 h-4 text-stone-400" />
          </div>
          <div className="text-2xl font-black text-stone-900 font-mono tabular-nums tracking-tight">
            {simulation.totalProjectedGmvDZD.toLocaleString('ar-DZ')}{' '}
            <span className="text-xs font-medium text-stone-500">د.ج</span>
          </div>
          <div className="text-[11px] text-stone-500 font-mono tabular-nums">
            متوسط العمولة: {(weightedCommissionRate * 100).toFixed(2)}%
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span>إجمالي عمولات المنصة قبل الاقتطاع</span>
            <TrendingUp className="w-4 h-4 text-stone-700" />
          </div>
          <div className="text-2xl font-black text-stone-900 font-mono tabular-nums tracking-tight">
            {simulation.totalGrossCommissionsDZD.toLocaleString('ar-DZ')}{' '}
            <span className="text-xs font-medium text-stone-500">د.ج</span>
          </div>
          <div className="text-[11px] text-stone-500">
            إيراد الوساطة البرمجية قبل التوزيع
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span>الحصص القانونية والتشغيلية المقتطعة</span>
            <Scale className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-800 font-mono tabular-nums tracking-tight">
            {simulation.totalDeductionsDZD.toLocaleString('ar-DZ')}{' '}
            <span className="text-xs font-medium text-amber-700">د.ج</span>
          </div>
          <div className="text-[11px] text-stone-500 font-mono tabular-nums">
            ضرائب مباشرة: 0 د.ج (ملغاة) · سيرفر ڨوڨل: {formatFullDZD(simulation.totalCloudDomainDZD)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border-2 border-emerald-600 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>صافي أرباح المالك ({Math.round(phaseRates.ownerRate * 100)}%)</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-900 font-mono tabular-nums tracking-tight">
            {simulation.totalOwnerNetProfitDZD.toLocaleString('ar-DZ')}{' '}
            <span className="text-xs font-medium text-emerald-700">د.ج</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>صافي قابل للسحب يدوياً عبر بريدي موب فقط</span>
          </div>
        </div>
      </div>

      {/* Charts Grid: Cumulative Profit Growth & Periodic Deduction Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Cumulative Profit Growth AreaChart (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>منحنى نمو الأرباح التراكمية بعد اقتطاع الحصص القانونية</span>
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                مقارنة تراكمية بين إجمالي العمولات المحصلة وصافي أرباح المالك بعد اقتطاع الحصص القانونية والتشغيلية.
              </p>
            </div>
          </div>

          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={simulation.points} margin={{ top: 10, right: 16, left: 6, bottom: 0 }}>
                <defs>
                  <linearGradient id="simGrossCommGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#57534e" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#57534e" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="simOwnerNetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="simDeductionsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                <XAxis dataKey="label" stroke="#78716c" tick={{ fontSize: 11, fill: '#57534e' }} />
                <YAxis
                  stroke="#78716c"
                  tick={{ fontSize: 11, fill: '#57534e' }}
                  tickFormatter={(v) => formatCompactDZD(Number(v))}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1c1917',
                    borderRadius: '12px',
                    border: '1px solid #44403c',
                    color: '#ffffff',
                    fontSize: '12px',
                    direction: 'rtl'
                  }}
                  formatter={(value: any, name?: any) => {
                    const formatted = formatFullDZD(Number(value));
                    if (name === 'cumGrossCommissionDZD') return [formatted, 'إجمالي العمولات المحصلة'];
                    if (name === 'cumOwnerNetDZD') return [formatted, 'صافي أرباح المالك بعد الاقتطاع'];
                    if (name === 'cumTotalDeductionsDZD') return [formatted, 'مجموع الحصص القانونية والتشغيلية'];
                    return [formatted, String(name || '')];
                  }}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  formatter={(val) => {
                    if (val === 'cumGrossCommissionDZD') return 'إجمالي العمولات';
                    if (val === 'cumOwnerNetDZD') return 'صافي أرباح المالك';
                    if (val === 'cumTotalDeductionsDZD') return 'الحصص القانونية والتشغيلية';
                    return val;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cumGrossCommissionDZD"
                  stroke="#57534e"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="url(#simGrossCommGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="cumOwnerNetDZD"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#simOwnerNetGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="cumTotalDeductionsDZD"
                  stroke="#d97706"
                  strokeWidth={2}
                  fill="url(#simDeductionsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Periodic Bar Comparison (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-600" />
              <span>التدفق الدوري: صافي الربح مقابل الحصص المقتطعة</span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              توزيع العمولة في كل فترة زمنية بين المالك والدولة والسيرفر واحتياطي التوسع.
            </p>
          </div>

          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={simulation.points} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                <XAxis dataKey="label" stroke="#78716c" tick={{ fontSize: 10, fill: '#57534e' }} />
                <YAxis
                  stroke="#78716c"
                  tick={{ fontSize: 10, fill: '#57534e' }}
                  tickFormatter={(v) => formatCompactDZD(Number(v))}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1c1917',
                    borderRadius: '12px',
                    border: '1px solid #44403c',
                    color: '#ffffff',
                    fontSize: '12px',
                    direction: 'rtl'
                  }}
                  formatter={(value: any, name?: any) => {
                    const formatted = formatFullDZD(Number(value));
                    if (name === 'periodOwnerNetDZD') return [formatted, 'صافي ربح المالك'];
                    if (name === 'periodGrowthReserveDZD') return [formatted, 'احتياطي التوسع والتشغيل'];
                    if (name === 'periodStateIfuDZD') return [formatted, 'الضرائب المباشرة (ملغاة 0 د.ج)'];
                    if (name === 'periodCloudDomainDZD') return [formatted, 'سيرفر Google Cloud (0.2%)'];
                    return [formatted, String(name || '')];
                  }}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  formatter={(val) => {
                    if (val === 'periodOwnerNetDZD') return 'صافي المالك';
                    if (val === 'periodGrowthReserveDZD') return 'احتياطي التوسع';
                    if (val === 'periodStateIfuDZD') return 'ضرائب مباشرة (0 د.ج)';
                    if (val === 'periodCloudDomainDZD') return 'سيرفر ڨوڨل';
                    return val;
                  }}
                />
                <Bar dataKey="periodOwnerNetDZD" stackId="a" fill="#059669" radius={[0, 0, 0, 0]} />
                <Bar dataKey="periodGrowthReserveDZD" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                <Bar dataKey="periodStateIfuDZD" stackId="a" fill="#2563eb" radius={[0, 0, 0, 0]} />
                <Bar dataKey="periodCloudDomainDZD" stackId="a" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Statutory & Infrastructure Breakdown Table */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-black text-stone-900">
              جدول تفصيل الحصص القانونية والتغطية الذاتية للبنية التحتية ({horizonDays} يوم)
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums font-bold text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
            نسبة التغطية السنوية التلقائية للنطاق .dz وسيرفر جوجل: {simulation.infraCoverageRatio}%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 font-bold">
                <th className="py-2.5 px-2">البند المالي / الحصة القانونية</th>
                <th className="py-2.5 px-2">النسبة من العمولات</th>
                <th className="py-2.5 px-2">المرجع القانوني / التشغيلي</th>
                <th className="py-2.5 px-2 text-left">المبلغ المتوقع ({horizonDays} يوم)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              <tr>
                <td className="py-3 px-2 font-bold text-emerald-900 flex items-center gap-2">
                  <Coins className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>صافي أرباح مالك المنصة (بعد الاقتطاع)</span>
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-bold text-emerald-800">
                  {(phaseRates.ownerRate * 100).toFixed(1)}%
                </td>
                <td className="py-3 px-2 text-stone-600">
                  تحويل يدوي حصراً عبر بريدي موب بعد تسوية المعاينة (0 د.ج مسؤولية عن البضاعة)
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-black text-emerald-800 text-left">
                  {formatFullDZD(simulation.totalOwnerNetProfitDZD)}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-2 font-bold text-blue-900 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>الضرائب المباشرة من المنصة (IFU / ANAE)</span>
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-bold text-emerald-800">
                  0.0% (ملغاة)
                </td>
                <td className="py-3 px-2 text-stone-600">
                  تم إلغاء الضرائب المباشرة من المنصة (0 د.ج اقتطاع)
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-bold text-stone-900 text-left">
                  {formatFullDZD(simulation.totalStateIfuDZD)}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-2 font-bold text-indigo-900 flex items-center gap-2">
                  <Server className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>اقتطاع السيرفر السحابي Google Cloud والنطاق .dz</span>
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-bold text-indigo-800">
                  {(phaseRates.cloudDomainRate * 100).toFixed(1)}%
                </td>
                <td className="py-3 px-2 text-stone-600">
                  تجديد تلقائي لـ algerie-elegance.dz (2,400 د.ج/سنة) + Google Cloud Run
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-bold text-stone-900 text-left">
                  {formatFullDZD(simulation.totalCloudDomainDZD)}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-2 font-bold text-amber-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>احتياطي النمو، جلب المشترين والأمان السيبراني</span>
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-bold text-amber-800">
                  {(phaseRates.growthReserveRate * 100).toFixed(1)}%
                </td>
                <td className="py-3 px-2 text-stone-600">
                  تمويل محركات الذكاء الاصطناعي وتوسيع الحماية عبر 58 ولاية
                </td>
                <td className="py-3 px-2 font-mono tabular-nums font-bold text-stone-900 text-left">
                  {formatFullDZD(simulation.totalGrowthReserveDZD)}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-stone-200 bg-stone-50 font-black text-stone-950">
                <td className="py-3 px-2">المجموع الإجمالي لعمولات المنصة</td>
                <td className="py-3 px-2 font-mono tabular-nums">100.0%</td>
                <td className="py-3 px-2 text-stone-500 font-normal">
                  توازن محاسبي تام (صافي المالك + الحصص المقتطعة = إجمالي العمولات)
                </td>
                <td className="py-3 px-2 font-mono tabular-nums text-left">
                  {formatFullDZD(simulation.totalGrossCommissionsDZD)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
