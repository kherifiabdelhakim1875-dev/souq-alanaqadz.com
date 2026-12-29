import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Radio,
  RefreshCw,
  Send,
  Plus,
  ShieldCheck,
  KeyRound,
  Activity,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Lock,
  Layers,
  Tag,
  ArrowUpLeft,
} from 'lucide-react';
import { Product } from '../types';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { ALGERIAN_WILAYAS } from '../data/mockData';

type StreamChannelType =
  | 'buyer_inspection'
  | 'merchant_wholesale'
  | 'partners_logistics'
  | 'catalog_live_feed';

type StreamActorRole = 'buyer' | 'merchant' | 'partner' | 'platform_sync' | 'visitor';

type StreamFeedGroup = 'timeline' | 'catalog_arrivals' | 'partners_logistics' | 'google_index';

interface StreamChannelRecord {
  id: string;
  streamCid: string;
  title: string;
  channelType: StreamChannelType;
  wilaya: string;
  productId?: string;
  productName?: string;
  cmSpecNote?: string;
  lawStatus: string;
  createdAtIso: string;
  lastActivityAtIso: string;
  messageCount: number;
}

interface StreamChannelMessage {
  id: string;
  clientMessageId?: string;
  channelId: string;
  senderName: string;
  senderRole: StreamActorRole;
  text: string;
  attachedProductId?: string;
  attachedProductName?: string;
  attachedPriceDZD?: number;
  piiRedacted: boolean;
  lawVerified: boolean;
  createdAtIso: string;
  createdAtAr: string;
  pendingOptimistic?: boolean;
}

interface StreamActivityEvent {
  id: string;
  actor: string;
  verb: string;
  object: string;
  feedGroup: StreamFeedGroup;
  titleAr: string;
  summaryAr: string;
  wilaya: string;
  productId?: string;
  productName?: string;
  timestampIso: string;
  timestampAr: string;
  lawBadge: string;
}

interface StreamStatusResponse {
  success?: boolean;
  streamCloudConfigured: boolean;
  streamAppIdConfigured: boolean;
  engineMode: 'stream_cloud_plus_local_bridge' | 'built_in_realtime_ws_sse';
  activeSseClients: number;
  activeWsClients: number;
  channelsCount: number;
  channels: StreamChannelRecord[];
  messagesByChannel: Record<string, StreamChannelMessage[]>;
  activityFeed: StreamActivityEvent[];
  tokensIssuedCount: number;
  webhookDeliveriesCount: number;
  syncCount: number;
  lastSyncAtIso: string;
  policy?: {
    law18_05_clothing_only: boolean;
    law18_07_pii_masking: boolean;
    currency: string;
    platformLiabilityDZD: number;
    directTaxDZD: number;
    googleDomainFeeDZD: number;
  };
}

interface StreamCoordinationHubProps {
  products: Product[];
  onSelectProduct?: (product: Product) => void;
  onOpenCoordinatedFetch?: () => void;
  onOpenCatalog?: () => void;
  activeUserName?: string;
}

const CHANNEL_TYPE_LABELS: Record<StreamChannelType, string> = {
  buyer_inspection: 'معاينة مقاسات cm',
  merchant_wholesale: 'صفقات جملة الملابس',
  partners_logistics: 'تنسيق الشركاء والتوصيل',
  catalog_live_feed: 'تدفق الكتالوج المباشر',
};

const ROLE_LABELS: Record<StreamActorRole, string> = {
  buyer: 'مشتري',
  merchant: 'تاجر / ورشة',
  partner: 'شريك توصيل',
  platform_sync: 'منسق Stream',
  visitor: 'زائر',
};

function mergeUniqueMessages(
  existing: StreamChannelMessage[],
  incoming: StreamChannelMessage
): StreamChannelMessage[] {
  const withoutDuplicate = existing.filter(
    (m) =>
      m.id !== incoming.id &&
      !(incoming.clientMessageId && m.clientMessageId === incoming.clientMessageId)
  );
  return [...withoutDuplicate, incoming].slice(-100);
}

