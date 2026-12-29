import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Scale, 
  Cpu, 
  Boxes, 
  FileCheck2, 
  AlertCircle, 
  CheckCircle2, 
  Copy, 
  Check, 
  Printer, 
  ExternalLink, 
  Layers, 
  Code2, 
  Eye, 
  Lock, 
  Sparkles,
  Store,
  ShoppingBag,
  Award,
  FileText
} from 'lucide-react';

interface PlatformNeutralityCharterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLawModal?: () => void;
  onOpenMerchantCensus?: () => void;
}

export const PlatformNeutralityCharterModal: React.FC<PlatformNeutralityCharterModalProps> = ({
  isOpen,
  onClose,
  onOpenLawModal,
  onOpenMerchantCensus
}) => {
  const [copiedPledge, setCopiedPledge] = useState(false);
  const [activeTab, setActiveTab] = useState<'manifesto' | 'pillars' | 'legal-basis' | 'certificate'>('manifesto');

  if (!isOpen) return null;

  const handleCopyPledge = () => {
    const text = `[إقرار رسمي إلكتروني بميثاق حياد المنصة والوساطة البرمجية الصرفة - الأناقة 2026]
1. المنصة وسيط برمجي وتقني محايد 100%، لا تبيع ولا تشتري أي سلعة لحسابها.
2. لا تملك المنصة ولا مؤسسها أي مخزون أو مستودع أو بضاعة على الإطلاق.
3. مسؤولية المنصة تنحصر حصراً في: الهندسة البرمجية، الخوارزميات، الشفافية، والتكاملات التقنية.
4. البضائع المعروضة ملك خالص للتجار والورشات المستقلة المعتمدة عبر الـ 58 ولاية.
5. مطابق لأحكام القانون الجزائري 18-05 للتجارة الإلكترونية وحماية المستهلك.
المؤسس ومهندس المنظومة: إدارة المنصة المعتمدة`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedPledge(true);
      setTimeout(() => setCopiedPledge(false), 3000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right" dir="rtl">
      <div 
        className="relative bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header Strip with Sovereign Emblem */}
        <div className="bg-gradient-to-l from-stone-900 via-stone-850 to-blue-950 text-white p-5 sm:p-6 shrink-0 border-b border-stone-800">
          <div className="flex items-center justify-between gap-4">
            
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg font-black text-xl shrink-0">
                <Scale className="w-6 h-6 text-stone-900" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    ميثاق حياد المنصة والوساطة البرمجية الصرفة
                  </h2>
                  <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded-full font-bold">
                    قانون 18-05 🇩🇿
                  </span>
                </div>
                <p className="text-xs text-stone-300 mt-1">
                  إعلان رسمي ملزم: <strong className="text-amber-300">المنصة لا تبيع ولا تشتري · لا نملك مخزوناً ولا سلعة</strong>، بل مسؤولة برمجيات وشفافية وتكاملات.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white transition-colors"
              aria-label="إغلاق النافذة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Pillars Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-white/10 text-xs">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">حجم المخزون التجاري</span>
              <strong className="text-rose-400 font-mono text-sm sm:text-base">صفر (0) مخزون</strong>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">نشاط البيع والشراء</span>
              <strong className="text-amber-300 font-mono text-sm sm:text-base">لا نبيع ولا نشتري</strong>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">طبيعة المسؤولية</span>
              <strong className="text-emerald-300 text-sm sm:text-base font-bold">برمجيات وتكاملات</strong>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">ملكية السلع المعروضة</span>
              <strong className="text-white text-sm sm:text-base font-bold">1,450 تاجر مستقل</strong>
            </div>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveTab('manifesto')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'manifesto'
                  ? 'bg-amber-400 text-stone-950 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>إعلان وبند الحياد الصريح</span>
            </button>

            <button
              onClick={() => setActiveTab('pillars')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'pillars'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Boxes className="w-3.5 h-3.5 text-blue-500" />
              <span>الركائز الأربع للحياد</span>
            </button>

            <button
              onClick={() => setActiveTab('legal-basis')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'legal-basis'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Scale className="w-3.5 h-3.5 text-emerald-500" />
              <span>التكييف وفق القانون 18-05</span>
            </button>

            <button
              onClick={() => setActiveTab('certificate')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'certificate'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-purple-500" />
              <span>شهادة التوثيق والتوقيع</span>
            </button>
          </div>

        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50">

          {/* TAB 1: Manifesto (الإعلان الصريح) */}
          {activeTab === 'manifesto' && (
            <div className="space-y-5">
              
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-6">
                
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200">
                  <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-amber-900" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-amber-950">
                      إقرار رسمي صادر عن إدارة المنصة والمؤسس البرمجي
                    </h3>
                    <p className="text-xs text-amber-800 mt-0.5">
                      "المنصة وسيط تكنولوجي وبرمجي مستقل تماماً. لا نبيع ولا نشتري، ولا نملك أي مخزون أو سلعة واحدة، ومسؤوليتنا محصورة في توفير الشفافية، البرمجيات، والتكاملات التقنية."
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  
                  {/* Scope: What WE DO NOT DO */}
                  <div className="p-5 rounded-2xl bg-rose-50/60 border border-rose-200 space-y-3">
                    <div className="flex items-center gap-2 text-rose-900 font-black text-sm">
                      <span className="w-6 h-6 rounded-lg bg-rose-200 text-rose-800 flex items-center justify-center text-xs">✕</span>
                      <span>ما لا تفعله المنصة قطعا (نفي قاطع):</span>
                    </div>
                    <ul className="space-y-2 text-rose-950 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <span className="text-rose-500 font-black">•</span>
                        <span><strong>لا نملك مخزوناً:</strong> لا تملك المنصة أي مستودعات، مخازن، أو سلع مادية في أي ولاية.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-rose-500 font-black">•</span>
                        <span><strong>لا نبيع ولا نشتري:</strong> لا نشتري السلع لإعادة بيعها، ولا ننافس أي تاجر أو حرفي وطني.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-rose-500 font-black">•</span>
                        <span><strong>لا نحدد هوامش ربح تجارية:</strong> التاجر يسعّر سلعته بكامل حريته التنافسية.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-rose-500 font-black">•</span>
                        <span><strong>لا نتحمل أي ضرر سلعي:</strong> المنصة لا تدفع تعويضات تجارية؛ الضرر يُجبر مباشرة بين البائع والمشتري.</span>
                      </li>
                    </ul>
                  </div>

                  {/* Scope: What WE ARE RESPONSIBLE FOR */}
                  <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                    <div className="flex items-center gap-2 text-emerald-900 font-black text-sm">
                      <span className="w-6 h-6 rounded-lg bg-emerald-200 text-emerald-800 flex items-center justify-center text-xs">✓</span>
                      <span>ما نحن مسؤولون عنه 100% (نطاق العمل البرمجي):</span>
                    </div>
                    <ul className="space-y-2 text-emerald-950 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-500 font-black">•</span>
                        <span><strong>الهندسة البرمجية:</strong> تصميم وتطوير المنصة، الخوادم السحابية، وقواعد البيانات الآمنة.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-500 font-black">•</span>
                        <span><strong>الشفافية المطلقة:</strong> إظهار الأسعار بالدينار الجزائري، وحساب نسبة العمولة المعتمدة (1% جملة، 2.5% تجزئة).</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-500 font-black">•</span>
                        <span><strong>التكاملات التقنية:</strong> الربط الآلي مع بريدي موب (CCP)، أسطول الشحن لـ 58 ولاية، وخرائط Google.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-emerald-500 font-black">•</span>
                        <span><strong>التحكيم الرياضي بالأطر العلمية:</strong> معايرة مقاسات السنتيمتر (cm)، وكثافة النسيج (GSM).</span>
                      </li>
                    </ul>
                  </div>

                </div>

                {/* Quick actions strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200 text-xs">
                  <div className="flex items-center gap-2 text-stone-500">
                    <Cpu className="w-4 h-4 text-stone-700" />
                    <span>المنصة منصة برمجيات ووساطة معلوماتية فقط وليست طرفاً في عقد البيع والشراء.</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyPledge}
                      className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold flex items-center gap-1.5 transition-all"
                    >
                      {copiedPledge ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedPledge ? 'تم نسخ الإقرار' : 'نسخ نص الإقرار'}</span>
                    </button>

                    <button
                      onClick={handlePrint}
                      className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold flex items-center gap-1.5 transition-all"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>طباعة الميثاق</span>
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: Pillars (الركائز الأربع للحياد) */}
          {activeTab === 'pillars' && (
            <div className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Pillar 1 */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-black text-sm">
                    1
                  </div>
                  <h4 className="font-black text-sm text-stone-900">انعدام المخزون التجاري (Zero Inventory)</h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    لا تشتري المنصة ولا تستورد ولا تخزن أي قميص، سروال، أو بدلة. السلع المعروضة متواجدة فعلياً في محلات وورشات الخياطة المنتشرة في الجزائر (الجزائر العاصمة، وهران، سطيف، تلمسان، قسنطينة وكامل الولايات).
                  </p>
                  <div className="text-[11px] font-bold text-amber-800 bg-amber-50 p-2 rounded-lg">
                    النتيجة: زوال أي تضارب مصالح بين المنصة والتجار.
                  </div>
                </div>

                {/* Pillar 2 */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center font-black text-sm">
                    2
                  </div>
                  <h4 className="font-black text-sm text-stone-900">مسؤولية البرمجيات والشفافية (Software Purity)</h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    مسؤولية المنصة تنحصر في برمجة وتطوير الأنظمة، حماية بيانات المستخدمين بالأمر الرئاسي 03-05، توفير فلترة الأسعار الصادقة، ومنع أي تلاعب أو تدليس في أوزان النسيج ومقاسات السنتيمتر.
                  </p>
                  <div className="text-[11px] font-bold text-blue-800 bg-blue-50 p-2 rounded-lg">
                    النتيجة: خوارزميات محايدة لا تفضّل تاجراً على آخر إلا بالجودة والامتثال.
                  </div>
                </div>

                {/* Pillar 3 */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-black text-sm">
                    3
                  </div>
                  <h4 className="font-black text-sm text-stone-900">التكاملات البنكية واللوجستية (Seamless Integrations)</h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    المنصة ليست بنكاً ولا شركة نقل، بل توفر واجهات برمجة التطبيقات (APIs) للتحقق الفوري من إشعارات بريدي موب وربط أرقام الحسابات الجارية (CCP) وأسطول التوصيل الوطني إلى باب المشتري.
                  </p>
                  <div className="text-[11px] font-bold text-emerald-800 bg-emerald-50 p-2 rounded-lg">
                    النتيجة: تدفق الأموال والبضائع مباشرة بين الأطراف دون احتجاز.
                  </div>
                </div>

                {/* Pillar 4 */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center font-black text-sm">
                    4
                  </div>
                  <h4 className="font-black text-sm text-stone-900">استقلال عقد البيع وحق المعاينة (Direct Deal)</h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    عقد الشراء يبرم مباشرة بين التاجر المستقل والمشتري. للمشتري حق فتح الطرد وفحص المقاس والخياطة حضورياً بموجب محضر المعاينة الثنائية الموحد قبل دفع المستحقات، مما يحمي الطرفين تماماً.
                  </p>
                  <div className="text-[11px] font-bold text-purple-800 bg-purple-50 p-2 rounded-lg">
                    النتيجة: حماية المستهلك الجزائري وضمان مطابقة السنتيمتر.
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: Legal Basis (التكييف وفق القانون 18-05) */}
          {activeTab === 'legal-basis' && (
            <div className="space-y-4">
              
              <div className="bg-white rounded-2xl p-6 border border-stone-200 space-y-4 text-xs leading-relaxed text-stone-800">
                <div className="flex items-center gap-2 pb-3 border-b border-stone-200 text-sm font-black text-stone-950">
                  <Scale className="w-5 h-5 text-emerald-700" />
                  <span>السند التشريعي في القانون الجزائري رقم 18-05 المتعلق بالتجارة الإلكترونية:</span>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                    <strong className="text-stone-900 block font-bold">1. صفة المستضيف والوسيط التقني (المادة 6 و 12):</strong>
                    <p className="text-stone-600">
                      يُعرّف القانون 18-05 الوسيط الإلكتروني بأنه كل شخص طبيعي أو معنوي يوفر وسائل تقنية ومعلوماتية لعرض سلع الغير وتسهيل الاتصال والتعاقد دون أن يكون بائعاً أو مالكاً للمنتوج.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                    <strong className="text-stone-900 block font-bold">2. انعدام المسؤولية العقدية عن عيوب السلعة (المادة 20):</strong>
                    <p className="text-stone-600">
                      يتحمل المورد الإلكتروني (التاجر أو صاحب الورشة) وحده كامل المسؤولية عن مطابقة السلعة للأوصاف المعلنة، جودة القماش، والعيوب الخفية، وتكون المنصة معفاة بقوة القانون من أي تعويض تجاري ناتج عن تقصير البائع.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                    <strong className="text-stone-900 block font-bold">3. حق المعاينة والإرجاع الحضوري (المادة 24):</strong>
                    <p className="text-stone-600">
                      يضمن القانون للمستهلك الجزائري حق فحص المنتج قبل الوفاء بالثمن في عمليات الدفع عند الاستلام، وهو المبدأ التقني الذي تجسده المنصة عبر "محضر المعاينة الثنائية الموحد".
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-[11px] text-stone-500">
                    الجريدة الرسمية للجمهورية الجزائرية الديمقراطية الشعبية · قانون 18-05.
                  </span>

                  {onOpenLawModal && (
                    <button
                      onClick={onOpenLawModal}
                      className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
                    >
                      <span>الاطلاع على نصوص القانون كاملة</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: Certificate of Neutrality (شهادة التوثيق) */}
          {activeTab === 'certificate' && (
            <div className="space-y-4">
              
              <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-300 shadow-sm relative text-center space-y-5">
                <div className="w-16 h-16 rounded-3xl bg-stone-900 text-amber-400 font-black text-2xl flex items-center justify-center mx-auto shadow-md">
                  DZ
                </div>

                <div>
                  <span className="text-[10px] text-stone-500 font-mono tracking-widest block uppercase">REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE</span>
                  <h3 className="text-lg font-black text-stone-950 mt-1">
                    شهادة التوثيق الرسمي لحياد المنصة والوساطة البرمجية الصرفة
                  </h3>
                  <span className="text-xs text-stone-500 font-mono">CODE: DZ-NEUTRALITY-2026-CERTIFIED-LAW1805</span>
                </div>

                <div className="max-w-xl mx-auto p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs text-stone-800 leading-relaxed font-sans text-right space-y-2">
                  <p>
                    يشهد الموقع أدناه، بصفته المؤسس والمهندس البرمجي لإدارة منصة "الأناقة"، بأن:
                  </p>
                  <ul className="space-y-1 pr-3 list-disc text-stone-700">
                    <li>المنصة لا تمارس أي نشاط بيع أو شراء تجاري لحسابها الخاص.</li>
                    <li>المنصة لا تملك أي مخزون، مستودع، أو سلع في أي ولاية جزائرية.</li>
                    <li>دور المنصة ينحصر حصرياً في الهندسة البرمجية، الخوارزميات، والربط التقني المباشر.</li>
                    <li>كل السلع المعروضة مملوكة حصرياً للتجار والورشات المسجلة.</li>
                  </ul>
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-stone-200 text-xs">
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                    <span className="block text-[10px] text-stone-500 font-bold">توقيع المؤسس ومهندس المنظومة</span>
                    <strong className="text-stone-900 text-sm">إدارة المنصة المعتمدة (المؤسس البرمجي)</strong>
                    <span className="block text-[10px] text-emerald-700 font-mono mt-0.5">بريد التوثيق محمي قانونياً (القانون 18-07)</span>
                  </div>

                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                    <span className="block text-[10px] text-stone-500 font-bold">الختم الرقمي والتوافق القانوني</span>
                    <strong className="text-emerald-800 text-sm">مطابق 100% للقانون 18-05</strong>
                    <span className="block text-[10px] text-stone-500 mt-0.5">نطاق العمل: 58 ولاية جزائرية</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={handlePrint}
                    className="px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-black text-xs inline-flex items-center gap-2 shadow-md"
                  >
                    <Printer className="w-4 h-4" />
                    <span>طباعة وثيقة الشهادة الرسمية</span>
                  </button>
                </div>

              </div>

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            <span>المنصة وسيط برمجي محايد · صفر مخزون · لا بيع ولا شراء لحسابنا.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold transition-colors"
            >
              إغلاق النافذة
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
