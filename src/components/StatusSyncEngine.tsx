import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Navigation,
  CheckCircle2,
  Truck,
  Wifi,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowRightLeft,
  Clock,
  ShieldCheck,
  ChevronLeft
} from 'lucide-react';
import {
  DeliveryStage,
  LiveOrderProgressState,
  Order,
  TransitCheckpoint,
} from '../types';
import { ALGERIA_WILAYA_NODES, WilayaNode } from './LogisticsFlowVisualization';
import { WsConnectionStatus } from '../hooks/useRealTimeNotificationEngine';

interface StatusSyncEngineProps {
  orders: Order[];
  selectedOrder?: Order;
  onSelectOrder: (orderId: string) => void;
  liveOrderStates: Record<string, LiveOrderProgressState>;
  wsStatus?: WsConnectionStatus;
  connectedClientsCount?: number;
  onSyncCheckpoint?: (params: {
    orderId: string;
    checkpointIndex: number;
    originWilayaCode?: string;
    destinationWilayaCode?: string;
    trackingCode?: string;
    courierCompany?: string;
    orderSummary?: {
      totalAmountDZD: number;
      saleType: Order['saleType'];
      commissionPercentage: number;
      productName: string;
    };
  }) => Promise<{ ok: boolean; orderState?: LiveOrderProgressState }>;
}

const STAGE_BY_IDX: DeliveryStage[] = ['linked', 'processing', 'shipped', 'delivered'];

function extractWilayaCode(raw: string | undefined, fallback: string): string {
  const m = String(raw || '').match(/(\d{2})/);
  if (m && ALGERIA_WILAYA_NODES[m[1]]) return m[1];
  return fallback;
}

function deriveOriginFromOrder(order?: Order): string {
  if (!order) return '19';
  const name = order.productName || '';
  if (name.includes('فستان') || name.includes('كراكو') || name.includes('حريري')) return '16';
  if (name.includes('أطفال') || name.includes('بيجامات')) return '34';
  if (name.includes('تريكو') || name.includes('صوف')) return '04';
  if (name.includes('كتان') || name.includes('تقليدي')) return '13';
  return '19';
}

function deriveIntermediateCodes(originCode: string, destCode: string): [string, string] {
  const key = `${originCode}->${destCode}`;
  const presets: Record<string, [string, string]> = {
    '19->16': ['34', '10'],
    '19->31': ['10', '44'],
    '19->25': ['43', '25'],
    '19->30': ['07', '55'],
    '19->11': ['28', '47'],
    '16->31': ['09', '02'],
    '16->25': ['10', '19'],
    '16->08': ['26', '17'],
    '31->16': ['48', '02'],
    '34->17': ['28', '17'],
  };
  if (presets[key]) return presets[key];

  const dNum = Number(destCode) || 16;
  if (dNum >= 49 || dNum === 11 || dNum === 1 || dNum === 33 || dNum === 37) return ['17', '47'];
  if (dNum === 8 || dNum === 45 || dNum === 32) return ['14', '20'];
  if (dNum === 23 || dNum === 36 || dNum === 24 || dNum === 41 || dNum === 12) return ['19', '25'];
  if (dNum > 20) return ['10', '44'];
  return ['34', '09'];
}

function buildFallbackCheckpoints(
  order: Order,
  originCode: string,
  destCode: string,
  currentIdx: number
): TransitCheckpoint[] {
  const [mid1, mid2] = deriveIntermediateCodes(originCode, destCode);
  const codes = [originCode, mid1, mid2, destCode];
  const hubLabels = [
    'نقطة الانطلاق والربط (تثبيت المقاسات cm)',
    'نقطة عبور الفرز الجهوي والـ BaridiMob',
    'محور العبور عبر الطريق السريع الوطني',
    'نقطة التسليم والمعاينة الحضورية (المادة 24)',
  ];

  return codes.map((code, idx) => {
    const node = ALGERIA_WILAYA_NODES[code] || ALGERIA_WILAYA_NODES['16'];
    return {
      checkpointId: `${order.id}-CP-${idx + 1}`,
      index: idx,
      wilayaCode: node.code,
      wilayaName: node.fullName,
      hubName: hubLabels[idx],
      deliveryStage: STAGE_BY_IDX[idx],
      status:
        idx < currentIdx
          ? 'completed'
          : idx === currentIdx
          ? currentIdx === 3
            ? 'completed'
            : 'current'
          : 'upcoming',
    };
  });
}

