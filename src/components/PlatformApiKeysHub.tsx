import React, { useState, useEffect, useCallback } from 'react';
import {
  KeyRound,
  ShieldCheck,
  Lock,
  Unlock,
  Plus,
  Copy,
  Check,
  RefreshCw,
  Ban,
  Trash2,
  Terminal,
  Play,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Server,
  Sparkles,
  Code2,
  Activity,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import {
  getOwnerCodeSetupStatus,
  claimFirstRunOwnerPersonalCode,
  verifyOwnerPersonalCodeDetailed,
  getInMemoryOwnerSessionToken,
  clearInMemoryOwnerSessionToken,
  getPrivilegedAuthHeaders,
} from '../utils/ownerSecurity';

type PlatformApiScope =
  | 'catalog:read'
  | 'merchants:read'
  | 'logistics:read'
  | 'clothing:write'
  | 'treasury:read'
  | 'webhooks:sync';

type PlatformApiActorType = 'platform_master' | 'merchant' | 'factory' | 'partner_integration';

interface PlatformApiKeyItem {
  id: string;
  name: string;
  actorType: PlatformApiActorType;
  environment: 'live' | 'test';
  keyPrefix: string;
  scopes: PlatformApiScope[];
  status: 'active' | 'revoked';
  rateLimitPerMin: number;
  requestsCount: number;
  lastUsedAtIso: string | null;
  createdAtIso: string;
  createdBy: string;
  rotatedAtIso: string | null;
  revokedAtIso: string | null;
  expiresAtIso: string | null;
  notes: string;
}

interface GatewayEndpointDoc {
  method: string;
  path: string;
  scope: string | null;
  descriptionAr: string;
}

interface GatewayLogItem {
  id: string;
  timestampIso: string;
  keyPrefix: string;
  actorType: PlatformApiActorType;
  method: string;
  endpoint: string;
  statusCode: number;
  scopeChecked: string;
}

const SCOPE_LABELS_AR: Record<PlatformApiScope, { label: string; desc: string }> = {
  'catalog:read': { label: 'قراءة الملابس', desc: 'استعراض كتالوج الملابس الأساسي والمفلتر' },
  'merchants:read': { label: 'قراءة المتاجر', desc: 'قائمة التجار والمصانع المعتمدة' },
  'logistics:read': { label: 'الشحن 58 ولاية', desc: 'شركات التوصيل ومؤشرات الشحن' },
  'clothing:write': { label: 'نشر الملابس', desc: 'نشر عروض الملابس بالسعر والرابط برمجياً' },
  'treasury:read': { label: 'ملخص الخزينة', desc: 'متابعة مؤشرات السيولة والعمولات 1%–3%' },
  'webhooks:sync': { label: 'مزامنة الأحداث', desc: 'تنسيق إشعارات المنصة والربط السحابي' },
};

const ACTOR_LABELS_AR: Record<PlatformApiActorType, string> = {
  platform_master: 'مفتاح المنصة الرئيسي',
  merchant: 'تاجر / متجر معتمد',
  factory: 'مصنع / ورشة نسيج',
  partner_integration: 'شريك تكامل خارجي',
};

export const PlatformApiKeysHub: React.FC = () => {
  const [ownerAuthUnlocked, setOwnerAuthUnlocked] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );
  const [setupRequired, setSetupRequired] = useState(false);
  const [ownerCodeInput, setOwnerCodeInput] = useState('');
  const [showOwnerInput, setShowOwnerInput] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingStatus, setLoadingStatus] = useState(true);
  const [activeKeysCount, setActiveKeysCount] = useState(0);
  const [revokedKeysCount, setRevokedKeysCount] = useState(0);
  const [totalRequestsServed, setTotalRequestsServed] = useState(0);
  const [envMasterKeyConfigured, setEnvMasterKeyConfigured] = useState(false);
  const [endpointsCatalog, setEndpointsCatalog] = useState<GatewayEndpointDoc[]>([]);
  const [keysList, setKeysList] = useState<PlatformApiKeyItem[]>([]);
  const [gatewayLogs, setGatewayLogs] = useState<GatewayLogItem[]>([]);

  // Create key form state
  const [keyName, setKeyName] = useState('المفتاح الرئيسي للمنصة — إنتاج');
  const [actorType, setActorType] = useState<PlatformApiActorType>('platform_master');
  const [environment, setEnvironment] = useState<'live' | 'test'>('live');
  const [selectedScopes, setSelectedScopes] = useState<PlatformApiScope[]>([
    'catalog:read',
    'merchants:read',
    'logistics:read',
    'clothing:write',
    'treasury:read',
    'webhooks:sync',
  ]);
  const [rateLimitPerMin, setRateLimitPerMin] = useState<number>(180);
  const [expiresInDays, setExpiresInDays] = useState<number>(365);
  const [notes, setNotes] = useState('مفتاح المنصة المعتمد للتكامل البرمجي والربط المباشر.');
  const [creatingKey, setCreatingKey] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Held in JS memory ONLY; never written to localStorage/sessionStorage
  const [oneTimeSecretKey, setOneTimeSecretKey] = useState<string | null>(null);
  const [oneTimeSecretPrefix, setOneTimeSecretPrefix] = useState<string | null>(null);
  const [copiedOneTimeKey, setCopiedOneTimeKey] = useState(false);
  const [busyKeyId, setBusyKeyId] = useState<string | null>(null);

  // Interactive API v1 Tester
  const [testerApiKey, setTesterApiKey] = useState('');
  const [testerEndpoint, setTesterEndpoint] = useState<string>('/api/v1/health');
  const [testerLoading, setTesterLoading] = useState(false);
  const [testerStatus, setTesterStatus] = useState<number | null>(null);
  const [testerResponseText, setTesterResponseText] = useState<string>('');
  const [testerHeadersInfo, setTesterHeadersInfo] = useState<string | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const canonicalBaseUrl =
    typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null'
      ? window.location.origin
      : 'https://souq-alanaqadz.com';

  const fetchPlatformKeysStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/platform-keys/status', {
        headers: { ...getPrivilegedAuthHeaders() },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setOwnerAuthUnlocked(Boolean(data.ownerAuthUnlocked));
        setActiveKeysCount(Number(data.activeKeysCount || 0));
        setRevokedKeysCount(Number(data.revokedKeysCount || 0));
        setTotalRequestsServed(Number(data.totalRequestsServed || 0));
        setEnvMasterKeyConfigured(Boolean(data.envMasterKeyConfigured));
        if (Array.isArray(data.endpointsCatalog)) {
          setEndpointsCatalog(data.endpointsCatalog);
        }
        if (Array.isArray(data.keys)) {
          setKeysList(data.keys);
        } else {
          setKeysList([]);
        }
        if (Array.isArray(data.recentGatewayLogs)) {
          setGatewayLogs(data.recentGatewayLogs);
        } else {
          setGatewayLogs([]);
        }
      }
    } catch {
      // ignore transient status poll error
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void getOwnerCodeSetupStatus().then((st) => {
      setSetupRequired(st.setupRequired);
    });
    void fetchPlatformKeysStatus();

    const onSecurityChanged = (ev: Event) => {
      const authed = Boolean((ev as CustomEvent)?.detail?.authenticated);
      setOwnerAuthUnlocked(authed);
      void fetchPlatformKeysStatus();
    };
    window.addEventListener('dz_owner_security_state_changed', onSecurityChanged);
    return () => {
      window.removeEventListener('dz_owner_security_state_changed', onSecurityChanged);
    };
  }, [fetchPlatformKeysStatus]);

  const handleUnlockOwnerVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = setupRequired
        ? await claimFirstRunOwnerPersonalCode(ownerCodeInput)
        : await verifyOwnerPersonalCodeDetailed(ownerCodeInput);

      if (res.verified) {
        setOwnerAuthUnlocked(true);
        setSetupRequired(false);
        setOwnerCodeInput('');
        await fetchPlatformKeysStatus();
      } else {
        setAuthError(res.error || 'تعذر التحقق من الكود الشخصي للمالك.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLockOwnerSession = () => {
    clearInMemoryOwnerSessionToken();
    setOwnerAuthUnlocked(false);
    setOneTimeSecretKey(null);
    setOneTimeSecretPrefix(null);
    setKeysList([]);
  };

  const applyPreset = (
    presetActor: PlatformApiActorType,
    presetEnv: 'live' | 'test',
    presetName: string,
    presetScopes: PlatformApiScope[]
  ) => {
    setActorType(presetActor);
    setEnvironment(presetEnv);
    setKeyName(presetName);
    setSelectedScopes(presetScopes);
  };

  const toggleScope = (scope: PlatformApiScope) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const handleCreatePlatformApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    if (selectedScopes.length === 0) {
      setActionMessage({ type: 'error', text: 'يرجى تحديد صلاحية واحدة على الأقل لمفتاح API.' });
      return;
    }
    setCreatingKey(true);
    try {
      const res = await fetch('/api/platform-keys/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          name: keyName,
          actorType,
          environment,
          scopes: selectedScopes,
          rateLimitPerMin,
          expiresInDays: expiresInDays > 0 ? expiresInDays : undefined,
          notes,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setOneTimeSecretKey(data.oneTimePlaintextKey || null);
        setOneTimeSecretPrefix(data.keyRecord?.keyPrefix || null);
        setCopiedOneTimeKey(false);
        if (data.oneTimePlaintextKey) {
          setTesterApiKey(data.oneTimePlaintextKey);
        }
        setActionMessage({
          type: 'success',
          text: data.message || 'تم إنشاء مفتاح API الخاص بالمنصة بنجاح.',
        });
        await fetchPlatformKeysStatus();
      } else {
        setActionMessage({
          type: 'error',
          text: data?.error || 'تعذر إنشاء مفتاح API. يرجى التحقق من جلسة المالك.',
        });
      }
    } catch {
      setActionMessage({ type: 'error', text: 'تعذر الاتصال بالخادم أثناء إنشاء المفتاح.' });
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRotateKey = async (keyId: string) => {
    setBusyKeyId(keyId);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/platform-keys/${encodeURIComponent(keyId)}/rotate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setOneTimeSecretKey(data.oneTimePlaintextKey || null);
        setOneTimeSecretPrefix(data.keyRecord?.keyPrefix || null);
        if (data.oneTimePlaintextKey) {
          setTesterApiKey(data.oneTimePlaintextKey);
        }
        setActionMessage({ type: 'success', text: data.message });
        await fetchPlatformKeysStatus();
      } else {
        setActionMessage({ type: 'error', text: data?.error || 'فشل تدوير المفتاح.' });
      }
    } finally {
      setBusyKeyId(null);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    setBusyKeyId(keyId);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/platform-keys/${encodeURIComponent(keyId)}/revoke`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setActionMessage({ type: 'success', text: data.message });
        await fetchPlatformKeysStatus();
      } else {
        setActionMessage({ type: 'error', text: data?.error || 'فشل إيقاف المفتاح.' });
      }
    } finally {
      setBusyKeyId(null);
    }
  };

  const handleDeleteKey = async (keyId: string) => {
    setBusyKeyId(keyId);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/platform-keys/${encodeURIComponent(keyId)}`, {
        method: 'DELETE',
        headers: {
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setActionMessage({ type: 'success', text: data.message });
        await fetchPlatformKeysStatus();
      } else {
        setActionMessage({ type: 'error', text: data?.error || 'فشل حذف السجل.' });
      }
    } finally {
      setBusyKeyId(null);
    }
  };

  const handleCopyOneTimeKey = () => {
    if (!oneTimeSecretKey || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(oneTimeSecretKey).catch(() => {});
    setCopiedOneTimeKey(true);
    setTimeout(() => setCopiedOneTimeKey(false), 3000);
  };

  const handleRunGatewayTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesterLoading(true);
    setTesterStatus(null);
    setTesterResponseText('');
    setTesterHeadersInfo(null);
    try {
      const headers: Record<string, string> = {};
      if (testerApiKey.trim()) {
        headers['X-Platform-Api-Key'] = testerApiKey.trim();
      }
      const isPostPublish = testerEndpoint === '/api/v1/clothing/publish';
      const res = await fetch(testerEndpoint, {
        method: isPostPublish ? 'POST' : 'GET',
        headers: isPostPublish
          ? { 'Content-Type': 'application/json', ...headers }
          : headers,
        body: isPostPublish
          ? JSON.stringify({
              name: 'طقم بدلة رجالية صوف ميرينو (نشر تجريبي API)',
              priceDZD: 18500,
              saleType: 'retail',
              category: 'men',
              originWilaya: '16 - الجزائر العاصمة',
            })
          : undefined,
      });
      setTesterStatus(res.status);
      const remaining = res.headers.get('X-RateLimit-Remaining');
      const limit = res.headers.get('X-RateLimit-Limit');
      const lawScope = res.headers.get('X-Law-1805-Scope');
      if (remaining || limit || lawScope) {
        setTesterHeadersInfo(
          `RateLimit: ${remaining ?? '-'}/${limit ?? '-'} · LawScope: ${lawScope ?? 'clothing-only'}`
        );
      }
      const data = await safeReadJsonBody<any>(res);
      setTesterResponseText(JSON.stringify(data, null, 2));
      await fetchPlatformKeysStatus();
    } catch (err: any) {
      setTesterStatus(500);
      setTesterResponseText(JSON.stringify({ success: false, error: err?.message || 'Request failed' }, null, 2));
    } finally {
      setTesterLoading(false);
    }
  };

  const sampleKeyDisplay = oneTimeSecretKey || 'dz_anaqa_live_YOUR_PLATFORM_API_KEY';
  const curlExample = `curl -s "${canonicalBaseUrl}${testerEndpoint}" \\\n  -H "X-Platform-Api-Key: ${sampleKeyDisplay}"`;

  const handleCopyCurl = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(curlExample).catch(() => {});
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8" dir="rtl">
      {/* Header Banner */}
      <section className="bg-stone-950 text-white rounded-3xl p-6 sm:p-8 border border-stone-800 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-black">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                <KeyRound className="w-3.5 h-3.5" />
                <span>بوابة API الرسمية الخاصة بالمنصة (/api/v1)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>تشفير SHA-256 · القانون 18-05 و 18-07</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              إنشاء وإدارة مفاتيح API الخاصة بالمنصة (Platform API Keys)
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 max-w-3xl leading-relaxed">
              أنشئ مفاتيح API مشفرة خاصة بمنصة الأناقة لربط أنظمة المصانع، متاجر التجار، وتطبيقات الشركاء
              مباشرة مع بوابة <span className="font-mono text-amber-300">/api/v1/*</span> بالدينار الجزائري (DZD) مع
              صلاحيات دقيقة (Scopes) وسقف معدل طلبات محمي.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 shrink-0">
            <div className="bg-stone-900/90 border border-stone-800 rounded-2xl px-4 py-3">
              <div className="text-[11px] text-stone-400 font-bold">المفاتيح النشطة</div>
              <div className="text-xl font-black text-emerald-400 tabular-nums mt-0.5">{activeKeysCount}</div>
            </div>
            <div className="bg-stone-900/90 border border-stone-800 rounded-2xl px-4 py-3">
              <div className="text-[11px] text-stone-400 font-bold">الطلبات المنفذة</div>
              <div className="text-xl font-black text-amber-400 tabular-nums mt-0.5">{totalRequestsServed}</div>
            </div>
            <div className="bg-stone-900/90 border border-stone-800 rounded-2xl px-4 py-3">
              <div className="text-[11px] text-stone-400 font-bold">المفاتيح الملغاة</div>
              <div className="text-xl font-black text-stone-300 tabular-nums mt-0.5">{revokedKeysCount}</div>
            </div>
            <div className="bg-stone-900/90 border border-stone-800 rounded-2xl px-4 py-3">
              <div className="text-[11px] text-stone-400 font-bold">حالة البوابة</div>
              <div className="text-xs font-black text-emerald-300 mt-1 flex items-center gap-1">
                <Activity className="w-3.5 h-3.5" />
                <span>/api/v1 جاهز</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-stone-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-stone-300">
            <span className="inline-flex items-center gap-1.5">
              <Server className="w-4 h-4 text-emerald-400" />
              <span>التحقق في الخادم بتوقيت ثابت (Timing-Safe SHA-256)</span>
            </span>
            <span className="text-stone-600">|</span>
            <span>
              مفتاح البيئة الثابت (PLATFORM_MASTER_API_KEY):{' '}
              <strong className={envMasterKeyConfigured ? 'text-emerald-400' : 'text-stone-400'}>
                {envMasterKeyConfigured ? 'مضبوط في Secrets' : 'اختياري (مفاتيح الخادم المُولّدة مفعّلة)'}
              </strong>
            </span>
          </div>

          {ownerAuthUnlocked && (
            <button
              type="button"
              onClick={handleLockOwnerSession}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>قفل جلسة إدارة المفاتيح</span>
            </button>
          )}
        </div>
      </section>

      {/* Owner Authentication Gate if locked */}
      {!ownerAuthUnlocked ? (
        <section className="bg-white rounded-3xl border-2 border-amber-200 p-6 sm:p-8 shadow-sm max-w-2xl mx-auto space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-black text-stone-950">
                {setupRequired
                  ? 'إعداد الكود الشخصي للمالك لفتح خزينة مفاتيح API'
                  : 'فتح بوابة إنشاء وإدارة مفاتيح API الخاصة بالمنصة'}
              </h2>
              <p className="text-xs text-stone-600 leading-relaxed">
                {setupRequired
                  ? 'قم بتعيين الكود الشخصي السري للمالك (8 أحرف على الأقل) مرة واحدة لحماية صلاحية توليد وتدوير وإلغاء مفاتيح API.'
                  : 'أدخل الكود الشخصي السري للمالك للوصول إلى توليد مفاتيح المنصة الرئيسية، مفاتيح المصانع والتجار، وإدارة الصلاحيات.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlockOwnerVault} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5">
                {setupRequired ? 'إنشاء الكود الشخصي السري للمالك:' : 'الكود الشخصي السري للمالك:'}
              </label>
              <div className="relative">
                <input
                  type={showOwnerInput ? 'text' : 'password'}
                  value={ownerCodeInput}
                  onChange={(e) => setOwnerCodeInput(e.target.value)}
                  placeholder="أدخل الكود السري (8 أحرف أو أرقام على الأقل)"
                  className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 pl-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowOwnerInput((v) => !v)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-800"
                  aria-label="إظهار أو إخفاء الكود"
                >
                  {showOwnerInput ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-black text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Unlock className="w-4 h-4 text-amber-400" />
              <span>
                {authLoading
                  ? 'جاري التحقق والتشفير...'
                  : setupRequired
                  ? 'حفظ الكود وفتح بوابة مفاتيح API'
                  : 'تأكيد الهوية وفتح إدارة مفاتيح API'}
              </span>
            </button>
          </form>
        </section>
      ) : (
        <>
          {/* One-Time Plaintext Key Reveal Alert */}
          {oneTimeSecretKey && (
            <section className="bg-emerald-950 text-white rounded-3xl border-2 border-emerald-400 p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <h2 className="text-base font-black text-emerald-200">
                      تم إنشاء مفتاح API الخاص بالمنصة بنجاح ({oneTimeSecretPrefix})
                    </h2>
                    <p className="text-xs text-emerald-100/80">
                      يظهر النص الكامل للمفتاح هنا مرة واحدة فقط — يتم حفظ بصمته المشفرة SHA-256 فقط على الخادم.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOneTimeSecretKey(null);
                    setOneTimeSecretPrefix(null);
                  }}
                  className="text-xs px-3 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-emerald-100 font-bold self-start"
                >
                  تم الحفظ · إخفاء
                </button>
              </div>

              <div className="bg-stone-950/90 border border-emerald-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <code className="font-mono text-xs sm:text-sm text-amber-300 break-all select-all" dir="ltr">
                  {oneTimeSecretKey}
                </code>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyOneTimeKey}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-xs transition-colors"
                  >
                    {copiedOneTimeKey ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedOneTimeKey ? 'تم النسخ!' : 'نسخ المفتاح'}</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {actionMessage && (
            <div
              className={`rounded-2xl p-4 border text-xs font-bold flex items-center gap-2 ${
                actionMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {actionMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              )}
              <span>{actionMessage.text}</span>
            </div>
          )}

          {/* Create Platform API Key Studio */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-200">
                <div>
                  <h2 className="text-lg font-black text-stone-950 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-600" />
                    <span>توليد مفتاح API جديد خاص بالمنصة</span>
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    اختر قالباً جاهزاً أو خصص الصلاحيات (Scopes) وسقف الطلبات
                  </p>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    applyPreset('platform_master', 'live', 'المفتاح الرئيسي للمنصة — إنتاج', [
                      'catalog:read',
                      'merchants:read',
                      'logistics:read',
                      'clothing:write',
                      'treasury:read',
                      'webhooks:sync',
                    ])
                  }
                  className="p-2.5 rounded-xl border border-stone-200 hover:border-stone-900 hover:bg-stone-50 text-right transition-colors"
                >
                  <div className="text-xs font-black text-stone-950">رئيسي شامل</div>
                  <div className="text-[11px] text-stone-500">كل الصلاحيات</div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset('factory', 'live', 'مفتاح مصنع / ورشة نسيج', [
                      'catalog:read',
                      'merchants:read',
                      'logistics:read',
                      'clothing:write',
                    ])
                  }
                  className="p-2.5 rounded-xl border border-stone-200 hover:border-emerald-700 hover:bg-emerald-50/40 text-right transition-colors"
                >
                  <div className="text-xs font-black text-stone-950">مصنع / ورشة</div>
                  <div className="text-[11px] text-stone-500">نشر + كتالوج</div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset('merchant', 'live', 'مفتاح تاجر / متجر ألبسة', [
                      'catalog:read',
                      'merchants:read',
                      'clothing:write',
                    ])
                  }
                  className="p-2.5 rounded-xl border border-stone-200 hover:border-amber-700 hover:bg-amber-50/40 text-right transition-colors"
                >
                  <div className="text-xs font-black text-stone-950">تاجر / متجر</div>
                  <div className="text-[11px] text-stone-500">مزامنة ونشر</div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset('partner_integration', 'test', 'مفتاح شريك للتجربة (Sandbox)', [
                      'catalog:read',
                      'merchants:read',
                      'logistics:read',
                    ])
                  }
                  className="p-2.5 rounded-xl border border-stone-200 hover:border-sky-700 hover:bg-sky-50/40 text-right transition-colors"
                >
                  <div className="text-xs font-black text-stone-950">شريك تجريبي</div>
                  <div className="text-[11px] text-stone-500">قراءة فقط (Test)</div>
                </button>
              </div>

              <form onSubmit={handleCreatePlatformApiKey} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">اسم المفتاح والغرض:</label>
                    <input
                      type="text"
                      value={keyName}
                      onChange={(e) => setKeyName(e.target.value)}
                      placeholder="مثال: مفتاح ربط مصنع سطيف للنسيج"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 font-semibold focus:outline-none focus:ring-2 focus:ring-stone-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">الجهة المستفيدة:</label>
                    <select
                      value={actorType}
                      onChange={(e) => setActorType(e.target.value as PlatformApiActorType)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 font-semibold bg-white"
                    >
                      <option value="platform_master">مفتاح المنصة الرئيسي (Master)</option>
                      <option value="factory">مصنع أو ورشة نسيج</option>
                      <option value="merchant">تاجر أو متجر ملابس</option>
                      <option value="partner_integration">شريك تكامل تقني / شحن</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">البيئة:</label>
                    <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setEnvironment('live')}
                        className={`py-2 rounded-lg font-bold transition-colors ${
                          environment === 'live' ? 'bg-stone-900 text-white' : 'text-stone-600'
                        }`}
                      >
                        Live (إنتاج)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnvironment('test')}
                        className={`py-2 rounded-lg font-bold transition-colors ${
                          environment === 'test' ? 'bg-amber-600 text-white' : 'text-stone-600'
                        }`}
                      >
                        Test (تجربة)
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">سقف الطلبات / دقيقة:</label>
                    <input
                      type="number"
                      min={20}
                      max={600}
                      value={rateLimitPerMin}
                      onChange={(e) => setRateLimitPerMin(Number(e.target.value) || 120)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">صلاحية المفتاح:</label>
                    <select
                      value={expiresInDays}
                      onChange={(e) => setExpiresInDays(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-stone-900 font-semibold bg-white"
                    >
                      <option value={90}>90 يوماً</option>
                      <option value={180}>180 يوماً</option>
                      <option value={365}>سنة كاملة (365 يوم)</option>
                      <option value={0}>بدون تاريخ انتهاء</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-2">
                    صلاحيات الوصول الدقيقة (Scopes — القانون 18-05 ملابس فقط):
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(Object.keys(SCOPE_LABELS_AR) as PlatformApiScope[]).map((scope) => {
                      const active = selectedScopes.includes(scope);
                      return (
                        <button
                          key={scope}
                          type="button"
                          onClick={() => toggleScope(scope)}
                          className={`p-2.5 rounded-xl border text-right transition-all flex items-start justify-between gap-2 ${
                            active
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : 'bg-stone-50 border-stone-200 text-stone-600'
                          }`}
                        >
                          <div>
                            <div className="font-black text-xs">{SCOPE_LABELS_AR[scope].label}</div>
                            <div className="text-[11px] opacity-80">{SCOPE_LABELS_AR[scope].desc}</div>
                            <div className="font-mono text-[10px] text-stone-500 mt-0.5">{scope}</div>
                          </div>
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 ${
                              active ? 'bg-emerald-600 text-white' : 'border border-stone-300 bg-white'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">ملاحظات تقنية (اختياري):</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="وصف مختصر للتطبيق أو النظام المرتبط..."
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-stone-800"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingKey}
                  className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{creatingKey ? 'جاري التوليد والتشفير...' : 'إنشاء مفتاح API الخاص بالمنصة الآن'}</span>
                </button>
              </form>
            </div>

            {/* Live Gateway Interactive Tester & Snippets */}
            <div className="lg:col-span-5 bg-stone-900 text-white rounded-3xl border border-stone-800 p-6 shadow-lg space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    <span>مختبر بوابة API الحية (/api/v1)</span>
                  </h2>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    اختبر مفتاحك مباشرة على الخادم وتحقق من الترويسات والأمان
                  </p>
                </div>
              </div>

              <form onSubmit={handleRunGatewayTest} className="space-y-3 text-xs">
                <div>
                  <label className="block text-stone-300 font-bold mb-1">مفتاح API للاختبار (X-Platform-Api-Key):</label>
                  <input
                    type="text"
                    value={testerApiKey}
                    onChange={(e) => setTesterApiKey(e.target.value)}
                    placeholder="dz_anaqa_live_..."
                    dir="ltr"
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-950 border border-stone-700 text-amber-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-stone-300 font-bold mb-1">نقطة النهاية (Endpoint):</label>
                  <select
                    value={testerEndpoint}
                    onChange={(e) => setTesterEndpoint(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2.5 rounded-xl bg-stone-950 border border-stone-700 text-white font-mono text-xs"
                  >
                    <option value="/api/v1/health">GET /api/v1/health</option>
                    <option value="/api/v1/catalog/clothing">GET /api/v1/catalog/clothing</option>
                    <option value="/api/v1/merchants/stores">GET /api/v1/merchants/stores</option>
                    <option value="/api/v1/logistics/wilayas">GET /api/v1/logistics/wilayas</option>
                    <option value="/api/v1/treasury/summary">GET /api/v1/treasury/summary</option>
                    <option value="/api/v1/clothing/publish">POST /api/v1/clothing/publish</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={testerLoading}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-stone-950 font-black text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{testerLoading ? 'جاري التنفيذ...' : 'تشغيل طلب API فعلي الآن'}</span>
                </button>
              </form>

              {testerStatus !== null && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded font-mono font-bold ${
                        testerStatus >= 200 && testerStatus < 300
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      HTTP {testerStatus}
                    </span>
                    {testerHeadersInfo && (
                      <span className="font-mono text-stone-400 text-[10px]">{testerHeadersInfo}</span>
                    )}
                  </div>
                  <pre
                    dir="ltr"
                    className="bg-stone-950 border border-stone-800 rounded-xl p-3 text-[11px] font-mono text-emerald-200 overflow-x-auto max-h-52 leading-relaxed"
                  >
                    {testerResponseText}
                  </pre>
                </div>
              )}

              {/* cURL Snippet */}
              <div className="pt-3 border-t border-stone-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-stone-300 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>مثال الربط السريع (cURL):</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1 font-bold"
                  >
                    {copiedCurl ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCurl ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="bg-stone-950 border border-stone-800 rounded-xl p-3 text-[11px] font-mono text-stone-300 overflow-x-auto leading-relaxed"
                >
                  {curlExample}
                </pre>
              </div>
            </div>
          </section>

          {/* Issued Keys Registry */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
              <div>
                <h2 className="text-lg font-black text-stone-950 flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-emerald-700" />
                  <span>سجل مفاتيح API الصادرة عن المنصة ({keysList.length})</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  تُحفظ بصمات المفاتيح مشفرة فقط؛ يمكنك التدوير الفوري أو الإيقاف في أي لحظة
                </p>
              </div>
              <button
                type="button"
                onClick={() => void fetchPlatformKeysStatus()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
                <span>تحديث السجل</span>
              </button>
            </div>

            {keysList.length === 0 ? (
              <div className="text-center py-10 bg-stone-50 rounded-2xl border border-dashed border-stone-300 space-y-2">
                <KeyRound className="w-8 h-8 text-stone-400 mx-auto" />
                <div className="text-sm font-bold text-stone-800">لا توجد مفاتيح API منشأة في السجل بعد</div>
                <p className="text-xs text-stone-500">
                  استخدم النموذج أعلاه لإنشاء أول مفتاح API رئيسي أو مخصص للمصانع والتجار.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {keysList.map((k) => (
                  <div
                    key={k.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      k.status === 'active'
                        ? 'bg-stone-50/70 border-stone-200'
                        : 'bg-red-50/40 border-red-200 opacity-80'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-sm text-stone-950">{k.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-black ${
                              k.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {k.status === 'active' ? 'نشط ومفعّل' : 'ملغى (Revoked)'}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-stone-200 text-stone-800">
                            {ACTOR_LABELS_AR[k.actorType]}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${
                              k.environment === 'live'
                                ? 'bg-stone-900 text-amber-300'
                                : 'bg-sky-100 text-sky-900'
                            }`}
                          >
                            {k.environment}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600">
                          <span className="font-mono font-bold text-stone-900 bg-white px-2.5 py-1 rounded-lg border border-stone-200" dir="ltr">
                            {k.keyPrefix}
                          </span>
                          <span>
                            الطلبات المنفذة: <strong className="tabular-nums text-stone-950">{k.requestsCount}</strong>
                          </span>
                          <span>
                            الحد: <strong className="tabular-nums text-stone-950">{k.rateLimitPerMin}/دقيقة</strong>
                          </span>
                          <span>
                            الإنشاء: {new Date(k.createdAtIso).toLocaleDateString('ar-DZ')}
                          </span>
                          {k.lastUsedAtIso && (
                            <span>آخر استخدام: {new Date(k.lastUsedAtIso).toLocaleTimeString('ar-DZ')}</span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {k.scopes.map((sc) => (
                            <span
                              key={sc}
                              className="px-2 py-0.5 rounded-md bg-white border border-stone-200 font-mono text-[10px] text-stone-700"
                            >
                              {sc}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyKeyId === k.id}
                          onClick={() => void handleRotateKey(k.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>تدوير المفتاح</span>
                        </button>
                        {k.status === 'active' && (
                          <button
                            type="button"
                            disabled={busyKeyId === k.id}
                            onClick={() => void handleRevokeKey(k.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-800 text-xs font-bold transition-colors"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>إلغاء</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyKeyId === k.id}
                          onClick={() => void handleDeleteKey(k.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors"
                          aria-label="حذف سجل المفتاح"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Endpoints Catalog & Recent Gateway Logs */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-3">
              <h3 className="text-base font-black text-stone-950">دليل نقاط النهاية المعتمدة (/api/v1/*)</h3>
              <div className="space-y-2">
                {endpointsCatalog.map((ep) => (
                  <div
                    key={`${ep.method}-${ep.path}`}
                    className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2" dir="ltr">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                            ep.method === 'POST'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {ep.method}
                        </span>
                        <code className="font-mono font-bold text-stone-900">{ep.path}</code>
                      </div>
                      <p className="text-stone-600 mt-1">{ep.descriptionAr}</p>
                    </div>
                    {ep.scope && (
                      <span className="px-2 py-0.5 rounded bg-white border border-stone-200 font-mono text-[10px] text-stone-700 shrink-0">
                        {ep.scope}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm space-y-3">
              <h3 className="text-base font-black text-stone-950">سجل استدعاءات بوابة API الأخيرة</h3>
              {gatewayLogs.length === 0 ? (
                <div className="text-xs text-stone-500 py-8 text-center bg-stone-50 rounded-2xl border border-stone-200">
                  لم يتم تسجيل أي طلبات عبر بوابة /api/v1 بعد. جرّب تشغيل طلب من المختبر أعلاه.
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {gatewayLogs.map((lg) => (
                    <div
                      key={lg.id}
                      className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                            lg.statusCode >= 200 && lg.statusCode < 300
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {lg.statusCode}
                        </span>
                        <code className="font-mono text-[11px] text-stone-900 truncate" dir="ltr">
                          {lg.method} {lg.endpoint}
                        </code>
                      </div>
                      <span className="font-mono text-[10px] text-stone-500 shrink-0" dir="ltr">
                        {lg.keyPrefix}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
