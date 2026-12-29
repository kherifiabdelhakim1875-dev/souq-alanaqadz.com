import React, { useState, useEffect } from 'react';
import {
  X,
  Smartphone,
  Wallet,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Printer,
  Copy,
  Check,
  Building2,
  Scale,
  ShieldCheck,
  Coins,
  Send,
  Download,
  ExternalLink,
  Sparkles,
  HelpCircle,
  Truck,
  RotateCcw,
  Zap,
  Lock,
  UserCheck,
  FileText,
  BadgeCheck,
  BellRing,
  QrCode
} from 'lucide-react';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { numberToArabicWordsDZD } from '../utils/algerianBanking';
import { AutoEntrepreneurAiCardBinder } from './AutoEntrepreneurAiCardBinder';

interface RealWorldBaridiMobAutoEntrepreneurSuiteProps {
  isOpen: boolean;
  onClose: () => void;
  onAddNotification?: (notif: any) => void;
}

export const RealWorldBaridiMobAutoEntrepreneurSuite: React.FC<RealWorldBaridiMobAutoEntrepreneurSuiteProps> = ({
  isOpen,
  onClose,
  onAddNotification,
}) => {

  const [activeTab, setActiveTab] = useState<'money_cycle' | 'baridi_phone_live' | 'auto_entrepreneur_dossier' | 'tax_ifu_calculator'>('money_cycle');

  // Simulation Parameters for Money Cycle
  const [orderAmountDZD, setOrderAmountDZD] = useState<number>(6500);
  const [saleType, setSaleType] = useState<'retail' | 'wholesale'>('retail');
  const [selectedCourier, setSelectedCourier] = useState('Yalidine Express (توصيل منزلي 58 ولاية)');
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSimulatingTransfer, setIsSimulatingTransfer] = useState<boolean>(false);
  const [transferCompleted, setTransferCompleted] = useState<boolean>(false);

  // Computed Financial Breakdown (Direct platform taxes cancelled = 0 DZD)
  const commissionRate = saleType === 'retail' ? 3.0 : 1.5; // 3% for retail, 1.5% for wholesale
  const platformCommissionDZD = Math.round((orderAmountDZD * commissionRate) / 100);
  const merchantShareDZD = orderAmountDZD - platformCommissionDZD;
  const autoEntrepreneurTaxDZD = 0; // تم إلغاء الضرائب المباشرة من المنصة (0 د.ج)
  const netOwnerProfitDZD = platformCommissionDZD;

  // Masked Owner Account Profile (Law 18-07 — unmasked vault accessible only via Owner Code)
  const ownerRip = '007 99999 001****937 **';
  const ownerCcp = '001****937';
  const ownerKey = '**';
  const ownerEmail = 'direction@souq-alanaqadz.com';
  const ownerName = 'إدارة المنصة الموثقة (المالك والشركاء)';

  // BaridiMob Live Balance State
  const [baridiBalance, setBaridiBalance] = useState<number>(148650);
  const [lastTxId, setLastTxId] = useState<string>('BARIDI-TX-2026-981240');
  const [showNotificationToast, setShowNotificationToast] = useState(false);
  const [copiedBordereau, setCopiedBordereau] = useState(false);
  const [cashWithdrawHint, setCashWithdrawHint] = useState<string | null>(null);

  // Auto-Entrepreneur Dossier Form State
  const [applicantFullName, setApplicantFullName] = useState(ownerName);
  const [applicantEmail, setApplicantEmail] = useState(ownerEmail);
  const [applicantPhone, setApplicantPhone] = useState('0550 12 34 56');
  const [applicantWilaya, setApplicantWilaya] = useState('16 - الجزائر العاصمة');
  const [anaeActivityCode] = useState('108.201 - تطوير وإدارة منصات التجارة الإلكترونية والوساطة الرقمية');
  const [dossierExported, setDossierExported] = useState(false);

  // Run Real-Time Step-by-Step Simulation
  const handleRunFullCycle = () => {
    setIsSimulatingTransfer(true);
    setCurrentStep(1);
    setTransferCompleted(false);

    // Step 1: Customer order & payment collected by courier
    setTimeout(() => {
      setCurrentStep(2);
      // Step 2: Inspection by CM upon receipt
      setTimeout(() => {
        setCurrentStep(3);
        // Step 3: Split settlement
        setTimeout(() => {
          setCurrentStep(4);
          setIsSimulatingTransfer(false);
          setTransferCompleted(true);
          const newTx = `BARIDI-TX-${Date.now().toString().slice(-6)}`;
          setLastTxId(newTx);
          setBaridiBalance(prev => prev + platformCommissionDZD);
          setShowNotificationToast(true);

          if (onAddNotification) {
            onAddNotification({
              id: `notif-baridi-${Date.now()}`,
              orderId: newTx,
              type: 'baridi_payout',
              title: '📲 إشعار بريدي موب: تم إيداع عمولتك في حسابك',
              message: `تم تحويل عمولة الربط البرمجي (+${platformCommissionDZD.toLocaleString('ar-DZ')} د.ج) بنجاح إلى حسابك البريدي.`,
              timestamp: 'الآن',
              read: false,
              statusIcon: 'check',
              isLegalCertified: true,
            });
          }

          setTimeout(() => setShowNotificationToast(false), 8000);
        }, 1200);
      }, 1200);
    }, 1000);
  };

  const handleCopyBordereau = () => {
    const text = `
📜 محضر إيداع وتسوية بريدية رسمية (Bordereau de Virement BaridiMob) 🇩🇿
=============================================================
• رقم الحوالة البريدية: ${lastTxId}
• المستفيد: ${applicantFullName} (المقاول الذاتي المعتمد)
• الحساب البريدي الجاري (CCP): ${ownerCcp} Clé ${ownerKey}
• رقم الهوية البريدية الكامل (RIP): ${ownerRip}
• مبلغ العمولة المحول: ${platformCommissionDZD.toLocaleString('ar-DZ')} د.ج
• المبلغ بالحروف: ${numberToArabicWordsDZD(platformCommissionDZD)}
• قيمة الصفقة الإجمالية: ${orderAmountDZD.toLocaleString('ar-DZ')} د.ج
• حصة التاجر المحولة لحسابه: ${merchantShareDZD.toLocaleString('ar-DZ')} د.ج (97%)
• الضريبة المباشرة المقتطعة من المنصة: 0 د.ج (ملغاة)
• الصافي الكامل القابل للسحب يدوياً لبريدي موب: ${netOwnerProfitDZD.toLocaleString('ar-DZ')} د.ج
• السند: القانون 18-05 (المادة 6 و 10) والقانون 22-23 للمقاول الذاتي
=============================================================
منصة الأناقة · سحب يدوي لبريدي موب فقط
    `.trim();

    navigator.clipboard.writeText(text);
    setCopiedBordereau(true);
    setTimeout(() => setCopiedBordereau(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fade-in" dir="rtl">
      <div className="relative bg-white rounded-3xl max-w-5xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[94vh] flex flex-col text-right">

        {/* Top Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-stone-900 to-emerald-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-emerald-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-stone-950 flex items-center justify-center font-black shrink-0 shadow-lg border border-emerald-400/30">
              <Smartphone className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight">
                  جناح التطبيق الميداني: بطاقة المقاول الذاتي والسحب اليدوي عبر بريدي موب 🇩🇿📲
                </h2>
                <span className="text-[10px] bg-emerald-400 text-stone-950 font-black px-2 py-0.5 rounded-full">
                  سحب يدوي · 0 د.ج ضرائب
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-0.5">
                تتبع حركة الدينار من يد الزبون وحتى السحب اليدوي إلى بريدي موب مع إلغاء الضرائب المباشرة من المنصة (0 د.ج)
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

        {/* Navigation Tabs */}
        <div className="bg-stone-100 p-2 sm:p-3 border-b border-stone-200 flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('money_cycle')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'money_cycle'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <span>1. دورة الأموال والتقسيم الآلي (محاكاة حية) 💰</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('baridi_phone_live')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'baridi_phone_live'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>2. شاشة هاتف بريدي موب الحية (Live BaridiMob) 📱</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('auto_entrepreneur_dossier')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'auto_entrepreneur_dossier'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <UserCheck className="w-4 h-4 text-amber-400" />
            <span>3. ملف المقاول الذاتي (استخراج ملف ANAE) 📜</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tax_ifu_calculator')}
            className={`py-2 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
              activeTab === 'tax_ifu_calculator'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'bg-white text-stone-700 hover:bg-stone-200'
            }`}
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>4. وضع الضرائب المباشرة (0 د.ج ملغاة) ومرجع G50 ⚖️</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">

          {/* TAB 1: Real-World Money Cycle Simulation */}
          {activeTab === 'money_cycle' && (
            <div className="space-y-6 animate-fade-in">
              {/* Controls Strip */}
              <div className="p-4 bg-gradient-to-r from-emerald-50 via-white to-stone-50 rounded-2xl border border-emerald-300 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-xs font-black text-stone-900 block mb-1">
                    قيمة الطلبية للتجربة بالدينار (DZD):
                  </label>
                  <input
                    type="number"
                    step="500"
                    min="1000"
                    max="500000"
                    value={orderAmountDZD}
                    onChange={(e) => setOrderAmountDZD(Math.max(1000, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-mono font-bold text-stone-900"
                  />
                  <div className="flex gap-1.5 mt-1.5">
                    {[4500, 12000, 48000].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setOrderAmountDZD(val)}
                        className="px-2 py-0.5 text-[10px] bg-stone-100 hover:bg-stone-200 rounded font-mono"
                      >
                        {val.toLocaleString()} د.ج
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black text-stone-900 block mb-1">
                    نوع البيع المنسق:
                  </label>
                  <select
                    value={saleType}
                    onChange={(e) => setSaleType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900"
                  >
                    <option value="retail">تجزئة (عمولة ربط 3% فقط)</option>
                    <option value="wholesale">جملة كراتين/سيريات (عمولة مخفضة 1.5%)</option>
                  </select>
                  <span className="text-[10px] text-stone-500 block mt-1">
                    التاجر يحتفظ بـ {100 - commissionRate}% صافي.
                  </span>
                </div>

                <div>
                  <label className="text-xs font-black text-stone-900 block mb-1">
                    شركة الشحن اللوجستية:
                  </label>
                  <select
                    value={selectedCourier}
                    onChange={(e) => setSelectedCourier(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900"
                  >
                    <option value="Yalidine Express">Yalidine Express (شحن منزلي)</option>
                    <option value="ZR Express">ZR Express (توصيل 58 ولاية)</option>
                    <option value="Procolis">Procolis (شحن سريع للمحلات)</option>
                  </select>
                  <span className="text-[10px] text-emerald-800 font-bold block mt-1">
                    ✓ تحصيل الأموال وتسليم الإيصالات فوراً.
                  </span>
                </div>
              </div>

              {/* Start Simulation CTA Button */}
              <div className="flex items-center justify-between p-3.5 bg-stone-900 text-white rounded-2xl">
                <div>
                  <span className="text-xs font-black text-amber-400 block">
                    ابدأ المحاكاة الحقيقية لحركة الدينار خطوة بخطوة:
                  </span>
                  <span className="text-[11px] text-stone-300">
                    شاهد كيف يُسلّم الزبون المبلغ، وكيف يستلم التاجر حقه، وكيف تصل عمولتك إلى هاتفك في بريدي موب.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleRunFullCycle}
                  disabled={isSimulatingTransfer}
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black rounded-xl text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 shrink-0"
                >
                  <Zap className={`w-4 h-4 text-amber-300 ${isSimulatingTransfer ? 'animate-bounce' : ''}`} />
                  <span>{isSimulatingTransfer ? 'جاري تنفيذ حركة الأموال...' : 'تشغيل دورة المال الحية ▶️'}</span>
                </button>
              </div>

              {/* 4 Steps Interactive Flow Diagram */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                {/* Step 1 */}
                <div className={`p-4 rounded-2xl border transition-all ${
                  currentStep >= 1 ? 'bg-emerald-50 border-emerald-300' : 'bg-stone-50 border-stone-200 opacity-60'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-xs">1</span>
                    <Truck className="w-4 h-4 text-emerald-700" />
                  </div>
                  <h4 className="font-black text-stone-900 text-xs">دفع الزبون للمندوب</h4>
                  <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                    يسلم المشتري <strong className="text-stone-900 font-bold">{orderAmountDZD.toLocaleString()} د.ج</strong> نقداً لمندوب شركة {selectedCourier.split(' ')[0]}.
                  </p>
                  <div className="mt-2 text-[10px] text-emerald-800 font-bold bg-white p-1.5 rounded-lg border border-emerald-200">
                    الحالة: {currentStep >= 1 ? '✅ تم التحصيل' : 'قيد الانتظار'}
                  </div>
                </div>

                {/* Step 2 */}
                <div className={`p-4 rounded-2xl border transition-all ${
                  currentStep >= 2 ? 'bg-emerald-50 border-emerald-300' : 'bg-stone-50 border-stone-200 opacity-60'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-xs">2</span>
                    <Scale className="w-4 h-4 text-emerald-700" />
                  </div>
                  <h4 className="font-black text-stone-900 text-xs">معاينة السنتيمتر (cm)</h4>
                  <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                    يقوم الزبون بفتح الطرد، والتأكد من المقاس بالسنتيمتر وجودة خياطة النسيج بموجب المادة 24 من القانون 18-05.
                  </p>
                  <div className="mt-2 text-[10px] text-emerald-800 font-bold bg-white p-1.5 rounded-lg border border-emerald-200">
                    الحالة: {currentStep >= 2 ? '✅ مطابقة المقاس' : 'قيد الفحص'}
                  </div>
                </div>

                {/* Step 3 */}
                <div className={`p-4 rounded-2xl border transition-all ${
                  currentStep >= 3 ? 'bg-emerald-50 border-emerald-300' : 'bg-stone-50 border-stone-200 opacity-60'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-xs">3</span>
                    <Coins className="w-4 h-4 text-emerald-700" />
                  </div>
                  <h4 className="font-black text-stone-900 text-xs">التقسيم الآلي للأموال</h4>
                  <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                    يتم تحويل <strong className="text-emerald-800">{merchantShareDZD.toLocaleString()} د.ج</strong> لحساب CCP التاجر فوراً، وتُحجز عمولتك (<strong className="text-amber-700">{platformCommissionDZD} د.ج</strong>).
                  </p>
                  <div className="mt-2 text-[10px] text-emerald-800 font-bold bg-white p-1.5 rounded-lg border border-emerald-200">
                    الحالة: {currentStep >= 3 ? '✅ تم تقسيم الحساب' : 'قيد التسوية'}
                  </div>
                </div>

                {/* Step 4 */}
                <div className={`p-4 rounded-2xl border transition-all ${
                  currentStep >= 4 ? 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-500/30' : 'bg-stone-50 border-stone-200 opacity-60'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-6 h-6 rounded-full bg-amber-400 text-stone-950 font-black flex items-center justify-center text-xs">4</span>
                    <Smartphone className="w-4 h-4 text-emerald-700" />
                  </div>
                  <h4 className="font-black text-stone-900 text-xs">وصول المال لبريدي موب 📲</h4>
                  <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                    يتم إيداع أرباحك الصافية (<strong className="text-emerald-900">{platformCommissionDZD.toLocaleString()} د.ج</strong>) مباشرة في حسابك ببريدي موب مع إشعار SMS فوري.
                  </p>
                  <div className="mt-2 text-[10px] text-emerald-900 font-black bg-white p-1.5 rounded-lg border border-emerald-300">
                    الحالة: {currentStep >= 4 ? '🎉 في حسابك الآن!' : 'قيد التحويل'}
                  </div>
                </div>
              </div>

              {/* Real World Profit & Tax Breakdown Table */}
              <div className="bg-stone-900 text-white p-5 rounded-2xl border border-stone-800 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-800 pb-3">
                  <h4 className="text-xs font-black text-amber-400 flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    <span>جدول حركة الأموال الحقيقية لهذه العملية بالتفصيل:</span>
                  </h4>
                  <span className="text-[10px] font-mono text-stone-400">
                    رقم العملية: {lastTxId}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="p-3 bg-stone-950 rounded-xl border border-stone-800">
                    <span className="text-[10px] text-stone-400 block font-sans">إجمالي ما دفعه الزبون:</span>
                    <span className="text-sm font-black text-white">{orderAmountDZD.toLocaleString()} د.ج</span>
                  </div>

                  <div className="p-3 bg-stone-950 rounded-xl border border-stone-800">
                    <span className="text-[10px] text-stone-400 block font-sans">حصة التاجر (تذهب لحسابه):</span>
                    <span className="text-sm font-black text-sky-400">{merchantShareDZD.toLocaleString()} د.ج</span>
                    <span className="text-[9px] text-stone-500 font-sans block">({100 - commissionRate}% صافي التاجر)</span>
                  </div>

                  <div className="p-3 bg-stone-950 rounded-xl border border-stone-800">
                    <span className="text-[10px] text-amber-400 block font-sans">عمولتك الصافية (بريدي موب):</span>
                    <span className="text-sm font-black text-amber-400">+{platformCommissionDZD.toLocaleString()} د.ج</span>
                    <span className="text-[9px] text-stone-500 font-sans block">({commissionRate}% عمولة المنصة)</span>
                  </div>

                  <div className="p-3 bg-stone-950 rounded-xl border border-stone-800">
                    <span className="text-[10px] text-emerald-400 block font-sans">الضرائب المباشرة من المنصة:</span>
                    <span className="text-sm font-black text-emerald-400">0 د.ج (ملغاة)</span>
                    <span className="text-[9px] text-stone-500 font-sans block">(لا يُقتطع أي رسم مباشر)</span>
                  </div>
                </div>

                {/* Printable Bordereau Trigger */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-stone-800">
                  <div className="text-[11px] text-stone-400 font-sans">
                    المبلغ الجاهز للسحب اليدوي إلى بريدي موب بدون ضرائب مباشرة: <strong className="text-emerald-400 font-mono text-xs">{netOwnerProfitDZD.toLocaleString()} د.ج</strong>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCopyBordereau}
                      className="px-3.5 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      {copiedBordereau ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedBordereau ? 'تم النسخ!' : 'نسخ محضر الإيداع'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('baridi_phone_live')}
                      className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>فتح شاشة هاتف بريدي موب 📱</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Live BaridiMob Phone Screen Simulator */}
          {activeTab === 'baridi_phone_live' && (
            <div className="space-y-6 animate-fade-in flex flex-col items-center">
              <div className="text-center max-w-lg space-y-1">
                <h3 className="text-sm font-black text-stone-900">
                  شاشة هاتف بريدي موب الحية بهاتفك (Live BaridiMob Smartphone Interface) 📱🇩🇿
                </h3>
                <p className="text-xs text-stone-600">
                  هكذا يظهر رصيدك وإشعار الإيداع الحقيقي عند استقبال عمولة المنصة مباشرة في تطبيق BaridiMob.
                </p>
              </div>

              {/* Smartphone Frame */}
              <div className="w-full max-w-sm bg-stone-900 p-4 rounded-[40px] shadow-2xl border-4 border-stone-800 relative select-none">
                {/* Speaker & Camera Notch */}
                <div className="w-28 h-4 bg-stone-800 rounded-full mx-auto mb-3 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-stone-950 mr-2" />
                  <div className="w-10 h-1.5 rounded-full bg-stone-700" />
                </div>

                {/* Phone Screen Screen */}
                <div className="bg-gradient-to-b from-emerald-800 via-emerald-900 to-stone-900 rounded-[28px] p-4 text-white space-y-4 overflow-hidden border border-emerald-700/40 relative">
                  
                  {/* Status Bar */}
                  <div className="flex items-center justify-between text-[10px] text-emerald-200 border-b border-emerald-700/40 pb-2">
                    <span className="font-mono">11:52</span>
                    <span className="font-bold">Algérie Poste · 4G LTE</span>
                    <span>100% 🔋</span>
                  </div>

                  {/* App Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-white text-emerald-900 font-black flex items-center justify-center text-xs shadow-md">
                        BP
                      </div>
                      <div>
                        <div className="text-xs font-black">BaridiMob · بريدي موب</div>
                        <div className="text-[9px] text-emerald-300 font-mono">الحساب الجاري المعتمد</div>
                      </div>
                    </div>
                    <span className="text-[10px] bg-emerald-700/80 px-2 py-0.5 rounded-full border border-emerald-500/40">
                      نشط 🟢
                    </span>
                  </div>

                  {/* Card Balance Widget */}
                  <div className="bg-gradient-to-br from-stone-900 via-stone-850 to-stone-950 p-4 rounded-2xl border border-amber-400/30 shadow-lg space-y-2">
                    <div className="flex justify-between items-center text-[10px] text-stone-400">
                      <span>البطاقة الذهبية (Edahabia)</span>
                      <span className="font-mono text-amber-400 font-bold">2424 •••• •••• 1875</span>
                    </div>

                    <div className="py-1">
                      <span className="text-[11px] text-stone-400 block">الرصيد المتاح للسحب نقداً:</span>
                      <span className="text-2xl font-black text-emerald-400 font-mono tracking-tight">
                        {baridiBalance.toLocaleString('ar-DZ')} د.ج
                      </span>
                    </div>

                    <div className="pt-1 border-t border-stone-800 text-[9.5px] text-stone-400 font-mono flex justify-between">
                      <span>RIP: {ownerRip.slice(0, 15)}...</span>
                      <span className="text-emerald-400">موثق رسمياً</span>
                    </div>
                  </div>

                  {/* Incoming Transfer Notification Toast */}
                  <div className="p-3 bg-stone-950/90 rounded-2xl border border-emerald-500/60 shadow-lg space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between text-[10px]">
                      <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                        <BellRing className="w-3.5 h-3.5" />
                        <span>رسالة نصية SMS من بريد الجزائر:</span>
                      </div>
                      <span className="text-stone-400 font-mono text-[9px]">الآن</span>
                    </div>
                    <p className="text-[10px] text-stone-200 leading-relaxed font-mono">
                      Algérie Poste: Virement reçu de <strong className="text-amber-300">+{platformCommissionDZD.toLocaleString()} DZD</strong>. Réf: {lastTxId}. Nouveau solde: {baridiBalance.toLocaleString()} DZD.
                    </p>
                  </div>

                  {/* Action Buttons in App */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setCashWithdrawHint(
                          `يمكنك سحب مبلغ ${baridiBalance.toLocaleString('ar-DZ')} د.ج من أي موزع آلي لبنك أو بريد الجزائر بواسطة بطاقتك الذهبية.`
                        )
                      }
                      className="py-2 px-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-center transition-colors shadow-xs"
                    >
                      سحب نقدي بالبطاقة 💳
                    </button>
                    <button
                      type="button"
                      onClick={() => setBaridiBalance(prev => prev + 500)}
                      className="py-2 px-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-center transition-colors shadow-xs"
                    >
                      + تجربة إيداع جديد
                    </button>
                  </div>
                  {cashWithdrawHint && (
                    <div className="mt-2 p-2.5 bg-amber-500/15 border border-amber-400/40 rounded-xl text-[10.5px] text-amber-200 flex items-center justify-between gap-2">
                      <span>{cashWithdrawHint}</span>
                      <button
                        type="button"
                        onClick={() => setCashWithdrawHint(null)}
                        className="text-amber-300 font-bold shrink-0"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom Home Button */}
                <div className="w-32 h-1 bg-stone-700 rounded-full mx-auto mt-3" />
              </div>
            </div>
          )}

          {/* TAB 3: Auto-Entrepreneur (ANAE) Dossier Generator */}
          {activeTab === 'auto_entrepreneur_dossier' && (
            <div className="space-y-6 animate-fade-in">
              <div className="p-4 bg-gradient-to-r from-amber-50 via-white to-emerald-50 rounded-2xl border border-amber-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] bg-amber-400 text-stone-950 font-black px-2 py-0.5 rounded-full">
                    القانون رقم 22-23 (الجريدة الرسمية) 🇩🇿
                  </span>
                  <h3 className="text-sm font-black text-stone-900 mt-1">
                    ملف واستمارة التسجيل في الوكالة الوطنية للمقاول الذاتي (ANAE)
                  </h3>
                  <p className="text-[11.5px] text-stone-600">
                    استخرج استمارتك الرسمية بنقرة واحدة وقدّمها عبر البوابة الوطنية <strong className="text-emerald-900">anae.dz</strong>
                  </p>
                </div>

                <a
                  href="https://anae.dz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <span>الدخول لموقع anae.dz الرسمي</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <AutoEntrepreneurAiCardBinder
                defaultHolderName={applicantFullName}
                defaultWilaya={applicantWilaya}
              />

              {/* Auto-Entrepreneur Generated Form */}
              <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-stone-900 block">
                      الاسم واللقب الكامل:
                    </label>
                    <input
                      type="text"
                      value={applicantFullName}
                      onChange={(e) => setApplicantFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-stone-900 block">
                      البريد الإلكتروني المعتمد للمتابعة:
                    </label>
                    <input
                      type="email"
                      value={applicantEmail}
                      onChange={(e) => setApplicantEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-mono font-bold text-stone-900 text-left"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-stone-900 block">
                      النشاط القانوني المعتمد في مدونة المقاول الذاتي:
                    </label>
                    <div className="p-2.5 bg-white border border-stone-300 rounded-xl font-bold text-emerald-900 text-xs">
                      {anaeActivityCode}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-stone-900 block">
                      الولاية ومقر الإقامة:
                    </label>
                    <input
                      type="text"
                      value={applicantWilaya}
                      onChange={(e) => setApplicantWilaya(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-bold text-stone-900"
                    />
                  </div>
                </div>

                {/* Printable Form Preview */}
                <div id="anae-application-slip" className="p-5 bg-white rounded-2xl border-2 border-emerald-600/60 space-y-3 relative text-stone-900">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                    <div>
                      <h4 className="text-xs font-black text-emerald-950">
                        الجمهورية الجزائرية الديمقراطية الشعبية · الوكالة الوطنية للمقاول الذاتي
                      </h4>
                      <span className="text-[10px] text-stone-500 font-mono">
                        Dossier d'Inscription au Registre National de l'Auto-Entrepreneur (ANAE)
                      </span>
                    </div>
                    <span className="text-[10px] bg-emerald-100 text-emerald-900 font-mono font-bold px-2 py-1 rounded">
                      Réf: DZ-ANAE-2026-AP1875
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px]">
                    <div>• صاحب الطلب: <strong className="text-stone-900">{applicantFullName}</strong></div>
                    <div>• البريد: <strong className="text-stone-900 font-mono">{applicantEmail}</strong></div>
                    <div>• النشاط: <strong className="text-emerald-800">وساطة ومنصات رقمية</strong></div>
                    <div>• السقف السنوي: <strong>5 ملايين د.ج (500 مليون سنتيم)</strong></div>
                    <div>• الاقتطاع الضريبي المباشر بالمنصة: <strong className="text-emerald-700">0 د.ج (ملغى)</strong></div>
                    <div>• التغطية: <strong>بطاقة شفاء + تقاعد CASNOS</strong></div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-[11px] text-stone-500">
                    * قم بطباعة هذا الملخص وإرفاقه ببطاقة التعريف عند استخراج البطاقة البلاستيكية من بريد الجزائر.
                  </span>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-black rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <Printer className="w-4 h-4" />
                    <span>طباعة استمارة المقاول الذاتي 🖨️</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Zero Direct Tax Policy & External G50 Declaration Note */}
          {activeTab === 'tax_ifu_calculator' && (
            <div className="space-y-6 animate-fade-in">
              <div className="p-4 bg-gradient-to-r from-emerald-50 via-white to-stone-50 rounded-2xl border border-emerald-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <h3 className="text-sm font-black text-emerald-950">
                    إلغاء الضرائب المباشرة من المنصة (0 د.ج) واستقلالية التصريح الخارجي ⚖️
                  </h3>
                  <p className="text-[11.5px] text-emerald-800">
                    لا تقتطع المنصة أي ضريبة IFU أو ANAE من أرباحك أو سحوباتك (0 د.ج)، ويتم سحب صافي الأرباح يدوياً عبر بريدي موب فقط.
                  </p>
                </div>

                <div className="bg-white p-2.5 rounded-xl border border-stone-200 text-center shrink-0">
                  <span className="text-[10px] text-stone-500 block">الاقتطاع الضريبي بالمنصة:</span>
                  <span className="text-xl font-black text-emerald-800 font-mono">0 د.ج</span>
                  <span className="text-[9px] text-emerald-700 font-bold block">ملغاة مباشرتاً</span>
                </div>
              </div>

              {/* Tax Table Simulation */}
              <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4 text-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500 text-[11px]">
                        <th className="pb-2 font-bold">رقم الأعمال من العمولات</th>
                        <th className="pb-2 font-bold">المقتطع ضريبياً من المنصة</th>
                        <th className="pb-2 font-bold">المتاح للسحب اليدوي عبر بريدي موب</th>
                        <th className="pb-2 font-bold">الوضع القانوني</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 font-mono text-[11.5px]">
                      <tr>
                        <td className="py-2.5 font-bold text-stone-900">100,000 د.ج (10 ملايين سنتيم)</td>
                        <td className="py-2.5 font-bold text-emerald-700">0 د.ج (ملغاة)</td>
                        <td className="py-2.5 font-bold text-stone-900">100,000 د.ج</td>
                        <td className="py-2.5 text-emerald-800 font-sans font-bold">سحب يدوي لبريدي موب دون اقتطاع ضريبي</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-stone-900">500,000 د.ج (50 مليون سنتيم)</td>
                        <td className="py-2.5 font-bold text-emerald-700">0 د.ج (ملغاة)</td>
                        <td className="py-2.5 font-bold text-stone-900">500,000 د.ج</td>
                        <td className="py-2.5 text-emerald-800 font-sans font-bold">سحب يدوي لبريدي موب دون اقتطاع ضريبي</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-stone-900">2,000,000 د.ج (200 مليون سنتيم)</td>
                        <td className="py-2.5 font-bold text-emerald-700">0 د.ج (ملغاة)</td>
                        <td className="py-2.5 font-bold text-stone-900">2,000,000 د.ج</td>
                        <td className="py-2.5 text-emerald-800 font-sans font-bold">سحب يدوي لبريدي موب دون اقتطاع ضريبي</td>
                      </tr>
                      <tr className="bg-emerald-50/60 font-bold">
                        <td className="py-2.5 text-emerald-950 font-black">5,000,000 د.ج (500 مليون - السقف السنوي)</td>
                        <td className="py-2.5 text-emerald-800 font-black">0 د.ج من المنصة</td>
                        <td className="py-2.5 text-emerald-950 font-black">5,000,000 د.ج</td>
                        <td className="py-2.5 text-emerald-900 font-sans font-black">إلغاء كامل للاقتطاع الضريبي المباشر</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Printable G50 Declaration Slip */}
                <div className="p-4 bg-white rounded-xl border border-stone-300 space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-stone-900">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-emerald-700" />
                      <span>جدول التصريح الجبائي السنوي المبسط (G50 - Auto-Entrepreneur):</span>
                    </span>
                    <span className="text-[10px] text-stone-500 font-mono">DGI Form G50 DZ</span>
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    يتم تقديم هذا التصريح مرة واحدة في السنة لمفتشية الضرائب التابع لها مقر إقامتك، مع إرفاق كشف حسابك البريدي. لا تحتاج لمحاسب ولا لدفاتر محاسبية معقدة.
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="text-[11px] text-stone-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>الأناقة · منظومة التطبيق الواقعي لبريدي موب والمقاول الذاتي 🇩🇿</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-stone-900 text-white hover:bg-stone-800 rounded-xl text-xs font-black transition-colors"
            >
              إغلاق الجناح
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