function computeApproxDistanceKm(checkpoints: TransitCheckpoint[]): number {
  if (checkpoints.length < 2) return 0;
  let totalPx = 0;
  for (let i = 0; i < checkpoints.length - 1; i++) {
    const a = ALGERIA_WILAYA_NODES[checkpoints[i].wilayaCode];
    const b = ALGERIA_WILAYA_NODES[checkpoints[i + 1].wilayaCode];
    if (a && b) {
      totalPx += Math.hypot(b.x - a.x, b.y - a.y);
    }
  }
  return Math.max(45, Math.round(totalPx * 3.1));
}

export const StatusSyncEngine: React.FC<StatusSyncEngineProps> = ({
  orders,
  selectedOrder,
  onSelectOrder,
  liveOrderStates,
  wsStatus = 'connected',
  connectedClientsCount = 1,
  onSyncCheckpoint,
}) => {
  const activeOrder = selectedOrder || orders[0];
  const allWilayas = useMemo(
    () => Object.values(ALGERIA_WILAYA_NODES).sort((a, b) => Number(a.code) - Number(b.code)),
    []
  );

  const [regionFilter, setRegionFilter] = useState<'all' | WilayaNode['region']>('all');
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [hoveredWilaya, setHoveredWilaya] = useState<WilayaNode | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncBanner, setLastSyncBanner] = useState<string | null>(null);
  const [customOriginCode, setCustomOriginCode] = useState<string>(() => deriveOriginFromOrder(activeOrder));
  const [customDestCode, setCustomDestCode] = useState<string>(() =>
    extractWilayaCode(activeOrder?.shippingWilaya, '16')
  );

  useEffect(() => {
    if (!activeOrder) return;
    const live = liveOrderStates[activeOrder.id];
    setCustomOriginCode(live?.originWilayaCode || deriveOriginFromOrder(activeOrder));
    setCustomDestCode(live?.destinationWilayaCode || extractWilayaCode(activeOrder.shippingWilaya, '16'));
  }, [activeOrder?.id]);

  useEffect(() => {
    const onCheckpointWs = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      const cp = detail?.checkpoint;
      if (cp?.wilayaName) {
        setLastSyncBanner(`تمت مزامنة العبور فورياً عبر WebSocket: ${cp.wilayaName}`);
      }
    };
    window.addEventListener('dz_status_sync_checkpoint', onCheckpointWs);
    return () => window.removeEventListener('dz_status_sync_checkpoint', onCheckpointWs);
  }, []);

  if (!activeOrder) return null;

  const liveState = liveOrderStates[activeOrder.id];
  const fallbackIdx =
    activeOrder.status === 'delivered_inspected' || activeOrder.status === 'settled'
      ? 3
      : activeOrder.status === 'in_transit'
      ? 2
      : activeOrder.status === 'preparing' || activeOrder.status === 'escrow_held'
      ? 1
      : 0;

  const currentCpIdx = liveState?.currentCheckpointIndex ?? fallbackIdx;
  const routeCheckpoints = useMemo(() => {
    const serverOrigin = liveState?.originWilayaCode;
    const serverDest = liveState?.destinationWilayaCode;
    if (
      liveState?.routeCheckpoints &&
      liveState.routeCheckpoints.length === 4 &&
      serverOrigin === customOriginCode &&
      serverDest === customDestCode
    ) {
      return liveState.routeCheckpoints;
    }
    return buildFallbackCheckpoints(activeOrder, customOriginCode, customDestCode, currentCpIdx);
  }, [activeOrder, liveState, customOriginCode, customDestCode, currentCpIdx]);

  const activeCheckpoint = routeCheckpoints[currentCpIdx] || routeCheckpoints[0];
  const activeNode =
    ALGERIA_WILAYA_NODES[activeCheckpoint.wilayaCode] || ALGERIA_WILAYA_NODES['16'];
  const totalDistanceKm = useMemo(() => computeApproxDistanceKm(routeCheckpoints), [routeCheckpoints]);
  const routeCheckpointCodeSet = useMemo(
    () => new Set(routeCheckpoints.map((c) => c.wilayaCode)),
    [routeCheckpoints]
  );

  const visibleWilayas = useMemo(() => {
    if (regionFilter === 'all') return allWilayas;
    return allWilayas.filter((w) => w.region === regionFilter || routeCheckpointCodeSet.has(w.code));
  }, [allWilayas, regionFilter, routeCheckpointCodeSet]);

  const triggerSyncCheckpoint = async (
    targetIndex: number,
    overrideOrigin?: string,
    overrideDest?: string
  ) => {
    const originCode = overrideOrigin || customOriginCode;
    const destCode = overrideDest || customDestCode;
    setIsSyncing(true);
    try {
      if (onSyncCheckpoint) {
        const res = await onSyncCheckpoint({
          orderId: activeOrder.id,
          checkpointIndex: targetIndex,
          originWilayaCode: originCode,
          destinationWilayaCode: destCode,
          trackingCode: activeOrder.trackingCode,
          courierCompany: activeOrder.courierCompany,
          orderSummary: {
            totalAmountDZD: activeOrder.totalAmountDZD,
            saleType: activeOrder.saleType,
            commissionPercentage: activeOrder.commissionPercentage,
            productName: activeOrder.productName,
          },
        });
        if (res.ok && res.orderState?.currentCheckpointWilaya) {
          setLastSyncBanner(
            `تحديث فوري (${activeOrder.id}): وصلت الشحنة إلى ${res.orderState.currentCheckpointWilaya} · التقدم ${res.orderState.deliveryProgressPct}%`
          );
        }
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const nextCheckpointIdx = Math.min(3, currentCpIdx + 1);
  const canAdvance = currentCpIdx < 3;

  return (
    <section
      dir="rtl"
      aria-label="محرك StatusSyncEngine للربط الخرائطي والمزامنة الفورية عبر 58 ولاية"
      className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6"
    >
      {/* Top Engine Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <Wifi className={`w-4 h-4 shrink-0 ${wsStatus === 'connected' ? 'text-emerald-600' : 'text-amber-600'}`} />
            <span className="font-bold text-stone-800">محرك StatusSyncEngine المباشر</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">تغطية 58 ولاية جزائرية</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums font-mono">
              {connectedClientsCount} جلسة متزامنة
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-stone-950">
            الخريطة التفاعلية لمسار الشحنة والمزامنة الفورية عند نقاط العبور
          </h2>
          <p className="text-xs text-stone-600 max-w-3xl leading-relaxed">
            يعرض المسار الجغرافي الفعلي للطلبية عبر الولايات الـ 58، ويحدّث حالة التوصيل والضمان المالي فورياً عبر WebSocket فور عبور كل نقطة فرز أو تسليم.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isSyncing || !canAdvance}
            onClick={() => void triggerSyncCheckpoint(nextCheckpointIdx)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              canAdvance
                ? 'bg-stone-900 hover:bg-stone-800 text-white'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>
              {isSyncing
                ? 'جارٍ المزامنة...'
                : canAdvance
                ? `تأكيد العبور إلى النقطة ${nextCheckpointIdx + 1}`
                : 'اكتمل المسار والتسليم (100%)'}
            </span>
          </button>

          {currentCpIdx > 0 && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void triggerSyncCheckpoint(0)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="إعادة ضبط المسار إلى نقطة الانطلاق لمحاكاة الرحلة"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة المسار</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Sync Banner */}
      {lastSyncBanner && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{lastSyncBanner}</span>
          </span>
          <span className="font-mono text-[11px] text-emerald-700 tabular-nums shrink-0">
            {activeOrder.trackingCode}
          </span>
        </div>
      )}

      {/* Order Route Selector + 58-Wilaya Origin/Destination Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 rounded-xl bg-stone-50 border border-stone-200">
        <div className="lg:col-span-4 space-y-1">
          <label className="block text-[11px] font-bold text-stone-600">
            الطلبية النشطة على الخريطة:
          </label>
          <select
            value={activeOrder.id}
            onChange={(e) => onSelectOrder(e.target.value)}
            className="w-full px-3 py-2 text-xs font-bold bg-white border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
          >
            {orders.map((ord) => (
              <option key={ord.id} value={ord.id}>
                {ord.id} · {ord.productName.slice(0, 28)} ({ord.shippingWilaya})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-4 space-y-1">
          <label className="block text-[11px] font-bold text-stone-600">
            ولاية الانطلاق (من 58 ولاية):
          </label>
          <select
            value={customOriginCode}
            onChange={(e) => {
              const code = e.target.value;
              setCustomOriginCode(code);
              void triggerSyncCheckpoint(currentCpIdx, code, customDestCode);
            }}
            className="w-full px-3 py-2 text-xs font-bold bg-white border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
          >
            {allWilayas.map((w) => (
              <option key={w.code} value={w.code}>
                {w.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-4 space-y-1">
          <label className="block text-[11px] font-bold text-stone-600">
            ولاية الوصول (من 58 ولاية):
          </label>
          <select
            value={customDestCode}
            onChange={(e) => {
              const code = e.target.value;
              setCustomDestCode(code);
              void triggerSyncCheckpoint(currentCpIdx, customOriginCode, code);
            }}
            className="w-full px-3 py-2 text-xs font-bold bg-white border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
          >
            {allWilayas.map((w) => (
              <option key={w.code} value={w.code}>
                {w.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split: Interactive 58-Wilaya Map (7 cols) + Live Checkpoints Panel (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive 58-Wilaya Algeria SVG Route Map */}
        <div className="lg:col-span-7 bg-stone-950 text-white rounded-2xl border border-stone-800 p-4 flex flex-col justify-between space-y-3">
          {/* Map Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3">
            <div className="flex items-center gap-1 p-1 bg-stone-900 border border-stone-800 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'كل الولايات (58)' },
                  { id: 'north', label: 'الشمال' },
                  { id: 'high_plateaus', label: 'الهضاب' },
                  { id: 'sahara', label: 'الواحات' },
                  { id: 'south', label: 'الجنوب الكبير' },
                ] as const
              ).map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setRegionFilter(reg.id)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    regionFilter === reg.id
                      ? 'bg-amber-400 text-stone-950'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-300 hover:text-white transition-colors"
                title="تكبير الخريطة"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-stone-900 border border-stone-800 text-stone-300 hover:text-white transition-colors"
                title="تصغير الخريطة"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMapZoom(1)}
                className="px-2 py-1 rounded-lg bg-stone-900 border border-stone-800 text-[11px] font-mono tabular-nums text-stone-300 hover:text-white transition-colors"
                title="إعادة الضبط"
              >
                {Math.round(mapZoom * 100)}%
              </button>
            </div>
          </div>

          {/* Interactive SVG Map Viewport */}
          <div className="relative w-full h-[360px] sm:h-[400px] bg-stone-900/70 rounded-xl border border-stone-800 overflow-hidden">
            <svg
              viewBox="0 0 860 540"
              className="w-full h-full select-none"
              style={{
                transform: `scale(${mapZoom})`,
                transformOrigin: `${activeNode.x}px ${activeNode.y}px`,
                transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Geographic Coordinate Grid & Algeria Silhouette Hint */}
              <defs>
                <pattern id="algeriaMapGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="860" height="540" fill="url(#algeriaMapGrid)" />

              {/* Subtle National Territory Outline Polygon */}
              <path
                d="M 140,120 L 235,98 L 440,72 L 710,82 L 735,190 L 690,340 L 715,495 L 520,525 L 245,520 L 55,420 L 145,280 Z"
                fill="rgba(28, 25, 23, 0.55)"
                stroke="rgba(168, 162, 158, 0.18)"
                strokeWidth="1.5"
              />

              {/* All 58 Wilaya Nodes */}
              {visibleWilayas.map((w) => {
                const isOnRoute = routeCheckpointCodeSet.has(w.code);
                const isHovered = hoveredWilaya?.code === w.code;
                return (
                  <g
                    key={w.code}
                    transform={`translate(${w.x}, ${w.y})`}
                    onMouseEnter={() => setHoveredWilaya(w)}
                    onMouseLeave={() => setHoveredWilaya(null)}
                    onClick={() => {
                      if (!isOnRoute) {
                        setCustomDestCode(w.code);
                        void triggerSyncCheckpoint(currentCpIdx, customOriginCode, w.code);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      r={isOnRoute ? 0 : isHovered ? 6 : w.isMajorHub ? 4.2 : 2.8}
                      fill={isHovered ? '#f59e0b' : w.isMajorHub ? '#78716c' : '#57534e'}
                      fillOpacity={isHovered ? 0.95 : 0.75}
                    />
                    {(w.isMajorHub || isHovered) && !isOnRoute && (
                      <text
                        y={-7}
                        textAnchor="middle"
                        fill={isHovered ? '#fcd34d' : '#a8a29e'}
                        fontSize={isHovered ? 10 : 8.5}
                        fontWeight={isHovered ? 'bold' : 'normal'}
                      >
                        {w.code} {w.name}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Route Segments between Order Checkpoints */}
              {routeCheckpoints.map((cp, idx) => {
                if (idx === routeCheckpoints.length - 1) return null;
                const nextCp = routeCheckpoints[idx + 1];
                const from = ALGERIA_WILAYA_NODES[cp.wilayaCode];
                const to = ALGERIA_WILAYA_NODES[nextCp.wilayaCode];
                if (!from || !to) return null;

                const isSegmentCompleted = idx < currentCpIdx;
                const midX = (from.x + to.x) / 2;
                const midY = (from.y + to.y) / 2 - 22;
                const dPath = `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;

                return (
                  <g key={`seg-${cp.checkpointId}`}>
                    <path
                      d={dPath}
                      fill="none"
                      stroke={isSegmentCompleted ? '#10b981' : '#f59e0b'}
                      strokeWidth={isSegmentCompleted ? 3.5 : 2.2}
                      strokeDasharray={isSegmentCompleted ? undefined : '6 5'}
                      strokeOpacity={isSegmentCompleted ? 0.95 : 0.7}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}

              {/* Route Checkpoint Markers (Clickable for Instant Sync) */}
              {routeCheckpoints.map((cp, idx) => {
                const node = ALGERIA_WILAYA_NODES[cp.wilayaCode];
                if (!node) return null;
                const isCompleted = cp.status === 'completed';
                const isCurrent = cp.status === 'current';

                return (
                  <g
                    key={cp.checkpointId}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => void triggerSyncCheckpoint(idx)}
                    onMouseEnter={() => setHoveredWilaya(node)}
                    onMouseLeave={() => setHoveredWilaya(null)}
                    className="cursor-pointer"
                  >
                    {isCurrent && (
                      <circle r={17} fill="rgba(245, 158, 11, 0.22)" stroke="#f59e0b" strokeWidth="1.5" />
                    )}
                    <circle
                      r={isCurrent ? 10 : 8}
                      fill={isCompleted ? '#10b981' : isCurrent ? '#f59e0b' : '#292524'}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                    <text
                      y={3.5}
                      textAnchor="middle"
                      fill={isCurrent ? '#0c0a09' : '#ffffff'}
                      fontSize="9"
                      fontWeight="bold"
                    >
                      {idx + 1}
                    </text>
                    <g transform="translate(0, 19)">
                      <rect
                        x={-38}
                        y={-9}
                        width={76}
                        height={16}
                        rx={5}
                        fill="rgba(12, 10, 9, 0.88)"
                        stroke={isCurrent ? '#f59e0b' : isCompleted ? '#10b981' : '#57534e'}
                        strokeWidth={0.8}
                      />
                      <text
                        y={2}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="8.5"
                        fontWeight="bold"
                      >
                        {node.code} {node.name}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            {/* Hovered Wilaya / Active Position Overlay Readout */}
            <div className="absolute bottom-3 right-3 left-3 flex flex-wrap items-center justify-between gap-2 bg-stone-950/90 border border-stone-800 rounded-xl px-3.5 py-2 text-[11px]">
              <div className="flex items-center gap-2 text-stone-200 font-semibold">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  {hoveredWilaya
                    ? `ولاية: ${hoveredWilaya.fullName} (انقر لتعيينها وجهة وصول)`
                    : `الموقع الحالي للشحنة: ${activeCheckpoint.wilayaName}`}
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono tabular-nums text-stone-400">
                <span>المسافة التقديرية: {totalDistanceKm.toLocaleString('ar-DZ')} كم</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-bold">
                  المرحلة {currentCpIdx + 1} / 4
                </span>
              </div>
            </div>
          </div>

          {/* Map Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-stone-400 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-stone-200">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <span>نقطة عبور مكتملة</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-stone-200">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                <span>النقطة الحالية للشحنة</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-stone-300">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-700 border border-stone-500 inline-block" />
                <span>محطة قادمة على المسار</span>
              </span>
            </div>
            <span>اضغط على أي ولاية أو نقطة عبور للمزامنة</span>
          </div>
        </div>

        {/* Right Panel: Real-Time Checkpoint Stepper & Route Audit */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-stone-50 rounded-2xl border border-stone-200 p-5 space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <span className="text-[11px] font-bold text-stone-500 block">
                  تسلسل نقاط العبور الميدانية (58 ولاية)
                </span>
                <h3 className="text-sm font-extrabold text-stone-900 mt-0.5 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{activeOrder.courierCompany} · {activeOrder.id}</span>
                </h3>
              </div>
              <span className="font-mono text-xs font-black tabular-nums text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                {liveState?.deliveryProgressPct ?? (currentCpIdx + 1) * 25}%
              </span>
            </div>

            <div className="space-y-2.5">
              {routeCheckpoints.map((cp, idx) => {
                const isCompleted = cp.status === 'completed';
                const isCurrent = cp.status === 'current';

                return (
                  <button
                    key={cp.checkpointId}
                    type="button"
                    disabled={isSyncing}
                    onClick={() => void triggerSyncCheckpoint(idx)}
                    className={`w-full text-right p-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 ${
                      isCurrent
                        ? 'bg-amber-50 border-amber-400'
                        : isCompleted
                        ? 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 tabular-nums ${
                          isCompleted
                            ? 'bg-emerald-600 text-white'
                            : isCurrent
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-stone-200 text-stone-700'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5 flex-wrap">
                          <span>{cp.wilayaName}</span>
                          {isCurrent && (
                            <span className="text-[10px] font-bold text-amber-900">
                              · الموقع الحالي
                            </span>
                          )}
                          {isCompleted && idx === 3 && (
                            <span className="text-[10px] font-bold text-emerald-800">
                              · تم التسليم النهائي
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-600 leading-snug">{cp.hubName}</p>
                        <div className="flex items-center gap-2 text-[10px] text-stone-500 font-mono tabular-nums pt-0.5">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>
                            {cp.passedAt ? `سُجل العبور: ${cp.passedAt}` : 'في انتظار المسح عند نقطة العبور'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronLeft className="w-4 h-4 text-stone-400 shrink-0 mt-1" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white border border-stone-200 text-[11px] text-stone-700 space-y-1.5">
            <div className="flex items-center justify-between font-bold text-stone-900">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>الربط الفوري مع صندوق الضمان المالي</span>
              </span>
              <ArrowRightLeft className="w-3.5 h-3.5 text-stone-400" />
            </div>
            <p className="text-stone-600 leading-relaxed">
              تأكيد الوصول إلى نقطة العبور الرابعة ({routeCheckpoints[3]?.wilayaName}) يحدّث نسبة التوصيل إلى 100%، ويحرّر مستحقات التاجر (97%–99%) ويقيد عمولة المنصة تلقائياً.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
