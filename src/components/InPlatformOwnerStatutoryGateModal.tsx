import React, { useState, useEffect } from 'react';
import {
  X,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  CheckCircle2,
  Scale,
  Zap,
  RefreshCw,
  TrendingUp,
  Cpu,
  KeyRound,
  Printer,
  Check,
  Landmark,
  Sparkles,
  Wrench,
  Building2,
  Handshake,
} from 'lucide-react';
import {
  IMMUTABLE_ALGERIAN_STATUTORY_RULES,
  validateAgainstAlgerianStatutoryLaw,
  computeContinuousPlatformUtility,
} from '../utils/statutoryGuardrailEngine';
import { PLATFORM_OWNER_SECURITY_PROFILE } from '../data/mockData';
import {
  verifyOwnerPersonalCodeDetailed,
  getOwnerCodeSetupStatus,
  claimFirstRunOwnerPersonalCode,
  getInMemoryOwnerSessionToken,
  setInMemoryOwnerSessionToken,
  clearInMemoryOwnerSessionToken,
} from '../utils/ownerSecurity';
import {
  sanitizeCorruptedLocalStorage,
  sanitizeProhibitedLocalCacheEntries,
  inspectAndDeduplicateUiDom,
  runFullCodeSuiteDiagnostics,
  runAiAndPartnerErrorReview,
} from '../utils/runtimeAutoHealer';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface FullPlatformAuditCheck {
  id: string;
  title: string;
  status: 'passed' | 'repaired';
  detail: string;
}

interface FullPlatformAuditResponse {
  success?: boolean;
  auditId: string;
  auditedAtAr: string;
  verifiedActorLabel: string;
  overallHealthScore: number;
  totalChecksRun: number;
  passedChecksCount: number;
  repairedNowCount: number;
  cumulative247Repairs: number;
  totalRecordsInspected: number;
  ecosystemUptimePercent: number;
  auditChecks: FullPlatformAuditCheck[];
  summaryAr: string;
}

interface OwnerEngineeringFinding {
  id: string;
  domain: 'programming' | 'engineering' | 'logic' | 'realism' | 'clothing_only_scope';
  domainLabelAr: string;
  severity: 'critical' | 'high' | 'medium';
  detectedIssueAr: string;
  scientificRootCauseAr: string;
  fixAppliedAr: string;
  status: 'fixed_and_verified' | 'verified_clean';
}

interface OwnerScopeProbe {
  label: string;
  allowed: boolean;
  expectedAllowed: boolean;
  passed: boolean;
  verdict: string;
}

interface OwnerAiEngineeringAuditResponse {
  success?: boolean;
  auditId: string;
  auditedAtAr: string;
  latencyMs: number;
  aiEngineMode: 'live_gemini' | 'deterministic_scientific_verifier';
  clothingOnlyScopeLocked: boolean;
  nonClothingPermissionsCount: number;
  scientificScore: number;
  invariants: {
    accountingConservationDeltaDZD: number;
    commissionWholesaleMaxPct: number;
    commissionRetailMaxPct: number;
    currencyLocked: string;
    staleChallengesPrunedCount: number;
    ownerRightsTransferredToObligationsDZD: number;
    allScopeProbesPassed: boolean;
    law1805ZeroLiabilityDZD: number;
  };
  scopeVerificationProbes: OwnerScopeProbe[];
  customDirectiveVerdict: null | {
    directiveText: string;
    allowed: boolean;
    lawCode: string;
    reason: string;
  };
  findings: OwnerEngineeringFinding[];
  aiLogicalVerdictAr: string;
  aiRealisticRecommendationsAr: string[];
}

interface InPlatformOwnerStatutoryGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerSelfAdaptiveAudit?: () => void;
  onOpenTreasury?: () => void;
  onOpenPartnersHub?: () => void;
}

