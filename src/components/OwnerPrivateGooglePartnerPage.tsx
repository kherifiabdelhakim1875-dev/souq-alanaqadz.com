import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cloud,
  Coins,
  Handshake,
  Lock,
  Pause,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface OwnerPrivateSuggestionItem {
  id: string;
  source: 'google' | 'partner';
  sourceLabelAr: string;
  category: string;
  title: string;
  detail: string;
  expectedImpactAr: string;
  priority: 'high' | 'medium' | 'normal';
  status: 'new' | 'scheduled' | 'applied';
  statusLabelAr: string;
  cycleNumber: number;
  createdAtAr: string;
  appliedAtAr?: string;
}

interface OwnerPeriodicCycleHistory {
  cycleId: string;
  cycleNumber: number;
  trigger: string;
  ranAtIso: string;
  ranAtAr: string;
  aiEngineUsed: string;
  newSuggestionsCount: number;
  appliedCount: number;
  summaryAr: string;
}

interface OwnerPrivateSnapshot {
  visibilityPolicyLabelAr: string;
  periodicActivationEnabled: boolean;
  intervalMinutes: 5 | 15 | 30 | 60;
  cycleCount: number;
  lastPeriodicRunAtIso: string;
  lastPeriodicRunAtAr: string;
  nextPeriodicRunAtIso: string;
  googleServerMode: string;
  googleServerPolicyAr: string;
  stats: {
    totalSuggestions: number;
    googleCount: number;
    partnerCount: number;
    appliedCount: number;
    pendingCount: number;
  };
  suggestions: OwnerPrivateSuggestionItem[];
  periodicHistory: OwnerPeriodicCycleHistory[];
}

interface OwnerPrivateGooglePartnerPageProps {
  onOpenGoogleServerTab?: () => void;
}

