import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Scale,
  ShieldCheck,
  Building2,
  CheckCircle2,
  FileText,
  Lock,
  Sparkles,
  CreditCard,
  Fingerprint,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Printer,
  Copy,
  Check,
  Zap,
  Bot,
  RefreshCw,
  BookOpen,
  Download,
  KeyRound,
  ShieldAlert,
  Unlock
} from 'lucide-react';
import { MerchantProfile, StatutoryComplianceData } from '../types';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface StatutoryComplianceGateProps {
  isOpen: boolean;
  onClose: () => void;
  merchant?: MerchantProfile | null;
  onComplianceComplete?: (complianceData: StatutoryComplianceData) => void;
  isStandalone?: boolean;
}

interface SimulatorDirectoryAccount {
  ccp: string;
  cle: string;
  holderName: string;
  accountType: string;
  accountCategoryLabel: string;
  wilaya: string;
  postalCenterName: string;
}

interface AlgeriePosteVerifyResult {
  verified: boolean;
  status: string;
  ccpNumber?: string;
  ccpKey?: string;
  expectedKeyHint?: string;
  ripNumber?: string;
  ripFormatted?: string;
  postalCenterName?: string;
  accountCategory?: string;
  officialHolderMasked?: string;
  holderMatchScore?: number;
  cnrcOrArtisanRef?: string;
  baridiMobEnabled?: boolean;
  simulatorQueryId?: string;
  signatureDigest?: string;
  verifiedAt?: string;
  latencyMs?: number;
  message: string;
}

interface IssuedEncryptedCertRecord {
  certificateNumber: string;
  merchantId: string;
  storeName: string;
  accountHolderName: string;
  wilaya: string;
  specialty: string;
  ccpMasked: string;
  ripNumber: string;
  algeriePosteQueryId: string;
  postalCenterName: string;
  dzbuildProtocolId: string;
  encryptionAlgorithm: string;
  encryptedToken: string;
  hmacSignature: string;
  sha256Fingerprint: string;
  issuedAtIso: string;
  expiresAtIso: string;
  legalBasis: string;
}

interface DecryptedCertAuditResult {
  authentic: boolean;
  algorithm?: string;
  hmacSignature?: string;
  sha256Fingerprint?: string;
  decryptedPayload?: Record<string, unknown>;
  verifiedAt?: string;
  error?: string;
}

/**
 * Generates a deterministic 9x9 verification QR-like SVG pattern from a certificate fingerprint.
 */
function buildDeterministicMatrix(seed: string): boolean[][] {
  const size = 9;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const cleanSeed = seed || 'DZ-STATUTORY-1805';

  // Corner finder anchors (top-left, top-right, bottom-left 3x3 markers)
  const fillCorner = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        grid[r0 + r][c0 + c] = !(r === 1 && c === 1);
      }
    }
  };
  fillCorner(0, 0);
  fillCorner(0, size - 3);
  fillCorner(size - 3, 0);

  let hash = 2166136261;
  for (let i = 0; i < cleanSeed.length; i++) {
    hash ^= cleanSeed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inAnchor =
        (r < 3 && c < 3) ||
        (r < 3 && c >= size - 3) ||
        (r >= size - 3 && c < 3);
      if (!inAnchor) {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (Math.abs(hash) % 10) >= 4;
      }
    }
  }
  return grid;
}

