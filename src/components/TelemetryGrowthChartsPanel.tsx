import React, { useState, useMemo } from 'react';
import { BarChart3, ArrowUpRight } from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import {
  RetailVsWholesaleComparisonChart,
  RetailVsWholesaleDayPoint
} from './RetailVsWholesaleComparisonChart';

export interface DailyGrowthPoint {
  dayIndex: number;
  dateLabel: string;
  shortLabel: string;
  ordersGrowthPercent: number;
  wholesalersGrowthPercent: number;
  dailyOrdersCount: number;
  newWholesalersCount: number;
}

export interface GrowthAnalyticsData {
  dailyOrderGrowthAvgPercent: number;
  newWholesalersGrowthPercent: number;
  dailyOrdersAvgCount: number;
  newWholesalersAdded7d: number;
  newWholesalersAdded30d: number;
  series30d: DailyGrowthPoint[];
  retailVsWholesale7d?: RetailVsWholesaleDayPoint[];
}

interface TelemetryGrowthChartsPanelProps {
  growthAnalytics: GrowthAnalyticsData;
  onOpenMerchantCensus?: () => void;
  onOpenRevenuesCensus?: () => void;
}

export const TelemetryGrowthChartsPanel: React.FC<TelemetryGrowthChartsPanelProps> = ({
  growthAnalytics,
  onOpenMerchantCensus,
  onOpenRevenuesCensus,
}) => {
  const [growthWindow, setGrowthWindow] = useState<7 | 14 | 30>(7);
  const [activeChartSeries, setActiveChartSeries] = useState<'both' | 'orders' | 'wholesalers'>('both');
  const [selectedDayPoint, setSelectedDayPoint] = useState<DailyGrowthPoint | null>(null);

  const displayedGrowthSeries = useMemo(() => {
    return growthAnalytics.series30d.slice(-growthWindow);
  }, [growthAnalytics.series30d, growthWindow]);

  const periodGrowthMetrics = useMemo(() => {
    const slice = displayedGrowthSeries;
    if (slice.length === 0) {
      return {
        avgDailyOrdersGrowth: growthAnalytics.dailyOrderGrowthAvgPercent,
        avgWholesalersGrowth: growthAnalytics.newWholesalersGrowthPercent,
        avgDailyOrdersCount: growthAnalytics.dailyOrdersAvgCount,
        totalNewWholesalers: growthAnalytics.newWholesalersAdded7d,
        peakDay: null as DailyGrowthPoint | null,
      };
    }
    const avgDailyOrdersGrowth = Number(
      (slice.reduce((acc, p) => acc + p.ordersGrowthPercent, 0) / slice.length).toFixed(1)
    );
    const avgWholesalersGrowth = Number(
      (slice.reduce((acc, p) => acc + p.wholesalersGrowthPercent, 0) / slice.length).toFixed(1)
    );
    const avgDailyOrdersCount = Math.round(
      slice.reduce((acc, p) => acc + p.dailyOrdersCount, 0) / slice.length
    );
    const totalNewWholesalers = slice.reduce((acc, p) => acc + p.newWholesalersCount, 0);
    const peakDay = slice.reduce((best, curr) =>
      curr.ordersGrowthPercent + curr.wholesalersGrowthPercent >
      best.ordersGrowthPercent + best.wholesalersGrowthPercent
        ? curr
        : best
    , slice[0]);

    return {
      avgDailyOrdersGrowth,
      avgWholesalersGrowth,
      avgDailyOrdersCount,
      totalNewWholesalers,
      peakDay,
    };
  }, [displayedGrowthSeries, growthAnalytics]);

  const focusedDay = selectedDayPoint || displayedGrowthSeries[displayedGrowthSeries.length - 1] || null;

  return (
    <>
      {/* Interactive Recharts Statistical Card: Daily Order Growth & New Wholesale Merchants Growth */}
      <div
        className="bg-stone-900/80 border border-stone-800 rounded-2xl p-5 sm:p-6 mb-8"
        aria-label="مؤشر نمو الطلبات اليومية وتجار الجملة الجدد"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-stone-400 mb-1">
              <BarChart3 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>تحليل النمو التجاري اليومي</span>
              <span aria-hidden="true">·</span>
              <span>تغطية الـ 58 ولاية</span>
              <span aria-hidden="true">·</span>
              <span>نطاق {growthWindow} يوماً</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white">
              متوسط نمو الطلبات اليومية وزيادة تجار الجملة الجدد
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Interactive Metric Series Filter */}
            <div className="flex items-center gap-1 p-1 bg-stone-950 border border-stone-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveChartSeries('both')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  activeChartSeries === 'both'
                    ? 'bg-stone-800 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                عرض المؤشرين
              </button>
              <button
                type="button"
                onClick={() => setActiveChartSeries('orders')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  activeChartSeries === 'orders'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                نمو الطلبات
              </button>
              <button
                type="button"
                onClick={() => setActiveChartSeries('wholesalers')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  activeChartSeries === 'wholesalers'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                تجار الجملة الجدد
              </button>
            </div>

            {/* Interactive Timeframe Selector */}
            <div className="flex items-center gap-1 p-1 bg-stone-950 border border-stone-800 rounded-xl">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setGrowthWindow(days);
                    setSelectedDayPoint(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                    growthWindow === days
                      ? 'bg-emerald-500 text-stone-950'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {days === 7 ? '7 أيام' : days === 14 ? '14 يوماً' : '30 يوماً'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Primary KPI Summary Strip + Selected Day Detail */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-5 border-b border-stone-800">
          <div>
            <p className="text-xs font-semibold text-stone-400 mb-1">
              متوسط نمو الطلبات اليومية ({growthWindow} يوماً)
            </p>
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-black text-emerald-400 tabular-nums" dir="ltr">
                +{periodGrowthMetrics.avgDailyOrdersGrowth}%
              </span>
              <span className="text-xs text-stone-300 font-semibold tabular-nums">
                بمعدل {periodGrowthMetrics.avgDailyOrdersCount.toLocaleString('ar-DZ')} طلب / يوم
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-1.5">
              يشمل طلبيات الجملة بالسيري والتجزئة المؤمنة بالضمان المالي
            </p>
          </div>

          <div className="md:border-x md:border-stone-800 md:px-6">
            <p className="text-xs font-semibold text-stone-400 mb-1">
              نسبة زيادة عدد تجار الجملة الجدد ({growthWindow} يوماً)
            </p>
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-black text-amber-400 tabular-nums" dir="ltr">
                +{periodGrowthMetrics.avgWholesalersGrowth}%
              </span>
              <span className="text-xs text-stone-300 font-semibold tabular-nums">
                +{periodGrowthMetrics.totalNewWholesalers.toLocaleString('ar-DZ')} تاجر جملة موثق
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-1.5">
              انضمام ورشات ومصانع معتمدة عبر الـ 58 ولاية بعمولة 1%–1.5%
            </p>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-stone-400 mb-1">
                قراءة اليوم المحدد على المنحنى ({focusedDay?.dateLabel || 'اليوم'})
              </p>
              {focusedDay ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold tabular-nums">
                  <span className="text-emerald-300">
                    نمو الطلبات: <span dir="ltr">+{focusedDay.ordersGrowthPercent}%</span> ({focusedDay.dailyOrdersCount.toLocaleString('ar-DZ')} طلب)
                  </span>
                  <span className="text-amber-300">
                    تجار الجملة: <span dir="ltr">+{focusedDay.wholesalersGrowthPercent}%</span> (+{focusedDay.newWholesalersCount})
                  </span>
                </div>
              ) : (
                <span className="text-xs text-stone-400">مرّر المؤشر على الرسم البياني لاستعراض التفاصيل</span>
              )}
            </div>
            {onOpenMerchantCensus && (
              <button
                type="button"
                onClick={onOpenMerchantCensus}
                className="mt-3 self-start inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <span>عرض توزيع تجار الجملة في 58 ولاية</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Recharts Visualization */}
        <div className="pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-stone-400">
            <div className="flex flex-wrap items-center gap-4">
              {(activeChartSeries === 'both' || activeChartSeries === 'orders') && (
                <span className="inline-flex items-center gap-2 text-stone-200 font-semibold">
                  <span className="w-3 h-0.5 bg-emerald-400 inline-block" aria-hidden="true" />
                  <span>نمو الطلبات اليومية (%)</span>
                </span>
              )}
              {(activeChartSeries === 'both' || activeChartSeries === 'wholesalers') && (
                <span className="inline-flex items-center gap-2 text-stone-200 font-semibold">
                  <span className="w-3 h-2.5 rounded-sm bg-amber-400/80 inline-block" aria-hidden="true" />
                  <span>نسبة زيادة تجار الجملة الجدد (%)</span>
                </span>
              )}
            </div>
            {periodGrowthMetrics.peakDay && (
              <span className="tabular-nums text-stone-400">
                ذروة الفترة: {periodGrowthMetrics.peakDay.dateLabel} · +{periodGrowthMetrics.peakDay.ordersGrowthPercent}% طلبات
              </span>
            )}
          </div>

          <div className="w-full h-[250px] sm:h-[270px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ComposedChart
                data={displayedGrowthSeries}
                margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                onMouseMove={(state: any) => {
                  const activePayload = state?.activePayload;
                  if (Array.isArray(activePayload) && activePayload.length > 0 && activePayload[0]?.payload) {
                    setSelectedDayPoint(activePayload[0].payload as DailyGrowthPoint);
                  }
                }}
              >
                <defs>
                  <linearGradient id="dailyOrderGrowthFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#292524" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#a8a29e', fontSize: 11 }}
                  axisLine={{ stroke: '#44403c' }}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  tick={{ fill: '#a8a29e', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                  domain={[0, 'dataMax + 4']}
                />
                <ReferenceLine
                  y={periodGrowthMetrics.avgDailyOrdersGrowth}
                  stroke="#34d399"
                  strokeDasharray="4 4"
                  strokeOpacity={0.5}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const pt = payload[0]?.payload as DailyGrowthPoint | undefined;
                    if (!pt) return null;
                    return (
                      <div
                        dir="rtl"
                        className="bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1.5 min-w-[210px]"
                      >
                        <div className="font-bold text-white border-b border-stone-800 pb-1">
                          {pt.dateLabel}
                        </div>
                        {(activeChartSeries === 'both' || activeChartSeries === 'orders') && (
                          <div className="flex items-center justify-between gap-4 tabular-nums">
                            <span className="text-emerald-300">نمو الطلبات اليومية</span>
                            <span className="font-bold text-emerald-400" dir="ltr">
                              +{pt.ordersGrowthPercent}% ({pt.dailyOrdersCount.toLocaleString('ar-DZ')})
                            </span>
                          </div>
                        )}
                        {(activeChartSeries === 'both' || activeChartSeries === 'wholesalers') && (
                          <div className="flex items-center justify-between gap-4 tabular-nums">
                            <span className="text-amber-300">تجار الجملة الجدد</span>
                            <span className="font-bold text-amber-400" dir="ltr">
                              +{pt.wholesalersGrowthPercent}% (+{pt.newWholesalersCount})
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
                {(activeChartSeries === 'both' || activeChartSeries === 'wholesalers') && (
                  <Bar
                    dataKey="wholesalersGrowthPercent"
                    name="نسبة زيادة تجار الجملة الجدد (%)"
                    fill="#f59e0b"
                    fillOpacity={0.82}
                    radius={[4, 4, 0, 0]}
                    barSize={growthWindow === 30 ? 10 : growthWindow === 14 ? 16 : 24}
                  />
                )}
                {(activeChartSeries === 'both' || activeChartSeries === 'orders') && (
                  <Area
                    type="monotone"
                    dataKey="ordersGrowthPercent"
                    name="نمو الطلبات اليومية (%)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fill="url(#dailyOrderGrowthFill)"
                    activeDot={{ r: 5, fill: '#10b981', stroke: '#0c0a09', strokeWidth: 2 }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Recharts 7-Day Retail vs Wholesale Comparison Card */}
      <div className="mb-8">
        <RetailVsWholesaleComparisonChart
          data={growthAnalytics.retailVsWholesale7d}
          theme="dark"
          onOpenRevenuesCensus={onOpenRevenuesCensus}
        />
      </div>
    </>
  );
};
