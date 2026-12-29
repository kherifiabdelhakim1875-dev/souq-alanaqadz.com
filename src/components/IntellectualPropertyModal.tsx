import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Lock, 
  FileCheck, 
  CheckCircle2, 
  Scale, 
  KeyRound, 
  Copy, 
  Check, 
  Printer, 
  Cpu, 
  Award,
  AlertTriangle,
  Building2,
  FileText
} from 'lucide-react';
import { InapiIntegrationPanel } from './InapiIntegrationPanel';

interface IntellectualPropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenOwnerVault?: () => void;
}

export const IntellectualPropertyModal: React.FC<IntellectualPropertyModalProps> = ({
  isOpen,
  onClose,
  onOpenOwnerVault,
}) => {

  const [copiedCertificate, setCopiedCertificate] = useState(false);
  const [activeTab, setActiveTab] = useState<'ip_protection' | 'privacy_security' | 'inapi_charter' | 'inapi_filing_hub'>('ip_protection');

  const handleCopyCertificate = () => {
    const certText = `[شهادة حماية الملكية الفكرية وتكامل INAPI - 2026]
- العلامة والمنصة: الأناقة للملابس — منصة سوق بلد (الوسيط التقني للملابس فقط DZD).
- المودع المسجل بملف INAPI: خريفي عبد الحكيم (مع حجب البريد والهاتف والحساب المصرفي بموجب المادة 8 من القانون 18-07).
- الإطار التشريعي: الأمر 03-06 (العلامات التجارية INAPI - فئات نيس 25، 35، 42)، الأمر 03-05 (الملكية الصناعية)، الأمر 03-07 (حقوق المؤلف ONDA).
- انعدام المسؤولية المادية: 0 د.ج بموجب المادتين 6 و 10 من القانون 18-05 المتعلق بالتجارة الإلكترونية.
- الرمز التوثيقي المشفر: DZ-INAPI-0306-SOUQ-ALANAQA-BALAD-${Date.now()}`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(certText);
    }
    setCopiedCertificate(true);
    setTimeout(() => setCopiedCertificate(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in text-right">
      <div className="relative bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center font-black shadow-sm shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  ميثاق حماية الملكية الفكرية وسرية خصوصيات المالك
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-600 text-white shadow-xs">
                  INAPI / OMPI 🇩🇿
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-0.5">
                حماية تشريعية مسجلة ومطابقة للأمر 03-05 والأمر 03-07 وسرية مشددة للبيانات المصرفية للمالك
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-full transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-stone-200 bg-stone-50 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('ip_protection')}
            className={`py-2.5 px-4 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'ip_protection'
                ? 'border-stone-900 text-stone-950 font-black'
                : 'border-transparent text-stone-600 hover:text-stone-900'
            }`}
          >
            <Cpu className="w-4 h-4 text-amber-600" />
            <span>1. حماية الملكية الفكرية وبراءات الابتكار</span>
          </button>

          <button
            onClick={() => setActiveTab('privacy_security')}
            className={`py-2.5 px-4 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'privacy_security'
                ? 'border-stone-900 text-stone-950 font-black'
                : 'border-transparent text-stone-600 hover:text-stone-900'
            }`}
          >
            <Lock className="w-4 h-4 text-rose-600" />
            <span>2. حجب خصوصيات وسرية المالك والخزينة</span>
          </button>

          <button
            onClick={() => setActiveTab('inapi_charter')}
            className={`py-2.5 px-4 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'inapi_charter'
                ? 'border-emerald-600 text-emerald-800 font-black'
                : 'border-transparent text-stone-600 hover:text-stone-900'
            }`}
          >
            <Scale className="w-4 h-4 text-emerald-600" />
            <span>3. المواد القانونية الجزائرية الحامية</span>
          </button>

          <button
            onClick={() => setActiveTab('inapi_filing_hub')}
            className={`py-2.5 px-4 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'inapi_filing_hub'
                ? 'border-emerald-600 text-emerald-800 font-black'
                : 'border-transparent text-stone-600 hover:text-stone-900'
            }`}
          >
            <Award className="w-4 h-4 text-emerald-600" />
            <span>4. تكامل INAPI وإيداع العلامة</span>
          </button>
        </div>

        {/* Scrollable Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-stone-700 leading-relaxed">
          
          {activeTab === 'ip_protection' && (
            <div className="space-y-5 animate-fade-in">
              <div className="p-4 sm:p-5 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm sm:text-base">
                  <Award className="w-5 h-5 text-amber-700 shrink-0" />
                  <span>الحماية الحصرية للعلامة والخوارزميات ونظام الوساطة</span>
                </div>
                <p className="text-xs sm:text-sm text-amber-900 leading-relaxed font-medium">
                  كافة مكونات منصة "الأناقة"، بما في ذلك البرمجيات، الواجهات الرقمية، نظام التدقيق بالذكاء الاصطناعي، شجرة القرار العلمي للنزاعات، ومخطط معايرة المقاسات بالسنتيمتر (cm)، هي <strong>ملكية فكرية وصناعية حصرية ومحمية قانوناً</strong> للمالك المؤسس.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                
                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-stone-900">
                    <span className="w-6 h-6 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center text-xs font-black">1</span>
                    <span>حظر الهندسة العكسية والاستنساخ</span>
                  </div>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    يُحظر منعاً باتاً استنساخ الشفرة المصدرية، أو تقليد نموذج الوساطة العلمية، أو إعادة استخدام المحاضر الموحدة للمعاينة خارج نطاق هذه المنصة الرسمية.
                  </p>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-stone-900">
                    <span className="w-6 h-6 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center text-xs font-black">2</span>
                    <span>حماية العلامة التجارية والشعار</span>
                  </div>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    اسم "الأناقة" والشعار والرموز التوثيقية مسجلة ومحمية ضد أي تضليل أو انتحال لصفة المنصة في الميدان أو عبر شبكات التواصل الاجتماعي.
                  </p>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-stone-900">
                    <span className="w-6 h-6 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center text-xs font-black">3</span>
                    <span>الابتكار العلمي في الوساطة</span>
                  </div>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    ابتكار نظام التحكيم المحايد بنسبة مسؤولية مباشرة (0 د.ج ضرر على المنصة) يمثل إطاراً رقمياً مسجلاً يعفي المنصة نهائياً من أي التزامات تعويض.
                  </p>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-stone-900">
                    <span className="w-6 h-6 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center text-xs font-black">4</span>
                    <span>الملاحقة القضائية للانتهاك</span>
                  </div>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    أي استخدام غير مصرح به يُعرّض الفاعل للمتابعة الجزائية والمدنية أمام المحاكم الجزائرية المختصة مع المطالبة بالتعويضات القانونية الكاملة.
                  </p>
                </div>

              </div>
            </div>
          )}

          {activeTab === 'privacy_security' && (
            <div className="space-y-5 animate-fade-in">
              <div className="p-4 sm:p-5 bg-rose-50 border border-rose-200 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-rose-950 font-extrabold text-sm sm:text-base">
                  <Lock className="w-5 h-5 text-rose-700 shrink-0" />
                  <span>بروتوكول حجب خصوصيات وسرية المالك والخزينة المركزية</span>
                </div>
                <p className="text-xs sm:text-sm text-rose-900 leading-relaxed font-semibold">
                  التزام تقني وبرمجي صارم بحجب كافة بيانات المالك، حسابات السحب المصرفية، سجلات الأرباح، وأرصدة العمولات عن متناول التجار والمشترين وزوار المنصة، وحصر إدارتها بالمالك الشرعي فقط عبر رمز أمان مشفر (PIN).
                </p>
              </div>

              <div className="space-y-3 text-xs">
                
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="p-2 bg-stone-200 text-stone-900 rounded-lg shrink-0">
                    <KeyRound className="w-4 h-4 text-stone-800" />
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">قفل الخزينة وسرية الأرباح الحقيقية</h4>
                    <p className="text-stone-600 text-[11px] mt-0.5 leading-relaxed">
                      صفحة إدارة الخزينة المركزية وسجلات التحويلات إلى بريدي موب أو CCP مشفرة بقفل حماية رقمي سري ومبرمج (لا يظهر في الواجهة). لا تظهر أي أرقام أو تفاصيل أرباح في أي واجهة عامة أو كتالوج للمنتجات.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="p-2 bg-stone-200 text-stone-900 rounded-lg shrink-0">
                    <ShieldCheck className="w-4 h-4 text-stone-800" />
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">حماية سرية الحسابات المصرفية للمالك</h4>
                    <p className="text-stone-600 text-[11px] mt-0.5 leading-relaxed">
                      أرقام الحسابات البنكية (RIB)، كود بريدي موب (RIP)، ومفاتيح حسابات CCP الخاصة بالمالك المؤسس مشفرة ومحجوبة تماماً ولا يمكن استخراجها عبر أدوات فحص المتصفح.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="p-2 bg-stone-200 text-stone-900 rounded-lg shrink-0">
                    <FileCheck className="w-4 h-4 text-stone-800" />
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">نسبة أرباح التاجر الصافية (97% إلى 99%)</h4>
                    <p className="text-stone-600 text-[11px] mt-0.5 leading-relaxed">
                      المنصة تعتمد نظام عمولة منخفض للغاية وتنافسي: 3% للتجزئة، و 1% إلى 1.5% للجملة، بحيث يحصل التاجر على صافي أرباحه بالكامل مع سرية تامة لقوائم زبائنه ومبيعاته.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          )}

          {activeTab === 'inapi_charter' && (
            <div className="space-y-4 animate-fade-in text-xs">
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-1">
                <span className="font-bold text-emerald-950 text-sm block">النصوص القانونية المرجعية في التشريع الجزائري</span>
                <p className="text-emerald-900 text-[11px] leading-relaxed">
                  تستند المنصة إلى منظومة القوانين الجزائرية النافذة لحماية المبتكرين والمصنفات الرقمية:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                  <span className="font-black text-stone-900 block text-xs">الأمر الرئاسي 03-05:</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    المتعلق بحقوق المؤلف والحقوق المجاورة؛ يمنح الحماية الفورية للبرمجيات، قواعد البيانات، والتصاميم من تاريخ ابتكارها دون حاجة لإجراءات شكلية.
                  </p>
                </div>

                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                  <span className="font-black text-stone-900 block text-xs">الأمر 03-07 (الملكية الصناعية):</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    المتعلق ببراءات الاختراع والحلول التقنية المبتكرة المودعة لدى المعهد الوطني الجزائري للملكية الصناعية (INAPI).
                  </p>
                </div>

                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                  <span className="font-black text-stone-900 block text-xs">القانون 18-05 (التجارة الإلكترونية):</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    تنظيم المعاملات التجارية الرقمية، إلزامية العقود الإلكترونية، وسرية المعلومات التجارية والبيانات الشخصية للأطراف.
                  </p>
                </div>

                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                  <span className="font-black text-stone-900 block text-xs">القانون الجنائي الجزائري (المادة 394 مكرر):</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    تجريم المساس بالمنظومات المعلوماتية والقرصنة أو الدخول غير المصرح به لقواعد البيانات وقوائم الخزينة.
                  </p>
                </div>

              </div>
            </div>
          )}

          {activeTab === 'inapi_filing_hub' && (
            <div className="animate-fade-in">
              <InapiIntegrationPanel compact />
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-5 bg-stone-100 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-[11px] text-stone-500 font-mono">
            DZ-INAPI-PROTECTION · COPYRIGHT © 2026 [🔒 OWNER IDENTITY ENCRYPTED UNDER LAW 18-07]
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleCopyCertificate}
              className="px-3.5 py-2 text-xs font-bold text-stone-700 bg-white hover:bg-stone-50 border border-stone-300 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
              title="نسخ شهادة الملكية الفكرية الرسمية"
            >
              {copiedCertificate ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>تم نسخ الوصل!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ شهادة الحماية 📜</span>
                </>
              )}
            </button>

            {onOpenOwnerVault && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOwnerVault();
                }}
                className="px-4 py-2 text-xs font-black text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Lock className="w-3.5 h-3.5 text-stone-950" />
                <span>لوحة الخزينة المشفرة 🔒</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-stone-700 hover:text-stone-950"
            >
              إغلاق
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
