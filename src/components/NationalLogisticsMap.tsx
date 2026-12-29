import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import {
  MapPin,
  Package,
  Search,
  RotateCcw,
  Truck,
  ArrowUpRight,
  Compass,
  Lock,
  Unlock,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  DeliveryStage,
  LiveOrderProgressState,
  Order,
} from '../types';
import { ALGERIA_WILAYA_NODES, WilayaNode } from './LogisticsFlowVisualization';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { WsConnectionStatus } from '../hooks/useRealTimeNotificationEngine';

interface NationalLogisticsMapProps {
  orders: Order[];
  liveOrderStates?: Record<string, LiveOrderProgressState>;
  selectedOrderId?: string;
  currency?: AllowedCurrency;
  wsStatus?: WsConnectionStatus;
  onSelectOrder?: (orderId: string) => void;
  onSelectWilaya?: (wilayaCode: string, wilayaFullName: string) => void;
  onQuickAdvanceStage?: (order: Order, nextStage: DeliveryStage) => Promise<void> | void;
}

type OrderScopeFilter = 'active_only' | 'all_orders';
type SaleTypeFilter = 'all' | 'wholesale' | 'retail';
type LocationBasis = 'destination' | 'current_position';
type RegionFilter = 'all' | WilayaNode['region'];

interface ResolvedOrderItem {
  order: Order;
  deliveryStage: DeliveryStage;
  deliveryPct: number;
  escrowStatus: Order['escrowStatus'];
  escrowPct: number;
  overallPct: number;
  isActive: boolean;
  wilayaCode: string;
  courierCompany: string;
}

interface WilayaCommercialStats {
  node: WilayaNode;
  orders: ResolvedOrderItem[];
  activeCount: number;
  totalCount: number;
  activeVolumeDZD: number;
  totalVolumeDZD: number;
  totalPlatformFeeDZD: number;
  totalVendorPayoutDZD: number;
  wholesaleCount: number;
  retailCount: number;
  avgOverallPct: number;
  avgDeliveryPct: number;
  dominantCourier: string;
  stageCounts: Record<DeliveryStage, number>;
  escrowCounts: Record<Order['escrowStatus'], number>;
}

const ALGERIA_BORDER_POLYGON: [number, number][] = [
  [142, 165],
  [190, 128],
  [235, 108],
  [350, 102],
  [440, 76],
  [545, 84],
  [625, 82],
  [675, 82],
  [718, 92],
  [726, 138],
  [716, 195],
  [668, 255],
  [655, 315],
  [690, 405],
  [708, 488],
  [678, 508],
  [585, 516],
  [522, 532],
  [455, 515],
  [320, 526],
  [242, 526],
  [185, 485],
  [62, 422],
  [55, 392],
  [142, 345],
  [162, 270],
  [155, 222],
];

const ALGERIA_BORDER_PATH =
  ALGERIA_BORDER_POLYGON.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ') + ' Z';

const REGION_META: Record<RegionFilter, { label: string }> = {
  all: { label: 'كل التراب الوطني (58)' },
  north: { label: 'الشريط الساحلي والشمال' },
  high_plateaus: { label: 'الهضاب العليا' },
  sahara: { label: 'بوابة الصحراء والواحات' },
  south: { label: 'الجنوب الكبير' },
};

const STAGE_LABEL_AR: Record<DeliveryStage, string> = {
  linked: 'تم الربط',
  processing: 'قيد التجهيز',
  shipped: 'في الشحن',
  delivered: 'تم التسليم',
};

const STAGE_PCT: Record<DeliveryStage, number> = {
  linked: 25,
  processing: 50,
  shipped: 75,
  delivered: 100,
};

const ESCROW_PCT: Record<Order['escrowStatus'], number> = {
  locked: 55,
  under_neutral_review: 65,
  released_to_seller: 100,
  refunded_to_buyer: 100,
};

const NEXT_STAGE_MAP: Partial<Record<DeliveryStage, { next: DeliveryStage; label: string }>> = {
  linked: { next: 'processing', label: 'نقل للتجهيز' },
  processing: { next: 'shipped', label: 'تأكيد الشحن' },
  shipped: { next: 'delivered', label: 'تأكيد التسليم' },
};

function inferStageFromOrder(ord: Order): DeliveryStage {
  if (ord.status === 'delivered_inspected' || ord.status === 'settled') return 'delivered';
  if (ord.status === 'in_transit' || ord.status === 'out_for_delivery') return 'shipped';
  if (ord.status === 'preparing' || ord.status === 'escrow_held') return 'processing';
  return 'linked';
}

