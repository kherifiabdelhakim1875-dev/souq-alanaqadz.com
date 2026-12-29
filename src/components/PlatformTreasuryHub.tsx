import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpRight,
  Building2,
  Clock,
  Coins,
  FileText,
  KeyRound,
  Landmark,
  Lock,
  Printer,
  Receipt,
  RefreshCw,
  Scale,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import {
  AutoPlatformRightsConfig,
  AutoPlatformRightsSummary,
  Order,
  OwnerWithdrawalRecord,
  PlatformTreasuryLedgerEntry,
  SubscriptionGradualStage,
} from '../types';
import {
  claimFirstRunOwnerPersonalCode,
  clearInMemoryOwnerSessionToken,
  getInMemoryOwnerSessionToken,
  getOwnerCodeSetupStatus,
  getOwnerWithdrawalSessionId,
  getPrivilegedAuthHeaders,
  setInMemoryOwnerSessionToken,
  verifyOwnerPersonalCodeDetailed,
} from '../utils/ownerSecurity';
import { INITIAL_ORDERS } from '../data/mockData';
import {
  numberToArabicWordsDZD,
  validateAlgerianBaridiMobRip,
  validateAlgerianCcp,
} from '../utils/algerianBanking';
import { TreasuryWithdrawalModule } from './TreasuryWithdrawalModule';
import { safeReadJsonBody } from '../utils/safeFetchJson';

const SEED_DEMO_ORDER_IDS = new Set(INITIAL_ORDERS.map((o) => o.id));

type SimpleTreasuryTab = 'withdrawal_module' | 'statutory_distribution' | 'ledger';

function mapRequestedSubTab(
  tab?:
    | 'ledger'
    | 'statutory_distribution'
    | 'profit_distribution'
    | 'cashflow_simulator'
    | 'cloud_domain_healer'
    | 'withdrawal_module'
    | 'owner_private_google_partner'
): SimpleTreasuryTab {
  if (tab === 'ledger') return 'ledger';
  if (tab === 'statutory_distribution' || tab === 'profit_distribution') {
    return 'statutory_distribution';
  }
  return 'withdrawal_module';
}

interface PlatformTreasuryHubProps {
  orders: Order[];
  requestedSubTab?:
    | 'ledger'
    | 'statutory_distribution'
    | 'profit_distribution'
    | 'cashflow_simulator'
    | 'cloud_domain_healer'
    | 'withdrawal_module'
    | 'owner_private_google_partner';
  requestedSubTabNonce?: number;
  onOpenRealWorldSuite?: () => void;
  onOpenAIRolloutDirector?: () => void;
  onOpenAutoMerchantAcceptanceHub?: () => void;
  onOpenOwnerStatutoryGate?: () => void;
}

