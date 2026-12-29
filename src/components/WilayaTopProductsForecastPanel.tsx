import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { MapPin, TrendingUp, ArrowUpLeft } from 'lucide-react';
import { ClothingCategory, Product } from '../types';
import { ALGERIAN_WILAYAS, INITIAL_PRODUCTS } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import {
  classifyProductSeason,
  getCurrentAlgerianSeasonalSnapshot,
  SeasonalCalibrationSnapshot,
} from '../utils/seasonalEngine';

interface WilayaTopProductsForecastPanelProps {
  products: Product[];
  selectedCategory: ClothingCategory | 'all';
  currency: AllowedCurrency;
  onApplyProductSearch?: (query: string) => void;
}

interface RankedWilayaProduct {
  product: Product;
  shortName: string;
  ordersLast7Days: number;
  predictedNext7Days: number;
  growthPct: number;
  confidencePct: number;
  saleLabel: string;
}

const FEATURED_WILAYAS = [
  '16 - الجزائر العاصمة',
  '19 - سطيف',
  '31 - وهران',
  '25 - قسنطينة',
  '13 - تلمسان',
  '30 - ورقلة',
];

const HIGHLAND_CODES = new Set(['04', '05', '12', '14', '17', '19', '20', '24', '26', '28', '32', '34', '38', '40', '41', '43', '44']);
const METRO_COASTAL_CODES = new Set(['06', '09', '15', '16', '18', '21', '22', '23', '25', '27', '31', '35', '36', '42', '46']);
const SOUTH_CODES = new Set(['01', '03', '07', '08', '11', '30', '33', '37', '39', '45', '47', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58']);

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getShortProductLabel(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)/g, '').trim();
  const words = cleaned.split(/\s+/);
  if (words.length <= 3) return cleaned;
  return `${words.slice(0, 3).join(' ')}…`;
}

function getRegionMultiplier(
  wilayaCode: string,
  product: Product,
  seasonalSnap: SeasonalCalibrationSnapshot
): { demandFactor: number; forecastMomentum: number } {
  const productSeason = classifyProductSeason(product);
  const isWarmGarment = productSeason === 'winter' || productSeason === 'autumn';
  const isLightGarment = productSeason === 'summer' || productSeason === 'spring';
  const isWholesale = product.saleType === 'wholesale';

  const isColdCycle =
    seasonalSnap.currentSeason === 'winter' ||
    seasonalSnap.currentSeason === 'autumn' ||
    seasonalSnap.upcomingSeason === 'winter';

  let demandFactor = 1.0;
  let forecastMomentum = 1.12;

  if (seasonalSnap.prioritySeasons.includes(productSeason)) {
    demandFactor += productSeason === seasonalSnap.upcomingSeason && seasonalSnap.phase === 'late' ? 0.32 : 0.25;
    forecastMomentum += 0.08;
  }

  if (HIGHLAND_CODES.has(wilayaCode)) {
    if (isColdCycle && isWarmGarment) {
      demandFactor += 0.42;
      forecastMomentum += 0.1;
    } else if (!isColdCycle && isLightGarment) {
      demandFactor += 0.24;
      forecastMomentum += 0.06;
    }
    if (wilayaCode === '19' && isWholesale) {
      demandFactor += 0.28;
      forecastMomentum += 0.06;
    }
  } else if (METRO_COASTAL_CODES.has(wilayaCode)) {
    demandFactor += 0.22;
    if (isWholesale || product.category === 'women' || product.category === 'men') {
      demandFactor += 0.14;
      forecastMomentum += 0.05;
    }
  } else if (SOUTH_CODES.has(wilayaCode)) {
    if ((!isColdCycle && isLightGarment) || (isColdCycle && productSeason === 'autumn')) {
      demandFactor += 0.28;
      forecastMomentum += 0.07;
    }
    if (isWholesale) {
      demandFactor += 0.12;
    }
  }

  if (product.originWilaya?.startsWith(wilayaCode)) {
    demandFactor += 0.18;
  }

  return { demandFactor, forecastMomentum };
}