function extractWilayaCode(raw: string | undefined, fallback = '16'): string {
  const match = String(raw || '').match(/(\d{2})/);
  if (match && ALGERIA_WILAYA_NODES[match[1]]) return match[1];
  return fallback;
}

function resolveCurrentCheckpointWilaya(
  order: Order,
  wsState?: LiveOrderProgressState
): string {
  if (wsState?.routeCheckpoints && wsState.routeCheckpoints.length > 0) {
    const idx =
      typeof wsState.currentCheckpointIndex === 'number'
        ? Math.min(wsState.routeCheckpoints.length - 1, Math.max(0, wsState.currentCheckpointIndex))
        : 0;
    const cpCode = wsState.routeCheckpoints[idx]?.wilayaCode;
    if (cpCode && ALGERIA_WILAYA_NODES[cpCode]) return cpCode;
  }
  if (wsState?.currentCheckpointWilaya) {
    const code = extractWilayaCode(wsState.currentCheckpointWilaya, '');
    if (code && ALGERIA_WILAYA_NODES[code]) return code;
  }
  return extractWilayaCode(wsState?.destinationWilayaCode || order.shippingWilaya, '16');
}

export const NationalLogisticsMap: React.FC<NationalLogisticsMapProps> = ({
  orders,
  liveOrderStates = {},
  selectedOrderId,
  currency = 'DZD',
  wsStatus = 'connected',
  onSelectOrder,
  onSelectWilaya,
  onQuickAdvanceStage,
}) => {
  const [scopeFilter, setScopeFilter] = useState<OrderScopeFilter>('active_only');
  const [saleTypeFilter, setSaleTypeFilter] = useState<SaleTypeFilter>('all');
  const [locationBasis, setLocationBasis] = useState<LocationBasis>('destination');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [advancingId, setAdvancingId] = useState<string | null>(null);

  const allNodes = useMemo(
    () => Object.values(ALGERIA_WILAYA_NODES).sort((a, b) => Number(a.code) - Number(b.code)),
    []
  );

  // D3 Voronoi simplified wilaya cells clipped strictly inside Algeria's national border
  const voronoiCells = useMemo(() => {
    const delaunay = d3.Delaunay.from(
      allNodes,
      (d) => d.x,
      (d) => d.y
    );
    const voronoi = delaunay.voronoi([40, 60, 745, 540]);
    const cells: Record<string, string> = {};
    allNodes.forEach((node, idx) => {
      cells[node.code] = voronoi.renderCell(idx);
    });
    return cells;
  }, [allNodes]);

  // Resolve each order with live LogisticsTracker metrics
  const resolvedOrders: ResolvedOrderItem[] = useMemo(() => {
    return orders
      .filter((ord) => (saleTypeFilter === 'all' ? true : ord.saleType === saleTypeFilter))
      .map((ord) => {
        const wsState = liveOrderStates[ord.id];
        const deliveryStage: DeliveryStage = wsState?.deliveryStage || inferStageFromOrder(ord);
        const escrowStatus: Order['escrowStatus'] = wsState?.escrowStatus || ord.escrowStatus;
        const deliveryPct = wsState?.deliveryProgressPct ?? STAGE_PCT[deliveryStage];
        const escrowPct = wsState?.escrowProgressPct ?? ESCROW_PCT[escrowStatus] ?? 55;
        const overallPct = wsState?.overallProgressPct ?? Math.round((deliveryPct + escrowPct) / 2);

        const isActive =
          deliveryStage !== 'delivered' &&
          ord.status !== 'delivered_inspected' &&
          ord.status !== 'settled' &&
          escrowStatus !== 'refunded_to_buyer';

        const wilayaCode =
          locationBasis === 'current_position'
            ? resolveCurrentCheckpointWilaya(ord, wsState)
            : extractWilayaCode(wsState?.destinationWilayaCode || ord.shippingWilaya, '16');

        return {
          order: ord,
          deliveryStage,
          deliveryPct,
          escrowStatus,
          escrowPct,
          overallPct,
          isActive,
          wilayaCode,
          courierCompany: wsState?.courierCompany || ord.courierCompany,
        };
      });
  }, [orders, liveOrderStates, saleTypeFilter, locationBasis]);

  // Aggregate complete LogisticsTracker commercial & logistics stats per wilaya
  const wilayaStatsMap = useMemo(() => {
    const courierTallies: Record<string, Record<string, number>> = {};
    const overallSum: Record<string, number> = {};
    const deliverySum: Record<string, number> = {};
    const map: Record<string, WilayaCommercialStats> = {};

    allNodes.forEach((node) => {
      courierTallies[node.code] = {};
      overallSum[node.code] = 0;
      deliverySum[node.code] = 0;
      map[node.code] = {
        node,
        orders: [],
        activeCount: 0,
        totalCount: 0,
        activeVolumeDZD: 0,
        totalVolumeDZD: 0,
        totalPlatformFeeDZD: 0,
        totalVendorPayoutDZD: 0,
        wholesaleCount: 0,
        retailCount: 0,
        avgOverallPct: 0,
        avgDeliveryPct: 0,
        dominantCourier: '—',
        stageCounts: { linked: 0, processing: 0, shipped: 0, delivered: 0 },
        escrowCounts: {
          locked: 0,
          under_neutral_review: 0,
          released_to_seller: 0,
          refunded_to_buyer: 0,
        },
      };
    });

    resolvedOrders.forEach((item) => {
      const stats = map[item.wilayaCode];
      if (!stats) return;

      stats.totalCount += 1;
      stats.totalVolumeDZD += item.order.totalAmountDZD;
      stats.totalPlatformFeeDZD += item.order.platformFeeDZD || 0;
      stats.totalVendorPayoutDZD += item.order.vendorPayoutDZD || 0;
      if (item.order.saleType === 'wholesale') stats.wholesaleCount += 1;
      else stats.retailCount += 1;

      stats.stageCounts[item.deliveryStage] += 1;
      stats.escrowCounts[item.escrowStatus] += 1;

      overallSum[item.wilayaCode] += item.overallPct;
      deliverySum[item.wilayaCode] += item.deliveryPct;

      const courier = item.courierCompany || 'Yalidine Fast Logistics';
      courierTallies[item.wilayaCode][courier] =
        (courierTallies[item.wilayaCode][courier] || 0) + 1;

      if (item.isActive) {
        stats.activeCount += 1;
        stats.activeVolumeDZD += item.order.totalAmountDZD;
      }

      if (scopeFilter === 'all_orders' || item.isActive) {
        stats.orders.push(item);
      }
    });

    Object.keys(map).forEach((code) => {
      const stats = map[code];
      if (stats.totalCount > 0) {
        stats.avgOverallPct = Math.round(overallSum[code] / stats.totalCount);
        stats.avgDeliveryPct = Math.round(deliverySum[code] / stats.totalCount);

        let topCourier = '—';
        let maxHits = 0;
        Object.entries(courierTallies[code]).forEach(([name, hits]) => {
          if (hits > maxHits) {
            maxHits = hits;
            topCourier = name;
          }
        });
        stats.dominantCourier = topCourier;
      }
    });

    return map;
  }, [allNodes, resolvedOrders, scopeFilter]);

  const getDisplayCount = (stats: WilayaCommercialStats): number =>
    scopeFilter === 'active_only' ? stats.activeCount : stats.totalCount;

  // Global summary strip computed strictly from LogisticsTracker orders
  const nationalSummary = useMemo(() => {
    let totalActiveOrders = 0;
    let totalAllOrders = 0;
    let activeWilayasCount = 0;
    let lockedEscrowCount = 0;
    let releasedEscrowCount = 0;
    let totalActiveVolumeDZD = 0;
    let overallPctAcc = 0;

    Object.values(wilayaStatsMap).forEach((s) => {
      totalActiveOrders += s.activeCount;
      totalAllOrders += s.totalCount;
      totalActiveVolumeDZD += s.activeVolumeDZD;
      lockedEscrowCount += s.escrowCounts.locked;
      releasedEscrowCount += s.escrowCounts.released_to_seller;
      if (s.activeCount > 0) activeWilayasCount += 1;
      if (s.totalCount > 0) overallPctAcc += s.avgOverallPct * s.totalCount;
    });

    return {
      totalActiveOrders,
      totalAllOrders,
      activeWilayasCount,
      lockedEscrowCount,
      releasedEscrowCount,
      totalActiveVolumeDZD,
      nationalAvgProgressPct:
        totalAllOrders > 0 ? Math.round(overallPctAcc / totalAllOrders) : 0,
    };
  }, [wilayaStatsMap]);

  const maxDisplayedCount = useMemo(() => {
    const maxVal = d3.max(Object.values(wilayaStatsMap), (s) => getDisplayCount(s)) || 1;
    return Math.max(1, maxVal);
  }, [wilayaStatsMap, scopeFilter]);

  // D3 threshold choropleth fill scale
  const cellFillScale = useMemo(() => {
    return d3
      .scaleThreshold<number, string>()
      .domain([1, 2, 5])
      .range(['#f5f5f4', '#fde68a', '#f59e0b', '#b45309']);
  }, []);

  // D3 proportional node badge radius scale
  const badgeRadiusScale = useMemo(() => {
    return d3.scaleSqrt().domain([1, Math.max(2, maxDisplayedCount)]).range([9.5, 16]).clamp(true);
  }, [maxDisplayedCount]);

  // Ranked wilayas filtered by region & search
  const rankedWilayas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return Object.values(wilayaStatsMap)
      .filter((s) => {
        if (regionFilter !== 'all' && s.node.region !== regionFilter) return false;
        if (q) {
          const matchesText =
            s.node.name.toLowerCase().includes(q) ||
            s.node.code.includes(q) ||
            s.node.fullName.toLowerCase().includes(q);
          if (!matchesText) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = getDisplayCount(b) - getDisplayCount(a);
        if (diff !== 0) return diff;
        if (b.totalVolumeDZD !== a.totalVolumeDZD) return b.totalVolumeDZD - a.totalVolumeDZD;
        return Number(a.node.code) - Number(b.node.code);
      });
  }, [wilayaStatsMap, regionFilter, searchQuery, scopeFilter]);

  const activeRankedWilayas = useMemo(
    () => rankedWilayas.filter((s) => getDisplayCount(s) > 0),
    [rankedWilayas, scopeFilter]
  );

  // Inspected wilaya prioritizes hover -> explicit click -> highest active wilaya -> Algiers
  const inspectedCode = useMemo(() => {
    if (hoveredCode && wilayaStatsMap[hoveredCode]) return hoveredCode;
    if (selectedCode && wilayaStatsMap[selectedCode]) return selectedCode;
    if (activeRankedWilayas.length > 0) return activeRankedWilayas[0].node.code;
    return '16';
  }, [hoveredCode, selectedCode, activeRankedWilayas, wilayaStatsMap]);

  const inspectedStats = wilayaStatsMap[inspectedCode] || wilayaStatsMap['16'];
  const inspectedCount = inspectedStats ? getDisplayCount(inspectedStats) : 0;

  const hasActiveFilters =
    scopeFilter !== 'active_only' ||
    saleTypeFilter !== 'all' ||
    locationBasis !== 'destination' ||
    regionFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setScopeFilter('active_only');
    setSaleTypeFilter('all');
    setLocationBasis('destination');
    setRegionFilter('all');
    setSearchQuery('');
    setSelectedCode(null);
  };

  const handleAdvanceOrder = async (order: Order, nextStage: DeliveryStage) => {
    if (!onQuickAdvanceStage) return;
    setAdvancingId(order.id);
    try {
      await onQuickAdvanceStage(order, nextStage);
    } finally {
      setAdvancingId(null);
    }
  };

  return (
    <section
      className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6"
      dir="rtl"
      aria-label="NationalLogisticsMap - خريطة التوزيع الجغرافي للطلبات وإحصائيات الولايات"
    >
      {/* Header + National Summary Strip */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5 border-b border-stone-100 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
            <Compass className="w-4 h-4 text-amber-600" />
            <span>خريطة المراقبة الوطنية (NationalLogisticsMap)</span>
            <span aria-hidden="true">·</span>
            <span className="text-stone-700">مرتبطة بإحصائيات LogisticsTracker</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-emerald-700">
              {wsStatus === 'connected' ? 'بث متزامن' : 'وضع محلي'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-stone-950 tracking-tight">
            التوزيع الجغرافي للطلبات النشطة ومؤشرات الأداء التجاري لكل ولاية
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl leading-relaxed">
            راقب انتشار الطلبات الجارية على التراب الوطني الـ 58 ولاية، مع تفصيل فوري لحالات الضمان المالي، نسب التقدم، أحجام التداول، وشركات الشحن لكل ولاية.
          </p>
        </div>

        {/* 4-Metric National Commercial Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 shrink-0">
          <div>
            <div className="text-[11px] font-semibold text-stone-500">الطلبات النشطة</div>
            <div className="text-lg font-extrabold text-stone-950 font-mono tabular-nums">
              {nationalSummary.totalActiveOrders}
              <span className="text-xs font-semibold text-stone-400 mr-1">
                / {nationalSummary.totalAllOrders}
              </span>
            </div>
          </div>
          <div className="sm:border-r sm:border-stone-200 sm:pr-4">
            <div className="text-[11px] font-semibold text-stone-500">ولايات نشطة</div>
            <div className="text-lg font-extrabold text-amber-700 font-mono tabular-nums">
              {nationalSummary.activeWilayasCount}
              <span className="text-xs font-semibold text-stone-400 mr-1">/ 58</span>
            </div>
          </div>
          <div className="sm:border-r sm:border-stone-200 sm:pr-4">
            <div className="text-[11px] font-semibold text-stone-500">معدل التقدم العام</div>
            <div className="text-lg font-extrabold text-emerald-700 font-mono tabular-nums">
              {nationalSummary.nationalAvgProgressPct}%
            </div>
          </div>
          <div className="sm:border-r sm:border-stone-200 sm:pr-4">
            <div className="text-[11px] font-semibold text-stone-500">قيمة النشط</div>
            <div className="text-sm font-extrabold text-stone-900 font-mono tabular-nums mt-1">
              {formatCurrencyPrice(nationalSummary.totalActiveVolumeDZD, currency).formatted}
            </div>
          </div>
        </div>
      </div>

      {/* Controls & Filter Strip */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-stone-50 border border-stone-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Scope Segmented Switch */}
          <div className="inline-flex rounded-lg bg-white border border-stone-200 p-0.5">
            <button
              type="button"
              onClick={() => setScopeFilter('active_only')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                scopeFilter === 'active_only'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              الطلبات النشطة ({nationalSummary.totalActiveOrders})
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('all_orders')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                scopeFilter === 'all_orders'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              كل الطلبات ({nationalSummary.totalAllOrders})
            </button>
          </div>

          {/* Sale Type Segmented Switch */}
          <div className="inline-flex rounded-lg bg-white border border-stone-200 p-0.5">
            {[
              { id: 'all' as const, label: 'الكل' },
              { id: 'wholesale' as const, label: 'جملة' },
              { id: 'retail' as const, label: 'تجزئة' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSaleTypeFilter(item.id)}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  saleTypeFilter === item.id
                    ? 'bg-amber-600 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Geographic Basis */}
          <div className="inline-flex rounded-lg bg-white border border-stone-200 p-0.5">
            <button
              type="button"
              onClick={() => setLocationBasis('destination')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                locationBasis === 'destination'
                  ? 'bg-stone-800 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              ولاية الوجهة
            </button>
            <button
              type="button"
              onClick={() => setLocationBasis('current_position')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                locationBasis === 'current_position'
                  ? 'bg-stone-800 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              نقطة العبور الحالية
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as RegionFilter)}
            aria-label="تصفية حسب الإقليم الجغرافي"
            className="text-xs font-bold bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-800 focus:outline-none focus:border-stone-900"
          >
            {(Object.keys(REGION_META) as RegionFilter[]).map((reg) => (
              <option key={reg} value={reg}>
                {REGION_META[reg].label}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالولاية أو الرمز (31)..."
              aria-label="البحث عن ولاية بالاسم أو الرمز"
              className="w-44 sm:w-48 pr-8 pl-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Algeria Choropleth Map + LogisticsTracker Wilaya Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Algeria Map SVG */}
        <div className="lg:col-span-7 bg-stone-50 rounded-xl border border-stone-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600">
            <div className="font-bold text-stone-800 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-600" />
              <span>
                خريطة الجزائر ({scopeFilter === 'active_only' ? 'الطلبات النشطة' : 'كافة الطلبات'})
              </span>
            </div>
            <div className="flex items-center gap-3 font-medium">
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-xs bg-stone-100 border border-stone-300 inline-block" />
                <span>0</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-xs bg-[#fde68a] border border-amber-400 inline-block" />
                <span>1</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-xs bg-[#f59e0b] border border-amber-700 inline-block" />
                <span>2–4</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3 h-3 rounded-xs bg-[#b45309] border border-amber-900 inline-block" />
                <span>5+</span>
              </span>
            </div>
          </div>

          <div className="relative w-full bg-white rounded-xl border border-stone-200 overflow-hidden">
            <svg
              viewBox="40 60 710 485"
              className="w-full h-[380px] sm:h-[455px] select-none"
              role="img"
              aria-label="خريطة الجزائر التفاعلية لتوزيع الطلبات النشطة وإحصائيات الولايات"
            >
              <defs>
                <clipPath id="national-algeria-territory-clip">
                  <path d={ALGERIA_BORDER_PATH} />
                </clipPath>
              </defs>

              {/* Northern Mediterranean Coast */}
              <rect x="40" y="60" width="710" height="56" fill="#f8fafc" />
              <text x="395" y="75" textAnchor="middle" fontSize="10" fill="#94a3b8" fontWeight="600">
                البحر الأبيض المتوسط
              </text>

              {/* Clipped D3 Voronoi Wilaya Regions */}
              <g clipPath="url(#national-algeria-territory-clip)">
                {allNodes.map((node) => {
                  const stats = wilayaStatsMap[node.code];
                  const count = stats ? getDisplayCount(stats) : 0;
                  const inRegion = regionFilter === 'all' || node.region === regionFilter;
                  const matchesSearch =
                    !searchQuery.trim() ||
                    node.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
                    node.code.includes(searchQuery.trim());
                  const isDimmed = !inRegion || !matchesSearch;
                  const isHovered = hoveredCode === node.code;
                  const isSelected = selectedCode === node.code;

                  const fillColor =
                    count > 0
                      ? cellFillScale(count)
                      : isSelected
                      ? '#e7e5e4'
                      : isHovered
                      ? '#f5f5f4'
                      : '#fafaf9';

                  return (
                    <path
                      key={`cell-${node.code}`}
                      d={voronoiCells[node.code] || ''}
                      fill={fillColor}
                      fillOpacity={isDimmed ? 0.35 : 0.96}
                      stroke={isSelected ? '#1c1917' : isHovered ? '#78716c' : '#d6d3d1'}
                      strokeWidth={isSelected ? 1.8 : isHovered ? 1.2 : 0.65}
                      className="cursor-pointer transition-colors duration-150"
                      onMouseEnter={() => setHoveredCode(node.code)}
                      onMouseLeave={() => setHoveredCode(null)}
                      onClick={() => {
                        setSelectedCode(node.code);
                        if (onSelectWilaya) onSelectWilaya(node.code, node.fullName);
                      }}
                    >
                      <title>
                        {`${node.fullName}: ${count} ${
                          scopeFilter === 'active_only' ? 'طلب نشط' : 'طلب'
                        } | التقدم: ${stats?.avgOverallPct || 0}%`}
                      </title>
                    </path>
                  );
                })}
              </g>

              {/* Outer Border */}
              <path
                d={ALGERIA_BORDER_PATH}
                fill="none"
                stroke="#78716c"
                strokeWidth="1.5"
                strokeLinejoin="round"
                className="pointer-events-none"
              />

              {/* Wilaya Nodes & Numeric Badges */}
              <g>
                {allNodes.map((node) => {
                  const stats = wilayaStatsMap[node.code];
                  const count = stats ? getDisplayCount(stats) : 0;
                  const inRegion = regionFilter === 'all' || node.region === regionFilter;
                  const isHovered = hoveredCode === node.code;
                  const isSelected = selectedCode === node.code;
                  const hasCount = count > 0;
                  const radius = hasCount ? badgeRadiusScale(count) : node.isMajorHub ? 3.2 : 2;

                  if (!inRegion && !hasCount && !isSelected) {
                    return (
                      <circle
                        key={`pt-${node.code}`}
                        cx={node.x}
                        cy={node.y}
                        r={1.5}
                        fill="#d6d3d1"
                        className="pointer-events-none"
                      />
                    );
                  }

                  return (
                    <g
                      key={`pt-${node.code}`}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredCode(node.code)}
                      onMouseLeave={() => setHoveredCode(null)}
                      onClick={() => {
                        setSelectedCode(node.code);
                        if (onSelectWilaya) onSelectWilaya(node.code, node.fullName);
                      }}
                    >
                      {hasCount ? (
                        <>
                          <circle
                            r={radius}
                            fill={isSelected ? '#1c1917' : '#b45309'}
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <text
                            y={3.5}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize={count >= 10 ? '9.5' : '10.5'}
                            fontWeight="800"
                            className="font-mono tabular-nums pointer-events-none"
                          >
                            {count}
                          </text>
                          <text
                            y={node.y < 110 ? -radius - 4 : radius + 11}
                            textAnchor="middle"
                            fill="#1c1917"
                            fontSize="9.5"
                            fontWeight="800"
                            className="pointer-events-none"
                            style={{ paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 3 }}
                          >
                            {node.name}
                          </text>
                        </>
                      ) : (
                        <>
                          <circle
                            r={isHovered || isSelected ? 4.5 : radius}
                            fill={isSelected ? '#1c1917' : isHovered ? '#d97706' : '#a8a29e'}
                            stroke="#ffffff"
                            strokeWidth={isHovered || isSelected ? 1.5 : 0.75}
                          />
                          {(node.isMajorHub || isHovered || isSelected) && (
                            <text
                              y={node.y < 110 ? -7 : 10}
                              textAnchor="middle"
                              fill={isSelected || isHovered ? '#1c1917' : '#78716c'}
                              fontSize={isHovered || isSelected ? '9.5' : '8'}
                              fontWeight={isHovered || isSelected ? '700' : '500'}
                              className="pointer-events-none"
                              style={{ paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 2.5 }}
                            >
                              {node.name}
                            </text>
                          )}
                        </>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Bottom Map Live Readout */}
            <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-stone-800">
                <span className="font-mono tabular-nums font-extrabold text-stone-950">
                  {inspectedStats.node.code}
                </span>
                <span aria-hidden="true" className="text-stone-400">·</span>
                <span className="font-bold">{inspectedStats.node.name}</span>
                <span aria-hidden="true" className="text-stone-400">·</span>
                <span className="text-stone-500">{REGION_META[inspectedStats.node.region].label}</span>
              </div>
              <div className="flex items-center gap-3 font-mono tabular-nums text-xs">
                <span className="text-stone-600">
                  تقدم اللوجستيك: <strong className="text-stone-900">{inspectedStats.avgOverallPct}%</strong>
                </span>
                <span className="font-bold text-amber-800">
                  {inspectedCount} {scopeFilter === 'active_only' ? 'طلب نشط' : 'طلب إجمالي'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Integrated LogisticsTracker Wilaya Commercial Monitor & Ranking */}
        <div className="lg:col-span-5 space-y-4">
          {/* Wilaya LogisticsTracker Commercial Telemetry Card */}
          <div className="bg-stone-50 rounded-xl border border-stone-200 p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-stone-500">
                  مراقبة الولاية وإحصائيات LogisticsTracker
                </div>
                <h3 className="text-base font-extrabold text-stone-950 mt-0.5">
                  {inspectedStats.node.fullName}
                </h3>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  {REGION_META[inspectedStats.node.region].label}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">
                    {inspectedStats.activeCount} نشط / {inspectedStats.totalCount} إجمالي
                  </span>
                  {inspectedStats.dominantCourier !== '—' && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-stone-700 font-semibold">
                        الناقل: {inspectedStats.dominantCourier}
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="text-left bg-white border border-stone-200 rounded-lg px-3 py-1.5 shrink-0">
                <div className="text-[10px] text-stone-500 font-semibold">
                  {scopeFilter === 'active_only' ? 'الطلبات النشطة' : 'كافة الطلبات'}
                </div>
                <div className="text-lg font-extrabold font-mono tabular-nums text-stone-950">
                  {inspectedCount}
                </div>
              </div>
            </div>

            {/* LogisticsTracker Wilaya Financial & Sync Progress Row */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-white border border-stone-200 rounded-lg p-2.5">
                <div className="text-[10px] text-stone-500 font-semibold flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span>مزامنة التقدم</span>
                </div>
                <div className="font-mono tabular-nums font-extrabold text-stone-950 mt-0.5">
                  {inspectedStats.avgOverallPct}%
                </div>
                <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                    style={{ width: `${inspectedStats.avgOverallPct}%` }}
                  />
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-lg p-2.5">
                <div className="text-[10px] text-stone-500 font-semibold">حجم التداول بالولاية</div>
                <div className="font-mono tabular-nums font-extrabold text-stone-950 mt-0.5 truncate">
                  {formatCurrencyPrice(inspectedStats.totalVolumeDZD, currency).formatted}
                </div>
                <div className="text-[10px] text-stone-500 mt-1 font-mono tabular-nums">
                  {inspectedStats.wholesaleCount} جملة · {inspectedStats.retailCount} تجزئة
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-lg p-2.5">
                <div className="text-[10px] text-stone-500 font-semibold">حالة الضمان المالي</div>
                <div className="flex items-center gap-2 mt-1 text-[11px] font-mono tabular-nums">
                  <span className="inline-flex items-center gap-0.5 text-amber-800 font-bold" title="محجوز بالضمان">
                    <Lock className="w-3 h-3" />
                    {inspectedStats.escrowCounts.locked}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-indigo-700 font-bold" title="قيد المراجعة">
                    <Scale className="w-3 h-3" />
                    {inspectedStats.escrowCounts.under_neutral_review}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold" title="محرر للتاجر">
                    <Unlock className="w-3 h-3" />
                    {inspectedStats.escrowCounts.released_to_seller}
                  </span>
                </div>
                <div className="text-[10px] text-stone-500 mt-1 truncate">
                  عمولة: {formatCurrencyPrice(inspectedStats.totalPlatformFeeDZD, currency).formatted}
                </div>
              </div>
            </div>

            {/* Stage Counts Bar */}
            <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
              {(['linked', 'processing', 'shipped', 'delivered'] as DeliveryStage[]).map((st) => (
                <div
                  key={st}
                  className="bg-white border border-stone-200 rounded-lg py-1.5 px-1"
                >
                  <div className="text-[10px] text-stone-500 truncate">{STAGE_LABEL_AR[st]}</div>
                  <div className="font-mono tabular-nums font-extrabold text-stone-900">
                    {inspectedStats.stageCounts[st]}
                  </div>
                </div>
              ))}
            </div>

            {/* Orders list inside selected wilaya */}
            {inspectedStats.orders.length > 0 ? (
              <div className="space-y-2 max-h-48 overflow-y-auto pl-0.5">
                {inspectedStats.orders.map((item) => {
                  const isCurrentSelected = selectedOrderId === item.order.id;
                  const nextTransition = NEXT_STAGE_MAP[item.deliveryStage];
                  const isAdvancing = advancingId === item.order.id;
                  return (
                    <div
                      key={item.order.id}
                      className={`w-full rounded-lg border p-2.5 transition-colors flex items-center justify-between gap-2 ${
                        isCurrentSelected
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-900 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectOrder && onSelectOrder(item.order.id)}
                        className="min-w-0 flex-1 text-right space-y-0.5"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold flex-wrap">
                          <span className="font-mono tabular-nums">{item.order.id}</span>
                          <span aria-hidden="true">·</span>
                          <span className={isCurrentSelected ? 'text-amber-300' : 'text-amber-700'}>
                            {STAGE_LABEL_AR[item.deliveryStage]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[10px] opacity-80">
                            {item.overallPct}%
                          </span>
                        </div>
                        <div
                          className={`text-[11px] truncate ${
                            isCurrentSelected ? 'text-stone-300' : 'text-stone-500'
                          }`}
                        >
                          {item.order.productName}
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {nextTransition && onQuickAdvanceStage && (
                          <button
                            type="button"
                            disabled={isAdvancing}
                            onClick={() => void handleAdvanceOrder(item.order, nextTransition.next)}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors whitespace-nowrap ${
                              isCurrentSelected
                                ? 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                                : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                            }`}
                          >
                            {isAdvancing ? 'جارٍ...' : nextTransition.label}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectOrder && onSelectOrder(item.order.id)}
                          aria-label={`عرض تفاصيل الطلب ${item.order.id}`}
                          className="p-1 rounded-md opacity-75 hover:opacity-100"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white border border-stone-200 rounded-lg p-3 text-xs text-stone-500 flex items-center gap-2">
                <Package className="w-4 h-4 text-stone-400 shrink-0" />
                <span>لا توجد طلبات مطابقة في هذه الولاية ضمن الفلتر المحدد حالياً.</span>
              </div>
            )}
          </div>

          {/* Ranked Wilayas Commercial Comparison List */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between text-xs">
              <span className="font-extrabold text-stone-900 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-amber-600" />
                <span>ترتيب الولايات وإحصائيات النشاط التجاري</span>
              </span>
              <span className="font-mono tabular-nums text-stone-500">
                {activeRankedWilayas.length} ولاية نشطة
              </span>
            </div>

            {rankedWilayas.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-stone-600">
                  لا توجد ولايات مطابقة لمعايير البحث أو الإقليم المختار.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-amber-700 hover:underline"
                >
                  إعادة ضبط الفلاتر
                </button>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 max-h-[235px] overflow-y-auto">
                {rankedWilayas.map((stats) => {
                  const count = getDisplayCount(stats);
                  const ratioPct = Math.round((count / maxDisplayedCount) * 100);
                  const isSelected = inspectedCode === stats.node.code;
                  return (
                    <button
                      key={`rank-${stats.node.code}`}
                      type="button"
                      onMouseEnter={() => setHoveredCode(stats.node.code)}
                      onMouseLeave={() => setHoveredCode(null)}
                      onClick={() => {
                        setSelectedCode(stats.node.code);
                        if (onSelectWilaya) onSelectWilaya(stats.node.code, stats.node.fullName);
                      }}
                      className={`w-full px-4 py-2.5 text-right flex items-center justify-between gap-3 transition-colors ${
                        isSelected ? 'bg-amber-50/70' : 'hover:bg-stone-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-stone-900 truncate">
                            <span className="font-mono tabular-nums text-stone-500 ml-1.5">
                              {stats.node.code}
                            </span>
                            {stats.node.name}
                          </span>
                          <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                            {stats.totalCount > 0 && (
                              <span className="text-[10px] text-emerald-700 font-semibold">
                                {stats.avgOverallPct}%
                              </span>
                            )}
                            <span className="font-extrabold text-stone-950">{count}</span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              count > 0 ? 'bg-amber-600' : 'bg-stone-200'
                            }`}
                            style={{ width: `${count > 0 ? Math.max(8, ratioPct) : 0}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