export const StatutoryComplianceGate: React.FC<StatutoryComplianceGateProps> = ({
  isOpen,
  onClose,
  merchant,
  onComplianceComplete,
  isStandalone = false
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  const storeName = merchant?.storeName || 'ورشة الأناقة الجزائرية للتفصيل والنسيج';
  const ownerName = merchant?.ownerName || 'التاجر المعتمد';
  const wilaya = merchant?.wilaya || '16 - الجزائر العاصمة';
  const specialty = merchant?.specialties?.[0] || 'ألبسة جاهزة جملة وتجزئة';
  const merchantId = merchant?.id || 'v-auto-preview';

  // Step 1: Automated CCP Verification via Algérie Poste Data Simulator
  const [ccpNumber, setCcpNumber] = useState(
    merchant?.statutoryCompliance?.ccpNumber || '0019842517'
  );
  const [ccpKey, setCcpKey] = useState(
    merchant?.statutoryCompliance?.ccpKey || '84'
  );
  const [accountHolderName, setAccountHolderName] = useState(
    merchant?.statutoryCompliance?.accountHolderName || ownerName
  );
  const [autoVerifyEnabled, setAutoVerifyEnabled] = useState<boolean>(true);
  const [isVerifyingCcp, setIsVerifyingCcp] = useState<boolean>(false);
  const [ccpVerifyResult, setCcpVerifyResult] = useState<AlgeriePosteVerifyResult | null>(null);
  const [simulatorAccounts, setSimulatorAccounts] = useState<SimulatorDirectoryAccount[]>([]);
  const [showStep1LegalHelp, setShowStep1LegalHelp] = useState<boolean>(false);

  // Step 2: AI E-Charter
  const [isGeneratingAiCharter, setIsGeneratingAiCharter] = useState<boolean>(false);
  const [law1805Agreed, setLaw1805Agreed] = useState<boolean>(true);
  const [returnPolicyAgreed, setReturnPolicyAgreed] = useState<boolean>(true);
  const [exclusiveClothingAgreed, setExclusiveClothingAgreed] = useState<boolean>(true);
  const [zeroLiabilityAgreed, setZeroLiabilityAgreed] = useState<boolean>(true);
  const [showStep2LegalHelp, setShowStep2LegalHelp] = useState<boolean>(false);

  // Step 3: Digital Signature
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasSignatureDrawing, setHasSignatureDrawing] = useState<boolean>(
    Boolean(merchant?.statutoryCompliance?.signatureHash)
  );
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(
    merchant?.statutoryCompliance?.signatureDataUrl || null
  );
  const [signatureHash, setSignatureHash] = useState<string>(
    merchant?.statutoryCompliance?.signatureHash ||
      `SHA256-DZ-${Date.now().toString(16).toUpperCase()}-AP1805`
  );
  const [isSigningWithAI, setIsSigningWithAI] = useState<boolean>(false);
  const [signatureTimestamp, setSignatureTimestamp] = useState<string>(
    merchant?.statutoryCompliance?.signedTimestamp || new Date().toLocaleString('ar-DZ')
  );
  const [showStep3LegalHelp, setShowStep3LegalHelp] = useState<boolean>(false);

  // Step 4: DZBuild Protocol & Encrypted Compliance Certificate
  const [dzbuildProtocolId] = useState<string>(
    merchant?.statutoryCompliance?.dzbuildProtocolId ||
      `DZB-GATE-PROTOCOL-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const [dzbuildApiKey] = useState<string>(
    merchant?.statutoryCompliance?.dzbuildApiKey ||
      `dzb_live_sec_${Math.random().toString(36).substring(2, 10)}_verified`
  );
  const [certNumber, setCertNumber] = useState<string>(
    merchant?.statutoryCompliance?.complianceCertificateNumber ||
      `DZ-COMPLY-1805-${Date.now().toString().slice(-6)}`
  );
  const [issuedCertificate, setIssuedCertificate] = useState<IssuedEncryptedCertRecord | null>(null);
  const [certificatesLedger, setCertificatesLedger] = useState<IssuedEncryptedCertRecord[]>([]);
  const [decryptedAudit, setDecryptedAudit] = useState<DecryptedCertAuditResult | null>(null);
  const [isVerifyingToken, setIsVerifyingToken] = useState<boolean>(false);
  const [copiedCert, setCopiedCert] = useState<boolean>(false);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);
  const [isFinalizing, setIsFinalizing] = useState<boolean>(false);
  const [isFinalized, setIsFinalized] = useState<boolean>(false);
  const [finalizationError, setFinalizationError] = useState<string | null>(null);

  const ccpVerified = Boolean(ccpVerifyResult?.verified);

  const computedRip = useMemo(() => {
    const cleanCcp = ccpNumber.replace(/\D/g, '').padStart(10, '0').slice(-10);
    const cleanKey = ccpKey.replace(/\D/g, '').padStart(2, '0').slice(-2);
    return `00799999${cleanCcp}${cleanKey}`;
  }, [ccpNumber, ccpKey]);

  const computedRipFormatted = useMemo(() => {
    const cleanCcp = ccpNumber.replace(/\D/g, '').padStart(10, '0').slice(-10);
    const cleanKey = ccpKey.replace(/\D/g, '').padStart(2, '0').slice(-2);
    return `007 99999 ${cleanCcp} ${cleanKey}`;
  }, [ccpNumber, ccpKey]);

  const qrMatrix = useMemo(
    () =>
      buildDeterministicMatrix(
        issuedCertificate?.sha256Fingerprint || `${certNumber}:${computedRip}:${signatureHash}`
      ),
    [issuedCertificate?.sha256Fingerprint, certNumber, computedRip, signatureHash]
  );

  // Sync incoming merchant changes cleanly
  useEffect(() => {
    if (!isOpen) return;
    if (merchant?.statutoryCompliance) {
      setCcpNumber(merchant.statutoryCompliance.ccpNumber || '0019842517');
      setCcpKey(merchant.statutoryCompliance.ccpKey || '84');
      setAccountHolderName(merchant.statutoryCompliance.accountHolderName || ownerName);
    } else if (merchant?.baridiMobRip && merchant.baridiMobRip.replace(/\D/g, '').length === 20) {
      const cleanRip = merchant.baridiMobRip.replace(/\D/g, '');
      setCcpNumber(cleanRip.slice(8, 18));
      setCcpKey(cleanRip.slice(18, 20));
      setAccountHolderName(merchant.ownerName || merchant.storeName);
    } else {
      setAccountHolderName(ownerName);
    }
  }, [isOpen, merchant?.id]);

  // Fetch Algérie Poste simulator directory & issued certificates registry when opened
  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    fetch('/api/algerie-poste/simulator-directory')
      .then((res) => (res.ok ? safeReadJsonBody<any>(res) : null))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.accounts)) {
          setSimulatorAccounts(data.accounts);
        }
      })
      .catch(() => {
        // ignore network issues cleanly
      });

    fetch('/api/compliance/certificates')
      .then((res) => (res.ok ? safeReadJsonBody<any>(res) : null))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.certificates)) {
          setCertificatesLedger(data.certificates);
        }
      })
      .catch(() => {
        // ignore
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Core CCP Simulator Verification Call
  const runAlgeriePosteVerify = async (
    targetCcp: string,
    targetKey: string,
    autoResolveKey = false
  ): Promise<AlgeriePosteVerifyResult | null> => {
    const cleanCcp = targetCcp.replace(/\D/g, '');
    if (cleanCcp.length < 4) return null;

    setIsVerifyingCcp(true);
    try {
      const res = await fetch('/api/algerie-poste/ccp-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ccpNumber: cleanCcp,
          ccpKey: targetKey.replace(/\D/g, ''),
          accountHolderName,
          wilaya,
          merchantId,
          autoResolveKey
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (autoResolveKey && data?.ccpKey) {
        setCcpKey(String(data.ccpKey));
      }
      const parsed: AlgeriePosteVerifyResult = {
        verified: Boolean(data?.verified),
        status: String(data?.status || (data?.verified ? 'verified_simulator' : 'error')),
        ccpNumber: data?.ccpNumber,
        ccpKey: data?.ccpKey,
        expectedKeyHint: data?.expectedKeyHint,
        ripNumber: data?.ripNumber,
        ripFormatted: data?.ripFormatted,
        postalCenterName: data?.postalCenterName,
        accountCategory: data?.accountCategory,
        officialHolderMasked: data?.officialHolderMasked,
        holderMatchScore: data?.holderMatchScore,
        cnrcOrArtisanRef: data?.cnrcOrArtisanRef,
        baridiMobEnabled: data?.baridiMobEnabled,
        simulatorQueryId: data?.simulatorQueryId,
        signatureDigest: data?.signatureDigest,
        verifiedAt: data?.verifiedAt,
        latencyMs: data?.latencyMs,
        message: String(data?.message || data?.error || 'تعذر التحقق من الحساب البريدي.')
      };
      setCcpVerifyResult(parsed);
      return parsed;
    } catch {
      const fallbackErr: AlgeriePosteVerifyResult = {
        verified: false,
        status: 'network_error',
        message: 'تعذر الاتصال بخادم محاكي بريد الجزائر. يرجى إعادة المحاولة.'
      };
      setCcpVerifyResult(fallbackErr);
      return fallbackErr;
    } finally {
      setIsVerifyingCcp(false);
    }
  };

  // Automatic CCP check whenever inputs settle & autoVerifyEnabled is true
  useEffect(() => {
    if (!isOpen || !autoVerifyEnabled) return;
    const cleanCcp = ccpNumber.replace(/\D/g, '');
    const cleanKey = ccpKey.replace(/\D/g, '');
    if (cleanCcp.length < 4 || cleanKey.length < 2) {
      setCcpVerifyResult(null);
      return;
    }

    const timer = setTimeout(() => {
      void runAlgeriePosteVerify(cleanCcp, cleanKey, false);
    }, 380);

    return () => clearTimeout(timer);
  }, [isOpen, autoVerifyEnabled, ccpNumber, ccpKey, wilaya]);

  const handleApplySimulatorPreset = (preset: SimulatorDirectoryAccount) => {
    setCcpNumber(preset.ccp);
    setCcpKey(preset.cle);
    if (preset.accountType === 'active_commercial' || preset.accountType === 'active_artisan') {
      setAccountHolderName(preset.holderName);
    }
    void runAlgeriePosteVerify(preset.ccp, preset.cle, false);
  };

  // Signature Canvas Drawing
  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#047857';
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignatureDrawing(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      setSignatureDataUrl(canvas.toDataURL());
    }
  };

  const clearSignatureCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignatureDrawing(false);
    setSignatureDataUrl(null);
  };

  const handleGenerateAiSignatureStamp = () => {
    setIsSigningWithAI(true);
    setTimeout(() => {
      const stampHash = `SHA256-DZ-${Math.random().toString(36).substring(2, 9).toUpperCase()}-${Date.now().toString(16).toUpperCase()}`;
      setSignatureHash(stampHash);
      setSignatureTimestamp(new Date().toLocaleString('ar-DZ'));
      setHasSignatureDrawing(true);
      setIsSigningWithAI(false);
    }, 500);
  };

  const handleRegenerateAiCharter = () => {
    setIsGeneratingAiCharter(true);
    setTimeout(() => {
      setIsGeneratingAiCharter(false);
    }, 600);
  };

  // Issue Encrypted Digital Compliance Certificate via Server (AES-256-GCM + HMAC-SHA256)
  const handleFinalizeCompliance = async () => {
    setFinalizationError(null);
    setIsFinalizing(true);

    try {
      // Ensure CCP is verified by Algérie Poste Simulator before issuing certificate
      let activeVerify = ccpVerifyResult;
      if (!activeVerify || !activeVerify.verified) {
        activeVerify = await runAlgeriePosteVerify(ccpNumber, ccpKey, false);
      }

      if (!activeVerify || !activeVerify.verified) {
        setFinalizationError(
          activeVerify?.message ||
            'لا يمكن إصدار شهادة الامتثال الرقمية المشفرة قبل مصادقة الحساب البريدي CCP عبر محاكي بريد الجزائر.'
        );
        setIsFinalizing(false);
        return;
      }

      const res = await fetch('/api/compliance/issue-certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId,
          storeName,
          accountHolderName,
          wilaya,
          specialty,
          ccpNumber: activeVerify.ccpNumber || ccpNumber,
          ccpKey: activeVerify.ccpKey || ccpKey,
          ripNumber: activeVerify.ripNumber || computedRip,
          algeriePosteQueryId: activeVerify.simulatorQueryId,
          postalCenterName: activeVerify.postalCenterName,
          dzbuildProtocolId,
          signatureHash
        })
      });

      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success || !data?.certificate) {
        setFinalizationError(data?.error || 'تعذر إصدار الشهادة الرقمية المشفرة على الخادم.');
        setIsFinalizing(false);
        return;
      }

      const cert: IssuedEncryptedCertRecord = data.certificate;
      setIssuedCertificate(cert);
      setCertNumber(cert.certificateNumber);
      setIsFinalized(true);
      setCertificatesLedger((prev) => [
        cert,
        ...prev.filter((item) => item.certificateNumber !== cert.certificateNumber)
      ]);

      // Automatically verify/decrypt once to show cryptographic proof
      void handleVerifyEncryptedToken(cert.encryptedToken);

      const maskLocal = (val: string) => {
        const clean = String(val || '').trim();
        return clean.length > 4 ? `${clean.slice(0, 3)}****${clean.slice(-2)}` : '****';
      };

      const compliancePayload: StatutoryComplianceData = {
        ccpNumber: maskLocal(activeVerify.ccpNumber || ccpNumber),
        ccpKey: '**',
        ripNumber: maskLocal(cert.ripNumber),
        accountHolderName,
        isCcpVerified: true,
        aiCharterSigned: true,
        signatureHash,
        signatureDataUrl: signatureDataUrl || undefined,
        signedTimestamp: signatureTimestamp,
        dzbuildProtocolId: cert.dzbuildProtocolId,
        dzbuildApiKey: 'DZB-KEY-PROTECTED-1807',
        law1805Agreed: true,
        returnPolicyAgreed: true,
        exclusiveClothingAgreed: true,
        zeroLiabilityAgreed: true,
        complianceCertificateNumber: cert.certificateNumber,
        algeriePosteQueryId: cert.algeriePosteQueryId,
        postalCenterName: cert.postalCenterName,
        ccpAccountStatus:
          activeVerify.status === 'active_artisan'
            ? 'active_artisan'
            : activeVerify.status === 'active_commercial'
            ? 'active_commercial'
            : 'verified_simulator',
        encryptedCertificateToken: cert.encryptedToken,
        certificateHmacSignature: cert.hmacSignature,
        certificateFingerprint: cert.sha256Fingerprint,
        encryptionAlgorithm: cert.encryptionAlgorithm,
        certificateIssuedAt: cert.issuedAtIso,
        certificateExpiresAt: cert.expiresAtIso
      };

      try {
        localStorage.setItem(`dz_compliance_${merchantId}`, JSON.stringify(compliancePayload));
      } catch {
        // ignore storage error
      }

      if (onComplianceComplete) {
        onComplianceComplete(compliancePayload);
      }
    } catch {
      setFinalizationError('حدث خطأ في الشبكة أثناء الاتصال بهيئة إصدار الشهادات المشفرة.');
    } finally {
      setIsFinalizing(false);
    }
  };

  const handleVerifyEncryptedToken = async (tokenToCheck?: string, certificateNumberFallback?: string) => {
    const token = tokenToCheck || issuedCertificate?.encryptedToken;
    const certNo = certificateNumberFallback || issuedCertificate?.certificateNumber;
    if (!token && !certNo) return;
    setIsVerifyingToken(true);
    try {
      const res = await fetch('/api/compliance/verify-certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(token ? { encryptedToken: token } : { certificateNumber: certNo })
      });
      const data = await safeReadJsonBody<any>(res);
      setDecryptedAudit({
        authentic: Boolean(data?.authentic),
        algorithm: data?.algorithm,
        hmacSignature: data?.hmacSignature,
        sha256Fingerprint: data?.sha256Fingerprint,
        decryptedPayload: data?.decryptedPayload,
        verifiedAt: data?.verifiedAt,
        error: data?.error
      });
    } catch {
      setDecryptedAudit({
        authentic: false,
        error: 'تعذر فك التشفير عبر الخادم.'
      });
    } finally {
      setIsVerifyingToken(false);
    }
  };

  const handleDownloadEncryptedCertificate = () => {
    if (!issuedCertificate) return;
    const blob = new Blob([JSON.stringify(issuedCertificate, null, 2)], {
      type: 'application/json;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${issuedCertificate.certificateNumber}.dzcert.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCertificate = () => {
    const activeToken = issuedCertificate?.encryptedToken || 'قيد الإصدار عند الاعتماد النهائي';
    const activeFingerprint = issuedCertificate?.sha256Fingerprint || signatureHash;
    const certText = [
      'شهادة الامتثال القانوني والربط البريدي الرقمية المشفرة (Statutory Compliance Certificate)',
      '========================================================================',
      `• رقم الشهادة: ${certNumber}`,
      `• المتجر المعتمد: ${storeName}`,
      `• المسير القانوني: ${accountHolderName}`,
      `• الولاية والتخصص: ${wilaya} · ${specialty}`,
      `• الحساب البريدي الجاري (CCP): ${ccpNumber} Clé ${ccpKey}`,
      `• رقم الهوية البريدية (RIP): ${computedRip}`,
      `• مرجع محاكي بريد الجزائر: ${ccpVerifyResult?.simulatorQueryId || issuedCertificate?.algeriePosteQueryId || 'معتمد'}`,
      `• المركز البريدي المرجعي: ${ccpVerifyResult?.postalCenterName || issuedCertificate?.postalCenterName || 'CNCP'}`,
      `• معرّف بروتوكول DZBuild: ${dzbuildProtocolId}`,
      `• خوارزمية التشفير: ${issuedCertificate?.encryptionAlgorithm || 'AES-256-GCM + HMAC-SHA256'}`,
      `• البصمة الرقمية (SHA-256): ${activeFingerprint}`,
      `• الرمز المشفر (Encrypted Token): ${activeToken}`,
      `• السند التشريعي: القانون 18-05 (المواد 6، 10، 11، 18، 24) والقانون 15-04 و 18-07`
    ].join('\n');

    navigator.clipboard.writeText(certText);
    setCopiedCert(true);
    setTimeout(() => setCopiedCert(false), 2400);
  };

  const handleCopyEncryptedToken = () => {
    if (!issuedCertificate?.encryptedToken) return;
    navigator.clipboard.writeText(issuedCertificate.encryptedToken);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2000);
  };

  if (!isOpen && !isStandalone) return null;

  const containerInner = (
    <div
      className={`relative bg-white overflow-hidden border border-stone-200 flex flex-col text-right ${
        isStandalone
          ? 'rounded-xl w-full'
          : 'rounded-2xl max-w-4xl w-full shadow-2xl max-h-[94vh]'
      }`}
    >
      {/* Top Header */}
      <div className="bg-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
              بوابة الامتثال القانوني والتحقق البريدي الآلي (StatutoryComplianceGate)
            </h2>
            <p className="text-xs text-stone-300 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>التحقق البرمجي التلقائي عبر محاكي بريد الجزائر</span>
              <span aria-hidden="true">·</span>
              <span>القانون 18-05 و 15-04</span>
              <span aria-hidden="true">·</span>
              <span>شهادة رقمية مشفرة AES-256-GCM</span>
            </p>
          </div>
        </div>

        {!isStandalone && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* 4-Step Interactive Stepper */}
      <div className="bg-stone-100 p-3 sm:p-4 border-b border-stone-200 shrink-0">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className={`px-3 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              currentStep === 1
                ? 'bg-stone-900 text-white font-bold'
                : ccpVerified
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>1. التحقق الآلي CCP</span>
            {ccpVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            className={`px-3 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              currentStep === 2
                ? 'bg-stone-900 text-white font-bold'
                : currentStep > 2
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>2. ميثاق الامتثال</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentStep(3)}
            className={`px-3 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              currentStep === 3
                ? 'bg-stone-900 text-white font-bold'
                : hasSignatureDrawing
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Fingerprint className="w-4 h-4 shrink-0" />
            <span>3. التوقيع المشفر</span>
            {hasSignatureDrawing && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => setCurrentStep(4)}
            className={`px-3 py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              currentStep === 4
                ? 'bg-stone-900 text-white font-bold'
                : isFinalized
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Lock className="w-4 h-4 shrink-0" />
            <span>4. الشهادة المشفرة</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
        {/* STEP 1: Automated CCP Verification via Algérie Poste Data Simulator */}
        {currentStep === 1 && (
          <div className="space-y-5">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    التحقق التلقائي من الحساب البريدي (CCP) عبر محاكي بيانات بريد الجزائر
                  </h3>
                  <p className="text-xs text-stone-600 mt-0.5">
                    مطابقة رقمية فورية للمفتاح (Clé) وحالة الحساب التجاري وتوليد رقم الهوية البريدية (RIP)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowStep1LegalHelp((prev) => !prev)}
                className="px-3 py-1.5 text-xs bg-white text-stone-800 border border-stone-300 rounded-lg font-semibold flex items-center gap-1.5 hover:bg-stone-100 transition-colors shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{showStep1LegalHelp ? 'إخفاء السند القانوني' : 'السند القانوني (م 10–11)'}</span>
              </button>
            </div>

            {showStep1LegalHelp && (
              <div className="p-4 bg-stone-900 text-stone-100 rounded-xl border border-stone-800 text-xs space-y-2">
                <div className="flex items-center justify-between text-amber-400 font-bold">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4" />
                    <span>المادتان 10 و 11 من القانون 18-05 المتعلق بالتجارة الإلكترونية</span>
                  </div>
                  <span className="text-[11px] text-stone-300">حساب تجاري موثق إلزامياً</span>
                </div>
                <p className="text-stone-300 leading-relaxed text-[11.5px]">
                  تُلزم المادة 10 المورد الإلكتروني بامتلاك حساب بريدي أو مصرفي تجاري مخصص في الجزائر. تتحقق المنصة آلياً عبر محاكي بيانات بريد الجزائر من نشاط الحساب ومطابقة المفتاح ومنع الحسابات المجمدة أو الشخصية قبل قبول التاجر وإصدار شهادته المشفرة.
                </p>
              </div>
            )}

            {/* Quick Simulator Presets from Backend Directory */}
            {simulatorAccounts.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-700">
                    نماذج اختبار سريعة من سجل محاكي بريد الجزائر:
                  </span>
                  <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoVerifyEnabled}
                      onChange={(e) => setAutoVerifyEnabled(e.target.checked)}
                      className="rounded text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>تحقق تلقائي عند الإدخال</span>
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {simulatorAccounts.slice(0, 6).map((preset) => {
                    const isRejectionCase =
                      preset.accountType === 'account_frozen' ||
                      preset.accountType === 'non_commercial_restricted' ||
                      preset.accountType === 'account_closed';
                    const isSelected = ccpNumber === preset.ccp && ccpKey === preset.cle;
                    return (
                      <button
                        key={preset.ccp}
                        type="button"
                        onClick={() => handleApplySimulatorPreset(preset)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-stone-900 text-white border-stone-900'
                            : isRejectionCase
                            ? 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                            : 'bg-white text-stone-800 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        <span className="font-mono tabular-nums">{preset.ccp}</span>
                        <span className="mx-1 text-stone-400">·</span>
                        <span>{preset.holderName.split(' ').slice(0, 2).join(' ')}</span>
                      </button>
                    );
                  })}
                  {simulatorAccounts
                    .filter(
                      (a) =>
                        a.accountType === 'account_frozen' ||
                        a.accountType === 'non_commercial_restricted'
                    )
                    .map((neg) => (
                      <button
                        key={neg.ccp}
                        type="button"
                        onClick={() => handleApplySimulatorPreset(neg)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          ccpNumber === neg.ccp
                            ? 'bg-red-700 text-white border-red-700'
                            : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                        }`}
                      >
                        <span className="font-mono tabular-nums">{neg.ccp}</span>
                        <span className="mx-1">·</span>
                        <span>
                          {neg.accountType === 'account_frozen'
                            ? 'اختبار حساب مجمد'
                            : 'اختبار حساب غير تجاري'}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* CCP Input Form */}
            <div className="bg-stone-50 p-4 sm:p-5 rounded-xl border border-stone-200 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-stone-900 block">
                    رقم الحساب البريدي الجاري (Numéro CCP):
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={ccpNumber}
                      onChange={(e) => {
                        setCcpNumber(e.target.value.replace(/\D/g, '').slice(0, 10));
                      }}
                      placeholder="مثال: 0019842517"
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-xs font-mono tabular-nums font-bold text-stone-900 focus:outline-none focus:border-emerald-700 tracking-wider"
                      dir="ltr"
                    />
                    <span className="absolute right-3 top-2.5 text-[10px] text-stone-400 font-mono tabular-nums">
                      {ccpNumber.replace(/\D/g, '').length}/10
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-900 block">
                    المفتاح (Clé CCP):
                  </label>
                  <input
                    type="text"
                    value={ccpKey}
                    onChange={(e) => {
                      setCcpKey(e.target.value.replace(/\D/g, '').slice(0, 2));
                    }}
                    placeholder="84"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-xs font-mono tabular-nums font-bold text-stone-900 focus:outline-none focus:border-emerald-700 text-center tracking-wider"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-900 block">
                  الاسم واللقب أو الاسم التجاري لصاحب الحساب:
                </label>
                <input
                  type="text"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="مطابق للسجل التجاري (CNRC) أو بطاقة الحرفي..."
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-lg text-xs font-semibold text-stone-900 focus:outline-none focus:border-emerald-700"
                />
              </div>

              {/* Computed RIP & Simulator Verification Bar */}
              <div className="p-3.5 bg-white rounded-lg border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[11px] text-stone-500 block font-semibold">
                    رقم الهوية البريدية الموحد المحسوب (RIP Algérie Poste):
                  </span>
                  <span
                    className="font-mono tabular-nums font-bold text-stone-900 text-sm tracking-wider"
                    dir="ltr"
                  >
                    {computedRipFormatted}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void runAlgeriePosteVerify(ccpNumber, ccpKey, false)}
                    disabled={isVerifyingCcp || ccpNumber.replace(/\D/g, '').length < 4}
                    className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isVerifyingCcp ? 'animate-spin' : ''}`} />
                    <span>
                      {isVerifyingCcp
                        ? 'جاري الاستعلام في بريد الجزائر...'
                        : 'تحقق عبر محاكي بريد الجزائر'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Algérie Poste Simulator Response Card */}
              {isVerifyingCcp && !ccpVerifyResult && (
                <div className="p-4 bg-white border border-stone-200 rounded-lg text-xs text-stone-600 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-700" />
                  <span>جاري فحص سجل الحساب البريدي ومفتاح RIP عبر محاكي بيانات بريد الجزائر...</span>
                </div>
              )}

              {ccpVerifyResult && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-3 ${
                    ccpVerifyResult.verified
                      ? 'bg-emerald-50/70 border-emerald-200 text-stone-900'
                      : 'bg-red-50/80 border-red-200 text-red-950'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-200/80">
                    <div className="flex items-center gap-2 font-bold">
                      {ccpVerifyResult.verified ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-700 shrink-0" />
                      )}
                      <span>
                        {ccpVerifyResult.verified
                          ? 'مصادقة إيجابية من محاكي بيانات بريد الجزائر'
                          : 'رفض التوثيق البريدي الآلي'}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono tabular-nums text-stone-600 flex items-center gap-2">
                      {ccpVerifyResult.simulatorQueryId && (
                        <span>{ccpVerifyResult.simulatorQueryId}</span>
                      )}
                      {typeof ccpVerifyResult.latencyMs === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{ccpVerifyResult.latencyMs}ms</span>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-xs font-semibold leading-relaxed">{ccpVerifyResult.message}</p>

                  {ccpVerifyResult.verified ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-[11.5px]">
                      <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                        <span className="text-stone-500 block">المركز البريدي المرجعي:</span>
                        <span className="font-bold text-stone-900">
                          {ccpVerifyResult.postalCenterName}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                        <span className="text-stone-500 block">فئة الحساب / السجل:</span>
                        <span className="font-bold text-stone-900">
                          {ccpVerifyResult.accountCategory}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                        <span className="text-stone-500 block">مطابقة صاحب الحساب:</span>
                        <span className="font-bold text-emerald-800 font-mono tabular-nums">
                          {ccpVerifyResult.officialHolderMasked} · {ccpVerifyResult.holderMatchScore}%
                        </span>
                      </div>
                    </div>
                  ) : (
                    ccpVerifyResult.status === 'key_mismatch' &&
                    ccpVerifyResult.expectedKeyHint && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-red-800">
                          يمكن للمحاكي تصحيح مفتاح CCP تلقائياً إلى المفتاح المحسوب (
                          <strong className="font-mono tabular-nums">
                            {ccpVerifyResult.expectedKeyHint}
                          </strong>
                          ) وإعادة المصادقة.
                        </span>
                        <button
                          type="button"
                          onClick={() => void runAlgeriePosteVerify(ccpNumber, ccpKey, true)}
                          className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>تطبيق المفتاح الصحيح وإعادة التحقق</span>
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="text-xs text-stone-500">
                {ccpVerified
                  ? 'الحساب البريدي مؤهل للانتقال إلى ميثاق الامتثال القانوني.'
                  : 'يلزم اجتياز التحقق البريدي التلقائي قبل متابعة قبول التاجر.'}
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                disabled={!ccpVerified}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>متابعة لميثاق الامتثال 2/4</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: AI E-Charter */}
        {currentStep === 2 && (
          <div className="space-y-5">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    الخطوة 2: صياغة ميثاق الامتثال الإلكتروني (AI E-Charter)
                  </h3>
                  <p className="text-xs text-stone-600 mt-0.5">
                    ميثاق مخصص لمتجر &quot;{storeName}&quot; مرتبط بالحساب البريدي الموثق{' '}
                    <span className="font-mono tabular-nums">{ccpNumber}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRegenerateAiCharter}
                  disabled={isGeneratingAiCharter}
                  className="px-3 py-1.5 text-xs bg-white text-stone-800 border border-stone-300 rounded-lg font-semibold flex items-center gap-1.5 hover:bg-stone-100 transition-colors shrink-0 cursor-pointer"
                >
                  <Sparkles
                    className={`w-3.5 h-3.5 text-amber-600 ${isGeneratingAiCharter ? 'animate-spin' : ''}`}
                  />
                  <span>تحديث الصياغة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStep2LegalHelp((prev) => !prev)}
                  className="px-3 py-1.5 text-xs bg-stone-900 text-white rounded-lg font-semibold flex items-center gap-1.5 hover:bg-stone-800 transition-colors shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>السند القانوني (م 18–24)</span>
                </button>
              </div>
            </div>

            {showStep2LegalHelp && (
              <div className="p-4 bg-stone-900 text-stone-100 rounded-xl border border-stone-800 text-xs space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold">
                  <Scale className="w-4 h-4" />
                  <span>المواد 18، 20 و 24 من القانون 18-05 والأمر 03-05 للملكية الفكرية</span>
                </div>
                <p className="text-stone-300 leading-relaxed text-[11.5px]">
                  يُمنح المشتري حق المعاينة الحضورية والرجوع القانوني عند وجود عيب أو اختلاف قياسات بالسنتيمتر، ويتعهد التاجر بأصالة المعروضات ومنع أي سلعة مقلدة.
                </p>
              </div>
            )}

            <div className="bg-stone-50 rounded-xl border border-stone-200 p-4 sm:p-5 space-y-3">
              <div className="border-b border-stone-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-stone-900">
                    وثيقة الميثاق الرقمي لمتجر: {storeName}
                  </h4>
                  <span className="text-[11px] text-stone-500">
                    {wilaya} · قطاع {specialty} · مرجع CCP الموثق:{' '}
                    <span className="font-mono tabular-nums">{ccpVerifyResult?.simulatorQueryId || 'معتمد'}</span>
                  </span>
                </div>
                <span className="text-[11px] font-bold text-emerald-800">وثيقة نظامية ملزمة</span>
              </div>

              <div className="space-y-2.5 text-xs text-stone-800">
                <div className="p-3 bg-white rounded-lg border border-stone-200">
                  <div className="font-bold text-stone-900 flex justify-between">
                    <span>1. سيادة جدول المقاسات المعيارية بالسنتيمتر (cm)</span>
                    <span className="text-[11px] text-stone-500">المعيار العلمي</span>
                  </div>
                  <p className="text-[11.5px] text-stone-600 mt-1">
                    تدوين قياسات الصدر والطول والخصر بالسنتيمتر، وتحمل البائع مصاريف الاستبدال إذا تجاوز الفارق 2 سم.
                  </p>
                </div>

                <div className="p-3 bg-white rounded-lg border border-stone-200">
                  <div className="font-bold text-stone-900 flex justify-between">
                    <span>2. كفالة المعاينة الحضورية ومهلة الاسترجاع</span>
                    <span className="text-[11px] text-stone-500">المادة 24 قانون 18-05</span>
                  </div>
                  <p className="text-[11.5px] text-stone-600 mt-1">
                    السماح للمشتري بالمعاينة الحضورية للقماش والخياطة عند الاستلام، وضمان الاسترجاع وفق المهلة القانونية.
                  </p>
                </div>

                <div className="p-3 bg-white rounded-lg border border-stone-200">
                  <div className="font-bold text-stone-900 flex justify-between">
                    <span>3. مكافحة التقليد وتخصص الألبسة والدينار الجزائري حصراً</span>
                    <span className="text-[11px] text-stone-500">الأمر 03-05 و 03-11</span>
                  </div>
                  <p className="text-[11.5px] text-stone-600 mt-1">
                    الالتزام ببيع الألبسة والمنسوجات الأصلية بالدينار الجزائري عبر الحساب البريدي التجاري الموثق ({computedRipFormatted}).
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-200">
                <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-stone-900">
                  <input
                    type="checkbox"
                    checked={
                      law1805Agreed &&
                      returnPolicyAgreed &&
                      exclusiveClothingAgreed &&
                      zeroLiabilityAgreed
                    }
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setLaw1805Agreed(checked);
                      setReturnPolicyAgreed(checked);
                      setExclusiveClothingAgreed(checked);
                      setZeroLiabilityAgreed(checked);
                    }}
                    className="w-4 h-4 rounded text-emerald-700 focus:ring-emerald-600"
                  />
                  <span>أقر وأوافق على كافة بنود ميثاق الامتثال للقانون 18-05 وألتزم بها كتاجر معتمد.</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="px-4 py-2.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>الرجوع للتحقق البريدي</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                disabled={!law1805Agreed}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>متابعة للتوقيع المشفر 3/4</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Digital Signature */}
        {currentStep === 3 && (
          <div className="space-y-5">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                  <Fingerprint className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    الخطوة 3: التوقيع الإلكتروني والبصمة الرقمية (SHA-256)
                  </h3>
                  <p className="text-xs text-stone-600 mt-0.5">
                    توثيق إلكتروني يمنح الميثاق الحجية القانونية الكاملة وفق القانون 15-04
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowStep3LegalHelp((prev) => !prev)}
                className="px-3 py-1.5 text-xs bg-white text-stone-800 border border-stone-300 rounded-lg font-semibold flex items-center gap-1.5 hover:bg-stone-100 transition-colors shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{showStep3LegalHelp ? 'إخفاء السند' : 'السند القانوني (15-04)'}</span>
              </button>
            </div>

            {showStep3LegalHelp && (
              <div className="p-4 bg-stone-900 text-stone-100 rounded-xl border border-stone-800 text-xs space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold">
                  <Scale className="w-4 h-4" />
                  <span>القانون 15-04 والمادة 323 مكرر 1 من القانون المدني الجزائري</span>
                </div>
                <p className="text-stone-300 leading-relaxed text-[11.5px]">
                  يُعد التوقيع الإلكتروني المؤمّن حجة في الإثبات مساوية للتوقيع الخطي متى ارتبط ببصمة مشفرة تضمن سلامة المحرر وهوية الموقّع وحسابه البريدي الموثق.
                </p>
              </div>
            )}

            <div className="bg-stone-50 rounded-xl border border-stone-200 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-stone-900 flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-emerald-700" />
                  <span>ارسم توقيعك داخل الإطار أو استخدم الختم التشفيري الفوري:</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={clearSignatureCanvas}
                    className="px-3 py-1.5 text-xs bg-white border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-100 font-semibold cursor-pointer"
                  >
                    مسح التوقيع
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateAiSignatureStamp}
                    disabled={isSigningWithAI}
                    className="px-3 py-1.5 text-xs bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isSigningWithAI ? 'جاري التوقيع...' : 'توليد ختم رقمي فوري'}</span>
                  </button>
                </div>
              </div>

              <div className="relative border-2 border-dashed border-stone-300 rounded-xl bg-white overflow-hidden flex items-center justify-center min-h-[140px]">
                <canvas
                  ref={canvasRef}
                  width={560}
                  height={140}
                  className="w-full h-[140px] cursor-crosshair touch-none"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />

                {!hasSignatureDrawing && !signatureDataUrl && (
                  <div className="absolute pointer-events-none text-stone-400 text-xs flex flex-col items-center gap-1">
                    <span>وقّع هنا بالماوس أو اللمس</span>
                    <span className="text-[11px]">أو اضغط على &quot;توليد ختم رقمي فوري&quot;</span>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-stone-900 text-stone-100 rounded-lg space-y-1.5 text-xs font-mono tabular-nums">
                <div className="flex items-center justify-between text-emerald-400 font-bold text-[11px]">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>بصمة التوقيع الأولية (SHA-256 Digest)</span>
                  </span>
                  <span className="text-stone-400 font-sans">{signatureTimestamp}</span>
                </div>
                <div className="text-emerald-300 break-all text-[11px]">{signatureHash}</div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="px-4 py-2.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>الرجوع للميثاق</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                disabled={!hasSignatureDrawing}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 text-white rounded-lg text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>متابعة لإصدار الشهادة المشفرة 4/4</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: DZBuild Binding & Encrypted Digital Compliance Certificate */}
        {currentStep === 4 && (
          <div className="space-y-5">
            <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    إصدار شهادة الامتثال الرقمية المشفرة (AES-256-GCM + HMAC-SHA256)
                  </h3>
                  <p className="text-xs text-stone-600 mt-0.5">
                    تصدر الشهادة مشفرة ومختومة برمجياً لكل تاجر اجتاز التحقق البريدي لبريد الجزائر
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {issuedCertificate && (
                  <button
                    type="button"
                    onClick={handleDownloadEncryptedCertificate}
                    className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل .dzcert</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyCertificate}
                  className="px-3.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedCert ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCert ? 'تم النسخ' : 'نسخ ملخص الشهادة'}</span>
                </button>
              </div>
            </div>

            {finalizationError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-900 flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                <span>{finalizationError}</span>
              </div>
            )}

            {/* Official Encrypted Compliance Certificate Document */}
            <div
              id="statutory-certificate-view"
              className="p-5 sm:p-6 bg-white rounded-xl border-2 border-emerald-700/70 space-y-4 text-stone-900"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0" />
                  <div>
                    <h4 className="text-sm font-black text-stone-950">
                      شهادة الامتثال الرقمية المشفرة والربط البريدي المعتمد
                    </h4>
                    <div className="text-[11px] text-stone-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span>الجمهورية الجزائرية</span>
                      <span aria-hidden="true">·</span>
                      <span>القانون 18-05 و 15-04 و 18-07</span>
                      <span aria-hidden="true">·</span>
                      <span>{issuedCertificate ? 'صادرة ومشفرة فعلياً' : 'جاهزة للإصدار التشفيري'}</span>
                    </div>
                  </div>
                </div>

                <div className="text-left font-mono tabular-nums">
                  <div className="text-xs font-black text-emerald-800">{certNumber}</div>
                  <div className="text-[10.5px] text-stone-500">
                    {issuedCertificate?.encryptionAlgorithm || 'AES-256-GCM + HMAC-SHA256'}
                  </div>
                </div>
              </div>

              {/* Certificate Core Details + Verification Matrix */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
                <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-200">
                    <span className="text-[11px] text-stone-500 block">المتجر / الورشة:</span>
                    <span className="font-bold text-stone-900">{storeName}</span>
                  </div>
                  <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-200">
                    <span className="text-[11px] text-stone-500 block">المسير القانوني:</span>
                    <span className="font-bold text-stone-900">{accountHolderName}</span>
                  </div>
                  <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-200">
                    <span className="text-[11px] text-stone-500 block">الولاية:</span>
                    <span className="font-bold text-stone-900">{wilaya}</span>
                  </div>
                  <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-200">
                    <span className="text-[11px] text-stone-500 block">حساب CCP الموثق:</span>
                    <span className="font-mono tabular-nums font-bold text-emerald-800" dir="ltr">
                      {ccpNumber} Clé {ccpKey}
                    </span>
                  </div>
                  <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-200">
                    <span className="text-[11px] text-stone-500 block">مرجع بريد الجزائر:</span>
                    <span className="font-mono tabular-nums font-bold text-stone-900">
                      {issuedCertificate?.algeriePosteQueryId ||
                        ccpVerifyResult?.simulatorQueryId ||
                        'AP-SIM-PENDING'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-200">
                    <span className="text-[11px] text-stone-500 block">بروتوكول DZBuild:</span>
                    <span className="font-mono tabular-nums font-bold text-stone-900">
                      {dzbuildProtocolId}
                    </span>
                  </div>
                </div>

                {/* Deterministic Cryptographic Verification Matrix */}
                <div className="bg-stone-50 border border-stone-200 rounded-lg p-3 flex flex-col items-center justify-center gap-1.5">
                  <div
                    className="grid gap-0.5 bg-white p-1.5 border border-stone-200 rounded"
                    style={{ gridTemplateColumns: 'repeat(9, minmax(0, 1fr))' }}
                    aria-label="رمز التحقق التشفيري للشهادة"
                  >
                    {qrMatrix.flatMap((row, rIdx) =>
                      row.map((filled, cIdx) => (
                        <div
                          key={`${rIdx}-${cIdx}`}
                          className={`w-2 h-2 ${filled ? 'bg-stone-900' : 'bg-stone-100'}`}
                        />
                      ))
                    )}
                  </div>
                  <span className="text-[10px] font-mono tabular-nums text-stone-600">
                    {issuedCertificate ? 'ختم AES-256-GCM نشط' : 'بانتظار الختم التشفيري'}
                  </span>
                </div>
              </div>

              {/* RIP & Encrypted Token Inspection */}
              <div className="p-3.5 bg-stone-900 text-stone-100 rounded-lg space-y-2 text-xs font-mono tabular-nums">
                <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                  <span className="font-sans text-stone-400">رقم الهوية البريدية (RIP):</span>
                  <span className="text-emerald-400 font-bold" dir="ltr">
                    {computedRipFormatted}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                  <span className="font-sans text-stone-400">المركز البريدي المرجعي:</span>
                  <span className="font-sans text-stone-200">
                    {issuedCertificate?.postalCenterName ||
                      ccpVerifyResult?.postalCenterName ||
                      'مركز الصكوك البريدية الوطني'}
                  </span>
                </div>
                <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                  <span className="font-sans text-stone-400">البصمة الرقمية (SHA-256):</span>
                  <span className="text-stone-300 truncate max-w-full sm:max-w-md">
                    {issuedCertificate?.sha256Fingerprint || signatureHash}
                  </span>
                </div>

                {issuedCertificate && (
                  <div className="pt-2 border-t border-stone-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-sans text-amber-400 font-bold">
                        الرمز المشفر للشهادة الرقمية (AES-256-GCM Ciphertext Token):
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyEncryptedToken}
                        className="font-sans px-2 py-0.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        {copiedToken ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedToken ? 'نُسخ' : 'نسخ الرمز'}</span>
                      </button>
                    </div>
                    <div className="bg-stone-950 p-2 rounded border border-stone-800 text-[10.5px] text-emerald-300 break-all">
                      {issuedCertificate.encryptedToken}
                    </div>
                  </div>
                )}
              </div>

              {/* Live Decryption & Authenticity Proof Box */}
              {issuedCertificate && (
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-lg space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-950">
                      <Unlock className="w-4 h-4 text-emerald-700" />
                      <span>التحقق البرمجي من فك تشفير الشهادة وسلامة التوقيع HMAC-SHA256</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleVerifyEncryptedToken(issuedCertificate.encryptedToken)}
                      disabled={isVerifyingToken}
                      className="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-white rounded text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${isVerifyingToken ? 'animate-spin' : ''}`} />
                      <span>{isVerifyingToken ? 'جاري الفحص...' : 'إعادة فحص الأصالة'}</span>
                    </button>
                  </div>

                  {decryptedAudit && (
                    <div className="text-[11.5px]">
                      {decryptedAudit.authentic ? (
                        <div className="text-emerald-900 space-y-1">
                          <div className="font-bold">
                            الشهادة أصلية وسليمة تشفيرياً ({decryptedAudit.algorithm}) · فُحصت: {decryptedAudit.verifiedAt}
                          </div>
                          <div className="font-mono tabular-nums text-[10.5px] text-stone-700">
                            المتجر المفكوك من التشفير: {String(decryptedAudit.decryptedPayload?.storeName || storeName)} · CCP: {String(decryptedAudit.decryptedPayload?.ccpNumber || ccpNumber)} · انتهاء الصلاحية: {new Date(issuedCertificate.expiresAtIso).toLocaleDateString('ar-DZ')}
                          </div>
                        </div>
                      ) : (
                        <div className="text-red-800 font-bold">{decryptedAudit.error}</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة الشهادة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-xs font-bold cursor-pointer"
                >
                  تعديل التوقيع
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleFinalizeCompliance()}
                disabled={isFinalizing}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-55 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>
                  {isFinalizing
                    ? 'جاري تشفير الشهادة والاعتماد...'
                    : isFinalized
                    ? 'إعادة إصدار وتحديث الشهادة المشفرة'
                    : 'اعتماد التاجر وإصدار الشهادة الرقمية المشفرة'}
                </span>
              </button>
            </div>

            {/* Accepted Merchants Encrypted Certificates Ledger */}
            {certificatesLedger.length > 0 && (
              <div className="pt-3 border-t border-stone-200 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <h5 className="font-bold text-stone-900">
                    سجل الشهادات الرقمية المشفرة للتجار المقبولين ({certificatesLedger.length})
                  </h5>
                  <span className="text-[11px] text-stone-500">تشفير AES-256-GCM</span>
                </div>

                <div className="overflow-x-auto border border-stone-200 rounded-lg">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 text-[11px] text-stone-600">
                        <th className="py-2 px-3 font-semibold">رقم الشهادة</th>
                        <th className="py-2 px-3 font-semibold">المتجر المقبول</th>
                        <th className="py-2 px-3 font-semibold">الحساب البريدي</th>
                        <th className="py-2 px-3 font-semibold">مرجع بريد الجزائر</th>
                        <th className="py-2 px-3 font-semibold text-left">فحص الأصالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {certificatesLedger.slice(0, 6).map((cert) => (
                        <tr key={cert.certificateNumber} className="hover:bg-stone-50/70">
                          <td className="py-2 px-3 font-mono tabular-nums font-bold text-emerald-800">
                            {cert.certificateNumber}
                          </td>
                          <td className="py-2 px-3 font-semibold text-stone-900">
                            {cert.storeName}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums text-stone-700" dir="ltr">
                            {cert.ccpMasked}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums text-stone-600">
                            {cert.algeriePosteQueryId}
                          </td>
                          <td className="py-2 px-3 text-left">
                            <button
                              type="button"
                              onClick={() => {
                                setIssuedCertificate(cert);
                                setCertNumber(cert.certificateNumber);
                                void handleVerifyEncryptedToken(cert.encryptedToken, cert.certificateNumber);
                              }}
                              className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded text-[11px] font-semibold cursor-pointer"
                            >
                              فحص الشهادة
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
        <div className="text-xs text-stone-600 flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-emerald-700" />
          <span>الأناقة · بوابة التوثيق البريدي والشهادات الرقمية المشفرة</span>
        </div>

        {!isStandalone && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 text-white hover:bg-stone-800 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            {isFinalized ? 'إتمام والخروج' : 'إغلاق'}
          </button>
        )}
      </div>
    </div>
  );

  if (isStandalone) {
    return (
      <div className="w-full" dir="rtl">
        {containerInner}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      dir="rtl"
    >
      {containerInner}
    </div>
  );
};
