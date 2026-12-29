import React, { useState } from 'react';
import { 
  X, 
  ShieldAlert, 
  Scale, 
  CheckCircle2, 
  AlertTriangle, 
  Lock, 
  FileCheck, 
  Zap, 
  PhoneCall, 
  Ruler, 
  Eye, 
  Check, 
  Copy, 
  Share2,
  ShieldCheck,
  Building2,
  HelpCircle
} from 'lucide-react';

import { PLATFORM_STATUS_DISCLAIMER_FULL } from '../config/marketplaceConfig';
interface NonNegotiableTermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAcceptAndRegister?: () => void;
}

export const NonNegotiableTermsModal: React.FC<NonNegotiableTermsModalProps> = ({
  isOpen,
  onClose,
  onAcceptAndRegister,
}) => {

  const [hasAgreed, setHasAgreed] = useState(false);
  const [copiedStamp, setCopiedStamp] = useState(false);
  const [activeTab, setActiveTab] = useState<'disclaimer' | 'rules' | 'law1805'>('disclaimer');

  const handleCopyStamp = () => {
    const stampText = `[إقرار رسمي إلكتروني بميثاق الأناقة 2026]
- المنصة وسيط تكنولوجي رقمي حصري طبقا للقانون 18-05.
- المنصة معفاة تماما ونهائيا من أي ضرر مالي أو مادي بين البائع والمشتري.
- الالتزام الإلزامي بمقاسات السنتيمتر (cm) والمعاينة الحضورية عند الاستلام.
- كود التوثيق القانوني: DZ-TERMS-NON-NEGOTIABLE-${Date.now()}`;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(stampText);
    }
    setCopiedStamp(true);
    setTimeout(() => setCopiedStamp(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="relative bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-stone-300 max-h-[92vh] flex flex-col text-right">
        
        {/* Header Bar */}
        <div className="bg-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 font-black">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  ميثاق وشروط المنصة الإلزامية غير القابلة للتفاوض
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-black bg-rose-600 text-white">
                  صارمة ونهائية ⚖️
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-0.5">
                نظام المسؤولية المحدودة والوساطة التقنية وفق القانون الجزائري 18-05 والقانون المدني والتجاري
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-full transition-colors"
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-stone-200 bg-stone-50 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => setActiveTab('disclaimer')}
            className={`py-2.5 px-4 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'disclaimer'
                ? 'border-rose-600 text-rose-700 font-black'
                : 'border-transparent text-stone-600 hover:text-stone-900'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>1. إخلاء المسؤولية التام للمنصة (بدون أي ضرر)</span>
          </button>

          <button
            onClick={() => setActiveTab('rules')}
            className={`py-2.5 px-4 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'rules'
                ? 'border-stone-900 text-stone-950 font-black'
                : 'border-transparent text-stone-600 hover:text-stone-900'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 text-amber-500" />
            <span>2. القواعد السبعة غير القابلة للتفاوض</span>
          </button>

          <button
            onClick={() => setActiveTab('law1805')}
            className={`py-2.5 px-4 border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'law1805'
                ? 'border-emerald-600 text-emerald-800 font-black'
                : 'border-transparent text-stone-600 hover:text-stone-900'
            }`}
          >
            <Scale className="w-4 h-4 text-emerald-600" />
            <span>3. الامتثال للقانون الجزائري 18-05</span>
          </button>
        </div>

        {/* Scrollable Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-stone-700 leading-relaxed">
          
          {activeTab === 'disclaimer' && (
            <div className="space-y-5 animate-fade-in">
              
              {/* Highlight Exemption Box */}
              <div className="p-4 sm:p-5 bg-rose-50 border-2 border-rose-300 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-rose-800 font-extrabold text-base">
                  <ShieldAlert className="w-6 h-6 shrink-0 text-rose-600" />
                  <span>المبدأ الجوهري الصارم: إخلاء المسؤولية التام والنهائي للمنصة</span>
                </div>
                <p className="text-xs sm:text-sm text-rose-950 font-semibold leading-relaxed">
                  {PLATFORM_STATUS_DISCLAIMER_FULL}
                </p>
              </div>

              {/* Specific Exemption Clauses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                
                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <h4 className="font-extrabold text-stone-900 flex items-center gap-1.5 text-xs">
                    <span className="w-5 h-5 rounded-full bg-stone-900 text-white flex items-center justify-center text-[10px]">1</span>
                    <span>انعدام ملكية وحيازة البضائع</span>
                  </h4>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    المنصة لا تصنع، لا تملك، لا تشتري، لا تخزن، ولا تفحص السلع يدوياً. جميع المنتجات المعروضة هي ملكية تامة وحصرية للتجار والورشات المسجلة.
                  </p>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <h4 className="font-extrabold text-stone-900 flex items-center gap-1.5 text-xs">
                    <span className="w-5 h-5 rounded-full bg-stone-900 text-white flex items-center justify-center text-[10px]">2</span>
                    <span>عدم دفع أي تعويضات أو غرامات</span>
                  </h4>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    المنصة معفاة قانوناً من دفع أي تعويض، أرش، أو مقابل خسارة لأي تاجر أو مشتري. في حال وجود نزاع، يكون جبر الضرر المالي مباشراً بين البائع والمشتري أو شركة الشحن.
                  </p>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <h4 className="font-extrabold text-stone-900 flex items-center gap-1.5 text-xs">
                    <span className="w-5 h-5 rounded-full bg-stone-900 text-white flex items-center justify-center text-[10px]">3</span>
                    <span>مسؤولية الشحن والتوصيل</span>
                  </h4>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    تتولى شركات النقل المعتمدة (Yalidine, ZR Express, Procolis) نقل الطرود، وأي تلف أو ضياع أو تأخير يدخل تحت المسؤولية المباشرة لشركة الشحن أو البائع.
                  </p>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                  <h4 className="font-extrabold text-stone-900 flex items-center gap-1.5 text-xs">
                    <span className="w-5 h-5 rounded-full bg-stone-900 text-white flex items-center justify-center text-[10px]">4</span>
                    <span>المعاملات المالية المستقلة</span>
                  </h4>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    الدفع يتم نقداً عند الاستلام (COD) بعد المعاينة أو عبر بريدي موب / CCP مباشرة. لا تحتجز المنصة أموالاً ولا تقرض ولا تقدم كفالات مالية لأي معاملة.
                  </p>
                </div>

              </div>

              {/* Legal Confirmation Notice */}
              <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>تنبيه لا يقبل التأويل:</strong> بمجرد تسجيل التاجر أو تصفح المشتري أو إتمام أي طلب، يُعتبر ذلك قبولاً صريحاً ومطلقاً ولا رجعة فيه بإسقاط أي حق في مقاضاة المنصة أو مطالبتها بأي تعويض مادي تحت أي مسمى.
                </p>
              </div>

            </div>
          )}

          {activeTab === 'rules' && (
            <div className="space-y-4 animate-fade-in">
              <div className="border-b border-stone-200 pb-2">
                <h3 className="font-extrabold text-base text-stone-900">
                  القواعد السبعة الصارمة لعمل المنصة (غير قابلة للمساومة)
                </h3>
                <p className="text-xs text-stone-500">
                  تطبق هذه القواعد آلياً على مدار 24/24 بواسطة محركات التدقيق وخوارزميات الأمان
                </p>
              </div>

              <div className="space-y-3 text-xs">
                
                {/* Rule 1 */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black shrink-0 text-xs">
                    1
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">الالتزام الحتمي بجدول السنتيمتر (cm)</h4>
                    <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">
                      يُمنع منعاً باتاً الاعتماد على مقاسات عشوائية (S, M, L فقط) دون تحديد قياس الصدر، الخصر، والطول بالسنتيمتر. أي فارق يتجاوز 2 سم يمنح المشتري حق الرفض الفوري دون دفع مصاريف الشحن.
                    </p>
                  </div>
                </div>

                {/* Rule 2 */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black shrink-0 text-xs">
                    2
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">حق المعاينة الحضورية قبل الدفع (قانون 18-05)</h4>
                    <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">
                      يحق للمشتري فحص السلعة وفتح الطرد بحضور مندوب التوصيل للتأكد من سلامتها ومطابقتها للمواصفات المعروضة قبل تسليم المبلغ.
                    </p>
                  </div>
                </div>

                {/* Rule 3 */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black shrink-0 text-xs">
                    3
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">القبول والتسجيل الأوتوماتيكي للتجار (بدون انتظار أو تدخل بشري)</h4>
                    <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">
                      يتم تفعيل حساب التاجر ومتجره الشخصي آلياً خلال 30 ثانية لدعم الإنتاج الوطني وورشات الخياطة الجزائرية مباشرة دون أي تأخير إداري.
                    </p>
                  </div>
                </div>

                {/* Rule 4 */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black shrink-0 text-xs">
                    4
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">سرية الأرباح والخزينة المركزية</h4>
                    <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">
                      بيانات الخزينة وأرباح المنصة وحسابات المالك مشفرة ومحمية بقفل أمني خاص، ولا يحق لأي تاجر أو مشتري أو جهة غير مخولة الاطلاع على سجلات الأرباح.
                    </p>
                  </div>
                </div>

                {/* Rule 5 */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black shrink-0 text-xs">
                    5
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">تنصيب قانون ربح المنصة: 3% للتجزئة و 1.0% إلى 1.5% للجملة</h4>
                    <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">
                      أعلى عائد ربحي للتاجر في الجزائر (يحصل التاجر على 97% إلى 99% من مدخوله صافياً)، مع تنصيب قانون المنصة الملزم بعدم إجراء أي زيادة أو نقصان إلا بأطر علمية تخدم المنصة وشركاءها وتجارها بالتوازن، وحماية الملكية الفكرية الجزائرية (أمر 03-05 و 03-07) وحجب خصوصية وأرباح المالك تماماً عن المنافسين.
                    </p>
                  </div>
                </div>

                {/* Rule 6 */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black shrink-0 text-xs">
                    6
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">الحظر الفوري والتجميد الدائم لأي محاولة احتيال</h4>
                    <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">
                      أي بائع يرسل سلعاً تالفة عمداً، أو مشتري يطلب وهمياً ويرفض الاستلام المتكرر، يتم إدراجه في القائمة السوداء الوطنية وحظره تلقائياً.
                    </p>
                  </div>
                </div>

                {/* Rule 7 */}
                <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black shrink-0 text-xs">
                    7
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">التحكيم العلمي بالذكاء الاصطناعي وجبر الضرر المباشر</h4>
                    <p className="text-stone-600 text-[11px] mt-1 leading-relaxed">
                      المدقق الذكي يحدد نسبة خطأ كل طرف (بائع، مشتري، ناقل)، والتسوية تتم مباشرة بين الطرفين المعنيين وفق الشجرة العلمية دون أدنى التزام على المنصة.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          )}

          {activeTab === 'law1805' && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
                  <Scale className="w-5 h-5 text-emerald-700" />
                  <span>الإطار التشريعي الوطني (الجمهورية الجزائرية الديمقراطية الشعبية)</span>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  تلتزم هذه المنصة بكافة المواد الإلزامية المنصوص عليها في التشريع الجزائري الساري المفعول لضمان نزاهة المبادلات وتنشيط الاقتصاد الرقمي الوطني.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                
                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <span className="font-bold text-stone-900 block mb-1">المادة 12 من القانون 18-05:</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    إلزامية العقد الإلكتروني وتبيان السعر النهائي بالدينار الجزائري شامل كافة الرسوم (TTC) وهوية التاجر المورد.
                  </p>
                </div>

                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <span className="font-bold text-stone-900 block mb-1">المادة 24 من القانون 18-05:</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    حق المستهلك في الرجوع عن الشراء والاسترجاع أو الاستبدال خلال فترة 4 إلى 7 أيام عمل في حال عدم مطابقة السلعة.
                  </p>
                </div>

                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <span className="font-bold text-stone-900 block mb-1">المادة 6 من القانون 18-05:</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    حرية إبرام الصفقات والمعاملات التجارية الإلكترونية بين المهنيين (جملة - B2B) والمستهلكين (تجزئة - B2C).
                  </p>
                </div>

                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <span className="font-bold text-stone-900 block mb-1">القانون 09-03 لحماية المستهلك:</span>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    إلزامية السلامة والصدق في الإعلان ومطابقة النسيج والألياف للوصف التجاري المعلن من طرف البائع.
                  </p>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Footer Confirmation Bar */}
        <div className="p-5 bg-stone-100 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <label className="flex items-center gap-2.5 text-xs font-bold text-stone-900 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasAgreed}
              onChange={(e) => setHasAgreed(e.target.checked)}
              className="w-4 h-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
            />
            <span>
              أقر بأنني اطلعت وفهمت ووافقت تماماً على ميثاق المنصة، وبأن المنصة معفاة من أي ضرر نهائياً.
            </span>
          </label>

          <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleCopyStamp}
              className="px-3 py-2 text-xs font-bold text-stone-700 bg-white hover:bg-stone-50 border border-stone-300 rounded-xl transition-colors flex items-center gap-1.5"
              title="نسخ وصل التوثيق الرقمي للالتزام"
            >
              {copiedStamp ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>تم نسخ الوصل!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>وصل الالتزام 📜</span>
                </>
              )}
            </button>

            {onAcceptAndRegister && (
              <button
                type="button"
                onClick={() => {
                  onAcceptAndRegister();
                  onClose();
                }}
                disabled={!hasAgreed}
                className={`px-5 py-2.5 text-xs font-extrabold rounded-xl transition-all flex items-center gap-1.5 shadow-sm ${
                  hasAgreed
                    ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 cursor-pointer'
                    : 'bg-stone-300 text-stone-500 cursor-not-allowed'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>موافقة والتسجيل الفوري كتاجر ⚡</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-stone-600 hover:text-stone-900 bg-transparent rounded-xl"
            >
              إغلاق
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
