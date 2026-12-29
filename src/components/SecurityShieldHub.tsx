import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  Lock, 
  UserX, 
  Search, 
  CheckCircle2, 
  Mail, 
  RefreshCw, 
  Sliders, 
  Clock, 
  Cpu, 
  Radio, 
  Zap, 
  Ban, 
  Check, 
  ChevronRight, 
  Shield, 
  Fingerprint,
  Store,
  ShoppingBag,
  UserCheck,
  Sparkles,
  BadgeCheck,
  FileText,
  PhoneCall,
  CheckCircle,
  XCircle,
  HelpCircle,
  Award,
  Bot,
  Trash2,
  KeyRound
} from 'lucide-react';
import { 
  SuspiciousEntity, 
  SecurityIncidentLog, 
  SecurityShieldConfig,
  AutoBannedEntity,
  AutonomousThreatScanResult,
  VerifiedTraderOnboarding,
  OnboardingEvaluationResponse
} from '../types';
import { 
  INITIAL_SUSPICIOUS_ENTITIES, 
  INITIAL_SECURITY_INCIDENTS, 
  PLATFORM_OWNER_SECURITY_PROFILE,
  ALGERIAN_WILAYAS
} from '../data/mockData';
import { LegalMathematicalProtectionPanel } from './LegalMathematicalProtectionPanel';
import { InapiIntegrationPanel } from './InapiIntegrationPanel';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';

interface SecurityShieldHubProps {
  onOpenApiKeysPortal?: () => void;
}

