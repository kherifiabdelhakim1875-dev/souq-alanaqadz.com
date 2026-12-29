import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  PhoneCall, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  ShieldAlert, 
  ArrowRightLeft,
  FileCheck2,
  Package,
  Building,
  Bell,
  Truck,
  Cog,
  Link2,
  Check,
  Sparkles,
  Wifi,
  Lock,
  Unlock,
  Scale,
  RotateCcw,
  Copy,
  Printer
} from 'lucide-react';
import {
  Order,
  SmartOrderNotification,
  SmartNotificationType,
  LiveOrderProgressState,
  DeliveryStage,
} from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { INITIAL_SMART_NOTIFICATIONS } from '../data/mockData';
import { LogisticsFlowVisualization } from './LogisticsFlowVisualization';
import { StatusSyncEngine } from './StatusSyncEngine';
import { NationalLogisticsMap } from './NationalLogisticsMap';
import { WsConnectionStatus } from '../hooks/useRealTimeNotificationEngine';
import {
  maskAlgerianPhonePublic,
  maskPersonalOwnerName,
} from '../utils/algerianPrivacy';

interface LogisticsTrackerProps {
  orders: Order[];
  currency?: AllowedCurrency;
  notifications?: SmartOrderNotification[];
  onAddNotification?: (notif: SmartOrderNotification) => void;
  wsStatus?: WsConnectionStatus;
  connectedClientsCount?: number;
  liveOrderStates?: Record<string, LiveOrderProgressState>;
  onUpdateOrderProgress?: (params: {
    orderId: string;
    trackingCode?: string;
    deliveryStage?: DeliveryStage;
    escrowStatus?: Order['escrowStatus'];
    courierCompany?: string;
    source?: string;
    orderSummary?: {
      totalAmountDZD: number;
      saleType: Order['saleType'];
      commissionPercentage: number;
      productName: string;
    };
  }) => Promise<{ ok: boolean; orderState?: LiveOrderProgressState }>;
  onSyncOrderCheckpoint?: (params: {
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

const DELIVERY_STAGE_FALLBACK: Record<DeliveryStage, { pct: number; label: string }> = {
  linked: { pct: 25, label: 'تم الربط التلقائي وتثبيت المقاس بالـ cm' },
  processing: { pct: 50, label: 'قيد المعالجة والتغليف بالورشة' },
  shipped: { pct: 75, label: 'تم الشحن والطرد في الطريق بين الولايات' },
  delivered: { pct: 100, label: 'تم التسليم والمعاينة الحضورية بنجاح' },
};

const ESCROW_FALLBACK: Record<Order['escrowStatus'], { pct: number; label: string; barColor: string; textColor: string }> = {
  locked: {
    pct: 55,
    label: 'محجوز بأمان في صندوق الضمان المحايد',
    barColor: 'bg-amber-600',
    textColor: 'text-amber-800',
  },
  under_neutral_review: {
    pct: 65,
    label: 'قيد المراجعة القانونية والتحكيم المحايد',
    barColor: 'bg-indigo-600',
    textColor: 'text-indigo-800',
  },
  released_to_seller: {
    pct: 100,
    label: 'تم تحرير المستحقات لحساب التاجر',
    barColor: 'bg-emerald-600',
    textColor: 'text-emerald-800',
  },
  refunded_to_buyer: {
    pct: 100,
    label: 'تم استرجاع المبلغ كاملاً للمشتري',
    barColor: 'bg-rose-600',
    textColor: 'text-rose-800',
  },
};

function inferDeliveryStageFromOrder(ord: Order): DeliveryStage {
  if (ord.status === 'delivered_inspected' || ord.status === 'settled') return 'delivered';
  if (ord.status === 'in_transit') return 'shipped';
  if (ord.status === 'preparing' || ord.status === 'escrow_held') return 'processing';
  return 'linked';
}

export const LogisticsTracker: React.FC<LogisticsTrackerProps> = ({ 
  orders,
  currency = 'DZD',
  notifications = INITIAL_SMART_NOTIFICATIONS,
  onAddNotification,
  wsStatus = 'connected',
  connectedClientsCount = 1,
  liveOrderStates = {},
  onUpdateOrderProgress,
  onSyncOrderCheckpoint,
}) => {
  const [searchCode, setSearchCode] = useState(orders[0]?.id || 'DZ-ORD-98214');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || 'DZ-ORD-98214');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | 'locked' | 'shipped' | 'delivered' | 'wholesale' | 'retail'>('all');
  const [copiedTrackingId, setCopiedTrackingId] = useState<string | null>(null);

  // Order local optimistic fallback map synced with WebSocket server state
  const [orderStatusMap, setOrderStatusMap] = useState<Record<string, DeliveryStage>>({
    'DZ-ORD-98214': 'shipped',
    'DZ-ORD-77410': 'delivered',
  });

  const handleCopyTrackingCode = (orderId: string, code: string) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard.writeText(code);
      }
    } catch {
      // ignore clipboard errors in restricted frames
    }
    setCopiedTrackingId(orderId);
    window.setTimeout(() => setCopiedTrackingId((prev) => (prev === orderId ? null : prev)), 2200);
  };

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) || orders[0];

  const getOrderLiveMetrics = (ord: Order): {
    deliveryStage: DeliveryStage;
    deliveryPct: number;
    deliveryLabel: string;
    escrowStatus: Order['escrowStatus'];
    escrowPct: number;
    escrowLabel: string;
    overallPct: number;
    updatedAt?: string;
    isWsBacked: boolean;
  } => {
    const wsState = liveOrderStates[ord.id];
    const deliveryStage: DeliveryStage =
      wsState?.deliveryStage || orderStatusMap[ord.id] || inferDeliveryStageFromOrder(ord);
    const escrowStatus: Order['escrowStatus'] = wsState?.escrowStatus || ord.escrowStatus;

    const deliveryMeta = DELIVERY_STAGE_FALLBACK[deliveryStage];
    const escrowMeta = ESCROW_FALLBACK[escrowStatus] || ESCROW_FALLBACK.locked;

    const deliveryPct = wsState?.deliveryProgressPct ?? deliveryMeta.pct;
    const escrowPct = wsState?.escrowProgressPct ?? escrowMeta.pct;
    const overallPct = wsState?.overallProgressPct ?? Math.round((deliveryPct + escrowPct) / 2);

    return {
      deliveryStage,
      deliveryPct,
      deliveryLabel: wsState?.deliveryLabel || deliveryMeta.label,
      escrowStatus,
      escrowPct,
      escrowLabel: wsState?.escrowLabel || escrowMeta.label,
      overallPct,
      updatedAt: wsState?.updatedAt,
      isWsBacked: Boolean(wsState),
    };
  };

  const currentStatus: DeliveryStage = selectedOrder
    ? getOrderLiveMetrics(selectedOrder).deliveryStage
    : 'processing';

  const handleAdvanceOrderProgress = async (
    targetOrder: Order,
    nextStage?: DeliveryStage,
    nextEscrow?: Order['escrowStatus']
  ) => {
    setUpdatingOrderId(targetOrder.id);
    if (nextStage) {
      setOrderStatusMap((prev) => ({
        ...prev,
        [targetOrder.id]: nextStage,
      }));
    }

    if (onUpdateOrderProgress) {
      await onUpdateOrderProgress({
        orderId: targetOrder.id,
        trackingCode: targetOrder.trackingCode,
        deliveryStage: nextStage,
        escrowStatus: nextEscrow,
        courierCompany: targetOrder.courierCompany,
        source: 'logistics_tracker_ws',
        orderSummary: {
          totalAmountDZD: targetOrder.totalAmountDZD,
          saleType: targetOrder.saleType,
          commissionPercentage: targetOrder.commissionPercentage,
          productName: targetOrder.productName,
        },
      });
    } else if (onAddNotification && nextStage) {
      const statusMeta: Record<DeliveryStage, { type: SmartNotificationType; title: string; message: string; icon: 'link' | 'package' | 'truck' | 'check' }> = {
        linked: {
          type: 'order_linked',
          title: 'تم الربط التلقائي للطلب',
          message: `تم ربط طلبك (${targetOrder.productName}) وتثبيت المواصفات بالسنتيمتر cm.`,
          icon: 'link'
        },
        processing: {
          type: 'order_processing',
          title: 'قيد المعالجة وتدقيق المقاسات',
          message: `الورشة تقوم بفحص المقاسات المترية بالسنتيمتر وتجهيز الطرد للشحن.`,
          icon: 'package'
        },
        shipped: {
          type: 'order_shipped',
          title: 'تم الشحن وتسليم الطرد للناقل',
          message: `تم تسليم الطرد لشركة ${targetOrder.courierCompany} متوجهاً إلى ${targetOrder.shippingWilaya}.`,
          icon: 'truck'
        },
        delivered: {
          type: 'order_delivered',
          title: 'تم التسليم والمعاينة الحضورية بنجاح',
          message: `تمت المعاينة الحضورية بالـ cm وتأكيد مطابقة السلعة وتصفية المعاملة.`,
          icon: 'check'
        }
      };
      const meta = statusMeta[nextStage];
      onAddNotification({
        id: `NOTIF-${Date.now()}`,
        orderId: targetOrder.id,
        type: meta.type,
        title: meta.title,
        message: meta.message,
        timestamp: 'الآن (مباشر)',
        read: false,
        statusIcon: meta.icon,
        courierName: targetOrder.courierCompany,
        trackingCode: targetOrder.trackingCode,
        productName: targetOrder.productName
      });
    }
    setUpdatingOrderId(null);
  };

  const handleAdvanceStatus = (newStatus: DeliveryStage) => {
    if (!selectedOrder) return;
    const autoEscrow =
      newStatus === 'delivered'
        ? 'released_to_seller'
        : selectedOrder.escrowStatus === 'released_to_seller'
        ? 'locked'
        : undefined;
    void handleAdvanceOrderProgress(selectedOrder, newStatus, autoEscrow);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const found = orders.find(
      (o) =>
        o.id.toLowerCase().includes(searchCode.trim().toLowerCase()) ||
        o.trackingCode.toLowerCase().includes(searchCode.trim().toLowerCase()) ||
        o.buyerPhone.includes(searchCode.trim())
    );
    if (found) {
      setSelectedOrderId(found.id);
    }
  };

  return (
    <div className="py-10 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Banner with Strict Disclaimer */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 uppercase tracking-wider">
                <span>رابط وتنسيق المعاملات المباشرة</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-800 font-bold">بين البائع والمشتري مباشرة</span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-700 font-bold">المنصة لا تتسلم السلع ولا تتبعها</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                منظومة الربط والتنسيق المباشر للتسليم والمعاينة
              </h1>
              <p className="text-sm text-stone-600 max-w-3xl leading-relaxed">
                <strong>تأكيد قانوني وتنظيمي:</strong> المنصة هي رابط رقمي وتنسيقي بين الطرفين فقط. <strong>المنصة لا تتسلم السلع في أي مستودع ولا تقوم بتتبع الشحنات</strong>. إرسال السلعة، اختيار طريقة الشحن، والتسليم يتم مباشرة وبشكل مستقل بين البائع والمشتري داخل الـ 58 ولاية.
              </p>
            </div>

            {/* Zero Physical Handling Seal */}
            <div className="p-4 bg-stone-900 text-white rounded-2xl border border-stone-800 shrink-0 text-right space-y-1">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                <ShieldAlert className="w-4 h-4" />
                <span>إخلاء المسؤولية الميدانية:</span>
              </div>
              <div className="text-sm font-extrabold text-white">
                صفر استلام وصفر مستودعات
              </div>
              <p className="text-[11px] text-stone-400 max-w-xs leading-normal">
                السلعة تنتقل من يد البائع إلى يد المشتري مباشرة، والمنصة وسيط ربط تقني فقط.
              </p>
            </div>
          </div>

          {/* Quick Search */}
          <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                placeholder="ابحث برقم المعاملة (مثال: DZ-ORD-98214) أو هاتف أحد الطرفين..."
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                className="w-full pl-4 pr-10 py-3 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-stone-900 text-stone-900 font-mono"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors whitespace-nowrap"
            >
              عرض بطاقة التنسيق المباشر
            </button>
          </form>

          {/* Quick Select */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto text-xs scrollbar-none">
            <span className="text-stone-500 font-semibold shrink-0">معاملات تنسيق نموذجية:</span>
            {orders.map((ord) => (
              <button
                key={ord.id}
                onClick={() => {
                  setSearchCode(ord.id);
                  setSelectedOrderId(ord.id);
                }}
                className={`px-3 py-1 rounded-lg border transition-colors whitespace-nowrap font-mono text-[11px] ${
                  selectedOrder?.id === ord.id
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {ord.id} ({ord.saleType === 'wholesale' ? 'جملة' : 'تجزئة'})
              </button>
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* Real-Time WebSocket Order Escrow & Delivery Progress Bars (لكل طلب بالمنصة) */}
        {/* ========================================================================= */}
        <section
          className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-5 shadow-xs"
          aria-label="أشرطة التقدم المرئية الفورية لحالة الحجز المالي والتوصيل عبر WebSocket"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-600">
                <Wifi className={`w-4 h-4 ${wsStatus === 'connected' ? 'text-emerald-600' : 'text-amber-600'}`} />
                <span>مزامنة WebSocket مباشرة لحظة بلحظة</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-mono text-stone-800">
                  {wsStatus === 'connected'
                    ? `متصل (${connectedClientsCount} جلسة نشطة)`
                    : wsStatus === 'reconnecting'
                    ? 'جارٍ إعادة الاتصال...'
                    : wsStatus === 'connecting'
                    ? 'جارٍ الربط المباشر...'
                    : 'وضع محلي'}
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-stone-950">
                شريط التقدم المرئي للحجز المالي والتوصيل لكل طلب
              </h2>
              <p className="text-xs text-stone-500">
                متابعة بصرية فورية عبر خادم الـ WebSocket لحالتي الضمان المالي ومسار التسليم الميداني لكل معاملة نشطة.
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-stone-600 bg-stone-50 border border-stone-200 px-3 py-2 rounded-xl shrink-0">
              الطلبات المراقبة: <strong className="text-stone-950">{orders.length}</strong> طلب
            </div>
          </div>

          {/* Order Status & SaleType Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'all', label: `الكل (${orders.length})` },
              { id: 'locked', label: 'محجوز بالضمان' },
              { id: 'shipped', label: 'في الطريق للشحن' },
              { id: 'delivered', label: 'تم التسليم' },
              { id: 'wholesale', label: 'صفقات جملة' },
              { id: 'retail', label: 'طلبات تجزئة' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setOrderFilter(pill.id as any)}
                className={`px-3 py-1.5 rounded-lg font-bold border transition-colors ${
                  orderFilter === pill.id
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {(() => {
            const visibleOrders = orders.filter((ord) => {
              const metrics = getOrderLiveMetrics(ord);
              if (orderFilter === 'locked') return metrics.escrowStatus === 'locked';
              if (orderFilter === 'shipped') return metrics.deliveryStage === 'shipped';
              if (orderFilter === 'delivered') return metrics.deliveryStage === 'delivered';
              if (orderFilter === 'wholesale') return ord.saleType === 'wholesale';
              if (orderFilter === 'retail') return ord.saleType === 'retail';
              return true;
            });

            if (visibleOrders.length === 0) {
              return (
                <div className="p-6 bg-stone-50 rounded-xl border border-stone-200 text-center text-xs text-stone-500 space-y-2">
                  <p className="font-bold text-stone-800">لا توجد معاملات مطابقة لهذا التصنيف حالياً.</p>
                  <button
                    type="button"
                    onClick={() => setOrderFilter('all')}
                    className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg font-bold text-stone-800 hover:bg-stone-100"
                  >
                    عرض كل المعاملات
                  </button>
                </div>
              );
            }

            return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {visibleOrders.map((ord) => {
              const metrics = getOrderLiveMetrics(ord);
              const escrowMeta = ESCROW_FALLBACK[metrics.escrowStatus] || ESCROW_FALLBACK.locked;
              const isSelected = selectedOrder?.id === ord.id;
              const isBusy = updatingOrderId === ord.id;
              const stageSteps: { key: DeliveryStage; label: string }[] = [
                { key: 'linked', label: 'تم الربط' },
                { key: 'processing', label: 'قيد التجهيز' },
                { key: 'shipped', label: 'تم الشحن' },
                { key: 'delivered', label: 'تم التسليم' },
              ];
              const stageIdx = stageSteps.findIndex((s) => s.key === metrics.deliveryStage);

              return (
                <div
                  key={ord.id}
                  className={`rounded-2xl border p-5 space-y-4 transition-colors ${
                    isSelected
                      ? 'border-stone-900 bg-stone-50/70'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  {/* Order Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-mono font-black text-stone-950">{ord.id}</span>
                        <span aria-hidden="true" className="text-stone-400">·</span>
                        <span className="font-mono text-[11px] text-stone-500">{ord.trackingCode}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyTrackingCode(ord.id, ord.trackingCode)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-[10px] font-bold text-stone-700 transition-colors"
                          title="نسخ رمز التتبع"
                        >
                          {copiedTrackingId === ord.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700">تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>نسخ</span>
                            </>
                          )}
                        </button>
                        <span aria-hidden="true" className="text-stone-400">·</span>
                        <span className="text-[11px] font-bold text-stone-700">
                          {ord.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-stone-900 truncate">{ord.productName}</h3>
                      <div className="text-[11px] text-stone-500">
                        {ord.courierCompany} · {ord.shippingWilaya}
                        {liveOrderStates[ord.id]?.currentCheckpointWilaya && (
                          <span className="text-emerald-700 font-bold">
                            {' '}· العبور: {liveOrderStates[ord.id].currentCheckpointWilaya}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-left shrink-0 space-y-1">
                      <div className="text-sm font-black text-stone-950 tabular-nums font-mono">
                        {formatCurrencyPrice(ord.totalAmountDZD, currency).formatted}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-emerald-700 font-bold">
                        مزامنة الكل: {metrics.overallPct}%
                      </div>
                    </div>
                  </div>

                  {/* Bar 1: Financial Escrow Progress */}
                  <div className="space-y-1.5 bg-white p-3 rounded-xl border border-stone-200/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-bold flex items-center gap-1.5 ${escrowMeta.textColor}`}>
                        {metrics.escrowStatus === 'released_to_seller' ? (
                          <Unlock className="w-3.5 h-3.5 shrink-0" />
                        ) : metrics.escrowStatus === 'under_neutral_review' ? (
                          <Scale className="w-3.5 h-3.5 shrink-0" />
                        ) : metrics.escrowStatus === 'refunded_to_buyer' ? (
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>الحجز المالي: {metrics.escrowLabel}</span>
                      </span>
                      <span className="font-mono font-black text-stone-900 tabular-nums">
                        {metrics.escrowPct}%
                      </span>
                    </div>
                    <div
                      className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={metrics.escrowPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`نسبة تقدم الحجز المالي للطلب ${ord.id}`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${escrowMeta.barColor}`}
                        style={{ width: `${metrics.escrowPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Bar 2: Physical Delivery Progress */}
                  <div className="space-y-2 bg-white p-3 rounded-xl border border-stone-200/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-900 flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-stone-700 shrink-0" />
                        <span>التوصيل المباشر: {metrics.deliveryLabel}</span>
                      </span>
                      <span className="font-mono font-black text-stone-900 tabular-nums">
                        {metrics.deliveryPct}%
                      </span>
                    </div>
                    <div
                      className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={metrics.deliveryPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`نسبة تقدم التوصيل للطلب ${ord.id}`}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          metrics.deliveryPct === 100 ? 'bg-emerald-600' : 'bg-stone-900'
                        }`}
                        style={{ width: `${metrics.deliveryPct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-1 pt-1 text-[10px]">
                      {stageSteps.map((step, i) => {
                        const reached = i <= stageIdx;
                        return (
                          <button
                            key={step.key}
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleAdvanceOrderProgress(
                                ord,
                                step.key,
                                step.key === 'delivered' ? 'released_to_seller' : 'locked'
                              )
                            }
                            className={`py-1 px-1.5 rounded-md font-bold transition-colors truncate ${
                              reached
                                ? 'bg-stone-900 text-white'
                                : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                            }`}
                            title={`بث حالة "${step.label}" عبر WebSocket`}
                          >
                            {step.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Action Footer: Financial Escrow WebSocket Broadcast + Inspect Details */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAdvanceOrderProgress(ord, metrics.deliveryStage, 'locked')}
                        className={`px-2.5 py-1 rounded-lg border font-bold transition-colors ${
                          metrics.escrowStatus === 'locked'
                            ? 'bg-amber-100 border-amber-300 text-amber-950'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        حجز بالضمان
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAdvanceOrderProgress(ord, metrics.deliveryStage, 'under_neutral_review')}
                        className={`px-2.5 py-1 rounded-lg border font-bold transition-colors ${
                          metrics.escrowStatus === 'under_neutral_review'
                            ? 'bg-indigo-100 border-indigo-300 text-indigo-950'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        مراجعة
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAdvanceOrderProgress(ord, 'delivered', 'released_to_seller')}
                        className={`px-2.5 py-1 rounded-lg border font-bold transition-colors ${
                          metrics.escrowStatus === 'released_to_seller'
                            ? 'bg-emerald-100 border-emerald-300 text-emerald-950'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        تحرير للتاجر
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrderId(ord.id);
                        setSearchCode(ord.id);
                      }}
                      className="text-stone-900 hover:underline font-bold"
                    >
                      {isSelected ? 'قيد العرض التفصيلي ↓' : 'عرض بطاقة التنسيق'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
            );
          })()}
        </section>

        {/* NationalLogisticsMap: Geographic Distribution of Active Orders & Per-Wilaya LogisticsTracker Metrics */}
        <NationalLogisticsMap
          orders={orders}
          liveOrderStates={liveOrderStates}
          selectedOrderId={selectedOrder?.id}
          currency={currency}
          wsStatus={wsStatus}
          onSelectOrder={(orderId) => {
            setSelectedOrderId(orderId);
            setSearchCode(orderId);
          }}
          onSelectWilaya={(wilayaCode, wilayaFullName) => {
            const matchingOrder = orders.find((o) => {
              const liveDest = liveOrderStates[o.id]?.destinationWilayaCode;
              return (
                liveDest === wilayaCode ||
                o.shippingWilaya.startsWith(wilayaCode) ||
                o.shippingWilaya.includes(wilayaFullName)
              );
            });
            if (matchingOrder) {
              setSelectedOrderId(matchingOrder.id);
              setSearchCode(matchingOrder.id);
            }
          }}
          onQuickAdvanceStage={async (order, nextStage) => {
            const nextEscrow =
              nextStage === 'delivered'
                ? 'released_to_seller'
                : order.escrowStatus === 'released_to_seller'
                ? 'locked'
                : undefined;
            await handleAdvanceOrderProgress(order, nextStage, nextEscrow);
          }}
        />

        {/* StatusSyncEngine: Interactive 58-Wilaya Shipment Route Map & Instant Checkpoint Sync */}
        <StatusSyncEngine
          orders={orders}
          selectedOrder={selectedOrder}
          onSelectOrder={(orderId) => {
            setSelectedOrderId(orderId);
            setSearchCode(orderId);
          }}
          liveOrderStates={liveOrderStates}
          wsStatus={wsStatus}
          connectedClientsCount={connectedClientsCount}
          onSyncCheckpoint={onSyncOrderCheckpoint}
        />

        {/* Dynamic D3 Logistics Flow Visualization & Wilaya Demand Movement (حركة الشحن وتدفق الطلب بين الولايات) */}
        <LogisticsFlowVisualization
          orders={orders}
          currency={currency}
          onSelectWilaya={(wilayaFullName) => {
            const matchingOrder = orders.find(
              (o) => o.shippingWilaya.includes(wilayaFullName) || wilayaFullName.includes(o.shippingWilaya)
            );
            if (matchingOrder) {
              setSelectedOrderId(matchingOrder.id);
              setSearchCode(matchingOrder.id);
            }
          }}
        />

        {/* ========================================================================= */}
        {/* Smart Order Notifications & Tracking Status Section (قسم سجل الطلبات والإشعارات الذكية) */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <Bell className="w-4 h-4 text-amber-600" />
                <span>نظام الإشعارات الذكي والمتابعة اللحظية</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700">تنبيهات حالة الطلب التلقائية 24/24</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-950 mt-1">
                سجل الطلبات ومراحل التوصيل بأيقونات الحالة
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                تنبيه فوري للمشتري والتاجر بكل مرحلة من مراحل الطلب: تم الربط 🔗، قيد المعالجة ⚙️، تم الشحن 🚚، تم التسليم 📦
              </p>
            </div>

            {/* Status Simulator Buttons */}
            <div className="flex items-center gap-2 p-1 bg-stone-100 rounded-xl flex-wrap">
              <span className="text-[11px] font-bold text-stone-600 px-2">محاكاة الحالة:</span>
              <button
                onClick={() => handleAdvanceStatus('linked')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  currentStatus === 'linked'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>تم الربط 🔗</span>
              </button>

              <button
                onClick={() => handleAdvanceStatus('processing')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  currentStatus === 'processing'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Cog className="w-3.5 h-3.5" />
                <span>قيد المعالجة ⚙️</span>
              </button>

              <button
                onClick={() => handleAdvanceStatus('shipped')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  currentStatus === 'shipped'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>تم الشحن 🚚</span>
              </button>

              <button
                onClick={() => handleAdvanceStatus('delivered')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  currentStatus === 'delivered'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>تم التسليم 📦</span>
              </button>
            </div>
          </div>

          {/* Active Status Pipeline Visual Stepper */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`p-4 rounded-xl border transition-all ${
              currentStatus === 'linked' || currentStatus === 'processing' || currentStatus === 'shipped' || currentStatus === 'delivered'
                ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-400/30'
                : 'bg-stone-50 border-stone-200 opacity-60'
            }`}>
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  🔗
                </span>
                <span className="text-[10px] font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded-full">
                  المرحلة 1
                </span>
              </div>
              <h4 className="font-extrabold text-stone-900 text-sm mt-2">1. تم الربط التلقائي</h4>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                ربط فوري بين المشتري والتاجر وتثبيت أبعاد المقاس بالسنتيمتر المترية.
              </p>
            </div>

            <div className={`p-4 rounded-xl border transition-all ${
              currentStatus === 'processing' || currentStatus === 'shipped' || currentStatus === 'delivered'
                ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-400/30'
                : 'bg-stone-50 border-stone-200 opacity-60'
            }`}>
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-sm">
                  ⚙️
                </span>
                <span className="text-[10px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full">
                  المرحلة 2
                </span>
              </div>
              <h4 className="font-extrabold text-stone-900 text-sm mt-2">2. قيد المعالجة وتدقيق الـ cm</h4>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                الورشة تدقق مقاسات الصدر والكتف والتغليف وإعداد إذن التسليم.
              </p>
            </div>

            <div className={`p-4 rounded-xl border transition-all ${
              currentStatus === 'shipped' || currentStatus === 'delivered'
                ? 'bg-purple-50/70 border-purple-300 ring-1 ring-purple-400/30'
                : 'bg-stone-50 border-stone-200 opacity-60'
            }`}>
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold text-sm">
                  🚚
                </span>
                <span className="text-[10px] font-bold text-purple-900 bg-purple-100 px-2 py-0.5 rounded-full">
                  المرحلة 3
                </span>
              </div>
              <h4 className="font-extrabold text-stone-900 text-sm mt-2">3. تم الشحن والتسليم للناقل</h4>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                الطرد في الطريق لولاية المشتري عبر {selectedOrder?.courierCompany || 'Yalidine'}.
              </p>
            </div>

            <div className={`p-4 rounded-xl border transition-all ${
              currentStatus === 'delivered'
                ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400/30'
                : 'bg-stone-50 border-stone-200 opacity-60'
            }`}>
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                  📦
                </span>
                <span className="text-[10px] font-bold text-emerald-900 bg-emerald-100 px-2 py-0.5 rounded-full">
                  المرحلة 4 (قانون 18-05)
                </span>
              </div>
              <h4 className="font-extrabold text-stone-900 text-sm mt-2">4. تم التسليم والمعاينة</h4>
              <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                المعاينة الحضورية تمت برضا، وتأكيد مطابقة السنتيمتر وتحرير مستحقات البائع.
              </p>
            </div>
          </div>

          {/* Real-time Notifications Feed */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-stone-500" />
                <span>آخر التنبيهات والإشعارات الذكية المسجلة في حسابك:</span>
              </h3>
              <span className="text-[10px] text-stone-500 font-medium">
                تحديث لحظي
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {notifications.map((notif) => {
                const iconBadge = notif.statusIcon === 'link' 
                  ? '🔗' 
                  : notif.statusIcon === 'package' 
                  ? '⚙️' 
                  : notif.statusIcon === 'truck' 
                  ? '🚚' 
                  : '📦';

                return (
                  <div
                    key={notif.id}
                    className="p-3.5 bg-stone-50 hover:bg-stone-100/80 rounded-xl border border-stone-200/80 transition-colors flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-base shrink-0 shadow-xs">
                      {iconBadge}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-xs text-stone-900 truncate">{notif.title}</span>
                        <span className="text-[10px] text-stone-400 shrink-0 font-medium">{notif.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">{notif.message}</p>
                      {notif.trackingCode && (
                        <div className="mt-1.5 flex items-center gap-2 text-[10px] text-stone-500 font-mono">
                          <span className="bg-white px-2 py-0.5 rounded border border-stone-200 font-bold text-stone-700">
                            {notif.trackingCode}
                          </span>
                          {notif.courierName && <span>({notif.courierName})</span>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Direct Coordination Transaction View */}
        {selectedOrder && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Direct Bilateral Coordination Card */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-stone-100">
                <div>
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <span className="font-mono text-stone-900 font-bold">رقم الربط: {selectedOrder.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>نوع الصفقة: {selectedOrder.saleType === 'wholesale' ? 'جملة محلات' : 'تجزئة فردية'}</span>
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mt-1">
                    {selectedOrder.productName}
                  </h3>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 text-right">
                  <div>
                    <span className="text-xs text-stone-500 block">حالة التنسيق المباشر</span>
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200/60 inline-block mt-0.5">
                      تنسيق مباشر جارٍ بين البائع والمشتري
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyTrackingCode(selectedOrder.id, selectedOrder.trackingCode)}
                      className="px-3 py-1.5 text-xs font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-lg border border-stone-200 flex items-center gap-1 transition-colors"
                    >
                      {copiedTrackingId === selectedOrder.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">تم نسخ الرمز</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ التتبع</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3 py-1.5 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-lg flex items-center gap-1 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-300" />
                      <span>طباعة بطاقة التنسيق</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Bilateral Parties Direct Communication Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Party 1: Seller */}
                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold text-stone-900 border-b border-stone-200/60 pb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Building className="w-4 h-4 text-stone-700" />
                      <span>طرف البائع (التاجر المستقل):</span>
                    </div>
                    <span className="text-[10px] bg-stone-200 px-1.5 py-0.5 rounded text-stone-700">المرسِل</span>
                  </div>
                  <div className="space-y-1 text-stone-600">
                    <div>المتجر: <strong className="text-stone-900">ورشة الأطلس للألبسة</strong></div>
                    <div>ولاية الشحن: <strong className="text-stone-900">19 - سطيف (حي الباز)</strong></div>
                    <div>الهاتف للتنسيق: <strong className="text-stone-900 font-mono">{maskAlgerianPhonePublic('0661 22 33 44')}</strong></div>
                    <div>طريقة الإرسال المتفق عليها: <strong>نقل مباشر متفق عليه مع الزبون</strong></div>
                  </div>
                </div>

                {/* Party 2: Buyer */}
                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold text-stone-900 border-b border-stone-200/60 pb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-stone-700" />
                      <span>طرف المشتري (الزبون أو المحل):</span>
                    </div>
                    <span className="text-[10px] bg-stone-200 px-1.5 py-0.5 rounded text-stone-700">المستلِم</span>
                  </div>
                  <div className="space-y-1 text-stone-600">
                    <div>الاسم: <strong className="text-stone-900">{maskPersonalOwnerName(selectedOrder.buyerName)}</strong></div>
                    <div>ولاية الاستلام: <strong className="text-stone-900">{selectedOrder.shippingWilaya}</strong></div>
                    <div>العنوان التفصيلي: <strong className="text-stone-700">محجوب عن العامة (القانون 18-07)</strong></div>
                    <div>الهاتف للتنسيق: <strong className="text-stone-900 font-mono">{maskAlgerianPhonePublic(selectedOrder.buyerPhone)}</strong></div>
                  </div>
                </div>

              </div>

              {/* Bilateral Coordination Protocol Milestones */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-stone-900">
                  مراحل التنسيق المباشر بين الطرفين (دون تدخل المنصة في السلعة):
                </h4>

                <div className="space-y-3">
                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-stone-900 block">1. تأكيد الطلب والمواصفات العلمية عبر المنصة</strong>
                      <span className="text-stone-600 text-[11px]">
                        تم ربط بيانات الطرفين وتثبيت أبعاد المقاس بالسنتيمتر ونوعية القماش في بطاقة الربط الرقمية.
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-stone-900 block">2. إرسال السلعة مباشرة من البائع إلى المشتري</strong>
                      <span className="text-stone-600 text-[11px]">
                        قام البائع بإرسال الطرد مباشرة إلى عنوان المشتري (دون أن يدخل مستودع المنصة أو تلمسه المنصة).
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3 text-xs">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-stone-900 block">3. المعاينة المباشرة والتسليم بين الطرفين</strong>
                      <span className="text-stone-600 text-[11px]">
                        يقوم المشتري بالمعاينة والتأكد من مطابقة المقاس والخامة، ويتم دفع الثمن مباشرة.
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3 text-xs">
                    <ArrowRightLeft className="w-4 h-4 text-stone-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-stone-900 block">4. تسوية عمولة الربط والتنسيق التقني المنصبة قانوناً (1% إلى 1.5% جملة / 3% تجزئة)</strong>
                      <span className="text-stone-600 text-[11px]">
                        بعد اكتمال المعاينة والرضا بين الطرفين، تُسدد رسوم الربط للمنصة بالدينار الجزائري ويحتفظ التاجر بـ 97% إلى 99% من أمواله.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Crucial Direct Liability Disclaimer */}
              <div className="p-4 bg-rose-50/80 rounded-xl border border-rose-200 text-xs text-rose-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-700" />
                  <span>بند إخلاء المسؤولية عن السلع والشحن:</span>
                </div>
                <p className="text-[11px] leading-relaxed text-rose-800">
                  المنصة لا تتسلم السلع، لا تفحصها في مستودعات، ولا تتبع حركة النقل. أي عيب في السلعة أو تلف أثناء النقل أو نزاع يُحل مباشرة بين البائع والمشتري وفق الأطر العلمية والتحكيم الذكي دون أي التزام مالي على المنصة.
                </p>
              </div>

            </div>

            {/* Right Column: Financial Breakdown of Connection Fee */}
            <div className="lg:col-span-4 space-y-6">
              
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm border-b border-stone-100 pb-3">
                  <FileCheck2 className="w-5 h-5 text-amber-700" />
                  <span>البيان المالي للربط التقني (DZD)</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-baseline">
                    <span className="text-stone-500">قيمة الصفقة بين الطرفين:</span>
                    <div className="text-left">
                      <span className="font-extrabold text-stone-900 tabular-nums block">
                        {formatCurrencyPrice(selectedOrder.totalAmountDZD, currency).formatted}
                      </span>
                      {currency !== 'DZD' && (
                        <span className="text-[10px] text-stone-500 font-mono">
                          ({selectedOrder.totalAmountDZD.toLocaleString()} د.ج)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-stone-500">رسوم ربط وتنسيق المنصة ({selectedOrder.commissionPercentage}%):</span>
                    <span className="font-bold text-amber-800 tabular-nums">
                      {formatCurrencyPrice(selectedOrder.platformFeeDZD, currency).formatted}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-stone-500">مستحقات البائع المباشرة:</span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {formatCurrencyPrice(selectedOrder.vendorPayoutDZD, currency).formatted}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500 leading-relaxed">
                    * تدفع العمولة للمنصة فقط كمقابل لخدمة الربط البرمجي، تطبيق الأطر العلمية، واستخدام محرك الذكاء الاصطناعي لكشف الأخطاء.
                  </div>
                </div>
              </div>

              {/* Direct Agreement Support Box */}
              <div className="bg-stone-900 text-white rounded-2xl p-6 space-y-3 text-xs">
                <h4 className="font-bold text-amber-400">
                  هل حدث خلاف في التنسيق المباشر؟
                </h4>
                <p className="text-stone-300 text-[11px] leading-relaxed">
                  إذا اختلف البائع والمشتري حول المقاس أو القماش، يمكنهما تفعيل محرك الذكاء الاصطناعي لتشخيص الخطأ علمياً وتحديد من يعوض الآخر مباشرة.
                </p>
                <div className="text-[10px] text-stone-400 pt-1 border-t border-stone-800">
                  المنصة لا تدفع لأي ضرر؛ الحل مباشر بين الطرفين.
                </div>
              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
};
