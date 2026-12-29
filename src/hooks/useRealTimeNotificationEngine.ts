import { useState, useEffect, useRef, useCallback } from 'react';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';
import {
  Product,
  SmartOrderNotification,
  TrackedProductWatch,
  LiveProductState,
  LiveOrderProgressState,
  DeliveryStage,
  Order,
  SaleType,
  BrowserPushPermissionState,
  BrowserPushPreferences,
  SimulatedPushNotificationItem,
} from '../types';
import {
  getBrowserNotificationPermission,
  loadStoredPushPreferences,
  saveStoredPushPreferences,
  requestBrowserPushPermission,
  shouldTriggerBrowserPush,
  shouldTriggerSimulatedPush,
  playSimulatedPushChime,
  showBrowserPushNotification,
  sendTestBrowserPushNotification,
} from '../utils/browserPushNotifications';

const SUBSCRIBER_STORAGE_KEY = 'dz_realtime_subscriber_id_v1';

function getOrCreateSubscriberId(): string {
  if (typeof window === 'undefined') return 'ssr-subscriber';
  try {
    const existing = localStorage.getItem(SUBSCRIBER_STORAGE_KEY);
    if (existing && existing.trim()) return existing.trim();
    const created = `dz-sub-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    localStorage.setItem(SUBSCRIBER_STORAGE_KEY, created);
    return created;
  } catch {
    return `dz-sub-${Date.now().toString(36)}`;
  }
}

export type WsConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline';

interface UseRealTimeNotificationEngineOptions {
  onAlertReceived: (notification: SmartOrderNotification) => void;
  onBrowserPushClicked?: (notification: SmartOrderNotification) => void;
}

export function useRealTimeNotificationEngine({
  onAlertReceived,
  onBrowserPushClicked,
}: UseRealTimeNotificationEngineOptions) {
  const [subscriberId] = useState<string>(() => getOrCreateSubscriberId());
  const [wsStatus, setWsStatus] = useState<WsConnectionStatus>('connecting');
  const [connectedClientsCount, setConnectedClientsCount] = useState<number>(1);
  const [trackedWatches, setTrackedWatches] = useState<TrackedProductWatch[]>([]);
  const [liveProductOverrides, setLiveProductOverrides] = useState<Record<string, LiveProductState>>({});
  const [liveOrderStates, setLiveOrderStates] = useState<Record<string, LiveOrderProgressState>>({});
  const [liveEcosystemMesh, setLiveEcosystemMesh] = useState<any>(null);
  const [browserPushPrefs, setBrowserPushPrefs] = useState<BrowserPushPreferences>(() =>
    loadStoredPushPreferences()
  );
  const [simulatedPushQueue, setSimulatedPushQueue] = useState<SimulatedPushNotificationItem[]>([]);
  const [simulatedPushHistory, setSimulatedPushHistory] = useState<SimulatedPushNotificationItem[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const seenSimulatedIdsRef = useRef<Set<string>>(new Set());
  const trackedWatchesRef = useRef<TrackedProductWatch[]>(trackedWatches);
  trackedWatchesRef.current = trackedWatches;
  const onAlertRef = useRef(onAlertReceived);
  onAlertRef.current = onAlertReceived;
  const onBrowserPushClickRef = useRef(onBrowserPushClicked);
  onBrowserPushClickRef.current = onBrowserPushClicked;
  const browserPushPrefsRef = useRef(browserPushPrefs);
  browserPushPrefsRef.current = browserPushPrefs;

  const enqueueSimulatedPush = useCallback(
    (incomingNotif: SmartOrderNotification, options?: { force?: boolean; browserDelivered?: boolean }) => {
      if (!incomingNotif || !incomingNotif.id) return;
      if (seenSimulatedIdsRef.current.has(incomingNotif.id)) return;
      const prefs = browserPushPrefsRef.current;
      if (!options?.force && !shouldTriggerSimulatedPush(incomingNotif, prefs)) {
        return;
      }

      seenSimulatedIdsRef.current.add(incomingNotif.id);
      if (seenSimulatedIdsRef.current.size > 300) {
        const first = seenSimulatedIdsRef.current.values().next().value;
        if (first) seenSimulatedIdsRef.current.delete(first);
      }

      const matchingWatch = incomingNotif.productId
        ? trackedWatchesRef.current.find((w) => w.productId === incomingNotif.productId)
        : undefined;
      const targetPriceReached = Boolean(
        matchingWatch?.targetMaxPriceDZD &&
          typeof incomingNotif.newPriceDZD === 'number' &&
          incomingNotif.newPriceDZD <= matchingWatch.targetMaxPriceDZD
      );

      const soundPlayed = prefs.soundEnabled !== false ? playSimulatedPushChime() : false;
      const pushItem: SimulatedPushNotificationItem = {
        id: `spush-${incomingNotif.id}`,
        notification: incomingNotif,
        receivedAtIso: new Date().toISOString(),
        channel: options?.browserDelivered ? 'simulated_push_and_browser' : 'simulated_push_banner',
        soundPlayed,
        dismissed: false,
        targetPriceReached,
      };

      setSimulatedPushQueue((prev) => [pushItem, ...prev].slice(0, 6));
      setSimulatedPushHistory((prev) => [pushItem, ...prev].slice(0, 25));
    },
    []
  );

  const dismissSimulatedPush = useCallback((pushItemId: string) => {
    setSimulatedPushQueue((prev) => prev.filter((item) => item.id !== pushItemId));
    setSimulatedPushHistory((prev) =>
      prev.map((item) => (item.id === pushItemId ? { ...item, dismissed: true } : item))
    );
  }, []);

  const clearAllSimulatedPushes = useCallback(() => {
    setSimulatedPushQueue([]);
    setSimulatedPushHistory((prev) => prev.map((item) => ({ ...item, dismissed: true })));
  }, []);

  const syncFullState = useCallback(async (options?: { emitNewPriceDrops?: boolean }) => {
    try {
      const res = await fetch(
        `/api/notifications/realtime/state?subscriberId=${encodeURIComponent(subscriberId)}`
      );
      const data = await safeReadJsonBody(res);
      if (!data) return;
      if (data?.success) {
        if (Array.isArray(data.trackedProducts)) {
          setTrackedWatches(data.trackedProducts);
        }
        if (data.liveProductStates && typeof data.liveProductStates === 'object') {
          setLiveProductOverrides(data.liveProductStates);
        }
        if (data.liveOrderStates && typeof data.liveOrderStates === 'object') {
          setLiveOrderStates(data.liveOrderStates);
        }
        if (typeof data.connectedWatchersCount === 'number') {
          setConnectedClientsCount(Math.max(1, data.connectedWatchersCount));
        }
        if (data.pushPreferences && typeof data.pushPreferences === 'object') {
          const perm = getBrowserNotificationPermission();
          const localCurrent = browserPushPrefsRef.current;
          if (!localCurrent.updatedAt && perm === 'granted' && data.pushPreferences.enabled) {
            const hydrated: BrowserPushPreferences = {
              enabled: true,
              simulatedPushEnabled: data.pushPreferences.simulatedPushEnabled !== false,
              soundEnabled: data.pushPreferences.soundEnabled !== false,
              autoWatchDropMonitorEnabled: data.pushPreferences.autoWatchDropMonitorEnabled !== false,
              notifyOnOrderStatus: data.pushPreferences.notifyOnOrderStatus !== false,
              notifyOnPriceUpdates: data.pushPreferences.notifyOnPriceUpdates !== false,
              notifyOnLowStock: data.pushPreferences.notifyOnLowStock !== false,
              permission: perm,
              updatedAt: data.pushPreferences.updatedAt,
            };
            saveStoredPushPreferences(hydrated);
            setBrowserPushPrefs(hydrated);
          } else {
            fetch('/api/notifications/push-preferences', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                subscriberId,
                enabled: localCurrent.enabled,
                simulatedPushEnabled: localCurrent.simulatedPushEnabled !== false,
                soundEnabled: localCurrent.soundEnabled !== false,
                autoWatchDropMonitorEnabled: localCurrent.autoWatchDropMonitorEnabled !== false,
                notifyOnOrderStatus: localCurrent.notifyOnOrderStatus,
                notifyOnPriceUpdates: localCurrent.notifyOnPriceUpdates,
                notifyOnLowStock: localCurrent.notifyOnLowStock,
                permission: perm,
              }),
            }).catch(() => {});
          }
        }
        if (data.ecosystemMesh && typeof data.ecosystemMesh === 'object') {
          setLiveEcosystemMesh(data.ecosystemMesh);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('dz_ecosystem_live_pulse', {
                detail: { type: 'sync', mesh: data.ecosystemMesh },
              })
            );
          }
        }
        if (Array.isArray(data.recentAlerts)) {
          data.recentAlerts.forEach((alert: SmartOrderNotification) => {
            onAlertRef.current(alert);
            if (options?.emitNewPriceDrops && alert.type === 'stock_alert_price_drop') {
              enqueueSimulatedPush(alert);
            } else if (!options?.emitNewPriceDrops && alert.id) {
              seenSimulatedIdsRef.current.add(alert.id);
            }
          });
        }
      }
    } catch {
      // Reconnect loop handles retry
    }
  }, [subscriberId, enqueueSimulatedPush]);

  useEffect(() => {
    let isUnmounted = false;

    const connectWebSocket = () => {
      if (isUnmounted || typeof window === 'undefined') return;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/notifications?subscriberId=${encodeURIComponent(
        subscriberId
      )}`;

      setWsStatus(reconnectAttemptRef.current > 0 ? 'reconnecting' : 'connecting');

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (isUnmounted) {
            ws.close();
            return;
          }
          const wasReconnect = reconnectAttemptRef.current > 0;
          reconnectAttemptRef.current = 0;
          setWsStatus('connected');
          ws.send(JSON.stringify({ type: 'subscribe', subscriberId }));
          if (wasReconnect) {
            syncFullState();
          }

          if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
          heartbeatTimerRef.current = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg?.type === 'init') {
              if (Array.isArray(msg.trackedProducts)) {
                setTrackedWatches(msg.trackedProducts);
              }
              if (msg.liveProductStates && typeof msg.liveProductStates === 'object') {
                setLiveProductOverrides(msg.liveProductStates);
              }
              if (msg.liveOrderStates && typeof msg.liveOrderStates === 'object') {
                setLiveOrderStates(msg.liveOrderStates);
              }
              if (msg.pushPreferences && typeof msg.pushPreferences === 'object') {
                const perm = getBrowserNotificationPermission();
                const localCurrent = browserPushPrefsRef.current;
                if (!localCurrent.updatedAt && msg.pushPreferences.enabled && perm === 'granted') {
                  const hydrated: BrowserPushPreferences = {
                    enabled: true,
                    notifyOnOrderStatus: msg.pushPreferences.notifyOnOrderStatus !== false,
                    notifyOnPriceUpdates: msg.pushPreferences.notifyOnPriceUpdates !== false,
                    notifyOnLowStock: msg.pushPreferences.notifyOnLowStock !== false,
                    permission: perm,
                    updatedAt: msg.pushPreferences.updatedAt,
                  };
                  saveStoredPushPreferences(hydrated);
                  setBrowserPushPrefs(hydrated);
                }
              }
              if (msg.ecosystemMesh && typeof msg.ecosystemMesh === 'object') {
                setLiveEcosystemMesh(msg.ecosystemMesh);
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(
                    new CustomEvent('dz_ecosystem_live_pulse', {
                      detail: { type: 'init', mesh: msg.ecosystemMesh },
                    })
                  );
                }
              }
              if (msg.triEngine && typeof msg.triEngine === 'object' && typeof window !== 'undefined') {
                window.dispatchEvent(
                  new CustomEvent('dz_tri_engine_live_pulse', {
                    detail: { type: 'init', triEngine: msg.triEngine },
                  })
                );
              }
              if (typeof msg.connectedClients === 'number') {
                setConnectedClientsCount(Math.max(1, msg.connectedClients));
              }
              if (Array.isArray(msg.recentAlerts)) {
                msg.recentAlerts.forEach((a: SmartOrderNotification) => {
                  if (a?.id) seenSimulatedIdsRef.current.add(a.id);
                  onAlertRef.current(a);
                });
              }
            } else if (msg?.type === 'tracking:updated') {
              if (Array.isArray(msg.trackedProducts)) {
                setTrackedWatches(msg.trackedProducts);
              }
            } else if (msg?.type === 'product:state_changed' && msg.productState?.productId) {
              setLiveProductOverrides((prev) => ({
                ...prev,
                [msg.productState.productId]: msg.productState,
              }));
            } else if (
              (msg?.type === 'order:progress_updated' || msg?.type === 'status_sync:checkpoint_reached') &&
              msg.orderState?.orderId
            ) {
              setLiveOrderStates((prev) => ({
                ...prev,
                [msg.orderState.orderId]: msg.orderState,
              }));
              if (msg?.type === 'status_sync:checkpoint_reached' && typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_status_sync_checkpoint', { detail: msg }));
              }
              if (msg.notification) {
                const incomingNotif = msg.notification as SmartOrderNotification;
                onAlertRef.current(incomingNotif);
                const browserShouldFire = shouldTriggerBrowserPush(incomingNotif, browserPushPrefsRef.current);
                if (browserShouldFire) {
                  void showBrowserPushNotification(incomingNotif, onBrowserPushClickRef.current);
                }
                enqueueSimulatedPush(incomingNotif, { browserDelivered: browserShouldFire });
              }
            } else if (msg?.type === 'alert:triggered' && msg.notification) {
              if (msg.productState?.productId) {
                setLiveProductOverrides((prev) => ({
                  ...prev,
                  [msg.productState.productId]: msg.productState,
                }));
              }
              const incomingNotif = msg.notification as SmartOrderNotification;
              onAlertRef.current(incomingNotif);
              const browserShouldFire = shouldTriggerBrowserPush(incomingNotif, browserPushPrefsRef.current);
              if (browserShouldFire) {
                void showBrowserPushNotification(incomingNotif, onBrowserPushClickRef.current);
              }
              enqueueSimulatedPush(incomingNotif, { browserDelivered: browserShouldFire });
            } else if (msg?.type === 'push_prefs:updated' && msg.preferences) {
              const perm = getBrowserNotificationPermission();
              setBrowserPushPrefs((prev) => {
                const synced: BrowserPushPreferences = {
                  enabled: Boolean(msg.preferences.enabled) && perm === 'granted',
                  simulatedPushEnabled: msg.preferences.simulatedPushEnabled !== false,
                  soundEnabled: msg.preferences.soundEnabled !== false,
                  autoWatchDropMonitorEnabled: msg.preferences.autoWatchDropMonitorEnabled !== false,
                  notifyOnOrderStatus: msg.preferences.notifyOnOrderStatus !== false,
                  notifyOnPriceUpdates: msg.preferences.notifyOnPriceUpdates !== false,
                  notifyOnLowStock: msg.preferences.notifyOnLowStock !== false,
                  permission: perm,
                  updatedAt: msg.preferences.updatedAt || prev.updatedAt,
                };
                saveStoredPushPreferences(synced);
                return synced;
              });
            } else if (msg?.type === 'treasury:rights_credited' || msg?.type === 'treasury:profit_snapshot_updated') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_platform_rights_credited', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'ecosystem:mutual_benefit_pulse' && msg.mesh) {
              setLiveEcosystemMesh(msg.mesh);
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_ecosystem_live_pulse', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'tri_engine:continuous_pulse' && msg.triEngine) {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_tri_engine_live_pulse', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'system:error_healed' && msg.incident) {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_runtime_error_healed', { detail: msg.incident }));
              }
            } else if (msg?.type === 'infrastructure:domain_synced') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_domain_synced', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'infrastructure:zero_base_autopay_updated') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_zero_base_autopay_updated', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'subscriptions:rights_collected') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_subscription_rights_collected', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'product:licensed_photo_published') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_licensed_product_published', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'law:irreversible_purge') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_law_irreversible_purge', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'bots:control_updated' || msg?.type === 'bots:benefit_sweep') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_bots_fleet_updated', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'buyers:rfq_created' || msg?.type === 'buyers:rfq_offer_submitted') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_buyer_rfq_updated', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'merchants:store_registered') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_merchant_store_registered', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'growth:platform_updated') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_platform_updated_acquired', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'growth:perpetual_cycle_completed') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_perpetual_growth_updated', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'seasonal_market:robots_ai_google_synced') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_seasonal_robots_ai_google_synced', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (msg?.type === 'platform:coordinated_new_fetch') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_coordinated_new_fetch', { detail: msg }));
              }
              if (msg.notification) {
                onAlertRef.current(msg.notification as SmartOrderNotification);
              }
            } else if (
              msg?.type === 'stream:channel_created' ||
              msg?.type === 'stream:message_created' ||
              msg?.type === 'stream:activity_synced' ||
              msg?.type === 'stream:webhook_received'
            ) {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_stream_event', { detail: msg }));
              }
            } else if (msg?.type === 'owner:private_suggestions_ping') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('dz_owner_private_suggestions_ping', { detail: msg }));
              }
            } else if (msg?.type === 'pong' && typeof msg.connectedClients === 'number') {
              setConnectedClientsCount(Math.max(1, msg.connectedClients));
            }
          } catch {
            // ignore non-JSON frame
          }
        };

        ws.onclose = () => {
          if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
          if (isUnmounted) return;
          setWsStatus('reconnecting');
          const delayMs = Math.min(15000, 1500 * Math.pow(2, reconnectAttemptRef.current));
          reconnectAttemptRef.current += 1;
          reconnectTimerRef.current = setTimeout(connectWebSocket, delayMs);
        };

        ws.onerror = () => {
          if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
            ws.close();
          }
        };
      } catch {
        setWsStatus('offline');
      }
    };

    connectWebSocket();

    const handleImmediateRecovery = () => {
      if (isUnmounted) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const ws = wsRef.current;
      if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
        }
        reconnectAttemptRef.current = 0;
        connectWebSocket();
      } else if (ws.readyState === WebSocket.OPEN) {
        syncFullState();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleImmediateRecovery);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleImmediateRecovery);
    }

    return () => {
      isUnmounted = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleImmediateRecovery);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleImmediateRecovery);
      }
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [subscriberId, syncFullState, enqueueSimulatedPush]);

  const isProductTracked = useCallback(
    (productId: string) => trackedWatches.some((w) => w.productId === productId),
    [trackedWatches]
  );

  const toggleTrackProduct = useCallback(
    async (
      product: Product,
      prefs?: { notifyOnPriceDrop?: boolean; notifyOnInventoryChange?: boolean; targetMaxPriceDZD?: number }
    ) => {
      const currentlyTracked = trackedWatches.some((w) => w.productId === product.id);
      const currentPrice =
        product.saleType === 'wholesale'
          ? product.wholesalePriceDZD || product.retailPriceDZD
          : product.retailPriceDZD;

      // Optimistic update
      const prevWatches = trackedWatches;
      if (currentlyTracked) {
        setTrackedWatches((prev) => prev.filter((w) => w.productId !== product.id));
      } else {
        const optimisticWatch: TrackedProductWatch = {
          subscriberId,
          productId: product.id,
          productName: product.name,
          productImage: product.image,
          vendorId: product.vendorId,
          vendorName: product.vendorName,
          trackedPriceDZD: currentPrice,
          trackedStock: product.stock,
          inventoryStatus: product.stock <= 0 ? 'out_of_stock' : product.stock <= 5 ? 'low_stock' : 'in_stock',
          notifyOnPriceDrop: prefs?.notifyOnPriceDrop ?? true,
          notifyOnInventoryChange: prefs?.notifyOnInventoryChange ?? true,
          targetMaxPriceDZD: prefs?.targetMaxPriceDZD,
          trackedAt: new Date().toISOString(),
        };
        setTrackedWatches((prev) => [optimisticWatch, ...prev]);
      }

      try {
        const res = await fetch('/api/notifications/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscriberId,
            action: currentlyTracked ? 'untrack' : 'track',
            notifyOnPriceDrop: prefs?.notifyOnPriceDrop ?? true,
            notifyOnInventoryChange: prefs?.notifyOnInventoryChange ?? true,
            targetMaxPriceDZD: prefs?.targetMaxPriceDZD,
            product: {
              productId: product.id,
              productName: product.name,
              productImage: product.image,
              vendorId: product.vendorId,
              vendorName: product.vendorName,
              priceDZD: currentPrice,
              stock: product.stock,
            },
          }),
        });
        const data = await safeReadJsonBody(res);
        if (data?.success && Array.isArray(data.trackedProducts)) {
          setTrackedWatches(data.trackedProducts);
          if (!currentlyTracked && browserPushPrefsRef.current.simulatedPushEnabled !== false) {
            const watchArmedNotif: SmartOrderNotification = {
              id: `watch-armed-${product.id}-${Date.now()}`,
              orderId: `WATCH-${product.id.slice(-5).toUpperCase()}`,
              type: 'new_order_received',
              title: `تم تفعيل مراقبة السعر: ${product.name}`,
              message: `روبوت PriceWatchBot يراقب هذا المنتج الآن، وسيصلك إشعار Push تلقائي فور انخفاض سعره.`,
              timestamp: 'الآن',
              read: false,
              statusIcon: 'bell',
              productId: product.id,
              productName: product.name,
              productImage: product.image,
              senderMerchantName: product.vendorName,
              vendorId: product.vendorId,
              isRealTimeWs: true,
            };
            enqueueSimulatedPush(watchArmedNotif, { force: true });

            // Non-blocking fallback sync after auto-watch window in case WS frame was missed
            setTimeout(() => {
              syncFullState({ emitNewPriceDrops: true }).catch(() => {});
            }, 7200);
          }
        } else if (!res.ok) {
          setTrackedWatches(prevWatches);
        }
      } catch {
        setTrackedWatches(prevWatches);
      }
    },
    [subscriberId, trackedWatches, enqueueSimulatedPush, syncFullState]
  );

  const updateTrackPrefs = useCallback(
    async (
      productId: string,
      prefs: { notifyOnPriceDrop?: boolean; notifyOnInventoryChange?: boolean; targetMaxPriceDZD?: number | null }
    ) => {
      const target = trackedWatches.find((w) => w.productId === productId);
      if (!target) return;
      setTrackedWatches((prev) =>
        prev.map((w) =>
          w.productId === productId
            ? {
                ...w,
                notifyOnPriceDrop: prefs.notifyOnPriceDrop ?? w.notifyOnPriceDrop,
                notifyOnInventoryChange: prefs.notifyOnInventoryChange ?? w.notifyOnInventoryChange,
                targetMaxPriceDZD:
                  prefs.targetMaxPriceDZD === null
                    ? undefined
                    : prefs.targetMaxPriceDZD ?? w.targetMaxPriceDZD,
              }
            : w
        )
      );
      try {
        const res = await fetch('/api/notifications/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscriberId,
            action: 'update_prefs',
            productId,
            notifyOnPriceDrop: prefs.notifyOnPriceDrop,
            notifyOnInventoryChange: prefs.notifyOnInventoryChange,
            targetMaxPriceDZD: prefs.targetMaxPriceDZD,
          }),
        });
        const data = await safeReadJsonBody(res);
        if (data?.success && Array.isArray(data.trackedProducts)) {
          setTrackedWatches(data.trackedProducts);
        }
      } catch {
        // leave optimistic until next sync
      }
    },
    [subscriberId, trackedWatches]
  );

  const triggerProductMutation = useCallback(
    async (params: {
      product: Product;
      newPriceDZD?: number;
      newStock?: number;
      source?: string;
    }): Promise<{ ok: boolean; alertsTriggeredCount: number; message?: string }> => {
      const currentPrice =
        params.product.saleType === 'wholesale'
          ? params.product.wholesalePriceDZD || params.product.retailPriceDZD
          : params.product.retailPriceDZD;
      try {
        const res = await fetch('/api/notifications/product-event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getPrivilegedAuthHeaders() },
          body: JSON.stringify({
            productId: params.product.id,
            name: params.product.name,
            image: params.product.image,
            vendorId: params.product.vendorId,
            vendorName: params.product.vendorName,
            currentPriceDZD: currentPrice,
            currentStock: params.product.stock,
            newPriceDZD: params.newPriceDZD,
            newStock: params.newStock,
            source: params.source || 'merchant_update',
          }),
        });
        const data = await safeReadJsonBody(res);
        if (data?.success && data.productState) {
          setLiveProductOverrides((prev) => ({
            ...prev,
            [data.productState.productId]: data.productState,
          }));
          return {
            ok: true,
            alertsTriggeredCount: Number(data.alertsTriggeredCount || 0),
          };
        }
        return { ok: false, alertsTriggeredCount: 0, message: data?.error };
      } catch (err: any) {
        return { ok: false, alertsTriggeredCount: 0, message: err?.message || 'Network error' };
      }
    },
    []
  );

  const updateOrderLiveProgress = useCallback(
    async (params: {
      orderId: string;
      trackingCode?: string;
      deliveryStage?: DeliveryStage;
      escrowStatus?: Order['escrowStatus'];
      courierCompany?: string;
      source?: string;
      orderSummary?: {
        totalAmountDZD: number;
        saleType: SaleType;
        commissionPercentage: number;
        productName: string;
      };
    }): Promise<{ ok: boolean; orderState?: LiveOrderProgressState; autoCreditedRight?: unknown }> => {
      try {
        const res = await fetch('/api/orders/realtime-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getPrivilegedAuthHeaders() },
          body: JSON.stringify(params),
        });
        const data = await safeReadJsonBody(res);
        if (data?.success && data.orderState) {
          setLiveOrderStates((prev) => ({
            ...prev,
            [data.orderState.orderId]: data.orderState,
          }));
          return {
            ok: true,
            orderState: data.orderState,
            autoCreditedRight: data.autoCreditedRight,
          };
        }
        return { ok: false };
      } catch {
        return { ok: false };
      }
    },
    []
  );

  const syncOrderCheckpoint = useCallback(
    async (params: {
      orderId: string;
      checkpointIndex: number;
      originWilayaCode?: string;
      destinationWilayaCode?: string;
      trackingCode?: string;
      courierCompany?: string;
      orderSummary?: {
        totalAmountDZD: number;
        saleType: SaleType;
        commissionPercentage: number;
        productName: string;
      };
    }): Promise<{ ok: boolean; orderState?: LiveOrderProgressState; autoCreditedRight?: unknown }> => {
      try {
        const res = await fetch('/api/orders/checkpoint-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getPrivilegedAuthHeaders() },
          body: JSON.stringify(params),
        });
        const data = await safeReadJsonBody(res);
        if (data?.success && data.orderState) {
          setLiveOrderStates((prev) => ({
            ...prev,
            [data.orderState.orderId]: data.orderState,
          }));
          return {
            ok: true,
            orderState: data.orderState,
            autoCreditedRight: data.autoCreditedRight,
          };
        }
        return { ok: false };
      } catch {
        return { ok: false };
      }
    },
    []
  );

  const persistPushPreferences = useCallback(
    async (nextPrefs: BrowserPushPreferences) => {
      saveStoredPushPreferences(nextPrefs);
      try {
        await fetch('/api/notifications/push-preferences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscriberId,
            enabled: nextPrefs.enabled,
            simulatedPushEnabled: nextPrefs.simulatedPushEnabled !== false,
            soundEnabled: nextPrefs.soundEnabled !== false,
            autoWatchDropMonitorEnabled: nextPrefs.autoWatchDropMonitorEnabled !== false,
            notifyOnOrderStatus: nextPrefs.notifyOnOrderStatus,
            notifyOnPriceUpdates: nextPrefs.notifyOnPriceUpdates,
            notifyOnLowStock: nextPrefs.notifyOnLowStock,
            permission: nextPrefs.permission,
          }),
        });
      } catch {
        // Local storage already persisted
      }
    },
    [subscriberId]
  );

  const enableBrowserPushNotifications = useCallback(async (): Promise<{
    ok: boolean;
    permission: BrowserPushPermissionState;
    prefs: BrowserPushPreferences;
  }> => {
    const permission = await requestBrowserPushPermission();
    const nextPrefs: BrowserPushPreferences = {
      ...browserPushPrefsRef.current,
      enabled: permission === 'granted',
      permission,
      updatedAt: new Date().toISOString(),
    };
    setBrowserPushPrefs(nextPrefs);
    await persistPushPreferences(nextPrefs);
    if (permission === 'granted') {
      void sendTestBrowserPushNotification(onBrowserPushClickRef.current);
    }
    return { ok: permission === 'granted', permission, prefs: nextPrefs };
  }, [persistPushPreferences]);

  const updateBrowserPushPrefs = useCallback(
    async (
      patch: Partial<
        Pick<
          BrowserPushPreferences,
          | 'enabled'
          | 'simulatedPushEnabled'
          | 'soundEnabled'
          | 'autoWatchDropMonitorEnabled'
          | 'notifyOnOrderStatus'
          | 'notifyOnPriceUpdates'
          | 'notifyOnLowStock'
        >
      >
    ): Promise<BrowserPushPreferences> => {
      const currentPerm = getBrowserNotificationPermission();
      const nextPrefs: BrowserPushPreferences = {
        ...browserPushPrefsRef.current,
        ...patch,
        enabled:
          typeof patch.enabled === 'boolean'
            ? patch.enabled && currentPerm === 'granted'
            : browserPushPrefsRef.current.enabled && currentPerm === 'granted',
        permission: currentPerm,
        updatedAt: new Date().toISOString(),
      };
      setBrowserPushPrefs(nextPrefs);
      await persistPushPreferences(nextPrefs);
      return nextPrefs;
    },
    [persistPushPreferences]
  );

  const testBrowserPushNotification = useCallback(async (): Promise<boolean> => {
    const currentPerm = getBrowserNotificationPermission();
    if (currentPerm !== 'granted') {
      const res = await enableBrowserPushNotifications();
      return res.ok;
    }
    return sendTestBrowserPushNotification(onBrowserPushClickRef.current);
  }, [enableBrowserPushNotifications]);

  const ingestTriggeredAlerts = useCallback(
    (alerts: SmartOrderNotification[]) => {
      if (!Array.isArray(alerts)) return;
      for (const alert of alerts) {
        if (!alert || !alert.id) continue;
        onAlertRef.current(alert);
        const browserShouldFire = shouldTriggerBrowserPush(alert, browserPushPrefsRef.current);
        if (browserShouldFire) {
          void showBrowserPushNotification(alert, onBrowserPushClickRef.current);
        }
        enqueueSimulatedPush(alert, { force: true, browserDelivered: browserShouldFire });
      }
    },
    [enqueueSimulatedPush]
  );

  const triggerSimulatedTestPush = useCallback(
    async (product?: Product): Promise<SmartOrderNotification | null> => {
      try {
        const res = await fetch('/api/price-watch-bot/test-push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscriberId,
            product: product
              ? {
                  productId: product.id,
                  name: product.name,
                  image: product.image,
                  vendorId: product.vendorId,
                  vendorName: product.vendorName,
                  priceDZD:
                    product.saleType === 'wholesale'
                      ? product.wholesalePriceDZD || product.retailPriceDZD
                      : product.retailPriceDZD,
                }
              : undefined,
          }),
        });
        const data = await safeReadJsonBody<any>(res);
        if (data?.success && Array.isArray(data.triggeredAlerts) && data.triggeredAlerts.length > 0) {
          ingestTriggeredAlerts(data.triggeredAlerts);
          return data.triggeredAlerts[0] as SmartOrderNotification;
        }
      } catch {
        // Offline client fallback below
      }

      const fallbackOldPrice = product
        ? product.saleType === 'wholesale'
          ? product.wholesalePriceDZD || product.retailPriceDZD
          : product.retailPriceDZD
        : 8500;
      const fallbackNewPrice = Math.max(400, Math.round(fallbackOldPrice * 0.88));
      const fallbackNotif: SmartOrderNotification = {
        id: `sim-push-${Date.now()}`,
        orderId: 'PUSH-SIM',
        type: 'stock_alert_price_drop',
        title: `انخفاض فوري في السعر (-12%): ${product?.name || 'منتج في قائمة المراقبة'}`,
        message: `تراجع سعر السلعة من ${fallbackOldPrice.toLocaleString('ar-DZ')} د.ج إلى ${fallbackNewPrice.toLocaleString('ar-DZ')} د.ج.`,
        timestamp: 'الآن',
        read: false,
        statusIcon: 'tag',
        productId: product?.id,
        productName: product?.name || 'منتج مراقَب في PriceWatchBot',
        productImage: product?.image,
        senderMerchantName: product?.vendorName || 'متجر معتمد',
        oldPriceDZD: fallbackOldPrice,
        newPriceDZD: fallbackNewPrice,
        discountPercent: 12,
        discountSavingsDZD: fallbackOldPrice - fallbackNewPrice,
        alertKind: 'price_drop',
        isRealTimeWs: true,
      };
      ingestTriggeredAlerts([fallbackNotif]);
      return fallbackNotif;
    },
    [subscriberId, ingestTriggeredAlerts]
  );

  return {
    subscriberId,
    wsStatus,
    connectedClientsCount,
    trackedWatches,
    liveProductOverrides,
    liveOrderStates,
    liveEcosystemMesh,
    browserPushPrefs,
    simulatedPushQueue,
    simulatedPushHistory,
    isProductTracked,
    toggleTrackProduct,
    updateTrackPrefs,
    triggerProductMutation,
    updateOrderLiveProgress,
    syncOrderCheckpoint,
    enableBrowserPushNotifications,
    updateBrowserPushPrefs,
    testBrowserPushNotification,
    dismissSimulatedPush,
    clearAllSimulatedPushes,
    ingestTriggeredAlerts,
    triggerSimulatedTestPush,
  };
}
