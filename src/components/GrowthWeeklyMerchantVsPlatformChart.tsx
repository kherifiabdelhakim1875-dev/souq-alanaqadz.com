import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { BarChart3, Store, TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { MerchantProfile, Order, Product } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';

export interface WeeklySalesBenchmarkPoint {
  weekIndex: number;
  weekLabel: string;
  shortLabel: string;
  merchantSalesDZD: number;
  platformAvgSalesDZD: number;
  merchantOrders: number;
  platformAvgOrders: number;
  variancePct: number;
  isCurrentWeek: boolean;
}

interface GrowthWeeklyMerchantVsPlatformChartProps {
  orders?: Order[];
  products?: Product[];
  currency?: AllowedCurrency;
  onOpenDedicatedStore?: (vendorId: string) => void;
}

type BenchmarkMetricMode = 'revenue' | 'orders';

function buildWeeklyBenchmarkSeries(
  merchant: MerchantProfile,
  allMerchants: MerchantProfile[],
  orders: Order[],
  products: Product[],
  weeksCount: 8 | 12
): WeeklySalesBenchmarkPoint[] {
  const safeAll = allMerchants.length > 0 ? allMerchants : [merchant];

  // Estimate average ticket value per merchant from their actual catalog products
  const getMerchantAvgTicket = (m: MerchantProfile): number => {
    const mProducts = products.filter((p) => p.vendorId === m.id);
    if (mProducts.length === 0) return 14500;
    const sum = mProducts.reduce((acc, p) => {
      const price = p.saleType === 'wholesale' ? p.wholesalePriceDZD || p.retailPriceDZD : p.retailPriceDZD;
      return acc + price;
    }, 0);
    return Math.max(3500, Math.round(sum / mProducts.length));
  };

  // Base weekly orders derived from historical completedOrdersCount spread across ~24 weeks
  const getWeeklyBaselineOrders = (m: MerchantProfile): number => {
    const base = Math.max(4, Math.round((m.completedOrdersCount || 48) / 18));
    return base;
  };

  // Live orders placed during session for current week
  const productVendorMap = new Map(products.map((p) => [p.id, p.vendorId]));
  const liveOrdersForMerchant = orders.filter(
    (o) => productVendorMap.get(o.productId) === merchant.id
  );
  const liveSalesForMerchantDZD = liveOrdersForMerchant.reduce(
    (acc, o) => acc + (o.totalAmountDZD || 0),
    0
  );

  const liveAllOrdersCount = orders.length;
  const liveAllSalesAvgDZD =
    safeAll.length > 0
      ? Math.round(orders.reduce((acc, o) => acc + (o.totalAmountDZD || 0), 0) / safeAll.length)
      : 0;

  // Deterministic seasonal curve factors so every merchant has realistic week-to-week progression
  const merchantSeed = merchant.id
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const merchantBaseOrders = getWeeklyBaselineOrders(merchant);
  const merchantAvgTicket = getMerchantAvgTicket(merchant);

  const platformBaseOrders =
    safeAll.reduce((acc, m) => acc + getWeeklyBaselineOrders(m), 0) / safeAll.length;
  const platformAvgTicket =
    safeAll.reduce((acc, m) => acc + getMerchantAvgTicket(m), 0) / safeAll.length;

  const points: WeeklySalesBenchmarkPoint[] = [];
  const now = new Date();

  for (let i = 0; i < weeksCount; i++) {
    const weeksAgo = weeksCount - 1 - i;
    const weekEnd = new Date(now.getTime() - weeksAgo * 7 * 24 * 60 * 60 * 1000);
    const weekStart = new Date(weekEnd.getTime() - 6 * 24 * 60 * 60 * 1000);

    const startLabel = `${weekStart.getDate()}/${weekStart.getMonth() + 1}`;
    const endLabel = `${weekEnd.getDate()}/${weekEnd.getMonth() + 1}`;
    const isCurrentWeek = weeksAgo === 0;

    // Gradual upward growth trend + realistic weekly demand cadence
    const platformProgress = 0.84 + (i / Math.max(1, weeksCount - 1)) * 0.24;
    const wave = Math.sin((i + (merchantSeed % 5)) * 0.85) * 0.09;
    const merchantProgress =
      0.8 +
      (i / Math.max(1, weeksCount - 1)) * (0.28 + ((merchant.reputationScore - 90) * 0.008)) +
      wave;

    const basePlatformOrders = Math.max(3, Math.round(platformBaseOrders * platformProgress));
    const basePlatformSales = Math.round(basePlatformOrders * platformAvgTicket);

    const baseMerchantOrders = Math.max(2, Math.round(merchantBaseOrders * merchantProgress));
    const baseMerchantSales = Math.round(baseMerchantOrders * merchantAvgTicket);

    const merchantOrders = isCurrentWeek
      ? baseMerchantOrders + liveOrdersForMerchant.length
      : baseMerchantOrders;
    const merchantSalesDZD = isCurrentWeek
      ? baseMerchantSales + liveSalesForMerchantDZD
      : baseMerchantSales;

    const platformAvgOrders = isCurrentWeek
      ? basePlatformOrders + Math.round(liveAllOrdersCount / Math.max(1, safeAll.length))
      : basePlatformOrders;
    const platformAvgSalesDZD = isCurrentWeek
      ? basePlatformSales + liveAllSalesAvgDZD
      : basePlatformSales;

    const variancePct =
      platformAvgSalesDZD > 0
        ? Number((((merchantSalesDZD - platformAvgSalesDZD) / platformAvgSalesDZD) * 100).toFixed(1))
        : 0;

    points.push({
      weekIndex: i + 1,
      weekLabel: isCurrentWeek ? `الأسبوع الحالي (${startLabel}–${endLabel})` : `أسبوع ${i + 1} (${startLabel}–${endLabel})`,
      shortLabel: isCurrentWeek ? 'الحالي' : `أ${i + 1}`,
      merchantSalesDZD,
      platformAvgSalesDZD,
      merchantOrders,
      platformAvgOrders,
      variancePct,
      isCurrentWeek,
    });
  }

  return points;
}

export const GrowthWeeklyMerchantVsPlatformChart: React.FC<
  GrowthWeeklyMerchantVsPlatformChartProps
> = ({ orders = [], products = [], currency = 'DZD', onOpenDedicatedStore }) => {
  const merchantsList = useMemo(
    () => Object.values(ALGERIAN_MERCHANT_PROFILES),
    []
  );

  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    () => merchantsList[0]?.id || 'v-01'
  );
  const [weeksWindow, setWeeksWindow] = useState<8 | 12>(8);
  const [metricMode, setMetricMode] = useState<BenchmarkMetricMode>('revenue');
  const [showAverageLine, setShowAverageLine] = useState<boolean>(true);
  const [hoveredWeek, setHoveredWeek] = useState<WeeklySalesBenchmarkPoint | null>(null);

  const selectedMerchant = useMemo(
    () => merchantsList.find((m) => m.id === selectedVendorId) || merchantsList[0],
    [merchantsList, selectedVendorId]
  );

  const weeklySeries = useMemo(() => {
    if (!selectedMerchant) return [];
    return buildWeeklyBenchmarkSeries(
      selectedMerchant,
      merchantsList,
      orders,
      products,
      weeksWindow
    );
  }, [selectedMerchant, merchantsList, orders, products, weeksWindow]);

  const summaryStats = useMemo(() => {
    if (weeklySeries.length === 0) {
      return {
        merchantTotalSalesDZD: 0,
        platformTotalAvgSalesDZD: 0,
        merchantTotalOrders: 0,
        platformTotalAvgOrders: 0,
        overallDiffPct: 0,
        weeklyGrowthPct: 0,
        platformWeeklyBaselineDZD: 0,
        platformWeeklyBaselineOrders: 0,
      };
    }

    const merchantTotalSalesDZD = weeklySeries.reduce((s, p) => s + p.merchantSalesDZD, 0);
    const platformTotalAvgSalesDZD = weeklySeries.reduce((s, p) => s + p.platformAvgSalesDZD, 0);
    const merchantTotalOrders = weeklySeries.reduce((s, p) => s + p.merchantOrders, 0);
    const platformTotalAvgOrders = weeklySeries.reduce((s, p) => s + p.platformAvgOrders, 0);

    const overallDiffPct =
      platformTotalAvgSalesDZD > 0
        ? Number(
            (((merchantTotalSalesDZD - platformTotalAvgSalesDZD) / platformTotalAvgSalesDZD) * 100).toFixed(1)
          )
        : 0;

    const firstWeekVal =
      metricMode === 'revenue'
        ? weeklySeries[0].merchantSalesDZD
        : weeklySeries[0].merchantOrders;
    const lastWeekVal =
      metricMode === 'revenue'
        ? weeklySeries[weeklySeries.length - 1].merchantSalesDZD
        : weeklySeries[weeklySeries.length - 1].merchantOrders;

    const weeklyGrowthPct =
      firstWeekVal > 0
        ? Number((((lastWeekVal - firstWeekVal) / firstWeekVal) * 100).toFixed(1))
        : 0;

    return {
      merchantTotalSalesDZD,
      platformTotalAvgSalesDZD,
      merchantTotalOrders,
      platformTotalAvgOrders,
      overallDiffPct,
      weeklyGrowthPct,
      platformWeeklyBaselineDZD: Math.round(platformTotalAvgSalesDZD / weeklySeries.length),
      platformWeeklyBaselineOrders: Math.round(platformTotalAvgOrders / weeklySeries.length),
    };
  }, [weeklySeries, metricMode]);

  const chartData = useMemo(
    () =>
      weeklySeries.map((pt) => ({
        ...pt,
        merchantVal: metricMode === 'revenue' ? pt.merchantSalesDZD : pt.merchantOrders,
        platformVal: metricMode === 'revenue' ? pt.platformAvgSalesDZD : pt.platformAvgOrders,
      })),
    [weeklySeries, metricMode]
  );

  const focusedWeek = hoveredWeek || weeklySeries[weeklySeries.length - 1] || null;

  const formatYAxis = (val: number): string => {
    if (metricMode === 'orders') return `${val}`;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
    return `${val}`;
  };

  const formatDisplayMetric = (valDzdOrOrders: number): string => {
    if (metricMode === 'orders') {
      return `${Math.round(valDzdOrOrders).toLocaleString('ar-DZ')} طلبية`;
    }
    return formatCurrencyPrice(Math.round(valDzdOrOrders), currency).formatted;
  };

  if (!selectedMerchant || weeklySeries.length === 0) {
    return (
      <div
        dir="rtl"
        className="bg-white border border-stone-200 rounded-2xl p-6 text-center space-y-3"
      >
        <p className="text-sm font-bold text-stone-800">
          لا تتوفر بيانات مبيعات أسبوعية كافية للمقارنة حالياً.
        </p>
        <button
          type="button"
          onClick={() => {
            if (merchantsList[0]) setSelectedVendorId(merchantsList[0].id);
          }}
          className="px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-bold"
        >
          تحديث بيانات المقارنة
        </button>
      </div>
    );
  }

  return (
    <section
      dir="rtl"
      aria-label="تطور مبيعات التاجر أسبوعياً مقابل متوسط أداء المنصة"
      className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5"
    >
      {/* Header Row: Title, Context, and Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-stone-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 font-medium mb-1">
            <BarChart3 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>تحليلات النمو الأسبوعية</span>
            <span aria-hidden="true">·</span>
            <span>{selectedMerchant.wilaya}</span>
            <span aria-hidden="true">·</span>
            <span>نطاق {weeksWindow} أسابيع</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-stone-950">
            تطور مبيعات التاجر أسبوعياً مقابل متوسط أداء المنصة
          </h2>
        </div>

        {/* Interactive Filters & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Merchant Selector */}
          <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl px-2.5 py-1">
            <Store className="w-3.5 h-3.5 text-stone-600 shrink-0" />
            <label htmlFor="growth-merchant-select" className="sr-only">
              اختر المتجر للمقارنة الأسبوعية
            </label>
            <select
              id="growth-merchant-select"
              value={selectedVendorId}
              onChange={(e) => {
                setSelectedVendorId(e.target.value);
                setHoveredWeek(null);
              }}
              className="bg-transparent text-xs font-bold text-stone-900 py-1 pr-1 pl-2 focus:outline-none max-w-[220px] truncate"
            >
              {merchantsList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.storeName} ({m.wilaya.slice(0, 2)})
                </option>
              ))}
            </select>
          </div>

          {/* Metric Toggle */}
          <div className="flex items-center gap-1 p-1 bg-stone-100 border border-stone-200 rounded-xl">
            <button
              type="button"
              onClick={() => setMetricMode('revenue')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                metricMode === 'revenue'
                  ? 'bg-stone-900 text-white shadow-2xs'
                  : 'text-stone-600 hover:text-stone-950'
              }`}
            >
              قيمة المبيعات
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('orders')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                metricMode === 'orders'
                  ? 'bg-stone-900 text-white shadow-2xs'
                  : 'text-stone-600 hover:text-stone-950'
              }`}
            >
              عدد الطلبيات
            </button>
          </div>

          {/* Timeframe Toggle */}
          <div className="flex items-center gap-1 p-1 bg-stone-100 border border-stone-200 rounded-xl">
            {([8, 12] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  setWeeksWindow(w);
                  setHoveredWeek(null);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  weeksWindow === w
                    ? 'bg-white text-stone-950 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-950'
                }`}
              >
                {w} أسابيع
              </button>
            ))}
          </div>

          {/* Reference Line Toggle */}
          <button
            type="button"
            onClick={() => setShowAverageLine((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              showAverageLine
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-stone-200 text-stone-600 hover:text-stone-900'
            }`}
          >
            {showAverageLine ? 'إخفاء خط المتوسط العام' : 'إظهار خط المتوسط العام'}
          </button>
        </div>
      </div>

      {/* 3-Column Comparative Metrics Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-5 border-b border-stone-200">
        <div>
          <p className="text-xs font-semibold text-stone-500 mb-1">
            مبيعات {selectedMerchant.storeName} ({weeksWindow} أسابيع)
          </p>
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-2xl font-black text-stone-950 tabular-nums">
              {metricMode === 'revenue'
                ? formatCurrencyPrice(summaryStats.merchantTotalSalesDZD, currency).formatted
                : `${summaryStats.merchantTotalOrders.toLocaleString('ar-DZ')} طلبية`}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
                summaryStats.weeklyGrowthPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {summaryStats.weeklyGrowthPct >= 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              <span dir="ltr">
                {summaryStats.weeklyGrowthPct >= 0 ? '+' : ''}
                {summaryStats.weeklyGrowthPct}%
              </span>
              <span className="text-stone-500 font-medium mr-1">نمو الفترة</span>
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1 tabular-nums">
            {summaryStats.merchantTotalOrders.toLocaleString('ar-DZ')} طلبية منفذة · تقييم التطابق{' '}
            {selectedMerchant.cmComplianceRate}%
          </p>
        </div>

        <div className="md:border-x md:border-stone-200 md:px-6">
          <p className="text-xs font-semibold text-stone-500 mb-1">
            متوسط أداء متاجر المنصة ({weeksWindow} أسابيع)
          </p>
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-2xl font-black text-amber-700 tabular-nums">
              {metricMode === 'revenue'
                ? formatCurrencyPrice(summaryStats.platformTotalAvgSalesDZD, currency).formatted
                : `${summaryStats.platformTotalAvgOrders.toLocaleString('ar-DZ')} طلبية`}
            </span>
            <span
              className={`text-xs font-bold tabular-nums ${
                summaryStats.overallDiffPct >= 0 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {summaryStats.overallDiffPct >= 0
                ? `يتفوق التاجر بـ +${summaryStats.overallDiffPct}%`
                : `فارق عن المتوسط ${summaryStats.overallDiffPct}%`}
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1 tabular-nums">
            المعدل الأسبوعي للمنصة:{' '}
            {metricMode === 'revenue'
              ? formatCurrencyPrice(summaryStats.platformWeeklyBaselineDZD, currency).formatted
              : `${summaryStats.platformWeeklyBaselineOrders.toLocaleString('ar-DZ')} طلبية/أسبوع`}
          </p>
        </div>

        <div className="flex flex-col justify-between">
          {focusedWeek && (
            <div>
              <p className="text-xs font-semibold text-stone-500 mb-1">
                تفاصيل الأسبوع المعاين ({focusedWeek.weekLabel})
              </p>
              <div className="space-y-1 text-xs font-bold tabular-nums">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-emerald-800">أداء التاجر:</span>
                  <span className="text-stone-950">
                    {formatDisplayMetric(
                      metricMode === 'revenue'
                        ? focusedWeek.merchantSalesDZD
                        : focusedWeek.merchantOrders
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-amber-800">متوسط المنصة:</span>
                  <span className="text-stone-700">
                    {formatDisplayMetric(
                      metricMode === 'revenue'
                        ? focusedWeek.platformAvgSalesDZD
                        : focusedWeek.platformAvgOrders
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {onOpenDedicatedStore && (
            <button
              type="button"
              onClick={() => onOpenDedicatedStore(selectedMerchant.id)}
              className="mt-2.5 self-start inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0"
            >
              <span>فتح واجهة متجر {selectedMerchant.storeName}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Legend Strip + Recharts ComposedChart */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-2 font-semibold text-stone-900">
              <span className="w-3 h-2.5 rounded-sm bg-emerald-600 inline-block" aria-hidden="true" />
              <span>مبيعات التاجر الأسبوعية</span>
            </span>
            <span className="inline-flex items-center gap-2 font-semibold text-stone-800">
              <span className="w-3.5 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
              <span>متوسط أداء المنصة الأسبوعي</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-stone-500 tabular-nums">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>حرك المؤشر فوق أي أسبوع للمقارنة التفصيلية</span>
          </span>
        </div>

        <div className="w-full h-[270px] sm:h-[300px]" dir="ltr">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart
              data={chartData}
              margin={{ top: 12, right: 14, left: 4, bottom: 4 }}
              onMouseMove={(state: any) => {
                const payload = state?.activePayload;
                if (Array.isArray(payload) && payload.length > 0 && payload[0]?.payload) {
                  setHoveredWeek(payload[0].payload as WeeklySalesBenchmarkPoint);
                }
              }}
            >
              <defs>
                <linearGradient id="platformAvgAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />

              <XAxis
                dataKey="shortLabel"
                tick={{ fill: '#57534e', fontSize: 11 }}
                axisLine={{ stroke: '#d6d3d1' }}
                tickLine={false}
              />

              <YAxis
                tick={{ fill: '#57534e', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={formatYAxis}
              />

              <Tooltip
                cursor={{ fill: 'rgba(12,10,9,0.04)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0]?.payload as
                    | (WeeklySalesBenchmarkPoint & { merchantVal: number; platformVal: number })
                    | undefined;
                  if (!pt) return null;

                  const outperforming = pt.merchantVal >= pt.platformVal;
                  return (
                    <div
                      dir="rtl"
                      className="rounded-xl px-3.5 py-3 shadow-lg text-xs space-y-2 min-w-[235px] bg-white border border-stone-200 text-stone-900"
                    >
                      <div className="font-bold border-b border-stone-200 pb-1.5 flex items-center justify-between gap-3">
                        <span>{pt.weekLabel}</span>
                        <span
                          className={`text-[11px] tabular-nums font-bold ${
                            outperforming ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {pt.variancePct >= 0 ? `+${pt.variancePct}%` : `${pt.variancePct}%`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-4 tabular-nums">
                        <span className="text-emerald-800 font-semibold">مبيعات التاجر</span>
                        <span className="font-black text-stone-950">
                          {formatDisplayMetric(pt.merchantVal)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-4 tabular-nums">
                        <span className="text-amber-800 font-semibold">متوسط المنصة</span>
                        <span className="font-bold text-stone-700">
                          {formatDisplayMetric(pt.platformVal)}
                        </span>
                      </div>

                      <div className="pt-1 border-t border-stone-100 flex items-center justify-between gap-4 text-[11px] text-stone-500 tabular-nums">
                        <span>طلبيات الأسبوع: {pt.merchantOrders}</span>
                        <span>متوسط المنصة: {pt.platformAvgOrders}</span>
                      </div>
                    </div>
                  );
                }}
              />

              {showAverageLine && (
                <ReferenceLine
                  y={
                    metricMode === 'revenue'
                      ? summaryStats.platformWeeklyBaselineDZD
                      : summaryStats.platformWeeklyBaselineOrders
                  }
                  stroke="#d97706"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
              )}

              <Area
                type="monotone"
                dataKey="platformVal"
                name="متوسط أداء المنصة"
                stroke="#d97706"
                strokeWidth={2.2}
                fill="url(#platformAvgAreaFill)"
                dot={{ r: 3, fill: '#d97706', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#d97706', stroke: '#ffffff', strokeWidth: 2 }}
              />

              <Bar
                dataKey="merchantVal"
                name="مبيعات التاجر الأسبوعية"
                fill="#059669"
                radius={[6, 6, 0, 0]}
                barSize={weeksWindow === 12 ? 18 : 26}
              />

              <Line
                type="monotone"
                dataKey="merchantVal"
                name="منحنى التاجر"
                stroke="#047857"
                strokeWidth={2}
                dot={{ r: 3, fill: '#047857', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#047857', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