function mergeUniqueActivities(
  existing: StreamActivityEvent[],
  incoming: StreamActivityEvent
): StreamActivityEvent[] {
  if (existing.some((a) => a.id === incoming.id)) {
    return existing;
  }
  return [incoming, ...existing].slice(0, 50);
}

export const StreamCoordinationHub: React.FC<StreamCoordinationHubProps> = ({
  products,
  onSelectProduct,
  onOpenCoordinatedFetch,
  onOpenCatalog,
  activeUserName,
}) => {
  const [statusData, setStatusData] = useState<StreamStatusResponse | null>(null);
  const [channels, setChannels] = useState<StreamChannelRecord[]>([]);
  const [messagesByChannel, setMessagesByChannel] = useState<Record<string, StreamChannelMessage[]>>({});
  const [activityFeed, setActivityFeed] = useState<StreamActivityEvent[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('STRM-CH-INSPECT-01');
  const [sseState, setSseState] = useState<'connecting' | 'connected' | 'reconnecting'>('connecting');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSendingMsg, setIsSendingMsg] = useState<boolean>(false);
  const [isCreatingChannel, setIsCreatingChannel] = useState<boolean>(false);
  const [isIssuingToken, setIsIssuingToken] = useState<boolean>(false);

  const [showNewChannelForm, setShowNewChannelForm] = useState<boolean>(false);
  const [newChannelTitle, setNewChannelTitle] = useState<string>('');
  const [newChannelType, setNewChannelType] = useState<StreamChannelType>('buyer_inspection');
  const [newChannelWilaya, setNewChannelWilaya] = useState<string>(ALGERIAN_WILAYAS[15] || '16 - الجزائر');
  const [newChannelCmNote, setNewChannelCmNote] = useState<string>('');

  const [senderName, setSenderName] = useState<string>(activeUserName || 'تاجر / مشتري معتمد');
  const [senderRole, setSenderRole] = useState<'buyer' | 'merchant' | 'partner'>('buyer');
  const [messageText, setMessageText] = useState<string>('');
  const [attachedProductId, setAttachedProductId] = useState<string>('');

  const [feedFilter, setFeedFilter] = useState<'all' | StreamFeedGroup>('all');
  const [feedbackNotice, setFeedbackNotice] = useState<{
    kind: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [issuedTokenMeta, setIssuedTokenMeta] = useState<{
    userId: string;
    role: string;
    mode: string;
    expiresAtAr: string;
    tokenPreview: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const fetchStreamStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/stream/status');
      const data = await safeReadJsonBody<StreamStatusResponse>(res);
      if (data && data.success) {
        setStatusData(data);
        setChannels(Array.isArray(data.channels) ? data.channels : []);
        setMessagesByChannel(data.messagesByChannel || {});
        setActivityFeed(Array.isArray(data.activityFeed) ? data.activityFeed : []);
        setSelectedChannelId((prev) =>
          data.channels?.some((c) => c.id === prev) ? prev : data.channels?.[0]?.id || prev
        );
      }
    } catch {
      // keep current state on temporary failure
    } finally {
      setIsLoading(false);
    }
  }, []);

  const ingestStreamPayload = useCallback((payload: any) => {
    if (!payload || typeof payload !== 'object') return;
    if (payload.channel && payload.channel.id) {
      const incomingCh = payload.channel as StreamChannelRecord;
      setChannels((prev) => {
        const exists = prev.some((c) => c.id === incomingCh.id);
        if (exists) {
          return prev.map((c) => (c.id === incomingCh.id ? incomingCh : c));
        }
        return [incomingCh, ...prev];
      });
    }
    if (payload.initialMessage && payload.initialMessage.id) {
      const m = payload.initialMessage as StreamChannelMessage;
      setMessagesByChannel((prev) => ({
        ...prev,
        [m.channelId]: mergeUniqueMessages(prev[m.channelId] || [], m),
      }));
    }
    if (payload.messageRecord && payload.messageRecord.id) {
      const m = payload.messageRecord as StreamChannelMessage;
      setMessagesByChannel((prev) => ({
        ...prev,
        [m.channelId]: mergeUniqueMessages(prev[m.channelId] || [], m),
      }));
    }
    if (payload.activityEvent && payload.activityEvent.id) {
      const act = payload.activityEvent as StreamActivityEvent;
      setActivityFeed((prev) => mergeUniqueActivities(prev, act));
    }
    if (typeof payload.syncCount === 'number') {
      setStatusData((prev) => (prev ? { ...prev, syncCount: payload.syncCount } : prev));
    }
  }, []);

  useEffect(() => {
    void fetchStreamStatus();
  }, [fetchStreamStatus]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleWsStreamEvent = (evt: Event) => {
      const detail = (evt as CustomEvent).detail;
      ingestStreamPayload(detail);
    };
    window.addEventListener('dz_stream_event', handleWsStreamEvent);

    let es: EventSource | null = null;
    try {
      es = new EventSource('/api/stream/events');
      es.addEventListener('connected', () => {
        setSseState('connected');
      });
      es.addEventListener('stream:channel_created', (event) => {
        try {
          ingestStreamPayload(JSON.parse((event as MessageEvent).data));
        } catch {
          // ignore malformed SSE frame
        }
      });
      es.addEventListener('stream:message_created', (event) => {
        try {
          ingestStreamPayload(JSON.parse((event as MessageEvent).data));
        } catch {
          // ignore malformed SSE frame
        }
      });
      es.addEventListener('stream:activity_synced', (event) => {
        try {
          ingestStreamPayload(JSON.parse((event as MessageEvent).data));
        } catch {
          // ignore malformed SSE frame
        }
      });
      es.addEventListener('stream:webhook_received', (event) => {
        try {
          ingestStreamPayload(JSON.parse((event as MessageEvent).data));
        } catch {
          // ignore malformed SSE frame
        }
      });
      es.onerror = () => {
        setSseState('reconnecting');
      };
    } catch {
      setSseState('reconnecting');
    }

    return () => {
      window.removeEventListener('dz_stream_event', handleWsStreamEvent);
      if (es) {
        es.close();
      }
    };
  }, [ingestStreamPayload]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === selectedChannelId) || channels[0] || null,
    [channels, selectedChannelId]
  );

  const activeMessages = useMemo(
    () => (activeChannel ? messagesByChannel[activeChannel.id] || [] : []),
    [messagesByChannel, activeChannel]
  );

  const filteredActivities = useMemo(() => {
    if (feedFilter === 'all') return activityFeed;
    return activityFeed.filter((item) => item.feedGroup === feedFilter);
  }, [activityFeed, feedFilter]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [activeMessages.length, selectedChannelId]);

  const handleIssueSessionToken = async () => {
    setIsIssuingToken(true);
    setFeedbackNotice(null);
    try {
      const res = await fetch('/api/stream/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: senderName,
          role: senderRole,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setFeedbackNotice({
          kind: 'error',
          text: data?.error || 'تعذر إصدار رمز جلسة Stream.',
        });
        return;
      }
      const tokenStr = String(data.token || '');
      const maskedToken =
        tokenStr.length > 24 ? `${tokenStr.slice(0, 12)}...${tokenStr.slice(-8)}` : 'JWT-HS256';
      setIssuedTokenMeta({
        userId: data.userId,
        role: ROLE_LABELS[data.role as StreamActorRole] || data.role,
        mode:
          data.mode === 'stream_cloud_hmac'
            ? 'توقيع Stream Cloud HS256'
            : 'توقيع محرك Stream المدمج HS256',
        expiresAtAr: new Date(data.expiresAtIso).toLocaleTimeString('ar-DZ'),
        tokenPreview: maskedToken,
      });
      setStatusData((prev) =>
        prev ? { ...prev, tokensIssuedCount: Number(data.tokensIssuedCount || prev.tokensIssuedCount + 1) } : prev
      );
      setFeedbackNotice({
        kind: 'success',
        text: 'تم إصدار رمز جلسة Stream الموقّع (HS256) للمستخدم بنجاح دون كشف أي مفاتيح سرية.',
      });
    } catch {
      setFeedbackNotice({ kind: 'error', text: 'تعذر الاتصال بخادم المصادقة لـ Stream.' });
    } finally {
      setIsIssuingToken(false);
    }
  };

  const handleSyncPlatformStream = async () => {
    setIsSyncing(true);
    setFeedbackNotice(null);
    try {
      const res = await fetch('/api/stream/sync-platform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setFeedbackNotice({ kind: 'error', text: data?.error || 'تعذرت مزامنة تدفق Stream.' });
        return;
      }
      if (data.activityEvent) {
        ingestStreamPayload({ activityEvent: data.activityEvent, syncCount: data.syncCount });
      }
      if (typeof data.syncCount === 'number') {
        setStatusData((prev) => (prev ? { ...prev, ...data } : data));
      }
      setFeedbackNotice({
        kind: 'success',
        text: data.message || 'تمت مزامنة Stream مع الكتالوج وفهرس ڨوڨل وشركاء التوصيل.',
      });
    } catch {
      setFeedbackNotice({ kind: 'error', text: 'حدث انقطاع مؤقت أثناء المزامنة مع Stream.' });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelTitle.trim()) return;
    setIsCreatingChannel(true);
    setFeedbackNotice(null);
    try {
      const res = await fetch('/api/stream/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newChannelTitle.trim(),
          channelType: newChannelType,
          wilaya: newChannelWilaya,
          cmSpecNote: newChannelCmNote.trim() || undefined,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setFeedbackNotice({
          kind: 'error',
          text: data?.error || 'تم رفض فتح القناة لمخالفتها شروط الملابس والقانون 18-05.',
        });
        return;
      }
      ingestStreamPayload(data);
      if (data.channel?.id) {
        setSelectedChannelId(data.channel.id);
      }
      setNewChannelTitle('');
      setNewChannelCmNote('');
      setShowNewChannelForm(false);
      setFeedbackNotice({
        kind: data.piiRedacted ? 'warning' : 'success',
        text: data.piiRedacted
          ? 'تم فتح القناة بنجاح مع إخفاء المعطيات الشخصية تلقائياً بموجب القانون 18-07.'
          : 'تم فتح قناة تنسيق الملابس وبثها عبر Stream بنجاح.',
      });
    } catch {
      setFeedbackNotice({ kind: 'error', text: 'تعذر إنشاء القناة في هذه اللحظة.' });
    } finally {
      setIsCreatingChannel(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel || !messageText.trim() || isSendingMsg) return;

    const clientMessageId = `cli-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const attachedProd = products.find((p) => p.id === attachedProductId);
    const attachedPrice = attachedProd
      ? attachedProd.saleType === 'wholesale'
        ? attachedProd.wholesalePriceDZD || attachedProd.retailPriceDZD
        : attachedProd.retailPriceDZD
      : undefined;

    const optimisticMsg: StreamChannelMessage = {
      id: `opt-${clientMessageId}`,
      clientMessageId,
      channelId: activeChannel.id,
      senderName: senderName.trim() || 'مستخدم مسجل',
      senderRole,
      text: messageText.trim(),
      attachedProductId: attachedProd?.id,
      attachedProductName: attachedProd?.name,
      attachedPriceDZD: attachedPrice,
      piiRedacted: false,
      lawVerified: false,
      createdAtIso: new Date().toISOString(),
      createdAtAr: 'جارٍ الإرسال...',
      pendingOptimistic: true,
    };

    const previousText = messageText;
    setMessagesByChannel((prev) => ({
      ...prev,
      [activeChannel.id]: mergeUniqueMessages(prev[activeChannel.id] || [], optimisticMsg),
    }));
    setMessageText('');
    setIsSendingMsg(true);
    setFeedbackNotice(null);

    try {
      const res = await fetch(`/api/stream/channels/${encodeURIComponent(activeChannel.id)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientMessageId,
          senderName: senderName.trim() || 'مستخدم مسجل',
          senderRole,
          text: previousText.trim(),
          attachedProductId: attachedProd?.id,
          attachedProductName: attachedProd?.name,
          attachedPriceDZD: attachedPrice,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        // Rollback optimistic message on Law 18-05 / validation rejection
        setMessagesByChannel((prev) => ({
          ...prev,
          [activeChannel.id]: (prev[activeChannel.id] || []).filter(
            (m) => m.clientMessageId !== clientMessageId
          ),
        }));
        setMessageText(previousText);
        setFeedbackNotice({
          kind: 'error',
          text: data?.error || 'تعذر إرسال الرسالة لعدم مطابقتها لضوابط المنصة.',
        });
        return;
      }

      ingestStreamPayload(data);
      setAttachedProductId('');
      if (data.piiRedacted) {
        setFeedbackNotice({
          kind: 'warning',
          text: 'تم تطبيق القانون 18-07 تلقائياً: حُجبت أرقام الهاتف أو الحسابات المالية داخل الرسالة لحماية الخصوصية.',
        });
      }
    } catch {
      setMessagesByChannel((prev) => ({
        ...prev,
        [activeChannel.id]: (prev[activeChannel.id] || []).filter(
          (m) => m.clientMessageId !== clientMessageId
        ),
      }));
      setMessageText(previousText);
      setFeedbackNotice({
        kind: 'error',
        text: 'انقطع الاتصال أثناء إرسال الرسالة؛ تم استعادة النص لإعادة المحاولة.',
      });
    } finally {
      setIsSendingMsg(false);
    }
  };

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5"
      dir="rtl"
      aria-label="مركز تنسيق منصة Stream"
    >
      {/* Top SaaS Header Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-600">
              <span className="inline-flex items-center gap-1.5 text-sky-900 font-black">
                <Radio className="w-4 h-4 text-sky-600" />
                <span>
                  {statusData?.streamCloudConfigured
                    ? 'Stream Cloud متصل + جسر فوري'
                    : 'محرك Stream المدمج (WebSocket + SSE 24/24)'}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    sseState === 'connected'
                      ? 'bg-emerald-600'
                      : sseState === 'connecting'
                      ? 'bg-amber-500'
                      : 'bg-stone-400'
                  }`}
                />
                <span className="text-stone-700">
                  {sseState === 'connected'
                    ? 'بث SSE متصل لحظياً'
                    : sseState === 'connecting'
                    ? 'جاري ربط البث المباشر...'
                    : 'إعادة مزامنة القناة...'}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-800 font-bold">
                القانون 18-05 & 18-07 · 0 د.ج رسوم إضافية
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-stone-950 tracking-tight">
              تنسيق منصة Stream (القنوات الفورية وتدفق الأنشطة)
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-3xl leading-relaxed">
              غرف محادثة ومعاينة مقاسات السنتيمتر (cm) وتدفق أنشطة موحد لقطاع الملابس الجزائري بالدينار (DZD)، متزامن مع فهرس ڨوڨل وشركاء التوصيل في 58 ولاية مع حجب آلي للمعطيات الشخصية.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleIssueSessionToken()}
              disabled={isIssuingToken}
              className="px-3.5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-xs rounded-xl border border-stone-200 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5 text-stone-700" />
              <span>{isIssuingToken ? 'جاري التوقيع...' : 'إصدار رمز جلسة Stream'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSyncPlatformStream()}
              disabled={isSyncing}
              className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs rounded-xl transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'جاري المزامنة...' : 'مزامنة تدفق المنصة والڨوڨل'}</span>
            </button>

            {onOpenCoordinatedFetch && (
              <button
                type="button"
                onClick={onOpenCoordinatedFetch}
                className="px-3.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>الجلب المنسق</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Clean 4-KPI Single-Row Hairline Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-stone-200 bg-stone-50/60">
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">قنوات التنسيق النشطة</div>
            <div className="text-lg font-black text-stone-950 tabular-nums mt-0.5">
              {channels.length} قناة ملابس
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">أحداث تدفق الأنشطة</div>
            <div className="text-lg font-black text-stone-950 tabular-nums mt-0.5">
              {activityFeed.length} حدث متزامن
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">قنوات البث (SSE + WS)</div>
            <div className="text-lg font-black text-emerald-800 tabular-nums mt-0.5">
              {Math.max(1, (statusData?.activeWsClients || 0) + (statusData?.activeSseClients || 0))} اتصال حي
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">الحماية والتكلفة على الخادم</div>
            <div className="text-lg font-black text-stone-950 tabular-nums mt-0.5">
              0 د.ج · إخفاء 18-07
            </div>
          </div>
        </div>

        {/* Issued JWT Token Confirmation Strip (No Secrets Exposed) */}
        {issuedTokenMeta && (
          <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-950 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                جلسة موثقة ({issuedTokenMeta.role}) · {issuedTokenMeta.mode}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-emerald-900">
              <span>المعرف: {issuedTokenMeta.userId}</span>
              <span>التوقيع: {issuedTokenMeta.tokenPreview}</span>
              <span>الصلاحية حتى: {issuedTokenMeta.expiresAtAr}</span>
            </div>
          </div>
        )}

        {/* Legal / Operation Feedback Banner */}
        {feedbackNotice && (
          <div
            role="status"
            className={`rounded-xl p-3 border text-xs font-bold flex items-center justify-between gap-3 ${
              feedbackNotice.kind === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : feedbackNotice.kind === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackNotice.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0" />
              )}
              <span>{feedbackNotice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackNotice(null)}
              className="text-[11px] underline shrink-0 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}
      </div>

      {/* Main Two-Column Operational Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Right Column (7/12): Stream Channels + Real-Time Room */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 bg-stone-50/70">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-stone-800" />
              <h2 className="text-sm font-black text-stone-950">قنوات المحادثة ومعاينة الملابس (Stream Chat)</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowNewChannelForm((v) => !v)}
              className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showNewChannelForm ? 'إخفاء النموذج' : 'فتح قناة ملابس جديدة'}</span>
            </button>
          </div>

          {showNewChannelForm && (
            <form
              onSubmit={handleCreateChannel}
              className="p-4 border-b border-stone-200 bg-amber-50/40 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    عنوان القناة (مرتبط بالملابس فقط)
                  </label>
                  <input
                    type="text"
                    required
                    value={newChannelTitle}
                    onChange={(e) => setNewChannelTitle(e.target.value)}
                    placeholder="مثال: معاينة أقمصة قطن رجالي مقاسات cm"
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">نوع القناة</label>
                  <select
                    value={newChannelType}
                    onChange={(e) => setNewChannelType(e.target.value as StreamChannelType)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                  >
                    <option value="buyer_inspection">معاينة مقاسات cm (مشتري - بائع)</option>
                    <option value="merchant_wholesale">تفاوض صفقات جملة الملابس</option>
                    <option value="partners_logistics">تنسيق الشحن مع الشركاء</option>
                    <option value="catalog_live_feed">تحديثات الكتالوج المباشرة</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">الولاية</label>
                  <select
                    value={newChannelWilaya}
                    onChange={(e) => setNewChannelWilaya(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                  >
                    <option value="58 ولاية جزائرية">كل الجزائر (58 ولاية)</option>
                    {ALGERIAN_WILAYAS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    ملاحظة القياس بالسنتيمتر (اختياري)
                  </label>
                  <input
                    type="text"
                    value={newChannelCmNote}
                    onChange={(e) => setNewChannelCmNote(e.target.value)}
                    placeholder="مثال: الصدر 104-112 cm مع معاينة حضورية"
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-stone-600">
                  تخضع القناة للرقابة الآلية للقانون 18-05 (ملابس فقط) وإخفاء الهواتف 18-07.
                </span>
                <button
                  type="submit"
                  disabled={isCreatingChannel}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-black rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isCreatingChannel ? 'جاري الإنشاء...' : 'إنشاء القناة وبثها'}
                </button>
              </div>
            </form>
          )}

          {/* Channel Selector List */}
          <div className="border-b border-stone-200 p-3 flex gap-2 overflow-x-auto bg-white">
            {isLoading && channels.length === 0 ? (
              <div className="text-xs text-stone-500 py-2 px-3">جاري تحميل قنوات Stream...</div>
            ) : (
              channels.map((ch) => {
                const isSelected = activeChannel?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChannelId(ch.id)}
                    className={`text-start px-3 py-2 rounded-xl border text-xs transition-colors shrink-0 max-w-[230px] cursor-pointer ${
                      isSelected
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 hover:bg-stone-100 text-stone-800 border-stone-200'
                    }`}
                  >
                    <div className="font-black truncate">{ch.title}</div>
                    <div
                      className={`text-[10px] mt-0.5 flex items-center justify-between gap-2 ${
                        isSelected ? 'text-amber-300' : 'text-stone-500'
                      }`}
                    >
                      <span className="truncate">{CHANNEL_TYPE_LABELS[ch.channelType]}</span>
                      <span className="tabular-nums font-mono shrink-0">{ch.messageCount}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Channel Context Strip */}
          {activeChannel && (
            <div className="px-4 py-2.5 border-b border-stone-200 bg-stone-50/50 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="space-y-0.5">
                <div className="font-black text-stone-900">{activeChannel.title}</div>
                <div className="text-stone-600 flex flex-wrap items-center gap-2">
                  <span className="font-mono">{activeChannel.streamCid}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeChannel.wilaya}</span>
                  {activeChannel.cmSpecNote && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{activeChannel.cmSpecNote}</span>
                    </>
                  )}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-emerald-800 font-bold shrink-0">
                <Lock className="w-3 h-3" />
                <span>حماية 18-07 مفعلة</span>
              </span>
            </div>
          )}

          {/* Messages Stream Timeline */}
          <div className="h-[340px] overflow-y-auto p-4 space-y-3 bg-white">
            {activeMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-stone-500 text-xs">
                <MessageSquare className="w-6 h-6 text-stone-300 mb-2" />
                <p>لا توجد رسائل بعد في هذه القناة. أرسل أول استفسار ملابس أو تأكيد مقاس cm.</p>
              </div>
            ) : (
              activeMessages.map((msg) => {
                const isSyncNode = msg.senderRole === 'platform_sync';
                const linkedProd = msg.attachedProductId
                  ? products.find((p) => p.id === msg.attachedProductId)
                  : undefined;

                return (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                      isSyncNode
                        ? 'bg-stone-50 border-stone-200'
                        : msg.pendingOptimistic
                        ? 'bg-amber-50/50 border-amber-200 opacity-80'
                        : 'bg-white border-stone-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-stone-900">{msg.senderName}</span>
                        <span className="text-[10px] font-bold text-stone-500">
                          ({ROLE_LABELS[msg.senderRole] || msg.senderRole})
                        </span>
                        {msg.piiRedacted && (
                          <span className="text-[10px] font-bold text-amber-800">
                            · تم إخفاء بيانات حساسة (18-07)
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-stone-400 tabular-nums shrink-0">
                        {msg.createdAtAr}
                      </span>
                    </div>

                    <p className="text-stone-800 leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                    {msg.attachedProductName && (
                      <div className="pt-1.5 mt-1.5 border-t border-stone-100 flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-bold text-stone-700 truncate">
                          <Tag className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span className="truncate">{msg.attachedProductName}</span>
                          {typeof msg.attachedPriceDZD === 'number' && (
                            <span className="font-mono tabular-nums text-emerald-800 shrink-0">
                              ({msg.attachedPriceDZD.toLocaleString('ar-DZ')} د.ج)
                            </span>
                          )}
                        </span>
                        {linkedProd && onSelectProduct && (
                          <button
                            type="button"
                            onClick={() => onSelectProduct(linkedProd)}
                            className="text-sky-800 hover:underline font-bold shrink-0 cursor-pointer"
                          >
                            معاينة القطعة
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Real Message Composer */}
          <form
            onSubmit={handleSendMessage}
            className="p-4 border-t border-stone-200 bg-stone-50/70 space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="اسم المشارك أو المحل"
                className="px-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
              <select
                value={senderRole}
                onChange={(e) => setSenderRole(e.target.value as 'buyer' | 'merchant' | 'partner')}
                className="px-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              >
                <option value="buyer">بصفة: مشتري</option>
                <option value="merchant">بصفة: تاجر / ورشة</option>
                <option value="partner">بصفة: شريك توصيل</option>
              </select>
              <select
                value={attachedProductId}
                onChange={(e) => setAttachedProductId(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              >
                <option value="">إرفاق قطعة ملابس من الكتالوج (اختياري)</option>
                {products.slice(0, 25).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="اكتب رسالتك حول مقاس السنتيمتر أو المعاينة أو طلب الجملة..."
                className="flex-1 px-3 py-2.5 text-xs bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-stone-900"
              />
              <button
                type="submit"
                disabled={isSendingMsg || !messageText.trim() || !activeChannel}
                className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingMsg ? 'جاري الإرسال...' : 'إرسال عبر Stream'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Left Column (5/12): Stream Activity Feed */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-stone-200 bg-stone-50/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-700" />
                <h2 className="text-sm font-black text-stone-950">
                  تدفق الأنشطة المنسق (Stream Activity Feed)
                </h2>
              </div>
              {onOpenCatalog && (
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="text-[11px] font-bold text-stone-700 hover:text-stone-950 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>الكتالوج</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'catalog_arrivals', label: 'وافدات الكتالوج' },
                  { id: 'google_index', label: 'فهرس ڨوڨل' },
                  { id: 'partners_logistics', label: 'الشركاء والتوصيل' },
                  { id: 'timeline', label: 'المحادثات' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFeedFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                    feedFilter === tab.id
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-stone-100 max-h-[545px] overflow-y-auto">
            {filteredActivities.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500">
                لا توجد أحداث ضمن هذا التصنيف حالياً. اضغط «مزامنة تدفق المنصة والڨوڨل» لتحديث التدفق.
              </div>
            ) : (
              filteredActivities.map((act) => {
                const matchedProd = act.productId
                  ? products.find((p) => p.id === act.productId)
                  : undefined;

                return (
                  <div key={act.id} className="p-4 space-y-1.5 hover:bg-stone-50/70 transition-colors">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-sky-900 truncate">{act.actor}</span>
                      <span className="text-stone-400 tabular-nums shrink-0">{act.timestampAr}</span>
                    </div>
                    <div className="text-xs font-black text-stone-950">{act.titleAr}</div>
                    <p className="text-xs text-stone-600 leading-relaxed">{act.summaryAr}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] font-bold text-stone-500">
                      <span>{act.wilaya}</span>
                      <div className="flex items-center gap-2">
                        {matchedProd && onSelectProduct && (
                          <button
                            type="button"
                            onClick={() => onSelectProduct(matchedProd)}
                            className="text-sky-800 hover:underline cursor-pointer"
                          >
                            عرض السلعة
                          </button>
                        )}
                        <span className="text-emerald-800">{act.lawBadge}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
