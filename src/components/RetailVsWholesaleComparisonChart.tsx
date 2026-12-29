import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { Scale, ArrowUpRight, BarChart3 } from 'lucide-react';

export interface RetailVsWholesaleDayPoint {
  dayIndex: number;
  dateLabel: string;
  shortLabel: string;
  wholesaleSalesDZD: number;
  retailSalesDZD: number;
  totalSalesDZD: number;
  wholesaleOrders: number;
  retailOrders: number;
  wholesaleCommissionDZD: number;
  retailCommissionDZD: number;
  wholesaleSharePct: number;
  retailSharePct: number;
}

export function createInitialRetailVsWholesale7d(): RetailVsWholesaleDayPoint[] {
  const arabicDays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const baseDate = new Date();
  const points: RetailVsWholesaleDayPoint[] = [];

  for (let idx = 0; idx < 7; idx++) {
    const d = new Date(baseDate.getTime() - (6 - idx) * 24 * 60 * 60 * 1000);
    const dow = d.getDay();
    const dayNum = d.getDate();
    const monthNum = d.getMonth() + 1;
    const shortLabel = `${dayNum}/${monthNum}`;
    const rawLabel = `${arabicDays[dow]} ${dayNum}/${monthNum}`;

    const isWholesalePeak = dow === 0 || dow === 2 || dow === 4;
    const isRetailPeak = dow === 5 || dow === 6 || dow === 4;

    const wholesaleSalesDZD = Math.round(3850000 + idx * 440000 + (isWholesalePeak ? 950000 : 210000));
    const retailSalesDZD = Math.round(2150000 + idx * 310000 + (isRetailPeak ? 780000 : 180000));
    const totalSalesDZD = wholesaleSalesDZD + retailSalesDZD;

    const approxDailyOrders = 940 + idx * 24;
    const wholesaleOrders = Math.round(approxDailyOrders * (isWholesalePeak ? 0.36 : 0.29));
    const retailOrders = approxDailyOrders - wholesaleOrders;

    const wholesaleCommissionDZD = Math.round(wholesaleSalesDZD * 0.0125);
    const retailCommissionDZD = Math.round(retailSalesDZD * 0.03);
    const wholesaleSharePct = Number(((wholesaleSalesDZD / totalSalesDZD) * 100).toFixed(1));
    const retailSharePct = Number((100 - wholesaleSharePct).toFixed(1));

    points.push({
      dayIndex: idx + 1,
      dateLabel: idx === 6 ? `${rawLabel} (اليوم)` : rawLabel,
      shortLabel,
      wholesaleSalesDZD,
      retailSalesDZD,
      totalSalesDZD,
      wholesaleOrders,
      retailOrders,
      wholesaleCommissionDZD,
      retailCommissionDZD,
      wholesaleSharePct,
      retailSharePct,
    });
  }

  return points;
}

interface RetailVsWholesaleComparisonChartProps {
  data?: RetailVsWholesaleDayPoint[];
  theme?: 'dark' | 'light';
  onOpenRevenuesCensus?: () => void;
}

type MetricViewMode = 'revenue' | 'orders' | 'commissions';
type ChannelFilterMode = 'both' | 'wholesale' | 'retail';