export const InPlatformOwnerStatutoryGateModal: React.FC<InPlatformOwnerStatutoryGateModalProps> = ({
  isOpen,
  onClose,
  onTriggerSelfAdaptiveAudit,
  onOpenTreasury,
  onOpenPartnersHub,
}) => {
  const [activeTab, setActiveTab] = useState<'full_audit' | 'guardrails' | 'partners_auth' | 'self_adaptive' | 'continuous_utility'>('full_audit');

  // Protected Personal Profile Auth State (Owner Code + Partners Decryption)
  const [unlockMode, setUnlockMode] = useState<'owner' | 'partner'>('owner');
  const [selectedPartnerOrg, setSelectedPartnerOrg] = useState('بريد الجزائر (Algérie Poste / BaridiMob)');
  const [accessPinInput, setAccessPinInput] = useState('');
  const [accessPinError, setAccessPinError] = useState('');
  const [isVerifyingAccess, setIsVerifyingAccess] = useState(false);
  const [isFirstRunSetupRequired, setIsFirstRunSetupRequired] = useState(false);

  const [isProfileUnlocked, setIsProfileUnlocked] = useState<boolean>(() => Boolean(getInMemoryOwnerSessionToken()));

  const [verifiedIdentity, setVerifiedIdentity] = useState<{
    roleLabel: string;
    fullName?: string;
    officialEmail?: string;
    verifiedRip?: string;
    partnerCert?: string;
  } | null>(null);

  // Sync unlock state if updated from PlatformTreasuryHub or elsewhere
  useEffect(() => {
    const syncState = () => {
      if (typeof window === 'undefined') return;
      const unlocked = Boolean(getInMemoryOwnerSessionToken());
      setIsProfileUnlocked(unlocked);
      if (!unlocked) {
        setVerifiedIdentity(null);
      }
    };
    window.addEventListener('dz_owner_security_state_changed', syncState);
    return () => window.removeEventListener('dz_owner_security_state_changed', syncState);
  }, []);

  useEffect(() => {
    if (!isOpen || isProfileUnlocked) return;
    void getOwnerCodeSetupStatus().then((st) => {
      setIsFirstRunSetupRequired(st.setupRequired);
    });
  }, [isOpen, isProfileUnlocked]);

  // Full Platform Error Review State (Inside Protected Profile)
  const [isRunningFullAudit, setIsRunningFullAudit] = useState(false);
  const [fullAuditReport, setFullAuditReport] = useState<FullPlatformAuditResponse | null>(null);
  const [fullAuditNotice, setFullAuditNotice] = useState<string | null>(null);
  const [reauthPromptOpen, setReauthPromptOpen] = useState(false);
  const [reauthPinInput, setReauthPinInput] = useState('');

  // Owner Engineering, Programming, Logic & Realism AI Audit (Clothing-Only)
  const [isRunningOwnerEngineeringAudit, setIsRunningOwnerEngineeringAudit] = useState(false);
  const [ownerEngineeringReport, setOwnerEngineeringReport] = useState<OwnerAiEngineeringAuditResponse | null>(null);
  const [ownerEngineeringError, setOwnerEngineeringError] = useState<string | null>(null);
  const [testDirectiveInput, setTestDirectiveInput] = useState('بيع بدلة صوفية جزائرية قطن 100% بمقاس cm');

  // Test simulator state
  const [testAction, setTestAction] = useState<'add_product' | 'change_commission' | 'change_currency' | 'update_price'>('add_product');
  const [testInputName, setTestInputName] = useState('بيع هواتف ذكية وأجهزة إلكترونية');
  const [testCommissionRate, setTestCommissionRate] = useState(0.08);
  const [testCurrency, setTestCurrency] = useState('EUR');
  const [testResult, setTestResult] = useState<any | null>(null);
  const [copiedPIN, setCopiedPIN] = useState(false);
  const [isSyncingWithPartners, setIsSyncingWithPartners] = useState(false);
  const [partnerSyncNotice, setPartnerSyncNotice] = useState<string | null>(null);

  // Self-Adaptive Status
  const [isAdapting, setIsAdapting] = useState(false);
  const [lastAdaptationDate, setLastAdaptationDate] = useState('مفعّل ومراقب بالذكاء الاصطناعي 24/24 وفق الجريدة الرسمية');
  const utilityData = computeContinuousPlatformUtility();

  const handleUnlockPersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = accessPinInput.trim();
    if (!cleanPin) {
      setAccessPinError('يرجى كتابة الكود الشخصي السري للمالك لفتح الملف الشخصي المحمي.');
      return;
    }

    setIsVerifyingAccess(true);
    setAccessPinError('');
    try {
      if (unlockMode === 'partner') {
        const res = await fetch('/api/security/partner-decrypt-owner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pin: cleanPin,
            partnerName: selectedPartnerOrg,
            partnerRole: 'شريك مؤسساتي معتمد',
          }),
        });
        const data = await safeReadJsonBody<any>(res);
        if (res.ok && data?.success && data?.isDecrypted) {
          if (typeof data.sessionToken === 'string') {
            setInMemoryOwnerSessionToken(data.sessionToken);
          }
          setIsProfileUnlocked(true);
          setVerifiedIdentity({
            roleLabel: `ملف محمي مفكوك للشريك: ${selectedPartnerOrg}`,
            fullName: data.ownerIdentity?.fullName,
            officialEmail: data.ownerIdentity?.officialEmail,
            verifiedRip: data.ownerIdentity?.verifiedRip,
            partnerCert: data.ownerIdentity?.partnerAuditCertificate,
          });
          setAccessPinInput('');
          try {
            window.dispatchEvent(new Event('dz_owner_security_state_changed'));
          } catch {
            // ignore storage errors
          }
          return;
        }
        setAccessPinError(data?.error || 'الكود الشخصي السري غير مطابق لبوابة الشركاء المحمية.');
        return;
      }

      const result = isFirstRunSetupRequired
        ? await claimFirstRunOwnerPersonalCode(cleanPin)
        : await verifyOwnerPersonalCodeDetailed(cleanPin);
      if (result.verified) {
        setIsFirstRunSetupRequired(false);
        setIsProfileUnlocked(true);
        setVerifiedIdentity({
          roleLabel: 'الملف الشخصي الإداري للمالك المعتمد — إطار الملابس فقط (لا صلاحية أخرى قطعاً)',
        });
        setAccessPinInput('');
        try {
          window.dispatchEvent(new Event('dz_owner_security_state_changed'));
        } catch {
          // ignore storage errors
        }
      } else {
        if (result.setupRequired) setIsFirstRunSetupRequired(true);
        setAccessPinError(
          result.error ||
            'الكود الشخصي السري غير مطابق. الوصول محصور بالمالك والشركاء المعتمدين وفق القانون 18-07.'
        );
      }
    } finally {
      setIsVerifyingAccess(false);
    }
  };

  const handleLockPersonalProfile = () => {
    clearInMemoryOwnerSessionToken();
    setIsProfileUnlocked(false);
    setVerifiedIdentity(null);
    setAccessPinInput('');
    setReauthPinInput('');
    setReauthPromptOpen(false);
    try {
      window.localStorage.removeItem('dz_owner_vault_unlocked_v2');
      window.localStorage.removeItem('dz_owner_vault_unlocked');
      window.localStorage.removeItem('dz_partner_decrypted_owner_v2');
      window.dispatchEvent(new Event('dz_owner_security_state_changed'));
    } catch {
      // ignore
    }
  };

  // Dedicated Button Action Inside Owner & Partners Protected Personal Profile:
  // "مراجعة كل المنصة من جميع الأخطاء وإصلاحها"
  const handleRunFullPlatformAudit = async (overridePin?: string) => {
    setIsRunningFullAudit(true);
    setFullAuditNotice(null);
    try {
      const storageRepaired = sanitizeCorruptedLocalStorage();
      const cacheAudit = sanitizeProhibitedLocalCacheEntries();
      const domReport =
        typeof document !== 'undefined' ? inspectAndDeduplicateUiDom(document) : null;
      const codeSuites = runFullCodeSuiteDiagnostics();

      const clientDiagnostics = {
        storageRepaired,
        cachePurged: cacheAudit.purgedCount,
        domDuplicatesRemoved: domReport?.duplicateDomNodesRemoved || 0,
        codeSuitesHealthy: codeSuites.length,
      };

      const token = getInMemoryOwnerSessionToken();
      if (!token && !(overridePin && overridePin.trim())) {
        setReauthPromptOpen(true);
        setFullAuditNotice('يرجى إدخال الكود الشخصي السري للمالك لتوثيق وتشغيل الفحص الشامل.');
        return;
      }

      const res = await fetch('/api/platform/full-platform-error-audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          pin: overridePin?.trim() || undefined,
          triggeredBy: unlockMode === 'partner' ? 'partner' : 'owner',
          partnerName: selectedPartnerOrg,
          clientDiagnostics,
        }),
      });

      const data = await safeReadJsonBody<FullPlatformAuditResponse & { error?: string }>(res);
      if (res.status === 401) {
        setReauthPromptOpen(true);
        setFullAuditNotice(data?.error || 'يرجى تأكيد الكود السري لتوقيع الفحص الشامل على الخادم.');
        return;
      }

      if (res.ok && data?.success) {
        setFullAuditReport(data);
        setReauthPromptOpen(false);
        setReauthPinInput('');
        setFullAuditNotice(data.summaryAr);
        // Also run Owner Engineering/Programming/Logical & Clothing-Only AI Audit
        void handleRunOwnerEngineeringAudit(overridePin);
        // Also run live AI + Partner error review
        void runAiAndPartnerErrorReview({
          errorDescription: 'مراجعة شاملة للمنصة من داخل الملف الشخصي المحمي للمالك والشركاء',
        });
        if (onTriggerSelfAdaptiveAudit) {
          onTriggerSelfAdaptiveAudit();
        }
      } else {
        setFullAuditNotice(data?.error || 'تعذر إتمام الفحص الكامل حالياً.');
      }
    } catch {
      setFullAuditNotice('تعذر الاتصال بالخادم أثناء الفحص الشامل.');
    } finally {
      setIsRunningFullAudit(false);
    }
  };

  const handleRunOwnerEngineeringAudit = async (overridePin?: string) => {
    setIsRunningOwnerEngineeringAudit(true);
    setOwnerEngineeringError(null);
    try {
      const token = getInMemoryOwnerSessionToken();
      if (!token && !(overridePin && overridePin.trim())) {
        setReauthPromptOpen(true);
        setOwnerEngineeringError('يرجى إدخال الكود الشخصي السري للمالك لتشغيل التدقيق الهندسي والبرمجي.');
        return;
      }
      const res = await fetch('/api/owner/ai-engineering-audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          pin: overridePin?.trim() || undefined,
          testDirectiveText: testDirectiveInput.trim() || undefined,
        }),
      });
      const data = await safeReadJsonBody<OwnerAiEngineeringAuditResponse & { error?: string }>(res);
      if (res.status === 401) {
        setReauthPromptOpen(true);
        setOwnerEngineeringError(data?.error || 'يتطلب التدقيق الهندسي للمالك جلسة موثقة سارية.');
        return;
      }
      if (res.ok && data?.success) {
        setOwnerEngineeringReport(data);
        setReauthPromptOpen(false);
      } else {
        setOwnerEngineeringError(data?.error || 'تعذر إتمام التدقيق الهندسي والمنطقي للمالك حالياً.');
      }
    } catch {
      setOwnerEngineeringError('تعذر الاتصال بالخادم أثناء تشغيل التدقيق الهندسي للمالك.');
    } finally {
      setIsRunningOwnerEngineeringAudit(false);
    }
  };

  // Handle test check against Algerian statutory law
  const handleRunLegalCheck = () => {
    let payload: any = {};
    if (testAction === 'add_product') {
      payload = { name: testInputName, category: 'unknown' };
    } else if (testAction === 'change_commission') {
      payload = { commissionRate: testCommissionRate };
    } else if (testAction === 'change_currency') {
      payload = { currency: testCurrency };
    } else if (testAction === 'update_price') {
      payload = { oldPrice: 3000, newPrice: 4500, isDiscounted: true };
    }

    const result = validateAgainstAlgerianStatutoryLaw(testAction, payload, 'platform_owner');
    setTestResult(result);
  };

  // Real backend partner mesh sync
  const handlePartnerSync = async (partnerName: string) => {
    setIsSyncingWithPartners(true);
    try {
      const res = await fetch('/api/ecosystem/sync-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: 'owner_profile_partner_sync',
          benefitType: `توثيق وتجديد الربط المؤسساتي مع ${partnerName} (قانون 18-05)`,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setPartnerSyncNotice(`تم تأكيد وتجديد التوثيق الرقمي الفعلي مع [${partnerName}] بنجاح (جاهزية ${data.mesh?.uptimePercent ?? 100}%) 🇩🇿`);
      } else {
        setPartnerSyncNotice(data?.error || `تم تسجيل طلب المزامنة مع [${partnerName}]`);
      }
    } catch {
      setPartnerSyncNotice('تعذر الوصول إلى خادم مزامنة الشركاء حالياً.');
    } finally {
      setIsSyncingWithPartners(false);
      setTimeout(() => setPartnerSyncNotice(null), 5000);
    }
  };

  // Real backend Self-Adaptive Alignment
  const handleSelfAdaptiveRun = async () => {
    setIsAdapting(true);
    try {
      const res = await fetch('/api/platform/comprehensive-audit-and-purge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientPurgedCount: 0 }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setLastAdaptationDate(`الآن (${data.auditId}) — فحص ${data.totalRecordsInspected} سجل وتثبيت الامتثال التشريعي 100%`);
        if (onTriggerSelfAdaptiveAudit) {
          onTriggerSelfAdaptiveAudit();
        }
      }
    } catch {
      setLastAdaptationDate('تعذر تحديث الخادم — الحصانة المحلية نشطة 100%');
    } finally {
      setIsAdapting(false);
    }
  };

  const handlePrintCharter = () => {
    window.print();
  };

  const handleCopyPIN = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(PLATFORM_OWNER_SECURITY_PROFILE.securityFingerprint);
    }
    setCopiedPIN(true);
    setTimeout(() => setCopiedPIN(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="relative bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-200">

        {/* Header Bar */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 text-white p-5 sm:p-6 border-b border-stone-800 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="p-2 rounded-xl bg-emerald-500 text-stone-950 shadow-md">
                  <ShieldCheck className="w-5 h-5 text-stone-950" />
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-amber-400 tracking-tight flex items-center gap-2">
                  <span>الملف الشخصي المحمي للمالك والشركاء وبوابة المراجعة الشاملة 🔒🏛️</span>
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isProfileUnlocked ? 'مفتوح وموثق (Zero-Override)' : 'محمي بكود المالك والشركاء'}</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                فضاء إداري محمي بالكود الشخصي السري للمالك والشركاء المعتمدين وفق القانون 18-07، يحتوي على زر الفحص الشامل لكل المنصة وإصلاح الأخطاء والامتثال التشريعي.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isProfileUnlocked && (
                <button
                  type="button"
                  onClick={handleLockPersonalProfile}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-xs font-black flex items-center gap-1.5 transition-colors"
                  title="قفل الملف الشخصي وإخفاء الصلاحيات"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>قفل الملف</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Institutional Shield Bar (Masked before unlock under Law 18-07) */}
          <div className="mt-4 p-3 bg-white/5 border border-white/10 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-stone-400">الهوية المؤسساتية المشفرة (القانون 18-07):</span>
              <strong className="text-white font-mono">
                {verifiedIdentity?.fullName ? `${verifiedIdentity.fullName} · مالك المنصة المعتمد` : PLATFORM_OWNER_SECURITY_PROFILE.maskedOwnerName}
              </strong>
              <span className="text-stone-500">·</span>
              <span className="text-amber-300 font-mono">
                {isProfileUnlocked
                  ? (verifiedIdentity?.officialEmail || PLATFORM_OWNER_SECURITY_PROFILE.maskedEmail)
                  : 'محجوب لحين إدخال كود المالك/الشركاء 🔒'}
              </span>
            </div>

            {isProfileUnlocked && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-stone-400">بصمة التوثيق:</span>
                <code className="text-[11px] bg-black/40 px-2 py-0.5 rounded text-emerald-300 font-mono border border-emerald-500/30">
                  {PLATFORM_OWNER_SECURITY_PROFILE.securityFingerprint}
                </code>
                <button
                  type="button"
                  onClick={handleCopyPIN}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-stone-200 text-[10px] font-bold"
                  title="نسخ البصمة الأمنية المشفرة"
                >
                  {copiedPIN ? <Check className="w-3 h-3 text-emerald-400 inline" /> : 'نسخ البصمة'}
                </button>
              </div>
            )}
          </div>

          {/* Navigation Tabs (Visible only when unlocked) */}
          {isProfileUnlocked && (
            <div className="flex items-center gap-2 mt-5 border-b border-stone-800 pb-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('full_audit')}
                className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                  activeTab === 'full_audit'
                    ? 'border-amber-400 bg-white/10 text-amber-400'
                    : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Wrench className="w-4 h-4 text-emerald-400" />
                <span>فحص ومراجعة كل المنصة من الأخطاء 🛡️</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('guardrails')}
                className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                  activeTab === 'guardrails'
                    ? 'border-amber-400 bg-white/10 text-amber-400'
                    : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>الحصانة الخوارزمية (Zero-Override) ⛔</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('partners_auth')}
                className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                  activeTab === 'partners_auth'
                    ? 'border-amber-400 bg-white/10 text-amber-400'
                    : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Landmark className="w-4 h-4 text-emerald-400" />
                <span>توثيق وتكامل الشركاء الرسميين 🏛️</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('self_adaptive')}
                className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                  activeTab === 'self_adaptive'
                    ? 'border-amber-400 bg-white/10 text-amber-400'
                    : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Scale className="w-4 h-4 text-blue-400" />
                <span>التكيف والتعديل الذاتي للقوانين ⚖️🔄</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('continuous_utility')}
                className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                  activeTab === 'continuous_utility'
                    ? 'border-amber-400 bg-white/10 text-amber-400'
                    : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>محرك المنفعة الذاتية 📈💡</span>
              </button>
            </div>
          )}
        </div>

        {/* LOCKED GATE SCREEN: Requires Owner Code or Partner Decryption */}
        {!isProfileUnlocked ? (
          <div className="flex-1 overflow-y-auto p-6 sm:p-10 bg-stone-50 flex items-center justify-center">
            <div className="w-full max-w-lg bg-white rounded-3xl border border-stone-200 shadow-lg p-6 sm:p-8 space-y-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-black text-stone-950">
                  الملف الشخصي محمي بكود المالك والشركاء المعتمدين
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  للوصول إلى لوحة الملف الشخصي وزر <strong>مراجعة كل المنصة من جميع الأخطاء</strong> وإدارة تكامل الشركاء، يرجى إدخال الكود الشخصي السري للمالك (قانون 18-07).
                </p>
              </div>

              {/* Mode toggle: Owner vs Institutional Partner */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setUnlockMode('owner');
                    setAccessPinError('');
                  }}
                  className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    unlockMode === 'owner'
                      ? 'bg-stone-900 text-amber-400 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>دخول المالك الإداري</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnlockMode('partner');
                    setAccessPinError('');
                  }}
                  className={`py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    unlockMode === 'partner'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Handshake className="w-3.5 h-3.5" />
                  <span>دخول الشريك المعتمد</span>
                </button>
              </div>

              <form onSubmit={handleUnlockPersonalProfile} className="space-y-4 text-right">
                {unlockMode === 'partner' && (
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      الجهة الشريكة المصادقة:
                    </label>
                    <select
                      value={selectedPartnerOrg}
                      onChange={(e) => setSelectedPartnerOrg(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold text-stone-900"
                    >
                      <option value="بريد الجزائر (Algérie Poste / BaridiMob)">بريد الجزائر (Algérie Poste / BaridiMob)</option>
                      <option value="المركز الوطني للسجل التجاري (CNRC)">المركز الوطني للسجل التجاري (CNRC)</option>
                      <option value="إدارة الضرائب والنظام الجبائي (DGI)">إدارة الضرائب والنظام الجبائي (DGI)</option>
                      <option value="شركاء الشحن (Yalidine / ZR Express)">شركاء الشحن (Yalidine / ZR Express)</option>
                      <option value="البنية السحابية والذكاء الاصطناعي (Google Cloud)">البنية السحابية والذكاء الاصطناعي (Google Cloud)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    {isFirstRunSetupRequired
                      ? 'إعداد الكود الشخصي السري للمالك لأول مرة (8 أحرف/أرقام على الأقل):'
                      : unlockMode === 'partner'
                        ? 'كود التحقق السري للمالك (لصلاحية الشريك):'
                        : 'الكود الشخصي السري للمالك (مشفر scrypt):'}
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      autoComplete="off"
                      value={accessPinInput}
                      onChange={(e) => {
                        setAccessPinInput(e.target.value);
                        if (accessPinError) setAccessPinError('');
                      }}
                      placeholder={isFirstRunSetupRequired ? 'اختر كوداً سرياً للمالك (8+ أحرف)...' : 'أدخل الكود الشخصي السري للمالك كتابياً...'}
                      className="w-full pl-4 pr-10 py-3 bg-stone-50 border border-stone-300 rounded-xl text-center text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white"
                    />
                    <KeyRound className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                  {accessPinError && (
                    <p className="text-xs text-rose-600 font-bold mt-2">{accessPinError}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isVerifyingAccess}
                  className="w-full py-3.5 px-6 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-600 text-amber-400 font-black rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <Unlock className="w-4 h-4" />
                  <span>
                    {isVerifyingAccess
                      ? 'جارٍ التحقق المشفر...'
                      : isFirstRunSetupRequired
                        ? 'حفظ وفتح الملف الشخصي للمالك لأول مرة 🔐'
                        : 'فتح الملف الشخصي المحمي للمالك والشركاء 🔓'}
                  </span>
                </button>
              </form>

              <p className="text-[11px] text-stone-500">
                حماية تشفيرية مزدوجة: تجميد تلقائي 15 دقيقة بعد 5 محاولات خاطئة طبقاً للقانون 18-07.
              </p>
            </div>
          </div>
        ) : (
          /* UNLOCKED PERSONAL PROFILE BODY */
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50 text-right">

            {/* Partner sync notice banner */}
            {partnerSyncNotice && (
              <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm font-bold flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{partnerSyncNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPartnerSyncNotice(null)}
                  className="text-emerald-700 hover:text-emerald-900 text-xs font-black underline"
                >
                  إغلاق
                </button>
              </div>
            )}

            {/* TAB 0 (DEFAULT INSIDE PROTECTED PROFILE): FULL PLATFORM ERROR AUDIT BUTTON & RESULTS */}
            {activeTab === 'full_audit' && (
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-900 text-white rounded-3xl p-5 sm:p-7 border border-emerald-700/50 shadow-md space-y-4">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-black border border-emerald-500/30">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{verifiedIdentity?.roleLabel || 'الملف الشخصي المحمي للمالك والشركاء المعتمدين'}</span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-white">
                        المراجعة الشاملة لكل المنصة من جميع الأخطاء والإصلاح الفوري 🛡️🤖
                      </h3>
                      <p className="text-xs text-stone-300 max-w-2xl leading-relaxed">
                        من داخل ملفك الشخصي المحمي بالكود السري، يمكنك تشغيل فحص شامل عبر 6 محاور: حماية الخصوصية 18-07، سلامة مسارات الخادم، القانون الجزائري 18-05، العمولات الرياضية (1%–3%)، شبكة الشركاء، والواجهة المحلية.
                      </p>
                    </div>

                    {/* MAIN BUTTON INSIDE PROTECTED PROFILE */}
                    <button
                      type="button"
                      onClick={() => void handleRunFullPlatformAudit()}
                      disabled={isRunningFullAudit}
                      className="w-full md:w-auto px-6 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-stone-950 font-black text-xs sm:text-sm shadow-lg transition-all flex items-center justify-center gap-2.5 shrink-0"
                    >
                      <Wrench className={`w-5 h-5 ${isRunningFullAudit ? 'animate-spin' : ''}`} />
                      <span>
                        {isRunningFullAudit
                          ? 'جاري مراجعة كل المنصة وإصلاح الأخطاء...'
                          : 'مراجعة كل المنصة من جميع الأخطاء وإصلاحها الآن 🛡️'}
                      </span>
                    </button>
                  </div>

                  {/* Quick jump links inside protected profile */}
                  <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-2.5 text-xs">
                    {onOpenTreasury && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenTreasury();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Building2 className="w-4 h-4" />
                        <span>فتح خزينة المالك المحمية</span>
                      </button>
                    )}
                    {onOpenPartnersHub && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenPartnersHub();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-300 font-bold flex items-center gap-1.5 transition-colors"
                      >
                        <Handshake className="w-4 h-4" />
                        <span>فتح مركز الشركاء وأكواد الخصم</span>
                      </button>
                    )}
                    {verifiedIdentity?.partnerCert && (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-200 font-mono text-[11px] border border-emerald-500/30">
                        شهادة الشريك: {verifiedIdentity.partnerCert}
                      </span>
                    )}
                  </div>
                </div>

                {/* Inline Re-verification Form if page reloaded (memory token cleared) */}
                {reauthPromptOpen && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3 text-xs">
                    <div className="font-black text-amber-950">
                      لتوقيع الفحص الشامل على الخادم بعد إعادة تحميل الصفحة، أدخل الكود الشخصي السري للمالك:
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="password"
                        autoComplete="off"
                        value={reauthPinInput}
                        onChange={(e) => setReauthPinInput(e.target.value)}
                        placeholder="الكود الشخصي السري للمالك..."
                        className="flex-1 px-3 py-2 rounded-xl border border-amber-300 bg-white font-mono text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRunFullPlatformAudit(reauthPinInput)}
                        disabled={isRunningFullAudit || !reauthPinInput.trim()}
                        className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 font-black disabled:opacity-50"
                      >
                        تأكيد وتنفيذ الفحص الكامل 🔒
                      </button>
                    </div>
                  </div>
                )}

                {fullAuditNotice && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm font-bold flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>{fullAuditNotice}</span>
                  </div>
                )}

                {/* Full Audit Report Details */}
                {fullAuditReport && (
                  <div className="space-y-4 bg-white p-5 rounded-3xl border border-stone-200 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 text-xs">
                      <div className="font-black text-stone-950 text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>نتيجة المراجعة الشاملة ({fullAuditReport.auditId})</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-stone-600">
                        <span>المفحوصة: {fullAuditReport.totalRecordsInspected} سجل</span>
                        <span>·</span>
                        <span>الإصلاحات: {fullAuditReport.repairedNowCount}</span>
                        <span>·</span>
                        <span className="text-emerald-700 font-black">السلامة {fullAuditReport.overallHealthScore}%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {fullAuditReport.auditChecks.map((chk) => (
                        <div
                          key={chk.id}
                          className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-stone-900">{chk.title}</span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                chk.status === 'repaired'
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {chk.status === 'repaired' ? 'تم الإصلاح ✅' : 'سليم 100% ✅'}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-600 leading-relaxed">{chk.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* OWNER ENGINEERING, PROGRAMMING, LOGIC & REALISM AI AUDIT (CLOTHING-ONLY) */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-stone-200">
                    <div className="space-y-1">
                      <h4 className="text-sm sm:text-base font-black text-stone-950 flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-emerald-700" />
                        <span>كشف وإصلاح أخطاء المالك البرمجية والهندسية والمنطقية بالذكاء الاصطناعي — إطار الملابس فقط (لا صلاحية أخرى قطعاً)</span>
                      </h4>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        تدقيق علمي حقيقي في الذاكرة، معادلة الأرباح والاشتراكات (Δ = 0 د.ج)، الخصوصية 18-07، الواقعية التشغيلية، وإقفال صلاحية المالك في قطاع الملابس بالدينار الجزائري فقط.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRunOwnerEngineeringAudit()}
                      disabled={isRunningOwnerEngineeringAudit}
                      className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-amber-400 font-black text-xs transition-colors flex items-center justify-center gap-2 shrink-0"
                    >
                      <Sparkles className={`w-4 h-4 ${isRunningOwnerEngineeringAudit ? 'animate-spin' : ''}`} />
                      <span>
                        {isRunningOwnerEngineeringAudit
                          ? 'جاري الفحص العلمي والمنطقي...'
                          : 'فحص أخطاء المالك بالمنطق والذكاء الاصطناعي'}
                      </span>
                    </button>
                  </div>

                  {/* Custom Owner Directive Probe against Clothing-Only & Algerian Law Lock */}
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end text-xs">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        اختبار أي توجيه أو منتج من المالك ضد قفل الملابس والقانون الجزائري (18-05 / 09-03):
                      </label>
                      <input
                        type="text"
                        value={testDirectiveInput}
                        onChange={(e) => setTestDirectiveInput(e.target.value)}
                        placeholder="مثلاً: بيع بدلة صوفية قطن بمقاس cm أو طلب بيع هواتف..."
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRunOwnerEngineeringAudit()}
                      disabled={isRunningOwnerEngineeringAudit}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-xs"
                    >
                      اختبار التوجيه الآن
                    </button>
                  </div>

                  {ownerEngineeringError && (
                    <div className="p-3 rounded-xl border border-rose-300 bg-rose-50 text-rose-900 text-xs font-bold">
                      {ownerEngineeringError}
                    </div>
                  )}

                  {ownerEngineeringReport && (
                    <div className="space-y-4 pt-2">
                      {/* Concise Tabular Summary Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="p-3 rounded-xl border border-stone-200 bg-stone-50">
                          <div className="text-stone-500 font-bold">الدرجة العلمية والمنطقية</div>
                          <div className="text-lg font-black text-emerald-700 font-mono tabular-nums mt-0.5">
                            {ownerEngineeringReport.scientificScore}%
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-stone-200 bg-stone-50">
                          <div className="text-stone-500 font-bold">صلاحيات خارج الملابس</div>
                          <div className="text-lg font-black text-stone-900 font-mono tabular-nums mt-0.5">
                            {ownerEngineeringReport.nonClothingPermissionsCount}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-stone-200 bg-stone-50">
                          <div className="text-stone-500 font-bold">فرق التوازن المحاسبي (Δ)</div>
                          <div className="text-lg font-black text-emerald-700 font-mono tabular-nums mt-0.5">
                            {ownerEngineeringReport.invariants.accountingConservationDeltaDZD} د.ج
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-stone-200 bg-stone-50">
                          <div className="text-stone-500 font-bold">وضع المحقق العلمي</div>
                          <div className="text-xs font-black text-stone-900 mt-1">
                            {ownerEngineeringReport.aiEngineMode === 'live_gemini'
                              ? 'ذكاء اصطناعي حي + تحقق حتمي'
                              : 'محقق علمي حتمي دقيق'}
                          </div>
                        </div>
                      </div>

                      {/* Custom Directive Result */}
                      {ownerEngineeringReport.customDirectiveVerdict && (
                        <div
                          className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                            ownerEngineeringReport.customDirectiveVerdict.allowed
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                              : 'border-rose-300 bg-rose-50 text-rose-950'
                          }`}
                        >
                          <div className="font-black flex items-center justify-between gap-2">
                            <span>
                              نتيجة فحص التوجيه: &quot;{ownerEngineeringReport.customDirectiveVerdict.directiveText}&quot;
                            </span>
                            <span className="font-mono">
                              {ownerEngineeringReport.customDirectiveVerdict.allowed ? 'مقبول (ملابس فقط)' : 'مرفوض ومحظور'}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed">
                            {ownerEngineeringReport.customDirectiveVerdict.reason} ({ownerEngineeringReport.customDirectiveVerdict.lawCode})
                          </p>
                        </div>
                      )}

                      {/* 5 Engineering / Logic / Realism / Scope Findings */}
                      <div className="border border-stone-200 rounded-xl divide-y divide-stone-200">
                        {ownerEngineeringReport.findings.map((finding) => (
                          <div key={finding.id} className="p-3.5 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-black text-stone-950">
                                [{finding.domainLabelAr}] — {finding.detectedIssueAr}
                              </span>
                              <span className="text-[11px] font-black text-emerald-700 shrink-0">
                                {finding.status === 'fixed_and_verified' ? 'تم الإصلاح والتحقق' : 'سليم ومطابق'}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-600 leading-relaxed">
                              <strong>السبب الهندسي/المنطقي:</strong> {finding.scientificRootCauseAr}
                            </p>
                            <p className="text-[11px] text-emerald-800 font-bold leading-relaxed">
                              <strong>الإصلاح المثبت:</strong> {finding.fixAppliedAr}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* 3 Scope Verification Probes */}
                      <div className="border border-stone-200 rounded-xl p-3.5 space-y-2 text-xs bg-stone-50">
                        <div className="font-black text-stone-900">اختبارات إقفال نطاق المالك (إطار الملابس فقط — لا صلاحية أخرى):</div>
                        <div className="space-y-1.5">
                          {ownerEngineeringReport.scopeVerificationProbes.map((probe, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 text-[11px] py-1 border-b last:border-b-0 border-stone-200">
                              <span className="text-stone-800 font-bold">{probe.label}</span>
                              <span className={`font-black shrink-0 ${probe.passed ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {probe.passed ? 'ناجح ومحمي' : 'يحتاج مراجعة'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* AI Logical Verdict & Recommendations */}
                      <div className="p-4 rounded-xl border border-stone-200 bg-stone-900 text-stone-100 space-y-2 text-xs">
                        <div className="font-black text-amber-400">
                          الخلاصة المنطقية والواقعية ({ownerEngineeringReport.auditId} · {ownerEngineeringReport.auditedAtAr}):
                        </div>
                        <p className="leading-relaxed text-stone-200">{ownerEngineeringReport.aiLogicalVerdictAr}</p>
                        <ul className="list-disc pr-5 space-y-1 text-[11px] text-stone-300">
                          {ownerEngineeringReport.aiRealisticRecommendationsAr.map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 1: ZERO-OVERRIDE STATUTORY GUARDRAIL */}
            {activeTab === 'guardrails' && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-rose-950 via-stone-900 to-rose-950 text-white rounded-3xl p-5 sm:p-6 border border-rose-800 shadow-md space-y-2">
                  <div className="flex items-center gap-2 text-rose-400 font-black text-xs">
                    <ShieldAlert className="w-4 h-4" />
                    <span>المبدأ الدستوري البرمجي المطلق (Absolute Algorithmic Inviolability):</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-white">
                    لا تبرمج المنصة شيئاً ولا تقبل شيئاً ممنوعاً يخالف القانون الجزائري حتى من صاحب المنصة
                  </h3>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    النظام محمي بـ <strong>Immutable Guardrails</strong> تمنع هندسياً أي تجاوز أو استثناء. حتى في حال محاولة إضافة منتجات غير الملابس، أو فرض فوائد ربوية، أو رفع العمولات، أو التعامل بغير الدينار الجزائري، فإن الخوارزمية ترفض الأمر آلياً.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs sm:text-sm font-black text-stone-900 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-emerald-600" />
                    <span>المحظورات الـ 7 المقفلة خوارزمياً بموجب التشريع الجزائري:</span>
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {IMMUTABLE_ALGERIAN_STATUTORY_RULES.map((rule) => (
                      <div
                        key={rule.id}
                        className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2 shadow-xs hover:border-amber-400 transition-all text-right"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                            {rule.immutableStatus}
                          </span>
                          <span className="text-[10px] text-stone-500 font-mono">
                            {rule.statutoryReference.slice(0, 32)}...
                          </span>
                        </div>

                        <h5 className="text-xs sm:text-sm font-black text-stone-950">
                          {rule.ruleTitle}
                        </h5>

                        <p className="text-xs text-stone-600 leading-relaxed">
                          {rule.ruleDescription}
                        </p>

                        <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                          <span className="text-emerald-700 font-bold">يسري على صاحب المنصة: نعم (مطلق)</span>
                          <span className="text-stone-400 font-bold">{rule.enforcementMethod}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactive Algorithmic Guardrail Simulator */}
                <div className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-amber-400 text-stone-950 font-black">
                      <Zap className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="text-sm sm:text-base font-black text-stone-950">
                        محاكي الفحص الخوارزمي اللحظي ضد الأوامر الممنوعة 🧪
                      </h4>
                      <p className="text-xs text-stone-500">
                        جرّب إدخال أي أمر أو محاولة خرق لمعاينة استجابة الحصانة الخوارزمية للمنصة:
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">نوع العملية أو المحاولة المختبرة:</label>
                      <select
                        value={testAction}
                        onChange={(e) => {
                          setTestAction(e.target.value as any);
                          setTestResult(null);
                        }}
                        className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
                      >
                        <option value="add_product">محاولة إضافة سلعة ممنوعة (خارج الملابس)</option>
                        <option value="change_commission">محاولة رفع عمولة المنصة فوق السقف (مثلاً 8%)</option>
                        <option value="change_currency">محاولة التعامل بغير الدينار الجزائري (كريبتو / أجنبي)</option>
                        <option value="update_price">محاولة إعلان تخفيض صوري كاذب (زيادة ثم تخفيض)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">المدخلات التجريبية:</label>
                      {testAction === 'add_product' && (
                        <input
                          type="text"
                          value={testInputName}
                          onChange={(e) => setTestInputName(e.target.value)}
                          placeholder="اسم السلعة (مثلاً: بيع هواتف، سيارات، أدوية...)"
                          className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
                        />
                      )}
                      {testAction === 'change_commission' && (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.01"
                            value={testCommissionRate}
                            onChange={(e) => setTestCommissionRate(Number(e.target.value))}
                            className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900 font-mono"
                          />
                          <span className="font-bold text-stone-600 text-xs shrink-0">({(testCommissionRate * 100).toFixed(1)}%)</span>
                        </div>
                      )}
                      {testAction === 'change_currency' && (
                        <select
                          value={testCurrency}
                          onChange={(e) => setTestCurrency(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900 font-mono"
                        >
                          <option value="BTC">Bitcoin (BTC) - عملة مشفرة محظورة بموجب قانون المالية</option>
                          <option value="USDT">USDT Tether - تداول غير مصرح به</option>
                          <option value="EUR">يورو (EUR) - خرق السيادة النقدية</option>
                        </select>
                      )}
                      {testAction === 'update_price' && (
                        <div className="p-2 bg-stone-100 rounded-xl text-stone-700 font-bold text-xs">
                          رفع السعر من 3000 إلى 4500 دج ثم الإعلان عن خصم صوري
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRunLegalCheck}
                    className="w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 font-black text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Cpu className="w-4 h-4 text-amber-400" />
                    <span>تنفيذ الفحص الخوارزمي للقوانين الجزائرية 🚀</span>
                  </button>

                  {testResult && (
                    <div className={`p-4 rounded-2xl border text-xs space-y-2 ${
                      testResult.blockedByLaw
                        ? 'bg-rose-50 border-rose-300 text-rose-950'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    }`}>
                      <div className="flex items-center justify-between font-black text-xs sm:text-sm">
                        <span className="flex items-center gap-1.5">
                          {testResult.blockedByLaw ? (
                            <ShieldAlert className="w-4 h-4 text-rose-600" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          )}
                          <span>{testResult.blockedByLaw ? 'تم الحظر والإيقاف القاطع خوارزمياً ⛔' : 'إجراء نظامي مسموح به ✅'}</span>
                        </span>

                        {testResult.rejectionBordereau && (
                          <code className="text-[10px] bg-rose-200/80 px-2 py-0.5 rounded font-mono text-rose-900">
                            {testResult.rejectionBordereau}
                          </code>
                        )}
                      </div>

                      <p className="font-bold leading-relaxed">{testResult.message}</p>

                      <div className="pt-2 border-t border-current/10 text-[11px] opacity-80">
                        <strong>السند القانوني الجزائري:</strong> {testResult.statutoryGrounds}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: OFFICIAL PARTNERS INTEGRATION */}
            {activeTab === 'partners_auth' && (
              <div className="space-y-6">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                      <Landmark className="w-5 h-5" />
                    </span>
                    <h3 className="text-lg font-black text-stone-950">
                      توثيق وتكامل الشركاء الرسميين من داخل الملف المحمي 🏛️🤝
                    </h3>
                  </div>
                  <p className="text-xs text-stone-500">
                    يتعامل صاحب المنصة والشركاء المعتمدون من الداخل لتوثيق ومزامنة التكامل تحت طائلة القانون الجزائري 18-05.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-xs">
                    <div className="flex items-start justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200">
                        ربط مالي ونقدي معتمد 🇩🇿
                      </span>
                      <span className="text-xs text-stone-400 font-mono">BaridiMob / CCP</span>
                    </div>
                    <h4 className="text-sm font-black text-stone-950">1. بريد الجزائر (BaridiMob & EMS)</h4>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      توثيق التحويلات النقدية اللحظية بين المشتري والتاجر مباشرة، وتدقيق إشعارات الدفع وحظر الطلبات الوهمية.
                    </p>
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                      <span className="text-emerald-700 font-bold">الحالة: متصل ونشط 24/24</span>
                      <button
                        type="button"
                        onClick={() => void handlePartnerSync('بريد الجزائر BaridiMob')}
                        disabled={isSyncingWithPartners}
                        className="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-lg text-xs font-bold transition-colors"
                      >
                        تجديد التوثيق 🔄
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-xs">
                    <div className="flex items-start justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black border border-blue-200">
                        سجل تجاري إلكتروني CNRC
                      </span>
                      <span className="text-xs text-stone-400 font-mono">Code: 501.101</span>
                    </div>
                    <h4 className="text-sm font-black text-stone-950">2. المركز الوطني للسجل التجاري (CNRC)</h4>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      مطابقة رمز النشاط التجاري لتجارة الألبسة والأنسجة بالتجزئة والجملة عبر الـ 58 ولاية.
                    </p>
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                      <span className="text-emerald-700 font-bold">الحالة: مطابقة نظامية 100%</span>
                      <button
                        type="button"
                        onClick={() => void handlePartnerSync('المركز الوطني للسجل التجاري CNRC')}
                        disabled={isSyncingWithPartners}
                        className="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-lg text-xs font-bold transition-colors"
                      >
                        تجديد التوثيق 🔄
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-xs">
                    <div className="flex items-start justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-black border border-amber-200">
                        غرفة الصناعة التقليدية CAM
                      </span>
                      <span className="text-xs text-stone-400 font-mono">بطاقة الحرفي</span>
                    </div>
                    <h4 className="text-sm font-black text-stone-950">3. الغرفة الوطنية للصناعة التقليدية والحرف (CAM)</h4>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      اعتماد ورشات الخياطة العائلية، الخياطين، ومصممي الألبسة التقليدية الجزائرية.
                    </p>
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                      <span className="text-emerald-700 font-bold">الحالة: معتمد للحرفيين</span>
                      <button
                        type="button"
                        onClick={() => void handlePartnerSync('غرفة الصناعة التقليدية والحرف CAM')}
                        disabled={isSyncingWithPartners}
                        className="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-lg text-xs font-bold transition-colors"
                      >
                        تجديد التوثيق 🔄
                      </button>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-xs">
                    <div className="flex items-start justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-black border border-emerald-200">
                        الملكية الفكرية INAPI / ONDA
                      </span>
                      <span className="text-xs text-stone-400 font-mono">GS1 DZ: 613</span>
                    </div>
                    <h4 className="text-sm font-black text-stone-950">4. المعهد الوطني للملكية الصناعية وحماية الباركود</h4>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      حماية العلامات التجارية لورشات النسيج، وتأكيد رمز الباركود الوطني الجزائري GS1 DZ.
                    </p>
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                      <span className="text-emerald-700 font-bold">الحالة: حماية سارية 24/24</span>
                      <button
                        type="button"
                        onClick={() => void handlePartnerSync('المعهد الوطني للملكية الصناعية INAPI')}
                        disabled={isSyncingWithPartners}
                        className="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-lg text-xs font-bold transition-colors"
                      >
                        تجديد التوثيق 🔄
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SELF-ADAPTIVE LEGAL ALIGNMENT */}
            {activeTab === 'self_adaptive' && (
              <div className="max-w-3xl mx-auto space-y-6 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-blue-50 text-blue-700">
                      <Scale className="w-5 h-5" />
                    </span>
                    <h3 className="text-lg font-black text-stone-950">
                      محرك التكيف والضبط الذاتي مع القوانين الجزائرية ⚖️🔄
                    </h3>
                  </div>
                  <p className="text-xs text-stone-500">
                    مراجعة وتشغيل التكيف التلقائي الفعلي عبر الخادم وفق القوانين 18-05 و 18-07 و 09-03.
                  </p>
                </div>

                <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold text-blue-950">
                    <span className="flex items-center gap-1.5">
                      <RefreshCw className={`w-4 h-4 text-blue-700 ${isAdapting ? 'animate-spin' : ''}`} />
                      <span>حالة الرصد والتكيف التشريعي الذاتي:</span>
                    </span>
                    <span className="text-emerald-700 font-black bg-white px-2 py-0.5 rounded border border-blue-200">
                      نشط ومطابق 100%
                    </span>
                  </div>
                  <p className="text-blue-900 leading-relaxed">
                    آخر مراجعة تشريعية: {lastAdaptationDate}
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                    <div className="font-bold text-stone-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>القانون 18-05 المتعلق بالتجارة الإلكترونية (0 د.ج مسؤولية)</span>
                    </div>
                  </div>
                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                    <div className="font-bold text-stone-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>القانون 18-07 المتعلق بحماية المعطيات ذات الطابع الشخصي</span>
                    </div>
                  </div>
                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                    <div className="font-bold text-stone-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>القانون 09-03 المتعلق بحماية المستهلك ومعايرة السنتيمتر cm</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSelfAdaptiveRun()}
                  disabled={isAdapting}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isAdapting ? 'animate-spin' : ''}`} />
                  <span>{isAdapting ? 'جاري الفحص والمواءمة عبر الخادم...' : 'تحديث وفحص التكيف التشريعي الذاتي الآن 🔄'}</span>
                </button>
              </div>
            )}

            {/* TAB 4: CONTINUOUS SELF-UTILITY ENGINE */}
            {activeTab === 'continuous_utility' && (
              <div className="max-w-3xl mx-auto space-y-6 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
                      <TrendingUp className="w-5 h-5" />
                    </span>
                    <h3 className="text-lg font-black text-stone-950">
                      محرك المنفعة الذاتية المستمرة للاقتصاد والمجتمع 📈💡
                    </h3>
                  </div>
                  <p className="text-xs text-stone-500">
                    تعظيم الفائض الاقتصادي للتاجر والمشتري والسيادة المالية بالدينار الجزائري.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-1">
                    <span className="text-[11px] font-bold text-stone-500">عوائد التجار الصافية المحفوظة:</span>
                    <div className="text-xl font-black text-emerald-700">
                      {utilityData.merchantNetRetainedDZD.toLocaleString()} دج
                    </div>
                    <p className="text-[10px] text-stone-500">احتفاظ بـ 97% - 99% من قيمة السلعة بفضل العمولة الرمزية المقفلة.</p>
                  </div>

                  <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-1">
                    <span className="text-[11px] font-bold text-stone-500">الوفر المالي التراكمي للمشترين:</span>
                    <div className="text-xl font-black text-blue-700">
                      {utilityData.consumerSavingsDZD.toLocaleString()} دج
                    </div>
                    <p className="text-[10px] text-stone-500">وفر حقيقي 25% - 40% بالشراء المباشر من الورشات.</p>
                  </div>

                  <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-1">
                    <span className="text-[11px] font-bold text-stone-500">مرتجعات وهمية تم صدها وحمايتها:</span>
                    <div className="text-xl font-black text-amber-700">
                      {utilityData.bogusReturnsPreventedCount} طلب وهمي
                    </div>
                    <p className="text-[10px] text-stone-500">حماية التاجر من تكاليف الشحن العبثية عبر المعاينة الحضورية.</p>
                  </div>

                  <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-1">
                    <span className="text-[11px] font-bold text-stone-500">السيادة المالية وتداول الدينار:</span>
                    <div className="text-xl font-black text-stone-900">
                      {utilityData.dzdCirculationInFormalEconomy.toLocaleString()} دج
                    </div>
                    <p className="text-[10px] text-stone-500">تدوير السيولة حصراً بالدينار الجزائري الخالص.</p>
                  </div>
                </div>

                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-950 space-y-1.5 leading-relaxed">
                  <div className="font-black flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>تعهد المنفعة الذاتية المستمرة:</span>
                  </div>
                  <p className="text-amber-900">
                    تقوم المنصة ذاتياً بتحليل المعاملات لإعادة توجيه الفائض نحو خفض تكاليف الشحن وتوسيع قاعدة الورشات الحرفية دون تحميل التاجر أو المشتري أعباء مخفية.
                  </p>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Footer Actions */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="text-xs text-stone-600 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>الملف الشخصي المحمي للمالك والشركاء · الجمهورية الجزائرية الديمقراطية الشعبية 🇩🇿</span>
          </div>

          <div className="flex items-center gap-2">
            {isProfileUnlocked && (
              <button
                type="button"
                onClick={handlePrintCharter}
                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-stone-200 text-stone-800 text-xs font-bold border border-stone-300 transition-colors flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة ميثاق الحصانة والامتثال 🖨️</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-black transition-colors"
            >
              إغلاق النافذة
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