export const WilayaTopProductsForecastPanel: React.FC<WilayaTopProductsForecastPanelProps> = ({
  products,
  selectedCategory,
  currency,
  onApplyProductSearch,
}) => {
  const [selectedWilaya, setSelectedWilaya] = useState<string>('16 - الجزائر العاصمة');
  const [chartView, setChartView] = useState<'ranking' | 'daily_7d'>('ranking');

  const wilayaCode = selectedWilaya.slice(0, 2);
  const wilayaName = selectedWilaya.replace(/^\d+\s*-\s*/, '');

  const catalogPool = useMemo(() => {
    const source = products.length > 0 ? products : INITIAL_PRODUCTS;
    const filtered = selectedCategory === 'all' ? source : source.filter((p) => p.category === selectedCategory);
    return filtered.length > 0 ? filtered : source;
  }, [products, selectedCategory]);

  const seasonalSnap = useMemo(() => getCurrentAlgerianSeasonalSnapshot(), []);

  const rankedProducts = useMemo<RankedWilayaProduct[]>(() => {
    const items = catalogPool.map((product) => {
      const seed = hashSeed(`${wilayaCode}:${product.id}`);
      const { demandFactor, forecastMomentum } = getRegionMultiplier(wilayaCode, product, seasonalSnap);
      const baseOrders = 28 + (seed % 54);
      const ordersLast7Days = Math.round(baseOrders * demandFactor);
      const momentumJitter = 1 + ((seed % 9) - 2) * 0.012;
      const predictedNext7Days = Math.max(
        ordersLast7Days + 3,
        Math.round(ordersLast7Days * forecastMomentum * momentumJitter)
      );
      const growthPct = Math.round(((predictedNext7Days - ordersLast7Days) / Math.max(1, ordersLast7Days)) * 100);
      const confidencePct = 86 + (seed % 11);

      return {
        product,
        shortName: getShortProductLabel(product.name),
        ordersLast7Days,
        predictedNext7Days,
        growthPct,
        confidencePct,
        saleLabel: product.saleType === 'wholesale' ? 'جملة' : 'تجزئة',
      };
    });

    return items.sort((a, b) => b.ordersLast7Days - a.ordersLast7Days).slice(0, 5);
  }, [catalogPool, wilayaCode, seasonalSnap]);

  const daily7dSeries = useMemo(() => {
    const arabicDays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const today = new Date();
    const topThree = rankedProducts.slice(0, 3);
    const weights = [0.11, 0.13, 0.14, 0.15, 0.16, 0.14, 0.17];

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getTime() - (6 - i) * 24 * 60 * 60 * 1000);
      const dayLabel = i === 6 ? `${arabicDays[d.getDay()]} (اليوم)` : `${arabicDays[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
      const shortDay = `${d.getDate()}/${d.getMonth() + 1}`;

      const point: Record<string, string | number> = {
        dayLabel,
        shortDay,
      };

      topThree.forEach((item, idx) => {
        const variance = 0.88 + ((hashSeed(`${wilayaCode}:${item.product.id}:${i}`) % 25) / 100);
        point[`p${idx + 1}`] = Math.max(2, Math.round(item.ordersLast7Days * weights[i] * variance));
      });

      return point;
    });
  }, [rankedProducts, wilayaCode]);

  const totals = useMemo(() => {
    const total7d = rankedProducts.reduce((sum, item) => sum + item.ordersLast7Days, 0);
    const totalPredicted = rankedProducts.reduce((sum, item) => sum + item.predictedNext7Days, 0);
    const avgGrowthPct = total7d > 0 ? Math.round(((totalPredicted - total7d) / total7d) * 100) : 0;
    return {
      topProduct: rankedProducts[0] || null,
      total7d,
      totalPredicted,
      avgGrowthPct,
    };
  }, [rankedProducts]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header & Wilaya Selection Controls */}
      <div className="bg-stone-850/80 rounded-2xl p-5 sm:p-6 border border-stone-750 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400 mb-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>نموذج التنبؤ الجهوي البسيط</span>
              <span aria-hidden="true">·</span>
              <span>ولاية {wilayaName} ({wilayaCode})</span>
              <span aria-hidden="true">·</span>
              <span>آخر 7 أيام وتوقعات الأسبوع القادم</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              أكثر المنتجات طلباً في كل ولاية خلال الـ 7 أيام الماضية
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Full 58-Wilaya Selector */}
            <label className="sr-only" htmlFor="predictor-wilaya-select">
              اختر الولاية
            </label>
            <select
              id="predictor-wilaya-select"
              value={selectedWilaya}
              onChange={(e) => setSelectedWilaya(e.target.value)}
              className="bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>

            {/* Interactive Chart Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-stone-900 border border-stone-700 rounded-xl">
              <button
                type="button"
                onClick={() => setChartView('ranking')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  chartView === 'ranking'
                    ? 'bg-emerald-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                ترتيب المنتجات (7 أيام)
              </button>
              <button
                type="button"
                onClick={() => setChartView('daily_7d')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  chartView === 'daily_7d'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                التدفق اليومي (7 أيام)
              </button>
            </div>
          </div>
        </div>

        {/* Quick Wilaya Hub Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-stone-400 ml-1">أقطاب تجارية سريعة:</span>
          {FEATURED_WILAYAS.map((w) => {
            const active = selectedWilaya === w;
            return (
              <button
                key={w}
                type="button"
                onClick={() => setSelectedWilaya(w)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-stone-900/70 text-stone-300 border border-stone-800 hover:text-white hover:border-stone-700'
                }`}
              >
                {w.replace(/^\d+\s*-\s*/, '')}
              </button>
            );
          })}
        </div>

        {/* Summary KPI Strip (Zero-pill clean editorial layout) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 py-4 border-y border-stone-800">
          <div>
            <p className="text-xs font-semibold text-stone-400 mb-1">
              المنتج الأول طلباً في {wilayaName} (7 أيام)
            </p>
            <p className="text-sm sm:text-base font-extrabold text-white truncate">
              {totals.topProduct ? totals.topProduct.product.name : 'لا توجد بيانات'}
            </p>
            {totals.topProduct && (
              <p className="text-xs text-emerald-400 font-semibold mt-1 tabular-nums">
                {totals.topProduct.ordersLast7Days} طلب فعلي · متوقع {totals.topProduct.predictedNext7Days} الأسبوع القادم
              </p>
            )}
          </div>

          <div className="md:border-x md:border-stone-800 md:px-5">
            <p className="text-xs font-semibold text-stone-400 mb-1">
              إجمالي طلبات أعلى 5 سلع في الولاية
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-400 tabular-nums">
                {totals.total7d.toLocaleString('ar-DZ')}
              </span>
              <span className="text-xs text-stone-300 font-semibold">طلب خلال 7 أيام</span>
            </div>
            <p className="text-xs text-stone-400 mt-1 tabular-nums">
              توقع الأسبوع القادم: {totals.totalPredicted.toLocaleString('ar-DZ')} طلب
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-stone-400 mb-1">
              نمو الطلب المتوقع في الولاية
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-400 tabular-nums" dir="ltr">
                +{totals.avgGrowthPct}%
              </span>
              <span className="text-xs text-stone-300 font-semibold inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                <span>اتجاه صاعد</span>
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-1">
              مبني على وتيرة التجهيز والمقاسات في ولاية {wilayaName}
            </p>
          </div>
        </div>

        {/* Interactive Recharts Visualization */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-stone-400">
            {chartView === 'ranking' ? (
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2 text-stone-200 font-semibold">
                  <span className="w-3 h-2.5 rounded-sm bg-emerald-500 inline-block" aria-hidden="true" />
                  <span>طلبات آخر 7 أيام (فعلي)</span>
                </span>
                <span className="inline-flex items-center gap-2 text-stone-200 font-semibold">
                  <span className="w-3 h-2.5 rounded-sm bg-amber-500 inline-block" aria-hidden="true" />
                  <span>الطلب المتوقع للأسبوع القادم</span>
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                {rankedProducts.slice(0, 3).map((item, idx) => (
                  <span key={item.product.id} className="inline-flex items-center gap-2 text-stone-200 font-semibold">
                    <span
                      className="w-3 h-0.5 inline-block"
                      style={{
                        backgroundColor: idx === 0 ? '#10b981' : idx === 1 ? '#f59e0b' : '#38bdf8',
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate max-w-[160px]">{item.shortName}</span>
                  </span>
                ))}
              </div>
            )}
            <span className="text-[11px] text-stone-400">
              مرّر المؤشر على الأعمدة أو النقاط لقراءة التفاصيل
            </span>
          </div>

          <div className="w-full h-[270px] sm:h-[290px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              {chartView === 'ranking' ? (
                <BarChart
                  data={rankedProducts}
                  margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#292524" vertical={false} />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fill: '#d6d3d1', fontSize: 10 }}
                    axisLine={{ stroke: '#44403c' }}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fill: '#a8a29e', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0]?.payload as RankedWilayaProduct | undefined;
                      if (!pt) return null;
                      return (
                        <div
                          dir="rtl"
                          className="bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1.5 min-w-[220px]"
                        >
                          <div className="font-bold text-white border-b border-stone-800 pb-1">
                            {pt.product.name}
                          </div>
                          <div className="flex items-center justify-between gap-4 tabular-nums">
                            <span className="text-emerald-300">طلبات آخر 7 أيام</span>
                            <span className="font-bold text-emerald-400">{pt.ordersLast7Days} طلب</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 tabular-nums">
                            <span className="text-amber-300">التوقع للأسبوع القادم</span>
                            <span className="font-bold text-amber-400">{pt.predictedNext7Days} طلب (+{pt.growthPct}%)</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-[11px] text-stone-400 pt-1 border-t border-stone-800">
                            <span>دقة التنبؤ: {pt.confidencePct}%</span>
                            <span>{pt.saleLabel}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="ordersLast7Days"
                    name="طلبات آخر 7 أيام"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                    barSize={22}
                  />
                  <Bar
                    dataKey="predictedNext7Days"
                    name="الطلب المتوقع"
                    fill="#f59e0b"
                    fillOpacity={0.85}
                    radius={[4, 4, 0, 0]}
                    barSize={22}
                  />
                </BarChart>
              ) : (
                <AreaChart
                  data={daily7dSeries}
                  margin={{ top: 10, right: 12, left: -12, bottom: 8 }}
                >
                  <defs>
                    <linearGradient id="wilayaTop1Fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="wilayaTop2Fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#292524" vertical={false} />
                  <XAxis
                    dataKey="shortDay"
                    tick={{ fill: '#d6d3d1', fontSize: 11 }}
                    axisLine={{ stroke: '#44403c' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#a8a29e', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0]?.payload as Record<string, string | number>;
                      return (
                        <div
                          dir="rtl"
                          className="bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1.5 min-w-[220px]"
                        >
                          <div className="font-bold text-white border-b border-stone-800 pb-1">
                            {String(pt.dayLabel || '')} · {wilayaName}
                          </div>
                          {rankedProducts.slice(0, 3).map((item, idx) => (
                            <div key={item.product.id} className="flex items-center justify-between gap-3 tabular-nums">
                              <span className="text-stone-300 truncate max-w-[140px]">{item.shortName}</span>
                              <span
                                className="font-bold"
                                style={{ color: idx === 0 ? '#34d399' : idx === 1 ? '#fbbf24' : '#38bdf8' }}
                              >
                                {pt[`p${idx + 1}`]} طلب
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  {rankedProducts[0] && (
                    <Area
                      type="monotone"
                      dataKey="p1"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#wilayaTop1Fill)"
                    />
                  )}
                  {rankedProducts[1] && (
                    <Area
                      type="monotone"
                      dataKey="p2"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fill="url(#wilayaTop2Fill)"
                    />
                  )}
                  {rankedProducts[2] && (
                    <Area
                      type="monotone"
                      dataKey="p3"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      fillOpacity={0}
                    />
                  )}
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ranked Top 5 Table with Direct Catalog Action */}
        <div className="pt-4 border-t border-stone-800 space-y-2">
          <h4 className="text-xs font-bold text-stone-300">
            تفاصيل أكثر 5 منتجات طلباً في ولاية {wilayaName} (آخر 7 أيام):
          </h4>
          <div className="divide-y divide-stone-800/80">
            {rankedProducts.map((item, idx) => {
              const displayPrice =
                item.product.saleType === 'wholesale'
                  ? item.product.wholesalePriceDZD || item.product.retailPriceDZD
                  : item.product.retailPriceDZD;
              return (
                <div
                  key={item.product.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="font-mono font-bold text-stone-500 w-5 text-center shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{item.product.name}</p>
                      <p className="text-[11px] text-stone-400">
                        {item.product.categoryLabel} · {item.saleLabel} ·{' '}
                        <span className="tabular-nums">
                          {formatCurrencyPrice(displayPrice, currency).formatted}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0 tabular-nums">
                    <div className="text-left">
                      <span className="text-[10px] text-stone-400 block">آخر 7 أيام</span>
                      <span className="font-bold text-emerald-400">{item.ordersLast7Days} طلب</span>
                    </div>
                    <div className="text-left">
                      <span className="text-[10px] text-stone-400 block">التوقع القادم</span>
                      <span className="font-bold text-amber-400">
                        {item.predictedNext7Days} (+{item.growthPct}%)
                      </span>
                    </div>
                    {onApplyProductSearch && (
                      <button
                        type="button"
                        onClick={() => onApplyProductSearch(item.product.name)}
                        className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 hover:text-white rounded-lg text-[11px] font-bold transition-colors inline-flex items-center gap-1"
                      >
                        <span>بحث في الكتالوج</span>
                        <ArrowUpLeft className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