export const RetailVsWholesaleComparisonChart: React.FC<RetailVsWholesaleComparisonChartProps> = ({
  data,
  theme = 'dark',
  onOpenRevenuesCensus,
}) => {
  const [metricView, setMetricView] = useState<MetricViewMode>('revenue');
  const [channelFilter, setChannelFilter] = useState<ChannelFilterMode>('both');
  const [showTotalTrend, setShowTotalTrend] = useState<boolean>(true);
  const [hoveredDay, setHoveredDay] = useState<RetailVsWholesaleDayPoint | null>(null);

  const series = useMemo(() => {
    return data && data.length > 0 ? data : createInitialRetailVsWholesale7d();
  }, [data]);

  const aggregates = useMemo(() => {
    const totalWholesaleSales = series.reduce((s, d) => s + d.wholesaleSalesDZD, 0);
    const totalRetailSales = series.reduce((s, d) => s + d.retailSalesDZD, 0);
    const grandTotalSales = Math.max(1, totalWholesaleSales + totalRetailSales);

    const totalWholesaleOrders = series.reduce((s, d) => s + d.wholesaleOrders, 0);
    const totalRetailOrders = series.reduce((s, d) => s + d.retailOrders, 0);

    const totalWholesaleCommission = series.reduce((s, d) => s + d.wholesaleCommissionDZD, 0);
    const totalRetailCommission = series.reduce((s, d) => s + d.retailCommissionDZD, 0);

    const wholesaleSharePct = Number(((totalWholesaleSales / grandTotalSales) * 100).toFixed(1));
    const retailSharePct = Number((100 - wholesaleSharePct).toFixed(1));

    const peakDay = series.reduce(
      (best, cur) => (cur.totalSalesDZD > best.totalSalesDZD ? cur : best),
      series[0]
    );

    return {
      totalWholesaleSales,
      totalRetailSales,
      grandTotalSales,
      totalWholesaleOrders,
      totalRetailOrders,
      totalWholesaleCommission,
      totalRetailCommission,
      wholesaleSharePct,
      retailSharePct,
      peakDay,
    };
  }, [series]);

  const chartData = useMemo(() => {
    return series.map((d) => ({
      ...d,
      wholesaleVal:
        metricView === 'revenue'
          ? d.wholesaleSalesDZD
          : metricView === 'orders'
          ? d.wholesaleOrders
          : d.wholesaleCommissionDZD,
      retailVal:
        metricView === 'revenue'
          ? d.retailSalesDZD
          : metricView === 'orders'
          ? d.retailOrders
          : d.retailCommissionDZD,
      combinedVal:
        metricView === 'revenue'
          ? d.totalSalesDZD
          : metricView === 'orders'
          ? d.wholesaleOrders + d.retailOrders
          : d.wholesaleCommissionDZD + d.retailCommissionDZD,
    }));
  }, [series, metricView]);

  const focusedDay = hoveredDay || series[series.length - 1];
  const isDark = theme === 'dark';

  const formatYAxis = (val: number): string => {
    if (metricView === 'orders') return `${val}`;
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${Math.round(val / 1000)}K`;
    return `${val}`;
  };

  const formatMetricValue = (val: number): string => {
    if (metricView === 'orders') return `${val.toLocaleString('ar-DZ')} طلبية`;
    return `${Math.round(val).toLocaleString('ar-DZ')} د.ج`;
  };

  return (
    <div
      dir="rtl"
      aria-label="مقارنة تفصيلية بين مبيعات التجزئة ومبيعات الجملة خلال الـ 7 أيام الماضية"
      className={`rounded-2xl border p-5 sm:p-6 ${
        isDark
          ? 'bg-stone-900/80 border-stone-800 text-white'
          : 'bg-stone-50 border-stone-200 text-stone-900'
      }`}
    >
      {/* Header + Interactive Mode & Channel Controls */}
      <div
        className={`flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b ${
          isDark ? 'border-stone-800' : 'border-stone-200'
        }`}
      >
        <div>
          <div
            className={`flex flex-wrap items-center gap-2 text-xs mb-1 ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            <BarChart3 className={`w-4 h-4 shrink-0 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
            <span>مركز إحصاءات المنصة</span>
            <span aria-hidden="true">·</span>
            <span>مقارنة آخر 7 أيام</span>
            <span aria-hidden="true">·</span>
            <span>جملة 1%–1.5% مقابل تجزئة 3%</span>
          </div>
          <h3 className={`text-lg sm:text-xl font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>
            مقارنة تفصيلية بين مبيعات التجزئة ومبيعات الجملة (آخر 7 أيام)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Type Switcher */}
          <div
            className={`flex items-center gap-1 p-1 rounded-xl border ${
              isDark ? 'bg-stone-950 border-stone-800' : 'bg-white border-stone-200'
            }`}
          >
            {(
              [
                { id: 'revenue', label: 'قيمة المبيعات (د.ج)' },
                { id: 'orders', label: 'عدد الطلبيات' },
                { id: 'commissions', label: 'العمولات النظامية' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetricView(m.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  metricView === m.id
                    ? isDark
                      ? 'bg-amber-400 text-stone-950'
                      : 'bg-stone-900 text-white'
                    : isDark
                    ? 'text-stone-400 hover:text-stone-200'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Channel Filter Switcher */}
          <div
            className={`flex items-center gap-1 p-1 rounded-xl border ${
              isDark ? 'bg-stone-950 border-stone-800' : 'bg-white border-stone-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setChannelFilter('both')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                channelFilter === 'both'
                  ? isDark
                    ? 'bg-stone-800 text-white'
                    : 'bg-stone-100 text-stone-900'
                  : isDark
                  ? 'text-stone-400 hover:text-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              التجزئة والجملة
            </button>
            <button
              type="button"
              onClick={() => setChannelFilter('wholesale')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                channelFilter === 'wholesale'
                  ? isDark
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-amber-100 text-amber-900'
                  : isDark
                  ? 'text-stone-400 hover:text-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              الجملة فقط
            </button>
            <button
              type="button"
              onClick={() => setChannelFilter('retail')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                channelFilter === 'retail'
                  ? isDark
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-sky-100 text-sky-900'
                  : isDark
                  ? 'text-stone-400 hover:text-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              التجزئة فقط
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTotalTrend((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              showTotalTrend
                ? isDark
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : isDark
                ? 'bg-stone-950 border-stone-800 text-stone-400'
                : 'bg-white border-stone-200 text-stone-600'
            }`}
          >
            {showTotalTrend ? 'إخفاء خط الإجمالي' : 'إظهار خط الإجمالي'}
          </button>
        </div>
      </div>

      {/* 3-Column Comparative Summary Strip */}
      <div
        className={`grid grid-cols-1 md:grid-cols-3 gap-6 py-5 border-b ${
          isDark ? 'border-stone-800' : 'border-stone-200'
        }`}
      >
        <div>
          <p className={`text-xs font-semibold mb-1 ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            إجمالي مبيعات الجملة (سيريات وكراتين · 7 أيام)
          </p>
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className={`text-2xl font-black tabular-nums ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
              {aggregates.totalWholesaleSales.toLocaleString('ar-DZ')} د.ج
            </span>
            <span className={`text-xs font-bold tabular-nums ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
              ({aggregates.wholesaleSharePct}% من الحجم)
            </span>
          </div>
          <p className={`text-xs mt-1.5 tabular-nums ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            {aggregates.totalWholesaleOrders.toLocaleString('ar-DZ')} طلبية جملة · عمولة المنصة{' '}
            {aggregates.totalWholesaleCommission.toLocaleString('ar-DZ')} د.ج
          </p>
        </div>

        <div className={`md:border-x md:px-6 ${isDark ? 'md:border-stone-800' : 'md:border-stone-200'}`}>
          <p className={`text-xs font-semibold mb-1 ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            إجمالي مبيعات التجزئة (بالقطعة · 7 أيام)
          </p>
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className={`text-2xl font-black tabular-nums ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>
              {aggregates.totalRetailSales.toLocaleString('ar-DZ')} د.ج
            </span>
            <span className={`text-xs font-bold tabular-nums ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
              ({aggregates.retailSharePct}% من الحجم)
            </span>
          </div>
          <p className={`text-xs mt-1.5 tabular-nums ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            {aggregates.totalRetailOrders.toLocaleString('ar-DZ')} طلبية تجزئة · عمولة المنصة{' '}
            {aggregates.totalRetailCommission.toLocaleString('ar-DZ')} د.ج
          </p>
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <p className={`text-xs font-semibold mb-1 ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
              تفاصيل اليوم المعاين ({focusedDay.dateLabel})
            </p>
            <div className="space-y-1 text-xs font-bold tabular-nums">
              <div className="flex items-center justify-between gap-3">
                <span className={isDark ? 'text-amber-300' : 'text-amber-800'}>الجملة ({focusedDay.wholesaleSharePct}%):</span>
                <span>
                  {focusedDay.wholesaleSalesDZD.toLocaleString('ar-DZ')} د.ج · {focusedDay.wholesaleOrders} طلبية
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className={isDark ? 'text-sky-300' : 'text-sky-800'}>التجزئة ({focusedDay.retailSharePct}%):</span>
                <span>
                  {focusedDay.retailSalesDZD.toLocaleString('ar-DZ')} د.ج · {focusedDay.retailOrders} طلبية
                </span>
              </div>
            </div>
          </div>

          {onOpenRevenuesCensus && (
            <button
              type="button"
              onClick={onOpenRevenuesCensus}
              className={`mt-2.5 self-start inline-flex items-center gap-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-700 hover:text-emerald-900'
              }`}
            >
              <span>فتح التقرير المالي التفصيلي (24h و 7 أيام)</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Recharts Bar + Trend Line Chart */}
      <div className="pt-5">
        <div
          className={`flex flex-wrap items-center justify-between gap-3 mb-3 text-xs ${
            isDark ? 'text-stone-400' : 'text-stone-600'
          }`}
        >
          <div className="flex flex-wrap items-center gap-4">
            {(channelFilter === 'both' || channelFilter === 'wholesale') && (
              <span className={`inline-flex items-center gap-2 font-semibold ${isDark ? 'text-stone-200' : 'text-stone-800'}`}>
                <span className="w-3 h-2.5 rounded-sm bg-amber-500 inline-block" aria-hidden="true" />
                <span>مبيعات الجملة (1%–1.5%)</span>
              </span>
            )}
            {(channelFilter === 'both' || channelFilter === 'retail') && (
              <span className={`inline-flex items-center gap-2 font-semibold ${isDark ? 'text-stone-200' : 'text-stone-800'}`}>
                <span className="w-3 h-2.5 rounded-sm bg-sky-500 inline-block" aria-hidden="true" />
                <span>مبيعات التجزئة (3%)</span>
              </span>
            )}
            {showTotalTrend && (
              <span className={`inline-flex items-center gap-2 font-semibold ${isDark ? 'text-stone-200' : 'text-stone-800'}`}>
                <span className="w-3 h-0.5 bg-emerald-500 inline-block" aria-hidden="true" />
                <span>المنحنى الإجمالي اليومي</span>
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Scale className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>
              ذروة الـ 7 أيام: {aggregates.peakDay.dateLabel} ({aggregates.peakDay.totalSalesDZD.toLocaleString('ar-DZ')} د.ج)
            </span>
          </span>
        </div>

        <div className="w-full h-[270px] sm:h-[290px]" dir="ltr">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart
              data={chartData}
              margin={{ top: 12, right: 14, left: 4, bottom: 4 }}
              onMouseMove={(state: any) => {
                const payload = state?.activePayload;
                if (Array.isArray(payload) && payload.length > 0 && payload[0]?.payload) {
                  setHoveredDay(payload[0].payload as RetailVsWholesaleDayPoint);
                }
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? '#292524' : '#e7e5e4'}
                vertical={false}
              />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: isDark ? '#a8a29e' : '#57534e', fontSize: 11 }}
                axisLine={{ stroke: isDark ? '#44403c' : '#d6d3d1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: isDark ? '#a8a29e' : '#57534e', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={formatYAxis}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(12,10,9,0.04)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0]?.payload as (RetailVsWholesaleDayPoint & {
                    wholesaleVal: number;
                    retailVal: number;
                    combinedVal: number;
                  }) | undefined;
                  if (!pt) return null;

                  return (
                    <div
                      dir="rtl"
                      className={`rounded-xl px-3.5 py-3 shadow-xl text-xs space-y-2 min-w-[240px] border ${
                        isDark
                          ? 'bg-stone-950 border-stone-700 text-white'
                          : 'bg-white border-stone-200 text-stone-900'
                      }`}
                    >
                      <div
                        className={`font-bold border-b pb-1.5 flex items-center justify-between gap-4 ${
                          isDark ? 'border-stone-800' : 'border-stone-200'
                        }`}
                      >
                        <span>{pt.dateLabel}</span>
                        <span className="text-[11px] text-emerald-500 tabular-nums">
                          {pt.wholesaleSharePct}% جملة / {pt.retailSharePct}% تجزئة
                        </span>
                      </div>

                      {(channelFilter === 'both' || channelFilter === 'wholesale') && (
                        <div className="flex items-center justify-between gap-4 tabular-nums">
                          <span className={isDark ? 'text-amber-300' : 'text-amber-700'}>مبيعات الجملة</span>
                          <span className="font-bold">{formatMetricValue(pt.wholesaleVal)}</span>
                        </div>
                      )}

                      {(channelFilter === 'both' || channelFilter === 'retail') && (
                        <div className="flex items-center justify-between gap-4 tabular-nums">
                          <span className={isDark ? 'text-sky-300' : 'text-sky-700'}>مبيعات التجزئة</span>
                          <span className="font-bold">{formatMetricValue(pt.retailVal)}</span>
                        </div>
                      )}

                      <div
                        className={`pt-1.5 border-t flex items-center justify-between gap-4 tabular-nums font-bold ${
                          isDark ? 'border-stone-800 text-emerald-400' : 'border-stone-200 text-emerald-700'
                        }`}
                      >
                        <span>إجمالي اليوم</span>
                        <span>{formatMetricValue(pt.combinedVal)}</span>
                      </div>
                    </div>
                  );
                }}
              />

              {(channelFilter === 'both' || channelFilter === 'wholesale') && (
                <Bar
                  dataKey="wholesaleVal"
                  name="مبيعات الجملة"
                  fill="#f59e0b"
                  radius={[5, 5, 0, 0]}
                  barSize={channelFilter === 'both' ? 20 : 32}
                />
              )}

              {(channelFilter === 'both' || channelFilter === 'retail') && (
                <Bar
                  dataKey="retailVal"
                  name="مبيعات التجزئة"
                  fill="#0ea5e9"
                  radius={[5, 5, 0, 0]}
                  barSize={channelFilter === 'both' ? 20 : 32}
                />
              )}

              {showTotalTrend && (
                <Line
                  type="monotone"
                  dataKey="combinedVal"
                  name="الإجمالي اليومي"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#10b981', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#10b981', stroke: isDark ? '#0c0a09' : '#ffffff', strokeWidth: 2 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
