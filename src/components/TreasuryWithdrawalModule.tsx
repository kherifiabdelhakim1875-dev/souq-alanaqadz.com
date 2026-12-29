import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  Printer,
  RefreshCw,
  Scale,
  ShieldCheck,
  Smartphone,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  AutoPlatformRightsConfig,
  BaridiMobGatewayStatus,
  LinkedPostalAccountRecord,
  OwnerWithdrawalRecord,
} from '../types';
import {
  numberToArabicWordsDZD,
  validateAlgerianBaridiMobRip,
  validateAlgerianCcp,
} from '../utils/algerianBanking';
import {
  getInMemoryOwnerSessionToken,
  getOwnerWithdrawalSessionId,
  getPrivilegedAuthHeaders,
  verifyOwnerPersonalCodeDetailed,
} from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';

const ALGERIAN_WILAYAS = [
  '16 - الجزائر العاصمة',
  '19 - سطيف',
  '31 - وهران',
  '25 - قسنطينة',
  '09 - البليدة',
  '23 - عنابة',
  '15 - تيزي وزو',
  '06 - بجاية',
  '13 - تلمسان',
  '05 - باتنة',
  '34 - برج بوعريريج',
  '04 - أم البواقي',
  '35 - بومرداس',
  '42 - تيبازة',
  '07 - بسكرة',
  '30 - ورقلة',
  '11 - تمنراست',
];

export interface TreasuryWithdrawalModuleProps {
  availableToWithdrawDZD: number;
  payoutSchedule: 'daily' | 'weekly';
  isSavingSchedule?: boolean;
  legalActivationReady: boolean;
  legalProfileActivated: boolean;
  legalStatusLabelAr?: string;
  threeMonthFreeExemptionActive?: boolean;
  autoRightsConfig: AutoPlatformRightsConfig | null;
  withdrawals: OwnerWithdrawalRecord[];
  ownerEmailMasked: string;
  onChangeSchedule: (next: 'daily' | 'weekly') => Promise<void> | void;
  onWithdrawalCompleted: (record: OwnerWithdrawalRecord, serverData: any) => void;
  onSelectReceipt: (record: OwnerWithdrawalRecord) => void;
  onAccountsUpdated: (data: { config?: AutoPlatformRightsConfig; legalReadiness?: any }) => void;
}