export const OwnerPrivateGooglePartnerPage: React.FC<OwnerPrivateGooglePartnerPageProps> = ({
  onOpenGoogleServerTab,
}) => {
  const [snapshot, setSnapshot] = useState<OwnerPrivateSnapshot | null>(null);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'google' | 'partner'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSavingPeriodic, setIsSavingPeriodic] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [aiDzdStatus, setAiDzdStatus] = useState<{
    cycleCount: number;
    totalDzdGeneratedNet: number;
    netWithdrawableDZD: number;
    withdrawalAvailableNow: boolean;
    authorizedPhoneMasked: string;
    activeBotsCount: number;
  } | null>(null);
  const [isGeneratingDzd, setIsGeneratingDzd] = useState(false);

  const fetchPrivateSuggestions = useCallback(async () => {
    setIsLoading(true);
    try {
      const [res, dzdRes] = await Promise.all([
        fetch('/api/owner/private-google-partner-suggestions', {
          headers: {
            ...getPrivilegedAuthHeaders(),
          },
        }),
        fetch('/api/finance/ai-partners-bots/status', {
          headers: {
            ...getPrivilegedAuthHeaders(),
          },
        }),
      ]);
      if (res.ok) {
        const data = await safeReadJsonBody<any>(res);
        if (data?.success && Array.isArray(data.suggestions)) {
          setSnapshot(data as OwnerPrivateSnapshot);
        }
      }
      if (dzdRes.ok) {
        const dzdData = await safeReadJsonBody<any>(dzdRes);
        if (dzdData?.success) {
          setAiDzdStatus({
            cycleCount: Number(dzdData.engineState?.cycleCount) || 0,
            totalDzdGeneratedNet: Number(dzdData.engineState?.totalDzdGeneratedNet) || 0,
            netWithdrawableDZD: Number(dzdData.unifiedProfit?.netWithdrawableAfterSubscriptionsDZD) || 0,
            withdrawalAvailableNow: Boolean(dzdData.withdrawalAvailableNow),
            authorizedPhoneMasked: String(dzdData.authorizedPhoneMasked || 'محمي (18-07)'),
            activeBotsCount: Number(dzdData.engineState?.activeBotsCount) || 0,
          });
        }
      }
    } catch {
      // ignore transient network failure
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleGenerateAiDzdNow = async () => {
    setIsGeneratingDzd(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/finance/ai-partners-bots/generate-dzd', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({ useAi: true }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setAiDzdStatus((prev) => ({
          cycleCount: Number(data.engineState?.cycleCount) || (prev?.cycleCount ?? 0) + 1,
          totalDzdGeneratedNet: Number(data.engineState?.totalDzdGeneratedNet) || prev?.totalDzdGeneratedNet || 0,
          netWithdrawableDZD: Number(data.unifiedProfit?.netWithdrawableAfterSubscriptionsDZD) || prev?.netWithdrawableDZD || 0,
          withdrawalAvailableNow: Boolean(data.withdrawalAvailableNow),
          authorizedPhoneMasked: String(data.authorizedPhoneMasked || prev?.authorizedPhoneMasked || 'محمي (18-07)'),
          activeBotsCount: prev?.activeBotsCount ?? 15,
        }));
        setFeedback({ ok: true, text: data.message || 'تم جلب المنفعة وعملات الدينار بالذكاء الاصطناعي والشركاء والروبوتات.' });
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر تشغيل محرك جلب الدنانير الآن.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بمحرك جلب الدنانير للمالك.' });
    } finally {
      setIsGeneratingDzd(false);
    }
  };

  useEffect(() => {
    void fetchPrivateSuggestions();
    const handlePing = () => {
      void fetchPrivateSuggestions();
    };
    window.addEventListener('dz_owner_private_suggestions_ping', handlePing);
    return () => {
      window.removeEventListener('dz_owner_private_suggestions_ping', handlePing);
    };
  }, [fetchPrivateSuggestions]);

  const handlePeriodicRefreshNow = async (useAi = true) => {
    setIsRefreshing(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/owner/private-google-partner-suggestions/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({ useAi }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setSnapshot(data as OwnerPrivateSnapshot);
        setFeedback({ ok: true, text: data.message || 'تم التنشيط الدوري وتحديث المقترحات بنجاح.' });
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر تشغيل دورة التنشيط الدوري الآن.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بمحرك التنشيط الدوري الخاص.' });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleUpdatePeriodicSettings = async (enabled: boolean, intervalMinutes: 5 | 15 | 30 | 60) => {
    setIsSavingPeriodic(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/owner/private-google-partner-suggestions/toggle-periodic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({ enabled, intervalMinutes }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setSnapshot(data as OwnerPrivateSnapshot);
        setFeedback({ ok: true, text: data.message });
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر تحديث إعدادات التنشيط الدوري.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر تحديث الجدولة الدورية.' });
    } finally {
      setIsSavingPeriodic(false);
    }
  };

  const handleApplySuggestion = async (id: string) => {
    setApplyingId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/owner/private-google-partner-suggestions/${encodeURIComponent(id)}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setSnapshot(data as OwnerPrivateSnapshot);
        setFeedback({ ok: true, text: data.message });
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر تفعيل المقترح.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر تفعيل المقترح في الخادم.' });
    } finally {
      setApplyingId(null);
    }
  };

  const suggestions = (snapshot?.suggestions || []).filter((item) => {
    if (sourceFilter === 'all') return true;
    return item.source === sourceFilter;
  });

  const nextRunDisplay = snapshot?.nextPeriodicRunAtIso
    ? new Date(snapshot.nextPeriodicRunAtIso).toLocaleTimeString('ar-DZ', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  return (
    <section
      data-testid="owner-private-google-partner-page"
      className="space-y-6 animate-fade-in"
      dir="rtl"
    >
      {/* Private Owner Isolation & Google Server Only Banner */}
      <div className="bg-stone-950 text-white rounded-2xl border border-stone-800 p-6 sm:p-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-black text-amber-300">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>صفحة شخصية خاصة للمالك فقط — محجوبة 100% عن التجار والمشترين والزوار</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400">القانون 18-07</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              مركز اقتراحات ڨوڨل والشركاء الشخصي والتنشيط الدوري الآلي
            </h2>
            <p className="text-xs text-stone-300 max-w-3xl leading-relaxed">
              {snapshot?.googleServerPolicyAr ||
                'تم إلغاء دفع رسوم النطاق من المنصة (0 د.ج) والاعتماد كلياً على سيرفر Google Cloud Run + Gemini AI فقط إلى غاية التوسع التدريجي.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="owner-private-periodic-refresh-btn"
              onClick={() => void handlePeriodicRefreshNow(true)}
              disabled={isRefreshing || isLoading}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-stone-700 text-stone-950 text-xs font-black flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'جارٍ التنشيط الدوري...' : 'تنشيط وتحديث دوري الآن'}</span>
            </button>

            {onOpenGoogleServerTab && (
              <button
                type="button"
                onClick={onOpenGoogleServerTab}
                className="px-3.5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Server className="w-4 h-4 text-emerald-400" />
                <span>سيرفر ڨوڨل (0 د.ج نطاق)</span>
              </button>
            )}
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5 space-y-1">
            <div className="text-stone-400 font-bold text-[11px]">وضع الاستضافة الحالي</div>
            <div className="text-sm font-black text-emerald-400">سيرفر ڨوڨل فقط</div>
            <div className="text-[11px] text-stone-300 font-mono tabular-nums">رسوم النطاق: 0 د.ج</div>
          </div>

          <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5 space-y-1">
            <div className="text-stone-400 font-bold text-[11px]">دورات التنشيط الدوري</div>
            <div className="text-lg font-black text-white font-mono tabular-nums">
              #{snapshot?.cycleCount ?? 1}
            </div>
            <div className="text-[11px] text-stone-300">
              آخر دورة: {snapshot?.lastPeriodicRunAtAr || 'الآن'}
            </div>
          </div>

          <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5 space-y-1">
            <div className="text-stone-400 font-bold text-[11px]">اقتراحات ڨوڨل والشركاء</div>
            <div className="text-lg font-black text-amber-300 font-mono tabular-nums">
              {snapshot?.stats.totalSuggestions ?? 0} مقترح
            </div>
            <div className="text-[11px] text-stone-300 tabular-nums">
              {snapshot?.stats.googleCount ?? 0} ڨوڨل · {snapshot?.stats.partnerCount ?? 0} شركاء
            </div>
          </div>

          <div className="rounded-xl bg-stone-900 border border-stone-800 p-3.5 space-y-1">
            <div className="text-stone-400 font-bold text-[11px]">المفعّل في الخطة</div>
            <div className="text-lg font-black text-emerald-400 font-mono tabular-nums">
              {snapshot?.stats.appliedCount ?? 0} / {snapshot?.stats.totalSuggestions ?? 0}
            </div>
            <div className="text-[11px] text-stone-300">
              الدورة القادمة: {nextRunDisplay}
            </div>
          </div>
        </div>
      </div>

      {/* Periodic Activation Controls Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-black text-stone-950">
            <Clock className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>محرك التنشيط الدوري السري (Google + الشركاء)</span>
          </div>
          <p className="text-stone-600">
            يجلب ويراجع تلقائياً مقترحات ڨوڨل السحابية ومقترحات الشركاء داخل هذه الصفحة الشخصية فقط وفق الفاصل الزمني المختار.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSavingPeriodic || !snapshot}
            onClick={() =>
              snapshot &&
              void handleUpdatePeriodicSettings(!snapshot.periodicActivationEnabled, snapshot.intervalMinutes)
            }
            className={`px-3.5 py-2 rounded-xl font-black flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              snapshot?.periodicActivationEnabled
                ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                : 'bg-stone-200 hover:bg-stone-300 text-stone-900'
            }`}
          >
            {snapshot?.periodicActivationEnabled ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>التنشيط الدوري نشط (اضغط للإيقاف)</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>تفعيل التنشيط الدوري</span>
              </>
            )}
          </button>

          <select
            value={snapshot?.intervalMinutes ?? 15}
            disabled={isSavingPeriodic || !snapshot}
            onChange={(e) =>
              snapshot &&
              void handleUpdatePeriodicSettings(
                snapshot.periodicActivationEnabled,
                Number(e.target.value) as 5 | 15 | 30 | 60
              )
            }
            aria-label="الفاصل الزمني للتنشيط الدوري"
            className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-stone-900 font-bold text-xs"
          >
            <option value={5}>كل 5 دقائق</option>
            <option value={15}>كل 15 دقيقة</option>
            <option value={30}>كل 30 دقيقة</option>
            <option value={60}>كل 60 دقيقة</option>
          </select>
        </div>
      </div>

      {/* Owner-Only AI + Partners + Bots DZD Inflow Strip */}
      <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-black text-emerald-950">
            <Coins className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>جلب المنفعة والدينار الجزائري أوتوماتيكياً (AI + الشركاء + الروبوتات) — محجوب عن الغير</span>
          </div>
          <p className="text-emerald-900">
            المتاح الآن للسحب اليدوي عبر بريد الجزائر (CCP وبريدي موب):{' '}
            <strong className="font-mono tabular-nums">
              {(aiDzdStatus?.netWithdrawableDZD ?? 0).toLocaleString('ar-DZ')} د.ج
            </strong>{' '}
            · هاتف تأكيد السحب (SMS):{' '}
            <strong className="font-mono tabular-nums" dir="ltr">
              {aiDzdStatus?.authorizedPhoneMasked || 'مقنع 18-07'}
            </strong>{' '}
            · {aiDzdStatus?.withdrawalAvailableNow ? 'السحب اليدوي مفعل وجاهز ✓' : 'في انتظار بلوغ 100 د.ج'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleGenerateAiDzdNow()}
          disabled={isGeneratingDzd}
          className="px-4 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 disabled:bg-stone-500 text-amber-300 font-black text-xs flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingDzd ? 'animate-spin' : ''}`} />
          <span>{isGeneratingDzd ? 'جارٍ جلب الدنانير...' : 'جلب منفعة د.ج الآن (AI + شركاء)'}</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] text-stone-600 hover:text-stone-950 shrink-0"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Filter Tabs: All / Google / Partners */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200 text-xs">
          <button
            type="button"
            onClick={() => setSourceFilter('all')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer ${
              sourceFilter === 'all' ? 'bg-stone-950 text-white' : 'text-stone-700 hover:bg-white'
            }`}
          >
            الكل ({snapshot?.stats.totalSuggestions ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSourceFilter('google')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer ${
              sourceFilter === 'google' ? 'bg-stone-950 text-white' : 'text-stone-700 hover:bg-white'
            }`}
          >
            مقترحات ڨوڨل ({snapshot?.stats.googleCount ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSourceFilter('partner')}
            className={`px-3.5 py-2 rounded-lg font-bold whitespace-nowrap transition-colors cursor-pointer ${
              sourceFilter === 'partner' ? 'bg-stone-950 text-white' : 'text-stone-700 hover:bg-white'
            }`}
          >
            مقترحات الشركاء ({snapshot?.stats.partnerCount ?? 0})
          </button>
        </div>

        <span className="text-[11px] font-bold text-stone-600 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>محتوى خاص غير مرئي للعامة أو التجار أو المشترين</span>
        </span>
      </div>

      {/* Private Suggestions List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suggestions.map((item) => {
          const isGoogle = item.source === 'google';
          const isApplied = item.status === 'applied';
          return (
            <article
              key={item.id}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                isApplied ? 'border-emerald-300 bg-emerald-50/20' : 'border-stone-200'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-black text-stone-800 flex items-center gap-1.5">
                    {isGoogle ? (
                      <Cloud className="w-4 h-4 text-sky-700 shrink-0" />
                    ) : (
                      <Handshake className="w-4 h-4 text-amber-700 shrink-0" />
                    )}
                    <span>{item.sourceLabelAr}</span>
                  </span>
                  <span className="font-mono text-stone-500 tabular-nums">
                    دورة #{item.cycleNumber} · {item.createdAtAr}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-black text-stone-950 leading-snug">
                  {item.title}
                </h3>

                <p className="text-xs text-stone-700 leading-relaxed">{item.detail}</p>

                <div className="rounded-lg bg-stone-50 border border-stone-200 px-3 py-2 text-[11px] font-bold text-emerald-900">
                  الأثر المتوقع: {item.expectedImpactAr}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-100 text-xs">
                <span
                  className={`font-bold ${
                    isApplied ? 'text-emerald-700 flex items-center gap-1' : 'text-amber-800'
                  }`}
                >
                  {isApplied && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.statusLabelAr}</span>
                </span>

                <button
                  type="button"
                  disabled={isApplied || applyingId === item.id}
                  onClick={() => void handleApplySuggestion(item.id)}
                  className={`px-3.5 py-2 rounded-xl font-black text-xs transition-colors whitespace-nowrap ${
                    isApplied
                      ? 'bg-emerald-100 text-emerald-900 cursor-default'
                      : 'bg-stone-950 hover:bg-stone-800 text-amber-300 cursor-pointer'
                  }`}
                >
                  {applyingId === item.id
                    ? 'جارٍ التفعيل...'
                    : isApplied
                    ? 'تم التفعيل ✓'
                    : 'تفعيل واعتماد للمالك'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Periodic Cycle Log */}
      {snapshot && snapshot.periodicHistory.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between font-black text-stone-950">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>سجل دورات التنشيط الدوري الخاصة بالمالك</span>
            </span>
            <span className="font-mono text-[11px] text-stone-500 tabular-nums">
              {snapshot.periodicHistory.length} دورات حديثة
            </span>
          </div>
          <div className="divide-y divide-stone-100">
            {snapshot.periodicHistory.slice(0, 6).map((cyc) => (
              <div
                key={cyc.cycleId}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-stone-900">{cyc.summaryAr}</div>
                  <div className="text-[11px] text-stone-500 font-mono">
                    {cyc.cycleId} · {cyc.aiEngineUsed}
                  </div>
                </div>
                <span className="font-mono text-[11px] text-stone-600 tabular-nums shrink-0">
                  {cyc.ranAtAr}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
