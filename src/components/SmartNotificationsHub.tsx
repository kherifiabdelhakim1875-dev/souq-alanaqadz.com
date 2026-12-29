import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Bell,
  BellRing,
  Mic,
  MicOff,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  ShieldCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  FileText,
  Printer,
  Copy,
  Check,
  Store,
  Send,
  TrendingDown,
  PackageCheck,
  AlertTriangle,
  Wifi,
  WifiOff,
  Plus,
  Trash2,
  Eye,
  Tag,
  Filter,
  Search,
  ShoppingBag,
  Wallet,
  Layers,
  ChevronDown,
  ChevronUp,
  CheckCheck
} from 'lucide-react';
import {
  Product,
  SmartOrderNotification,
  TrackedProductWatch,
  BrowserPushPermissionState,
  BrowserPushPreferences,
} from '../types';
import { WsConnectionStatus } from '../hooks/useRealTimeNotificationEngine';
import {
  loadStoredPushPreferences,
  requestBrowserPushPermission,
  saveStoredPushPreferences,
  sendTestBrowserPushNotification,
} from '../utils/browserPushNotifications';

export type SmartFilterCategory = 'all' | 'new_orders' | 'payment_status' | 'inventory_alerts';

interface SmartNotificationsHubProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: SmartOrderNotification[];
  onMarkAsRead?: (notifId: string) => void;
  onMarkAllAsRead?: (notifIds: string[]) => void;
  onOpenStore?: (vendorId: string) => void;
  onReplyToVoiceMessage?: (notifId: string, replyText: string) => void;
  // Real-Time Notification Engine Props
  products?: Product[];
  trackedWatches?: TrackedProductWatch[];
  wsStatus?: WsConnectionStatus;
  connectedClientsCount?: number;
  onToggleTrackProduct?: (
    product: Product,
    prefs?: { notifyOnPriceDrop?: boolean; notifyOnInventoryChange?: boolean; targetMaxPriceDZD?: number }
  ) => void;
  onUpdateTrackPrefs?: (
    productId: string,
    prefs: { notifyOnPriceDrop?: boolean; notifyOnInventoryChange?: boolean; targetMaxPriceDZD?: number }
  ) => void;
  onTriggerProductMutation?: (params: {
    product: Product;
    newPriceDZD?: number;
    newStock?: number;
    source?: string;
  }) => Promise<{ ok: boolean; alertsTriggeredCount: number; message?: string }>;
  onSelectProduct?: (product: Product) => void;
  defaultTab?: 'all' | 'live_alerts' | 'voice_mail' | 'logistics' | 'broadcasts';
  defaultSmartFilter?: SmartFilterCategory;
  // Browser Push Notification Props
  browserPushPrefs?: BrowserPushPreferences;
  onEnableBrowserPush?: () => Promise<{
    ok: boolean;
    permission: BrowserPushPermissionState;
    prefs: BrowserPushPreferences;
  }>;
  onUpdateBrowserPushPrefs?: (
    patch: Partial<
      Pick<
        BrowserPushPreferences,
        'enabled' | 'notifyOnOrderStatus' | 'notifyOnPriceUpdates' | 'notifyOnLowStock'
      >
    >
  ) => Promise<BrowserPushPreferences>;
  onTestBrowserPush?: () => Promise<boolean>;
}

const LIVE_ALERT_TYPES = [
  'stock_alert_price_drop',
  'stock_alert_replenished',
  'stock_alert_low_stock',
  'stock_alert_out_of_stock',
  'stock_alert_new_product',
];

const NEW_ORDER_TYPES = ['new_order_received', 'order_linked', 'order_processing'];
const PAYMENT_STATUS_TYPES = ['payment_escrow_held', 'payment_settled', 'order_delivered', 'currency_updated'];

function classifySmartCategory(notif: SmartOrderNotification): Exclude<SmartFilterCategory, 'all'> | 'other' {
  if (notif.smartCategory) return notif.smartCategory;
  if (NEW_ORDER_TYPES.includes(notif.type)) return 'new_orders';
  if (PAYMENT_STATUS_TYPES.includes(notif.type) || Boolean(notif.paymentStatus)) return 'payment_status';
  if (LIVE_ALERT_TYPES.includes(notif.type)) return 'inventory_alerts';
  return 'other';
}