export const TreasuryWithdrawalModule: React.FC<TreasuryWithdrawalModuleProps> = ({
  availableToWithdrawDZD,
  payoutSchedule,
  isSavingSchedule = false,
  legalActivationReady,
  legalProfileActivated,
  legalStatusLabelAr,
  threeMonthFreeExemptionActive = true,
  autoRightsConfig,
  withdrawals,
  ownerEmailMasked,
  onChangeSchedule,
  onWithdrawalCompleted,
  onSelectReceipt,
  onAccountsUpdated,
}) => {
  const [accounts, setAccounts] = useState<LinkedPostalAccountRecord[]>([]);
  const [gatewayStatus, setGatewayStatus] = useState<BaridiMobGatewayStatus | null>(null);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [selectedLinkedAccountId, setSelectedLinkedAccountId] = useState<string>('');
  const [useQuickManualEntry, setUseQuickManualEntry] = useState<boolean>(false);
  const [diagnosticReport, setDiagnosticReport] = useState<{
    internalLedgerWithdrawalWorks: boolean;
    liveExternalBankApiConnected: boolean;
    settlementExecutionMode: string;
    honestSummaryAr: string;
    checks: Array<{
      id: string;
      titleAr: string;
      passed: boolean;
      statusAr: string;
      detailAr: string;
    }>;
    verifiedStepByStepGuideAr: string[];
  } | null>(null);
  const [isLoadingDiagnostic, setIsLoadingDiagnostic] = useState(false);

  // Account Linking & Verification Form State (BaridiMob RIP + Algérie Poste CCP)
  const [linkMethod, setLinkMethod] = useState<'baridimob' | 'ccp'>('baridimob');
  const [linkRipInput, setLinkRipInput] = useState('');
  const [linkCcpNumberInput, setLinkCcpNumberInput] = useState('');
  const [linkCcpKeyInput, setLinkCcpKeyInput] = useState('');
  const [linkHolderName, setLinkHolderName] = useState('');
  const [linkWilaya, setLinkWilaya] = useState('16 - الجزائر العاصمة');
  const [linkLegalStatusType, setLinkLegalStatusType] = useState<
    'auto_entrepreneur' | 'eurl_sarl_cnrc' | 'etablissement_personne_physique'
  >('auto_entrepreneur');
  const [linkRegistryNumber, setLinkRegistryNumber] = useState('');
  const [linkTaxIdNif, setLinkTaxIdNif] = useState('');
  const [linkLegalAccepted, setLinkLegalAccepted] = useState<boolean>(
    Boolean(legalActivationReady || legalProfileActivated)
  );
  const [linkSetAsDefault, setLinkSetAsDefault] = useState(true);
  const [isLinkingAccount, setIsLinkingAccount] = useState(false);
  const [linkFeedback, setLinkFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [rowBusyAccountId, setRowBusyAccountId] = useState<string | null>(null);

  // SMS Confirmation Phone Binding State (Owner-only masked per Law 18-07)
  const [phoneBindInput, setPhoneBindInput] = useState('');
  const [isBindingPhone, setIsBindingPhone] = useState(false);
  const [phoneBindFeedback, setPhoneBindFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Withdrawal Execution Panel State (Manual BaridiMob RIP + Algérie Poste CCP)
  const [withdrawAmount, setWithdrawAmount] = useState<number>(() =>
    availableToWithdrawDZD >= 100 ? availableToWithdrawDZD : 100
  );
  const [quickMethod, setQuickMethod] = useState<'baridimob' | 'ccp'>('baridimob');
  const [quickAccountInput, setQuickAccountInput] = useState('');
  const [quickCcpNumberInput, setQuickCcpNumberInput] = useState('');
  const [quickCcpKeyInput, setQuickCcpKeyInput] = useState('');
  const [quickBeneficiaryName, setQuickBeneficiaryName] = useState('إدارة المنصة المعتمدة');
  const [withdrawLegalAccepted, setWithdrawLegalAccepted] = useState<boolean>(
    Boolean(legalActivationReady || legalProfileActivated)
  );
  const [ownerSecretFallback, setOwnerSecretFallback] = useState('');

  // OTP / Anti-Clone Challenge State
  const [executionStep, setExecutionStep] = useState<'form' | 'otp'>('form');
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [executionSuccessNote, setExecutionSuccessNote] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [deviceBindingToken, setDeviceBindingToken] = useState('');
  const [challengeExpiresAtMs, setChallengeExpiresAtMs] = useState(0);
  const [otpRemainingSec, setOtpRemainingSec] = useState(0);
  const [otpAttemptsRemaining, setOtpAttemptsRemaining] = useState(3);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpDeliveryNotice, setOtpDeliveryNotice] = useState<string | null>(null);
  const [otpRequiresSms, setOtpRequiresSms] = useState<boolean>(false);
  const [otpPhoneMaskedLabel, setOtpPhoneMaskedLabel] = useState<string>('');
  const [isActivatingFirst, setIsActivatingFirst] = useState(false);
  const [activationFirstFeedback, setActivationFirstFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const isWithdrawalActivated = Boolean(legalActivationReady && legalProfileActivated);

  const withdrawalInFlightRef = React.useRef(false);

  // Ledger Filter (BaridiMob & CCP)
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'baridimob' | 'ccp'>('all');

  const [hasSessionToken, setHasSessionToken] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );

  useEffect(() => {
    if (legalActivationReady || legalProfileActivated) {
      setLinkLegalAccepted(true);
      setWithdrawLegalAccepted(true);
    }
  }, [legalActivationReady, legalProfileActivated]);

  useEffect(() => {
    setWithdrawAmount((prev) => {
      if (availableToWithdrawDZD < 100) return 0;
      if (prev <= 0 || prev > availableToWithdrawDZD) return Math.round(availableToWithdrawDZD);
      return Math.round(prev);
    });
  }, [availableToWithdrawDZD]);

  useEffect(() => {
    if (executionStep !== 'otp' || !challengeExpiresAtMs) {
      setOtpRemainingSec(0);
      return;
    }
    const tick = () => {
      setOtpRemainingSec(Math.max(0, Math.floor((challengeExpiresAtMs - Date.now()) / 1000)));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [executionStep, challengeExpiresAtMs]);

  const fetchLinkedAccounts = async () => {
    setIsLoadingAccounts(true);
    setAccountsError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/treasury/baridimob/accounts', {
        signal: controller.signal,
        headers: {
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setAccountsError(
          data?.error || 'يرجى فك قفل جلسة المالك لعرض وإدارة الحسابات البريدية المربوطة.'
        );
        return;
      }
      const rawList: LinkedPostalAccountRecord[] = Array.isArray(data.accounts) ? data.accounts : [];
      const list = rawList.filter((a) => a.method === 'baridimob' || a.method === 'ccp');
      setAccounts(list);
      if (data.gatewayStatus) {
        setGatewayStatus(data.gatewayStatus);
      }
      if (list.length > 0) {
        setSelectedLinkedAccountId((prev) => {
          if (prev && list.some((a) => a.id === prev)) return prev;
          const def = list.find((a) => a.isDefault) || list[0];
          return def ? def.id : '';
        });
        setUseQuickManualEntry(false);
      } else {
        setSelectedLinkedAccountId('');
      }
    } catch (err: any) {
      setAccountsError(
        err?.name === 'AbortError'
          ? 'انتهت مهلة الاتصال بخادم الحسابات البريدية؛ يمكنك إعادة المحاولة.'
          : 'تعذر الاتصال بخادم بريد الجزائر للتحقق من الحسابات المربوطة.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoadingAccounts(false);
    }
  };

  const fetchWithdrawalDiagnostic = async () => {
    if (!getInMemoryOwnerSessionToken()) {
      setDiagnosticReport(null);
      return;
    }
    setIsLoadingDiagnostic(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch('/api/finance/withdrawal-diagnostic', {
        signal: controller.signal,
        headers: {
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setDiagnosticReport({
          internalLedgerWithdrawalWorks: Boolean(data.internalLedgerWithdrawalWorks),
          liveExternalBankApiConnected: Boolean(data.liveExternalBankApiConnected),
          settlementExecutionMode: String(data.settlementExecutionMode || 'internal_ledger_pending_external_transfer'),
          honestSummaryAr: String(data.honestSummaryAr || ''),
          checks: Array.isArray(data.checks) ? data.checks : [],
          verifiedStepByStepGuideAr: Array.isArray(data.verifiedStepByStepGuideAr)
            ? data.verifiedStepByStepGuideAr
            : [],
        });
      }
    } catch {
      // Ignore transient diagnostic fetch errors; primary account & withdrawal state handles feedback
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoadingDiagnostic(false);
    }
  };

  useEffect(() => {
    void fetchLinkedAccounts();
    void fetchWithdrawalDiagnostic();
    const handleSecuritySync = () => {
      const unlocked = Boolean(getInMemoryOwnerSessionToken());
      setHasSessionToken(unlocked);
      if (unlocked) {
        void fetchLinkedAccounts();
        void fetchWithdrawalDiagnostic();
      } else {
        setAccounts([]);
        setSelectedLinkedAccountId('');
        setDiagnosticReport(null);
      }
    };
    window.addEventListener('dz_owner_security_state_changed', handleSecuritySync);
    return () => {
      window.removeEventListener('dz_owner_security_state_changed', handleSecuritySync);
    };
  }, []);

  const linkRipValidation = useMemo(
    () => validateAlgerianBaridiMobRip(linkRipInput),
    [linkRipInput]
  );

  const linkCcpValidation = useMemo(
    () => validateAlgerianCcp(linkCcpNumberInput, linkCcpKeyInput),
    [linkCcpNumberInput, linkCcpKeyInput]
  );

  const quickRipValidation = useMemo(
    () => validateAlgerianBaridiMobRip(quickAccountInput),
    [quickAccountInput]
  );

  const quickCcpValidation = useMemo(
    () => validateAlgerianCcp(quickCcpNumberInput, quickCcpKeyInput),
    [quickCcpNumberInput, quickCcpKeyInput]
  );

  const selectedLinkedAccount = useMemo(
    () => accounts.find((acc) => acc.id === selectedLinkedAccountId) || null,
    [accounts, selectedLinkedAccountId]
  );

  const filteredWithdrawals = useMemo(() => {
    return withdrawals.filter((w) => {
      if (ledgerFilter === 'baridimob') return w.withdrawalMethod === 'baridimob';
      if (ledgerFilter === 'ccp') return w.withdrawalMethod === 'ccp';
      return true;
    });
  }, [withdrawals, ledgerFilter]);

  const handleBindOwnerSmsPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneBindFeedback(null);
    const digits = phoneBindInput.replace(/\D/g, '').trim();
    if (!/^0[567]\d{8}$/.test(digits)) {
      setPhoneBindFeedback({
        ok: false,
        text: 'يرجى إدخال رقم هاتف جزائري صحيح (10 أرقام يبدأ بـ 05 أو 06 أو 07).',
      });
      return;
    }
    setIsBindingPhone(true);
    try {
      const res = await fetch('/api/security/owner-phone/bind', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({ phone: digits }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setGatewayStatus((prev) => ({
          ...(prev || {
            liveGatewayConfigured: false,
            modeLabelAr: '',
            supportedChannels: ['baridimob', 'ccp'],
            ownerAuthVerified: true,
            legalActivationReady: true,
            minimumPayoutDZD: 100,
          }),
          authorizedPhoneMasked: data.authorizedPhoneMasked,
          smsGatewayConfigured: Boolean(data.smsGatewayConfigured),
          lastSmsDeliveryMode: data.lastSmsDeliveryMode,
        }));
        setPhoneBindInput('');
        setPhoneBindFeedback({
          ok: true,
          text: data.message || 'تم ربط هاتف تأكيد السحب وتشفيره وفق القانون 18-07.',
        });
      } else {
        setPhoneBindFeedback({
          ok: false,
          text: data?.error || 'تعذر ربط رقم الهاتف؛ يرجى التأكد من فتح خزينة المالك.',
        });
      }
    } catch {
      setPhoneBindFeedback({ ok: false, text: 'تعذر الاتصال بخادم ربط الهاتف المحمي.' });
    } finally {
      setIsBindingPhone(false);
    }
  };

  const handleActivateWithdrawalFirst = async () => {
    setActivationFirstFeedback(null);
    setExecutionError(null);
    setIsActivatingFirst(true);
    try {
      const res = await fetch('/api/finance/legal-withdrawal/activate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          legalDeclarationAccepted: true,
          legalStatusType: linkLegalStatusType,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setLinkLegalAccepted(true);
        setWithdrawLegalAccepted(true);
        setActivationFirstFeedback({
          ok: true,
          text: data.message || 'تم تفعيل السحب اليدوي أولاً بنجاح (CCP وبريدي موب RIP · 0 د.ج ضرائب مباشرة).',
        });
        onAccountsUpdated({
          config: data.config,
          legalReadiness: data,
        });
        void fetchLinkedAccounts();
        void fetchWithdrawalDiagnostic();
      } else {
        setActivationFirstFeedback({
          ok: false,
          text: data?.error || 'يرجى ربط قناة بريد الجزائر (CCP أو بريدي موب) وقبول الإقرار القانوني لتفعيل السحب أولاً.',
        });
      }
    } catch {
      setActivationFirstFeedback({
        ok: false,
        text: 'تعذر الاتصال بخادم تفعيل السحب أولاً. يرجى إعادة المحاولة.',
      });
    } finally {
      setIsActivatingFirst(false);
    }
  };

  const handleVerifyAndLinkAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkFeedback(null);

    if (!linkLegalAccepted) {
      setLinkFeedback({
        ok: false,
        text: 'يجب الموافقة على الإقرار القانوني (القانون 18-05 و 18-07، سحب يدوي دون ضرائب مباشرة) قبل ربط الحساب.',
      });
      return;
    }

    const cleanHolder = linkHolderName.trim();
    if (cleanHolder.length < 3) {
      setLinkFeedback({
        ok: false,
        text: 'يرجى كتابة اسم صاحب الحساب البريدي الكامل (3 أحرف على الأقل).',
      });
      return;
    }

    const cleanRip = linkRipInput.replace(/\D/g, '').trim();
    const cleanCcpNum = linkCcpNumberInput.replace(/\D/g, '').trim();
    const cleanCcpKey = linkCcpKeyInput.replace(/\D/g, '').trim().padStart(2, '0');

    if (linkMethod === 'baridimob') {
      if (!/^00799999\d{12}$/.test(cleanRip) || /^0{10}/.test(cleanRip.slice(8, 18)) || /^(\d)\1{11}$/.test(cleanRip.slice(8))) {
        setLinkFeedback({
          ok: false,
          text: 'يرجى إدخال رقم بريدي موب RIP حقيقي وصحيح (20 رقماً تبدأ بـ 00799999 دون أصفار أو تكرار).',
        });
        return;
      }
    } else {
      if (!linkCcpValidation.isValid || !/^\d{4,11}$/.test(cleanCcpNum) || !/^\d{2}$/.test(cleanCcpKey)) {
        setLinkFeedback({
          ok: false,
          text: linkCcpValidation.message || 'يرجى إدخال رقم الحساب البريدي الجاري CCP ومفتاحه (Clé من رقمين) بشكل صحيح.',
        });
        return;
      }
    }

    setIsLinkingAccount(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/treasury/baridimob/verify-and-link', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          method: linkMethod,
          accountReference: linkMethod === 'baridimob' ? cleanRip : undefined,
          ccpNumber: linkMethod === 'ccp' ? cleanCcpNum : undefined,
          ccpKey: linkMethod === 'ccp' ? cleanCcpKey : undefined,
          holderName: cleanHolder,
          wilaya: linkWilaya,
          legalStatusType: linkLegalStatusType,
          registryNumber: linkRegistryNumber.trim() || undefined,
          taxIdNif: linkTaxIdNif.trim() || undefined,
          legalDeclarationAccepted: linkLegalAccepted,
          setAsDefault: linkSetAsDefault,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        const list: LinkedPostalAccountRecord[] = (Array.isArray(data.accounts) ? data.accounts : []).filter(
          (a: LinkedPostalAccountRecord) => a.method === 'baridimob' || a.method === 'ccp'
        );
        setAccounts(list);
        if (data.linkedAccount?.id) {
          setSelectedLinkedAccountId(data.linkedAccount.id);
          setUseQuickManualEntry(false);
        }
        setLinkRipInput('');
        setLinkCcpNumberInput('');
        setLinkCcpKeyInput('');
        setLinkRegistryNumber('');
        setLinkTaxIdNif('');
        setLinkFeedback({
          ok: true,
          text: data.message || 'تم التحقق من الحساب البريدي وربطه قانونياً بنجاح.',
        });
        onAccountsUpdated({
          config: data.config,
          legalReadiness: data.legalReadiness,
        });
      } else {
        setLinkFeedback({
          ok: false,
          text: data?.error || 'تعذر التحقق من الحساب البريدي؛ يرجى مراجعة الرقم وصلاحية جلسة المالك.',
        });
      }
    } catch (err: any) {
      setLinkFeedback({
        ok: false,
        text: err?.name === 'AbortError'
          ? 'انتهت مهلة الاتصال ببوابة التحقق البريدي؛ يرجى إعادة المحاولة.'
          : 'تعذر الاتصال ببوابة التحقق البريدي في هذه اللحظة.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      setIsLinkingAccount(false);
    }
  };

  const handleSetDefaultAccount = async (accountId: string) => {
    setRowBusyAccountId(accountId);
    setLinkFeedback(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/treasury/baridimob/set-default', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({ accountId }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        if (Array.isArray(data.accounts)) setAccounts(data.accounts);
        setSelectedLinkedAccountId(accountId);
        setUseQuickManualEntry(false);
        setLinkFeedback({
          ok: true,
          text: data.message || 'تم اعتماد الحساب البريدي كقناة سحب افتراضية.',
        });
        onAccountsUpdated({
          config: data.config,
          legalReadiness: data.legalReadiness,
        });
      } else {
        setLinkFeedback({ ok: false, text: data?.error || 'تعذر تغيير الحساب الافتراضي.' });
      }
    } catch (err: any) {
      setLinkFeedback({
        ok: false,
        text: err?.name === 'AbortError'
          ? 'انتهت مهلة تحديث القناة الافتراضية.'
          : 'تعذر الاتصال بالخادم لتحديث القناة الافتراضية.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      setRowBusyAccountId(null);
    }
  };

  const handleUnlinkAccount = async (accountId: string) => {
    setRowBusyAccountId(accountId);
    setLinkFeedback(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(`/api/treasury/baridimob/accounts/${encodeURIComponent(accountId)}`, {
        method: 'DELETE',
        signal: controller.signal,
        headers: {
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        const nextList: LinkedPostalAccountRecord[] = Array.isArray(data.accounts) ? data.accounts : [];
        setAccounts(nextList);
        if (selectedLinkedAccountId === accountId) {
          const def = nextList.find((a) => a.isDefault) || nextList[0];
          setSelectedLinkedAccountId(def ? def.id : '');
        }
        setLinkFeedback({
          ok: true,
          text: data.message || 'تم فك ربط الحساب البريدي بأمان.',
        });
        onAccountsUpdated({
          config: data.config,
          legalReadiness: data.legalReadiness,
        });
      } else {
        setLinkFeedback({ ok: false, text: data?.error || 'تعذر فك ربط الحساب البريدي.' });
      }
    } catch (err: any) {
      setLinkFeedback({
        ok: false,
        text: err?.name === 'AbortError'
          ? 'انتهت مهلة فك ربط الحساب البريدي.'
          : 'حدث خطأ أثناء الاتصال بالخادم لفك ربط الحساب.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      setRowBusyAccountId(null);
    }
  };

  const buildWithdrawalRecordFromServer = (
    data: any,
    fallbackMaskedRef: string,
    fallbackHolder: string,
    fallbackMethod: 'baridimob' | 'ccp' = 'baridimob'
  ): OwnerWithdrawalRecord => {
    const slip = data?.withdrawalSlip || {};
    const resolvedMethod: 'baridimob' | 'ccp' = slip.withdrawalMethod === 'ccp' || fallbackMethod === 'ccp' ? 'ccp' : 'baridimob';
    const isCcp = resolvedMethod === 'ccp';
    return {
      id: `${isCcp ? 'WTH-CCP-' : 'WTH-BMOB-'}${String(withdrawals.length + 1).padStart(3, '0')}`,
      timestamp:
        slip.timestamp ||
        new Date().toLocaleString('ar-DZ', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      amountDZD: Number(slip.amountDZD || withdrawAmount) || withdrawAmount,
      amountInWordsArabic:
        slip.amountInWordsArabic || numberToArabicWordsDZD(Number(withdrawAmount) || 0),
      withdrawalMethod: resolvedMethod,
      payoutMode: slip.payoutMode || 'manual',
      methodLabel:
        slip.methodLabel ||
        (isCcp
          ? 'سحب عبر بريد الجزائر (CCP + Clé)'
          : 'سحب عبر بريدي موب (BaridiMob RIP)'),
      beneficiaryName: slip.beneficiaryName || fallbackHolder,
      accountReference: slip.accountReference || fallbackMaskedRef,
      bankOrAgencyName:
        slip.bankOrAgencyName ||
        (isCcp
          ? 'بريد الجزائر — الحساب البريدي الجاري الوطني (CCP)'
          : 'بريد الجزائر — بريدي موب (BaridiMob)'),
      status: 'transferred_successfully',
      transactionReference: slip.transactionId || `TX-DZ-${Date.now().toString().slice(-6)}`,
      officialBordereauNumber:
        slip.officialBordereauNumber || `BORD-DZ-${Date.now().toString().slice(-6)}`,
      statutoryArticle:
        'المادة 6 من القانون 18-05 والأمر 03-11: سحب مباشر بالدينار الجزائري عبر بريد الجزائر (0 د.ج ضرائب مباشرة)',
      cryptoSignatureHash: slip.cryptoSignature || '',
      cleTested: true,
      legalStatusLabel: slip.legalStatusLabel,
      taxRegimeLabel: slip.taxRegimeLabel,
      maskedFiscalReference: slip.maskedFiscalReference,
      obligationsSettledBeforePayoutDZD: slip.obligationsSettledBeforePayoutDZD,
      threeMonthFreeExemptionApplied: slip.threeMonthFreeExemptionApplied,
      ifuTaxDeductedDZD: 0,
      autoEntrepreneurDeductedDZD: 0,
      gradualSubscriptionPolicyLabelAr: slip.gradualSubscriptionPolicyLabelAr,
      lawCitations: slip.lawCitations,
      issuedToEmailMasked: slip.issuedToEmail,
      smsPhoneMasked: slip.smsPhoneMasked || gatewayStatus?.authorizedPhoneMasked,
      smsConfirmationChannel: slip.smsConfirmationChannel,
      settlementExecutionMode: slip.settlementExecutionMode,
      externalSettlementNoticeAr: slip.externalSettlementNoticeAr,
    };
  };

  const handleStartWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawalInFlightRef.current) return;
    setExecutionError(null);
    setExecutionSuccessNote(null);

    if (!isWithdrawalActivated) {
      setExecutionError('يرجى تفعيل السحب أولاً من الزر المخصص في أعلى هذه اللوحة قبل تنفيذ أي عملية سحب.');
      return;
    }

    if (withdrawAmount < 100) {
      setExecutionError('الحد الأدنى القانوني للسحب الوطني هو 100 د.ج.');
      return;
    }
    if (withdrawAmount > availableToWithdrawDZD) {
      setExecutionError(
        `المبلغ المطلوب (${withdrawAmount.toLocaleString('ar-DZ')} د.ج) يتجاوز الصافي القابل للسحب (${availableToWithdrawDZD.toLocaleString('ar-DZ')} د.ج).`
      );
      return;
    }
    if (!withdrawLegalAccepted) {
      setExecutionError(
        'يرجى تأكيد استيفاء المتطلبات القانونية (القانون 18-05 و 18-07 · سحب يدوي بدون ضرائب مباشرة).'
      );
      return;
    }

    const usingLinkedAccount = Boolean(selectedLinkedAccount && !useQuickManualEntry);
    const activeMethod: 'baridimob' | 'ccp' = usingLinkedAccount
      ? selectedLinkedAccount!.method
      : quickMethod;
    const cleanQuickRip = quickAccountInput.replace(/\D/g, '').trim();
    const cleanQuickCcpNum = quickCcpNumberInput.replace(/\D/g, '').trim();
    const cleanQuickCcpKey = quickCcpKeyInput.replace(/\D/g, '').trim().padStart(2, '0');

    if (!usingLinkedAccount) {
      if (activeMethod === 'baridimob') {
        if (
          !/^00799999\d{12}$/.test(cleanQuickRip) ||
          /^0{10}/.test(cleanQuickRip.slice(8, 18)) ||
          /^(\d)\1{11}$/.test(cleanQuickRip.slice(8))
        ) {
          setExecutionError(
            'يرجى اختيار حساب مربوط أو إدخال رقم BaridiMob RIP حقيقي من 20 رقماً يبدأ بـ 00799999.'
          );
          return;
        }
      } else {
        if (!quickCcpValidation.isValid || !/^\d{4,11}$/.test(cleanQuickCcpNum) || !/^\d{2}$/.test(cleanQuickCcpKey)) {
          setExecutionError(
            quickCcpValidation.message || 'يرجى إدخال رقم الحساب البريدي الجاري CCP والمفتاح (Clé) بشكل صحيح.'
          );
          return;
        }
      }
    }

    const activeToken = getInMemoryOwnerSessionToken();
    const secretClean = ownerSecretFallback.trim();
    if (!activeToken && !secretClean) {
      setExecutionError('يرجى إدخال الكود الشخصي السري للمالك لتفويض السحب اليدوي.');
      return;
    }

    withdrawalInFlightRef.current = true;
    setIsAuthorizing(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 18000);
    try {
      const normalizedWithdrawAmount = Math.round(withdrawAmount);
      if (!activeToken && secretClean) {
        const verified = await verifyOwnerPersonalCodeDetailed(secretClean);
        if (!verified.verified) {
          setExecutionError(verified.error || 'الكود الشخصي السري غير مطابق.');
          return;
        }
        setHasSessionToken(true);
        void fetchLinkedAccounts();
      }

      const sessionId = getOwnerWithdrawalSessionId();
      const chosenBeneficiary = usingLinkedAccount
        ? selectedLinkedAccount!.holderName
        : quickBeneficiaryName.trim() || 'إدارة المنصة المعتمدة';

      const authPayload = {
        amountDZD: normalizedWithdrawAmount,
        linkedAccountId: usingLinkedAccount ? selectedLinkedAccount!.id : undefined,
        withdrawalMethod: activeMethod,
        payoutMode: 'manual' as const,
        accountReference: !usingLinkedAccount && activeMethod === 'baridimob' ? cleanQuickRip : undefined,
        ccpNumber: !usingLinkedAccount && activeMethod === 'ccp' ? cleanQuickCcpNum : undefined,
        ccpKey: !usingLinkedAccount && activeMethod === 'ccp' ? cleanQuickCcpKey : undefined,
        beneficiaryName: chosenBeneficiary,
        legalDeclarationAccepted: withdrawLegalAccepted,
        ownerPersonalCode: secretClean || undefined,
        clientSessionId: sessionId,
      };

      const authRes = await fetch('/api/security/owner-withdrawal-auth', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify(authPayload),
      });
      const authData = await safeReadJsonBody<any>(authRes);
      if (!authRes.ok || !authData?.success || !authData.challengeId || !authData.deviceBindingToken) {
        setExecutionError(authData?.error || 'تعذر إصدار تفويض السحب اليدوي من خزينة المالك.');
        return;
      }

      const needsOtp = Boolean(authData.requiresOtp || authData.requiresSmsOtp || authData.requiresEmailOtp);
      if (!needsOtp && authData.vaultExecutionProof) {
        setIsExecuting(true);
        try {
          const execRes = await fetch('/api/finance/execute-real-withdrawal', {
            method: 'POST',
            signal: controller.signal,
            headers: {
              'Content-Type': 'application/json',
              ...getPrivilegedAuthHeaders(),
            },
            body: JSON.stringify({
              ...authPayload,
              cle: authData.cle || undefined,
              challengeId: authData.challengeId,
              vaultExecutionProof: authData.vaultExecutionProof,
              deviceBindingToken: authData.deviceBindingToken,
            }),
          });
          const execData = await safeReadJsonBody<any>(execRes);
          if (!execRes.ok || !execData?.success) {
            setExecutionError(execData?.error || 'تعذر إتمام السحب اليدوي عبر بوابة بريد الجزائر.');
            return;
          }
          const maskedFallback = usingLinkedAccount
            ? selectedLinkedAccount!.maskedAccountReference
            : authData.normalizedAccountReference || (activeMethod === 'ccp' ? 'CCP مقنع' : 'RIP مقنع');
          const newRecord = buildWithdrawalRecordFromServer(
            execData,
            maskedFallback,
            chosenBeneficiary,
            activeMethod
          );
          setOwnerSecretFallback('');
          setExecutionSuccessNote(
            execData.message ||
              `تم تسجيل سحب ${normalizedWithdrawAmount.toLocaleString('ar-DZ')} د.ج يدوياً عبر ${activeMethod === 'ccp' ? 'بريد الجزائر (CCP)' : 'بريدي موب'} دون ضرائب مباشرة وإصدار سند الصرف الرسمي.`
          );
          onWithdrawalCompleted(newRecord, execData);
        } finally {
          setIsExecuting(false);
        }
        return;
      }

      setChallengeId(authData.challengeId);
      setDeviceBindingToken(authData.deviceBindingToken);
      setChallengeExpiresAtMs(authData.expiresAtMs || Date.now() + 300_000);
      setOtpAttemptsRemaining(Number(authData.attemptsRemaining) || 3);
      setEnteredOtp('');
      setOtpRequiresSms(Boolean(authData.requiresSmsOtp));
      setOtpPhoneMaskedLabel(String(authData.authorizedPhoneMasked || gatewayStatus?.authorizedPhoneMasked || ''));
      setOtpDeliveryNotice(
        authData.smsNotice ||
          authData.smtpFallbackNotice ||
          `تم إرسال رمز التأكيد (6 أرقام) إلى هاتفك المحمي ${authData.authorizedPhoneMasked || ''} وبريد المالك.`
      );
      setExecutionStep('otp');
    } catch (err: any) {
      setExecutionError(
        err?.name === 'AbortError'
          ? 'انتهت مهلة الاتصال بخادم التفويض البريدي؛ يرجى المحاولة مرة أخرى.'
          : 'تعذر الاتصال بخادم التحقق الأمني للسحب البريدي.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      withdrawalInFlightRef.current = false;
      setIsAuthorizing(false);
    }
  };

  const handleConfirmOtpWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (withdrawalInFlightRef.current) return;
    setExecutionError(null);
    const cleanOtp = enteredOtp.replace(/\D/g, '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setExecutionError('يرجى نقل الأرقام الـ 6 المرسلة إلى هاتفك المحمي ووضعها هنا لتأكيد السحب.');
      return;
    }

    const usingLinkedAccount = Boolean(selectedLinkedAccount && !useQuickManualEntry);
    const activeMethod: 'baridimob' | 'ccp' = usingLinkedAccount
      ? selectedLinkedAccount!.method
      : quickMethod;
    const cleanQuickRip = quickAccountInput.replace(/\D/g, '').trim();
    const cleanQuickCcpNum = quickCcpNumberInput.replace(/\D/g, '').trim();
    const cleanQuickCcpKey = quickCcpKeyInput.replace(/\D/g, '').trim().padStart(2, '0');
    const chosenBeneficiary = usingLinkedAccount
      ? selectedLinkedAccount!.holderName
      : quickBeneficiaryName.trim() || 'إدارة المنصة المعتمدة';
    const normalizedWithdrawAmount = Math.round(withdrawAmount);

    withdrawalInFlightRef.current = true;
    setIsExecuting(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/finance/execute-real-withdrawal', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          amountDZD: normalizedWithdrawAmount,
          linkedAccountId: usingLinkedAccount ? selectedLinkedAccount!.id : undefined,
          withdrawalMethod: activeMethod,
          payoutMode: 'manual',
          accountReference: !usingLinkedAccount && activeMethod === 'baridimob' ? cleanQuickRip : undefined,
          ccpNumber: !usingLinkedAccount && activeMethod === 'ccp' ? cleanQuickCcpNum : undefined,
          ccpKey: !usingLinkedAccount && activeMethod === 'ccp' ? cleanQuickCcpKey : undefined,
          beneficiaryName: chosenBeneficiary,
          legalDeclarationAccepted: withdrawLegalAccepted,
          ownerPersonalCode: ownerSecretFallback.trim() || undefined,
          challengeId,
          otpCode: cleanOtp,
          deviceBindingToken,
          clientSessionId: getOwnerWithdrawalSessionId(),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        if (typeof data?.attemptsRemaining === 'number') {
          setOtpAttemptsRemaining(data.attemptsRemaining);
        }
        if (data?.antiCloneBlocked || data?.expired || data?.locked) {
          setChallengeId('');
          setDeviceBindingToken('');
          setExecutionStep('form');
        }
        setExecutionError(data?.error || 'رمز التحقق غير صحيح أو انتهت صلاحيته.');
        return;
      }

      const maskedFallback = usingLinkedAccount
        ? selectedLinkedAccount!.maskedAccountReference
        : (activeMethod === 'ccp' ? 'CCP مقنع' : 'RIP مقنع');
      const newRecord = buildWithdrawalRecordFromServer(
        data,
        maskedFallback,
        chosenBeneficiary,
        activeMethod
      );
      setExecutionStep('form');
      setChallengeId('');
      setDeviceBindingToken('');
      setEnteredOtp('');
      setOwnerSecretFallback('');
      setExecutionSuccessNote(
        data.message || `تم تأكيد السحب اليدوي إلى ${activeMethod === 'ccp' ? 'بريد الجزائر (CCP)' : 'بريدي موب'} بمبلغ ${normalizedWithdrawAmount.toLocaleString('ar-DZ')} د.ج دون ضرائب مباشرة.`
      );
      onWithdrawalCompleted(newRecord, data);
    } catch (err: any) {
      setExecutionError(
        err?.name === 'AbortError'
          ? 'انتهت مهلة تنفيذ التحويل البريدي؛ يرجى التحقق من سجل السحوبات قبل إعادة المحاولة.'
          : 'حدث خطأ أثناء تنفيذ التحويل البريدي النهائي.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      withdrawalInFlightRef.current = false;
      setIsExecuting(false);
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div data-testid="treasury-withdrawal-module" className="space-y-6">
      {/* Top Verification, Gateway & Withdrawable Balance Strip */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600 font-semibold">
            <span className="inline-flex items-center gap-1.5 text-stone-900 font-bold">
              <Landmark className="w-4 h-4 text-emerald-700" />
              وحدة السحب المباشر بالدينار الجزائري (بريد الجزائر: CCP + بريدي موب)
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              {hasSessionToken ? 'جلسة المالك موثقة في الذاكرة' : 'يتطلب تأكيد كود المالك عند السحب'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {gatewayStatus?.modeLabelAr ||
                'بريد الجزائر (CCP + بريدي موب) — يدوي وأوتوماتيك'}
            </span>
          </div>

          <h2 className="text-lg font-black text-stone-900">
            ربط حسابات بريد الجزائر والسحب المباشر بالدينار (يدوي وأوتوماتيك · 0 د.ج ضرائب)
          </h2>

          <p className="text-xs text-stone-600 leading-relaxed max-w-3xl">
            تم تفعيل السحب المباشر بالدينار الجزائري يدوياً وأوتوماتيكياً عبر قنوات{' '}
            <strong className="text-stone-900">بريد الجزائر (CCP + Clé)</strong> و{' '}
            <strong className="text-stone-900">بريدي موب (BaridiMob RIP)</strong> متى بلغ الرصيد{' '}
            <strong className="font-mono">100 د.ج+</strong>، مع إلغاء الضرائب المباشرة (0 د.ج) وفق القانون 18-05 والأمر 03-11.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-stone-200">
          <div>
            <div className="text-[11px] font-bold text-stone-500">الصافي الجاهز للسحب المباشر (0 د.ج ضرائب)</div>
            <div className="text-2xl font-black text-stone-900 font-mono tabular-nums mt-0.5">
              {availableToWithdrawDZD.toLocaleString('ar-DZ')}{' '}
              <span className="text-xs font-semibold text-stone-500">د.ج</span>
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-black text-emerald-950 whitespace-nowrap">
            {isWithdrawalActivated ? 'السحب مفعّل ✓ · يدوي وأوتوماتيك' : 'يتطلب تفعيل السحب أولاً ⏳'}
          </div>
        </div>
      </div>

      {/* Mandatory Step 1: Activate Withdrawal First Gate */}
      {!isWithdrawalActivated && (
        <div
          data-testid="module-activate-withdrawal-first-banner"
          className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1 text-xs">
            <div className="font-black text-amber-950 text-sm flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-700 shrink-0" />
              <span>الخطوة 1 الإلزامية: تفعيل السحب أولاً قبل تنفيذ أي تحويل</span>
            </div>
            <p className="text-amber-900 leading-relaxed">
              حساباتك البريدية المربوطة وهاتف التأكيد جاهزة في الخزينة. اضغط على زر التفعيل الآن لتفعيل السحب اليدوي عبر بريد الجزائر (CCP وبريدي موب RIP) بإطار قانوني سليم (0 د.ج ضرائب مباشرة).
            </p>
            {activationFirstFeedback && (
              <p className={`font-bold ${activationFirstFeedback.ok ? 'text-emerald-800' : 'text-rose-700'}`}>
                {activationFirstFeedback.text}
              </p>
            )}
          </div>
          <button
            type="button"
            data-testid="module-activate-withdrawal-first-btn"
            onClick={() => void handleActivateWithdrawalFirst()}
            disabled={isActivatingFirst || !hasSessionToken}
            className="px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-300 text-white text-xs font-black flex items-center justify-center gap-2 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isActivatingFirst ? 'جارٍ التفعيل...' : 'تفعيل السحب أولاً الآن ✓'}</span>
          </button>
        </div>
      )}

      {isWithdrawalActivated && activationFirstFeedback?.ok && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3.5 text-xs font-bold text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{activationFirstFeedback.text}</span>
        </div>
      )}

      {/* Owner SMS Confirmation Phone Card (Law 18-07 Protected) */}
      <div
        data-testid="owner-sms-phone-card"
        className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-black text-stone-900">
            <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>رقم هاتف تأكيد السحب برسالة قصيرة (SMS) — محجوب ومقنع وفق القانون 18-07</span>
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-mono text-[11px]" dir="ltr">
              {hasSessionToken
                ? gatewayStatus?.authorizedPhoneMasked || 'مربوط ومحمي'
                : 'يظهر للمالك بعد فتح القفل'}
            </span>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">
            {gatewayStatus?.smsGatewayConfigured
              ? 'بوابة الرسائل القصيرة (SMS) مفعلة: عند كل عملية سحب، يُرسل رمز من 6 أرقام إلى هاتفك لتنقله وتؤكد السحب.'
              : 'الهاتف محمي ومربوط في الخزينة؛ عند ربط مفاتيح بوابة SMS في Secrets يُرسل رمز من 6 أرقام إلى شريحتك تلقائياً وتنقله هنا لتأكيد السحب.'}
          </p>
          {phoneBindFeedback && (
            <p className={`text-xs font-bold ${phoneBindFeedback.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
              {phoneBindFeedback.text}
            </p>
          )}
        </div>

        <form onSubmit={handleBindOwnerSmsPhone} className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="text"
            dir="ltr"
            inputMode="numeric"
            maxLength={14}
            value={phoneBindInput}
            onChange={(e) => setPhoneBindInput(e.target.value.replace(/[^\d+\s]/g, ''))}
            placeholder="05/06/07XXXXXXXX"
            aria-label="تحديث رقم هاتف تأكيد السحب"
            className="w-44 h-10 px-3 rounded-xl border border-stone-300 bg-stone-50 font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
          />
          <button
            type="submit"
            disabled={isBindingPhone || !hasSessionToken}
            className="h-10 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-amber-300 text-xs font-black whitespace-nowrap transition-colors"
          >
            {isBindingPhone ? 'جارٍ الربط...' : 'تحديث رقم SMS المحمي'}
          </button>
        </form>
      </div>

      {/* Live 5-Point Withdrawal Diagnostic & Honest Settlement Guide */}
      <div
        data-testid="withdrawal-diagnostic-panel"
        className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-stone-900">
              تقرير فحص عملية السحب وتوجيه التنفيذ الأكيد
            </h3>
            <p className="text-xs text-stone-600 mt-0.5">
              يوضح هذا الفحص الحي ما يعمل فعلياً داخل الخزينة وما يلزم للتحويل البنكي الخارجي على بريد الجزائر.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchWithdrawalDiagnostic()}
            disabled={isLoadingDiagnostic || !hasSessionToken}
            className="min-h-[36px] px-3.5 rounded-xl border border-stone-200 hover:bg-stone-50 disabled:opacity-50 text-xs font-bold text-stone-800 inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDiagnostic ? 'animate-spin' : ''}`} />
            <span>فحص جاهزية السحب الآن</span>
          </button>
        </div>

        {!hasSessionToken ? (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 font-semibold">
            افتح جلسة المالك بالكود الشخصي السري لعرض نتيجة الفحص الحي الـ 5 نقاط وتفاصيل اتصال بوابة بريد الجزائر.
          </div>
        ) : diagnosticReport ? (
          <div className="space-y-4">
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold leading-relaxed ${
                diagnosticReport.liveExternalBankApiConnected
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              {diagnosticReport.honestSummaryAr}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {diagnosticReport.checks.map((chk) => (
                <div
                  key={chk.id}
                  className={`p-3.5 rounded-xl border space-y-1.5 ${
                    chk.passed
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-black text-stone-900">
                    <span>{chk.titleAr}</span>
                    {chk.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    )}
                  </div>
                  <div
                    className={`text-[11px] font-bold ${
                      chk.passed ? 'text-emerald-800' : 'text-amber-800'
                    }`}
                  >
                    {chk.statusAr}
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">{chk.detailAr}</p>
                </div>
              ))}
            </div>

            {diagnosticReport.verifiedStepByStepGuideAr.length > 0 && (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="text-xs font-black text-stone-900">
                  التسلسل المعتمد الذي يعمل بشكل صحيح وأكيد للسحب:
                </div>
                <ol className="space-y-1.5 text-xs text-stone-700 list-decimal pr-4">
                  {diagnosticReport.verifiedStepByStepGuideAr.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Primary (RTL Right): Linked Accounts + Verify & Link Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Linked Accounts List */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-stone-900">
                  الحسابات البريدية الموثقة والمربوطة ({accounts.length})
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  اختر حساباً مربوطاً لتوجيه السحب المباشر إليه، مع حجب الأرقام الحساسة وفق القانون 18-07.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void fetchLinkedAccounts()}
                disabled={isLoadingAccounts}
                className="min-h-[38px] px-3 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAccounts ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>

            {accountsError && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{accountsError}</span>
              </div>
            )}

            {isLoadingAccounts ? (
              <div className="space-y-2.5">
                <div className="h-16 rounded-xl bg-stone-100 animate-pulse" />
                <div className="h-16 rounded-xl bg-stone-100 animate-pulse" />
              </div>
            ) : accounts.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-stone-300 bg-stone-50 text-center space-y-1.5">
                <p className="text-sm font-bold text-stone-800">
                  لا يوجد حساب بريدي موب (RIP) مربوط بعد في الخزينة
                </p>
                <p className="text-xs text-stone-500">
                  استخدم نموذج التحقق والربط أدناه لإضافة حساب بريدي موب (BaridiMob RIP من 20 رقماً) للسحب اليدوي.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden">
                {accounts.map((acc) => {
                  const isSelected = !useQuickManualEntry && selectedLinkedAccountId === acc.id;
                  const busy = rowBusyAccountId === acc.id;
                  return (
                    <div
                      key={acc.id}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isSelected ? 'bg-emerald-50/60' : 'bg-white hover:bg-stone-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLinkedAccountId(acc.id);
                          setUseQuickManualEntry(false);
                          setExecutionError(null);
                        }}
                        className="text-right flex-1 space-y-1"
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-900">
                          <span
                            className={`w-4 h-4 rounded-full border inline-flex items-center justify-center ${
                              isSelected
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-stone-300 bg-white'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span>{acc.methodLabelAr}</span>
                          {acc.isDefault && (
                            <span className="text-emerald-800 font-black">· افتراضي نشط</span>
                          )}
                        </div>
                        <div className="text-sm font-mono font-black text-stone-900 tabular-nums">
                          {acc.maskedAccountReference}
                        </div>
                        <div className="text-[11px] text-stone-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{acc.holderName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{acc.wilaya}</span>
                          <span aria-hidden="true">·</span>
                          <span>{acc.postalCenterName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{acc.gatewayReferenceId}</span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {!acc.isDefault && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSetDefaultAccount(acc.id)}
                            className="min-h-[36px] px-3 rounded-lg border border-stone-200 hover:bg-stone-100 text-xs font-bold text-stone-800 whitespace-nowrap disabled:opacity-50"
                          >
                            تعيين كافتراضي
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUnlinkAccount(acc.id)}
                          aria-label="فك ربط الحساب البريدي"
                          className="min-h-[36px] px-3 rounded-lg border border-stone-200 hover:bg-rose-50 hover:border-rose-200 text-xs font-bold text-rose-700 inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>فك الربط</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Verify & Link New Postal Account Form (BaridiMob RIP + Algérie Poste CCP) */}
          <form
            onSubmit={handleVerifyAndLinkAccount}
            className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-stone-900">
                  التحقق وربط حساب بريد الجزائر للسحب اليدوي (CCP أو بريدي موب RIP)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  يدعم ربط الحساب البريدي الجاري (CCP + Clé) وحساب بريدي موب (BaridiMob RIP 20 رقماً).
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-stone-100 p-1 border border-stone-200 text-xs font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setLinkMethod('baridimob')}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                    linkMethod === 'baridimob' ? 'bg-stone-900 text-white' : 'text-stone-700'
                  }`}
                >
                  بريدي موب RIP
                </button>
                <button
                  type="button"
                  onClick={() => setLinkMethod('ccp')}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                    linkMethod === 'ccp' ? 'bg-stone-900 text-white' : 'text-stone-700'
                  }`}
                >
                  بريد الجزائر CCP
                </button>
              </div>
            </div>

            {linkMethod === 'baridimob' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">
                  رقم الهوية البريدية لبريدي موب (BaridiMob RIP — 20 رقماً)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={24}
                  value={linkRipInput}
                  onChange={(e) => setLinkRipInput(e.target.value)}
                  placeholder="00799999xxxxxxxxxxxx"
                  dir="ltr"
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 bg-white font-mono text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
                {linkRipInput.trim().length > 0 && (
                  <p
                    className={`text-xs font-semibold ${
                      linkRipValidation.isValid ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {linkRipValidation.isValid
                      ? `RIP بريدي موب صالح ومطابق (${linkRipValidation.formatted})`
                      : linkRipValidation.errorMessage}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-xs font-bold text-stone-700">
                    رقم الحساب البريدي الجاري (CCP)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={linkCcpNumberInput}
                    onChange={(e) => setLinkCcpNumberInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="أدخل رقم CCP..."
                    dir="ltr"
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 bg-white font-mono text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-700">
                    المفتاح (Clé — رقمان)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={linkCcpKeyInput}
                    onChange={(e) => setLinkCcpKeyInput(e.target.value.replace(/\D/g, '').slice(0, 2))}
                    placeholder="XX"
                    dir="ltr"
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 bg-white font-mono text-sm text-center text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                  />
                </div>
                {(linkCcpNumberInput.trim().length > 0 || linkCcpKeyInput.trim().length > 0) && (
                  <p
                    className={`sm:col-span-3 text-xs font-semibold ${
                      linkCcpValidation.isValid ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {linkCcpValidation.message}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">
                  الاسم الكامل لصاحب حساب بريدي موب
                </label>
                <input
                  type="text"
                  value={linkHolderName}
                  onChange={(e) => setLinkHolderName(e.target.value)}
                  placeholder="اللقب والاسم كما في البطاقة الذهبية / بريدي موب"
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">الولاية المرجعية</label>
                <select
                  value={linkWilaya}
                  onChange={(e) => setLinkWilaya(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                >
                  {ALGERIAN_WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">الصفة القانونية</label>
                <select
                  value={linkLegalStatusType}
                  onChange={(e) => setLinkLegalStatusType(e.target.value as any)}
                  className="w-full h-11 px-3 rounded-xl border border-stone-300 bg-white text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                >
                  <option value="auto_entrepreneur">مقاول ذاتي (ANAE)</option>
                  <option value="etablissement_personne_physique">مؤسسة فردية (CNRC)</option>
                  <option value="eurl_sarl_cnrc">شركة EURL / SARL</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">
                  رقم البطاقة / السجل (اختياري)
                </label>
                <input
                  type="text"
                  value={linkRegistryNumber}
                  onChange={(e) => setLinkRegistryNumber(e.target.value)}
                  placeholder="AE-2026-..."
                  dir="ltr"
                  className="w-full h-11 px-3 rounded-xl border border-stone-300 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">
                  التعريف الجبائي NIF (اختياري)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={linkTaxIdNif}
                  onChange={(e) => setLinkTaxIdNif(e.target.value)}
                  placeholder="15–20 رقماً"
                  dir="ltr"
                  className="w-full h-11 px-3 rounded-xl border border-stone-300 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkLegalAccepted}
                  onChange={(e) => setLinkLegalAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
                />
                <span>
                  أقر بأن الحساب يخص مالك المنصة القانوني وفق القانون 18-05 للتجارة الإلكترونية،
                  والقانون 18-07 لحماية المعطيات، مع السحب اليدوي لبريدي موب فقط وإلغاء الضرائب المباشرة من المنصة (0 د.ج).
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkSetAsDefault}
                  onChange={(e) => setLinkSetAsDefault(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
                />
                <span>اعتماد هذا الحساب كقناة السحب الافتراضية فور التحقق</span>
              </label>
            </div>

            {linkFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold border flex items-start gap-2 ${
                  linkFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {linkFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                )}
                <span>{linkFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLinkingAccount}
              className="w-full min-h-[44px] px-5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white text-sm font-black transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {isLinkingAccount ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>جارٍ التحقق عبر بوابة بريد الجزائر...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>التحقق من الحساب وربطه قانونياً</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right/Action (RTL Left): Validated Withdrawal Execution Panel */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-stone-900">تنفيذ السحب اليدوي عبر بريد الجزائر (CCP / بريدي موب)</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                {executionStep === 'form'
                  ? 'سحب يدوي عبر CCP أو BaridiMob RIP (0 د.ج ضرائب مباشرة · متاح من 100 د.ج)'
                  : 'تأكيد الأرقام الـ 6 المرسلة إلى هاتفك المحمي وبريدك'}
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
              يدوي
            </span>
          </div>

          {executionStep === 'form' ? (
            <form onSubmit={handleStartWithdrawal} className="space-y-4">
              {/* Target Rail Selection (Linked Account or Manual Entry CCP / BaridiMob) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                  <span>القناة البريدية المستلمة (CCP أو بريدي موب)</span>
                  {accounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setUseQuickManualEntry((v) => !v);
                        setExecutionError(null);
                      }}
                      className="text-emerald-700 hover:underline font-bold"
                    >
                      {useQuickManualEntry ? 'اختيار من الحسابات المربوطة' : 'إدخال رقم CCP أو RIP يدوياً'}
                    </button>
                  )}
                </div>

                {selectedLinkedAccount && !useQuickManualEntry ? (
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-900">
                        {selectedLinkedAccount.methodLabelAr}
                      </span>
                      <span className="text-emerald-700 font-bold">موثق ✓</span>
                    </div>
                    <div className="font-mono font-black text-sm text-stone-900 tabular-nums">
                      {selectedLinkedAccount.maskedAccountReference}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      {selectedLinkedAccount.holderName} · {selectedLinkedAccount.postalCenterName}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-stone-800">اختر قناة الصرف اليدوي:</span>
                      <div className="inline-flex rounded-lg bg-white p-0.5 border border-stone-200 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setQuickMethod('baridimob')}
                          className={`px-2.5 py-1 rounded-md ${
                            quickMethod === 'baridimob' ? 'bg-stone-900 text-white' : 'text-stone-700'
                          }`}
                        >
                          بريدي موب RIP
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickMethod('ccp')}
                          className={`px-2.5 py-1 rounded-md ${
                            quickMethod === 'ccp' ? 'bg-stone-900 text-white' : 'text-stone-700'
                          }`}
                        >
                          CCP بريد الجزائر
                        </button>
                      </div>
                    </div>

                    {quickMethod === 'baridimob' ? (
                      <div>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={24}
                          value={quickAccountInput}
                          onChange={(e) => setQuickAccountInput(e.target.value)}
                          placeholder="00799999xxxxxxxxxxxx"
                          dir="ltr"
                          className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                        />
                        {quickAccountInput.trim().length > 0 && (
                          <p
                            className={`text-[11px] mt-1 font-semibold ${
                              quickRipValidation.isValid ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {quickRipValidation.isValid
                              ? 'RIP بريدي موب مطابق ✓'
                              : quickRipValidation.errorMessage}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={12}
                            value={quickCcpNumberInput}
                            onChange={(e) => setQuickCcpNumberInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
                            placeholder="رقم CCP"
                            dir="ltr"
                            className="col-span-2 h-10 px-3 rounded-lg border border-stone-300 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={2}
                            value={quickCcpKeyInput}
                            onChange={(e) => setQuickCcpKeyInput(e.target.value.replace(/\D/g, '').slice(0, 2))}
                            placeholder="Clé"
                            dir="ltr"
                            className="h-10 px-3 rounded-lg border border-stone-300 bg-white font-mono text-xs text-center text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                          />
                        </div>
                        {(quickCcpNumberInput.trim().length > 0 || quickCcpKeyInput.trim().length > 0) && (
                          <p
                            className={`text-[11px] font-semibold ${
                              quickCcpValidation.isValid ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {quickCcpValidation.message}
                          </p>
                        )}
                      </div>
                    )}

                    <input
                      type="text"
                      value={quickBeneficiaryName}
                      onChange={(e) => setQuickBeneficiaryName(e.target.value)}
                      placeholder="اسم المستفيد في بريد الجزائر"
                      className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                )}
              </div>

              {/* Amount Input + Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                  <span>المبلغ المطلوب سحبه (د.ج)</span>
                  <span className="font-mono text-stone-500 tabular-nums">
                    الحد الأدنى: 100 د.ج
                  </span>
                </div>
                <input
                  type="number"
                  min={100}
                  max={Math.max(100, availableToWithdrawDZD)}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(Math.max(0, Number(e.target.value) || 0))}
                  dir="ltr"
                  className="w-full h-11 px-3.5 rounded-xl border border-stone-300 bg-white font-mono text-base font-black text-stone-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-stone-900"
                />

                <div className="grid grid-cols-4 gap-1.5">
                  {[500, 2000, 5000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={availableToWithdrawDZD < preset}
                      onClick={() => setWithdrawAmount(preset)}
                      className="min-h-[34px] rounded-lg border border-stone-200 hover:bg-stone-100 disabled:opacity-40 text-xs font-mono font-bold text-stone-800 tabular-nums"
                    >
                      {preset.toLocaleString('ar-DZ')}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={availableToWithdrawDZD < 100}
                    onClick={() => setWithdrawAmount(availableToWithdrawDZD)}
                    className="min-h-[34px] rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 text-xs font-bold text-emerald-900 whitespace-nowrap"
                  >
                    كامل الرصيد
                  </button>
                </div>

                {withdrawAmount >= 100 && (
                  <p className="text-[11px] font-semibold text-stone-600 bg-stone-50 px-3 py-2 rounded-lg border border-stone-200">
                    {numberToArabicWordsDZD(withdrawAmount)}
                  </p>
                )}
              </div>

              {/* Legal Validation Checkbox */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={withdrawLegalAccepted}
                  onChange={(e) => setWithdrawLegalAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
                />
                <span>
                  تأكيد الاستيفاء القانوني للسحب اليدوي عبر بريد الجزائر (CCP أو بريدي موب RIP) وفق القانون 18-05 و 18-07،
                  مع تسوية سيرفر ڨوڨل أولاً وإلغاء الضرائب المباشرة من المنصة (0 د.ج).
                </span>
              </label>

              {!isWithdrawalActivated && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 font-bold flex items-center justify-between gap-2">
                  <span>يجب تفعيل السحب أولاً قبل إرسال طلب التحويل.</span>
                  <button
                    type="button"
                    onClick={() => void handleActivateWithdrawalFirst()}
                    disabled={isActivatingFirst || !hasSessionToken}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-black text-[11px] shrink-0"
                  >
                    {isActivatingFirst ? 'جارٍ التفعيل...' : 'تفعيل السحب الآن'}
                  </button>
                </div>
              )}

              {/* Owner Auth Status / Fallback Input */}
              {hasSessionToken ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>مصادقة المالك فعّالة بالجلسة المشفرة</span>
                  </span>
                  <span className="font-mono text-[11px] text-emerald-800">{ownerEmailMasked}</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-stone-700 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                    <span>الكود الشخصي السري للمالك</span>
                  </label>
                  <input
                    type="password"
                    value={ownerSecretFallback}
                    onChange={(e) => setOwnerSecretFallback(e.target.value)}
                    placeholder="أدخل الكود الشخصي السري للمالك..."
                    dir="ltr"
                    className="w-full h-11 px-3.5 rounded-xl border border-stone-300 bg-white font-mono text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                  />
                </div>
              )}

              {executionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                  <span>{executionError}</span>
                </div>
              )}

              {executionSuccessNote && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                  <span>{executionSuccessNote}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthorizing || isExecuting || availableToWithdrawDZD < 100 || !isWithdrawalActivated}
                className="w-full min-h-[46px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:text-stone-600 text-white text-sm font-black transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {isAuthorizing || isExecuting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{isExecuting ? 'جارٍ التحويل وإصدار السند...' : 'جارٍ التحقق الأمني...'}</span>
                  </>
                ) : !isWithdrawalActivated ? (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>فعّل السحب أولاً أعلاه للمتابعة</span>
                  </>
                ) : (
                  <>
                    <ArrowDownToLine className="w-4 h-4" />
                    <span>تنفيذ السحب الموثق وإصدار السند</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmOtpWithdrawal} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
                <div className="flex items-center justify-between font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-amber-700" />
                    <span>
                      {otpRequiresSms
                        ? `تأكيد السحب برسالة قصيرة SMS (${otpPhoneMaskedLabel || gatewayStatus?.authorizedPhoneMasked || ''})`
                        : 'تحقق الأمان لتأكيد السحب (6 أرقام)'}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums">{formatCountdown(otpRemainingSec)}</span>
                </div>
                <p className="leading-relaxed">
                  {otpDeliveryNotice ||
                    `انقل الأرقام الـ 6 المرسلة في رسالة SMS إلى هاتفك المحمي ${otpPhoneMaskedLabel || ownerEmailMasked}. المحاولات المتبقية: ${otpAttemptsRemaining}.`}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-stone-700">
                  انقل الأرقام الـ 6 المرسلة إلى هاتفك المحمي وضعها هنا لتأكيد السحب
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  dir="ltr"
                  className="w-full h-12 px-4 rounded-xl border border-stone-300 bg-white font-mono text-xl font-black tracking-[0.4em] text-center text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>

              {executionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                  <span>{executionError}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setExecutionStep('form');
                    setExecutionError(null);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-700 whitespace-nowrap"
                >
                  رجوع
                </button>
                <button
                  type="submit"
                  disabled={isExecuting || otpRemainingSec === 0}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 text-white text-sm font-black flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  {isExecuting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>جارٍ تأكيد التحويل...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>تأكيد الأرقام وتحرير المبلغ</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Ledger: Verified Postal Withdrawals History */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-stone-900">
              سجل السحوبات اليدوية لبريد الجزائر CCP وبريدي موب ({filteredWithdrawals.length})
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              جميع سندات الصرف اليدوية الرسمية عبر الحساب البريدي الجاري (CCP) وبريدي موب دون اقتطاع ضرائب مباشرة.
            </p>
          </div>

          <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 self-start sm:self-auto">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'baridimob', label: 'بريدي موب' },
              { id: 'ccp', label: 'بريد الجزائر CCP' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLedgerFilter(tab.id as any)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  ledgerFilter === tab.id
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-700 hover:text-stone-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredWithdrawals.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-500 font-semibold">
            لا توجد عمليات سحب مسجلة ضمن هذا التصنيف حتى الآن.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold">
                <tr>
                  <th className="py-3 px-4">السند / المرجع</th>
                  <th className="py-3 px-4">القناة والحساب</th>
                  <th className="py-3 px-4">المبلغ (د.ج)</th>
                  <th className="py-3 px-4">التاريخ</th>
                  <th className="py-3 px-4">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {filteredWithdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-stone-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-stone-900">
                        {w.officialBordereauNumber}
                      </div>
                      <div className="text-[11px] font-mono text-stone-500">
                        {w.transactionReference}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-stone-900">{w.methodLabel}</div>
                      <div className="text-[11px] font-mono text-stone-600">
                        {w.accountReference}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-black text-emerald-800 tabular-nums whitespace-nowrap">
                      {w.amountDZD.toLocaleString('ar-DZ')} د.ج
                    </td>
                    <td className="py-3.5 px-4 text-stone-600 font-mono text-[11px] whitespace-nowrap">
                      {w.timestamp}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectReceipt(w)}
                        className="min-h-[34px] px-3 rounded-lg border border-stone-200 hover:bg-stone-100 text-xs font-bold text-stone-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>عرض السند</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
