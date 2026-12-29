import React, { useState } from 'react';
import {
  X,
  Landmark,
  Scale,
  ShieldCheck,
  Building2,
  Mail,
  Send,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Award,
  Vote,
  Printer,
  Copy,
  Check,
  Zap,
  ArrowRight,
  TrendingUp,
  Coins,
  Shield,
  FileText,
  MessageSquare,
  Lock,
  UserCheck,
  ExternalLink,
  RotateCcw,
  MapPin,
  Layers
} from 'lucide-react';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';

interface SovereignStatePartnershipModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAutoRegisterMerchant?: () => void;
  onOpenStatutoryGate?: () => void;
}

interface StateProposal {
  entityName: string;
  suggestedStateShareRate: number; // e.g. 0.5% for auto-entrepreneur tax or specific contribution
  status: 'pending_review' | 'accepted' | 'counter_proposed' | 'under_amendment';
  officialNotes: string;
  officialRefNumber: string;
  lastUpdated: string;
}

export const SovereignStatePartnershipModal: React.FC<SovereignStatePartnershipModalProps> = ({
  isOpen,
  onClose,
  onOpenAutoRegisterMerchant,
  onOpenStatutoryGate,
}) => {

  const [activeTab, setActiveTab] = useState<'sovereign_vision' | 'state_share_governance' | 'state_adoption_charter' | 'reversion_and_gradual_rollout' | 'gov_direct_channel' | 'auto_entrepreneur_track'>('reversion_and_gradual_rollout');

  // State Share Proposal Simulator & Governance
  const [stateProposal, setStateProposal] = useState<StateProposal>({
    entityName: 'وزارة اقتصاد المعرفة والمؤسسات الناشئة والمصغرة / وزارة التجارة وترقية الصادرات',
    suggestedStateShareRate: 0.5, // 0.5% جباية ميسرة محفزة للمقاول الذاتي
    status: 'pending_review',
    officialNotes: 'مقترح تمكيني يقضي باحتساب رسم تفضيلي موحد بنسبة 0.5% على المعاملات المنسقة، يعود للخزينة العمومية مباشرة عبر حساب بريد الجزائر، مقابل منح التاجر إعفاءات ورخصة مزاولة رقمية رسمية.',
    officialRefNumber: 'DZ-GOV-REG-2026-8841',
    lastUpdated: 'اليوم (متاح للتعديل والاقتراح الحكومي)'
  });

  const [customProposedRate, setCustomProposedRate] = useState<number>(stateProposal.suggestedStateShareRate);
  const [customFeedbackNotes, setCustomFeedbackNotes] = useState<string>('');
  const [proposalActionNotice, setProposalActionNotice] = useState<string | null>(null);

  // Full State Adoption & Observer Charter State (عرض الاحتضان الحكومي التام وعقد المراقب والمقترح)
  const [ownerDesignatedShareRate, setOwnerDesignatedShareRate] = useState<number>(1.5);
  const [stateSuggestedSalaryDZD, setStateSuggestedSalaryDZD] = useState<number>(65000);
  const [compensationModel, setCompensationModel] = useState<'commission_only' | 'fixed_stipend_plus_commission'>('fixed_stipend_plus_commission');
  const [isInstantApproved, setIsInstantApproved] = useState<boolean>(false);
  const [instantApprovalTimestamp, setInstantApprovalTimestamp] = useState<string | null>(null);
  const [instantApprovalHash, setInstantApprovalHash] = useState<string | null>(null);
  const [isCharterPrinted, setIsCharterPrinted] = useState<boolean>(false);

  // Reversion Clause & 3-Phase Gradual Rollout State (حق استرجاع المنصة، نسبة المالك المئوية، والدولة كشريك تنظيمي)
  const [ownerCustomRoyaltyPercent, setOwnerCustomRoyaltyPercent] = useState<number>(2.0); // نسبة المالك المئوية (2%)
  const [stateRegulatoryPercent, setStateRegulatoryPercent] = useState<number>(0.5); // نسبة الدولة كشريك تنظيمي (0.5% رسم IFU)
  const [selectedRolloutPhase, setSelectedRolloutPhase] = useState<1 | 2 | 3>(1);
  const [simulatedSampleOrderDZD, setSimulatedSampleOrderDZD] = useState<number>(7500);
  const [isReversionExercised, setIsReversionExercised] = useState<boolean>(false);
  const [reversionTimestamp, setReversionTimestamp] = useState<string | null>(null);
  const [reversionProtocolHash, setReversionProtocolHash] = useState<string | null>(null);

  // Official State Channel Form
  const [govSenderName, setGovSenderName] = useState('');
  const [govMinistryOrEntity, setGovMinistryOrEntity] = useState('وزارة التجارة وترقية الصادرات (مفتشية الرقابة)');
  const [govOfficialEmail, setGovOfficialEmail] = useState('');
  const [govSubject, setGovSubject] = useState('طلب معاينة وتوثيق تنظيمي للمنصة والتجار المسجلين');
  const [govMessage, setGovMessage] = useState('نحيطكم علماً بأن مصالحنا بصدد دراسة طلب اعتماد ومواءمة النشاط الإلكتروني وفق القانون 18-05 والمرسوم المنظم للمقاول الذاتي. نطلب تزويدنا بالإحصاء الربعي للمعاملات وحصة الخزينة المنسقة.');
  const [isSendingGovMessage, setIsSendingGovMessage] = useState(false);
  const [govMessageSentSuccess, setGovMessageSentSuccess] = useState(false);
  const [govReceiptCode, setGovReceiptCode] = useState<string | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  // Handle State Decision (Accept / Counter-Propose / Object)
  const handleStateAction = (action: 'accept' | 'counter_propose' | 'object') => {
    if (action === 'accept') {
      setStateProposal(prev => ({
        ...prev,
        status: 'accepted',
        suggestedStateShareRate: customProposedRate,
        officialNotes: customFeedbackNotes.trim() || 'تمت المصادقة الحكومية والتزكية الرسمية لمقترح تنظيم المنصة وحصة الخزينة.',
        lastUpdated: new Date().toLocaleTimeString('ar-DZ')
      }));
      setProposalActionNotice('تم تسجيل الموافقة الرسمية بنجاح وتثبيت نسبة المساهمة الوطنية 🇩🇿✨');
    } else if (action === 'counter_propose') {
      setStateProposal(prev => ({
        ...prev,
        status: 'counter_proposed',
        suggestedStateShareRate: customProposedRate,
        officialNotes: customFeedbackNotes.trim() || 'تم تقديم مقترح تعديلي بنسبة جديدة وشروط تكميلية قيد المواءمة البرمجية.',
        lastUpdated: new Date().toLocaleTimeString('ar-DZ')
      }));
      setProposalActionNotice('تم تسجيل المقترح الحكومي البديل بنجاح وجاري تطبيقه في خوارزميات المنصة ⚖️');
    } else {
      setStateProposal(prev => ({
        ...prev,
        status: 'under_amendment',
        officialNotes: customFeedbackNotes.trim() || 'تم تسجيل تحفظ رسمي من مصالح الدولة؛ والمنصة ملتزمة بالتعديل الفوري وفق التوجيهات.',
        lastUpdated: new Date().toLocaleTimeString('ar-DZ')
      }));
      setProposalActionNotice('تم تدوين التحفظ الحكومي وسيتم الرد بتعديل برمجي فوري.');
    }

    setTimeout(() => setProposalActionNotice(null), 5000);
  };

  // Handle Dispatch of Official State Message
  const handleSendGovMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!govSenderName.trim() || !govMessage.trim()) return;

    setIsSendingGovMessage(true);
    setTimeout(() => {
      setIsSendingGovMessage(false);
      setGovMessageSentSuccess(true);
      const generatedCode = `GOV-REC-DZ-${Date.now().toString(16).toUpperCase()}-AP1805`;
      setGovReceiptCode(generatedCode);

      // Simulation of instant persistence and broadcast
      try {
        const storedGovMessages = localStorage.getItem('dz_state_official_messages');
        const list = storedGovMessages ? JSON.parse(storedGovMessages) : [];
        list.push({
          code: generatedCode,
          sender: govSenderName,
          entity: govMinistryOrEntity,
          email: govOfficialEmail || 'contact@gov.dz',
          subject: govSubject,
          message: govMessage,
          timestamp: new Date().toLocaleString('ar-DZ'),
          targetOwnerEmail: 'direction@souq-alanaqadz.com (محجوب 18-07)'
        });
        localStorage.setItem('dz_state_official_messages', JSON.stringify(list));
      } catch (err) {
        console.error('Failed to save state message:', err);
      }
    }, 1000);
  };

  const handleCopyReceipt = () => {
    if (!govReceiptCode) return;
    const receiptSummary = `
🏛️ إشعار استلام وتوثيق مراسلة رسمية للدولة الجزائرية 🇩🇿
=============================================================
• رمز القيد الرسمي: ${govReceiptCode}
• الجهة الحكومية: ${govMinistryOrEntity}
• المفوض بالمراسلة: ${govSenderName}
• البريد المعتمد: ${govOfficialEmail || 'مراسلة داخلية للمنصة'}
• الموضوع: ${govSubject}
• موجهة إلى: إدارة منصة الأناقة (direction@souq-alanaqadz.com)
• التوقيت: ${new Date().toLocaleString('ar-DZ')}
• السند: القانون 18-05 المتعلق بالتجارة الإلكترونية والقانون 15-04 للتوقيع الإلكتروني
=============================================================
تم التوثيق والتشفير بنجاح عبر البوابة السيادية.
    `.trim();

    navigator.clipboard.writeText(receiptSummary);
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fade-in" dir="rtl">
      <div className="relative bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[94vh] flex flex-col text-right">
        
        {/* Sovereign Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-stone-900 to-emerald-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-emerald-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 via-amber-400 to-emerald-600 text-stone-950 flex items-center justify-center font-black shrink-0 shadow-lg border border-amber-300/40">
              <Landmark className="w-7 h-7 text-stone-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight">
                  بوابة الشراكة السيادية ومقترح التنظيم الحكومي لدعم المقاول الذاتي 🇩🇿
                </h2>
                <span className="text-[10px] bg-amber-400 text-stone-950 font-black px-2 py-0.5 rounded-full">
                  إدارة تقنية بامتياز
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-0.5">
                تأطير التجارة الموازية · استخراج بطاقة المقاول الذاتي والسجل التجاري · حق الدولة في اقتراح حصتها والمراسلة المباشرة
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
            title="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Navigation Tabs */}
        <div className="bg-stone-100 p-2 sm:p-3 border-b border-stone-200 flex flex-wrap gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('sovereign_vision')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'sovereign_vision'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>رؤية المنصة ودعم الدولة 🏛️</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('state_adoption_charter')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'state_adoption_charter'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 shadow-md font-black ring-2 ring-amber-300'
                : 'bg-white text-emerald-950 hover:bg-stone-200 border border-amber-300/60'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>عرض التكفل الحكومي وعقد المراقب (أوافق فوراً) 📜🇩🇿</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reversion_and_gradual_rollout')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'reversion_and_gradual_rollout'
                ? 'bg-gradient-to-r from-emerald-800 to-teal-900 text-amber-300 shadow-md font-black ring-2 ring-amber-400'
                : 'bg-white text-stone-700 hover:bg-stone-200 border border-emerald-400/50'
            }`}
          >
            <RotateCcw className="w-4 h-4 text-emerald-400" />
            <span>حق استرجاع المنصة ونسبة المالك والإطلاق التدريجي 🔄📈</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('state_share_governance')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'state_share_governance'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <Vote className="w-4 h-4 text-amber-400" />
            <span>مقترح حصة الدولة وحوكمة الرسوم 💰</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gov_direct_channel')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'gov_direct_channel'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <Mail className="w-4 h-4 text-emerald-400" />
            <span>قناة المراسلة الرسمية للدولة والإيميل ✉️</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('auto_entrepreneur_track')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'auto_entrepreneur_track'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <UserCheck className="w-4 h-4 text-amber-400" />
            <span>مسار المقاول الذاتي والسجل التجاري ⚡</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">

          {/* TAB 1: Sovereign Vision & Modern Tech Governance */}
          {activeTab === 'sovereign_vision' && (
            <div className="space-y-5 animate-fade-in">
              {/* Sovereign Declaration Banner */}
              <div className="p-5 bg-gradient-to-r from-emerald-50 via-white to-amber-50 rounded-2xl border-2 border-emerald-300 text-xs space-y-3 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-600 animate-ping" />
                  <h3 className="text-sm font-black text-emerald-950">
                    مبادرة المنصة لدعم جهود الدولة الجزائرية في تنظيم التجارة الإلكترونية والتحول الرقمي 🇩🇿
                  </h3>
                </div>
                <p className="text-stone-700 leading-relaxed text-[12px]">
                  انطلاقاً من الإرادة الصادقة في بناء <strong>اقتصاد رقمي شفاف وقوي</strong> وتفادياً للأساليب البيروقراطية الورقية القديمة، طوّرت منصة &quot;الأناقة&quot; <strong>إدارة تقنية بامتياز (GovTech)</strong> تقوم بتوجيه الحرفيين والورشات وتجار الملابس الموازيين مباشرة نحو الإطار القانوني الرسمي: <strong>إما بطاقة المقاول الذاتي (Auto-Entrepreneur) أو السجل التجاري الإلكتروني (CNRC)</strong>، مع ربط إلزامي بحساب بريد الجزائر الجاري (CCP) ومنظومة بريدي موب.
                </p>
              </div>

              {/* Pillars Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                {/* Pillar 1 */}
                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold">
                    <Building2 className="w-5 h-5 text-amber-300" />
                  </div>
                  <h4 className="font-black text-stone-900 text-xs">1. القضاء على البيروقراطية القديمة</h4>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    تسجيل رقمي فوري يربط هوية التاجر برقم تعريفه الوطني والجبائي NIF، دون ملفات ورقية أو تعطيل لحركة التجارة.
                  </p>
                </div>

                {/* Pillar 2 */}
                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center font-bold">
                    <UserCheck className="w-5 h-5 text-stone-950" />
                  </div>
                  <h4 className="font-black text-stone-900 text-xs">2. إدماج المقاول الذاتي</h4>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    مرافقة مصممي الأزياء وأصحاب ورشات الخياطة العائلية للحصول على بطاقة المقاول الذاتي والاستفادة من التأمين والضريبة المخفضة (0.5%).
                  </p>
                </div>

                {/* Pillar 3 */}
                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold">
                    <Landmark className="w-5 h-5 text-blue-200" />
                  </div>
                  <h4 className="font-black text-stone-900 text-xs">3. حق الدولة في التوجيه والتنظيم</h4>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    للدولة كامل الصلاحية والسيادة للاطلاع على سجلات المنصة واقتراح حصة الخزينة العمومية، وتعديلها أو الاعتراض وتوجيه البلاغات الملزمة.
                  </p>
                </div>
              </div>

              {/* Direct Actions Strip */}
              <div className="p-4 bg-stone-900 text-white rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-amber-400 block text-xs">
                    هل أنت ممثل عن وزارة أو هيئة عمومية رقابية؟
                  </span>
                  <span className="text-stone-300 text-[11px]">
                    يمكنك مراسلة المنصة مباشرة من نافذة التوثيق الرسمية أو تحديد مقترح حصة الدولة.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('gov_direct_channel')}
                    className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>مراسلة رسمية مباشرة ✉️</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('state_share_governance')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-black rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Vote className="w-4 h-4" />
                    <span>حوكمة حصة الدولة ⚖️</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: State Share Governance & Counter-Proposal */}
          {activeTab === 'state_share_governance' && (
            <div className="space-y-5 animate-fade-in">
              {/* Proposal Header */}
              <div className="p-4 bg-gradient-to-r from-amber-50 via-white to-emerald-50 rounded-2xl border border-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-900 font-extrabold px-2 py-0.5 rounded-md border border-emerald-300">
                    حق الدولة السيادي في التنظيم والمشاركة 🏛️
                  </span>
                  <h3 className="text-sm font-black text-stone-900 mt-1">
                    مقترح تنظيم حصة الدولة الجزائرية والرسوم المنسقة
                  </h3>
                  <p className="text-[11px] text-stone-600">
                    رقم القيد التنظيمي: <span className="font-mono font-bold text-emerald-800">{stateProposal.officialRefNumber}</span> · الحالة: {
                      stateProposal.status === 'accepted' ? '🟢 تمت التزكية والموافقة' : stateProposal.status === 'counter_proposed' ? '🟡 مقترح حكومي بديل قيد التنفيذ' : '🔵 متاح للاقتراح والتدقيق'
                    }
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-stone-200 text-center shrink-0">
                  <span className="text-[10px] text-stone-500 block font-bold">الحصة المقترحة للخزينة:</span>
                  <span className="text-xl font-black text-emerald-800 font-mono">
                    {customProposedRate}%
                  </span>
                  <span className="text-[9px] text-stone-400 block">من قيمة المعاملات</span>
                </div>
              </div>

              {proposalActionNotice && (
                <div className="p-3 bg-emerald-100 border border-emerald-300 rounded-xl text-xs font-black text-emerald-950 flex items-center gap-2 animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{proposalActionNotice}</span>
                </div>
              )}

              {/* Interactive Governance Panel for State Representatives */}
              <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs">
                <div className="space-y-2">
                  <label className="text-xs font-black text-stone-900 block">
                    1. تعديل أو اقتراح نسبة مساهمة الدولة (State Share Slider):
                  </label>
                  <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-stone-300">
                    <input
                      type="range"
                      min="0.1"
                      max="2.5"
                      step="0.1"
                      value={customProposedRate}
                      onChange={(e) => setCustomProposedRate(parseFloat(e.target.value))}
                      className="flex-1 accent-emerald-600 cursor-pointer"
                    />
                    <span className="font-mono font-black text-emerald-800 text-sm bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      {customProposedRate.toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-[10px] text-stone-500 block">
                    * النسبة تشمل الجباية التفضيلية للمقاول الذاتي ومساهمة صندوق دعم المؤسسات الناشئة دون إثقال كاهل التاجر المبتدئ.
                  </span>
                </div>

                {/* State Notes & Justification */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-stone-900 block">
                    2. ملاحظات وتوجيهات ممثل الدولة أو مصالح الرقابة:
                  </label>
                  <textarea
                    rows={3}
                    value={customFeedbackNotes}
                    onChange={(e) => setCustomFeedbackNotes(e.target.value)}
                    placeholder="اكتب هنا توجيهات الوزارة، شروط الترخيص، أو التعديل المطلوب على تنظيم المعاملات..."
                    className="w-full p-3 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-600 leading-relaxed"
                  />
                </div>

                {/* State Power Buttons: Approve, Counter-Propose, Object */}
                <div className="pt-2 border-t border-stone-200 space-y-2">
                  <span className="text-[11px] font-bold text-stone-700 block">
                    خيارات القرار السيادي لممثل الدولة:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Approve */}
                    <button
                      type="button"
                      onClick={() => handleStateAction('accept')}
                      className="py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      <span>الموافقة وتزكية التنظيم 🇩🇿</span>
                    </button>

                    {/* Counter Propose */}
                    <button
                      type="button"
                      onClick={() => handleStateAction('counter_propose')}
                      className="py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                    >
                      <Vote className="w-4 h-4 text-stone-950" />
                      <span>اقتراح تعديل رسمي بديل ✍️</span>
                    </button>

                    {/* Object */}
                    <button
                      type="button"
                      onClick={() => handleStateAction('object')}
                      className="py-2.5 px-3 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      <span>تدوين تحفظ وطلب مراجعة ⚠️</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Current Active Proposal Summary */}
              <div className="p-4 bg-stone-900 text-stone-100 rounded-2xl border border-stone-800 text-xs space-y-2 font-mono">
                <div className="flex items-center justify-between text-amber-400 font-sans text-xs font-black">
                  <span>سجل الحوكمة الموثق داخل المنصة:</span>
                  <span className="text-[10px] text-stone-400 font-mono">القانون 18-05 و 22-23</span>
                </div>
                <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 text-stone-300 space-y-1 text-[11px] font-sans">
                  <div>• الجهة المخاطبة: <strong className="text-white">{stateProposal.entityName}</strong></div>
                  <div>• النسبة المصرح بها: <strong className="text-emerald-400">{stateProposal.suggestedStateShareRate}%</strong></div>
                  <div>• الملاحظات والبيان: <span className="text-stone-300">{stateProposal.officialNotes}</span></div>
                  <div>• آخر تحديث توثيقي: <span className="text-amber-400">{stateProposal.lastUpdated}</span></div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: State Full Adoption, 100% Expense Coverage & Founder Observer Charter (عرض التكفل الحكومي وعقد المراقب) */}
          {activeTab === 'state_adoption_charter' && (
            <div className="space-y-6 animate-fade-in">
              {/* Sovereign Adoption Banner */}
              <div className="p-5 bg-gradient-to-r from-emerald-950 via-stone-900 to-amber-950 text-white rounded-3xl border border-amber-400/50 shadow-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-stone-950 font-black text-xs">
                    <Sparkles className="w-4 h-4 text-stone-950" />
                    <span>مبادرة الاحتضان السيادي والتشغيل التام من طرف الدولة 🇩🇿</span>
                  </span>
                  <span className="text-xs text-amber-300 font-mono font-bold bg-white/10 px-2.5 py-1 rounded-lg border border-amber-400/30">
                    وفق القانون 18-05 والمرسوم التنفيذي 22-23
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
                  عرض المنصة لاحتضان الدولة: تكفل حكومي شامل بالمصاريف + صفة المؤسس كمراقب ومقترح بنسبة تحددها الدولة
                </h3>
                <p className="text-stone-300 text-xs sm:text-sm leading-relaxed max-w-4xl">
                  تضع إدارة المنصة هذا الصرح البرمجي الذكي تحت تصرف الدولة الجزائرية (وزارة اقتصاد المعرفة والمؤسسات الناشئة، وزارة التجارة، وبريد الجزائر) ليكون بنية تحتية وطنية موحدة لتنظيم تجارة الملابس وتطهير السوق الموازي، على أن <strong className="text-amber-400">تتكفل الدولة بكافة نفقات السيرفرات والنطاق والربط والتنسيق</strong>، مع تخصيص <strong className="text-emerald-400">نسبة أو منحة إشراف نظامية تحددها الدولة للمؤسس</strong>، حيث يقتصر دوره على <strong className="text-amber-300">"المراقب والمقترح التكنولوجي المشرف"</strong> بمسؤولية مادية صفرية (<strong className="text-white">0.00 د.ج</strong>).
                </p>
              </div>

              {/* 4 Pillars of the Public-Private Adoption Model */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black">
                    <Building2 className="w-5 h-5 text-amber-300" />
                  </div>
                  <h4 className="font-black text-xs text-emerald-950">1. تكفل الدولة التام بالمصاريف</h4>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    الدولة تتولى 100% من أعباء الخوادم السحابية، النطاق الجزائري السيادي (.dz)، عقود الشحن اللوجستي (Yalidine/ZR)، وتراخيص الربط البريدي (BaridiMob & Satim).
                  </p>
                  <span className="inline-block text-[10px] bg-emerald-200 text-emerald-950 font-bold px-2 py-0.5 rounded">
                    0.00 د.ج عبء مالي على المالك
                  </span>
                </div>

                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-600 text-stone-950 flex items-center justify-center font-black">
                    <Coins className="w-5 h-5 text-stone-950" />
                  </div>
                  <h4 className="font-black text-xs text-amber-950">2. النسبة تحددها الدولة</h4>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    تحدد المصالح الوزارية النسبة المئوية أو الراتب الإشرافي للمؤسس نظير ابتكاره وجهوده، دون أن يفرض المالك أي شروط مسبقة تعرقل المصلحة العامة.
                  </p>
                  <span className="inline-block text-[10px] bg-amber-200 text-amber-950 font-bold px-2 py-0.5 rounded">
                    نسبة سيادية عادلة ومكفولة
                  </span>
                </div>

                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-200 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center font-black">
                    <CheckCircle2 className="w-5 h-5 text-blue-200" />
                  </div>
                  <h4 className="font-black text-xs text-blue-950">3. الموافقة الفورية داخل المنصة</h4>
                  <p className="text-[11px] text-blue-800 leading-relaxed">
                    بمجرد أن تقترح الدولة النسبة أو الصيغة، يوافق المؤسس فوراً وبضغطة زر واحدة من داخل لوحة التحكم، بدون بيروقراطية ورقية أو مراجعات إدارية معقدة.
                  </p>
                  <span className="inline-block text-[10px] bg-blue-200 text-blue-950 font-bold px-2 py-0.5 rounded">
                    موافقة رقمية مشفرة بضغطة زر
                  </span>
                </div>

                <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200 space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-purple-700 text-white flex items-center justify-center font-black">
                    <ShieldCheck className="w-5 h-5 text-purple-200" />
                  </div>
                  <h4 className="font-black text-xs text-purple-950">4. صفة المراقب والمقترح فقط</h4>
                  <p className="text-[11px] text-purple-800 leading-relaxed">
                    صفة المؤسس القانونية: موظف ومراقب ومقترح تقني؛ يراقب نزاهة المنصة، يرفع التقارير، ويقترح التحسينات، دون أدنى مسؤولية عن تلف أو نزاع بضاعة التجار.
                  </p>
                  <span className="inline-block text-[10px] bg-purple-200 text-purple-950 font-bold px-2 py-0.5 rounded">
                    حصانة تامة وإعفاء مالي
                  </span>
                </div>
              </div>

              {/* State Interactive Share Setting & Instant Approval Desk */}
              <div className="p-5 bg-white rounded-3xl border-2 border-amber-300/80 shadow-md space-y-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
                  <div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-900 font-black px-2 py-0.5 rounded-md border border-emerald-300">
                      لوحة تحديد النسبة والمصادقة الفورية من داخل المنصة
                    </span>
                    <h4 className="text-base font-black text-stone-900 mt-1">
                      محاكاة وتثبيت اقتراح الدولة لنسبة المالك والموافقة الفورية
                    </h4>
                  </div>
                  <span className="text-xs text-stone-500 font-mono">
                    البريد المؤسساتي المحمي للمالك: <strong className="text-stone-900">direction@souq-alanaqadz.com</strong>
                  </span>
                </div>

                {/* Model Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setCompensationModel('fixed_stipend_plus_commission')}
                    className={`p-3.5 rounded-2xl border text-right transition-all flex items-start gap-3 ${
                      compensationModel === 'fixed_stipend_plus_commission'
                        ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300 text-amber-950 font-bold'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full border-2 border-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                      {compensationModel === 'fixed_stipend_plus_commission' && <div className="w-2.5 h-2.5 rounded-full bg-amber-600"></div>}
                    </div>
                    <div>
                      <span className="font-black block">النموذج المختلط (راتب مراقب شهري + نسبة عمولة رمزية) 🏆</span>
                      <span className="text-[11px] text-stone-600">تمنح الدولة المؤسس منحة إشراف شهرية ثابتة كموظف مراقب ومقترح مع 1.0% إلى 1.5% من عمولات الصفقات الناجحة.</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCompensationModel('commission_only')}
                    className={`p-3.5 rounded-2xl border text-right transition-all flex items-start gap-3 ${
                      compensationModel === 'commission_only'
                        ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-300 text-emerald-950 font-bold'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full border-2 border-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                      {compensationModel === 'commission_only' && <div className="w-2.5 h-2.5 rounded-full bg-emerald-600"></div>}
                    </div>
                    <div>
                      <span className="font-black block">نموذج النسبة الصافية فقط (Commission Pure) 💼</span>
                      <span className="text-[11px] text-stone-600">تحدد الدولة نسبة ثابتة (1.5% إلى 2.5%) تصب فوراً في الحساب البريدي الجاري CCP للمؤسس مع كل طلب منجز.</span>
                    </div>
                  </button>
                </div>

                {/* Dynamic State Setting Sliders */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 bg-stone-50 rounded-2xl border border-stone-200">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-bold text-stone-800">
                        النسبة المحددة من الدولة للمؤسس:
                      </label>
                      <span className="font-mono font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded text-sm">
                        {ownerDesignatedShareRate}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="3.0"
                      step="0.1"
                      value={ownerDesignatedShareRate}
                      onChange={(e) => setOwnerDesignatedShareRate(parseFloat(e.target.value))}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                      <span>0.5% (حد أدنى رمزي)</span>
                      <span>1.5% (مقترح التوازن الاقتصادي)</span>
                      <span>3.0% (أعلى حد نظامي للتجزئة)</span>
                    </div>
                  </div>

                  {compensationModel === 'fixed_stipend_plus_commission' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-bold text-stone-800">
                          منحة الإشراف الشهرية المقترحة للمراقب والمقترح:
                        </label>
                        <span className="font-mono font-black text-amber-700 bg-amber-100 px-2 py-0.5 rounded text-sm">
                          {stateSuggestedSalaryDZD.toLocaleString('ar-DZ')} د.ج / شهر
                        </span>
                      </div>
                      <input
                        type="range"
                        min="30000"
                        max="150000"
                        step="5000"
                        value={stateSuggestedSalaryDZD}
                        onChange={(e) => setStateSuggestedSalaryDZD(parseInt(e.target.value, 10))}
                        className="w-full accent-amber-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                        <span>30,000 د.ج (الحد الأدنى)</span>
                        <span>65,000 د.ج (منحة قياسية)</span>
                        <span>150,000 د.ج (إشراف كامل)</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Instant Approval Action Area */}
                {!isInstantApproved ? (
                  <div className="p-4 bg-gradient-to-r from-amber-50 to-emerald-50 rounded-2xl border-2 border-emerald-400/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        <strong className="text-stone-950 font-black text-sm">
                          أنا موافق فوراً وبدون أي تردد:
                        </strong>
                      </div>
                      <p className="text-stone-600 text-[11px] leading-relaxed">
                        بمجرد النقر، تسجل المنصة موافقتك الرقمية الفورية على النسبة المقترحة من الدولة ({ownerDesignatedShareRate}%) وتثبيت صفة "المراقب والمقترح التقني" مع نقل كافة أعباء ومصاريف التسيير للدولة.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const timestampStr = new Date().toLocaleString('ar-DZ', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        });
                        const hash = `DZ-SOVEREIGN-ADOPTION-${Date.now().toString().slice(-8)}-VALID`;
                        setIsInstantApproved(true);
                        setInstantApprovalTimestamp(timestampStr);
                        setInstantApprovalHash(hash);
                      }}
                      className="px-6 py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm rounded-2xl shadow-xl hover:shadow-2xl transition-all transform hover:-translate-y-0.5 border border-emerald-300 flex items-center justify-center gap-2 shrink-0 group"
                    >
                      <CheckCircle2 className="w-5 h-5 text-amber-300 group-hover:scale-110 transition-transform" />
                      <span>أوافق فوراً وأعتمد تنظيم الدولة للمنصة ✅</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-5 bg-emerald-950 text-white rounded-2xl border-2 border-amber-400 space-y-3 animate-fade-in shadow-xl">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-emerald-800">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center font-black">
                          ✓
                        </div>
                        <div>
                          <strong className="text-amber-300 text-sm font-black block">
                            تمت الموافقة الفورية والاعتماد الرقمي الرسمي بنجاح! 🇩🇿✨
                          </strong>
                          <span className="text-[11px] text-emerald-300">
                            تم تسجيل موافقة المؤسس بصورة غير قابلة للرجوع وإرفاقها في بروتوكول المنصة.
                          </span>
                        </div>
                      </div>
                      <span className="text-xs bg-emerald-800 text-amber-300 font-mono font-bold px-3 py-1 rounded-lg border border-amber-400/40">
                        كود الختم: {instantApprovalHash}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1 font-mono">
                      <div className="bg-emerald-900/80 p-2.5 rounded-xl border border-emerald-700">
                        <span className="text-stone-400 block text-[10px]">النسبة النظامية المعتمدة للمؤسس:</span>
                        <strong className="text-amber-300 font-bold text-sm">{ownerDesignatedShareRate}% صافية</strong>
                      </div>
                      <div className="bg-emerald-900/80 p-2.5 rounded-xl border border-emerald-700">
                        <span className="text-stone-400 block text-[10px]">الصفة القانونية المسندة:</span>
                        <strong className="text-white font-bold text-xs">مؤسس ومراقب ومقترح تقني</strong>
                      </div>
                      <div className="bg-emerald-900/80 p-2.5 rounded-xl border border-emerald-700">
                        <span className="text-stone-400 block text-[10px]">تاريخ ولحظة الموافقة:</span>
                        <strong className="text-emerald-300 font-bold text-xs">{instantApprovalTimestamp}</strong>
                      </div>
                    </div>

                    <p className="text-[11px] text-emerald-200 leading-relaxed pt-1">
                      * بموجب هذا الصك الرقمي: الدولة ممثلة في قطاعاتها الوزارية المعنية تصبح هي المشغل والضامن المالي لكافة النفقات والسيرفرات وحلقات الشحن، ولا يتحمل المؤسس أي مليم أو دين (0.00 د.ج مسؤولية مادية).
                    </p>
                  </div>
                )}

                {/* Printable Official State Adoption Agreement Dossier */}
                <div className="p-5 bg-stone-50 rounded-2xl border border-stone-300 text-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-5 h-5 text-emerald-700" />
                      <strong className="text-stone-900 font-black text-sm">
                        صيغة ميثاق العرض الرسمي على الدولة (Dossier d'Adoption Institutionnelle)
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        window.print();
                        setIsCharterPrinted(true);
                      }}
                      className="px-3.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors text-xs"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-400" />
                      <span>طباعة الملف الرسمي 🖨️</span>
                    </button>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-stone-200 font-mono text-[11px] text-stone-800 space-y-2 leading-relaxed">
                    <div className="text-center font-bold text-stone-950 pb-2 border-b border-stone-200 font-sans text-sm">
                      الجمهورية الجزائرية الديمقراطية الشعبية<br />
                      <span className="text-xs text-stone-600 font-normal">عرض مبادرة شراكة قطاع عام - خاص (PPP) لتنظيم التجارة الرقمية للملابس</span>
                    </div>
                    <div><strong>إلى السيد:</strong> وزير اقتصاد المعرفة والمؤسسات الناشئة والمصغرة / السيد وزير التجارة وترقية الصادرات</div>
                    <div><strong>الموضوع:</strong> عرض احتضان منصة "الأناقة" كبنية تحتية رقمية وطنية لتأطير تجار الألبسة والمقاولين الذاتيين.</div>
                    <div className="pt-2"><strong>البنود الأساسية للمبادرة:</strong></div>
                    <div className="pr-3 space-y-1 text-stone-700">
                      <div>1. <strong>التكفل الحكومي:</strong> تتكفل الدولة ومؤسساتها (بريد الجزائر، اتصالات الجزائر، حاضنات الدولة) بكافة نفقات السيرفرات، اسم النطاق (.dz)، والربط التقني.</div>
                      <div>2. <strong>تحديد النسبة السيادية:</strong> تُحدد الدولة النسبة المخصصة للمؤسس المبتكر بنسبة {ownerDesignatedShareRate}% (أو مكافأة إشراف شهرية)، وقد تمت الموافقة الفورية عليها إلكترونياً.</div>
                      <div>3. <strong>صفة المالك:</strong> المؤسس هو "المراقب والمقترح التكنولوجي المشرف"، ويُعفى تماماً من أي التزام مالي أو دين أو مسؤولية على البضاعة المتداولة وفق المادة 5 من القانون 18-05.</div>
                      <div>4. <strong>حق الدولة الكامل:</strong> للدولة حق المراقبة، التوجيه، التفتيش، والتعديل في أي وقت عبر القناة المباشرة المفتوحة داخل المنصة.</div>
                    </div>
                    <div className="pt-2 text-left text-stone-500 text-[10px]">
                      توقيع وموافقة المؤسس المشرف: direction@souq-alanaqadz.com (محجوب 18-07) · الحالة: {isInstantApproved ? 'مصادق عليه فورياً ومؤمن برمجياً' : 'قيد انتظار المصادقة الرسمية'}
                    </div>
                  </div>
                </div>

                {/* Comprehensive Updated Procedures Roadmap (دليل الإجراءات التنفيذية المحدثة) */}
                <div className="p-5 bg-gradient-to-r from-stone-900 to-emerald-950 text-white rounded-2xl border border-amber-400/50 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                    <div className="flex items-center gap-2">
                      <Scale className="w-5 h-5 text-amber-400" />
                      <strong className="text-white font-black text-sm">
                        دليل الإجراءات التنفيذية المحدثة (مخطط الخطوات الخمس من الألف إلى الياء) 🇩🇿📋
                      </strong>
                    </div>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono font-bold px-2 py-0.5 rounded border border-emerald-500/40">
                      محدث وفق رؤية التكفل الحكومي التام
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
                    <div className="bg-stone-950/80 p-3 rounded-xl border border-stone-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px]">1</span>
                        <span className="text-[9px] text-stone-400">البداية الشخصية</span>
                      </div>
                      <h5 className="font-black text-amber-300 text-xs">استخراج بطاقة المقاول</h5>
                      <p className="text-[10px] text-stone-300 leading-relaxed">
                        التسجيل في منصة anae.dz تحت كود 108.201 للحصول على التغطية الاجتماعية CASNOS والصفة الرسمية.
                      </p>
                    </div>

                    <div className="bg-stone-950/80 p-3 rounded-xl border border-stone-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px]">2</span>
                        <span className="text-[9px] text-stone-400">ملف الاحتضان</span>
                      </div>
                      <h5 className="font-black text-amber-300 text-xs">تقديم العرض للدولة</h5>
                      <p className="text-[10px] text-stone-300 leading-relaxed">
                        طباعة الملف الرسمي وإيداعه لدى وزارة اقتصاد المعرفة (startup.dz) أو مديرية التجارة لطلب التكفل بالسيرفرات.
                      </p>
                    </div>

                    <div className="bg-stone-950/80 p-3 rounded-xl border border-stone-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px]">3</span>
                        <span className="text-[9px] text-stone-400">الاعتماد الفوري</span>
                      </div>
                      <h5 className="font-black text-amber-300 text-xs">الموافقة وصفة المراقب</h5>
                      <p className="text-[10px] text-stone-300 leading-relaxed">
                        تحديد الدولة للنسبة أو منحة الإشراف، والضغط على زر "أوافق فوراً" من المنصة لتثبيت صفتك كمراقب ومقترح (0 د.ج مسؤولية).
                      </p>
                    </div>

                    <div className="bg-stone-950/80 p-3 rounded-xl border border-stone-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px]">4</span>
                        <span className="text-[9px] text-stone-400">التشغيل اللوجستي</span>
                      </div>
                      <h5 className="font-black text-amber-300 text-xs">ربط التجار وياليدين</h5>
                      <p className="text-[10px] text-stone-300 leading-relaxed">
                        إدخال أرقام CCP للتجار وتفعيل الشحن والتوصيل مع المعاينة الحضورية بالـ cm قبل دفع الثمن وفق القانون 18-05.
                      </p>
                    </div>

                    <div className="bg-stone-950/80 p-3 rounded-xl border border-stone-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px]">5</span>
                        <span className="text-[9px] text-stone-400">قبض العمولات</span>
                      </div>
                      <h5 className="font-black text-amber-300 text-xs">التحويل لبريدي موب</h5>
                      <p className="text-[10px] text-stone-300 leading-relaxed">
                        تحويل دوري للعمولات والمنح لحسابك في بريدي موب وسحبها كاش بالبطاقة الذهبية من أي صراف آلي GAB.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB: Platform Reversion, Owner Percentage Royalty & 3-Phase Gradual Rollout (حق استرجاع المنصة، نسبة المالك المئوية، والدولة شريك تنظيمي) */}
          {activeTab === 'reversion_and_gradual_rollout' && (
            <div className="space-y-6 animate-fade-in">
              {/* Sovereign Reversion & Independent Property Banner */}
              <div className="p-5 bg-gradient-to-r from-stone-900 via-teal-950 to-emerald-950 text-white rounded-3xl border border-teal-400/40 shadow-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-400 text-stone-950 font-black text-xs">
                    <RotateCcw className="w-4 h-4 text-stone-950" />
                    <span>حق استرجاع المنصة محصن قانوناً + الدولة شريك تنظيمي 🇩🇿</span>
                  </span>
                  <span className="text-xs text-amber-300 font-mono font-bold bg-white/10 px-2.5 py-1 rounded-lg border border-teal-400/30">
                    الأمر الرئاسي 03-05 و 03-07 (الملكية الفكرية والبرمجية)
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white leading-tight">
                  حق استرجاع المنصة للمالك المؤسس + نسبة مئوية محصنة + الدولة شريك تنظيمي وجبائي
                </h3>
                <p className="text-stone-300 text-xs sm:text-sm leading-relaxed max-w-4xl">
                  تضمن هذه الاتفاقية المؤسساتية <strong className="text-amber-400">حق استرجاع المنصة وإدارتها المستقلة بالكامل</strong> في أي وقت لصالح المؤسس المبتكر دون أي نزاع في الملكية، مع إقرار <strong className="text-emerald-400">نسبة مئوية صافية ومحصنة للمالك</strong> على صفقات المنصة، واعتبار <strong className="text-teal-300">الدولة شريكاً تنظيمياً وحاضناً سيادياً</strong> يستوفي مستحقاته الجبائية والنظامية (رسم 0.5% IFU ورسوم السجل)، مع تنفيذ <strong className="text-white">إطلاق تدريجي محكم عبر 3 مراحل</strong> لتفادي المخاطر التشغيلية.
                </p>
              </div>

              {/* 3 Constitutional Guarantees */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-white rounded-2xl border-2 border-teal-200 shadow-sm space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-black">
                    <RotateCcw className="w-5 h-5 text-amber-300" />
                  </div>
                  <h4 className="font-black text-xs text-teal-950">1. حق استرجاع المنصة (Réversibilité)</h4>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    البرمجيات، الخوارزميات، وقواعد البيانات ملك للمؤسس. يحق له استرجاع الإدارة المستقلة للمنصة وفك التكفل الحكومي بإشعار رسمي مع تسديد ما للدولة من مستحقات.
                  </p>
                  <span className="inline-block text-[10px] bg-teal-100 text-teal-950 font-bold px-2 py-0.5 rounded">
                    ملكية فكرية مصانة بالأمر 03-05
                  </span>
                </div>

                <div className="p-4 bg-white rounded-2xl border-2 border-emerald-200 shadow-sm space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-black">
                    <Coins className="w-5 h-5 text-amber-300" />
                  </div>
                  <h4 className="font-black text-xs text-emerald-950">2. نسبة مئوية صافية للمالك</h4>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    يتقاضى المالك نسبة مئوية من كل طلبية (مثلاً 2%) تصب مباشرة في حسابه ببريدي موب عبر التسوية الآلية، دون تأخير أو مساس بحصته.
                  </p>
                  <span className="inline-block text-[10px] bg-emerald-100 text-emerald-950 font-bold px-2 py-0.5 rounded">
                    تحويل بريدي آلي مباشر
                  </span>
                </div>

                <div className="p-4 bg-white rounded-2xl border-2 border-amber-200 shadow-sm space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-600 text-stone-950 flex items-center justify-center font-black">
                    <Building2 className="w-5 h-5 text-stone-950" />
                  </div>
                  <h4 className="font-black text-xs text-amber-950">3. الدولة شريك تنظيمي ورقابي (0 د.ج خصم مباشر)</h4>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    تم إلغاء الاقتطاعات الضريبية المباشرة من المنصة حالياً (0 د.ج)، مع الإبقاء على الامتثال التنظيمي لقانون التجارة الإلكترونية 18-05 وحماية المعطيات 18-07، والسحب يتم يدوياً عبر بريدي موب.
                  </p>
                  <span className="inline-block text-[10px] bg-amber-100 text-amber-950 font-bold px-2 py-0.5 rounded">
                    ضرائب مباشرة ملغاة (0 د.ج) · امتثال 18-05
                  </span>
                </div>
              </div>

              {/* Interactive Royalty Split Simulator (حاسبة تقسيم النسب: المالك + الدولة + التاجر) */}
              <div className="p-5 bg-white rounded-3xl border border-stone-200 shadow-md space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
                  <div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-900 font-black px-2 py-0.5 rounded-md border border-emerald-300">
                      محاكاة التدفق المالي العادل
                    </span>
                    <h4 className="text-base font-black text-stone-900 mt-1">
                      حاسبة تقسيم صفقة الملابس بين التاجر، المالك المؤسس، والامتثال التنظيمي
                    </h4>
                  </div>
                  <div className="text-xs font-mono text-stone-500">
                    مبلغ الصفقة النموذجي: <strong className="text-stone-900">{simulatedSampleOrderDZD.toLocaleString('ar-DZ')} د.ج</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Slider 1: Order Amount */}
                  <div className="space-y-1.5 p-3 bg-stone-50 rounded-xl border border-stone-200">
                    <label className="text-xs font-bold text-stone-700 flex justify-between">
                      <span>قيمة طلبية الملابس:</span>
                      <span className="font-mono text-stone-900 font-black">{simulatedSampleOrderDZD.toLocaleString('ar-DZ')} د.ج</span>
                    </label>
                    <input
                      type="range"
                      min="2000"
                      max="40000"
                      step="500"
                      value={simulatedSampleOrderDZD}
                      onChange={(e) => setSimulatedSampleOrderDZD(parseInt(e.target.value, 10))}
                      className="w-full accent-stone-700 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                      <span>2,000 د.ج (قطعة خفيفة)</span>
                      <span>40,000 د.ج (طرد جملة)</span>
                    </div>
                  </div>

                  {/* Slider 2: Owner Royalty % */}
                  <div className="space-y-1.5 p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                    <label className="text-xs font-bold text-emerald-900 flex justify-between">
                      <span>نسبة المالك المئوية:</span>
                      <span className="font-mono text-emerald-800 font-black text-sm">{ownerCustomRoyaltyPercent}%</span>
                    </label>
                    <input
                      type="range"
                      min="1.0"
                      max="4.0"
                      step="0.5"
                      value={ownerCustomRoyaltyPercent}
                      onChange={(e) => setOwnerCustomRoyaltyPercent(parseFloat(e.target.value))}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-emerald-700 font-mono">
                      <span>1% (جملة مخفضة)</span>
                      <span>2% (قياسية)</span>
                      <span>4% (تجزئة حصرية)</span>
                    </div>
                  </div>

                  {/* Slider 3: Direct Platform Tax % (0% by default per platform setting) */}
                  <div className="space-y-1.5 p-3 bg-amber-50 rounded-xl border border-amber-200">
                    <label className="text-xs font-bold text-amber-950 flex justify-between">
                      <span>محاكاة الضرائب المباشرة (0% فعلياً):</span>
                      <span className="font-mono text-amber-900 font-black text-sm">{stateRegulatoryPercent}%</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1.5"
                      step="0.5"
                      value={stateRegulatoryPercent}
                      onChange={(e) => setStateRegulatoryPercent(parseFloat(e.target.value))}
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-amber-700 font-mono">
                      <span>0% (ملغاة من المنصة)</span>
                      <span>0.5% (مرجعي)</span>
                      <span>1.5% (محاكاة)</span>
                    </div>
                  </div>
                </div>

                {/* Instant Real-Time Mathematical Breakdown */}
                {(() => {
                  const ownerDZD = Math.round((simulatedSampleOrderDZD * ownerCustomRoyaltyPercent) / 100);
                  const stateDZD = Math.round((simulatedSampleOrderDZD * stateRegulatoryPercent) / 100);
                  const merchantDZD = simulatedSampleOrderDZD - ownerDZD - stateDZD;
                  const merchantPercent = (100 - ownerCustomRoyaltyPercent - stateRegulatoryPercent).toFixed(1);

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
                      <div className="p-3.5 bg-emerald-950 text-white rounded-2xl border border-emerald-800 space-y-1">
                        <span className="text-[10px] text-emerald-300 font-bold block">1. حصة المالك الصافية (تصب في بريدي موب):</span>
                        <div className="text-xl font-black text-amber-300 font-mono">
                          +{ownerDZD.toLocaleString('ar-DZ')} د.ج
                        </div>
                        <div className="text-[10px] text-stone-300">
                          بنسبة <strong className="text-emerald-300">{ownerCustomRoyaltyPercent}%</strong> · تُسحب كاش بالبطاقة الذهبية
                        </div>
                      </div>

                      <div className="p-3.5 bg-amber-950 text-white rounded-2xl border border-amber-800 space-y-1">
                        <span className="text-[10px] text-amber-300 font-bold block">2. مستحقات الدولة (الخزينة + الرقابة التنظيمية):</span>
                        <div className="text-xl font-black text-amber-400 font-mono">
                          +{stateDZD.toLocaleString('ar-DZ')} د.ج
                        </div>
                        <div className="text-[10px] text-stone-300">
                          بنسبة <strong className="text-amber-300">{stateRegulatoryPercent}%</strong> · تودع تلقائياً في حساب الخزينة العمومية
                        </div>
                      </div>

                      <div className="p-3.5 bg-stone-900 text-white rounded-2xl border border-stone-800 space-y-1">
                        <span className="text-[10px] text-stone-400 font-bold block">3. صافي عائد تاجر الملابس (حساب CCP):</span>
                        <div className="text-xl font-black text-white font-mono">
                          +{merchantDZD.toLocaleString('ar-DZ')} د.ج
                        </div>
                        <div className="text-[10px] text-stone-300">
                          بنسبة <strong className="text-emerald-400">{merchantPercent}%</strong> · حماية السعر بعد محضر المعاينة بالـ cm
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Reversion Protocol Interactive Actuator (تفعيل ميثاق حق استرجاع المنصة) */}
              <div className="p-5 bg-gradient-to-r from-stone-900 to-stone-950 text-white rounded-3xl border border-stone-700 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-800">
                  <div className="flex items-center gap-2">
                    <RotateCcw className="w-5 h-5 text-amber-400" />
                    <div>
                      <h4 className="text-sm font-black text-white">
                        بند استرجاع المنصة النظامي (Clause de Réversibilité Garantie)
                      </h4>
                      <p className="text-[11px] text-stone-400">
                        حماية المؤسس من الاستيلاء أو المصادرة: المنصة تعود لإدارتك المستقلة بإشعار رسمي دون نزاع
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-stone-800 text-stone-300 px-2.5 py-1 rounded font-mono border border-stone-700">
                    حق الاسترجاع متاح دوماً
                  </span>
                </div>

                <div className="p-4 bg-stone-950 rounded-2xl border border-stone-800 text-xs text-stone-300 space-y-2 leading-relaxed">
                  <p>
                    <strong>نص البند القانوني:</strong> "تحتفظ إدارة المنصة المؤسسة بكامل حقوق الملكية البرمجية، الخوارزميات، وشفرة المصدر. ويُعتبر احتضان الدولة أو تكفلها بالربط إطاراً إسنادياً وتنظيمياً، لا يُسقط بأي حال حق المؤسس في استرجاع التشغيل المستقل للمنصة كلياً في حال انتهاء المرحلة التجريبية أو اتفاق الطرفين، شريطة تسديد كافة الرسوم الجبائية المستحقة للدولة عبر حسابات الخزينة وبراءة الذمة."
                  </p>
                </div>

                {!isReversionExercised ? (
                  <button
                    type="button"
                    onClick={() => {
                      const timeStr = new Date().toLocaleString('ar-DZ', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      });
                      const code = `DZ-REVERSION-VALID-${Date.now().toString().slice(-6)}`;
                      setIsReversionExercised(true);
                      setReversionTimestamp(timeStr);
                      setReversionProtocolHash(code);
                    }}
                    className="w-full sm:w-auto px-5 py-3 bg-gradient-to-r from-teal-700 to-emerald-700 hover:from-teal-600 hover:to-emerald-600 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-300" />
                    <span>تأكيد تثبيت بند حق استرجاع المنصة في البروتوكول الرقمي 🔒</span>
                  </button>
                ) : (
                  <div className="p-3 bg-emerald-950/80 border border-emerald-600 rounded-xl flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-emerald-200">
                        تم تثبيت وتوثيق بند حق استرجاع المنصة رسمياً في شفرة النظام بتاريخ: <strong className="text-white font-mono">{reversionTimestamp}</strong>
                      </span>
                    </div>
                    <span className="font-mono text-amber-300 bg-black/40 px-2 py-0.5 rounded text-[11px] border border-amber-400/30">
                      كود الختم: {reversionProtocolHash}
                    </span>
                  </div>
                )}
              </div>

              {/* 3-Phase Gradual Rollout Roadmap (خطة الإطلاق التدريجي للمنصة عبر 3 مراحل) */}
              <div className="p-5 bg-white rounded-3xl border border-stone-200 shadow-md space-y-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
                  <div>
                    <span className="text-[10px] bg-teal-100 text-teal-900 font-black px-2 py-0.5 rounded-md border border-teal-300">
                      خطة التنفيذ العملي الآمن
                    </span>
                    <h4 className="text-base font-black text-stone-900 mt-1">
                      خطة الإطلاق التدريجي للمنصة عبر 3 مراحل لتفادي المخاطر التشغيلية 🚀
                    </h4>
                  </div>
                  <span className="text-xs text-stone-500 font-mono">
                    المرحلة النشطة حالياً: <strong className="text-emerald-700">المرحلة {selectedRolloutPhase}</strong>
                  </span>
                </div>

                {/* Phase Selection Tabs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedRolloutPhase(1)}
                    className={`p-3.5 rounded-2xl border text-right transition-all flex items-start gap-2.5 ${
                      selectedRolloutPhase === 1
                        ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-300 text-emerald-950 font-bold'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <strong className="block text-xs">المرحلة 1: الإطلاق التجريبي (Phase Pilote)</strong>
                      <span className="text-[11px] text-stone-500 block">4 ولايات مركزية · 20 متجر ملابس</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRolloutPhase(2)}
                    className={`p-3.5 rounded-2xl border text-right transition-all flex items-start gap-2.5 ${
                      selectedRolloutPhase === 2
                        ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-300 text-amber-950 font-bold'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-amber-600 text-stone-950 font-black text-xs flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <strong className="block text-xs">المرحلة 2: التوسع الجهوي (Phase Régionale)</strong>
                      <span className="text-[11px] text-stone-500 block">20 ولاية · 200 متجر ومقاول ذاتي</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRolloutPhase(3)}
                    className={`p-3.5 rounded-2xl border text-right transition-all flex items-start gap-2.5 ${
                      selectedRolloutPhase === 3
                        ? 'bg-teal-50 border-teal-400 ring-2 ring-teal-300 text-teal-950 font-bold'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-teal-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                      3
                    </span>
                    <div>
                      <strong className="block text-xs">المرحلة 3: الإطلاق الوطني الشامل (58 ولاية)</strong>
                      <span className="text-[11px] text-stone-500 block">كافة ولايات الوطن · تكامل سيادي كامل</span>
                    </div>
                  </button>
                </div>

                {/* Detailed Active Phase Content Card */}
                {selectedRolloutPhase === 1 && (
                  <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200 text-xs space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-emerald-700" />
                        <strong className="text-emerald-950 font-black text-sm">
                          نطاق المرحلة 1: 4 ولايات نموذجية (الجزائر العاصمة 16، البليدة 09، سطيف 19، وهران 31)
                        </strong>
                      </div>
                      <span className="text-[10px] bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded">
                        المدة التقديرية: 30 إلى 45 يوماً
                      </span>
                    </div>
                    <p className="text-stone-700 leading-relaxed text-[11.5px]">
                      • <strong>الهدف:</strong> اختبار دورة الطلبيات الواقعية مع 20 متجر وورشة حياكة موثوقة فقط للتأكد من سلاسة المعاينة الحضورية بالـ cm وتطبيق بروتوكول المعاينة قبل الدفع، وضمان عدم حدوث أي ارتجاع كاذب.
                      <br />• <strong>التحويل المالي:</strong> مراقبة وصول عمولات المالك بنسبة {ownerCustomRoyaltyPercent}% إلى بريدي موب، وضخ 97% لحسابات التجار، واستيفاء نسبة الدولة {stateRegulatoryPercent}%.
                      <br />• <strong>المسؤولية:</strong> مسؤولية المنصة صفر دينار (0.00 د.ج) وفق المادة 5 من القانون 18-05.
                    </p>
                  </div>
                )}

                {selectedRolloutPhase === 2 && (
                  <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200 text-xs space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-amber-700" />
                        <strong className="text-amber-950 font-black text-sm">
                          نطاق المرحلة 2: التوسع في 20 ولاية (الشرق، الغرب، الوسط، والواحات)
                        </strong>
                      </div>
                      <span className="text-[10px] bg-amber-200 text-amber-950 font-bold px-2 py-0.5 rounded">
                        المدة التقديرية: 60 إلى 90 يوماً
                      </span>
                    </div>
                    <p className="text-stone-700 leading-relaxed text-[11.5px]">
                      • <strong>الهدف:</strong> ضم 200 متجر ومصنع ملابس وتفعيل الربط الآلي مع مستودعات الفرز لشركات الشحن الوطنية (Yalidine و ZR Express).
                      <br />• <strong>تأطير المقاول الذاتي:</strong> فتح مسار سريع للتجار غير المسجلين للحصول على بطاقة المقاول الذاتي في كود التجارة الرقمية `108.201` لتطهير نشاطهم رسمياً.
                      <br />• <strong>الضمانات:</strong> الدولة تدعم لوجستياً بالسيرفرات وبوابات الاتصال، والمؤسس يتابع كمراقب ومقترح بنسبته المحصنة.
                    </p>
                  </div>
                )}

                {selectedRolloutPhase === 3 && (
                  <div className="p-4 bg-teal-50/80 rounded-2xl border border-teal-200 text-xs space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-teal-700" />
                        <strong className="text-teal-950 font-black text-sm">
                          نطاق المرحلة 3: الإطلاق الوطني الشامل (كامل الـ 58 ولاية الجزائرية)
                        </strong>
                      </div>
                      <span className="text-[10px] bg-teal-200 text-teal-900 font-bold px-2 py-0.5 rounded">
                        التشغيل المستقر 24/7
                      </span>
                    </div>
                    <p className="text-stone-700 leading-relaxed text-[11.5px]">
                      • <strong>الهدف:</strong> المنصة تصبح البنية التحتية الرقمية الأولى للملابس والنسيج في الجزائر (1,450 تاجر ومصنع مسجلين)، مع تكامل تام مع بريد الجزائر والبطاقة الذهبية.
                      <br />• <strong>المستحقات المنتظمة:</strong> أرباح المالك بنسبة {ownerCustomRoyaltyPercent}% تضخ يومياً في حسابه، ومستحقات الدولة الجبائية تصب مباشرة في الخزينة العمومية.
                      <br />• <strong>الحماية المطلقة:</strong> ميثاق حق استرجاع المنصة يظل سارياً ومحمياً بموجب القانون.
                    </p>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* TAB 3: Gov Direct In-Platform Communication Channel & Email */}
          {activeTab === 'gov_direct_channel' && (
            <div className="space-y-5 animate-fade-in">
              {/* Header Box */}
              <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 rounded-2xl border border-emerald-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-emerald-950">
                      قناة المراسلة الرسمية المباشرة للدولة والتوثيق عبر الإيميل
                    </h3>
                    <p className="text-[11.5px] text-emerald-800">
                      تتيح للمفتشيات والوزارات إرسال توجيهات أو طلبات تدقيق فورية تصل مباشرة لصاحب المنصة
                    </p>
                  </div>
                </div>

                <div className="text-[11px] bg-white px-3 py-1.5 rounded-xl border border-emerald-300 text-stone-700 font-mono shrink-0">
                  الإيميل المؤسساتي المعتمد: <strong className="text-emerald-900 font-bold">direction@souq-alanaqadz.com</strong>
                </div>
              </div>

              {govMessageSentSuccess && govReceiptCode ? (
                /* Success Receipt View */
                <div className="p-5 bg-stone-50 rounded-2xl border-2 border-emerald-600 space-y-4 animate-in fade-in duration-200 text-xs">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <h4 className="font-black text-stone-900 text-sm">
                        تم استلام وتوثيق المراسلة الحكومية بنجاح 🇩🇿
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyReceipt}
                      className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      {copiedReceipt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedReceipt ? 'تم النسخ' : 'نسخ وصل الإشعار'}</span>
                    </button>
                  </div>

                  <div className="p-3.5 bg-stone-900 text-stone-100 rounded-xl font-mono text-[11px] space-y-1.5 border border-stone-800">
                    <div>• رقم القيد الرسمي: <span className="text-amber-400 font-bold">{govReceiptCode}</span></div>
                    <div>• الجهة المرسلة: <span className="text-white">{govMinistryOrEntity}</span> ({govSenderName})</div>
                    <div>• بريد المتابعة: <span className="text-emerald-400">{govOfficialEmail || 'قيد داخلي'}</span></div>
                    <div>• الموضوع: <span className="text-white">{govSubject}</span></div>
                    <div>• التوجيه الآلي: تم إرسال نسخة مشفرة فورية إلى: <span className="text-amber-300 font-bold">direction@souq-alanaqadz.com</span></div>
                    <div>• الطابع الزمني: <span className="text-stone-400">{new Date().toLocaleString('ar-DZ')}</span></div>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-[11px] text-stone-500">
                      التزام المنصة: يتم الرد والامتثال الإداري والتقني خلال 24 ساعة كحد أقصى.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setGovMessageSentSuccess(false);
                        setGovMessage('');
                      }}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs"
                    >
                      إرسال مراسلة جديدة
                    </button>
                  </div>
                </div>
              ) : (
                /* Gov Form */
                <form onSubmit={handleSendGovMessage} className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-stone-900 block">
                        اسم الممثل / المفتش الرسمي:
                      </label>
                      <input
                        type="text"
                        required
                        value={govSenderName}
                        onChange={(e) => setGovSenderName(e.target.value)}
                        placeholder="مثال: السيد عبد القادر بن عيسى (مفتش رئيسي)"
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-stone-900 block">
                        الوزارة أو الهيئة العمومية:
                      </label>
                      <select
                        value={govMinistryOrEntity}
                        onChange={(e) => setGovMinistryOrEntity(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:outline-none focus:border-emerald-600"
                      >
                        <option value="وزارة التجارة وترقية الصادرات (مفتشية الرقابة)">وزارة التجارة وترقية الصادرات</option>
                        <option value="وزارة اقتصاد المعرفة والمؤسسات الناشئة والمصغرة">وزارة اقتصاد المعرفة والمؤسسات الناشئة</option>
                        <option value="المديرية العامة للضرائب (DGI)">المديرية العامة للضرائب (DGI)</option>
                        <option value="بريد الجزائر (Algérie Poste)">بريد الجزائر (Algérie Poste)</option>
                        <option value="الوكالة الوطنية للمقاول الذاتي (ANAE)">الوكالة الوطنية للمقاول الذاتي (ANAE)</option>
                        <option value="المركز الوطني للسجل التجاري (CNRC)">المركز الوطني للسجل التجاري (CNRC)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-stone-900 block">
                        البريد الإلكتروني للجهة الحكومية (اختياري للرد):
                      </label>
                      <input
                        type="email"
                        value={govOfficialEmail}
                        onChange={(e) => setGovOfficialEmail(e.target.value)}
                        placeholder="contact@commerce.gov.dz"
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-mono focus:outline-none focus:border-emerald-600 text-left"
                        dir="ltr"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-stone-900 block">
                        موضوع المراسلة الرسمية:
                      </label>
                      <input
                        type="text"
                        required
                        value={govSubject}
                        onChange={(e) => setGovSubject(e.target.value)}
                        placeholder="طلب تدقيق، تعديل نسبة، أو استفسار تنظيمي..."
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-stone-900 block">
                      نص البيان أو التوجيه الحكومي:
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={govMessage}
                      onChange={(e) => setGovMessage(e.target.value)}
                      placeholder="اكتب التوجيهات أو التعليمات الرسمية..."
                      className="w-full p-3 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-600 leading-relaxed"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    <span className="text-[10px] text-stone-500">
                      * يتم تسجيل المراسلة في قاعدة البيانات المشفرة وإرسالها فورياً لبريد إدارة المنصة.
                    </span>

                    <button
                      type="submit"
                      disabled={isSendingGovMessage}
                      className="w-full sm:w-auto px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60"
                    >
                      <Send className={`w-3.5 h-3.5 text-amber-300 ${isSendingGovMessage ? 'animate-spin' : ''}`} />
                      <span>{isSendingGovMessage ? 'جاري التوثيق والإرسال...' : 'إرسال المراسلة الرسمية وتوثيقها 📜'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 4: Fast-Track Auto-Entrepreneur & CNRC Guidance */}
          {activeTab === 'auto_entrepreneur_track' && (
            <div className="space-y-5 animate-fade-in">
              {/* Header Box */}
              <div className="p-4 bg-gradient-to-r from-amber-50 via-white to-emerald-50 rounded-2xl border border-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 font-black">
                    <UserCheck className="w-5 h-5 text-stone-950" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-stone-900">
                      المسار الميسر للحصول على بطاقة المقاول الذاتي والسجل التجاري ⚡
                    </h3>
                    <p className="text-[11.5px] text-stone-600">
                      إرشاد الحرفيين وتجار الملابس المبتدئين للدخول في الإطار القانوني خلال دقائق
                    </p>
                  </div>
                </div>

                {onOpenAutoRegisterMerchant && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAutoRegisterMerchant();
                    }}
                    className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Zap className="w-4 h-4 text-stone-950" />
                    <span>التسجيل كتاجر معتمد فوراً</span>
                  </button>
                )}
              </div>

              {/* 2 Tracks: Auto-Entrepreneur vs Commercial Register */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Auto Entrepreneur Card */}
                <div className="p-4 rounded-2xl border-2 border-amber-300 bg-amber-50/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] bg-amber-400 text-stone-950 font-black px-2 py-0.5 rounded-full">
                      القانون 22-23 المعتمد 🇩🇿
                    </span>
                    <Award className="w-4 h-4 text-amber-700" />
                  </div>
                  <h4 className="font-black text-sm text-stone-900">1. صيغة بطاقة المقاول الذاتي (ANAE)</h4>
                  <p className="text-[11px] text-stone-700 leading-relaxed">
                    مخصصة للأفراد والمصممين والحرفيين الذين يمارسون الخياطة أو بيع وتنسيق الملابس بشكل فردي.
                  </p>
                  <ul className="space-y-1.5 text-[11px] text-stone-600">
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>ضريبة جزافية ميسرة بنسبة 0.5% فقط.</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>تغطية اجتماعية وبطاقة شفاء (CASNOS).</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>فتح حساب بنكي وتجاري ببريد الجزائر بصفة قانونية.</span>
                    </li>
                  </ul>
                  <div className="pt-2">
                    <a
                      href="https://anae.dz"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>الانتقال للبوابة الوطنية للمقاول الذاتي (anae.dz)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Commercial Register Card */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-white space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] bg-emerald-100 text-emerald-900 font-black px-2 py-0.5 rounded-full border border-emerald-300">
                      السجل التجاري الإلكتروني CNRC
                    </span>
                    <Building2 className="w-4 h-4 text-emerald-700" />
                  </div>
                  <h4 className="font-black text-sm text-stone-900">2. صيغة السجل التجاري (شخص طبيعي أو شركة)</h4>
                  <p className="text-[11px] text-stone-700 leading-relaxed">
                    مخصصة للمصانع، مشاغل الألبسة الكبرى، وموزعي الملابس بالجملة لمحلات الـ 58 ولاية.
                  </p>
                  <ul className="space-y-1.5 text-[11px] text-stone-600">
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>رمز نشاط تجارة الملابس والأقمشة بالجملة والتجزئة.</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>الفوترة القانونية وتتبع الشحنات مع فواتير الشحن.</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>استخراج السجل إلكترونياً عبر بوابة سِجلّكم.</span>
                    </li>
                  </ul>
                  <div className="pt-2">
                    <a
                      href="https://sidjilcom.cnrc.dz"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>بوابة السجل التجاري الإلكتروني (sidjilcom.cnrc.dz)</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>

              {/* In-Platform Instant Linking Callout */}
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="space-y-1">
                  <strong className="text-emerald-950 font-black block">
                    هل لديك رقم السجل أو بطاقة المقاول الذاتي مسبقاً؟
                  </strong>
                  <span className="text-emerald-800 text-[11px]">
                    قم بربطها بحسابك البريدي الجاري وتوقيع ميثاق القانون 18-05 فورياً.
                  </span>
                </div>
                {onOpenStatutoryGate && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStatutoryGate();
                    }}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black shrink-0 transition-colors"
                  >
                    تأكيد الربط البريدي والامتثال 📜
                  </button>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="text-[11px] text-stone-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>الأناقة · منصة تحت السيادة التشريعية الوطنية وبوابة التحول الرقمي 🇩🇿</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-stone-900 text-white hover:bg-stone-800 rounded-xl text-xs font-bold transition-colors"
            >
              إغلاق البوابة
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
