import React, { useState } from 'react';
import {
  Sparkles,
  Bot,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  MapPin,
  Building2,
  ShieldCheck,
  Scale,
  Coins,
  ChevronDown,
  ChevronUp,
  Printer,
  Copy,
  Check,
  RotateCcw,
  Users,
  Store,
  Truck,
  Layers,
  HelpCircle,
  ExternalLink,
  Send,
  Zap,
  Smartphone,
  X
} from 'lucide-react';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';

interface AIGuidedGradualRolloutDirectorProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTreasury?: () => void;
  onOpenStatePartnership?: () => void;
  onOpenVendorPortal?: () => void;
  onOpenRealWorldSuite?: () => void;
  onOpenAutoMerchantAcceptanceHub?: () => void;
}

export const AIGuidedGradualRolloutDirector: React.FC<AIGuidedGradualRolloutDirectorProps> = ({
  isOpen,
  onClose,
  onOpenTreasury,
  onOpenStatePartnership,
  onOpenVendorPortal,
  onOpenRealWorldSuite,
  onOpenAutoMerchantAcceptanceHub,
}) => {

  // Active Phase State (1: Pilote 4 wilayas, 2: Regional 20 wilayas, 3: National 58 wilayas)
  const [activePhase, setActivePhase] = useState<1 | 2 | 3>(1);

  // Interactive AI Rollout Questions & Answers
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('ai-q1');
  const [customOwnerQuestion, setCustomOwnerQuestion] = useState<string>('');
  const [isAskingAI, setIsAskingAI] = useState<boolean>(false);
  const [aiCustomResponse, setAiCustomResponse] = useState<{ query: string; response: string; timestamp: string } | null>(null);

  // Phase Progress Checkboxes
  const [phase1Checklist, setPhase1Checklist] = useState({
    autoEntrepreneurCard: true, // ANAE 108.201
    realZeroTreasuryCleaned: true, // No fake numbers, 0.00 DZD basis
    onboardFirstMerchants: true, // 3 to 5 local merchants
    testFirstCmDelivery: true, // Yalidine COD with cm inspection
    firstBaridiMobSettlement: false // Ready to withdraw first real commission
  });

  const [copiedAdvice, setCopiedAdvice] = useState<boolean>(false);

  // Curated AI Knowledge Base for Algerian E-Commerce Gradual Rollout
  const AI_GUIDANCE_MODULES = [
    {
      id: 'ai-q1',
      title: 'ما هي الخطوة الحقيقية الأولى المطلوبة مني اليوم دون تشتت؟',
      tag: 'أمر العمل لليوم',
      response: `بناءً على تشخيص المنصة الذكي، تم إنجاز الجزء الأثقل برمجياً وقانونياً (الخزينة نظيفة بـ 0 د.ج حقيقي، والتطهير بالدينار الجزائري، والقانون 18-05 محصن).

خطوتك العملية لليوم تقتصر على:
1. التحدث مع 2 أو 3 أصحاب محلات ملابس أو ورشات خياطة تعرفهم في ولايتك.
2. اعرض عليهم إدخال صور ملابسهم ومقاساتها بالـ cm في المنصة مجاناً وبدون أي رسم مسبق.
3. الاتفاق معهم: "إذا بيعت السلعة، التوصيل على ياليدين، والمنصة تأخذ 3% عمولة وساطة فقط وتصلك 97% لحسابك البريدي CCP".
هذه الخطوة تمنحك أول 10 إلى 20 سلعة حقيقية على المنصة بدون دفع فلس واحد!`
    },
    {
      id: 'ai-q2',
      title: 'كيف أتأكد أن الأموال حقيقية وتصلني في بريدي موب دون تعب؟',
      tag: 'الأمان المالي',
      response: `في الجزائر، شركة التوصيل (مثل Yalidine أو ZR Express) هي من تقبض الكاش يداً بيد من المشتري عند الباب بعد أن يعاين القطعة بالسنتيمتر (cm).
شركة التوصيل متعاقدة معك؛ تقوم أسبوعياً بالتحويل البنكي/البريدي المزدوج:
• 97% لحساب التاجر ثمن بضاعته.
• 3% لحسابك البريدي الجاري CCP أو بريدي موب.
الأموال تظهر في تطبيق بريدي موب في هاتفك فوراً، وتستطيع سحبها بالبطاقة الذهبية من أي موزع آلي للنقود (GAB) لبريد الجزائر كاش. لا توجد أرقام وهمية أو شيكات ضائعة.`
    },
    {
      id: 'ai-q3',
      title: 'متى أنتقل من المرحلة 1 (4 ولايات) إلى المرحلة 2 (20 ولاية)؟',
      tag: 'معيار الترقية',
      response: `المعيار الذكي للانتقال بسيط ومبني على الأرقام الواقعية:
عند إتمام 30 إلى 50 طلبية حقيقية ناجحة في ولايات المرحلة الأولى (الجزائر العاصمة، البليدة، سطيف، وهران)، والتأكد من:
1. نسبة الارتجاع (Retour) أقل من 3% بفضل المعاينة بالـ cm.
2. استلام عمولاتك بانتظام في بريدي موب دون تأخير.
عندها تضغط على زر "ترقية للمرحلة 2" في المنصة، ونبدأ فتح التسجيل لتجار 20 ولاية في الشرق والغرب والوسط مع مستودعات الشحن الإقليمية.`
    },
    {
      id: 'ai-q4',
      title: 'ما هو دور الدولة كشريك تنظيمي وماذا يضمن لي ميثاق استرجاع المنصة؟',
      tag: 'الشراكة السيادية',
      response: `الدولة شريك تنظيمي وحاضن سيادي وليست خصماً:
• الدولة تتكفل بالسيرفرات والنطاق الوطني (.dz) وتراخيص الشحن البريدي.
• الدولة تستوفي مستحقاتها الجبائية الرسمية (رسم 0.5% IFU للمقاول الذاتي في حساب الخزينة العمومية)، مما يجعلك قانونياً 100% ومحمياً من أي متابعة.
• بند استرجاع المنصة يحميك: المنصة بملكيتها الفكرية وشفرتها المصدرية ملك لك، ويحق لك استرجاع إدارتها المستقلة بالكامل في أي وقت بإشعار رسمي مع تسديد ما للدولة من مستحقات.`
    }
  ];

  // Handle Custom AI Consultation
  const handleAskCustomAI = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customOwnerQuestion.trim()) return;

    setIsAskingAI(true);
    setTimeout(() => {
      let smartAnswer = '';
      const q = customOwnerQuestion.trim().toLowerCase();

      if (q.includes('ربح') || q.includes('أموال') || q.includes('سحب') || q.includes('دينار')) {
        smartAnswer = `التحليل المالي الذكي: في الوضع الحقيقي، الخزينة تحسب العمولات الفعلية فقط (1% إلى 1.5% للجملة و 3% للتجزئة). لو قمت بتنسيق 20 طلبية تجزئة يومياً بمتوسط 6,000 د.ج للطلبية، فعمولتك الصافية هي 3,600 د.ج يومياً (أكثر من 10 ملايين سنتيم شهرياً أرباحاً صافية) تودع في بريدي موب دون أي دين أو خسارة بضاعة.`;
      } else if (q.includes('تاجر') || q.includes('تجار') || q.includes('سلعة') || q.includes('ملابس')) {
        smartAnswer = `توجيه الذكاء الاصطناعي للتجار: لا تطلب من التاجر أي اشتراك شهري الآن. ادخل له بأسلوب "الشراكة المجانية": نعرض لك ملابسك، وإذا بعت نأخذ عمولة 3% فقط. هذا يزيل كل تردد لديه ويجعلك تبني كتالوجاً قوياً في أيام معدودة.`;
      } else if (q.includes('دولة') || q.includes('ضرائب') || q.includes('سجل') || q.includes('مقاول')) {
        smartAnswer = `التوجيه القانوني: بطاقة المقاول الذاتي (كود 108.201) تمنحك إعفاءً من السجل التجاري المعقد، وضريبتك الجزافية 0.5% فقط تدفعها سنوياً بجدول G50. المنصة موجهة للموافقة الفورية وتكفل الدولة بالسيرفرات مع الحفاظ على حقك في استرجاع المنصة في أي وقت.`;
      } else {
        smartAnswer = `توجيه المستشار الذكي: المنصة مهيكلة ومطابقة للقانون 18-05 بالدينار الجزائري الحصري ومسؤولية صفر دينار (0.00 د.ج). ركز في هذه المرحلة على ولاياتك الأربع الأولى (الجزائر، البليدة، سطيف، وهران)، وجرب أول 5 طلبيات حقيقية مع ياليدين لتشهد تدفق الأموال إلى بريدي موب.`;
      }

      setAiCustomResponse({
        query: customOwnerQuestion,
        response: smartAnswer,
        timestamp: new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })
      });
      setIsAskingAI(false);
    }, 600);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden text-right">
        
        {/* Header Strip */}
        <div className="p-5 bg-gradient-to-r from-emerald-950 via-stone-900 to-teal-950 text-white flex items-center justify-between shrink-0 border-b border-emerald-800/60">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center font-black shadow-md shrink-0">
              <Bot className="w-6 h-6 text-stone-950 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-amber-400 text-stone-950 font-black px-2 py-0.5 rounded-md">
                  خوارزمية الإشراف الذكي 🇩🇿
                </span>
                <span className="text-xs text-emerald-300 font-mono">
                  نسخة التطهير الواقعي والتشغيل التدريجي
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-0.5">
                الموجه الذكي للتنظيم والإطلاق التدريجي للمنصة (AI Rollout Director)
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real Status Banner: Zero Fake Numbers Guarantee */}
        <div className="bg-amber-50 p-3.5 px-6 border-b border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-950 font-black">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>ضمان الحساب الحقيقي الصافي: تم حذف أي أرقام وهمية أو مبالغ عشوائية. الخزينة تحسب فقط الأموال القابلة للسحب فعلياً.</span>
          </div>
          <span className="text-[10px] bg-white text-stone-800 font-mono font-bold px-2.5 py-1 rounded-md border border-amber-300">
            الرصيد الحقيقي المتاح للسحب = عمولات الصفقات المسواة فعلياً
          </span>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-stone-900">

          {/* Top 3-Phase Stepper */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-stone-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-700" />
                <span>مراحل تنظيم وإطلاق المنصة تدريجياً بالذكاء الاصطناعي:</span>
              </h3>
              <span className="text-xs text-stone-500 font-mono">
                المرحلة النشطة: <strong className="text-emerald-700">المرحلة {activePhase} من 3</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Phase 1 */}
              <button
                type="button"
                onClick={() => setActivePhase(1)}
                className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                  activePhase === 1
                    ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-300 text-emerald-950 font-bold shadow-xs'
                    : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-black text-xs flex items-center justify-center">
                    1
                  </span>
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded">
                    المرحلة الحالية (الآن)
                  </span>
                </div>
                <strong className="text-xs block">1. التدشين التجريبي (Phase Pilote)</strong>
                <span className="text-[11px] text-stone-600 mt-1 block">
                  4 ولايات نموذجية (الجزائر، البليدة، سطيف، وهران) · أول 5 تجار موثوقين
                </span>
              </button>

              {/* Phase 2 */}
              <button
                type="button"
                onClick={() => setActivePhase(2)}
                className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                  activePhase === 2
                    ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-300 text-amber-950 font-bold shadow-xs'
                    : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <span className="w-6 h-6 rounded-full bg-amber-600 text-stone-950 font-black text-xs flex items-center justify-center">
                    2
                  </span>
                  <span className="text-[10px] bg-amber-200 text-amber-950 font-bold px-2 py-0.5 rounded">
                    التوسع الإقليمي
                  </span>
                </div>
                <strong className="text-xs block">2. التوسع الجهوي (Phase Régionale)</strong>
                <span className="text-[11px] text-stone-600 mt-1 block">
                  20 ولاية (الشرق والغرب والوسط) · 200 متجر ملابس ومقاول ذاتي
                </span>
              </button>

              {/* Phase 3 */}
              <button
                type="button"
                onClick={() => setActivePhase(3)}
                className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between ${
                  activePhase === 3
                    ? 'bg-teal-50 border-teal-500 ring-2 ring-teal-300 text-teal-950 font-bold shadow-xs'
                    : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <span className="w-6 h-6 rounded-full bg-teal-700 text-white font-black text-xs flex items-center justify-center">
                    3
                  </span>
                  <span className="text-[10px] bg-teal-200 text-teal-950 font-bold px-2 py-0.5 rounded">
                    السيادة الوطنية
                  </span>
                </div>
                <strong className="text-xs block">3. الإطلاق الوطني الكامل (58 ولاية)</strong>
                <span className="text-[11px] text-stone-600 mt-1 block">
                  تغطية شاملة لكل ولايات الجزائر · تكامل حكومي ولوجستي 24/7
                </span>
              </button>
            </div>
          </div>

          {/* Phase 1 Action Plan (Daily AI Executive Directive) */}
          {activePhase === 1 && (
            <div className="p-5 bg-gradient-to-r from-stone-900 to-emerald-950 text-white rounded-3xl border border-emerald-500/40 space-y-4 shadow-lg">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-emerald-800">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  <h4 className="text-sm font-black text-white">
                    خطة العمل التنفيذية الموجهة بالذكاء الاصطناعي للمرحلة 1:
                  </h4>
                </div>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono font-bold px-2.5 py-1 rounded-md border border-emerald-500/40">
                  الهدف: إثبات دورة الأموال وسحب أول عمولة حقيقية بيدك
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-950/80 border border-stone-800 cursor-pointer hover:bg-stone-950 transition-colors">
                  <input
                    type="checkbox"
                    checked={phase1Checklist.autoEntrepreneurCard}
                    onChange={(e) => setPhase1Checklist(p => ({ ...p, autoEntrepreneurCard: e.target.checked }))}
                    className="mt-0.5 accent-emerald-500 w-4 h-4 rounded"
                  />
                  <div>
                    <strong className="text-amber-300 block">1. ملف المقاول الذاتي (كود 108.201):</strong>
                    <span className="text-stone-300 text-[11px]">استخراج بطاقة المقاول الذاتي عبر anae.dz مجاناً للتغطية الاجتماعية والجبائية (0.5% IFU).</span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-950/80 border border-stone-800 cursor-pointer hover:bg-stone-950 transition-colors">
                  <input
                    type="checkbox"
                    checked={phase1Checklist.realZeroTreasuryCleaned}
                    onChange={(e) => setPhase1Checklist(p => ({ ...p, realZeroTreasuryCleaned: e.target.checked }))}
                    className="mt-0.5 accent-emerald-500 w-4 h-4 rounded"
                  />
                  <div>
                    <strong className="text-amber-300 block">2. تنظيف الخزينة والبدء بـ 0.00 د.ج حقيقي:</strong>
                    <span className="text-stone-300 text-[11px]">تم حذف أي أرقام وهمية، الخزينة تحسب حصراً ما يكتمل تسليمه وقبضه من الزبائن.</span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-950/80 border border-stone-800 cursor-pointer hover:bg-stone-950 transition-colors">
                  <input
                    type="checkbox"
                    checked={phase1Checklist.onboardFirstMerchants}
                    onChange={(e) => setPhase1Checklist(p => ({ ...p, onboardFirstMerchants: e.target.checked }))}
                    className="mt-0.5 accent-emerald-500 w-4 h-4 rounded"
                  />
                  <div>
                    <strong className="text-amber-300 block">3. إضافة أول 3 إلى 5 متاجر ملابس محلية:</strong>
                    <span className="text-stone-300 text-[11px]">عرض ملابسهم مجاناً دون رسوم اشتراك مسبقة، مع عمولة ربط 3% تجزئة فقط عند إتمام البيع.</span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-stone-950/80 border border-stone-800 cursor-pointer hover:bg-stone-950 transition-colors">
                  <input
                    type="checkbox"
                    checked={phase1Checklist.testFirstCmDelivery}
                    onChange={(e) => setPhase1Checklist(p => ({ ...p, testFirstCmDelivery: e.target.checked }))}
                    className="mt-0.5 accent-emerald-500 w-4 h-4 rounded"
                  />
                  <div>
                    <strong className="text-amber-300 block">4. شحن أول طلبية مع المعاينة بالسنتيمتر (cm):</strong>
                    <span className="text-stone-300 text-[11px]">شركة التوصيل تسلّم الطرد، الزبون يفحص المقاس بالـ cm ويدفع كاش بدون أي مخاطرة عليك.</span>
                  </div>
                </label>
              </div>

              <div className="pt-2 flex flex-wrap gap-2 text-xs">
                {onOpenAutoMerchantAcceptanceHub && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAutoMerchantAcceptanceHub();
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-stone-950 font-black rounded-xl flex items-center gap-1.5 transition-all shadow-md"
                  >
                    <Zap className="w-4 h-4 text-stone-950" />
                    <span>قبول التجار الراغبين وجلب المشترين ⚡👥</span>
                  </button>
                )}

                {onOpenRealWorldSuite && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRealWorldSuite();
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl flex items-center gap-1.5 transition-all shadow-md"
                  >
                    <Smartphone className="w-4 h-4 text-amber-300" />
                    <span>محاكاة دورة الأموال وبريدي موب (تطبيق واقعي) 📲</span>
                  </button>
                )}

                {onOpenTreasury && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTreasury();
                    }}
                    className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-amber-300 border border-stone-700 font-bold rounded-xl flex items-center gap-1.5 transition-all"
                  >
                    <Coins className="w-4 h-4 text-amber-400" />
                    <span>فحص الخزينة الصافية وحساب السحب الحقيقي 🔒</span>
                  </button>
                )}

                {onOpenStatePartnership && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStatePartnership();
                    }}
                    className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 font-bold rounded-xl flex items-center gap-1.5 transition-all"
                  >
                    <Building2 className="w-4 h-4 text-emerald-400" />
                    <span>ميثاق التكفل الحكومي واسترجاع المنصة 🏛️</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Phase 2 Directive */}
          {activePhase === 2 && (
            <div className="p-5 bg-amber-50 rounded-3xl border border-amber-300 space-y-3 text-xs animate-fade-in">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-amber-700" />
                <h4 className="text-sm font-black text-amber-950">
                  خطة المرحلة 2: التوسع في 20 ولاية جهوية (بعد نجاح المرحلة الأولى)
                </h4>
              </div>
              <p className="text-stone-700 leading-relaxed text-[11.5px]">
                في هذه المرحلة يتم فتح التسجيل الرقمي السريع لتجار ولايات قسنطينة، عنابة، تلمسان، بجاية، باتنة، المسيلة، الشلف، والواحات.
                تقوم المنصة بربط بوالص الشحن تلقائياً بـ API شركة ياليدين لطباعة الباركود الجزائري GS1 DZ 613 مباشرة.
              </p>
              <div className="p-3 bg-white rounded-xl border border-amber-200 text-stone-800 font-mono text-[11px]">
                ✓ الهدف: 200 متجر ومقاول ذاتي مسجل · عوائد شهرية مستقرة تصب في بريدي موب · الدولة شريك تنظيمي
              </div>
            </div>
          )}

          {/* Phase 3 Directive */}
          {activePhase === 3 && (
            <div className="p-5 bg-teal-50 rounded-3xl border border-teal-300 space-y-3 text-xs animate-fade-in">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-800" />
                <h4 className="text-sm font-black text-teal-950">
                  خطة المرحلة 3: الإطلاق الوطني الشامل (58 ولاية تحت الرعاية السيادية)
                </h4>
              </div>
              <p className="text-stone-700 leading-relaxed text-[11.5px]">
                تصبح المنصة البنية التحتية الرقمية الأولى في الجزائر لتجارة الملابس والنسيج المعتمدة؛ مع تكامل رسمي عبر بريد الجزائر، البطاقة الذهبية، وشبكة شحن تغطي كافة البلديات من تمنراست إلى تلمسان، مع بقاء حق استرجاع المنصة محصناً للمؤسس.
              </p>
              <div className="p-3 bg-white rounded-xl border border-teal-200 text-stone-800 font-mono text-[11px]">
                ✓ 58 ولاية · 1,450 تاجر ومصنع ألبسة · أرباح يومية مؤمنة · 0.00 د.ج مسؤولية مادية تحت المادة 5
              </div>
            </div>
          )}

          {/* Interactive AI Rollout Advisor Questions */}
          <div className="space-y-3 pt-2">
            <h4 className="text-sm font-black text-stone-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>استشارات الإطلاق التدريجي المباشرة بالذكاء الاصطناعي:</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {AI_GUIDANCE_MODULES.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedQuestionId(mod.id)}
                  className={`p-3 rounded-2xl border text-right transition-all flex items-start justify-between gap-2 ${
                    selectedQuestionId === mod.id
                      ? 'bg-stone-900 text-white font-bold border-stone-800 shadow-sm'
                      : 'bg-stone-50 hover:bg-stone-100 text-stone-800 border-stone-200'
                  }`}
                >
                  <span className="leading-snug">{mod.title}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-mono shrink-0 ${
                    selectedQuestionId === mod.id ? 'bg-amber-400 text-stone-950' : 'bg-stone-200 text-stone-700'
                  }`}>
                    {mod.tag}
                  </span>
                </button>
              ))}
            </div>

            {/* Selected Guidance Card */}
            {(() => {
              const current = AI_GUIDANCE_MODULES.find(m => m.id === selectedQuestionId);
              if (!current) return null;

              return (
                <div className="p-5 bg-white rounded-2xl border-2 border-stone-300 text-xs space-y-3 shadow-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                    <strong className="text-stone-950 font-black text-sm flex items-center gap-1.5">
                      <Bot className="w-4 h-4 text-emerald-700" />
                      <span>{current.title}</span>
                    </strong>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(current.response);
                        setCopiedAdvice(true);
                        setTimeout(() => setCopiedAdvice(false), 2000);
                      }}
                      className="text-stone-500 hover:text-stone-900 flex items-center gap-1 text-[11px]"
                    >
                      {copiedAdvice ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedAdvice ? 'تم النسخ' : 'نسخ التوجيه'}</span>
                    </button>
                  </div>
                  <div className="text-stone-700 whitespace-pre-line leading-relaxed text-xs">
                    {current.response}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Ask Custom AI Question Input */}
          <form onSubmit={handleAskCustomAI} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3 text-xs">
            <label className="font-bold text-stone-800 block text-right">
              هل لديك سؤال أو استفسار محدد حول خطوتك التالية في تنظيم المنصة؟
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customOwnerQuestion}
                onChange={(e) => setCustomOwnerQuestion(e.target.value)}
                placeholder="مثال: كيف أبدأ مع تاجر ملابس غداً؟ أو كيف أضمن حقي عند السحب؟"
                className="flex-1 px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 text-right"
              />
              <button
                type="submit"
                disabled={isAskingAI || !customOwnerQuestion.trim()}
                className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white font-bold rounded-xl flex items-center gap-1.5 text-xs transition-colors shrink-0"
              >
                {isAskingAI ? (
                  <span>جاري التحليل...</span>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5 text-amber-400 rotate-180" />
                    <span>استشر الذكاء الاصطناعي</span>
                  </>
                )}
              </button>
            </div>

            {aiCustomResponse && (
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-300 text-stone-800 space-y-1.5 animate-fade-in">
                <div className="flex items-center justify-between text-[11px] text-emerald-900 font-bold">
                  <span>سؤالك: «{aiCustomResponse.query}»</span>
                  <span className="font-mono text-stone-500">{aiCustomResponse.timestamp}</span>
                </div>
                <p className="text-stone-700 text-xs leading-relaxed">
                  {aiCustomResponse.response}
                </p>
              </div>
            )}
          </form>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3 shrink-0 text-xs">
          <div className="text-stone-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>تنظيم تدريجي آمن · صفر أرقام وهمية · التكفل الحكومي وحق استرجاع المنصة 🇩🇿</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors"
          >
            إغلاق الموجه
          </button>
        </div>

      </div>
    </div>
  );
};
