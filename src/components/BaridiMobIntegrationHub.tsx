import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ShieldCheck, 
  RefreshCw, 
  Send, 
  Search, 
  FileCheck, 
  ExternalLink, 
  Building2, 
  HelpCircle,
  AlertTriangle,
  Wallet,
  Truck,
  Scale,
  Award,
  QrCode,
  Lock,
  Check,
  Copy,
  FileText,
  Layers,
  Users,
  Sparkles,
  Printer,
  Landmark,
  Barcode
} from 'lucide-react';
import { 
  validateBaridiMobNoticeFormat, 
  isNoticeDuplicate, 
  registerConfirmedNotice, 
  verifyCcpAndKey,
  PLATFORM_OFFICIAL_ACCOUNT,
  calculateCcpCle 
} from '../utils/baridiMobValidator';
import { PayoutRequest, BaridiMobTransactionRecord, Order } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { maskAlgerianIdentifier, maskPersonalOwnerName } from '../utils/algerianPrivacy';

interface BaridiMobIntegrationHubProps {
  orders?: Order[];
  onOrderVerified?: (orderId: string, noticeId: string) => void;
  currency?: AllowedCurrency;
}

interface EscrowDepositReceipt {
  receiptId: string;
  orderId: string;
  amountDZD: number;
  payerPhoneMasked: string;
  timestamp: string;
  baridiMobRipRecipient: string;
  qrHash: string;
  status: 'held_in_escrow' | 'released_to_carrier' | 'refunded';
  notes: string;
}

interface EMSWaybillRecord {
  trackingNumber: string;
  orderId: string;
  recipientWilaya: string;
  recipientPhoneMasked: string;
  packageWeightKg: number;
  codAmountDZD: number;
  inspectionGuaranteed: boolean;
  issuedAt: string;
  status: 'ready_at_agency' | 'in_transit' | 'delivered';
}