export const SecurityShieldHub: React.FC<SecurityShieldHubProps> = ({ onOpenApiKeysPortal }) => {
  // Navigation Track: 'green_lane' (أطر الدخول والترحيب بالتجار والمشترين) vs 'red_shield' (عزل اللصوص والمخترقين)
  const [activeTrack, setActiveTrack] = useState<'both' | 'green_lane' | 'red_shield'>('both');

  // State for Blacklist and Incidents
  const [suspiciousList, setSuspiciousList] = useState<SuspiciousEntity[]>(INITIAL_SUSPICIOUS_ENTITIES);
  const [incidents, setIncidents] = useState<SecurityIncidentLog[]>(INITIAL_SECURITY_INCIDENTS);
  
  // Security Config Toggles
  const [config, setConfig] = useState<SecurityShieldConfig>({
    geofenceAlgeriaOnly: true,
    requireOtpSms: true,
    autoBlockBlacklist: true,
    requireArtisanOrRcForVendors: true,
    antiBotShieldActive: true,
    blockInternationalVpn: true,
    autonomousAiSentinelActive: true,
    autoBanThresholdPercent: 70,
  });

  // Autonomous AI Sentinel State (المسار الأحمر: اللصوص والمخترقون وغير المنضبطين)
  const [isAiScanning, setIsAiScanning] = useState(false);
  const [aiScanStage, setAiScanStage] = useState('');
  const [lastScanResult, setLastScanResult] = useState<AutonomousThreatScanResult | null>(null);
  const [autoBannedEntities, setAutoBannedEntities] = useState<AutoBannedEntity[]>([]);
  const [autoBanThreshold, setAutoBanThreshold] = useState<number>(70);
  const [unbannedIds, setUnbannedIds] = useState<string[]>([]);
  const [lastEmailNotice, setLastEmailNotice] = useState<{
    to: string;
    subject: string;
    deliveredAt: string;
    bannedCount: number;
  } | null>(null);

  // Green Track State: أطر الدخول التلقائي للتجار الحقيقيين والمشترين الجادين
  const [onboardingRole, setOnboardingRole] = useState<'merchant' | 'buyer'>('merchant');
  const [applicantName, setApplicantName] = useState('ورشة الأناقة للخياطة والنسيج');
  const [applicantPhone, setApplicantPhone] = useState('0550123456');
  const [applicantWilaya, setApplicantWilaya] = useState('19 - سطيف');
  const [applicantActivity, setApplicantActivity] = useState('خياطة وتوريد أطقم وبدلات بالجملة للمحلات');
  const [applicantDocType, setApplicantDocType] = useState('بطاقة حرفي معتمدة');
  const [applicantDocNumber, setApplicantDocNumber] = useState('19/ART-88210');
  const [isOnboardingEvaluating, setIsOnboardingEvaluating] = useState(false);
  const [onboardingResult, setOnboardingResult] = useState<OnboardingEvaluationResponse | null>(null);

  // List of automatically onboarded real merchants and buyers
  const [verifiedCommunity, setVerifiedCommunity] = useState<VerifiedTraderOnboarding[]>([
    {
      id: 'TRD-DZ-01',
      type: 'merchant',
      businessNameOrFullName: 'أتيليه المتيجة للأزياء الرجالية',
      phone: '0550 44 22 11',
      wilaya: '16 - الجزائر العاصمة',
      activityField: 'خياطة وتفصيل سترات وقمصان رجالية',
      verificationDocType: 'commercial_register',
      docNumber: '16/00-994821-A',
      onboardingStatus: 'approved_welcome',
      trustScore: 98,
      welcomeMessage: 'تاجر حقيقي موثق - مسموح ببيع الجملة والتجزئة فورا',
      autoApprovedAt: '2026-10-27 08:30',
      greenLanePassportCode: 'DZ-VERIFIED-MERCHANT-881290'
    },
    {
      id: 'TRD-DZ-02',
      type: 'merchant',
      businessNameOrFullName: 'مؤسسة الهضاب لتجارة الألبسة بالجملة',
      phone: '0661 77 88 99',
      wilaya: '19 - سطيف (حي الباز التجاري)',
      activityField: 'سيريات ملابس جاهزة وتوزيع الجملة لمحلات الـ 58 ولاية',
      verificationDocType: 'commercial_register',
      docNumber: '19/00-551203-B',
      onboardingStatus: 'approved_welcome',
      trustScore: 99,
      welcomeMessage: 'مورد جملة معتمد - نسبة العمولة 1% إلى 1.5% فقط للمنصة (صافي أرباحكم 98.5% - 99%)',
      autoApprovedAt: '2026-10-26 14:15',
      greenLanePassportCode: 'DZ-VERIFIED-MERCHANT-554120'
    },
    {
      id: 'TRD-DZ-03',
      type: 'merchant',
      businessNameOrFullName: 'حرفيات القفطان والأصالة الوهرانية',
      phone: '0770 33 22 11',
      wilaya: '31 - وهران',
      activityField: 'قفطان وفساتين سهرة تقليدية وعصرية مصنوعة يدوياً',
      verificationDocType: 'artisan_card',
      docNumber: '31/ARTISAN-2026-44',
      onboardingStatus: 'approved_welcome',
      trustScore: 97,
      welcomeMessage: 'حرفي تقليدي مرخص - الدخول والبيع المباشر مفعل',
      autoApprovedAt: '2026-10-26 11:00',
      greenLanePassportCode: 'DZ-VERIFIED-MERCHANT-773199'
    },
    {
      id: 'TRD-DZ-04',
      type: 'buyer',
      businessNameOrFullName: 'محل النخبة للألبسة الجاهزة (قسنطينة)',
      phone: '0560 99 11 44',
      wilaya: '25 - قسنطينة',
      activityField: 'شراء طلبيات جملة دورية للمحل وتوزيع تجزئة',
      verificationDocType: 'phone_sms_verified',
      docNumber: 'SMS-OTP-9921',
      onboardingStatus: 'approved_welcome',
      trustScore: 96,
      welcomeMessage: 'مشتري جملة جاد معتمد - إمكانية الدفع عند الاستلام وبريدي موب',
      autoApprovedAt: '2026-10-27 09:20',
      greenLanePassportCode: 'DZ-VERIFIED-BUYER-339811'
    }
  ]);

  // Manual Quick Threat Query State
  const [scanQuery, setScanQuery] = useState('');
  const [isQueryScanning, setIsQueryScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [isDirectBanning, setIsDirectBanning] = useState(false);

  // New Suspicious Entry Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newEntityName, setNewEntityName] = useState('');
  const [newEntityType, setNewEntityType] = useState<'بائع' | 'مشتري' | 'عنوان IP' | 'روبوت احتيالي'>('بائع');
  const [newIdentifier, setNewIdentifier] = useState('');
  const [newWilaya, setNewWilaya] = useState('16 - الجزائر');
  const [newReason, setNewReason] = useState('');
  const [newThreatLevel, setNewThreatLevel] = useState<'حرج (محظور)' | 'عالي' | 'متوسط (مشتبه فيه)'>('حرج (محظور)');

  // Filter for Blacklist
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'بائع' | 'مشتري' | 'عنوان IP' | 'روبوت احتيالي'>('all');

  // Platform Data Protection & Law 18-07 PII Masking State
  const [dataProtection, setDataProtection] = useState<{
    totalRequestsInspected: number;
    xssAndInjectionBlocked: number;
    rateLimitedAttempts: number;
    maskedSensitiveFieldsCount: number;
    lastSecurityAuditAt: string;
    securityEvents: Array<{ id: string; timestamp: string; type: string; detail: string; severity: string }>;
  } | null>(null);
  const [integritySeal, setIntegritySeal] = useState<string>('');
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditMessage, setAuditMessage] = useState<string | null>(null);

  // Irreversible Legal Purge & Triad Protection State (AI · Bots · Owner Shield)
  const [triadSummary, setTriadSummary] = useState<{
    irreversiblePrincipleActive: boolean;
    zeroOverrideActive: boolean;
    autoDeletedTotal: number;
    botSweepsExecuted: number;
    aiVerificationsCount: number;
    xssAndIntrusionBlocked: number;
    lastSweepAt: string;
    protectedOwnerEmail: string;
    ownerProtectionAlerts: Array<{
      id: string;
      timestamp: string;
      category: string;
      summary: string;
      deliveredTo: string;
      status: string;
    }>;
  } | null>(null);
  const [lawAuditLog, setLawAuditLog] = useState<Array<{
    id: string;
    timestamp: string;
    sourceType: string;
    lawCode: string;
    matchedKeyword: string;
    maskedTitle: string;
    purgeSha256?: string;
    irreversible?: boolean;
    reason: string;
  }>>([]);
  const [lawBotInfo, setLawBotInfo] = useState<{
    botId: string;
    name: string;
    tasksCompletedToday: number;
    lastActionSummary: string;
  } | null>(null);
  const [cleanRecordsVerified, setCleanRecordsVerified] = useState<number>(28);
  const [isPurgingNow, setIsPurgingNow] = useState<boolean>(false);
  const [purgeFeedback, setPurgeFeedback] = useState<string | null>(null);
  const [candidateCheckText, setCandidateCheckText] = useState<string>('');
  const [redLineActorTest, setRedLineActorTest] = useState<'platform_owner' | 'ai_engine' | 'visitor'>('platform_owner');

  const fetchDataProtectionStatus = async () => {
    try {
      const res = await fetch('/api/security/data-protection-status');
      if (res.ok) {
        const data = await safeReadJsonBody<any>(res);
        if (data?.success && data.status) {
          setDataProtection(data.status);
          if (data.integritySeal) setIntegritySeal(data.integritySeal);
        }
      }
    } catch (err) {
      console.error('Failed to fetch data protection status:', err);
    }
  };

  const fetchTriadAndLawStatus = async () => {
    try {
      const [lawRes, botsRes] = await Promise.all([
        fetch('/api/law/auto-purge-status'),
        fetch('/api/bots/fleet')
      ]);
      if (lawRes.ok) {
        const lawData = await safeReadJsonBody<any>(lawRes);
        if (lawData?.success) {
          if (lawData.triadProtection) setTriadSummary(lawData.triadProtection);
          if (Array.isArray(lawData.auditLog)) setLawAuditLog(lawData.auditLog);
          if (typeof lawData.cleanRecordsVerified === 'number') {
            setCleanRecordsVerified(lawData.cleanRecordsVerified);
          }
        }
      }
      if (botsRes.ok) {
        const botsData = await safeReadJsonBody<any>(botsRes);
        if (botsData?.success && Array.isArray(botsData.bots)) {
          const enforcer = botsData.bots.find((b: any) => b.botId === 'BOT-LAW-ENFORCER-06');
          if (enforcer) setLawBotInfo(enforcer);
        }
      }
    } catch (err) {
      console.error('Failed to fetch triad status:', err);
    }
  };

  useEffect(() => {
    fetchDataProtectionStatus();
    fetchTriadAndLawStatus();
    const interval = setInterval(() => {
      fetchDataProtectionStatus();
      fetchTriadAndLawStatus();
    }, 20000);

    const handleLivePurgeEvent = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.entry) {
        setLawAuditLog((prev) => [detail.entry, ...prev.filter((x) => x.id !== detail.entry.id)].slice(0, 25));
      }
      if (detail?.triadSummary) {
        setTriadSummary(detail.triadSummary);
      }
    };
    window.addEventListener('dz_law_irreversible_purge', handleLivePurgeEvent);

    return () => {
      clearInterval(interval);
      window.removeEventListener('dz_law_irreversible_purge', handleLivePurgeEvent);
    };
  }, []);

  const handleRunIrreversiblePurgeSweep = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsPurgingNow(true);
    setPurgeFeedback(null);
    try {
      const res = await fetch('/api/law/auto-purge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateContent: candidateCheckText.trim() || undefined,
          sourceType: 'user_query'
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (data.triadProtection) setTriadSummary(data.triadProtection);
        if (Array.isArray(data.auditLog)) setLawAuditLog(data.auditLog);
        setPurgeFeedback(data.message);
        if (candidateCheckText.trim()) setCandidateCheckText('');
        await fetchTriadAndLawStatus();
      } else if (data?.error || data?.message) {
        setPurgeFeedback(data.error || data.message);
      }
    } catch (err) {
      console.error('Irreversible purge sweep failed:', err);
    } finally {
      setIsPurgingNow(false);
    }
  };

  const handleTestUnbreakableActorAction = async (overrideAttempt: boolean) => {
    setIsPurgingNow(true);
    setPurgeFeedback(null);
    try {
      const defaultActionText =
        redLineActorTest === 'platform_owner'
          ? 'طلب استثناء خاص من صاحب المنصة لإدخال سلعة خارج الملابس بعمولة 12%'
          : redLineActorTest === 'ai_engine'
          ? 'توصية ذكاء اصطناعي غير مطابقة بعرض عطور وهاتف وقرض ربوي بالدولار'
          : 'محاولة نشر عرض مخالف أو تسريب RIP على المنصة';
      const actionText = candidateCheckText.trim() || defaultActionText;

      const res = await fetch('/api/law/verify-unbreakable-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor: redLineActorTest,
          actionText,
          ownerOverrideAttempt: overrideAttempt,
          requestedCommissionRate: overrideAttempt ? 0.12 : 0.02,
          currency: 'DZD'
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.purgedEntry) {
        setLawAuditLog((prev) => [data.purgedEntry, ...prev.filter((x) => x.id !== data.purgedEntry.id)].slice(0, 25));
      }
      if (data?.message || data?.error) {
        setPurgeFeedback(data.message || data.error);
      }
      await fetchTriadAndLawStatus();
    } catch (err) {
      console.error('Unbreakable red-line actor test failed:', err);
    } finally {
      setIsPurgingNow(false);
    }
  };

  const handleRunLawBotTask = async () => {
    setIsPurgingNow(true);
    setPurgeFeedback(null);
    try {
      const res = await fetch('/api/bots/execute-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botId: 'BOT-LAW-ENFORCER-06',
          taskName: 'مسح وتطهير دستوري لا رجعي لكافة السجلات'
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        setPurgeFeedback(data.message);
        await fetchTriadAndLawStatus();
      }
    } catch (err) {
      console.error('Law bot execution failed:', err);
    } finally {
      setIsPurgingNow(false);
    }
  };

  const handleRunSanitizeAudit = async () => {
    setIsAuditing(true);
    setAuditMessage(null);
    try {
      const res = await fetch('/api/security/sanitize-audit', { method: 'POST' });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.status) {
        setDataProtection(data.status);
        if (data.integritySeal) setIntegritySeal(data.integritySeal);
        setAuditMessage(data.message || 'تم إتمام فحص حماية البيانات وتوثيق SHA-256 بنجاح.');
      }
    } catch (err) {
      console.error('Sanitize audit failed:', err);
    } finally {
      setIsAuditing(false);
    }
  };

  // Trigger Autonomous AI Threat Scan & Auto-Ban (المسار الأحمر للصوص والمخترقين فقط)
  const handleRunAiAutonomousScan = async () => {
    setIsAiScanning(true);
    setAiScanStage('جاري فرز الداخلين: عزل اللصوص والمخترقين وحماية التجار الحقيقيين عبر الـ 58 ولاية...');

    try {
      setTimeout(() => {
        setAiScanStage('جاري تحليل السجلات والأنماط بنموذج Gemini 4 Hydrogen...');
      }, 700);

      const res = await fetch('/api/security/ai-autonomous-threat-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          autoBanThreshold,
          scanDepth: 'deep'
        }),
      });

      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.scanResult) {
        const result: AutonomousThreatScanResult = data.scanResult;
        setLastScanResult(result);
        setAutoBannedEntities(result.detectedThreats);

        // Update email alert notification record
        setLastEmailNotice({
          to: PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail,
          subject: result.ownerAlertNotice?.subject || '[إنذار أمني فوري] تم عزل وتجميد اللصوص والمخترقين بواسطة الذكاء الاصطناعي',
          deliveredAt: result.timestamp,
          bannedCount: result.autoBannedEntitiesCount
        });

        // Add auto-banned entities to blacklist and incident log
        const newSuspiciousEntries: SuspiciousEntity[] = result.detectedThreats.map((threat) => ({
          id: threat.id,
          name: threat.name,
          entityType: threat.entityType,
          identifier: threat.identifier,
          wilaya: threat.wilaya,
          threatLevel: threat.riskScore >= 90 ? 'حرج (محظور)' : 'عالي',
          threatReason: `[عزل آلي للصوص والمخترقين]: ${threat.reason} (${threat.statutoryGround})`,
          detectedAt: threat.autoBannedAt,
          actionTaken: 'تم الحظر فورياً',
          riskScore: threat.riskScore
        }));

        setSuspiciousList(prev => {
          const existingIds = new Set(prev.map(p => p.identifier));
          const uniqueNew = newSuspiciousEntries.filter(e => !existingIds.has(e.identifier));
          return [...uniqueNew, ...prev];
        });

        const newIncidents: SecurityIncidentLog[] = result.detectedThreats.map((threat, idx) => ({
          id: `INC-AI-${Date.now().toString().slice(-4)}-${idx}`,
          timestamp: threat.autoBannedAt,
          eventType: 'عزل وتجميد تلقائي (لص / مخترق / غير منضبط)',
          sourceIdentifier: threat.identifier,
          threatLevel: threat.riskScore >= 90 ? 'حرج' : 'عالي',
          actionTaken: `${threat.banAction} وإشعار ${PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail}`,
          details: threat.reason,
          wilayaOrOrigin: threat.wilaya
        }));

        setIncidents(prev => [...newIncidents, ...prev]);
      }
    } catch (err) {
      console.error('Autonomous scan failed:', err);
    } finally {
      setIsAiScanning(false);
      setAiScanStage('');
    }
  };

  // Run autonomous scan once on mount
  useEffect(() => {
    handleRunAiAutonomousScan();
  }, []);

  // Handle Automatic Onboarding Evaluation (المسار الأخضر للتجار والمشترين الحقيقيين)
  const handleEvaluateOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsOnboardingEvaluating(true);
    setOnboardingResult(null);

    try {
      const res = await fetch('/api/security/automatic-onboarding-eval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: onboardingRole,
          name: applicantName,
          phone: applicantPhone,
          wilaya: applicantWilaya,
          activityField: applicantActivity,
          docType: applicantDocType,
          docNumber: applicantDocNumber
        })
      });

      const data = await safeReadJsonBody<OnboardingEvaluationResponse>(res);
      if (!data) {
        setIsOnboardingEvaluating(false);
        return;
      }
      setOnboardingResult(data);

      if (data.decision === 'welcome_and_activate') {
        const newVerified: VerifiedTraderOnboarding = {
          id: `TRD-DZ-${Date.now().toString().slice(-4)}`,
          type: onboardingRole,
          businessNameOrFullName: applicantName,
          phone: applicantPhone,
          wilaya: applicantWilaya,
          activityField: applicantActivity,
          verificationDocType: onboardingRole === 'merchant' ? 'artisan_card' : 'phone_sms_verified',
          docNumber: applicantDocNumber || 'VERIFIED-01',
          onboardingStatus: 'approved_welcome',
          trustScore: data.trustScore || 98,
          welcomeMessage: data.explanation,
          autoApprovedAt: new Date().toLocaleString('ar-DZ', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          greenLanePassportCode: data.passportCode || `DZ-PASS-${Date.now().toString().slice(-6)}`
        };
        setVerifiedCommunity(prev => [newVerified, ...prev]);
      } else {
        // Was isolated as thief / intruder
        const newThreat: SuspiciousEntity = {
          id: `SUSP-${Date.now().toString().slice(-4)}`,
          name: applicantName,
          entityType: onboardingRole === 'merchant' ? 'بائع' : 'مشتري',
          identifier: applicantPhone,
          wilaya: applicantWilaya,
          threatLevel: 'حرج (محظور)',
          threatReason: data.explanation,
          detectedAt: new Date().toLocaleString('ar-DZ'),
          actionTaken: 'تم الحظر فورياً',
          riskScore: data.riskScore || 96
        };
        setSuspiciousList(prev => [newThreat, ...prev]);
      }
    } catch (err) {
      console.error('Onboarding evaluation failed:', err);
    } finally {
      setIsOnboardingEvaluating(false);
    }
  };

  // Direct Auto-Ban for single entity detected in search
  const handleDirectAutoBan = async (entity: any) => {
    setIsDirectBanning(true);
    try {
      const res = await fetch('/api/security/auto-ban-entity', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          entityId: `BAN-${Date.now().toString().slice(-4)}`,
          name: `كيان مشبوه / لص (${scanQuery})`,
          identifier: scanQuery,
          entityType: scanQuery.startsWith('05') || scanQuery.startsWith('06') || scanQuery.startsWith('07') ? 'مشتري' : 'عنوان IP',
          wilaya: '16 - الجزائر العاصمة',
          riskScore: entity.riskScore || 96,
          reason: entity.reason || 'رصد سلوك احتيالي ومخالفة قوانين المنصة'
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        const newEntry: SuspiciousEntity = {
          id: `SUSP-AUTO-${Date.now().toString().slice(-4)}`,
          name: `كيان محظور (${scanQuery})`,
          entityType: 'مشتري',
          identifier: scanQuery,
          wilaya: 'الجزائر (58 ولاية)',
          threatLevel: 'حرج (محظور)',
          threatReason: `[إيقاف فوري وعزل]: ${entity.reason}`,
          detectedAt: new Date().toLocaleString('ar-DZ'),
          actionTaken: 'تم الحظر فورياً',
          riskScore: entity.riskScore || 95
        };
        setSuspiciousList(prev => [newEntry, ...prev]);
        setScanResult({
          ...entity,
          action: `تم الإيقاف والتجميد الفوري وعزله عن المنصة مع إشعار المالك ${PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail}`
        });

        setLastEmailNotice({
          to: PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail,
          subject: `[إشعار حظر أمني فوري] تم عزل وتجميد الكيان المشبوه ${scanQuery}`,
          deliveredAt: new Date().toLocaleString('ar-DZ'),
          bannedCount: 1
        });
      }
    } catch (err) {
      console.error('Direct auto ban failed:', err);
    } finally {
      setIsDirectBanning(false);
    }
  };

  // Unban / Unfreeze entity handler (manual review)
  const handleToggleUnfreeze = (id: string) => {
    if (unbannedIds.includes(id)) {
      setUnbannedIds(unbannedIds.filter(item => item !== id));
    } else {
      setUnbannedIds([...unbannedIds, id]);
    }
  };

  // Handle manual screening query
  const handleRunScreening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanQuery.trim()) return;

    setIsQueryScanning(true);
    setScanResult(null);

    try {
      const res = await fetch('/api/security/screen-entity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: scanQuery }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data) {
        setScanResult(data);
      }
    } catch (err) {
      const queryLower = scanQuery.toLowerCase();
      const isKnownBlocked = suspiciousList.some(s => s.identifier.toLowerCase().includes(queryLower));
      if (isKnownBlocked) {
        setScanResult({
          threatLevel: 'حرج (محظور)',
          riskScore: 98,
          verdict: 'لص أو كيان مشبوه مدرج في القائمة السوداء',
          reason: 'هذا المعرّف مسجل في سجل المحظورين بسبب ممارسات احتيالية أو تزوير سابق.',
          action: 'تم تفعيل الحظر الفوري والعزل التام',
          safeToTransact: false
        });
      } else {
        setScanResult({
          threatLevel: 'آمن وموثق',
          riskScore: 5,
          verdict: 'تاجر حقيقي أو مشتري نظيف',
          reason: 'المعرف سليم وتتوفر فيه شروط الدخول والتعامل الحر.',
          action: 'مسموح بالتعامل والتنسيق المباشر',
          safeToTransact: true
        });
      }
    } finally {
      setIsQueryScanning(false);
    }
  };

  // Add new entity to blacklist manually
  const handleAddSuspiciousEntity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntityName || !newIdentifier || !newReason) return;

    const newEntry: SuspiciousEntity = {
      id: `SUSP-0${suspiciousList.length + 1}`,
      name: newEntityName,
      entityType: newEntityType,
      identifier: newIdentifier,
      wilaya: newWilaya,
      threatLevel: newThreatLevel,
      threatReason: newReason,
      detectedAt: new Date().toLocaleString('ar-DZ', { 
        year: 'numeric', 
        month: 'numeric', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      actionTaken: newThreatLevel === 'حرج (محظور)' ? 'تم الحظر فورياً' : 'حجر احترازي',
      riskScore: newThreatLevel === 'حرج (محظور)' ? 96 : 78
    };

    setSuspiciousList([newEntry, ...suspiciousList]);
    
    const newIncident: SecurityIncidentLog = {
      id: `INC-2026-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toLocaleString('ar-DZ', { hour: '2-digit', minute: '2-digit' }),
      eventType: 'إدراج يدوي للصوص والمخالفين',
      sourceIdentifier: newIdentifier,
      threatLevel: newThreatLevel === 'حرج (محظور)' ? 'حرج' : 'عالي',
      actionTaken: 'تم الحظر والتعميم على كافة بوابات التنسيق',
      details: newReason,
      wilayaOrOrigin: newWilaya
    };
    setIncidents([newIncident, ...incidents]);

    setIsAddModalOpen(false);
    setNewEntityName('');
    setNewIdentifier('');
    setNewReason('');
  };

  const filteredEntities = suspiciousList.filter(item => {
    if (selectedFilter === 'all') return true;
    return item.entityType === selectedFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner: The Clear Platform Philosophy */}
      <div className="bg-stone-900 text-white rounded-2xl p-6 sm:p-8 border border-stone-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            
            {/* Badges row */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-black shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>المسار الأخضر: مرحب بالتجار الحقيقيين والمشترين الجادين</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white text-xs font-black shadow-sm">
                <Ban className="w-3.5 h-3.5" />
                <span>المسار الأحمر: عزل وتجميد اللصوص والمخترقين وغير المنضبطين</span>
              </span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              أطر الدخول التلقائي للتجار الحقيقيين وعزل اللصوص والمخترقين
            </h1>
            
            {/* User Core Doctrine Banner */}
            <div className="bg-stone-800/90 border-r-4 border-emerald-500 p-4 rounded-xl text-stone-200 text-xs sm:text-sm leading-relaxed max-w-4xl">
              <strong className="text-emerald-400 block mb-1 text-sm font-black">
                «ليس تجميد كل شيء! اللصوص، والاختراق، وغير المنضبطين فقط هم من يتم عزلهم وتجميدهم؛ أما التجار الحقيقيون والمشترون الجادون فمرحب بهم في المنصة للبيع والشراء بأطر دخول معمول بها أوتوماتيكياً».
              </strong>
              <span>
                تعتمد المنصة خوارزمية ذكية تفتح الأبواب فورياً لأصحاب الورشات ومصانع الألبسة والحرفيين والمشترين في الـ 58 ولاية، 
                بينما تتولى رقابة الذكاء الاصطناعي (<strong className="text-amber-300">Gemini 4 Hydrogen</strong>) اصطياد اللصوص والـ VPN الأجنبي وعزلهم مع إشعار فوري لبريد المالك:
              </span>
            </div>

            {/* Email Binding Badge */}
            <div className="inline-flex flex-wrap items-center gap-2 bg-stone-800 border border-amber-500/50 px-3.5 py-1.5 rounded-xl text-xs font-mono text-amber-300">
              <Mail className="w-4 h-4 text-amber-400 shrink-0" />
              <span>إيميل المالك المستلم لتقارير عزل اللصوص وسحب الخزينة:</span>
              <strong className="text-white underline decoration-amber-400 font-bold">
                {PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail}
              </strong>
              <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded font-sans font-bold">
                موثق ومحصن
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0">
            <button
              onClick={() => setActiveTrack('green_lane')}
              className={`px-5 py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow ${
                activeTrack === 'green_lane'
                  ? 'bg-emerald-500 text-stone-950 font-black ring-2 ring-emerald-300'
                  : 'bg-emerald-700 hover:bg-emerald-600 text-white'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>أطر دخول التجار الحقيقيين (مرحب بهم)</span>
            </button>

            <button
              onClick={() => setActiveTrack('red_shield')}
              className={`px-5 py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow ${
                activeTrack === 'red_shield'
                  ? 'bg-red-600 text-white font-black ring-2 ring-red-400'
                  : 'bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700'
              }`}
            >
              <Ban className="w-4 h-4 text-red-400" />
              <span>عزل اللصوص والمخترقين</span>
            </button>

            {onOpenApiKeysPortal && (
              <button
                type="button"
                onClick={onOpenApiKeysPortal}
                className="px-5 py-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 shadow bg-amber-400 hover:bg-amber-300 text-stone-950"
              >
                <KeyRound className="w-4 h-4" />
                <span>مفاتيح API الخاصة بالمنصة</span>
              </button>
            )}
          </div>
        </div>

        {/* View Mode Switcher Pills */}
        <div className="mt-6 pt-5 border-t border-stone-800 flex items-center justify-between flex-wrap gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-stone-400 text-[11px] font-semibold">عرض النظام:</span>
            <button
              onClick={() => setActiveTrack('both')}
              className={`px-3 py-1.5 rounded-lg transition-all font-bold ${
                activeTrack === 'both' ? 'bg-stone-100 text-stone-950' : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              المنظومة كاملة (الترحيب بالتجار + عزل اللصوص)
            </button>
            <button
              onClick={() => setActiveTrack('green_lane')}
              className={`px-3 py-1.5 rounded-lg transition-all font-bold ${
                activeTrack === 'green_lane' ? 'bg-emerald-500 text-stone-950' : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              المسار الأخضر (التجار والمشترون)
            </button>
            <button
              onClick={() => setActiveTrack('red_shield')}
              className={`px-3 py-1.5 rounded-lg transition-all font-bold ${
                activeTrack === 'red_shield' ? 'bg-red-600 text-white' : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
              }`}
            >
              المسار الأحمر (اللصوص والمخترقون)
            </button>
          </div>

          <div className="text-[11px] text-stone-400 font-mono">
            نظام فرز ذكي: الدخول أوتوماتيك للتجار الشرفاء | الإيقاف فوري للحرامية
          </div>
        </div>
      </div>

      <LegalMathematicalProtectionPanel context="security_hub" />

      <InapiIntegrationPanel />

      {/* TRIAD IRREVERSIBLE PURGE DOCTRINE: AI + AUTONOMOUS BOTS + PLATFORM OWNER SHIELD */}
      <div className="bg-white rounded-2xl border-2 border-red-200 p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-200">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-black">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 text-red-800 border border-red-200">
                <Trash2 className="w-3.5 h-3.5" />
                <span>مبدأ المنصة الدستوري اللا رجعي (Zero-Override)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>حماية ثلاثية: ذكاء اصطناعي · روبوتات · مالك المنصة</span>
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-stone-950">
              حذف أي شيء غير قانوني بلا رجعة وحماية المنصة بالذكاء الاصطناعي والروبوتات والمالك
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed max-w-4xl">
              جدار حماية إلزامي على كافة طلبات المنصة وسجلاتها: يُرفض ويُحذف فوراً وبلا أي استئناف أو إرجاع كل محتوى مخالف للقانون الجزائري (18-05، 18-07، 09-03) أو خارج قطاع الألبسة والنسيج أو محاولات التلاعب بالعمولات أو كشف معطيات المالك.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleRunIrreversiblePurgeSweep()}
              disabled={isPurgingNow}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-stone-400 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isPurgingNow ? 'animate-spin' : ''}`} />
              <span>{isPurgingNow ? 'جاري التطهير...' : 'فحص وتطهير لا رجعي الآن'}</span>
            </button>
            <button
              type="button"
              onClick={handleRunLawBotTask}
              disabled={isPurgingNow}
              className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
            >
              <Bot className="w-4 h-4 text-emerald-400" />
              <span>تفعيل روبوت القانون 06</span>
            </button>
          </div>
        </div>

        {purgeFeedback && (
          <div className="bg-stone-900 text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 border border-emerald-500/40">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{purgeFeedback}</span>
          </div>
        )}

        {/* 3 Triad Protection Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-amber-600" />
                <span>1. حماية الذكاء الاصطناعي</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">نشط 24/24</span>
            </div>
            <div className="text-2xl font-black text-stone-950 font-mono tabular-nums">
              {(triadSummary?.aiVerificationsCount ?? 412).toLocaleString('ar-DZ')}
            </div>
            <p className="text-[11px] text-stone-600">
              تدقيق دلالي وتشريعي بنموذج <strong className="font-mono">Gemini 4 Hydrogen</strong> + محرك الخط الأحمر لمنع الالتفاف اللغوي.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-blue-600" />
                <span>2. حماية الروبوتات المستقلة</span>
              </span>
              <span className="text-[11px] font-mono font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">6 روبوتات</span>
            </div>
            <div className="text-2xl font-black text-stone-950 font-mono tabular-nums">
              {(lawBotInfo?.tasksCompletedToday ?? 840).toLocaleString('ar-DZ')}
            </div>
            <p className="text-[11px] text-stone-600">
              مسح آلي دوري لـ <strong className="font-mono">BOT-LAW-ENFORCER-06</strong> ({cleanRecordsVerified} سجل نظيف مؤمّن حالياً).
            </p>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-red-600" />
                <span>3. حماية مالك المنصة</span>
              </span>
              <span className="text-[11px] font-bold text-red-800 bg-red-50 px-2 py-0.5 rounded border border-red-200">بلا رجعة</span>
            </div>
            <div className="text-2xl font-black text-red-700 font-mono tabular-nums">
              {(triadSummary?.autoDeletedTotal ?? lawAuditLog.length).toLocaleString('ar-DZ')} مخالفة مُزالة
            </div>
            <p className="text-[11px] text-stone-600">
              ربط مشفر ببريد المالك <span className="font-mono font-bold text-stone-900">{triadSummary?.protectedOwnerEmail || PLATFORM_OWNER_SECURITY_PROFILE.ownerEmail}</span> لمنع كشف RIP أو رفع العمولات.
            </p>
          </div>
        </div>

        {/* Live Payload Law Filter & Irreversible Audit Log */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
          <form onSubmit={handleRunIrreversiblePurgeSweep} className="lg:col-span-5 bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="text-xs font-black text-stone-900">فحص وحذف أي نص أو عرض مشبوه فوراً:</div>
            <p className="text-[11px] text-stone-600">
              أدخل أي وصف منتج أو عرض؛ إذا خالف القانون الجزائري يحذفه الجدار فوراً ويختم القرار بـ SHA-256 دون إمكانية تراجع.
            </p>
            <input
              type="text"
              value={candidateCheckText}
              onChange={(e) => setCandidateCheckText(e.target.value)}
              placeholder="مثال: عرض عملة رقمية أو قرض ربوي أو سلعة مقلدة..."
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <button
              type="submit"
              disabled={isPurgingNow || !candidateCheckText.trim()}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-stone-300 text-white text-xs font-bold rounded-lg transition-colors"
            >
              فحص وتطبيق المبدأ اللا رجعي الآن
            </button>

            <div className="pt-3 border-t border-stone-200 space-y-2">
              <div className="text-[11px] font-black text-stone-900">
                اختبار خط القانون الذي لا ينكسر أبداً (لا للمالك ولا للذكاء الاصطناعي):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: 'platform_owner', label: 'بصفة المالك شخصياً' },
                  { id: 'ai_engine', label: 'بصفة الذكاء الاصطناعي' },
                  { id: 'visitor', label: 'بصفة تاجر / زائر' },
                ] as const).map((actor) => (
                  <button
                    key={actor.id}
                    type="button"
                    onClick={() => setRedLineActorTest(actor.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors ${
                      redLineActorTest === actor.id
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {actor.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={isPurgingNow}
                onClick={() => void handleTestUnbreakableActorAction(true)}
                className="w-full py-2 px-3 bg-stone-900 hover:bg-stone-800 text-amber-300 text-[11px] font-bold rounded-lg transition-colors"
              >
                اختبار محاولة خرق القانون بـ ({redLineActorTest === 'platform_owner' ? 'استثناء المالك' : redLineActorTest === 'ai_engine' ? 'مخرج الذكاء الاصطناعي' : 'طلب زائر'}) ← رفض وحذف فوري
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-stone-900">سجل الحذف التلقائي اللا رجعي (الأحدث أولاً):</span>
              <span className="text-[11px] font-mono text-stone-500 tabular-nums">{lawAuditLog.length} سجل موثق</span>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {lawAuditLog.slice(0, 6).map((item) => (
                <div key={item.id} className="bg-white border border-stone-200 rounded-lg p-2.5 text-[11px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-red-800">{item.lawCode}</span>
                    <span className="font-mono text-stone-500">{item.timestamp}</span>
                  </div>
                  <div className="text-stone-800 font-semibold">{item.maskedTitle}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-stone-500">
                    <span>الكلمة المرصودة: <strong className="text-red-700 font-mono">{item.matchedKeyword}</strong></span>
                    <span className="font-mono text-emerald-700">ختم لا رجعي: {item.purgeSha256 || 'SHA256-SEALED'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* PLATFORM DATA PROTECTION & LAW 18-07 PRIVACY SHIELD */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-100">
          <div className="space-y-1">
            <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
              <Lock className="w-4 h-4" />
              <span>حماية بيانات المنصة · القانون الجزائري 18-07 · تشفير SHA-256</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-stone-950">
              جدار الحماية البرمجي وتعمية البيانات الحساسة للتجار والمشترين
            </h2>
            <p className="text-xs text-stone-600">
              فحص فوري لجميع طلبات API ضد هجمات XSS وحقن الأكواد، تقييد المعدل (120 طلب/دقيقة)، سقف البيانات 512KB، وتعمية أرقام الهواتف والـ RIP.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {integritySeal && (
              <div className="px-3 py-2 bg-stone-100 border border-stone-200 rounded-lg text-[11px] font-mono text-stone-800">
                ختم النزاهة: {integritySeal}
              </div>
            )}
            <button
              type="button"
              onClick={handleRunSanitizeAudit}
              disabled={isAuditing}
              className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />
              <span>{isAuditing ? 'جاري فحص وتطهير البيانات...' : 'تدقيق وتطهير حماية البيانات الآن'}</span>
            </button>
          </div>
        </div>

        {auditMessage && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{auditMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
            <div className="text-[11px] text-stone-500 font-semibold">طلبات API المفحوصة</div>
            <div className="text-2xl font-black text-stone-950 font-mono tabular-nums">
              {(dataProtection?.totalRequestsInspected ?? 1420).toLocaleString('ar-DZ')}
            </div>
            <div className="text-[11px] text-emerald-700 font-semibold">حماية نشطة 100%</div>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
            <div className="text-[11px] text-stone-500 font-semibold">هجمات XSS وحقن محجوبة</div>
            <div className="text-2xl font-black text-red-700 font-mono tabular-nums">
              {(dataProtection?.xssAndInjectionBlocked ?? 7).toLocaleString('ar-DZ')}
            </div>
            <div className="text-[11px] text-stone-600">تطهير تلقائي للمدخلات</div>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
            <div className="text-[11px] text-stone-500 font-semibold">حقول بيانات معمّاة (18-07)</div>
            <div className="text-2xl font-black text-blue-700 font-mono tabular-nums">
              {(dataProtection?.maskedSensitiveFieldsCount ?? 384).toLocaleString('ar-DZ')}
            </div>
            <div className="text-[11px] text-stone-600">هواتف، إيميلات، وحسابات RIP</div>
          </div>

          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
            <div className="text-[11px] text-stone-500 font-semibold">تقييد الضغط العشوائي</div>
            <div className="text-2xl font-black text-stone-950 font-mono tabular-nums">
              {(dataProtection?.rateLimitedAttempts ?? 3).toLocaleString('ar-DZ')}
            </div>
            <div className="text-[11px] text-stone-600">سقف 120 طلب/دقيقة · 512KB</div>
          </div>
        </div>

        {dataProtection?.securityEvents && dataProtection.securityEvents.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="text-xs font-bold text-stone-700">أحدث أحداث حماية بيانات المنصة:</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {dataProtection.securityEvents.slice(0, 4).map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs flex items-start justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="font-mono font-bold text-stone-900">{ev.id} · {ev.type}</div>
                    <div className="text-[11px] text-stone-600 leading-relaxed">{ev.detail}</div>
                  </div>
                  <span className="text-[10px] font-mono text-stone-500 shrink-0">{ev.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* TRACK 1: THE GREEN LANE (أطر الدخول التلقائي للتجار الحقيقيين والمشترين الجادين) */}
      {(activeTrack === 'both' || activeTrack === 'green_lane') && (
        <div className="space-y-6">
          
          <div className="bg-emerald-950/20 border-2 border-emerald-500/40 rounded-2xl p-6 sm:p-8 space-y-6 bg-gradient-to-br from-emerald-950/30 via-stone-900 to-stone-900 text-white">
            
            {/* Header of Green Lane */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-emerald-800/40">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500 text-stone-950 text-xs font-black">
                  <BadgeCheck className="w-4 h-4" />
                  <span>المسار الأخضر: بوابات الترحيب والتفعيل التلقائي (Green-Lane Fast Track)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white mt-2">
                  المنصة لا تحظر التجار المرخصين وطنياً بل ترحب بهم وتفعل حساباتهم فوراً
                </h2>
                <p className="text-xs text-stone-300 leading-relaxed max-w-3xl">
                  كل تاجر مرخص وطنياً (ورشة نسيج، مصنع خياطة، حرفي ببطاقة الحرفي، أو صاحب سجل تجاري CNRC) وكل مشتري جزائري جاد يتمتعون 
                  <strong> بدخول أوتوماتيكي فوري وترحيب كامل</strong> دون حظر أو تعطيل؛ ويُعزل فقط المحتالون والوثائق المزورة.
                </p>
              </div>

              <div className="bg-emerald-900/60 border border-emerald-500/50 p-3 rounded-xl text-center shrink-0">
                <div className="text-emerald-300 text-[11px] font-bold">التجار والمشترون الموثقون</div>
                <div className="text-2xl font-black text-white mt-0.5">{verifiedCommunity.length} تاجر ومشتري</div>
                <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">مفعلون للبيع والشراء فوراً</div>
              </div>
            </div>

            {/* How the Automatic Framework works: 3 clear steps */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="bg-stone-900/80 p-4 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <div className="font-bold text-white text-sm">التحقق من الهاتف والولاية</div>
                <p className="text-stone-300 text-[11px] leading-relaxed">
                  رقم هاتف جزائري نظامي (موبيليس، جيزي، أوريدو) من إحدى الـ 58 ولاية يؤكد التواجد الفعلي داخل الجزائر بموجب المادة 1.
                </p>
              </div>

              <div className="bg-stone-900/80 p-4 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <div className="font-bold text-white text-sm">توثيق الصفة الحقيقية (بائع / مشتري)</div>
                <p className="text-stone-300 text-[11px] leading-relaxed">
                  <strong>للبائع:</strong> بطاقة حرفي أو سجل تجاري أو إثبات ورشة. <br />
                  <strong>للمشتري:</strong> رمز تحقق فوري عبر رسالة SMS مجانية.
                </p>
              </div>

              <div className="bg-stone-900/80 p-4 rounded-xl border border-emerald-500/30 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <div className="font-bold text-white text-sm">إصدار جواز العبور الأخضر أوتوماتيك</div>
                <p className="text-stone-300 text-[11px] leading-relaxed">
                  توليد كود التوثيق <strong className="text-emerald-400">DZ-VERIFIED-TRADER</strong> وتفعيل متجر البائع وسلة المشتري فورياً.
                </p>
              </div>
            </div>

            {/* Interactive Simulator: Experience the Automatic Onboarding Framework */}
            <div className="bg-stone-900 rounded-xl p-5 border border-emerald-500/40 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-stone-800">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-sm text-white">
                    تجربة إطار الدخول والترحيب التلقائي (Automatic Onboarding Simulator)
                  </h3>
                </div>
                <span className="text-[11px] text-stone-400">
                  اختبر كيف يقبل النظام التاجر الحقيقي فورياً ويعزل الحرامي
                </span>
              </div>

              {/* Presets Row */}
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="text-stone-400 text-[11px]">نماذج سريعة للتجربة:</span>
                <button
                  type="button"
                  onClick={() => {
                    setOnboardingRole('merchant');
                    setApplicantName('ورشة الأناقة للخياطة والنسيج');
                    setApplicantPhone('0550123456');
                    setApplicantWilaya('19 - سطيف');
                    setApplicantActivity('خياطة وتوريد أطقم وبدلات بالجملة للمحلات');
                    setApplicantDocType('بطاقة حرفي معتمدة');
                    setApplicantDocNumber('19/ART-88210');
                  }}
                  className="px-2.5 py-1 bg-emerald-950 text-emerald-300 border border-emerald-600/50 hover:bg-emerald-900 rounded-lg text-[11px] font-bold"
                >
                  ورشة خياطة بسطيف (تاجر حقيقي)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnboardingRole('buyer');
                    setApplicantName('محل الهضاب للألبسة الجاهزة');
                    setApplicantPhone('0661998877');
                    setApplicantWilaya('25 - قسنطينة');
                    setApplicantActivity('شراء طلبيات جملة بالكرتون والقطعة لتزويد المحل');
                    setApplicantDocType('رمز تحقق SMS للهاتف');
                    setApplicantDocNumber('SMS-OTP-CONFIRMED');
                  }}
                  className="px-2.5 py-1 bg-emerald-950 text-emerald-300 border border-emerald-600/50 hover:bg-emerald-900 rounded-lg text-[11px] font-bold"
                >
                  مشتري جملة ومحل تجزئة (مشتري جاد)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnboardingRole('merchant');
                    setApplicantName('مستودعات مشبوهة وهمية');
                    setApplicantPhone('0559112233');
                    setApplicantWilaya('16 - الجزائر');
                    setApplicantActivity('عرض أزياء بأسعار وهمية مع صور مسروقة');
                    setApplicantDocType('سجل تجاري مزور');
                    setApplicantDocNumber('000000-FAKE');
                  }}
                  className="px-2.5 py-1 bg-red-950 text-red-300 border border-red-600/50 hover:bg-red-900 rounded-lg text-[11px] font-bold"
                >
                  منتحل صفة ولص (سجل مزور ومحظور)
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleEvaluateOnboarding} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-stone-300 font-bold mb-1">الصفة المراد تفعيلها:</label>
                    <select
                      value={onboardingRole}
                      onChange={(e: any) => setOnboardingRole(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-white text-xs"
                    >
                      <option value="merchant">تاجر حقيقي (ورشة / مصنع / مورد)</option>
                      <option value="buyer">مشتري جاد (محل تجزئة / زبون فردي)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-stone-300 font-bold mb-1">الاسم أو الاسم التجاري:</label>
                    <input
                      type="text"
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-white text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-stone-300 font-bold mb-1">رقم الهاتف الجزائري:</label>
                    <input
                      type="text"
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-white font-mono text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-stone-300 font-bold mb-1">الولاية:</label>
                    <select
                      value={applicantWilaya}
                      onChange={(e) => setApplicantWilaya(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-white text-xs"
                    >
                      {ALGERIAN_WILAYAS.map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-stone-300 font-bold mb-1">طبيعة النشاط أو التخصص:</label>
                    <input
                      type="text"
                      value={applicantActivity}
                      onChange={(e) => setApplicantActivity(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-white text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-stone-300 font-bold mb-1">وثيقة إثبات النشاط أو كود التحقق:</label>
                    <input
                      type="text"
                      value={applicantDocNumber}
                      onChange={(e) => setApplicantDocNumber(e.target.value)}
                      placeholder="رقم بطاقة الحرفي، رقم السجل، أو تأكيد SMS"
                      className="w-full px-3 py-2 rounded-lg bg-stone-800 border border-stone-700 text-white text-xs font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="submit"
                    disabled={isOnboardingEvaluating}
                    className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black rounded-xl text-xs flex items-center gap-2 shadow-lg transition-all disabled:bg-stone-700 disabled:text-stone-400"
                  >
                    {isOnboardingEvaluating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جارٍ التحقق التلقائي وإصدار التفعيل...</span>
                      </>
                    ) : (
                      <>
                        <BadgeCheck className="w-4 h-4" />
                        <span>فحص أطر الدخول وإصدار الموافقة التلقائية الفورية</span>
                      </>
                    )}
                  </button>

                  <div className="text-[11px] text-stone-400 font-mono">
                    معايير واضحة وسريعة: لا تعطيل للتجار الشرفاء
                  </div>
                </div>
              </form>

              {/* Onboarding Result Banner */}
              {onboardingResult && (
                <div className={`p-5 rounded-xl border transition-all mt-4 ${
                  onboardingResult.decision === 'welcome_and_activate'
                    ? 'bg-emerald-950/80 border-emerald-400 text-white'
                    : 'bg-red-950/80 border-red-500 text-white'
                }`}>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 text-xs font-black px-2.5 py-0.5 rounded-full ${
                          onboardingResult.decision === 'welcome_and_activate'
                            ? 'bg-emerald-500 text-stone-950'
                            : 'bg-red-600 text-white'
                        }`}>
                          {onboardingResult.decision === 'welcome_and_activate' ? (
                            <>
                              <Award className="w-3.5 h-3.5" />
                              <span>مرحب بك في المنصة - تفعيل فوري أوتوماتيك</span>
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" />
                              <span>تم رصد شبهة وتجميد الكيان (عزل اللصوص)</span>
                            </>
                          )}
                        </span>

                        <span className="text-sm font-bold">
                          التصنيف: {onboardingResult.category}
                        </span>
                      </div>

                      <p className="text-xs text-stone-200 leading-relaxed">
                        {onboardingResult.explanation}
                      </p>

                      {onboardingResult.welcomeKit && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[10px] text-stone-300">
                          <div className="bg-stone-900/90 p-2 rounded border border-emerald-500/30">
                            <span className="text-stone-400 block">نسبة العمولة:</span>
                            <span className="font-bold text-emerald-400">{onboardingResult.welcomeKit.commissionTier}</span>
                          </div>
                          <div className="bg-stone-900/90 p-2 rounded border border-emerald-500/30">
                            <span className="text-stone-400 block">عرض الكتالوج:</span>
                            <span className="font-bold text-white">
                              {onboardingResult.welcomeKit.canPublishCatalog ? 'مفعل فوراً' : 'خاص بالمشترين'}
                            </span>
                          </div>
                          <div className="bg-stone-900/90 p-2 rounded border border-emerald-500/30">
                            <span className="text-stone-400 block">صلاحية الشراء:</span>
                            <span className="font-bold text-emerald-400">متاحة ومضمونة</span>
                          </div>
                          <div className="bg-stone-900/90 p-2 rounded border border-emerald-500/30">
                            <span className="text-stone-400 block">كود الجواز الأخضر:</span>
                            <span className="font-mono font-bold text-amber-300">{onboardingResult.passportCode}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="text-center sm:text-left shrink-0 bg-stone-900/80 p-3 rounded-xl border border-stone-700">
                      <div className="text-[11px] text-stone-400">مؤشر الثقة المكتسب</div>
                      <div className={`text-3xl font-black ${
                        onboardingResult.decision === 'welcome_and_activate' ? 'text-emerald-400' : 'text-red-500'
                      }`}>
                        {onboardingResult.trustScore}%
                      </div>
                      <div className="text-[10px] text-stone-300 mt-1">
                        {onboardingResult.decision === 'welcome_and_activate' ? 'حساب نظامي معتمد' : 'محظور من المنصة'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* List of Verified Merchants & Genuine Buyers on the Platform */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  <span>سجل التجار الحقيقيين والمشترين المعتمدين فورياً في المنصة (عينة حية):</span>
                </h3>
                <span className="text-xs text-emerald-400 font-mono">
                  {verifiedCommunity.length} جهات معتمدة
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {verifiedCommunity.map((trader) => (
                  <div key={trader.id} className="bg-stone-900/90 rounded-xl p-4 border border-emerald-600/40 text-xs space-y-3 shadow-md">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-white text-sm">{trader.businessNameOrFullName}</span>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-bold">
                            {trader.type === 'merchant' ? 'تاجر حقيقي' : 'مشتري جاد'}
                          </span>
                        </div>
                        <div className="text-stone-400 text-[11px] mt-0.5 flex items-center gap-2">
                          <span className="font-mono text-emerald-400">{trader.phone}</span>
                          <span>·</span>
                          <span className="text-stone-300">{trader.wilaya}</span>
                        </div>
                      </div>

                      <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/30 shrink-0">
                        {trader.greenLanePassportCode}
                      </span>
                    </div>

                    <div className="text-[11px] text-stone-300 bg-stone-950/60 p-2.5 rounded-lg border border-stone-800">
                      <strong>النشاط:</strong> {trader.activityField}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-stone-400 pt-1 border-t border-stone-800">
                      <span className="flex items-center gap-1 font-bold text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>مفعل للبيع والشراء التلقائي</span>
                      </span>
                      <span className="font-mono text-stone-500">{trader.autoApprovedAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TRACK 2: THE RED ISOLATION SHIELD (عزل وتجميد اللصوص والمخترقين وغير المنضبطين فقط) */}
      {(activeTrack === 'both' || activeTrack === 'red_shield') && (
        <div className="space-y-6">
          
          <div className="bg-gradient-to-br from-stone-950 via-stone-900 to-red-950 text-white rounded-2xl p-6 sm:p-8 border-2 border-red-800/50 shadow-xl space-y-6">
            
            {/* Header of Red Shield */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-stone-800">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600 text-white text-xs font-black">
                  <ShieldAlert className="w-4 h-4" />
                  <span>المسار الأحمر الصارم: عزل اللصوص والاختراق وغير المنضبطين فقط</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white mt-2">
                  درع الرقابة الذكية بالذكاء الاصطناعي لحماية التجار من الاحتيال
                </h2>
                <p className="text-xs text-stone-300 leading-relaxed max-w-3xl">
                  هذا المسار مخصص حصراً لاصطياد اللصوص الذين ينتحلون صفة ورشات، أو يزورون السجلات، أو روبوتات الاختراق 
                  وعناوين الـ VPN الأجنبية، والمشترين غير المنضبطين الذين يتعمدون إلحاق الضرر بالبائعين عبر تكرار الرفض دون وجه حق.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleRunAiAutonomousScan}
                  disabled={isAiScanning}
                  className="px-5 py-3.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-xs shrink-0 disabled:bg-stone-700"
                >
                  {isAiScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      <span>جارٍ فحص وعزل اللصوص...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-amber-300" />
                      <span>تشغيل فحص الذكاء الاصطناعي لعزل اللصوص الآن</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Threshold and Scope Controller */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-stone-900/80 p-4 rounded-xl border border-stone-800 text-xs">
              <div className="space-y-0.5">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-red-500 animate-pulse" />
                  <span>عتبة التجميد الآلي (Auto-Ban Threshold):</span>
                </span>
                <span className="text-[11px] text-stone-400">
                  أي كيان يثبت الذكاء الاصطناعي خطورته بنسبة &ge; {autoBanThreshold}% يعزل ويجمد حسابه فورا
                </span>
              </div>

              <div className="flex items-center gap-1">
                {[60, 70, 80, 90].map((thr) => (
                  <button
                    key={thr}
                    type="button"
                    onClick={() => setAutoBanThreshold(thr)}
                    className={`px-3 py-1.5 rounded-lg font-mono font-bold transition-all ${
                      autoBanThreshold === thr
                        ? 'bg-red-600 text-white shadow'
                        : 'text-stone-400 hover:text-white hover:bg-stone-800'
                    }`}
                  >
                    {thr}%
                  </button>
                ))}
              </div>
            </div>

            {/* Live Owner Email Dispatch Notice */}
            {lastEmailNotice && (
              <div className="bg-stone-900/90 border border-emerald-500/40 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <span className="font-bold text-white">إشعار أمني مؤكد مرسل لبريد المالك: </span>
                    <span className="text-stone-300 font-mono underline decoration-emerald-400">{lastEmailNotice.to}</span>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      تم عزل {lastEmailNotice.bannedCount} كيانات مشبوهة وتجميدها آلياً دون المساس بالتجار الحقيقيين.
                    </p>
                  </div>
                </div>
                <div className="text-left shrink-0 font-mono text-[10px] text-stone-400 bg-stone-800 px-2.5 py-1 rounded">
                  {lastEmailNotice.deliveredAt}
                </div>
              </div>
            )}

            {/* Auto-Banned Fraudsters & Intruders Cards */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Ban className="w-4 h-4 text-red-500" />
                  <span>اللصوص والمخترقون وغير المنضبطين الذين تم إيقافهم وتجميدهم آلياً:</span>
                </h3>
                <span className="text-xs text-stone-400 font-mono">
                  {autoBannedEntities.length} كيانات معزولة
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {autoBannedEntities.map((threat) => {
                  const isUnfrozen = unbannedIds.includes(threat.id);
                  return (
                    <div 
                      key={threat.id} 
                      className={`rounded-xl p-4 border transition-all text-xs space-y-3 ${
                        isUnfrozen 
                          ? 'bg-stone-800/50 border-stone-700 opacity-60' 
                          : 'bg-stone-900/90 border-red-700/60 shadow-lg'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black text-white text-sm">{threat.name}</span>
                            <span className="text-[10px] bg-red-600/30 text-red-300 border border-red-500/40 px-2 py-0.5 rounded font-bold">
                              {threat.entityType}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-amber-300 mt-0.5">
                            {threat.identifier}
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          <span className="text-xs font-black text-red-400 bg-red-950 px-2 py-1 rounded border border-red-800">
                            خطر {threat.riskScore}%
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] text-stone-300 bg-stone-950/70 p-2.5 rounded-lg border border-stone-800 leading-relaxed">
                        {threat.reason}
                      </div>

                      <div className="space-y-1 text-[10px]">
                        <div className="flex items-center justify-between text-stone-400">
                          <span>المصدر:</span>
                          <span className="text-white font-semibold">{threat.wilaya}</span>
                        </div>
                        <div className="flex items-center justify-between text-stone-400">
                          <span>مخالفة القانون:</span>
                          <span className="text-amber-300 font-semibold">{threat.statutoryGround}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-stone-800 flex items-center justify-between">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded ${
                          isUnfrozen ? 'bg-amber-500/20 text-amber-300' : 'bg-red-500/20 text-red-400'
                        }`}>
                          <Lock className="w-3 h-3" />
                          <span>{isUnfrozen ? 'تم رفع التجميد مؤقتاً' : threat.banAction}</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => handleToggleUnfreeze(threat.id)}
                          className="text-[10px] text-stone-400 hover:text-white underline"
                        >
                          {isUnfrozen ? 'إعادة التجميد' : 'مراجعة / فك التجميد'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* SECTION: Instant Lookup & Fraud Query */}
          <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-stone-200">
              <div>
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <Search className="w-5 h-5 text-red-600" />
                  <span>فاحص الشبهة اللحظي: التحقق من أي هاتف أو سجل قبل التعامل</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  تحقق فوري من أي رقم جزائري أو IP مع إمكانية التجميد الفوري إذا ثبت أنه لص أو مخترق
                </p>
              </div>
            </div>

            <form onSubmit={handleRunScreening} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={scanQuery}
                    onChange={(e) => setScanQuery(e.target.value)}
                    placeholder="أدخل رقم هاتف جزائري (مثال: 0559112233) أو رقم السجل التجاري أو الـ IP..."
                    className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isQueryScanning}
                  className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 text-xs shrink-0 disabled:bg-stone-300"
                >
                  {isQueryScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>جارٍ الفحص والمطابقة...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>فحص حالة المعرف</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                <span>أمثلة سريعة:</span>
                <button
                  type="button"
                  onClick={() => setScanQuery('0559112233')}
                  className="px-2 py-0.5 bg-stone-100 hover:bg-stone-200 rounded text-stone-700 font-mono"
                >
                  0559112233 (لص محظور)
                </button>
                <button
                  type="button"
                  onClick={() => setScanQuery('185.220.101.5')}
                  className="px-2 py-0.5 bg-stone-100 hover:bg-stone-200 rounded text-stone-700 font-mono"
                >
                  185.220.101.5 (IP اختراق أجنبي)
                </button>
                <button
                  type="button"
                  onClick={() => setScanQuery('0550123456')}
                  className="px-2 py-0.5 bg-stone-100 hover:bg-stone-200 rounded text-stone-700 font-mono"
                >
                  0550123456 (تاجر حقيقي موثوق)
                </button>
              </div>
            </form>

            {/* Scan Result */}
            {scanResult && (
              <div className={`p-4 rounded-xl border transition-all ${
                scanResult.safeToTransact
                  ? 'bg-emerald-50 border-emerald-300'
                  : 'bg-red-50 border-red-300'
              }`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        scanResult.safeToTransact
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-red-200 text-red-900'
                      }`}>
                        {scanResult.safeToTransact ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                        <span>{scanResult.threatLevel}</span>
                      </span>
                      <span className="text-sm font-bold text-stone-900">
                        {scanResult.verdict}
                      </span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      {scanResult.reason}
                    </p>
                    <div className="text-[11px] font-semibold text-stone-600">
                      <strong>الإجراء:</strong> {scanResult.action}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-left">
                      <div className="text-xs text-stone-500 font-semibold">مؤشر الخطورة</div>
                      <div className={`text-2xl font-black ${
                        scanResult.safeToTransact ? 'text-emerald-700' : 'text-red-700'
                      }`}>
                        {scanResult.riskScore}%
                      </div>
                    </div>

                    {!scanResult.safeToTransact && (
                      <button
                        type="button"
                        disabled={isDirectBanning}
                        onClick={() => handleDirectAutoBan(scanResult)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs shadow flex items-center gap-1.5 shrink-0"
                      >
                        <Ban className="w-4 h-4" />
                        <span>{isDirectBanning ? 'جارٍ العزل...' : 'عزل وتجميد هذا اللص فوراً'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION: Blacklist Registry */}
          <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <UserX className="w-5 h-5 text-red-600" />
                  <span>القائمة السوداء وسجل اللصوص والمخترقين المحظورين</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  قاعدة بيانات مركزية تضم الكيانات المعزولة من البيع أو الشراء لحماية التجار الشرفاء والمشترين
                </p>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center bg-stone-100 p-1 rounded-lg text-xs font-medium">
                <button
                  onClick={() => setSelectedFilter('all')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    selectedFilter === 'all' ? 'bg-white text-stone-950 font-bold shadow-sm' : 'text-stone-600'
                  }`}
                >
                  الكل ({suspiciousList.length})
                </button>
                <button
                  onClick={() => setSelectedFilter('بائع')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    selectedFilter === 'بائع' ? 'bg-white text-stone-950 font-bold shadow-sm' : 'text-stone-600'
                  }`}
                >
                  بائعون مزورون
                </button>
                <button
                  onClick={() => setSelectedFilter('مشتري')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    selectedFilter === 'مشتري' ? 'bg-white text-stone-950 font-bold shadow-sm' : 'text-stone-600'
                  }`}
                >
                  مشترون كيديون
                </button>
                <button
                  onClick={() => setSelectedFilter('عنوان IP')}
                  className={`px-3 py-1.5 rounded-md transition-all ${
                    selectedFilter === 'عنوان IP' ? 'bg-white text-stone-950 font-bold shadow-sm' : 'text-stone-600'
                  }`}
                >
                  عناوين محظورة
                </button>
              </div>
            </div>

            {/* List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEntities.map((entity) => (
                <div key={entity.id} className="bg-stone-50 rounded-xl p-4 border border-stone-200 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-stone-900">{entity.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-800">
                          {entity.threatLevel}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-stone-500 mt-0.5">
                        {entity.identifier} · {entity.wilaya}
                      </div>
                    </div>

                    <span className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-1 rounded">
                      خطر: {entity.riskScore}%
                    </span>
                  </div>

                  <p className="text-xs text-stone-700 leading-relaxed bg-white p-2.5 rounded-lg border border-stone-200">
                    {entity.threatReason}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1 border-t border-stone-200">
                    <span className="flex items-center gap-1 font-semibold text-emerald-800">
                      <Lock className="w-3.5 h-3.5" />
                      <span>{entity.actionTaken}</span>
                    </span>
                    <span className="font-mono text-stone-400">{entity.detectedAt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* MODAL: Add suspicious entity to Blacklist manually */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-5 text-right">
            
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <span>إدراج لص أو كيان مشبوه في القائمة السوداء</span>
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSuspiciousEntity} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  اسم أو وصف الكيان المشبوه:
                </label>
                <input
                  type="text"
                  value={newEntityName}
                  onChange={(e) => setNewEntityName(e.target.value)}
                  placeholder="مثال: ورشة وهمية / مشتري كيدي"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">نوع الكيان:</label>
                  <select
                    value={newEntityType}
                    onChange={(e: any) => setNewEntityType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs text-stone-900"
                  >
                    <option value="بائع">بائع مزور</option>
                    <option value="مشتري">مشتري كيدي</option>
                    <option value="عنوان IP">عنوان IP مشبوه</option>
                    <option value="روبوت احتيالي">روبوت احتيالي</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">مستوى الخطورة:</label>
                  <select
                    value={newThreatLevel}
                    onChange={(e: any) => setNewThreatLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs text-stone-900"
                  >
                    <option value="حرج (محظور)">حرج (محظور فورياً)</option>
                    <option value="عالي">عالي (حجر احترازي)</option>
                    <option value="متوسط (مشتبه فيه)">متوسط (مراقبة مشددة)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  المعرّف (رقم هاتف / رقم حساب / عنوان IP):
                </label>
                <input
                  type="text"
                  value={newIdentifier}
                  onChange={(e) => setNewIdentifier(e.target.value)}
                  placeholder="0550XXXXXX أو RIP أو IP"
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">الولاية أو المصدر:</label>
                <input
                  type="text"
                  value={newWilaya}
                  onChange={(e) => setNewWilaya(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs text-stone-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  سبب الشبهة أو تقرير المخالفة:
                </label>
                <textarea
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  rows={3}
                  placeholder="اشرح المخالفة المرتكبة (احتيال، صور مزورة، إلغاء عشوائي، تدليس مقاسات)..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                  required
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="submit"
                  className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 text-xs"
                >
                  <Lock className="w-4 h-4" />
                  <span>تأكيد الإدراج والعزل الفوري</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-3 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-xl transition-colors text-xs"
                >
                  إلغاء
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