export const PlatformTreasuryHub: React.FC<PlatformTreasuryHubProps> = ({
  orders,
  requestedSubTab,
  requestedSubTabNonce,
}) => {
  const initialLedgerEntries: PlatformTreasuryLedgerEntry[] = [
    {
      id: 'TRZ-01',
      orderId: 'DZ-ORD-88291',
      trackingCode: 'DZ-YAL-88291-STF',
      timestamp: '2026-10-24 16:30',
      saleType: 'wholesale',
      productName: 'حزمة بدلات رسمية رجالية (12 قطعة)',
      orderTotalDZD: 228000,
      commissionRatePercent: 1.5,
      commissionAmountDZD: 3420,
      entryStatus: 'deposited_in_vault',
      clearanceMilestone: 'تم التسليم وتوقيع محضر المعاينة بالمركز',
      treasuryVaultReference: 'VAULT-DZ-88291-SETIF',
    },
    {
      id: 'TRZ-02',
      orderId: 'DZ-ORD-77410',
      trackingCode: 'DZ-ZR-77410-ORN',
      timestamp: '2026-10-24 14:15',
      saleType: 'retail',
      productName: 'فستان بليسيه مع بليزر للمحجبات',
      orderTotalDZD: 95000,
      commissionRatePercent: 3,
      commissionAmountDZD: 2850,
      entryStatus: 'deposited_in_vault',
      clearanceMilestone: 'تم فحص أبعاد السنتيمتر والاستلام بنجاح',
      treasuryVaultReference: 'VAULT-DZ-77410-ALGIERS',
    },
  ];

  const STORAGE_KEY = 'dz_owner_withdrawals_records_v2';
  const REAL_ENTRIES_KEY = 'dz_real_production_ledger_v1';
  const REAL_WITHDRAWALS_KEY = 'dz_real_production_withdrawals_v1';
  const REAL_RESET_CUTOFF_KEY = 'dz_real_production_reset_at_v1';

  const [treasuryOperatingMode, setTreasuryOperatingMode] = useState<'real_production' | 'sandbox_simulation'>(() => {
    try {
      const savedMode = localStorage.getItem('dz_treasury_mode');
      if (savedMode === 'sandbox_simulation' || savedMode === 'real_production') return savedMode;
    } catch {
      // ignore
    }
    return 'real_production';
  });

  const [realLedgerEntries, setRealLedgerEntries] = useState<PlatformTreasuryLedgerEntry[]>(() => {
    try {
      const saved = localStorage.getItem(REAL_ENTRIES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [realWithdrawals, setRealWithdrawals] = useState<OwnerWithdrawalRecord[]>(() => {
    try {
      const saved = localStorage.getItem(REAL_WITHDRAWALS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [withdrawals, setWithdrawals] = useState<OwnerWithdrawalRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [isConfirmingResetReal, setIsConfirmingResetReal] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'deposited' | 'pending'>('all');

  // Personal Owner Passcode Lock Gate (EXACT SAME SERVER-VERIFIED PASSCODE)
  const [isOwnerUnlocked, setIsOwnerUnlocked] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );
  const [ownerPinInput, setOwnerPinInput] = useState('');
  const [ownerPinError, setOwnerPinError] = useState('');
  const [isVerifyingOwnerPin, setIsVerifyingOwnerPin] = useState(false);
  const [isFirstRunSetupRequired, setIsFirstRunSetupRequired] = useState(false);

  // Partner Decryption Modal (protected by the same personal owner code)
  const [isPartnerDecrypted, setIsPartnerDecrypted] = useState<boolean>(false);
  const [partnerPinInput, setPartnerPinInput] = useState('');
  const [partnerNameInput, setPartnerNameInput] = useState('بريد الجزائر / البنك الوطني الجزائري');
  const [partnerPinError, setPartnerPinError] = useState('');
  const [isDecryptingPartner, setIsDecryptingPartner] = useState(false);
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [partnerCertData, setPartnerCertData] = useState<any | null>(null);

  const [activeTreasuryTab, setActiveTreasuryTab] = useState<SimpleTreasuryTab>(() =>
    mapRequestedSubTab(requestedSubTab)
  );

  useEffect(() => {
    if (requestedSubTab) {
      setActiveTreasuryTab(mapRequestedSubTab(requestedSubTab));
    }
  }, [requestedSubTab, requestedSubTabNonce]);

  useEffect(() => {
    if (isOwnerUnlocked) return;
    void getOwnerCodeSetupStatus().then((st) => {
      setIsFirstRunSetupRequired(st.setupRequired);
    });
  }, [isOwnerUnlocked]);

  useEffect(() => {
    const handleSecuritySync = () => {
      const hasToken = Boolean(getInMemoryOwnerSessionToken());
      setIsOwnerUnlocked(hasToken);
      if (!hasToken) setIsPartnerDecrypted(false);
    };
    window.addEventListener('dz_owner_security_state_changed', handleSecuritySync);
    return () => {
      window.removeEventListener('dz_owner_security_state_changed', handleSecuritySync);
    };
  }, []);

  // Backend Treasury & Withdrawal State
  const [autoRightsSummary, setAutoRightsSummary] = useState<AutoPlatformRightsSummary | null>(null);
  const [autoRightsConfig, setAutoRightsConfig] = useState<AutoPlatformRightsConfig | null>(null);
  const [unifiedProfit, setUnifiedProfit] = useState<{
    orderNetRightsDZD: number;
    subscriptionNetRightsDZD: number;
    combinedGrossOwnerRightsDZD: number;
    subscriptionsDeductedFirstDZD: number;
    dueUnpaidSubscriptionsDZD: number;
    totalWithdrawnToBaridiMobDZD: number;
    netWithdrawableAfterSubscriptionsDZD: number;
    threeMonthFreeExemptionActive?: boolean;
    activeGradualPhase?: SubscriptionGradualStage;
    autoBaridiMobWeeklyEnabled: boolean;
    hasVerifiedBoundRip: boolean;
    maskedDestinationRip: string;
    payoutScheduleLabel: string;
  } | null>(null);

  const [ownerVaultHealth, setOwnerVaultHealth] = useState<{
    vaultLocked: boolean;
    lockMinutesRemaining: number;
    authorizedEmailMasked: string;
    authorizedPhoneMasked?: string;
    verifiedWithdrawalsCount: number;
  } | null>(null);

  const [legalReadiness, setLegalReadiness] = useState<{
    legalActivationReady: boolean;
    canExecuteWithdrawalNow: boolean;
    readinessScorePct: number;
    steps: Array<{ id: string; title: string; completed: boolean; detail: string }>;
    legalProfile: {
      activated: boolean;
      legalStatusType: 'auto_entrepreneur' | 'eurl_sarl_cnrc' | 'etablissement_personne_physique';
      legalStatusLabelAr: string;
      threeMonthFreeExemptionActive?: boolean;
      maskedRegistryNumber: string;
      maskedTaxIdNif: string;
      hasRegistryBound: boolean;
      hasTaxIdBound: boolean;
    };
  } | null>(null);

  const [payoutSchedule, setPayoutSchedule] = useState<'daily' | 'weekly'>('weekly');
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [isRefreshingProfits, setIsRefreshingProfits] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Legal Activation Form State
  const [legalStatusTypeInput, setLegalStatusTypeInput] = useState<
    'auto_entrepreneur' | 'eurl_sarl_cnrc' | 'etablissement_personne_physique'
  >('auto_entrepreneur');
  const [legalMethodChoice, setLegalMethodChoice] = useState<'baridimob' | 'ccp'>('baridimob');
  const [legalRegistryInput, setLegalRegistryInput] = useState('');
  const [legalNifInput, setLegalNifInput] = useState('');
  const [legalRipInput, setLegalRipInput] = useState('');
  const [legalCcpNumberInput, setLegalCcpNumberInput] = useState('');
  const [legalCcpKeyInput, setLegalCcpKeyInput] = useState('');
  const [legalDeclarationAccepted, setLegalDeclarationAccepted] = useState(true);
  const [isActivatingLegalWithdrawal, setIsActivatingLegalWithdrawal] = useState(false);
  const [legalActivationFeedback, setLegalActivationFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  // Manual Withdrawal Modal State
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawalStep, setWithdrawalStep] = useState<'details' | 'otp_verification'>('details');
  const [withdrawAmount, setWithdrawAmount] = useState<number>(5000);
  const [ownerOfficialRip, setOwnerOfficialRip] = useState<string>('');
  const [withdrawalMethod, setWithdrawalMethod] = useState<'baridimob' | 'ccp'>('baridimob');
  const [ccpNumberInput, setCcpNumberInput] = useState<string>('');
  const [ccpKeyInput, setCcpKeyInput] = useState<string>('');
  const [beneficiaryName, setBeneficiaryName] = useState('خريفي عبد الحكيم — إدارة المنصة');
  const [accountNumber, setAccountNumber] = useState('');
  const [withdrawalSuccessReceipt, setWithdrawalSuccessReceipt] = useState<OwnerWithdrawalRecord | null>(null);
  const [isExecutingWithdrawal, setIsExecutingWithdrawal] = useState(false);

  const [enteredOtp, setEnteredOtp] = useState('');
  const [withdrawalChallengeId, setWithdrawalChallengeId] = useState('');
  const [deviceBindingToken, setDeviceBindingToken] = useState('');
  const [vaultExecutionProof, setVaultExecutionProof] = useState('');
  const [challengeExpiresAtMs, setChallengeExpiresAtMs] = useState<number>(0);
  const [otpRemainingSeconds, setOtpRemainingSeconds] = useState<number>(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpSentNotice, setOtpSentNotice] = useState<any | null>(null);
  const [otpError, setOtpError] = useState('');
  const [ownerWithdrawalCode, setOwnerWithdrawalCode] = useState('');
  const [withdrawalFormError, setWithdrawalFormError] = useState('');
  const withdrawalInFlightRef = useRef(false);

  const ripValidation = validateAlgerianBaridiMobRip(accountNumber);
  const ccpValidation = validateAlgerianCcp(ccpNumberInput, ccpKeyInput);

  const fetchAutoRightsState = async () => {
    const token = getInMemoryOwnerSessionToken();
    if (!token) return;
    try {
      const [res, unifiedRes] = await Promise.all([
        fetch('/api/treasury/auto-rights', { headers: { ...getPrivilegedAuthHeaders() } }),
        fetch('/api/finance/unified-profit-summary', { headers: { ...getPrivilegedAuthHeaders() } }),
      ]);
      if (res.ok) {
        const data = await safeReadJsonBody<any>(res);
        if (data?.success) {
          if (data.summary) setAutoRightsSummary(data.summary);
          if (data.unifiedProfit) setUnifiedProfit(data.unifiedProfit);
          if (data.config) {
            setAutoRightsConfig(data.config);
            if (data.config.payoutSchedule === 'daily' || data.config.payoutSchedule === 'weekly') {
              setPayoutSchedule(data.config.payoutSchedule);
            }
          }
        }
      }
      if (unifiedRes.ok) {
        const uData = await safeReadJsonBody<any>(unifiedRes);
        if (uData?.success && uData.unifiedProfit) {
          setUnifiedProfit(uData.unifiedProfit);
        }
      }
    } catch {
      // ignore transient error
    }
  };

  const fetchLegalWithdrawalReadiness = async () => {
    const token = getInMemoryOwnerSessionToken();
    if (!token) return;
    try {
      const res = await fetch('/api/finance/legal-withdrawal-readiness', {
        headers: { ...getPrivilegedAuthHeaders() },
      });
      if (!res.ok) return;
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        setLegalReadiness({
          legalActivationReady: Boolean(data.legalActivationReady),
          canExecuteWithdrawalNow: Boolean(data.canExecuteWithdrawalNow),
          readinessScorePct: Number(data.readinessScorePct) || 0,
          steps: Array.isArray(data.steps) ? data.steps : [],
          legalProfile: data.legalProfile,
        });
        if (data.legalProfile?.legalStatusType) {
          setLegalStatusTypeInput(data.legalProfile.legalStatusType);
        }
        if (data.unifiedProfit) setUnifiedProfit(data.unifiedProfit);
        if (data.config) setAutoRightsConfig(data.config);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isOwnerUnlocked) return;
    let isMounted = true;

    const syncOwnerBackendState = async () => {
      try {
        const [withdrawalsRes, statusRes] = await Promise.all([
          fetch('/api/finance/owner-withdrawals', { headers: { ...getPrivilegedAuthHeaders() } }),
          fetch('/api/security/owner-withdrawal-status', { headers: { ...getPrivilegedAuthHeaders() } }),
        ]);

        if (withdrawalsRes.ok && isMounted) {
          const wData = await safeReadJsonBody<any>(withdrawalsRes);
          if (wData?.success && Array.isArray(wData.withdrawals) && wData.withdrawals.length > 0) {
            setRealWithdrawals((prev) => {
              const existingRefs = new Set(
                prev.map((w) => w.transactionReference || w.officialBordereauNumber || w.id)
              );
              const missingFromLocal: OwnerWithdrawalRecord[] = wData.withdrawals
                .filter(
                  (sw: any) =>
                    !existingRefs.has(sw.transactionId) && !existingRefs.has(sw.officialBordereauNumber)
                )
                .map((sw: any) => {
                  const isCcp = sw.withdrawalMethod === 'ccp';
                  return {
                    id: sw.transactionId || `WTH-SRV-${Date.now().toString().slice(-5)}`,
                    timestamp: sw.timestamp || new Date().toLocaleString('ar-DZ'),
                    amountDZD: Number(sw.amountDZD) || 0,
                    amountInWordsArabic:
                      sw.amountInWordsArabic || numberToArabicWordsDZD(Number(sw.amountDZD) || 0),
                    withdrawalMethod: isCcp ? 'ccp' : 'baridimob',
                    payoutMode: sw.payoutMode || (sw.isAutonomousWeeklySweep ? 'auto' : 'manual'),
                    methodLabel:
                      sw.methodLabel ||
                      (isCcp
                        ? 'حساب بريدي جاري (CCP + Clé)'
                        : 'بريدي موب (BaridiMob RIP)'),
                    beneficiaryName: sw.beneficiaryName || 'خريفي عبد الحكيم — إدارة المنصة',
                    accountReference: sw.accountReferenceMasked || 'محمي (18-07)',
                    bankOrAgencyName: sw.bankOrAgencyName || 'بريد الجزائر (Algérie Poste)',
                    status: 'transferred_successfully',
                    transactionReference: sw.transactionId || '',
                    officialBordereauNumber: sw.officialBordereauNumber || '',
                    statutoryArticle: 'المادة 6 من القانون 18-05: سحب صافي الخزينة للمالك',
                    cryptoSignatureHash: sw.cryptoSignature || '',
                    cleTested: true,
                    smsPhoneMasked: sw.smsPhoneMasked,
                  };
                });
              if (missingFromLocal.length === 0) return prev;
              const merged = [...missingFromLocal, ...prev];
              try {
                localStorage.setItem(REAL_WITHDRAWALS_KEY, JSON.stringify(merged));
              } catch {
                // ignore
              }
              return merged;
            });
          }
        }

        if (statusRes.ok && isMounted) {
          const sData = await safeReadJsonBody<any>(statusRes);
          if (sData?.success) {
            setOwnerVaultHealth({
              vaultLocked: Boolean(sData.vaultLocked),
              lockMinutesRemaining: Number(sData.lockMinutesRemaining) || 0,
              authorizedEmailMasked: sData.authorizedEmailMasked || 'محمي (18-07)',
              authorizedPhoneMasked: sData.authorizedPhoneMasked || undefined,
              verifiedWithdrawalsCount: Number(sData.metrics?.verifiedWithdrawalsCount) || 0,
            });
          }
        }
      } catch {
        // non-blocking
      }
    };

    void syncOwnerBackendState();
    void fetchAutoRightsState();
    void fetchLegalWithdrawalReadiness();

    return () => {
      isMounted = false;
    };
  }, [isOwnerUnlocked]);

  useEffect(() => {
    if (withdrawalStep !== 'otp_verification' || !challengeExpiresAtMs) {
      setOtpRemainingSeconds(0);
      return;
    }
    const updateTick = () => {
      setOtpRemainingSeconds(Math.max(0, Math.floor((challengeExpiresAtMs - Date.now()) / 1000)));
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [withdrawalStep, challengeExpiresAtMs]);

  const handleToggleTreasuryMode = (mode: 'real_production' | 'sandbox_simulation') => {
    setTreasuryOperatingMode(mode);
    try {
      localStorage.setItem('dz_treasury_mode', mode);
    } catch {
      // ignore
    }
  };

  const handleResetRealTreasury = () => {
    setRealLedgerEntries([]);
    setRealWithdrawals([]);
    setIsConfirmingResetReal(false);
    try {
      localStorage.removeItem(REAL_ENTRIES_KEY);
      localStorage.removeItem(REAL_WITHDRAWALS_KEY);
      localStorage.setItem(REAL_RESET_CUTOFF_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  const handleUnlockOwnerVault = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = ownerPinInput.trim();
    if (!clean) {
      setOwnerPinError('يرجى كتابة الكود الشخصي السري للمالك لفتح الخزينة.');
      return;
    }

    setIsVerifyingOwnerPin(true);
    setOwnerPinError('');
    try {
      const result = isFirstRunSetupRequired
        ? await claimFirstRunOwnerPersonalCode(clean)
        : await verifyOwnerPersonalCodeDetailed(clean);
      if (result.verified) {
        setIsFirstRunSetupRequired(false);
        setIsOwnerUnlocked(true);
        setOwnerPinError('');
        setOwnerPinInput('');
        window.dispatchEvent(new Event('dz_owner_security_state_changed'));
      } else {
        if (result.setupRequired) setIsFirstRunSetupRequired(true);
        setOwnerPinError(
          result.error ||
            'الكود الشخصي السري غير مطابق. الوصول مقتصر على المالك فقط.'
        );
      }
    } finally {
      setIsVerifyingOwnerPin(false);
    }
  };

  const handleLockOwnerVault = () => {
    clearInMemoryOwnerSessionToken();
    setIsOwnerUnlocked(false);
    setOwnerPinInput('');
    setOwnerWithdrawalCode('');
    try {
      localStorage.removeItem('dz_owner_vault_unlocked_v2');
      localStorage.removeItem('dz_owner_vault_unlocked');
      window.dispatchEvent(new Event('dz_owner_security_state_changed'));
    } catch {
      // ignore
    }
  };

  const handlePartnerDecrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = partnerPinInput.trim();
    if (!cleanPin) {
      setPartnerPinError('يرجى إدخال الكود الشخصي السري للمالك كتابياً.');
      return;
    }
    setIsDecryptingPartner(true);
    setPartnerPinError('');

    try {
      const res = await fetch('/api/security/partner-decrypt-owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: cleanPin,
          partnerName: partnerNameInput,
          partnerRole: 'شريك مؤسساتي معتمد',
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success && data?.isDecrypted) {
        if (typeof data.sessionToken === 'string') {
          setInMemoryOwnerSessionToken(data.sessionToken);
        }
        setIsPartnerDecrypted(true);
        setPartnerCertData(data);
        setShowPartnerModal(true);
        setPartnerPinInput('');
        window.dispatchEvent(new Event('dz_owner_security_state_changed'));
        return;
      }
      setPartnerPinError(
        data?.error || 'الكود الشخصي السري غير مطابق. البيانات محمية بموجب القانون 18-07.'
      );
    } catch {
      setPartnerPinError('تعذر الاتصال بخادم التحقق حالياً.');
    } finally {
      setIsDecryptingPartner(false);
    }
  };

  const handlePartnerRelock = () => {
    clearInMemoryOwnerSessionToken();
    setIsPartnerDecrypted(false);
    setPartnerCertData(null);
    setPartnerPinInput('');
    window.dispatchEvent(new Event('dz_owner_security_state_changed'));
  };

  const appendWithdrawalPersistent = (newRecord: OwnerWithdrawalRecord) => {
    const dedupeAppend = (prev: OwnerWithdrawalRecord[]) => {
      const refKey = newRecord.transactionReference || newRecord.officialBordereauNumber || newRecord.id;
      const filtered = prev.filter(
        (item) => (item.transactionReference || item.officialBordereauNumber || item.id) !== refKey
      );
      return [newRecord, ...filtered];
    };
    if (treasuryOperatingMode === 'real_production') {
      setRealWithdrawals((prev) => {
        const next = dedupeAppend(prev);
        try {
          localStorage.setItem(REAL_WITHDRAWALS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    } else {
      setWithdrawals((prev) => {
        const next = dedupeAppend(prev);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  };

  const handleRefreshPlatformProfits = async () => {
    setIsRefreshingProfits(true);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/finance/refresh-profits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        if (data.autoRightsSummary) setAutoRightsSummary(data.autoRightsSummary);
        if (data.unifiedProfit) setUnifiedProfit(data.unifiedProfit);
        setStatusNotice({
          ok: true,
          text: data.message || 'تم تحديث رصيد الخزينة الصافي ومطابقة السجلات بنجاح.',
        });
        void fetchLegalWithdrawalReadiness();
      } else {
        setStatusNotice({ ok: false, text: data?.error || 'تعذر تحديث الرصيد الآن.' });
      }
    } catch {
      setStatusNotice({ ok: false, text: 'تعذر الاتصال بالخادم لتحديث الأرباح.' });
    } finally {
      setIsRefreshingProfits(false);
    }
  };

  const handleUpdateBaridiMobSchedule = async (nextSchedule: 'daily' | 'weekly') => {
    setIsSavingSchedule(true);
    setStatusNotice(null);
    setPayoutSchedule(nextSchedule);
    try {
      const res = await fetch('/api/treasury/auto-rights/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({ payoutSchedule: nextSchedule }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data?.config) {
        setAutoRightsConfig(data.config);
        setStatusNotice({
          ok: true,
          text: data.message || 'تم تحديث جدولة السحب التلقائي بنجاح.',
        });
      }
    } catch {
      // ignore
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleActivateLegalWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLegalActivationFeedback(null);

    const candidateRip = (legalRipInput || ownerOfficialRip).replace(/\D/g, '').trim();
    const candidateCcpNum = legalCcpNumberInput.replace(/\D/g, '').trim();
    const candidateCcpKey = legalCcpKeyInput.replace(/\D/g, '').trim().padStart(2, '0');

    if (legalMethodChoice === 'baridimob') {
      if (!autoRightsConfig?.hasVerifiedBoundRip && !/^00799999\d{12}$/.test(candidateRip)) {
        setLegalActivationFeedback({
          ok: false,
          text: 'يرجى إدخال رقم BaridiMob RIP صحيح (20 رقماً تبدأ بـ 00799999).',
        });
        return;
      }
      if (candidateRip && !/^00799999\d{12}$/.test(candidateRip)) {
        setLegalActivationFeedback({
          ok: false,
          text: 'صيغة رقم بريدي موب RIP يجب أن تكون 20 رقماً تبدأ بـ 00799999.',
        });
        return;
      }
    } else if (!autoRightsConfig?.hasVerifiedBoundRip || candidateCcpNum) {
      const ccpChk = validateAlgerianCcp(candidateCcpNum, candidateCcpKey);
      if (!ccpChk.isValid) {
        setLegalActivationFeedback({
          ok: false,
          text: ccpChk.message || 'رقم CCP أو المفتاح Clé غير صالح.',
        });
        return;
      }
    }

    if (!legalDeclarationAccepted) {
      setLegalActivationFeedback({
        ok: false,
        text: 'يرجى تأكيد الإقرار القانوني (18-05 و 18-07) قبل التفعيل.',
      });
      return;
    }

    setIsActivatingLegalWithdrawal(true);
    try {
      const res = await fetch('/api/finance/legal-withdrawal/activate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          destinationMethod: legalMethodChoice,
          payoutMode: 'manual',
          baridiMobRip: legalMethodChoice === 'baridimob' ? candidateRip || undefined : undefined,
          ccpNumber: legalMethodChoice === 'ccp' ? candidateCcpNum || undefined : undefined,
          ccpKey: legalMethodChoice === 'ccp' && candidateCcpNum ? candidateCcpKey : undefined,
          legalStatusType: legalStatusTypeInput,
          registryNumber: legalRegistryInput.trim() || undefined,
          taxIdNif: legalNifInput.trim() || undefined,
          legalDeclarationAccepted,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setWithdrawalMethod(legalMethodChoice);
        if (legalMethodChoice === 'baridimob' && candidateRip) {
          setOwnerOfficialRip(candidateRip);
          setAccountNumber(candidateRip);
          setLegalRipInput('');
        }
        if (legalMethodChoice === 'ccp' && candidateCcpNum) {
          setCcpNumberInput(candidateCcpNum);
          setCcpKeyInput(candidateCcpKey);
          setLegalCcpNumberInput('');
          setLegalCcpKeyInput('');
        }
        setLegalRegistryInput('');
        setLegalNifInput('');
        setLegalReadiness({
          legalActivationReady: Boolean(data.legalActivationReady),
          canExecuteWithdrawalNow: Boolean(data.canExecuteWithdrawalNow),
          readinessScorePct: Number(data.readinessScorePct) || 100,
          steps: Array.isArray(data.steps) ? data.steps : [],
          legalProfile: data.legalProfile,
        });
        if (data.unifiedProfit) setUnifiedProfit(data.unifiedProfit);
        if (data.config) setAutoRightsConfig(data.config);
        setLegalActivationFeedback({
          ok: true,
          text: data.message || 'تم تفعيل قناة السحب للمالك بنجاح.',
        });
        void fetchAutoRightsState();
        void fetchLegalWithdrawalReadiness();
      } else {
        setLegalActivationFeedback({
          ok: false,
          text: data?.error || 'تعذر تفعيل السحب الآن.',
        });
      }
    } catch {
      setLegalActivationFeedback({ ok: false, text: 'تعذر الاتصال بخادم التفعيل.' });
    } finally {
      setIsActivatingLegalWithdrawal(false);
    }
  };

  // Ledger & financial totals
  const orderDerivedLedgerEntries: PlatformTreasuryLedgerEntry[] = orders
    .filter((ord) => {
      if ((Number(ord.platformFeeDZD) || 0) <= 0) return false;
      if (treasuryOperatingMode === 'real_production' && SEED_DEMO_ORDER_IDS.has(ord.id)) {
        return false;
      }
      return true;
    })
    .map((ord) => {
      const isSettled =
        ord.status === 'settled' ||
        ord.status === 'delivered_inspected' ||
        ord.escrowStatus === 'released_to_seller';
      return {
        id: `ORD-TRZ-${ord.id}`,
        orderId: ord.id,
        trackingCode: ord.trackingCode,
        timestamp: ord.createdAt,
        saleType: ord.saleType,
        productName: ord.productName,
        orderTotalDZD: Number(ord.totalAmountDZD) || 0,
        commissionRatePercent: Number(ord.commissionPercentage) || 0,
        commissionAmountDZD: Number(ord.platformFeeDZD) || 0,
        entryStatus: isSettled ? 'deposited_in_vault' : 'pending_clearance',
        clearanceMilestone: isSettled ? 'تم التسليم وتحرير العمولة' : ord.statusLabel || 'قيد التوصيل',
        treasuryVaultReference: `VAULT-ORD-${ord.id}`,
      };
    });

  const baseLedgerEntries =
    treasuryOperatingMode === 'real_production' ? realLedgerEntries : initialLedgerEntries;
  const activeLedgerEntries = [
    ...baseLedgerEntries,
    ...orderDerivedLedgerEntries.filter(
      (derived) => !baseLedgerEntries.some((existing) => existing.orderId === derived.orderId)
    ),
  ];
  const activeWithdrawals =
    treasuryOperatingMode === 'real_production' ? realWithdrawals : withdrawals;

  const localSettledCommissions = activeLedgerEntries
    .filter((e) => e.entryStatus === 'deposited_in_vault')
    .reduce((sum, e) => sum + (Number(e.commissionAmountDZD) || 0), 0);

  const totalPendingCommissions = activeLedgerEntries
    .filter((e) => e.entryStatus === 'pending_clearance')
    .reduce((sum, e) => sum + (Number(e.commissionAmountDZD) || 0), 0);

  const localWithdrawnByOwner = activeWithdrawals
    .filter((w) => w.status === 'transferred_successfully')
    .reduce((sum, w) => sum + (Number(w.amountDZD) || 0), 0);

  const isSyncedRealServerMode =
    treasuryOperatingMode === 'real_production' && Boolean(unifiedProfit);
  const totalSettledCommissions =
    isSyncedRealServerMode && unifiedProfit
      ? unifiedProfit.combinedGrossOwnerRightsDZD
      : localSettledCommissions;
  const totalWithdrawnByOwner =
    isSyncedRealServerMode && unifiedProfit
      ? unifiedProfit.totalWithdrawnToBaridiMobDZD
      : localWithdrawnByOwner;
  const availableToWithdraw =
    isSyncedRealServerMode && unifiedProfit
      ? Math.max(0, unifiedProfit.netWithdrawableAfterSubscriptionsDZD)
      : Math.max(0, totalSettledCommissions - totalWithdrawnByOwner);

  const filteredEntries = activeLedgerEntries.filter((entry) => {
    if (filterType === 'deposited') return entry.entryStatus === 'deposited_in_vault';
    if (filterType === 'pending') return entry.entryStatus === 'pending_clearance';
    return true;
  });

  const isWithdrawalActivated = Boolean(
    legalReadiness?.legalActivationReady && legalReadiness?.legalProfile?.activated
  );

  const openBaridiMobWithdrawalModal = (preferredMethod: 'baridimob' | 'ccp' = 'baridimob') => {
    setWithdrawalMethod(preferredMethod);
    setWithdrawalStep('details');
    setWithdrawalFormError('');
    setOtpError('');
    if (preferredMethod === 'baridimob' && ownerOfficialRip && !accountNumber.trim()) {
      setAccountNumber(ownerOfficialRip);
    }
    if (availableToWithdraw > 0) {
      setWithdrawAmount(availableToWithdraw);
    }
    setIsWithdrawModalOpen(true);
  };

  const buildWithdrawalChannelPayload = () => {
    if (withdrawalMethod === 'ccp') {
      const cleanCcp = ccpNumberInput.replace(/\D/g, '').trim();
      const cleanCle = ccpKeyInput.replace(/\D/g, '').trim().padStart(2, '0');
      return {
        method: 'ccp' as const,
        accountRef: cleanCcp,
        ccpKeyStr: cleanCle,
        bankNameStr: 'بريد الجزائر (CCP)',
        methodLbl: 'سحب يدوي عبر CCP',
      };
    }
    const cleanedDigits = accountNumber.replace(/\D/g, '').trim();
    return {
      method: 'baridimob' as const,
      accountRef: cleanedDigits,
      ccpKeyStr: cleanedDigits.slice(-2),
      bankNameStr: 'بريدي موب (BaridiMob)',
      methodLbl: 'سحب يدوي عبر بريدي موب (RIP)',
    };
  };

  const finalizeWithdrawalRecordFromServerResponse = (
    data: any,
    channelMeta: ReturnType<typeof buildWithdrawalChannelPayload>
  ) => {
    const slip = data.withdrawalSlip || {};
    const isCcp = (slip.withdrawalMethod || channelMeta.method) === 'ccp';
    const amountVal = Number(slip.amountDZD || withdrawAmount) || withdrawAmount;
    const newRecord: OwnerWithdrawalRecord = {
      id: `${isCcp ? 'WTH-CCP-' : 'WTH-BMOB-'}${String(activeWithdrawals.length + 1).padStart(3, '0')}`,
      timestamp: slip.timestamp || new Date().toLocaleString('ar-DZ'),
      amountDZD: amountVal,
      amountInWordsArabic: slip.amountInWordsArabic || numberToArabicWordsDZD(amountVal),
      withdrawalMethod: isCcp ? 'ccp' : 'baridimob',
      methodLabel: slip.methodLabel || channelMeta.methodLbl,
      beneficiaryName,
      accountReference: slip.accountReference || 'مقنّع (18-07)',
      bankOrAgencyName: slip.bankOrAgencyName || channelMeta.bankNameStr,
      status: 'transferred_successfully',
      transactionReference: slip.transactionId,
      officialBordereauNumber: slip.officialBordereauNumber,
      statutoryArticle: 'المادة 6 من القانون 18-05: سحب صافي للمالك',
      cryptoSignatureHash: slip.cryptoSignature,
      cleTested: true,
      issuedToEmailMasked: slip.issuedToEmail,
      smsPhoneMasked: slip.smsPhoneMasked || ownerVaultHealth?.authorizedPhoneMasked,
    };

    if (!isCcp && channelMeta.accountRef) setOwnerOfficialRip(channelMeta.accountRef);
    if (data.config) setAutoRightsConfig(data.config);
    if (data.unifiedProfit) setUnifiedProfit(data.unifiedProfit);

    appendWithdrawalPersistent(newRecord);
    setWithdrawalSuccessReceipt(newRecord);
    setIsWithdrawModalOpen(false);
    setWithdrawalStep('details');
    setEnteredOtp('');
    setOwnerWithdrawalCode('');
    setWithdrawalFormError('');
    void fetchAutoRightsState();
    void fetchLegalWithdrawalReadiness();
  };

  const handleRequestWithdrawalOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawalInFlightRef.current) return;
    setWithdrawalFormError('');

    if (isSyncedRealServerMode && !isWithdrawalActivated) {
      setWithdrawalFormError('يرجى تفعيل قناة السحب أولاً من تبويب «التفعيل القانوني».');
      return;
    }
    if (withdrawAmount < 100 || withdrawAmount > availableToWithdraw) {
      setWithdrawalFormError('المبلغ يجب أن يكون بين 100 د.ج والرصيد المتاح للسحب.');
      return;
    }

    const cleanDigits = accountNumber.replace(/\D/g, '').trim();
    const cleanCcpNum = ccpNumberInput.replace(/\D/g, '').trim();
    const cleanCcpKey = ccpKeyInput.replace(/\D/g, '').trim().padStart(2, '0');
    const usingBoundServerDefault =
      withdrawalMethod === 'baridimob'
        ? !cleanDigits && Boolean(autoRightsConfig?.hasVerifiedBoundRip)
        : !cleanCcpNum && Boolean(autoRightsConfig?.hasVerifiedBoundRip);

    if (!usingBoundServerDefault) {
      if (withdrawalMethod === 'baridimob' && !/^00799999\d{12}$/.test(cleanDigits)) {
        setWithdrawalFormError('يرجى إدخال رقم BaridiMob RIP صحيح (20 رقماً تبدأ بـ 00799999).');
        return;
      }
      if (withdrawalMethod === 'ccp' && !ccpValidation.isValid) {
        setWithdrawalFormError(ccpValidation.message || 'رقم CCP أو Clé غير صالح.');
        return;
      }
    }

    const hasActiveSessionToken = Boolean(getInMemoryOwnerSessionToken());
    const cleanSecret = ownerWithdrawalCode.trim();
    if (!hasActiveSessionToken && !cleanSecret) {
      setWithdrawalFormError('يرجى إدخال الكود الشخصي السري للمالك.');
      return;
    }

    withdrawalInFlightRef.current = true;
    setIsSendingOtp(true);
    setOtpError('');

    const channelMeta = buildWithdrawalChannelPayload();
    const sessionId = getOwnerWithdrawalSessionId();

    try {
      if (!hasActiveSessionToken) {
        const secretCheck = await verifyOwnerPersonalCodeDetailed(cleanSecret);
        if (!secretCheck.verified) {
          setWithdrawalFormError(secretCheck.error || 'الكود الشخصي غير مطابق.');
          return;
        }
      }

      const authRequestBody = {
        amountDZD: Math.round(withdrawAmount),
        withdrawalMethod,
        payoutMode: 'manual',
        accountReference: withdrawalMethod === 'baridimob' ? cleanDigits || undefined : undefined,
        ccpNumber: withdrawalMethod === 'ccp' ? cleanCcpNum || undefined : undefined,
        ccpKey: withdrawalMethod === 'ccp' && cleanCcpNum ? cleanCcpKey : undefined,
        beneficiaryName,
        legalDeclarationAccepted: true,
        ownerPersonalCode: cleanSecret || undefined,
        clientSessionId: sessionId,
      };

      const res = await fetch('/api/security/owner-withdrawal-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getPrivilegedAuthHeaders() },
        body: JSON.stringify(authRequestBody),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success || !data.challengeId || !data.deviceBindingToken) {
        setWithdrawalFormError(data?.error || 'تعذر التحقق الأمني من طلب السحب.');
        return;
      }

      const needsOtp = Boolean(data.requiresOtp || data.requiresSmsOtp || data.requiresEmailOtp);
      if (!needsOtp && data.vaultExecutionProof) {
        setIsExecutingWithdrawal(true);
        try {
          const execRes = await fetch('/api/finance/execute-real-withdrawal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getPrivilegedAuthHeaders() },
            body: JSON.stringify({
              ...authRequestBody,
              bankOrAgencyName: channelMeta.bankNameStr,
              cle: channelMeta.ccpKeyStr || undefined,
              challengeId: data.challengeId,
              otpCode: '',
              vaultExecutionProof: data.vaultExecutionProof,
              deviceBindingToken: data.deviceBindingToken,
            }),
          });
          const execData = await safeReadJsonBody<any>(execRes);
          if (execRes.ok && execData?.success && execData?.withdrawalSlip) {
            finalizeWithdrawalRecordFromServerResponse(execData, channelMeta);
            return;
          }
          setWithdrawalFormError(execData?.error || 'تعذر تنفيذ السحب الآن.');
          return;
        } finally {
          setIsExecutingWithdrawal(false);
        }
      }

      setWithdrawalChallengeId(data.challengeId);
      setDeviceBindingToken(data.deviceBindingToken);
      setVaultExecutionProof(typeof data.vaultExecutionProof === 'string' ? data.vaultExecutionProof : '');
      setChallengeExpiresAtMs(Number(data.expiresAtMs) || Date.now() + 300_000);
      setEnteredOtp('');
      setOtpSentNotice(data);
      setWithdrawalStep('otp_verification');
    } catch {
      setWithdrawalFormError('تعذر الاتصال بخادم التفويض المالي.');
    } finally {
      withdrawalInFlightRef.current = false;
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtpAndExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawalInFlightRef.current) return;
    const cleanOtp = enteredOtp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError('يرجى إدخال رمز التأكيد المكون من 6 أرقام.');
      return;
    }

    withdrawalInFlightRef.current = true;
    setIsExecutingWithdrawal(true);
    setOtpError('');
    const channelMeta = buildWithdrawalChannelPayload();

    try {
      const res = await fetch('/api/finance/execute-real-withdrawal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getPrivilegedAuthHeaders() },
        body: JSON.stringify({
          amountDZD: Math.round(withdrawAmount),
          withdrawalMethod,
          payoutMode: 'manual',
          accountReference: withdrawalMethod === 'baridimob' ? channelMeta.accountRef || undefined : undefined,
          ccpNumber: withdrawalMethod === 'ccp' ? channelMeta.accountRef || undefined : undefined,
          ccpKey: withdrawalMethod === 'ccp' && channelMeta.accountRef ? channelMeta.ccpKeyStr : undefined,
          beneficiaryName,
          bankOrAgencyName: channelMeta.bankNameStr,
          cle: channelMeta.ccpKeyStr || undefined,
          legalDeclarationAccepted: true,
          challengeId: withdrawalChallengeId,
          otpCode: cleanOtp,
          vaultExecutionProof,
          deviceBindingToken,
          clientSessionId: getOwnerWithdrawalSessionId(),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success && data?.withdrawalSlip) {
        finalizeWithdrawalRecordFromServerResponse(data, channelMeta);
        return;
      }
      setOtpError(data?.error || 'رمز التأكيد غير صحيح أو منتهي الصلاحية.');
    } catch {
      setOtpError('فشل الاتصال بخادم السحب.');
    } finally {
      withdrawalInFlightRef.current = false;
      setIsExecutingWithdrawal(false);
    }
  };

  const partnerDecryptionModal = showPartnerModal ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-5 text-right">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2 font-bold text-stone-900">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <span>بوابة فك التشفير للشركاء والمؤسسات</span>
          </div>
          <button
            type="button"
            onClick={() => setShowPartnerModal(false)}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 font-bold text-sm"
          >
            ✕
          </button>
        </div>

        {isPartnerDecrypted ? (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
              <div className="font-bold text-emerald-900">تم التوثيق بنجاح وفق القانون 18-07</div>
              <div className="flex justify-between">
                <span className="text-stone-600">صاحب المنصة:</span>
                <strong className="text-stone-900">
                  {partnerCertData?.ownerIdentity?.fullName || 'خريفي عبد الحكيم'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">البريد المحمي:</span>
                <span className="font-mono text-stone-800">
                  {partnerCertData?.ownerIdentity?.officialEmail || 'محمي'}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-stone-900 text-white rounded-xl font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة</span>
              </button>
              <button
                type="button"
                onClick={handlePartnerRelock}
                className="px-4 py-2.5 bg-stone-100 text-stone-700 rounded-xl font-bold"
              >
                إعادة القفل
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePartnerDecrypt} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-stone-700 mb-1">اسم الهيئة الشريكة:</label>
              <input
                type="text"
                value={partnerNameInput}
                onChange={(e) => setPartnerNameInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-stone-900"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-stone-700 mb-1">الكود الشخصي السري للمالك:</label>
              <input
                type="password"
                autoComplete="off"
                value={partnerPinInput}
                onChange={(e) => {
                  setPartnerPinInput(e.target.value);
                  if (partnerPinError) setPartnerPinError('');
                }}
                placeholder="الكود الشخصي للمالك..."
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono text-center tracking-widest"
                required
              />
              {partnerPinError && <p className="text-red-600 font-bold mt-1.5">{partnerPinError}</p>}
            </div>
            <button
              type="submit"
              disabled={isDecryptingPartner}
              className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold"
            >
              {isDecryptingPartner ? 'جارٍ التحقق...' : 'فك التشفير للشريك'}
            </button>
          </form>
        )}
      </div>
    </div>
  ) : null;

  // =========================================================================
  // LOCKED GATE (Minimal, calm, Law 18-07 safe, same personal passcode)
  // =========================================================================
  if (!isOwnerUnlocked) {
    return (
      <>
        <div dir="rtl" className="max-w-xl mx-auto px-4 py-14 text-center">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-8 space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-stone-950">خزينة صاحب المنصة</h1>
              <p className="text-stone-600 text-xs sm:text-sm leading-relaxed">
                مخصصة حصرياً لصاحب المنصة لإدارة الرصيد والسحب عبر الكود الشخصي السري، ومعزولة تماماً عن الزوار والتجار وفق القانون 18-07.
              </p>
            </div>

            <form onSubmit={handleUnlockOwnerVault} className="space-y-4 pt-3 border-t border-stone-100 text-right">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {isFirstRunSetupRequired
                    ? 'تعيين الكود الشخصي للمالك لأول مرة (8 أحرف على الأقل):'
                    : 'الكود الشخصي السري للمالك:'}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    autoComplete="off"
                    value={ownerPinInput}
                    onChange={(e) => {
                      setOwnerPinInput(e.target.value);
                      if (ownerPinError) setOwnerPinError('');
                    }}
                    placeholder="اكتب الكود الشخصي للمالك..."
                    className="w-full pl-4 pr-10 py-3 bg-stone-50 border border-stone-300 rounded-xl text-center text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-stone-900 focus:bg-white"
                  />
                  <KeyRound className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
                {ownerPinError && <p className="text-xs text-red-600 font-bold mt-2">{ownerPinError}</p>}
              </div>

              <button
                type="submit"
                disabled={isVerifyingOwnerPin}
                className="w-full py-3.5 px-6 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-500 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm cursor-pointer"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                <span>
                  {isVerifyingOwnerPin
                    ? 'جارٍ التحقق...'
                    : isFirstRunSetupRequired
                      ? 'حفظ الكود وفتح الخزينة'
                      : 'فتح خزينة المالك'}
                </span>
              </button>

              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setPartnerPinInput('');
                    setPartnerPinError('');
                    setShowPartnerModal(true);
                  }}
                  className="text-xs text-stone-500 hover:text-stone-900 underline font-medium cursor-pointer"
                >
                  بوابة فك التشفير للشركاء الرسميين
                </button>
              </div>
            </form>
          </div>
        </div>
        {partnerDecryptionModal}
      </>
    );
  }

  // =========================================================================
  // UNLOCKED OWNER TREASURY (Clean, Concise, 3 Focused Tabs Only)
  // =========================================================================
  return (
    <div dir="rtl" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Compact Header */}
      <div className="bg-stone-900 text-white rounded-2xl p-5 sm:p-6 border border-stone-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400">
            <span className="text-amber-300 font-bold">خزينة المالك الشخصية</span>
            <span aria-hidden="true">·</span>
            <span>عمولة 1%–1.5% جملة و 3% تجزئة</span>
            <span aria-hidden="true">·</span>
            <span>ضرائب مباشرة 0 د.ج</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            إدارة رصيد المنصة والسحب عبر بريد الجزائر (CCP وبريدي موب)
          </h1>
          {ownerVaultHealth && (
            <p className="text-[11px] text-stone-400 font-mono">
              جلسة المالك نشطة ({ownerVaultHealth.authorizedEmailMasked}) · السحوبات الموثقة:{' '}
              {ownerVaultHealth.verifiedWithdrawalsCount}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex rounded-xl p-1 bg-stone-800 border border-stone-700 text-xs">
            <button
              type="button"
              onClick={() => handleToggleTreasuryMode('real_production')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                treasuryOperatingMode === 'real_production'
                  ? 'bg-emerald-600 text-white'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              الرصيد الحقيقي
            </button>
            <button
              type="button"
              onClick={() => handleToggleTreasuryMode('sandbox_simulation')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                treasuryOperatingMode === 'sandbox_simulation'
                  ? 'bg-stone-600 text-white'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              تجريبي
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleRefreshPlatformProfits()}
            disabled={isRefreshingProfits}
            className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingProfits ? 'animate-spin' : ''}`} />
            <span>تحديث الأرباح</span>
          </button>

          <button
            type="button"
            onClick={handleLockOwnerVault}
            className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>قفل الخزينة</span>
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            statusNotice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {statusNotice.text}
        </div>
      )}

      {/* 4 Essential Owner Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-xl border-2 border-emerald-500 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold mb-1.5">
            <span>الرصيد المتاح للسحب</span>
            <Wallet className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 font-mono tabular-nums">
            {availableToWithdraw.toLocaleString('ar-DZ')} <span className="text-xs font-medium">د.ج</span>
          </div>
          <div className="text-[11px] text-emerald-700 mt-1">صافي بعد السيرفر والاشتراكات</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold mb-1.5">
            <span>إجمالي العمولات المودعة</span>
            <Building2 className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 font-mono tabular-nums">
            {totalSettledCommissions.toLocaleString('ar-DZ')} <span className="text-xs font-medium">د.ج</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">صفقات مكتملة ومسواة</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold mb-1.5">
            <span>عمولات قيد التوصيل</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-700 font-mono tabular-nums">
            {totalPendingCommissions.toLocaleString('ar-DZ')} <span className="text-xs font-medium">د.ج</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">تدخل الخزينة عند التسليم</div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-stone-200 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold mb-1.5">
            <span>إجمالي المسحوب للمالك</span>
            <ArrowUpRight className="w-4 h-4 text-stone-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-stone-900 font-mono tabular-nums">
            {totalWithdrawnByOwner.toLocaleString('ar-DZ')} <span className="text-xs font-medium">د.ج</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">{activeWithdrawals.length} تحويلات موثقة</div>
        </div>
      </div>

      {/* 3 Focused Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200 text-xs font-bold">
          <button
            type="button"
            data-testid="tab-withdrawal-module"
            onClick={() => setActiveTreasuryTab('withdrawal_module')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              activeTreasuryTab === 'withdrawal_module'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-950'
            }`}
          >
            <ArrowDownToLine className="w-4 h-4 text-emerald-400" />
            <span>السحب وبريد الجزائر (CCP وبريدي موب)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTreasuryTab('statutory_distribution')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              activeTreasuryTab === 'statutory_distribution'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-950'
            }`}
          >
            <Scale className="w-4 h-4 text-amber-400" />
            <span>تفعيل السحب والالتزامات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTreasuryTab('ledger')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              activeTreasuryTab === 'ledger'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-950'
            }`}
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <span>دفتر العمولات والسحوبات</span>
          </button>
        </div>

        {treasuryOperatingMode === 'real_production' &&
          (realLedgerEntries.length > 0 || realWithdrawals.length > 0) && (
            <div className="flex items-center gap-2 text-xs">
              {!isConfirmingResetReal ? (
                <button
                  type="button"
                  onClick={() => setIsConfirmingResetReal(true)}
                  className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-rose-50 text-stone-600 hover:text-rose-700 font-semibold cursor-pointer"
                >
                  تصفير السجل المحلي (0 د.ج)
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleResetRealTreasury}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                  >
                    تأكيد التصفير
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingResetReal(false)}
                    className="px-3 py-1.5 rounded-lg bg-stone-200 text-stone-800 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </>
              )}
            </div>
          )}
      </div>

      {/* TAB 1: BaridiMob / CCP Withdrawal Hub */}
      {activeTreasuryTab === 'withdrawal_module' && (
        <div className="space-y-6">
          <TreasuryWithdrawalModule
            availableToWithdrawDZD={availableToWithdraw}
            payoutSchedule={payoutSchedule}
            isSavingSchedule={isSavingSchedule}
            legalActivationReady={Boolean(legalReadiness?.legalActivationReady)}
            legalProfileActivated={Boolean(legalReadiness?.legalProfile?.activated)}
            legalStatusLabelAr={legalReadiness?.legalProfile?.legalStatusLabelAr}
            threeMonthFreeExemptionActive={
              legalReadiness?.legalProfile?.threeMonthFreeExemptionActive ??
              unifiedProfit?.threeMonthFreeExemptionActive ??
              true
            }
            autoRightsConfig={autoRightsConfig}
            withdrawals={activeWithdrawals}
            ownerEmailMasked={ownerVaultHealth?.authorizedEmailMasked || 'محمي'}
            onChangeSchedule={handleUpdateBaridiMobSchedule}
            onWithdrawalCompleted={(newRecord, serverData) => {
              if (serverData?.config) setAutoRightsConfig(serverData.config);
              if (serverData?.unifiedProfit) setUnifiedProfit(serverData.unifiedProfit);
              appendWithdrawalPersistent(newRecord);
              setWithdrawalSuccessReceipt(newRecord);
              void fetchAutoRightsState();
              void fetchLegalWithdrawalReadiness();
            }}
            onSelectReceipt={(record) => setWithdrawalSuccessReceipt(record)}
            onAccountsUpdated={(data) => {
              if (data.config) setAutoRightsConfig(data.config);
              if (data.legalReadiness) {
                setLegalReadiness({
                  legalActivationReady: Boolean(data.legalReadiness.legalActivationReady),
                  canExecuteWithdrawalNow: Boolean(data.legalReadiness.canExecuteWithdrawalNow),
                  readinessScorePct: Number(data.legalReadiness.readinessScorePct) || 0,
                  steps: Array.isArray(data.legalReadiness.steps) ? data.legalReadiness.steps : [],
                  legalProfile: data.legalReadiness.legalProfile,
                });
              }
              void fetchAutoRightsState();
              void fetchLegalWithdrawalReadiness();
            }}
          />
        </div>
      )}

      {/* TAB 2: Clean Legal Activation & Server Priority Only */}
      {activeTreasuryTab === 'statutory_distribution' && (
        <div
          id="legal-withdrawal-activation-panel"
          data-testid="legal-withdrawal-activation-panel"
          className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                تفعيل قناة السحب القانونية والربط البريدي (CCP / بريدي موب)
              </h2>
              <p className="text-xs text-stone-600 mt-0.5">
                الشهر الأول للاشتراكات معفى (0 د.ج)، وتُسوى تكاليف السيرفر أولاً عند تحقق السيولة دون أي دين على المالك.
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                isWithdrawalActivated
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {isWithdrawalActivated
                ? `مفعّل (${legalReadiness?.readinessScorePct ?? 100}%)`
                : 'بانتظار التفعيل'}
            </span>
          </div>

          {unifiedProfit && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                <div className="text-stone-500">حقوق المنصة الإجمالية</div>
                <div className="text-lg font-black text-stone-900 font-mono mt-1">
                  {unifiedProfit.combinedGrossOwnerRightsDZD.toLocaleString('ar-DZ')} د.ج
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                <div className="text-stone-500">مسدد أولاً للسيرفر والاشتراكات</div>
                <div className="text-lg font-black text-stone-900 font-mono mt-1">
                  {unifiedProfit.subscriptionsDeductedFirstDZD.toLocaleString('ar-DZ')} د.ج
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-emerald-800">صافي المالك الجاهز للسحب</div>
                <div className="text-lg font-black text-emerald-900 font-mono mt-1">
                  {unifiedProfit.netWithdrawableAfterSubscriptionsDZD.toLocaleString('ar-DZ')} د.ج
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleActivateLegalWithdrawal} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-stone-700 mb-1">الصفة القانونية:</label>
                <select
                  value={legalStatusTypeInput}
                  onChange={(e) => setLegalStatusTypeInput(e.target.value as any)}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white font-semibold"
                >
                  <option value="auto_entrepreneur">بطاقة المقاول الذاتي (ANAE)</option>
                  <option value="eurl_sarl_cnrc">شركة مسجلة (CNRC)</option>
                  <option value="etablissement_personne_physique">مؤسسة تجارية فردية</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-stone-700 mb-1">السجل / البطاقة (اختياري):</label>
                <input
                  type="text"
                  dir="ltr"
                  value={legalRegistryInput}
                  onChange={(e) => setLegalRegistryInput(e.target.value)}
                  placeholder={legalReadiness?.legalProfile?.maskedRegistryNumber || 'ANAE / CNRC'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono text-left"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-700 mb-1">التعريف الجبائي NIF (اختياري):</label>
                <input
                  type="text"
                  dir="ltr"
                  value={legalNifInput}
                  onChange={(e) => setLegalNifInput(e.target.value.replace(/[^\d]/g, '').slice(0, 20))}
                  placeholder={legalReadiness?.legalProfile?.maskedTaxIdNif || '15–20 رقماً'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono text-left"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setLegalMethodChoice('baridimob')}
                className={`px-3.5 py-2 rounded-xl border font-bold cursor-pointer ${
                  legalMethodChoice === 'baridimob'
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200'
                }`}
              >
                بريدي موب (BaridiMob RIP)
              </button>
              <button
                type="button"
                onClick={() => setLegalMethodChoice('ccp')}
                className={`px-3.5 py-2 rounded-xl border font-bold cursor-pointer ${
                  legalMethodChoice === 'ccp'
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200'
                }`}
              >
                بريد الجزائر (CCP + Clé)
              </button>
            </div>

            {legalMethodChoice === 'baridimob' ? (
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  رقم بريدي موب (20 رقماً تبدأ بـ 00799999):
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={legalRipInput}
                  onChange={(e) => setLegalRipInput(e.target.value.replace(/[^\d\s]/g, ''))}
                  placeholder={autoRightsConfig?.maskedDestinationRip || '00799999xxxxxxxxxxxx'}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono text-left"
                />
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-bold text-stone-700 mb-1">رقم CCP:</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={legalCcpNumberInput}
                    onChange={(e) => setLegalCcpNumberInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="رقم CCP..."
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono text-left"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">المفتاح (Clé):</label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={2}
                    value={legalCcpKeyInput}
                    onChange={(e) => setLegalCcpKeyInput(e.target.value.replace(/\D/g, '').slice(0, 2))}
                    placeholder="XX"
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono text-center"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-100">
              <label className="flex items-center gap-2 cursor-pointer text-stone-700">
                <input
                  type="checkbox"
                  checked={legalDeclarationAccepted}
                  onChange={(e) => setLegalDeclarationAccepted(e.target.checked)}
                  className="rounded border-stone-400"
                />
                <span>أؤكد الامتثال للقانون 18-05 (ملابس فقط، 0 د.ج مسؤولية) وحماية الخصوصية 18-07.</span>
              </label>

              <button
                type="submit"
                disabled={isActivatingLegalWithdrawal}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl cursor-pointer disabled:opacity-60"
              >
                {isActivatingLegalWithdrawal ? 'جارٍ التفعيل...' : 'حفظ وتفعيل السحب'}
              </button>
            </div>

            {legalActivationFeedback && (
              <div
                className={`p-3 rounded-xl border font-semibold ${
                  legalActivationFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {legalActivationFeedback.text}
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 3: Commission Ledger & Withdrawals History */}
      {activeTreasuryTab === 'ledger' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
              <div>
                <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-600" />
                  <span>سجل دخول العمولات</span>
                </h2>
              </div>
              <div className="flex items-center bg-stone-100 p-1 rounded-lg text-xs font-semibold">
                {(
                  [
                    { id: 'all', label: `الكل (${activeLedgerEntries.length})` },
                    { id: 'deposited', label: 'مودعة' },
                    { id: 'pending', label: 'معلقة' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterType(f.id)}
                    className={`px-3 py-1 rounded-md cursor-pointer ${
                      filterType === f.id ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <div className="py-10 text-center text-xs text-stone-500">
                لا توجد قيود عمولات مسجلة حالياً في هذا الوضع.
              </div>
            ) : (
              <div className="divide-y divide-stone-100 mt-2">
                {filteredEntries.map((entry) => (
                  <div key={entry.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-stone-800">{entry.orderId}</span>
                        <span className="font-semibold text-stone-700">{entry.productName}</span>
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {entry.timestamp} · {entry.clearanceMilestone}
                      </div>
                    </div>
                    <div className="text-left shrink-0">
                      <div className="font-black text-stone-900 font-mono">
                        +{entry.commissionAmountDZD.toLocaleString('ar-DZ')} د.ج
                      </div>
                      <div className="text-[10px] text-stone-500">
                        {entry.entryStatus === 'deposited_in_vault' ? 'مودعة بالخزينة' : 'قيد التسليم'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3 text-xs">
              <div className="font-bold text-stone-900 flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-amber-700" />
                <span>سحب يدوي سريع للمالك</span>
              </div>
              <p className="text-stone-700">
                المتاح الآن: <strong className="font-mono">{availableToWithdraw.toLocaleString('ar-DZ')} د.ج</strong>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openBaridiMobWithdrawalModal('ccp')}
                  disabled={!isWithdrawalActivated || availableToWithdraw < 100}
                  className="py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-300 text-white font-bold cursor-pointer disabled:cursor-not-allowed"
                >
                  سحب CCP
                </button>
                <button
                  type="button"
                  onClick={() => openBaridiMobWithdrawalModal('baridimob')}
                  disabled={!isWithdrawalActivated || availableToWithdraw < 100}
                  className="py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-white font-bold cursor-pointer disabled:cursor-not-allowed"
                >
                  سحب بريدي موب
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-stone-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-stone-500" />
                  <span>سجل السحوبات السابقة</span>
                </h3>
                <span className="font-mono text-stone-500">{activeWithdrawals.length}</span>
              </div>
              {activeWithdrawals.length === 0 ? (
                <div className="py-4 text-center text-stone-400">لا توجد سحوبات منفذة بعد.</div>
              ) : (
                <div className="space-y-2.5">
                  {activeWithdrawals.map((w) => (
                    <div key={w.id} className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-stone-900 font-mono">
                          {w.amountDZD.toLocaleString('ar-DZ')} د.ج
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700">تم التحويل</span>
                      </div>
                      <div className="text-[11px] text-stone-600">{w.methodLabel}</div>
                      <button
                        type="button"
                        onClick={() => setWithdrawalSuccessReceipt(w)}
                        className="text-[11px] text-amber-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>عرض سند الصرف</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manual Withdrawal Modal */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-5 text-right max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="font-bold text-stone-900 flex items-center gap-2">
                <Landmark className="w-5 h-5 text-emerald-700" />
                <span>سحب عوائد المالك ({withdrawalMethod === 'ccp' ? 'CCP' : 'بريدي موب'})</span>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 font-bold"
              >
                ✕
              </button>
            </div>

            {withdrawalStep === 'details' ? (
              <form onSubmit={handleRequestWithdrawalOtp} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWithdrawalMethod('baridimob')}
                    className={`p-2.5 rounded-xl border font-bold ${
                      withdrawalMethod === 'baridimob'
                        ? 'bg-stone-900 text-amber-300 border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200'
                    }`}
                  >
                    بريدي موب RIP
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithdrawalMethod('ccp')}
                    className={`p-2.5 rounded-xl border font-bold ${
                      withdrawalMethod === 'ccp'
                        ? 'bg-stone-900 text-amber-300 border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200'
                    }`}
                  >
                    بريد الجزائر CCP
                  </button>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    المبلغ (المتاح: {availableToWithdraw.toLocaleString('ar-DZ')} د.ج):
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={Math.max(100, availableToWithdraw)}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-bold font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">المستفيد:</label>
                  <input
                    type="text"
                    value={beneficiaryName}
                    onChange={(e) => setBeneficiaryName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                    required
                  />
                </div>

                {withdrawalMethod === 'baridimob' ? (
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      رقم RIP (أو اتركه فارغاً للحساب المربوط):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value.replace(/[^\d\s]/g, ''))}
                      placeholder={autoRightsConfig?.maskedDestinationRip || '00799999xxxxxxxxxxxx'}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-left"
                    />
                    {accountNumber.trim().length > 0 && (
                      <div
                        className={`text-[11px] mt-1 ${
                          ripValidation.isValid ? 'text-emerald-700 font-semibold' : 'text-stone-600'
                        }`}
                      >
                        {ripValidation.isValid
                          ? 'رقم بريدي موب (RIP) صحيح ✓'
                          : ripValidation.errorMessage}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="block font-bold text-stone-700 mb-1">رقم CCP:</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={ccpNumberInput}
                        onChange={(e) => setCcpNumberInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-left"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Clé:</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={2}
                        value={ccpKeyInput}
                        onChange={(e) => setCcpKeyInput(e.target.value.replace(/\D/g, '').slice(0, 2))}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-center"
                      />
                    </div>
                  </div>
                )}

                {!Boolean(getInMemoryOwnerSessionToken()) && (
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">الكود الشخصي للمالك:</label>
                    <input
                      type="password"
                      autoComplete="off"
                      value={ownerWithdrawalCode}
                      onChange={(e) => setOwnerWithdrawalCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono text-center"
                      required
                    />
                  </div>
                )}

                {withdrawalFormError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{withdrawalFormError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSendingOtp || isExecutingWithdrawal || withdrawAmount < 100}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-white font-bold rounded-xl cursor-pointer"
                >
                  {isSendingOtp || isExecutingWithdrawal ? 'جارٍ التنفيذ...' : 'تأكيد وتنفيذ السحب اليدوي'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtpAndExecute} className="space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold">
                    <Smartphone className="w-4 h-4" />
                    <span>أدخل رمز التأكيد (6 أرقام)</span>
                  </span>
                  <span className="font-mono font-bold">
                    {String(Math.floor(otpRemainingSeconds / 60)).padStart(2, '0')}:
                    {String(otpRemainingSeconds % 60).padStart(2, '0')}
                  </span>
                </div>
                {otpSentNotice?.smsNotice && (
                  <p className="text-[11px] text-stone-600">{otpSentNotice.smsNotice}</p>
                )}
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full py-3 text-center text-xl font-mono tracking-widest rounded-xl border border-stone-300"
                  required
                />
                {otpError && <p className="text-red-600 font-bold">{otpError}</p>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={isExecutingWithdrawal}
                    className="flex-1 py-3 bg-emerald-700 text-white font-bold rounded-xl"
                  >
                    {isExecutingWithdrawal ? 'جارٍ التحويل...' : 'تأكيد السحب'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWithdrawalStep('details')}
                    className="px-4 py-3 bg-stone-100 text-stone-700 font-bold rounded-xl"
                  >
                    رجوع
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Printable Official Bordereau Receipt */}
      {withdrawalSuccessReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4 text-right text-xs">
            <div className="text-center border-b border-stone-200 pb-3 space-y-1">
              <div className="font-bold text-stone-900 text-sm">سند صرف وتحويل مالي للمالك</div>
              <div className="font-mono text-[11px] text-stone-500">
                {withdrawalSuccessReceipt.officialBordereauNumber}
              </div>
            </div>

            <div className="space-y-2 bg-stone-50 p-4 rounded-xl border border-stone-200">
              <div className="flex justify-between">
                <span className="text-stone-500">المبلغ:</span>
                <strong className="text-emerald-800 font-mono text-base">
                  {withdrawalSuccessReceipt.amountDZD.toLocaleString('ar-DZ')} د.ج
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">المستفيد:</span>
                <span className="font-bold">{withdrawalSuccessReceipt.beneficiaryName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">القناة:</span>
                <span>{withdrawalSuccessReceipt.methodLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">الحساب:</span>
                <span className="font-mono">{withdrawalSuccessReceipt.accountReference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">رقم المعاملة:</span>
                <span className="font-mono">{withdrawalSuccessReceipt.transactionReference}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-stone-900 text-white rounded-xl font-bold flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة السند</span>
              </button>
              <button
                type="button"
                onClick={() => setWithdrawalSuccessReceipt(null)}
                className="px-5 py-2.5 bg-stone-100 text-stone-700 rounded-xl font-bold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {partnerDecryptionModal}
    </div>
  );
};