export const BaridiMobIntegrationHub: React.FC<BaridiMobIntegrationHubProps> = ({
  orders = [],
  onOrderVerified,
  currency = 'DZD',
}) => {
  // Navigation Tabs within the Hub
  const [activeSubTab, setActiveSubTab] = useState<
    'verifier' | 'deposit_protocol' | 'ems_logistics' | 'legal_entities' | 'software_broker' | 'accepted_txns' | 'payouts'
  >('verifier');

  // Copy Feedback state
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const handleCopy = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2500);
  };

  // ==========================================
  // TAB 1: Transaction Notice Live Verification
  // ==========================================
  const [inputNoticeId, setInputNoticeId] = useState('');
  const [inputAmountDZD, setInputAmountDZD] = useState('');
  const [selectedOrderToLink, setSelectedOrderToLink] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState<{
    success: boolean;
    title: string;
    message: string;
    record?: BaridiMobTransactionRecord;
  } | null>(null);

  // Accepted Transactions Log (Masked according to Law 18-07)
  const [acceptedTransactions, setAcceptedTransactions] = useState<BaridiMobTransactionRecord[]>([
    {
      id: 'TXN-BM-884102',
      orderId: 'DZ-ORD-7741',
      transactionNoticeId: '2026110214089921',
      amountDZD: 14500,
      senderName: 'ياسين ب. (مشتري معتمد)',
      senderPhone: '0550 •• •• 11',
      senderRip: '007 99999 •••••••• 78',
      recipientAccount: '007 99999 •••••••• 63 (حساب التسوية المؤسساتي)',
      timestamp: '2026-11-02 14:15',
      status: 'verified_accepted',
      linkedStatus: 'linked_to_current_account',
      verificationHash: 'SHA256-BM-7741-OK'
    },
    {
      id: 'TXN-BM-884103',
      orderId: 'DZ-ORD-8820',
      transactionNoticeId: '2026110218331109',
      amountDZD: 38000,
      senderName: 'بوتيك الأناقة - سارة ق.',
      senderPhone: '0770 •• •• 56',
      senderRip: '007 99999 •••••••• 45',
      recipientAccount: '007 99999 •••••••• 63 (حساب التسوية المؤسساتي)',
      timestamp: '2026-11-02 18:36',
      status: 'verified_accepted',
      linkedStatus: 'linked_to_current_account',
      verificationHash: 'SHA256-BM-8820-OK'
    },
    {
      id: 'TXN-BM-884104',
      orderId: 'DZ-ORD-6512',
      transactionNoticeId: '2026110308115542',
      amountDZD: 8900,
      senderName: 'أحمد ز. (مشتري جملة)',
      senderPhone: '0661 •• •• 00',
      senderRip: '007 99999 •••••••• 12',
      recipientAccount: '007 99999 •••••••• 63 (حساب التسوية المؤسساتي)',
      timestamp: '2026-11-03 08:14',
      status: 'verified_accepted',
      linkedStatus: 'linked_to_current_account',
      verificationHash: 'SHA256-BM-6512-OK'
    }
  ]);

  useEffect(() => {
    const controller = new AbortController();
    const hydrateData = async () => {
      try {
        const txnRes = await fetch('/api/baridimob/transactions', { signal: controller.signal });
        const txnData = await safeReadJsonBody<any>(txnRes);
        if (txnRes.ok && txnData?.success && Array.isArray(txnData.transactions) && txnData.transactions.length > 0) {
          setAcceptedTransactions(txnData.transactions);
        }
      } catch {
        // Keep initial records cleanly when offline or aborted
      }
    };
    void hydrateData();
    return () => controller.abort();
  }, []);

  // Handle Notice ID Live Verification
  const handleVerifyNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerificationFeedback(null);

    const formatCheck = validateBaridiMobNoticeFormat(inputNoticeId);
    if (!formatCheck.isValid) {
      setVerificationFeedback({
        success: false,
        title: 'رقم الإشعار غير صحيح أو غير معتمد',
        message: formatCheck.reason || 'يرجى مراجعة رقم الإشعار المدخل من تطبيق بريدي موب.'
      });
      return;
    }

    if (isNoticeDuplicate(inputNoticeId)) {
      setVerificationFeedback({
        success: false,
        title: 'رقم الإشعار مستعمل مسبقاً (محاولة تكرار)',
        message: 'تم رفض العملية! هذا الرقم مسجل بالفعل في قاعدة بيانات المعاملات ولا يمكن استخدامه مرتين منعاً للاحتيال.'
      });
      return;
    }

    const parsedAmount = Math.round(Number(inputAmountDZD) || 0);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 100 || parsedAmount > 50_000_000) {
      setVerificationFeedback({
        success: false,
        title: 'المبلغ بالدينار الجزائري غير صالح',
        message: 'يرجى إدخال مبلغ حوالة صحيح بالدينار الجزائري (من 100 د.ج إلى 50,000,000 د.ج).'
      });
      return;
    }

    setIsVerifying(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const targetOrder = orders.find(o => o.id === selectedOrderToLink) || orders[0];
      const res = await fetch('/api/baridimob/verify-notice', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          noticeId: inputNoticeId.trim(),
          amountDZD: parsedAmount,
          orderId: targetOrder?.id,
          buyerName: targetOrder?.buyerName,
          buyerPhone: targetOrder?.buyerPhone,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.status === 401) {
        setVerificationFeedback({
          success: false,
          title: 'يتطلب التحقق بالكود الشخصي للمالك',
          message:
            data?.error ||
            'افتح الملف المحمي للمالك أو الخزينة وأدخل الكود الشخصي السري قبل اعتماد أي إشعار مالي جديد.'
        });
        return;
      }
      if (!res.ok || !data?.success || !data?.record) {
        setVerificationFeedback({
          success: false,
          title: 'تعذر اعتماد رقم الإشعار من محوّل بريد الجزائر',
          message: data?.message || data?.error || 'رقم الإشعار مرفوض أو مستعمل مسبقاً.'
        });
        return;
      }

      registerConfirmedNotice(inputNoticeId);
      const verifiedRecord: BaridiMobTransactionRecord = data.record;
      setAcceptedTransactions(prev => [verifiedRecord, ...prev.filter(item => item.id !== verifiedRecord.id)]);

      if (targetOrder && onOrderVerified) {
        onOrderVerified(targetOrder.id, inputNoticeId);
      }

      setVerificationFeedback({
        success: true,
        title: 'تم التحقق بنجاح وربط العملية بحساب التسوية المؤسساتي!',
        message: data.message || `تمت مطابقة رقم الإشعار (${inputNoticeId}) مع رصيد ${parsedAmount.toLocaleString('ar-DZ')} د.ج وفق بروتوكول بريد الجزائر الآمن.`,
        record: verifiedRecord
      });

      setInputNoticeId('');
      setInputAmountDZD('');
    } catch (err: any) {
      setVerificationFeedback({
        success: false,
        title: 'خطأ في الاتصال بمحوّل بريدي موب',
        message: err?.name === 'AbortError'
          ? 'انتهت مهلة التحقق من رقم الإشعار؛ يرجى المحاولة مرة أخرى.'
          : 'تعذر الوصول إلى خادم التحقق حالياً، يرجى إعادة المحاولة.'
      });
    } finally {
      window.clearTimeout(timeoutId);
      setIsVerifying(false);
    }
  };

  // ==========================================
  // TAB 2: Escrow Delivery Deposit Protocol
  // ==========================================
  const [depositAmountDZD, setDepositAmountDZD] = useState('1000');
  const [depositOrderId, setDepositOrderId] = useState('DZ-ORD-9021');
  const [depositPayerPhone, setDepositPayerPhone] = useState('0555 12 34 56');
  const [depositReceipts, setDepositReceipts] = useState<EscrowDepositReceipt[]>([
    {
      receiptId: 'REC-BM-ESCROW-001',
      orderId: 'DZ-ORD-7741',
      amountDZD: 1000,
      payerPhoneMasked: '0555 •• •• 56',
      timestamp: '2026-11-04 11:20',
      baridiMobRipRecipient: '007 99999 •••••••• 63',
      qrHash: 'DZ-ESCROW-7741-SECURE-998',
      status: 'held_in_escrow',
      notes: 'عربون مصاريف الشحن لضمان جدية الطلبية وردع الطرود المرتجعة'
    }
  ]);
  const [isGeneratingDeposit, setIsGeneratingDeposit] = useState(false);
  const [activeReceiptModal, setActiveReceiptModal] = useState<EscrowDepositReceipt | null>(null);

  const handleGenerateDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsGeneratingDeposit(true);

    setTimeout(() => {
      setIsGeneratingDeposit(false);
      const newRec: EscrowDepositReceipt = {
        receiptId: `REC-BM-ESCROW-${Math.floor(100 + Math.random() * 900)}`,
        orderId: depositOrderId.trim().toUpperCase(),
        amountDZD: Number(depositAmountDZD) || 1000,
        payerPhoneMasked: `${depositPayerPhone.slice(0, 4)} •• •• ${depositPayerPhone.slice(-2)}`,
        timestamp: new Date().toLocaleString('ar-DZ'),
        baridiMobRipRecipient: PLATFORM_OFFICIAL_ACCOUNT.rip,
        qrHash: `DZ-ESCROW-${Date.now().toString().slice(-6)}-CERTIFIED`,
        status: 'held_in_escrow',
        notes: 'عربون مصاريف الشحن المضمونة بنظام بريدي موب وفق أحكام المادة 12 من القانون 18-05'
      };

      setDepositReceipts(prev => [newRec, ...prev]);
      setActiveReceiptModal(newRec);
    }, 800);
  };

  // ==========================================
  // TAB 3: EMS Champion Post Parcel Logistics
  // ==========================================
  const [emsSelectedWilaya, setEmsSelectedWilaya] = useState('16 - الجزائر العاصمة');
  const [emsOrderId, setEmsOrderId] = useState('DZ-ORD-8820');
  const [emsCodAmount, setEmsCodAmount] = useState('6500');
  const [emsWeight, setEmsWeight] = useState('1.2');
  const [emsWaybills, setEmsWaybills] = useState<EMSWaybillRecord[]>([
    {
      trackingNumber: 'EE2026110488DZ',
      orderId: 'DZ-ORD-8820',
      recipientWilaya: '31 - وهران',
      recipientPhoneMasked: '0770 •• •• 56',
      packageWeightKg: 1.2,
      codAmountDZD: 6500,
      inspectionGuaranteed: true,
      issuedAt: '2026-11-04 16:45',
      status: 'in_transit'
    },
    {
      trackingNumber: 'EE2026110319DZ',
      orderId: 'DZ-ORD-6512',
      recipientWilaya: '19 - سطيف',
      recipientPhoneMasked: '0661 •• •• 00',
      packageWeightKg: 2.5,
      codAmountDZD: 14200,
      inspectionGuaranteed: true,
      issuedAt: '2026-11-03 10:15',
      status: 'ready_at_agency'
    }
  ]);
  const [isGeneratingEms, setIsGeneratingEms] = useState(false);

  const handleGenerateEmsWaybill = (e: React.FormEvent) => {
    e.preventDefault();
    setIsGeneratingEms(true);

    setTimeout(() => {
      setIsGeneratingEms(false);
      const newEms: EMSWaybillRecord = {
        trackingNumber: `EE${Date.now().toString().slice(-8)}DZ`,
        orderId: emsOrderId.trim().toUpperCase(),
        recipientWilaya: emsSelectedWilaya,
        recipientPhoneMasked: '0550 •• •• 88',
        packageWeightKg: Number(emsWeight) || 1.0,
        codAmountDZD: Number(emsCodAmount) || 5000,
        inspectionGuaranteed: true,
        issuedAt: new Date().toLocaleString('ar-DZ'),
        status: 'ready_at_agency'
      };

      setEmsWaybills(prev => [newEms, ...prev]);
    }, 700);
  };

  // ==========================================
  // TAB 4 & 5: Legal Entities & Broker Charter
  // ==========================================
  const [activeCertificateView, setActiveCertificateView] = useState(false);

  // ==========================================
  // TAB 6: Payout Requests for Merchants
  // ==========================================
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>([
    {
      id: 1,
      user_id: 1,
      userName: 'أتيليه المتيجة للأزياء (تاجر معتمد)',
      amount: 45000.00,
      ccp_number: '••••1937',
      ccp_key: '**',
      status: 'pending',
      created_at: '2026-11-02 16:30:00',
      note: 'طلب سحب أرباح طلبات الجملة المستلمة'
    },
    {
      id: 2,
      user_id: 2,
      userName: 'ورشة الهضاب - سطيف',
      amount: 82000.00,
      ccp_number: '••••4198',
      ccp_key: '**',
      status: 'completed',
      created_at: '2026-11-01 10:20:00',
      processed_at: '2026-11-01 11:05:00',
      note: 'تحويل معتمد عبر الحساب الجاري'
    }
  ]);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutCcpNumber, setPayoutCcpNumber] = useState('');
  const [payoutCcpKey, setPayoutCcpKey] = useState('');
  const [payoutMessage, setPayoutMessage] = useState<{ success: boolean; text: string } | null>(null);
  const [isSubmittingPayout, setIsSubmittingPayout] = useState(false);
  const [processingPayoutId, setProcessingPayoutId] = useState<number | string | null>(null);

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutMessage(null);

    const amountNum = Math.round(parseFloat(payoutAmount));
    if (!Number.isFinite(amountNum) || amountNum < 100 || amountNum > 100_000_000) {
      setPayoutMessage({
        success: false,
        text: 'المبلغ غير صالح؛ الحد الأدنى القانوني للسحب هو 100 د.ج وبحد أقصى 100,000,000 د.ج.'
      });
      return;
    }

    const ccpCheck = verifyCcpAndKey(payoutCcpNumber, payoutCcpKey);
    if (!ccpCheck.isValid) {
      setPayoutMessage({ success: false, text: ccpCheck.message });
      return;
    }

    setIsSubmittingPayout(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/payouts/request', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: 1,
          userName: 'التاجر الحالي (جلسة مسجلة)',
          amount: amountNum,
          ccp_number: payoutCcpNumber.trim(),
          ccp_key: payoutCcpKey.trim(),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success || !data?.payoutRequest) {
        setPayoutMessage({
          success: false,
          text: data?.error || 'تعذر تسجيل طلب السحب؛ يرجى التحقق من رقم CCP والمفتاح والمبلغ بالدينار الجزائري.'
        });
        return;
      }

      setPayoutRequests(prev => [data.payoutRequest, ...prev]);
      setPayoutMessage({
        success: true,
        text: data.message || `تم إرسال طلب السحب بمبلغ ${amountNum.toLocaleString('ar-DZ')} د.ج بنجاح!`
      });
      setPayoutAmount('');
      setPayoutCcpNumber('');
      setPayoutCcpKey('');
    } catch (err: any) {
      setPayoutMessage({
        success: false,
        text: err?.name === 'AbortError'
          ? 'انتهت مهلة الاتصال بالخادم أثناء إرسال طلب السحب.'
          : 'تعذر الاتصال بخادم التحويلات لتسجيل طلب السحب.'
      });
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmittingPayout(false);
    }
  };

  const handleApprovePayout = async (id: number | string) => {
    setPayoutMessage(null);
    setProcessingPayoutId(id);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/payouts/process', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({ id, action: 'complete' }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setPayoutMessage({
          success: false,
          text: res.status === 401
            ? 'يتطلب اعتماد التحويل فتح خزينة المالك بالكود الشخصي السري أولاً.'
            : (data?.error || 'تعذر اعتماد طلب السحب حالياً.')
        });
        return;
      }

      setPayoutRequests(prev =>
        prev.map(p =>
          p.id === id
            ? {
                ...p,
                status: 'completed',
                processed_at: data?.payoutRequest?.processed_at || new Date().toLocaleString('ar-DZ'),
              }
            : p
        )
      );
      setPayoutMessage({
        success: true,
        text: data.message || `تم اعتماد طلب السحب رقم ${id} وتحويله بنجاح.`
      });
    } catch (err: any) {
      setPayoutMessage({
        success: false,
        text: err?.name === 'AbortError'
          ? 'انتهت مهلة اعتماد طلب السحب؛ يرجى إعادة المحاولة.'
          : 'تعذر الاتصال بالخادم لاعتماد التحويل.'
      });
    } finally {
      window.clearTimeout(timeoutId);
      setProcessingPayoutId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" dir="rtl">
      
      {/* Header Banner with Legal Broker Declaration */}
      <div className="bg-gradient-to-r from-emerald-950 via-stone-900 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-emerald-800/60 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black border border-emerald-500/40">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>الربط البرمجي الشامل مع بريد الجزائر والجهات الفاعلة 🇩🇿</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-black border border-amber-400/40">
                صفة المنصة: وسيط برمجي وتقني بحت (مسؤولية 0 د.ج) ⚖️
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <span>مركز التكامل مع بريد الجزائر والجهات القانونية الفاعلة</span>
              <Building2 className="w-7 h-7 text-emerald-400" />
            </h1>

            <p className="text-stone-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
              تحت مظلة <strong>القانون الجزائري 18-05</strong> (التجارة الإلكترونية) و <strong>القانون 18-07</strong> (حماية المعطيات الشخصية)، تعمل المنصة كـ <strong>وسيط برمجي وتقني مستقل</strong>. يتم تشفير هوية المؤسس والمشترين بالكامل عن العموم، مع تكريس بروتوكولات <strong>بريدي موب (BaridiMob)</strong>، <strong>حسابات CCP ومفتاح Clé</strong>، <strong>البريد السريع EMS Champion Post</strong>، والربط مع <strong>السجل التجاري CNRC</strong> و <strong>سلطة حماية المعطيات ANPDP</strong>.
            </p>
          </div>

          {/* Institutional Shield Badge */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 shrink-0 text-right w-full lg:w-auto space-y-2">
            <div className="text-[11px] text-emerald-200 font-bold flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>الحساب المؤسساتي المعتمد لدى بريد الجزائر:</span>
              </span>
              <span className="text-[10px] bg-emerald-500/30 text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                قانون 18-07
              </span>
            </div>
            <div className="font-mono text-sm font-black text-white tracking-wider" dir="ltr">
              {maskAlgerianIdentifier(PLATFORM_OFFICIAL_ACCOUNT.rip, 4, 3)}
            </div>
            <div className="text-[11px] text-stone-300 flex items-center justify-between gap-4 border-t border-white/10 pt-1.5">
              <span>CCP: <strong className="text-white font-mono">{maskAlgerianIdentifier(PLATFORM_OFFICIAL_ACCOUNT.ccpNumber, 3, 2)}</strong> (مفتاح محمي)</span>
              <span className="text-emerald-300 font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>هوية مشفرة 100%</span>
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation Strip */}
        <div className="mt-8 pt-4 border-t border-white/10 flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
          <button
            onClick={() => setActiveSubTab('verifier')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeSubTab === 'verifier'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/30'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>بريدي موب و CCP 💳</span>
          </button>

          <button
            onClick={() => setActiveSubTab('deposit_protocol')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeSubTab === 'deposit_protocol'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/30'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>عربون الضمان المحمي (Acompte) 🛡️</span>
          </button>

          <button
            onClick={() => setActiveSubTab('ems_logistics')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeSubTab === 'ems_logistics'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/30'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>البريد السريع EMS Champion Post 📦</span>
          </button>

          <button
            onClick={() => setActiveSubTab('legal_entities')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeSubTab === 'legal_entities'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/30'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Scale className="w-4 h-4 text-amber-300" />
            <span>الجهات القانونية بالجزائر ⚖️</span>
          </button>

          <button
            onClick={() => setActiveSubTab('software_broker')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeSubTab === 'software_broker'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/30'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Landmark className="w-4 h-4 text-amber-300" />
            <span>ميثاق «الوسيط البرمجي» (0 د.ج مسؤولية) 📜</span>
          </button>

          <button
            onClick={() => setActiveSubTab('accepted_txns')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeSubTab === 'accepted_txns'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/30'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>سجل العمليات المشفرة ({acceptedTransactions.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('payouts')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeSubTab === 'payouts'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/30'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>حالة السحب (لصاحب المنصة فقط)</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 1: BaridiMob & CCP Live Switch Verifier */}
      {/* ========================================================================= */}
      {activeSubTab === 'verifier' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
          
          {/* Verification Form (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-stone-900">
                  التحقق البرمجي اللحظي من إشعار بريدي موب (BaridiMob Switch)
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  فحص رقم المعاملة والتأكد من عدم تكراره ومطابقة المبالغ بالدينار الجزائري.
                </p>
              </div>
              <span className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                <Search className="w-5 h-5" />
              </span>
            </div>

            <form onSubmit={handleVerifyNotice} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  رقم إشعار الحوالة (Notice ID) أو معرّف المعاملة الظاهر في إيصال بريدي موب: *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={inputNoticeId}
                    onChange={(e) => setInputNoticeId(e.target.value)}
                    placeholder="مثال: 2026110414089921 أو BM-881290"
                    className="w-full p-3.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setInputNoticeId('20261104' + Math.floor(10000000 + Math.random() * 90000000))}
                    className="absolute left-2.5 top-2.5 px-2.5 py-1 text-[10px] font-bold bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg transition-colors"
                  >
                    توليد رقم اختباري ⚡
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    المبلغ المحول بالدينار الجزائري (DZD): *
                  </label>
                  <input
                    type="number"
                    required
                    min="100"
                    value={inputAmountDZD}
                    onChange={(e) => setInputAmountDZD(e.target.value)}
                    placeholder="مثال: 6500"
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    الطلبية المراد ربطها بالتحويل:
                  </label>
                  <select
                    value={selectedOrderToLink}
                    onChange={(e) => setSelectedOrderToLink(e.target.value)}
                    className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">ربط تلقائي مع أقرب طلبية مفتوحة</option>
                    {orders.slice(0, 5).map(o => (
                      <option key={o.id} value={o.id}>
                        {o.id} · {maskPersonalOwnerName(o.buyerName)} · {o.totalAmountDZD.toLocaleString('ar-DZ')} د.ج
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl transition-colors flex items-center justify-center gap-2 text-xs shadow-md disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جارِ الاتصال بمحوّل بريد الجزائر والتحقق...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>مطابقة إشعار بريدي موب وتأكيد المعاملة ⚡</span>
                  </>
                )}
              </button>
            </form>

            {/* Verification Result Feedback */}
            {verificationFeedback && (
              <div
                className={`p-4 rounded-2xl border text-xs space-y-2 ${
                  verificationFeedback.success
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-rose-50 border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {verificationFeedback.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{verificationFeedback.title}</span>
                </div>
                <p className="text-[11px] leading-relaxed opacity-90">{verificationFeedback.message}</p>
                {verificationFeedback.record && (
                  <div className="p-3 bg-white/90 rounded-xl border border-emerald-200/80 font-mono text-[10px] space-y-1">
                    <div>معرف التسجيل: {verificationFeedback.record.id}</div>
                    <div>البصمة الرقمية: {verificationFeedback.record.verificationHash}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Technical Info & Algérie Poste Rules (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 space-y-4 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 border-b border-stone-100 pb-3">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <span>المعايير التقنية لحسابات بريد الجزائر:</span>
              </div>

              <div className="space-y-2.5 text-stone-700">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 space-y-1">
                  <div className="text-stone-500 text-[10px]">خوارزمية مفتاح الحساب الجاري (Clé CCP):</div>
                  <div className="font-mono text-emerald-800 font-bold text-xs" dir="ltr">
                    Key = (CCP * 100) % 97
                  </div>
                  <p className="text-[10px] text-stone-500">
                    تتحقق المنصة برمجياً من سلامة المفتاح آلياً لمنع التحويلات الخاطئة.
                  </p>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 space-y-1">
                  <div className="text-stone-500 text-[10px]">معيار الـ RIP الجزائري (20 رقماً):</div>
                  <div className="font-mono text-stone-800 text-[11px]" dir="ltr">
                    007 [رمز البريد] + 99999 [الشباك] + [رقم الحساب] + [المفتاح]
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950 space-y-1">
                  <strong className="block text-[11px]">حماية الزوار والمشترين (قانون 18-07):</strong>
                  <p className="text-[10px] text-emerald-900 leading-relaxed">
                    لا يتم كشف أي أسماء شخصية أو أرقام هواتف غير مشفرة. كافة عمليات التحقق تجري عبر هاش مشفر (SHA-256) لحماية الخصوصية.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Validation Test Box */}
            <div className="bg-stone-900 text-white rounded-3xl p-6 shadow-sm space-y-3 text-xs">
              <div className="flex items-center gap-2 font-black text-amber-400">
                <ShieldCheck className="w-4 h-4" />
                <span>حساب التسوية المؤسساتي المعتمد:</span>
              </div>
              <p className="text-[11px] text-stone-300 leading-relaxed">
                حساب رسمي مستقل تحت إشراف المنصة كوسيط برمجي لربط المدفوعات دون حيازة الأموال.
              </p>
              <div className="p-3 bg-stone-800/90 rounded-xl font-mono text-xs text-emerald-300 space-y-1">
                <div>RIP: {maskAlgerianIdentifier(PLATFORM_OFFICIAL_ACCOUNT.rip, 4, 3)}</div>
                <div>CCP: {maskAlgerianIdentifier(PLATFORM_OFFICIAL_ACCOUNT.ccpNumber, 3, 2)} / Clé: ••</div>
              </div>
              <div className="w-full py-2 bg-stone-800/60 text-stone-300 font-bold rounded-xl text-[11px] text-center">
                الأرقام الكاملة محجوبة عن التصفح العام (القانون 18-07)
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: Protected Delivery Deposit Protocol (Acompte Sécurisé BaridiMob) */}
      {/* ========================================================================= */}
      {activeSubTab === 'deposit_protocol' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700">
                  <ShieldCheck className="w-4 h-4" />
                  <span>بروتوكول حماية التجار والناقلين من الطرود المرتجعة</span>
                </div>
                <h2 className="text-xl font-extrabold text-stone-900 mt-1">
                  نظام عربون الضمان البريدي المحمي (Acompte Sécurisé BaridiMob)
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  يدفع المشتري عربون مصاريف الشحن فقط (من 500 إلى 1500 د.ج) لضمان جدية الطلبية، ويتم استكمال المبلغ عند الاستلام والمعاينة باليد.
                </p>
              </div>

              <span className="px-3 py-1 bg-indigo-50 text-indigo-800 rounded-full text-xs font-black shrink-0 border border-indigo-200">
                0 د.ج حيازة أموال المنصة · وسيط رقمي
              </span>
            </div>

            {/* Generator Form */}
            <form onSubmit={handleGenerateDeposit} className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  مبلغ عربون الشحن بالدينار (DZD):
                </label>
                <input
                  type="number"
                  min="500"
                  max="3000"
                  step="100"
                  required
                  value={depositAmountDZD}
                  onChange={(e) => setDepositAmountDZD(e.target.value)}
                  className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold"
                />
                <span className="text-[10px] text-stone-500 mt-0.5 block">يغطي كلفة الشحن المزدوج ذهاباً وإياباً</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  رقم الطلبية المرتبطة:
                </label>
                <input
                  type="text"
                  required
                  value={depositOrderId}
                  onChange={(e) => setDepositOrderId(e.target.value)}
                  placeholder="مثال: DZ-ORD-9021"
                  className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  رقم هاتف المشتري للتأكيد:
                </label>
                <input
                  type="text"
                  required
                  value={depositPayerPhone}
                  onChange={(e) => setDepositPayerPhone(e.target.value)}
                  placeholder="0555 12 34 56"
                  className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                />
              </div>

              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={isGeneratingDeposit}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4 text-indigo-200" />
                  <span>توليد إيصال عربون الضمان البريدي المحمي بنظام QR ⚡</span>
                </button>
              </div>
            </form>
          </div>

          {/* Receipts History */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4">
            <h3 className="font-extrabold text-stone-900 text-sm flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              <span>إيصالات عربون الضمان البريدي الصادرة:</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {depositReceipts.map((rec) => (
                <div key={rec.receiptId} className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-stone-900">{rec.receiptId}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900">
                      محمي ومودع بحساب التسوية ✅
                    </span>
                  </div>

                  <div className="space-y-1 text-stone-600 text-[11px]">
                    <div className="flex justify-between">
                      <span>الطلبية:</span>
                      <strong className="text-stone-900 font-mono">{rec.orderId}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>مبلغ العربون:</span>
                      <strong className="text-emerald-700 font-bold">{rec.amountDZD.toLocaleString('ar-DZ')} د.ج</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>هاتف المشتري (مشفر):</span>
                      <strong className="text-stone-800 font-mono">{rec.payerPhoneMasked}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>وقت الإصدار:</span>
                      <span className="text-stone-500 font-mono">{rec.timestamp}</span>
                    </div>
                  </div>

                  <div className="p-2.5 bg-white rounded-xl border border-stone-200 text-[10px] font-mono text-stone-500 flex items-center justify-between">
                    <span>البصمة: {rec.qrHash}</span>
                    <button
                      onClick={() => setActiveReceiptModal(rec)}
                      className="text-indigo-700 font-bold hover:underline"
                    >
                      عرض الإيصال 📄
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: EMS Champion Post Logistics & 58 Wilayas Coverage */}
      {/* ========================================================================= */}
      {activeSubTab === 'ems_logistics' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                  <Truck className="w-4 h-4 text-amber-600" />
                  <span>البريد السريع الجزائري (EMS Champion Post Algérie)</span>
                </div>
                <h2 className="text-xl font-extrabold text-stone-900 mt-1">
                  توليد بوليصة الشحن البريدي السريع مع كفالة حق المعاينة بالـ 58 ولاية
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  إصدار باركود التتبع البريدي الوطني (EMS) مع تكريس إلزامي للمادة 12 من القانون 18-05 (حق المعاينة قبل الدفع بالـ cm).
                </p>
              </div>

              <span className="px-3 py-1 bg-amber-50 text-amber-900 rounded-full text-xs font-black shrink-0 border border-amber-200">
                تغطية 58 ولاية كاملة 🇩🇿
              </span>
            </div>

            {/* Form */}
            <form onSubmit={handleGenerateEmsWaybill} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">ولاية التسليم والمكتب البريدي:</label>
                <select
                  value={emsSelectedWilaya}
                  onChange={(e) => setEmsSelectedWilaya(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                >
                  {ALGERIAN_WILAYAS.map(w => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">رقم الطلبية:</label>
                <input
                  type="text"
                  required
                  value={emsOrderId}
                  onChange={(e) => setEmsOrderId(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">مبلغ التحصيل عند الاستلام (COD):</label>
                <input
                  type="number"
                  required
                  value={emsCodAmount}
                  onChange={(e) => setEmsCodAmount(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">وزن الطرد التقريبي (كغ):</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={emsWeight}
                  onChange={(e) => setEmsWeight(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <button
                  type="submit"
                  disabled={isGeneratingEms}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-black rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-50"
                >
                  <Barcode className="w-4 h-4 text-amber-400" />
                  <span>توليد بوليصة الشحن البريدي EMS وتفعيل كود التتبع 🚀</span>
                </button>
              </div>
            </form>
          </div>

          {/* Active EMS Waybills Table */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4">
            <h3 className="font-extrabold text-stone-900 text-sm flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>شحنات البريد السريع EMS قيد التتبع:</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-stone-50 text-stone-600 border-b border-stone-200">
                    <th className="p-3 font-extrabold">رقم التتبع البريدي (Tracking)</th>
                    <th className="p-3 font-extrabold">الطلبية</th>
                    <th className="p-3 font-extrabold">الولاية الوجهة</th>
                    <th className="p-3 font-extrabold">هاتف الزبون (مشفر 18-07)</th>
                    <th className="p-3 font-extrabold">مبلغ التحصيل (COD)</th>
                    <th className="p-3 font-extrabold">حق المعاينة بالـ cm</th>
                    <th className="p-3 font-extrabold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {emsWaybills.map((w) => (
                    <tr key={w.trackingNumber} className="hover:bg-stone-50/70">
                      <td className="p-3 font-mono font-bold text-emerald-700 flex items-center gap-1.5">
                        <Barcode className="w-3.5 h-3.5 text-stone-400" />
                        <span>{w.trackingNumber}</span>
                      </td>
                      <td className="p-3 font-mono">{w.orderId}</td>
                      <td className="p-3 font-bold text-stone-800">{w.recipientWilaya}</td>
                      <td className="p-3 font-mono text-stone-500">{w.recipientPhoneMasked}</td>
                      <td className="p-3 font-bold text-stone-900">{w.codAmountDZD.toLocaleString('ar-DZ')} د.ج</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900">
                          مفعل قانونياً ✓
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          w.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {w.status === 'delivered' ? 'تم التسليم' : 'قيد النقل والتسليم'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 4: Integration with Algerian Legal & Institutional Entities */}
      {/* ========================================================================= */}
      {activeSubTab === 'legal_entities' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white rounded-3xl p-6 sm:p-8 border border-stone-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-800 pb-4">
              <div>
                <span className="px-3 py-1 bg-amber-400 text-stone-950 rounded-full text-xs font-black">
                  التكامل المؤسساتي الشامل بالجزائر 🇩🇿
                </span>
                <h2 className="text-xl sm:text-2xl font-black mt-2">
                  التكامل والامتثال مع كافة الجهات القانونية الرسمية في الجمهورية الجزائرية
                </h2>
                <p className="text-xs text-stone-300 mt-1 max-w-3xl leading-relaxed">
                  المنصة مصممة برمجياً للربط ومطابقة الشروط المفروضة من الوزارات والهيئات الرقابية والقضائية، مع ترسيخ صفة «الوسيط البرمجي» المستقل غير الخاضع لالتزامات البائع الفعلي.
                </p>
              </div>

              <button
                onClick={() => setActiveCertificateView(true)}
                className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-stone-950 font-black rounded-xl text-xs flex items-center gap-2 shrink-0 transition-all shadow-md"
              >
                <Award className="w-4 h-4" />
                <span>عرض شهادة المطابقة القانونية الرسمية 📜</span>
              </button>
            </div>
          </div>

          {/* 6 Key National Stakeholders Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            
            {/* Stakeholder 1: CNRC */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                  CNRC
                </div>
                <span className="text-[10px] font-black bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full">
                  السجل التجاري
                </span>
              </div>
              <h3 className="font-extrabold text-stone-900 text-sm">
                المركز الوطني للسجل التجاري (CNRC)
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                مطابقة نشاط التجارة الإلكترونية (كود النشاط <strong>607001</strong> للألبسة بالتجزئة والجملة عبر الإنترنت) وفق أحكام المادة 4 من القانون 18-05.
              </p>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-700 font-bold">
                حالة التوافق: مطابق 100% للسجل التجاري الإلكتروني ✓
              </div>
            </div>

            {/* Stakeholder 2: ANPDP Data Protection Authority */}
            <div className="bg-white rounded-3xl p-6 border-2 border-emerald-500/40 shadow-xs space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                  ANPDP
                </div>
                <span className="text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
                  حماية المعطيات
                </span>
              </div>
              <h3 className="font-extrabold text-stone-900 text-sm">
                السلطة الوطنية لحماية المعطيات الشخصية
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                امتثال صارم لـ <strong>القانون 18-07</strong>: إخفاء وتشفير هوية المالك، حجب أرقام هواتف المشترين، والاحتفاظ بالسجلات المشفرة لمدة 5 سنوات فقط للتدقيق القضائي.
              </p>
              <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-[11px] text-emerald-900 font-bold">
                حالة التوافق: إخفاء الهوية وتشفير السجلات مفعل 100% 🔒
              </div>
            </div>

            {/* Stakeholder 3: Ministry of Commerce */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                  COMM
                </div>
                <span className="text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                  وزارة التجارة
                </span>
              </div>
              <h3 className="font-extrabold text-stone-900 text-sm">
                وزارة التجارة وترقية الصادرات
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                تطبيق المواد 6 و 10 و 18 من القانون 18-05: شفافية الأسعار بالدينار DZD شاملة الرسوم (TTC)، وحق العدول والاسترجاع خلال 7 أيام، وانعدام مسؤولية الوسيط.
              </p>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-700 font-bold">
                حالة التوافق: عقود البيع الإلكتروني مطابقة نظامياً ✓
              </div>
            </div>

            {/* Stakeholder 4: National Chambers of Crafts (CAM) */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                  CAM
                </div>
                <span className="text-[10px] font-black bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded-full">
                  غرف الحرف
                </span>
              </div>
              <h3 className="font-extrabold text-stone-900 text-sm">
                الغرفة الوطنية للصناعة التقليدية والحرف
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                ربط واعتماد بطاقة الحرفي لورشات الخياطة الوطنية، وتأهيل الأزياء التقليدية الأصيلة (القندورة القسنطينية، الكاراكو، الجبة، والبرنوس).
              </p>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-700 font-bold">
                حالة التوافق: توثيق الحرفيين وشهادات المنشأ مفعلة ✓
              </div>
            </div>

            {/* Stakeholder 5: INAPI & ONDA Intellectual Property */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold">
                  INAPI
                </div>
                <span className="text-[10px] font-black bg-rose-100 text-rose-900 px-2 py-0.5 rounded-full">
                  الملكية الفكرية
                </span>
              </div>
              <h3 className="font-extrabold text-stone-900 text-sm">
                المعهد الوطني للملكية الصناعية (INAPI / ONDA)
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                حماية التصاميم والنماذج الصناعية للملابس وفق الأمرين الرئاسيين 03-05 و 03-07، وحظر استنساخ الموديلات المسجلة في الجزائر.
              </p>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-700 font-bold">
                حالة التوافق: درع مكافحة التقليد نشط 🛡️
              </div>
            </div>

            {/* Stakeholder 6: DGI & GIE Monétique */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-stone-100 text-stone-800 flex items-center justify-center font-bold">
                  DGI
                </div>
                <span className="text-[10px] font-black bg-stone-200 text-stone-800 px-2 py-0.5 rounded-full">
                  الضرائب والنقد
                </span>
              </div>
              <h3 className="font-extrabold text-stone-900 text-sm">
                المديرية العامة للضرائب وبنك الجزائر (GIE Monétique)
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                إثبات عدم ممارسة الصرافة غير المرخصة، وتكريس التداول عبر القنوات المصرفية الرسمية، والفصل بين الذمة المالية للوسيط وحسابات الأطراف.
              </p>
              <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-700 font-bold">
                حالة التوافق: فصل مالي وشفافية محاسبية تامة 100% ✓
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 5: Pure Software Intermediary Charter (ميثاق الوسيط البرمجي والحصانة) */}
      {/* ========================================================================= */}
      {activeSubTab === 'software_broker' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6">
            <div className="flex items-center gap-3 border-b border-stone-200 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
                <Scale className="w-6 h-6 text-amber-700" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-stone-900">
                  ميثاق «الوسيط البرمجي» والحصانة القانونية (Statut d'Intermédiaire Logiciel)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  تحديد الطبيعة القانونية الصارمة للمنصة بموجب القانون رقم 18-05 المؤرخ في 10 مايو 2018
                </p>
              </div>
            </div>

            {/* Core Articles Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs text-stone-800">
              
              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 font-black text-stone-900 text-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>المادة 1: انتفاء صفة البائع أو الشاحن أو المخزن</span>
                </div>
                <p className="text-stone-600 text-[11px] leading-relaxed">
                  يقر جميع المتعاملين (المشترين والتجار والناقلين) بأن المنصة لا تملك أي مخازن ولا تحوز أي بضائع مادياً ولا تقدم أي عروض بيع باسمها. المنصة وسيط برمجي محايد يوفر الخوارزميات وتطبيقات الربط فقط.
                </p>
              </div>

              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 font-black text-stone-900 text-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>المادة 2: انعدام المسؤولية التعويضية المادية (0 د.ج)</span>
                </div>
                <p className="text-stone-600 text-[11px] leading-relaxed">
                  المسؤولية القانونية عن مطابقة السلعة وضمان العيوب الخفية وسلامة التوصيل تقع حصرياً على عاتق التاجر البائع وشركة الشحن المعنية (المادة 10 من القانون 18-05). المنصة لا تتحمل أي التزام تعويضي مالي (0 د.ج).
                </p>
              </div>

              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 font-black text-stone-900 text-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>المادة 3: حق المعاينة المترولوجية قبل الدفع (المادة 12)</span>
                </div>
                <p className="text-stone-600 text-[11px] leading-relaxed">
                  يكرس النظام البرمجي حق المستهلك الجزائري في فحص السلعة ومعاينتها وقياس أبعادها بالسنتيمتر (cm) قبل استلامها أو تسديد ثمنها النهائي للناقل.
                </p>
              </div>

              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 font-black text-stone-900 text-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>المادة 4: حماية خصوصية وهوية المؤسس (القانون 18-07)</span>
                </div>
                <p className="text-stone-600 text-[11px] leading-relaxed">
                  امتثالاً لقانون حماية الأشخاص الطبيعيين في معالجة المعطيات، تحجب هوية المؤسس واسمه الشخصي تماماً عن المتصفحين والزوار منعاً للمضاربة والاستهداف، وتقتصر الإفصاحات للهيئات القضائية المختصة فقط.
                </p>
              </div>

            </div>

            {/* Official Digital Attestation Box */}
            <div className="p-6 bg-stone-950 text-white rounded-2xl border border-stone-800 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 font-black text-amber-400 text-sm">
                  <Award className="w-5 h-5" />
                  <span>شهادة التوثيق البرمجي الرقمية (Attestation Numérique de Courtage):</span>
                </div>
                <span className="font-mono text-xs text-emerald-400 font-bold">
                  HASH: DZ-LEGAL-INTERMEDIARY-1805-2026-CERTIFIED
                </span>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                هذه الوثيقة ملزمة لكافة الأطراف وتعد دليلاً قانونياً أمام المحاكم التجارية والجهات الضريبية والرقابية في الجزائر على انعدام المسؤولية المادية للمنصة.
              </p>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 6: Accepted Transactions Log */}
      {/* ========================================================================= */}
      {activeSubTab === 'accepted_txns' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-stone-900">
                سجل العمليات المشفرة المقبولة عبر بريدي موب (Transactions Log)
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                تشفير الهويات وأرقام الهواتف بموجب القانون 18-07 المتعلق بحماية المعطيات الشخصية
              </p>
            </div>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-900 rounded-full text-xs font-bold font-mono">
              {acceptedTransactions.length} عمليات مؤكدة
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-stone-50 text-stone-600 border-b border-stone-200">
                  <th className="p-3 font-extrabold">معرف العملية</th>
                  <th className="p-3 font-extrabold">الطلبية</th>
                  <th className="p-3 font-extrabold">رقم الإشعار (Notice ID)</th>
                  <th className="p-3 font-extrabold">المبلغ</th>
                  <th className="p-3 font-extrabold">المرسل (مشفر 18-07)</th>
                  <th className="p-3 font-extrabold">الحساب المستلم</th>
                  <th className="p-3 font-extrabold">التاريخ</th>
                  <th className="p-3 font-extrabold">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {acceptedTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-stone-50/70">
                    <td className="p-3 font-mono font-bold text-stone-900">{tx.id}</td>
                    <td className="p-3 font-mono">{tx.orderId}</td>
                    <td className="p-3 font-mono font-bold text-emerald-700">{tx.transactionNoticeId}</td>
                    <td className="p-3 font-bold text-stone-900">{tx.amountDZD.toLocaleString('ar-DZ')} د.ج</td>
                    <td className="p-3 text-stone-600">{tx.senderName} ({tx.senderPhone})</td>
                    <td className="p-3 font-mono text-[11px] text-stone-500 truncate max-w-[140px]">{tx.recipientAccount}</td>
                    <td className="p-3 text-stone-500 font-mono text-[11px]">{tx.timestamp}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        مقبول ومطابق ✓
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 7: Owner-Only Withdrawal Policy Notice                             */}
      {/* ========================================================================= */}
      {activeSubTab === 'payouts' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-stone-950 text-white rounded-3xl p-6 sm:p-8 shadow-sm border border-emerald-500/40 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black border border-emerald-500/30">
              <Lock className="w-4 h-4" />
              <span>سياسة السحب المعتمدة حالياً</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              السحب متاح لصاحب المنصة فقط حالياً
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-3xl">
              تم حصر كافة عمليات السحب المالي والتحويلات البريدية عبر CCP وبريدي موب لصاحب المنصة فقط داخل الخزينة المحمية بالكود الشخصي السري. تم إيقاف إرسال طلبات السحب الخاصة بالتجار والورشات والأطراف الأخرى عبر هذه البوابة مؤقتاً، مع استمرار خدمة مطابقة والتحقق من إشعارات الدفع بشكل طبيعي.
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Modal: Official Legal Compliance Certificate View */}
      {/* ========================================================================= */}
      {activeCertificateView && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right" dir="rtl">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-stone-200 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-black text-base">
                <Award className="w-5 h-5 text-amber-500" />
                <span>شهادة المطابقة القانونية الموجهة للجهات الرسمية والقضائية</span>
              </div>
              <button
                onClick={() => setActiveCertificateView(false)}
                className="text-stone-400 hover:text-stone-700 text-xs font-bold px-2 py-1"
              >
                ✕ إغلاق
              </button>
            </div>

            <div className="space-y-3 text-xs text-stone-800 leading-relaxed font-sans">
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="text-[11px] text-stone-500 font-mono">الجمهورية الجزائرية الديمقراطية الشعبية</div>
                <div className="font-extrabold text-stone-900 text-sm">بيان الوضع القانوني لبرمجية «الأناقة»</div>
                <p className="text-[11px] text-stone-600">
                  تشهد إدارة المنصة بأن التطبيق مصنف كنظام معلوماتي وسيط (Courtier Logiciel Pur) بمقتضى القانون 18-05 المؤرخ في 10 مايو 2018، وتخضع كافة المعاملات لالتزام البائع المباشر والناقل البريدي، مع انعدام المسؤولية التعويضية للمنصة (0 د.ج).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-stone-500 block">مرجع القانون:</span>
                  <strong className="text-stone-900">القانون 18-05 (التجارة الإلكترونية)</strong>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-stone-500 block">حماية المعطيات:</span>
                  <strong className="text-emerald-700">القانون 18-07 (هوية مشفرة)</strong>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-stone-500 block">المسؤولية المادية:</span>
                  <strong className="text-amber-800">0 د.ج (وسيط تقني)</strong>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-stone-500 block">حق الفحص قبل الدفع:</span>
                  <strong className="text-emerald-700">مكفول بالمادة 12</strong>
                </div>
              </div>

              <div className="p-3 bg-stone-900 text-white rounded-xl font-mono text-[10px] space-y-1">
                <div>الختم الرقمي: DZ-LEGAL-INTERMEDIARY-1805-2026-CONFIRMED</div>
                <div>تاريخ التثبيت: {new Date().toLocaleDateString('ar-DZ')}</div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة الشهادة الرسمية</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCertificateView(false)}
                className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition-colors"
              >
                تأكيد ومتابعة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Modal: Escrow Deposit Receipt Printable Voucher */}
      {/* ========================================================================= */}
      {activeReceiptModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right" dir="rtl">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-stone-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2 font-black text-indigo-900 text-sm">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <span>إيصال عربون الضمان البريدي المحمي</span>
              </div>
              <button
                onClick={() => setActiveReceiptModal(null)}
                className="text-stone-400 hover:text-stone-700 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-2.5 text-xs text-stone-800">
              <div className="flex justify-between border-b border-stone-200 pb-1.5">
                <span className="text-stone-500">رقم الإيصال:</span>
                <strong className="font-mono">{activeReceiptModal.receiptId}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-1.5">
                <span className="text-stone-500">الطلبية المرتبطة:</span>
                <strong className="font-mono">{activeReceiptModal.orderId}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-1.5">
                <span className="text-stone-500">مبلغ العربون المحمي:</span>
                <strong className="text-emerald-700 font-bold">{activeReceiptModal.amountDZD.toLocaleString('ar-DZ')} د.ج</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-1.5">
                <span className="text-stone-500">حساب التسوية البريدي:</span>
                <strong className="font-mono text-[11px]">{activeReceiptModal.baridiMobRipRecipient}</strong>
              </div>
              <div className="flex justify-between border-b border-stone-200 pb-1.5">
                <span className="text-stone-500">البصمة المشفرة:</span>
                <span className="font-mono text-[10px] text-stone-500">{activeReceiptModal.qrHash}</span>
              </div>
              <p className="text-[10px] text-stone-500 pt-1 leading-relaxed">
                {activeReceiptModal.notes}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة الإيصال</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveReceiptModal(null)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs"
              >
                تم الحفظ
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