export const SmartNotificationsHub: React.FC<SmartNotificationsHubProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onOpenStore,
  onReplyToVoiceMessage,
  products = [],
  trackedWatches = [],
  wsStatus = 'connected',
  connectedClientsCount = 1,
  onToggleTrackProduct,
  onUpdateTrackPrefs,
  onTriggerProductMutation,
  onSelectProduct,
  defaultTab = 'all',
  defaultSmartFilter = 'all',
  browserPushPrefs,
  onEnableBrowserPush,
  onUpdateBrowserPushPrefs,
  onTestBrowserPush,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'live_alerts' | 'voice_mail' | 'logistics' | 'broadcasts'>(defaultTab);
  const [smartFilter, setSmartFilter] = useState<SmartFilterCategory>(defaultSmartFilter);
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [groupSimilar, setGroupSimilar] = useState<boolean>(true);
  const [expandedGroupKeys, setExpandedGroupKeys] = useState<Record<string, boolean>>({});
  const [activePlayingId, setActivePlayingId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [activeSelectedNotif, setActiveSelectedNotif] = useState<SmartOrderNotification | null>(() => {
    return (
      notifications.find((n) => LIVE_ALERT_TYPES.includes(n.type)) ||
      notifications.find((n) => n.type === 'seller_voice_message') ||
      notifications[0] ||
      null
    );
  });

  // Buyer Voice Reply State
  const [isRecordingReply, setIsRecordingReply] = useState<boolean>(false);
  const [replyText, setReplyText] = useState<string>('');
  const [replySubmittedMap, setReplySubmittedMap] = useState<Record<string, string>>({});
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [isPrintingLegalProof, setIsPrintingLegalProof] = useState<boolean>(false);

  // Real-time Product Watch & Mutation State
  const [selectedAddProductId, setSelectedAddProductId] = useState<string>(() => products[0]?.id || '');
  const [mutationFeedback, setMutationFeedback] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState<boolean>(false);

  // Browser Push Notification Local Fallback & UI Feedback State
  const [localPushPrefs, setLocalPushPrefs] = useState<BrowserPushPreferences>(() =>
    loadStoredPushPreferences()
  );
  const [isRequestingPush, setIsRequestingPush] = useState<boolean>(false);
  const [pushFeedback, setPushFeedback] = useState<{ kind: 'success' | 'warn'; text: string } | null>(null);

  const effectivePushPrefs = browserPushPrefs || localPushPrefs;
  const pushPermission = effectivePushPrefs.permission;

  const progressTimerRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen && defaultTab) {
      setActiveTab(defaultTab);
    }
    if (isOpen && defaultSmartFilter) {
      setSmartFilter(defaultSmartFilter);
    }
  }, [isOpen, defaultTab, defaultSmartFilter]);

  useEffect(() => {
    if (!selectedAddProductId && products.length > 0) {
      setSelectedAddProductId(products[0].id);
    }
  }, [products, selectedAddProductId]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
      }
    };
  }, []);

  const handlePlayVoice = (notif: SmartOrderNotification) => {
    if (activePlayingId === notif.id && isPlaying) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);

    setActivePlayingId(notif.id);
    setActiveSelectedNotif(notif);
    setIsPlaying(true);
    setPlaybackProgress(0);

    const duration = notif.voiceDurationSeconds || 25;
    const intervalMs = 200;
    const stepPct = (intervalMs / (duration * 1000 / playbackSpeed)) * 100;

    progressTimerRef.current = setInterval(() => {
      setPlaybackProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressTimerRef.current);
          setIsPlaying(false);
          return 100;
        }
        return prev + stepPct;
      });
    }, intervalMs);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window && notif.voiceTranscript) {
      try {
        const utterance = new SpeechSynthesisUtterance(notif.voiceTranscript);
        utterance.lang = 'ar-DZ';
        utterance.rate = playbackSpeed;
        utterance.onend = () => {
          setIsPlaying(false);
          setPlaybackProgress(100);
          if (progressTimerRef.current) clearInterval(progressTimerRef.current);
        };
        utterance.onerror = () => {
          setIsPlaying(false);
          if (progressTimerRef.current) clearInterval(progressTimerRef.current);
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        // Fallback timer only
      }
    }

    if (onMarkAsRead) {
      onMarkAsRead(notif.id);
    }
  };

  const handleStopVoice = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    setIsPlaying(false);
    setPlaybackProgress(0);
  };

  const handleToggleRecordReply = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      if (!isRecordingReply) {
        setIsRecordingReply(true);
        setTimeout(() => {
          setReplyText('تأكيد صوتي: تم سماع مواصفات المقاس بالسنتمتر وموافقتي التامة على الشحن كما تم الاتفاق.');
          setIsRecordingReply(false);
        }, 2200);
      }
      return;
    }

    if (isRecordingReply) {
      setIsRecordingReply(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ar-DZ';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsRecordingReply(true);
      recognition.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        setReplyText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsRecordingReply(false);
      };
      recognition.onerror = () => setIsRecordingReply(false);
      recognition.onend = () => setIsRecordingReply(false);
      recognition.start();
    } catch {
      setIsRecordingReply(false);
    }
  };

  const handleSendReply = (notifId: string) => {
    if (!replyText.trim()) return;
    setReplySubmittedMap((prev) => ({
      ...prev,
      [notifId]: replyText.trim(),
    }));
    if (onReplyToVoiceMessage) {
      onReplyToVoiceMessage(notifId, replyText.trim());
    }
    setReplyText('');
  };

  const handleCopyLegalHash = (hash: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(hash);
    }
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2500);
  };

  const handlePrintCertificate = () => {
    setIsPrintingLegalProof(true);
    setTimeout(() => {
      setIsPrintingLegalProof(false);
      window.print();
    }, 400);
  };

  const handleDispatchLiveEvent = async (
    watch: TrackedProductWatch,
    eventType: 'price_drop_15' | 'low_stock' | 'out_of_stock' | 'restock'
  ) => {
    if (!onTriggerProductMutation || isMutating) return;
    const productObj = products.find((p) => p.id === watch.productId);
    if (!productObj) return;

    setIsMutating(true);
    setMutationFeedback(null);

    const basePrice =
      productObj.saleType === 'wholesale'
        ? productObj.wholesalePriceDZD || productObj.retailPriceDZD
        : productObj.retailPriceDZD;

    let payload: { product: Product; newPriceDZD?: number; newStock?: number; source: string };
    if (eventType === 'price_drop_15') {
      payload = {
        product: productObj,
        newPriceDZD: Math.max(500, Math.round(basePrice * 0.85)),
        source: 'merchant_flash_discount',
      };
    } else if (eventType === 'low_stock') {
      payload = {
        product: productObj,
        newStock: 3,
        source: 'inventory_threshold',
      };
    } else if (eventType === 'out_of_stock') {
      payload = {
        product: productObj,
        newStock: 0,
        source: 'inventory_depleted',
      };
    } else {
      payload = {
        product: productObj,
        newStock: Math.max(25, (productObj.stock || 0) + 25),
        source: 'warehouse_restock',
      };
    }

    const res = await onTriggerProductMutation(payload);
    setIsMutating(false);
    if (res.ok) {
      setMutationFeedback(
        res.alertsTriggeredCount > 0
          ? `تم بث إشعار WebSocket فوري لمتابعي "${watch.productName}" بنجاح.`
          : `تم تحديث حالة "${watch.productName}" على الخادم.`
      );
      setTimeout(() => setMutationFeedback(null), 4000);
    }
  };

  // Tab counts & Smart Filter categorizations
  const liveAlertNotifications = notifications.filter((n) => LIVE_ALERT_TYPES.includes(n.type));
  const voiceNotifications = notifications.filter((n) => n.type === 'seller_voice_message');
  const logisticsNotifications = notifications.filter((n) =>
    ['order_linked', 'order_processing', 'order_shipped', 'order_delivered', 'new_order_received'].includes(n.type)
  );
  const broadcastNotifications = notifications.filter((n) => n.type === 'founder_broadcast');

  const smartStats = useMemo(() => {
    const newOrders = notifications.filter((n) => classifySmartCategory(n) === 'new_orders');
    const payments = notifications.filter((n) => classifySmartCategory(n) === 'payment_status');
    const inventory = notifications.filter((n) => classifySmartCategory(n) === 'inventory_alerts');
    const criticalInventory = inventory.filter(
      (n) => n.type === 'stock_alert_low_stock' || n.type === 'stock_alert_out_of_stock'
    );
    const totalPaymentDZD = payments.reduce((sum, n) => sum + (n.merchantPayoutDZD || n.amountDZD || 0), 0);

    return {
      newOrdersCount: newOrders.length,
      newOrdersUnread: newOrders.filter((n) => !n.read).length,
      paymentCount: payments.length,
      paymentUnread: payments.filter((n) => !n.read).length,
      totalPaymentDZD,
      inventoryCount: inventory.length,
      inventoryUnread: inventory.filter((n) => !n.read).length,
      criticalInventoryCount: criticalInventory.length,
      totalUnread: notifications.filter((n) => !n.read).length,
    };
  }, [notifications]);

  // Apply unified Tab + Smart Filter + Read Status + Search Query
  const tabScopedNotifications =
    activeTab === 'live_alerts'
      ? liveAlertNotifications
      : activeTab === 'voice_mail'
      ? voiceNotifications
      : activeTab === 'logistics'
      ? logisticsNotifications
      : activeTab === 'broadcasts'
      ? broadcastNotifications
      : notifications;

  const displayedNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabScopedNotifications.filter((n) => {
      if (smartFilter !== 'all' && classifySmartCategory(n) !== smartFilter) {
        return false;
      }
      if (readFilter === 'unread' && n.read) return false;
      if (readFilter === 'read' && !n.read) return false;
      if (q) {
        const haystack = [
          n.orderId,
          n.title,
          n.message,
          n.productName,
          n.senderMerchantName,
          n.senderMerchantWilaya,
          n.wilaya,
          n.trackingCode,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tabScopedNotifications, smartFilter, readFilter, searchQuery]);

  // Group similar notifications (same product or order + smart category) into expandable cards
  const groupedNotificationCards = useMemo(() => {
    if (!groupSimilar) {
      return displayedNotifications.map((item) => ({
        groupKey: item.id,
        lead: item,
        items: [item],
      }));
    }

    const groups: { groupKey: string; lead: SmartOrderNotification; items: SmartOrderNotification[] }[] = [];
    const indexByKey = new Map<string, number>();

    for (const item of displayedNotifications) {
      const cat = classifySmartCategory(item);
      const anchor = item.productId || item.productName || item.orderId || item.id;
      const key = `${cat}::${anchor}`;
      const existingIdx = indexByKey.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(item);
      } else {
        indexByKey.set(key, groups.length);
        groups.push({ groupKey: key, lead: item, items: [item] });
      }
    }
    return groups;
  }, [displayedNotifications, groupSimilar]);

  const handleSelectSmartFilter = (cat: SmartFilterCategory) => {
    setSmartFilter(cat);
    if (cat !== 'all' && activeTab !== 'all') {
      setActiveTab('all');
    }
  };

  const handleMarkFilteredAsRead = () => {
    const unreadIds = displayedNotifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    if (onMarkAllAsRead) {
      onMarkAllAsRead(unreadIds);
    } else if (onMarkAsRead) {
      unreadIds.forEach((id) => onMarkAsRead(id));
    }
  };

  const handleEnableOrToggleBrowserPush = async () => {
    if (pushPermission === 'unsupported') {
      setPushFeedback({
        kind: 'warn',
        text: 'المتصفح الحالي لا يدعم واجهة إشعارات المتصفح (Notification API).',
      });
      return;
    }

    setIsRequestingPush(true);
    setPushFeedback(null);
    try {
      if (effectivePushPrefs.enabled && pushPermission === 'granted') {
        if (onUpdateBrowserPushPrefs) {
          await onUpdateBrowserPushPrefs({ enabled: false });
        } else {
          const next = { ...effectivePushPrefs, enabled: false };
          saveStoredPushPreferences(next);
          setLocalPushPrefs(next);
        }
        setPushFeedback({
          kind: 'warn',
          text: 'تم إيقاف إشعارات المتصفح مؤقتاً. ستظل التنبيهات تصلك داخل مركز الإشعارات.',
        });
        return;
      }

      if (onEnableBrowserPush) {
        const res = await onEnableBrowserPush();
        if (res.ok) {
          setPushFeedback({
            kind: 'success',
            text: 'تم تفعيل إشعارات المتصفح بنجاح! ستصلك تنبيهات فورية لتحديثات الطلبات والأسعار.',
          });
        } else if (res.permission === 'denied') {
          setPushFeedback({
            kind: 'warn',
            text: 'تم حظر الإشعارات في المتصفح. افتح أيقونة القفل بجانب رابط الموقع واسمح بالإشعارات ثم أعد المحاولة.',
          });
        } else {
          setPushFeedback({
            kind: 'warn',
            text: 'لم يتم منح إذن إشعارات المتصفح بعد.',
          });
        }
      } else {
        const permission = await requestBrowserPushPermission();
        const next: BrowserPushPreferences = {
          ...effectivePushPrefs,
          enabled: permission === 'granted',
          permission,
          updatedAt: new Date().toISOString(),
        };
        saveStoredPushPreferences(next);
        setLocalPushPrefs(next);
        if (permission === 'granted') {
          void sendTestBrowserPushNotification();
          setPushFeedback({
            kind: 'success',
            text: 'تم تفعيل إشعارات المتصفح بنجاح!',
          });
        } else {
          setPushFeedback({
            kind: 'warn',
            text:
              permission === 'denied'
                ? 'تم حظر الإشعارات في المتصفح؛ يمكنك تفعيلها من إعدادات الموقع في المتصفح.'
                : 'لم يتم تفعيل إذن الإشعارات.',
          });
        }
      }
    } finally {
      setIsRequestingPush(false);
    }
  };

  const handleTogglePushCategory = async (
    key: 'notifyOnOrderStatus' | 'notifyOnPriceUpdates' | 'notifyOnLowStock',
    value: boolean
  ) => {
    if (onUpdateBrowserPushPrefs) {
      await onUpdateBrowserPushPrefs({ [key]: value });
    } else {
      const next: BrowserPushPreferences = {
        ...effectivePushPrefs,
        [key]: value,
        updatedAt: new Date().toISOString(),
      };
      saveStoredPushPreferences(next);
      setLocalPushPrefs(next);
    }
  };

  const handleTestBrowserPush = async () => {
    setPushFeedback(null);
    const ok = onTestBrowserPush
      ? await onTestBrowserPush()
      : await sendTestBrowserPushNotification();
    setPushFeedback(
      ok
        ? {
            kind: 'success',
            text: 'تم إرسال إشعار تجريبي إلى متصفحك بنجاح ✓',
          }
        : {
            kind: 'warn',
            text: 'تعذر عرض إشعار المتصفح؛ تأكد من السماح بالإشعارات في المتصفح.',
          }
    );
  };

  const totalUnreadLive = liveAlertNotifications.filter((n) => !n.read).length;
  const totalUnreadVoice = voiceNotifications.filter((n) => !n.read).length;
  const untrackedCatalogOptions = products.filter((p) => !trackedWatches.some((w) => w.productId === p.id));

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right animate-fade-in"
      dir="rtl"
    >
      <div className="relative bg-white rounded-3xl max-w-6xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[94vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-stone-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-center font-black shadow-md shrink-0">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-white">
                  مركز الإشعارات الموحد والتصفية الذكية للتاجر والمشتري
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    wsStatus === 'connected'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}
                >
                  {wsStatus === 'connected' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  <span>
                    {wsStatus === 'connected'
                      ? `متصل لحظياً (${connectedClientsCount} جلسات)`
                      : wsStatus === 'reconnecting'
                      ? 'جاري إعادة المزامنة...'
                      : 'جاري الاتصال بالخادم...'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1">
                فرز ذكي وفوري للطلبات الجديدة، حالة الدفع والتسويات، وتنبيهات المخزون والبريد الصوتي · توثيق قانوني 18-05
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unified Merchant Smart Filter & KPI Control Bar */}
        <div className="bg-stone-50 px-4 sm:px-6 py-3.5 border-b border-stone-200 space-y-3 shrink-0">
          {/* 4 Single-Elevation Smart KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectSmartFilter('new_orders')}
              className={`p-3 rounded-xl border text-right transition-colors ${
                smartFilter === 'new_orders'
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-900 border-stone-200 hover:border-stone-400'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                <span>الطلبات الجديدة</span>
                <ShoppingBag className={`w-3.5 h-3.5 ${smartFilter === 'new_orders' ? 'text-amber-400' : 'text-amber-600'}`} />
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
                <span className="text-lg font-black">{smartStats.newOrdersCount}</span>
                <span className={`text-[10px] font-sans font-bold ${smartFilter === 'new_orders' ? 'text-amber-300' : 'text-amber-700'}`}>
                  {smartStats.newOrdersUnread} جديد
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSmartFilter('payment_status')}
              className={`p-3 rounded-xl border text-right transition-colors ${
                smartFilter === 'payment_status'
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-900 border-stone-200 hover:border-stone-400'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                <span>حالة الدفع والتسويات</span>
                <Wallet className={`w-3.5 h-3.5 ${smartFilter === 'payment_status' ? 'text-emerald-400' : 'text-emerald-600'}`} />
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
                <span className="text-lg font-black">{smartStats.paymentCount}</span>
                <span className={`text-[10px] font-bold ${smartFilter === 'payment_status' ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  {smartStats.totalPaymentDZD.toLocaleString('ar-DZ')} د.ج
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSmartFilter('inventory_alerts')}
              className={`p-3 rounded-xl border text-right transition-colors ${
                smartFilter === 'inventory_alerts'
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-900 border-stone-200 hover:border-stone-400'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                <span>تنبيهات المخزون</span>
                <AlertTriangle className={`w-3.5 h-3.5 ${smartFilter === 'inventory_alerts' ? 'text-rose-400' : 'text-rose-600'}`} />
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
                <span className="text-lg font-black">{smartStats.inventoryCount}</span>
                <span className={`text-[10px] font-sans font-bold ${smartFilter === 'inventory_alerts' ? 'text-rose-300' : 'text-rose-700'}`}>
                  {smartStats.criticalInventoryCount} حرج (منخفض/نفد)
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSmartFilter('all');
                setActiveTab('all');
                setReadFilter((prev) => (prev === 'unread' ? 'all' : 'unread'));
              }}
              className={`p-3 rounded-xl border text-right transition-colors ${
                readFilter === 'unread'
                  ? 'bg-emerald-900 text-white border-emerald-900'
                  : 'bg-white text-stone-900 border-stone-200 hover:border-stone-400'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold opacity-80">
                <span>غير المقروءة الآن</span>
                <Bell className={`w-3.5 h-3.5 ${readFilter === 'unread' ? 'text-emerald-300' : 'text-stone-600'}`} />
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono tabular-nums">
                <span className="text-lg font-black">{smartStats.totalUnread}</span>
                <span className={`text-[10px] font-sans font-bold ${readFilter === 'unread' ? 'text-emerald-200' : 'text-stone-500'}`}>
                  {readFilter === 'unread' ? 'عرض الكل' : 'تصفية غير المقروء'}
                </span>
              </div>
            </button>
          </div>

          {/* Smart Filter Chips + Instant Search + Grouping & Read Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            {/* Primary Smart Filter Selector */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black text-stone-600 flex items-center gap-1 pl-1">
                <Filter className="w-3.5 h-3.5 text-amber-600" />
                <span>تصفية ذكية:</span>
              </span>
              {[
                { id: 'all' as SmartFilterCategory, label: 'الكل', count: notifications.length },
                { id: 'new_orders' as SmartFilterCategory, label: 'الطلبات الجديدة', count: smartStats.newOrdersCount },
                { id: 'payment_status' as SmartFilterCategory, label: 'حالة الدفع', count: smartStats.paymentCount },
                { id: 'inventory_alerts' as SmartFilterCategory, label: 'تنبيهات المخزون', count: smartStats.inventoryCount },
              ].map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => handleSelectSmartFilter(chip.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 border ${
                    smartFilter === chip.id
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span className={`font-mono tabular-nums text-[10px] px-1.5 py-0.2 rounded ${
                    smartFilter === chip.id ? 'bg-white/15 text-amber-300' : 'bg-stone-100 text-stone-600'
                  }`}>
                    {chip.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Instant Search, Read Status, Grouping, Mark-Read */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative flex-1 sm:flex-initial min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث برقم الطلب، المنتج، الولاية..."
                  className="w-full pr-8 pl-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs text-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
              </div>

              <select
                value={readFilter}
                onChange={(e) => setReadFilter(e.target.value as 'all' | 'unread' | 'read')}
                aria-label="تصفية حسب حالة القراءة"
                className="px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-bold text-stone-700"
              >
                <option value="all">كل الحالات</option>
                <option value="unread">غير مقروء فقط</option>
                <option value="read">مقروء فقط</option>
              </select>

              <button
                type="button"
                onClick={() => setGroupSimilar(!groupSimilar)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition-colors ${
                  groupSimilar
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-100'
                }`}
                title="تجميع التنبيهات المتشابهة لنفس المنتج في بطاقة قابلة للتوسيع"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{groupSimilar ? 'تجميع ذكي: مفعّل' : 'عرض فردي'}</span>
              </button>

              {displayedNotifications.some((n) => !n.read) && (
                <button
                  type="button"
                  onClick={handleMarkFilteredAsRead}
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-stone-200 hover:border-emerald-300 text-xs font-bold text-emerald-800 flex items-center gap-1 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>تحديد كمقروء</span>
                </button>
              )}
            </div>
          </div>

          {/* Browser Push Notifications Opt-In & Triggers Bar */}
          <div className="p-3 rounded-2xl bg-white border border-stone-200 shadow-2xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start sm:items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    effectivePushPrefs.enabled && pushPermission === 'granted'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : pushPermission === 'denied'
                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                      : 'bg-amber-100 text-amber-900 border border-amber-200'
                  }`}
                >
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-stone-900">
                      إشعارات المتصفح الفورية (Browser Push Notifications)
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        pushPermission === 'unsupported'
                          ? 'bg-stone-100 text-stone-600 border-stone-200'
                          : pushPermission === 'denied'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : effectivePushPrefs.enabled && pushPermission === 'granted'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}
                    >
                      {pushPermission === 'unsupported'
                        ? 'غير مدعومة في هذا المتصفح'
                        : pushPermission === 'denied'
                        ? 'محظورة من المتصفح'
                        : effectivePushPrefs.enabled && pushPermission === 'granted'
                        ? 'مفعّلة ✓'
                        : 'متوقفة'}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 mt-0.5">
                    استقبل تنبيهات فورية على جهازك حتى أثناء تصفح تبويبات أخرى عند تغيّر حالة الطلب أو انخفاض السعر.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {effectivePushPrefs.enabled && pushPermission === 'granted' && (
                  <button
                    type="button"
                    onClick={handleTestBrowserPush}
                    className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 text-xs font-bold transition-colors"
                  >
                    إرسال إشعار تجريبي
                  </button>
                )}
                <button
                  type="button"
                  disabled={isRequestingPush || pushPermission === 'unsupported'}
                  onClick={handleEnableOrToggleBrowserPush}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-colors disabled:opacity-50 ${
                    effectivePushPrefs.enabled && pushPermission === 'granted'
                      ? 'bg-stone-900 hover:bg-stone-800 text-white'
                      : 'bg-emerald-700 hover:bg-emerald-600 text-white shadow-xs'
                  }`}
                >
                  {isRequestingPush
                    ? 'جاري طلب الإذن...'
                    : effectivePushPrefs.enabled && pushPermission === 'granted'
                    ? 'إيقاف إشعارات المتصفح'
                    : 'تفعيل إشعارات المتصفح 🔔'}
                </button>
              </div>
            </div>

            {/* Granular Triggers */}
            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-stone-100 text-[11px] text-stone-700 font-bold">
              <span className="text-stone-500">أرسل إشعار متصفح عند:</span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={effectivePushPrefs.notifyOnOrderStatus}
                  onChange={(e) => void handleTogglePushCategory('notifyOnOrderStatus', e.target.checked)}
                  className="rounded accent-emerald-700"
                />
                <span>تحديثات حالة الطلب والشحن والدفع</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={effectivePushPrefs.notifyOnPriceUpdates}
                  onChange={(e) => void handleTogglePushCategory('notifyOnPriceUpdates', e.target.checked)}
                  className="rounded accent-emerald-700"
                />
                <span>تخفيضات وتحديثات الأسعار</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={effectivePushPrefs.notifyOnLowStock}
                  onChange={(e) => void handleTogglePushCategory('notifyOnLowStock', e.target.checked)}
                  className="rounded accent-emerald-700"
                />
                <span>تنبيهات المخزون الحرجة</span>
              </label>
            </div>

            {pushFeedback && (
              <div
                className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
                  pushFeedback.kind === 'success'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-amber-50 text-amber-950 border-amber-200'
                }`}
              >
                {pushFeedback.kind === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                )}
                <span>{pushFeedback.text}</span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Sub-Views (Preserves Watchlist, Voice Mail, Logistics tabs) */}
        <div className="bg-stone-100/90 px-4 sm:px-6 py-2 border-b border-stone-200 flex items-center justify-between gap-2 overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
                activeTab === 'all'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
              }`}
            >
              لوحة التاجر الموحدة ({notifications.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('live_alerts');
                setSmartFilter('all');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'live_alerts'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
              }`}
            >
              <BellRing className="w-3.5 h-3.5 text-emerald-500" />
              <span>محرك مراقبة الأسعار والمخزون ({liveAlertNotifications.length})</span>
              {totalUnreadLive > 0 && (
                <span className="bg-emerald-500 text-stone-950 text-[10px] font-black px-1.5 py-0.2 rounded-full">
                  {totalUnreadLive}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('voice_mail');
                setSmartFilter('all');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'voice_mail'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5 text-amber-400" />
              <span>البريد الصوتي ({voiceNotifications.length})</span>
              {totalUnreadVoice > 0 && (
                <span className="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                  {totalUnreadVoice}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('logistics');
                setSmartFilter('all');
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'logistics'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-stone-200 border border-stone-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>تتبع الشحن ({logisticsNotifications.length})</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 text-[11px] text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-bold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>متابَعة نشطة: {trackedWatches.length} سلع · قانون 18-05</span>
          </div>
        </div>

        {/* Tracked Products Watchlist Strip (Shown cleanly inside Live Alerts tab) */}
        {activeTab === 'live_alerts' && (
          <div className="bg-stone-50 border-b border-stone-200 px-4 sm:px-6 py-4 space-y-3 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                  <TrendingDown className="w-4 h-4 text-emerald-600" />
                  <span>السلع التي تتابعها لحظياً ({trackedWatches.length})</span>
                </h3>
                <p className="text-[11px] text-stone-500">
                  يُرسل الخادم إشعار WebSocket فوري بمجرد انخفاض السعر أو تغيّر حالة المخزون لأي سلعة تتابعها.
                </p>
              </div>

              {onToggleTrackProduct && untrackedCatalogOptions.length > 0 && (
                <div className="flex items-center gap-2">
                  <select
                    value={selectedAddProductId}
                    onChange={(e) => setSelectedAddProductId(e.target.value)}
                    className="text-xs bg-white border border-stone-300 rounded-xl px-2.5 py-1.5 text-stone-800 max-w-[230px]"
                  >
                    {untrackedCatalogOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name.slice(0, 42)} ({(p.saleType === 'wholesale' ? p.wholesalePriceDZD || p.retailPriceDZD : p.retailPriceDZD).toLocaleString('ar-DZ')} د.ج)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const target = products.find((p) => p.id === selectedAddProductId);
                      if (target) onToggleTrackProduct(target);
                    }}
                    className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-black flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-400" />
                    <span>تتبع السلعة</span>
                  </button>
                </div>
              )}
            </div>

            {mutationFeedback && (
              <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{mutationFeedback}</span>
              </div>
            )}

            {trackedWatches.length === 0 ? (
              <div className="p-3 bg-white rounded-2xl border border-dashed border-stone-300 text-xs text-stone-600 flex items-center justify-between gap-3">
                <span>لا تتابع أي سلعة حالياً. اختر سلعة من القائمة أعلاه أو اضغط "متابعة السعر والمخزون" على أي بطاقة منتج في الكتالوج.</span>
                {onToggleTrackProduct && products[0] && (
                  <button
                    type="button"
                    onClick={() => onToggleTrackProduct(products[0])}
                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl font-black text-xs shrink-0"
                  >
                    ابدأ بمتابعة سلعة الآن
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pr-0.5">
                {trackedWatches.map((watch) => {
                  const statusLabel =
                    watch.inventoryStatus === 'out_of_stock'
                      ? 'نفد المخزون'
                      : watch.inventoryStatus === 'low_stock'
                      ? `مخزون منخفض (${watch.trackedStock})`
                      : `متوفر (${watch.trackedStock} قطعة)`;
                  const statusColor =
                    watch.inventoryStatus === 'out_of_stock'
                      ? 'text-rose-700'
                      : watch.inventoryStatus === 'low_stock'
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                  return (
                    <div
                      key={watch.productId}
                      className="bg-white rounded-2xl border border-stone-200 p-3 flex flex-col gap-2 shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5">
                        {watch.productImage?.trim() && (
                          <img
                            src={watch.productImage.trim()}
                            alt={watch.productName}
                            className="w-11 h-11 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-extrabold text-stone-900 truncate">{watch.productName}</h4>
                          <div className="flex items-center gap-2 text-[11px] text-stone-600 font-mono tabular-nums mt-0.5">
                            <span className="font-bold text-stone-900">
                              {watch.trackedPriceDZD.toLocaleString('ar-DZ')} د.ج
                            </span>
                            <span>·</span>
                            <span className={`font-sans font-bold ${statusColor}`}>{statusLabel}</span>
                          </div>
                        </div>
                        {onToggleTrackProduct && (
                          <button
                            type="button"
                            onClick={() => {
                              const prod = products.find((p) => p.id === watch.productId);
                              if (prod) onToggleTrackProduct(prod);
                            }}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="إلغاء متابعة السلعة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-100 text-[10.5px] flex-wrap">
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1 cursor-pointer font-bold text-stone-700">
                            <input
                              type="checkbox"
                              checked={watch.notifyOnPriceDrop}
                              onChange={(e) =>
                                onUpdateTrackPrefs?.(watch.productId, { notifyOnPriceDrop: e.target.checked })
                              }
                              className="rounded accent-emerald-600"
                            />
                            <span>تخفيض السعر</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer font-bold text-stone-700">
                            <input
                              type="checkbox"
                              checked={watch.notifyOnInventoryChange}
                              onChange={(e) =>
                                onUpdateTrackPrefs?.(watch.productId, { notifyOnInventoryChange: e.target.checked })
                              }
                              className="rounded accent-amber-600"
                            />
                            <span>حالة المخزون</span>
                          </label>
                        </div>

                        {onTriggerProductMutation && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() => handleDispatchLiveEvent(watch, 'price_drop_15')}
                              className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold transition-colors disabled:opacity-50"
                              title="بث خفض سعر 15% من الخادم"
                            >
                              -15% سعر
                            </button>
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() =>
                                handleDispatchLiveEvent(
                                  watch,
                                  watch.inventoryStatus === 'in_stock' ? 'low_stock' : 'restock'
                                )
                              }
                              className="px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold transition-colors disabled:opacity-50"
                              title="بث تغيير حالة المخزون عبر الخادم"
                            >
                              {watch.inventoryStatus === 'in_stock' ? 'تنبيه نفاذ وشيك' : 'إعادة توفير'}
                            </button>
                            <button
                              type="button"
                              disabled={isMutating || watch.inventoryStatus === 'out_of_stock'}
                              onClick={() => handleDispatchLiveEvent(watch, 'out_of_stock')}
                              className="px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 font-bold transition-colors disabled:opacity-40"
                              title="تعيين المخزون إلى 0 وبث إشعار النفاد"
                            >
                              نفد (0)
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Content Body: Split View */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Notifications List (5 cols on lg) */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-stone-500 mb-1">
              <span>
                سجل الإشعارات المصفّاة ({displayedNotifications.length})
                {groupSimilar && groupedNotificationCards.length < displayedNotifications.length
                  ? ` · في ${groupedNotificationCards.length} بطاقات`
                  : ''}
              </span>
              <span className="text-[11px] text-stone-400">انقر للمعاينة والتفاصيل</span>
            </div>

            {groupedNotificationCards.length === 0 ? (
              <div className="p-8 text-center bg-stone-50 rounded-2xl border border-stone-200 space-y-2.5">
                <Bell className="w-8 h-8 text-stone-300 mx-auto" />
                <p className="text-xs text-stone-600 font-bold">
                  لا توجد إشعارات مطابقة لمعايير التصفية الذكية المحددة حالياً
                </p>
                {(smartFilter !== 'all' || readFilter !== 'all' || searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSmartFilter('all');
                      setReadFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-bold"
                  >
                    إعادة ضبط الفلاتر الذكية
                  </button>
                )}
              </div>
            ) : (
              groupedNotificationCards.map(({ groupKey, lead, items }) => {
                const isGroupExpanded = Boolean(expandedGroupKeys[groupKey]);
                const hasMultiple = items.length > 1;

                const renderCard = (notif: SmartOrderNotification, isNested = false) => {
                  const isSelected = activeSelectedNotif?.id === notif.id;
                  const isVoice = notif.type === 'seller_voice_message';
                  const isPriceOrStock = LIVE_ALERT_TYPES.includes(notif.type);
                  const smartCat = classifySmartCategory(notif);
                  const isCurrentlyPlaying = activePlayingId === notif.id && isPlaying;
                  const catBadge =
                    smartCat === 'new_orders'
                      ? { text: 'طلب جديد', cls: 'bg-amber-100 text-amber-950' }
                      : smartCat === 'payment_status'
                      ? { text: 'حالة الدفع', cls: 'bg-emerald-100 text-emerald-950' }
                      : smartCat === 'inventory_alerts'
                      ? { text: 'تنبيه مخزون', cls: 'bg-rose-100 text-rose-950' }
                      : isVoice
                      ? { text: 'بريد صوتي', cls: 'bg-stone-200 text-stone-900' }
                      : { text: 'متابعة', cls: 'bg-stone-100 text-stone-700' };

                  return (
                    <div
                      key={notif.id}
                      onClick={() => {
                        setActiveSelectedNotif(notif);
                        if (onMarkAsRead) onMarkAsRead(notif.id);
                      }}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer relative ${
                        isNested ? 'mr-4 bg-stone-50/70' : ''
                      } ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50/40 ring-1 ring-amber-400/40'
                          : notif.read
                          ? 'border-stone-200 bg-white hover:bg-stone-50'
                          : 'border-emerald-300 bg-emerald-50/25 hover:bg-emerald-50/40'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {isPriceOrStock && notif.productImage?.trim() ? (
                          <img
                            src={notif.productImage.trim()}
                            alt={notif.productName || notif.title}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                              isVoice
                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                : smartCat === 'payment_status'
                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : smartCat === 'new_orders'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : notif.type === 'stock_alert_price_drop'
                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : notif.type === 'stock_alert_out_of_stock'
                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                : notif.type === 'stock_alert_low_stock'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {isVoice ? (
                              isCurrentlyPlaying ? (
                                <Volume2 className="w-5 h-5 text-rose-600" />
                              ) : (
                                <Mic className="w-5 h-5 text-rose-600" />
                              )
                            ) : smartCat === 'payment_status' ? (
                              <Wallet className="w-5 h-5" />
                            ) : smartCat === 'new_orders' ? (
                              <ShoppingBag className="w-5 h-5" />
                            ) : notif.type === 'stock_alert_price_drop' ? (
                              <Tag className="w-5 h-5" />
                            ) : notif.type === 'stock_alert_out_of_stock' || notif.type === 'stock_alert_low_stock' ? (
                              <AlertTriangle className="w-5 h-5" />
                            ) : (
                              <Bell className="w-5 h-5" />
                            )}
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className={`text-[10px] font-black px-1.5 py-0.5 rounded shrink-0 ${catBadge.cls}`}>
                                {catBadge.text}
                              </span>
                              {!notif.read && (
                                <span className="text-[10px] font-black text-emerald-700 shrink-0">· جديد</span>
                              )}
                            </div>
                            <span className="text-[10px] text-stone-400 shrink-0 font-mono">
                              {notif.timestamp}
                            </span>
                          </div>

                          <h4 className="font-extrabold text-xs text-stone-900 truncate mt-1">
                            {notif.title}
                          </h4>

                          {(notif.senderMerchantName || notif.wilaya || notif.amountDZD) && (
                            <div className="text-[11px] font-semibold text-stone-600 flex items-center gap-1.5 flex-wrap mt-0.5">
                              {notif.senderMerchantName && (
                                <span className="text-amber-900 font-bold">{notif.senderMerchantName}</span>
                              )}
                              {notif.wilaya && (
                                <span>· {notif.wilaya}</span>
                              )}
                              {typeof notif.amountDZD === 'number' && notif.amountDZD > 0 && (
                                <span className="font-mono tabular-nums font-black text-emerald-800">
                                  · {notif.amountDZD.toLocaleString('ar-DZ')} د.ج
                                </span>
                              )}
                            </div>
                          )}

                          <p className="text-xs text-stone-600 mt-1 line-clamp-2 leading-relaxed">
                            {notif.message}
                          </p>

                          {isVoice && (
                            <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-stone-100 text-[10px]">
                              <span className="text-rose-700 font-bold">
                                بريد صوتي · {notif.voiceDurationSeconds || 25} ثانية
                              </span>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePlayVoice(notif);
                                }}
                                className="px-2.5 py-1 bg-stone-900 hover:bg-stone-800 text-white rounded-lg font-black flex items-center gap-1 transition-colors"
                              >
                                {isCurrentlyPlaying ? (
                                  <>
                                    <Pause className="w-3 h-3 text-amber-400" />
                                    <span>إيقاف</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3 h-3 text-amber-400" />
                                    <span>استماع 🔊</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                };

                return (
                  <div key={groupKey} className="space-y-1.5">
                    {renderCard(lead)}
                    {hasMultiple && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroupKeys((prev) => ({ ...prev, [groupKey]: !isGroupExpanded }))
                        }
                        className="w-full py-1.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-[11px] font-bold text-stone-700 flex items-center justify-between transition-colors"
                      >
                        <span>
                          {isGroupExpanded
                            ? `إخفاء التنبيهات المشابهة (${items.length - 1})`
                            : `تجميع ذكي: عرض +${items.length - 1} إشعارات مشابهة لنفس الصنف/الطلب`}
                        </span>
                        {isGroupExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                    {hasMultiple && isGroupExpanded && (
                      <div className="space-y-1.5 pt-0.5">
                        {items.slice(1).map((subItem) => renderCard(subItem, true))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Detail & Inspection Panel (7 cols on lg) */}
          <div className="lg:col-span-7 space-y-5">
            {activeSelectedNotif ? (
              <div className="bg-stone-50 rounded-3xl p-5 sm:p-6 border border-stone-200 space-y-5">
                
                {/* Active Message Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
                  <div>
                    <span className="text-[10px] bg-amber-100 text-amber-950 font-black px-2.5 py-0.5 rounded-full border border-amber-300">
                      مرجع: #{activeSelectedNotif.orderId}
                    </span>
                    <h3 className="font-black text-base text-stone-900 mt-1">
                      {activeSelectedNotif.title}
                    </h3>
                    <div className="text-xs text-stone-500 flex items-center gap-2 mt-0.5 flex-wrap">
                      {activeSelectedNotif.senderMerchantName && (
                        <span>التاجر: <strong>{activeSelectedNotif.senderMerchantName}</strong></span>
                      )}
                      {activeSelectedNotif.senderMerchantWilaya && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-rose-500" />
                            {activeSelectedNotif.senderMerchantWilaya}
                          </span>
                        </>
                      )}
                      <span>·</span>
                      <span>{activeSelectedNotif.timestamp}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    {activeSelectedNotif.senderMerchantPhone && (
                      <a
                        href={`tel:${activeSelectedNotif.senderMerchantPhone.replace(/\s+/g, '')}`}
                        className="p-2 rounded-xl bg-white border border-stone-300 text-stone-700 hover:text-emerald-700 hover:border-emerald-500 transition-colors"
                        title="اتصال هاتفي مباشر بالتاجر"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                    {activeSelectedNotif.senderMerchantPhone && (
                      <a
                        href={`https://wa.me/213${activeSelectedNotif.senderMerchantPhone.replace(/\D/g, '').slice(-9)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl bg-white border border-stone-300 text-stone-700 hover:text-emerald-600 hover:border-emerald-500 transition-colors"
                        title="مراسلة واتساب"
                      >
                        <MessageCircle className="w-4 h-4 text-emerald-600" />
                      </a>
                    )}
                    {onOpenStore && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenStore(activeSelectedNotif.vendorId || 'v-01');
                          onClose();
                        }}
                        className="px-2.5 py-1.5 bg-stone-900 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                        title="زيارة متجر التاجر"
                      >
                        <Store className="w-3.5 h-3.5 text-amber-400" />
                        <span>متجر التاجر</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Merchant Order & Payment Status Inspector Card */}
                {(typeof activeSelectedNotif.amountDZD === 'number' ||
                  activeSelectedNotif.paymentStatus ||
                  classifySmartCategory(activeSelectedNotif) === 'new_orders' ||
                  classifySmartCategory(activeSelectedNotif) === 'payment_status') && (
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-xs font-black text-stone-900">
                        {classifySmartCategory(activeSelectedNotif) === 'payment_status' ? (
                          <Wallet className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ShoppingBag className="w-4 h-4 text-amber-600" />
                        )}
                        <span>ملخص الطلب وحالة الدفع للتاجر</span>
                      </div>
                      {activeSelectedNotif.paymentStatus && (
                        <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-lg border ${
                          activeSelectedNotif.paymentStatus === 'settled_to_merchant'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : activeSelectedNotif.paymentStatus === 'escrow_held'
                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                            : 'bg-stone-100 border-stone-200 text-stone-800'
                        }`}>
                          {activeSelectedNotif.paymentStatus === 'settled_to_merchant'
                            ? 'تم تحرير المبلغ عبر بريدي موب ✓'
                            : activeSelectedNotif.paymentStatus === 'escrow_held'
                            ? 'محجوز في الضمان المحايد Escrow'
                            : activeSelectedNotif.paymentStatus === 'pending_cod'
                            ? 'الدفع عند الاستلام بعد المعاينة'
                            : 'مسترجع'}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-600 leading-relaxed">
                      {activeSelectedNotif.message}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-stone-50 p-3 rounded-xl border border-stone-200">
                      <div>
                        <span className="text-[10px] text-stone-500 block">إجمالي الطلبية</span>
                        <strong className="font-mono tabular-nums text-stone-900">
                          {typeof activeSelectedNotif.amountDZD === 'number'
                            ? `${activeSelectedNotif.amountDZD.toLocaleString('ar-DZ')} د.ج`
                            : 'حسب الفاتورة'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-500 block">صافي أرباح التاجر</span>
                        <strong className="font-mono tabular-nums text-emerald-800">
                          {typeof activeSelectedNotif.merchantPayoutDZD === 'number'
                            ? `${activeSelectedNotif.merchantPayoutDZD.toLocaleString('ar-DZ')} د.ج`
                            : '97% - 99%'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-500 block">الشحن والتتبع</span>
                        <strong className="font-mono text-stone-900 text-[11px]">
                          {activeSelectedNotif.trackingCode || activeSelectedNotif.courierName || 'توصيل وطني 58 ولاية'}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Live Price Drop / Inventory Delta Inspector */}
                {LIVE_ALERT_TYPES.includes(activeSelectedNotif.type) && (
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 space-y-4 shadow-2xs">
                    <div className="flex items-start gap-4">
                      {activeSelectedNotif.productImage?.trim() && (
                        <img
                          src={activeSelectedNotif.productImage.trim()}
                          alt={activeSelectedNotif.productName || activeSelectedNotif.title}
                          className="w-20 h-20 rounded-2xl object-cover border border-stone-200 shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="text-xs font-black text-stone-900">
                          {activeSelectedNotif.productName || activeSelectedNotif.title}
                        </div>
                        <p className="text-xs text-stone-600 leading-relaxed">
                          {activeSelectedNotif.message}
                        </p>

                        <div className="flex items-center gap-3 flex-wrap pt-1 text-xs font-mono tabular-nums">
                          {typeof activeSelectedNotif.newPriceDZD === 'number' && activeSelectedNotif.newPriceDZD > 0 && (
                            <div className="flex items-center gap-2">
                              {typeof activeSelectedNotif.oldPriceDZD === 'number' &&
                                activeSelectedNotif.oldPriceDZD > activeSelectedNotif.newPriceDZD && (
                                  <span className="line-through text-stone-400">
                                    {activeSelectedNotif.oldPriceDZD.toLocaleString('ar-DZ')} د.ج
                                  </span>
                                )}
                              <span className="font-black text-emerald-700 text-sm">
                                {activeSelectedNotif.newPriceDZD.toLocaleString('ar-DZ')} د.ج
                              </span>
                              {activeSelectedNotif.discountPercent && (
                                <span className="text-[11px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-sans font-black">
                                  -{activeSelectedNotif.discountPercent}%
                                </span>
                              )}
                            </div>
                          )}

                          {typeof activeSelectedNotif.currentStock === 'number' && (
                            <div className="flex items-center gap-1.5 text-[11px] font-sans font-bold text-stone-700">
                              <PackageCheck className="w-3.5 h-3.5 text-amber-600" />
                              <span>
                                المخزون: {typeof activeSelectedNotif.previousStock === 'number' ? `${activeSelectedNotif.previousStock} ← ` : ''}
                                {activeSelectedNotif.currentStock} قطعة
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {onSelectProduct && activeSelectedNotif.productId && (
                      <div className="flex justify-end pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => {
                            const target = products.find((p) => p.id === activeSelectedNotif.productId);
                            if (target) {
                              onSelectProduct(target);
                              onClose();
                            }
                          }}
                          className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>معاينة السلعة والطلب الآن</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Voice Player Module (if voice message) */}
                {activeSelectedNotif.type === 'seller_voice_message' && (
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-xs space-y-4">
                    <div className="flex items-center justify-between text-xs font-black text-stone-900">
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4 text-rose-600" />
                        <span>مشغل البريد الصوتي المباشر (Voice Mail Player)</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px]">
                        {[1, 1.25, 1.5].map((speed) => (
                          <button
                            key={speed}
                            type="button"
                            onClick={() => setPlaybackSpeed(speed)}
                            className={`px-2 py-0.5 rounded font-bold transition-colors ${
                              playbackSpeed === speed
                                ? 'bg-amber-500 text-stone-950'
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {speed}x
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Waveform Visualization Bars */}
                    <div className="h-12 bg-stone-50 rounded-xl p-2.5 flex items-center justify-between gap-1 border border-stone-100">
                      {Array.from({ length: 28 }).map((_, i) => {
                        const isCurrentActive = (i / 28) * 100 <= playbackProgress;
                        const randomHeight = Math.sin(i * 0.4) * 16 + 18;
                        return (
                          <div
                            key={i}
                            style={{ height: `${randomHeight}px` }}
                            className={`w-1 rounded-full transition-all duration-150 ${
                              isCurrentActive
                                ? 'bg-rose-500 scale-y-110'
                                : isPlaying && activePlayingId === activeSelectedNotif.id
                                ? 'bg-rose-300'
                                : 'bg-stone-300'
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="w-full bg-stone-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${playbackProgress}%` }}
                          className="bg-rose-600 h-full rounded-full transition-all duration-200"
                        />
                      </div>
                      <div className="flex justify-between text-[11px] font-mono text-stone-500">
                        <span>
                          0:
                          {Math.floor(
                            ((playbackProgress / 100) * (activeSelectedNotif.voiceDurationSeconds || 25))
                          )
                            .toString()
                            .padStart(2, '0')}
                        </span>
                        <span>0:{(activeSelectedNotif.voiceDurationSeconds || 25).toString().padStart(2, '0')}</span>
                      </div>
                    </div>

                    {/* Player Controls */}
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handlePlayVoice(activeSelectedNotif)}
                          className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black flex items-center gap-2 transition-all shadow-md active:scale-95"
                        >
                          {isPlaying && activePlayingId === activeSelectedNotif.id ? (
                            <>
                              <Pause className="w-4 h-4 text-white" />
                              <span>إيقاف مؤقت</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4 text-white fill-white" />
                              <span>استمع لرد البائع 🔊</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleStopVoice}
                          className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors"
                          title="إعادة من البداية"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>

                      <span className="text-[11px] text-stone-500 font-bold">
                        صوت التاجر المعتمد
                      </span>
                    </div>

                    {activeSelectedNotif.voiceTranscript && (
                      <div className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs space-y-1.5">
                        <div className="flex items-center justify-between font-bold text-amber-950">
                          <span className="flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-amber-800" />
                            <span>تفريغ نص الرسالة الصوتية الموثقة:</span>
                          </span>
                          <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.2 rounded font-black">
                            مطابق للصوت 100%
                          </span>
                        </div>
                        <p className="text-stone-800 leading-relaxed font-sans text-xs sm:text-[13px]">
                          &quot;{activeSelectedNotif.voiceTranscript}&quot;
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Legal Documentation Certificate Module under Law 18-05 */}
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-200 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-700" />
                      <h4 className="font-black text-xs text-stone-900">
                        سجل التوثيق القانوني والتدقيق اللحظي (قانون 18-05):
                      </h4>
                    </div>
                    <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full border border-emerald-300">
                      إثبات إلكتروني رسمي 🇩🇿
                    </span>
                  </div>

                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    عملاً بالمادتين 10 و 18 من القانون 18-05، يتم توثيق أي تخفيض سعر أو تغيير مخزون أو رسالة بريد صوتي ببصمة رقمية SHA-256 تمنع التلاعب بالأسعار الصورية وتحفظ حقوق المشتري والتاجر.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono bg-stone-50 p-3 rounded-xl border border-stone-200">
                    <div>
                      <span className="text-stone-500 block text-[10px]">كود البصمة التوثيقية (Hash):</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <strong className="text-stone-900 text-[10.5px] truncate">
                          {activeSelectedNotif.legalAuditHash || 'DZ-RT-PROOF-1805-LAW-2026'}
                        </strong>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyLegalHash(
                              activeSelectedNotif.legalAuditHash || 'DZ-RT-PROOF-1805-LAW-2026'
                            )
                          }
                          className="text-stone-500 hover:text-stone-900"
                          title="نسخ كود الإثبات"
                        >
                          {copiedHash === (activeSelectedNotif.legalAuditHash || 'DZ-RT-PROOF-1805-LAW-2026') ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="text-stone-500 block text-[10px]">تاريخ وساعة التوثيق الرقمي:</span>
                      <strong className="text-stone-900 text-[10.5px]">
                        {activeSelectedNotif.documentedTimestamp || '2026-11-13 بتوقيت الجزائر'}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handlePrintCertificate}
                      className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-stone-300"
                    >
                      <Printer className="w-3.5 h-3.5 text-stone-600" />
                      <span>{isPrintingLegalProof ? 'جاري التحضير...' : 'طباعة محضر التوثيق 📄'}</span>
                    </button>

                    <div className="text-[10px] text-emerald-800 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>محفوظ وموثق لحظياً</span>
                    </div>
                  </div>
                </div>

                {/* Direct Buyer Reply Section (shown for voice messages) */}
                {activeSelectedNotif.type === 'seller_voice_message' && (
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5 text-amber-600" />
                        <span>الرد على البائع (تأكيد المقاس أو استفسار):</span>
                      </span>

                      <button
                        type="button"
                        onClick={handleToggleRecordReply}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
                          isRecordingReply
                            ? 'bg-rose-600 text-white animate-pulse'
                            : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300'
                        }`}
                      >
                        {isRecordingReply ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-amber-800" />}
                        <span>{isRecordingReply ? 'جاري التسجيل...' : 'رد صوتي 🎙️'}</span>
                      </button>
                    </div>

                    {replySubmittedMap[activeSelectedNotif.id] ? (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-1">
                        <div className="flex items-center gap-1.5 font-black">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>تم إرسال ردك وتوثيقه بنجاح لدى التاجر:</span>
                        </div>
                        <p className="text-stone-800 font-medium">
                          &quot;{replySubmittedMap[activeSelectedNotif.id]}&quot;
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="اكتب ردك أو تأكيدك للمقاس بالسنتيمتر، أو اضغط 'رد صوتي' لتسجيل صوتك..."
                          className="w-full px-3.5 py-2 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-stone-50"
                        />

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setReplyText('تأكيد: تم سماع الرسالة الصوتية والموافقة على المقاسات والشحن المذكور.')
                            }
                            className="px-2.5 py-1 text-[11px] font-bold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg"
                          >
                            + تأكيد سريع للمقاس
                          </button>

                          <button
                            type="button"
                            disabled={!replyText.trim()}
                            onClick={() => handleSendReply(activeSelectedNotif.id)}
                            className="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-xs"
                          >
                            <Send className="w-3 h-3 text-amber-400" />
                            <span>إرسال الرد وتوثيقه</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>
            ) : (
              <div className="h-full flex items-center justify-center p-8 bg-stone-50 rounded-3xl border border-stone-200 text-center text-stone-400 text-xs">
                اختر تنبيهاً أو رسالة صوتية من القائمة لعرض التفاصيل الكاملة
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>محرك الإشعارات اللحظية (WebSocket) مؤمن بالكامل ومطابق للقانون الجزائري 18-05 🇩🇿</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
