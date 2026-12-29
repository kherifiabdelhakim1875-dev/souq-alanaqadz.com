import React from 'react';
import { 
  X, 
  Scale, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  Lock, 
  Ruler, 
  BadgeCheck, 
  Building2, 
  Truck,
  AlertTriangle
} from 'lucide-react';

interface AlgerianLawModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AlgerianLawModal: React.FC<AlgerianLawModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-black">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">
                الامتثال للقانون الجزائري رقم 18-05 وقانون حماية المستهلك 09-03
              </h2>
              <p className="text-xs text-stone-300">
                منظومة قانونية وتنظيمية محكمة تحمي التجار والزبائن وتضمن سرية الأرباح
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 sm:p-8 flex-1 space-y-6 text-xs text-stone-700">
          
          {/* Main Statement */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
              <span>بيان المطابقة الرسمية للتشريع الجزائري الصادر في الجريدة الرسمية</span>
            </div>
            <p className="text-emerald-950 leading-relaxed text-xs">
              تلتزم منصة <strong>الأناقة</strong> بالامتثال الصارم لأحكام <strong>القانون رقم 18-05 المؤرخ في 10 مايو 2018 المتعلق بالتجارة الإلكترونية</strong>، وأحكام <strong>القانون رقم 09-03 المتعلق بحماية المستهلك وقمع الغش</strong>. تم تصميم كافة النماذج والعقود لضمان حقوق التاجر والمستهلك في آن واحد.
            </p>
          </div>

          {/* 6 Key Statutory Guarantees */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Pillar 1 */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>1. حق التراجع والاستبدال (المادة 24)</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                يتمتع كل مستهلك بحق قانوني في معاينة الطرد حضورياً وفحص مطابقة السلعة مع جدول السنتيمتر. وفي حال وجود عيب في الصنع أو اختلاف بالمقاس، يحق للمشتري التراجع أو الاستبدال خلال أجل يتراوح بين 4 إلى 7 أيام عمل.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <Lock className="w-4 h-4 text-amber-700" />
                <span>2. سرية أرباح المنصة وحمايتها من المنافسة</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                طبقاً لمقتضيات السرية التجارية وحماية البيانات المحاسبية، يتم إخفاء أرباح وعمولات المنصة التراكمية عن الزوار والعموم، وتقتصر رؤية البيانات المالية التأسيسية على مالك المنصة المعتمد فقط عبر مفتاح أمني خاص.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <Building2 className="w-4 h-4 text-stone-800" />
                <span>3. الهوية القانونية الصريحة للتجار (المادة 10)</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                تُلزم المنصة كل تاجر أو ورشة بالإفصاح عن رقم قيده القانوني: رقم السجل التجاري (RC)، أو بطاقة الحرفي، أو بطاقة المقاول الذاتي المعتمدة لدى الوكالة الوطنية (ANA)، مع عرض رقم هاتف مباشر للتواصل.
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <Ruler className="w-4 h-4 text-blue-700" />
                <span>4. المعايرة المترية بالسنتيمتر (cm) ومنع الغش</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                إلزامية إرفاق جدول المقاسات بالسنتيمتر الدقيق (الصدر، الخصر، الطول) لجميع الملابس وتحديد نسبة القطن والألياف، وذلك طبقاً لقانون قمع الغش الجزائري رقم 09-03 لقطع دابر أي تلاعب بالمقاسات الأجنبية.
              </p>
            </div>

            {/* Pillar 5 */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <FileText className="w-4 h-4 text-purple-700" />
                <span>5. وضوح الأسعار بالدينار (DZD) شامل الرسوم TTC</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                تُعرض أسعار كافة السلع في الكتالوج بالدينار الجزائري الصافي شامل جميع الرسوم (TTC) دون أي تكاليف خفية، مع تحديد أسعار الجملة للحزم (سيريا / دزينة) وسعر القطعة الواحدة بدقة متناهية.
              </p>
            </div>

            {/* Pillar 6 */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 font-extrabold text-stone-900 text-sm">
                <Truck className="w-4 h-4 text-emerald-700" />
                <span>6. بروتوكول المعاينة الثنائية للشحن عبر 58 ولاية</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                تنظيم الشحن عبر شركاء لوجستيين معتمدين (Yalidine, ZR Express, Procolis) وتوثيق استلام الطرود بمحضر معاينة موحد يحمي حق التاجر في تسلم مستحقاته ويثبت تسليم السلعة للمشتري خالية من العيوب.
              </p>
            </div>

            {/* Pillar 7: الحصر النوعي لبيع الملابس والأنسجة فقط */}
            <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 space-y-2 shadow-xs md:col-span-2">
              <div className="flex items-center gap-2 font-extrabold text-emerald-950 text-sm">
                <BadgeCheck className="w-5 h-5 text-emerald-700" />
                <span>7. الحصر النوعي: صلاحيات بيع الملابس والأنسجة والجاهز حصراً (مدونة CNRC والقانون 18-05)</span>
              </div>
              <p className="text-emerald-900 leading-relaxed text-xs">
                تمنح صلاحيات البيع على المنصة حصرياً لتجار، ورشات، ومصنعي الألبسة والمنسوجات بموجب القانون الجزائري 18-05 والمرسوم التنفيذي المحدد لمدونة النشاطات الاقتصادية (الأكواد CNRC 501.102 و 301.102 وحرفيي الخياطة والتفصيل). ويُحظر منعاً باتاً ونظامياً عرض أي بضائع خارج قطاع الألبسة (كالإلكترونيات، الكوزميتيك، المواد الغذائية، قطع الغيار، إلخ) لضمان التخصص المطلق وسيادة المعايرة بالسنتيمتر cm.
              </p>
            </div>


          </div>

          {/* Legal Notice */}
          <div className="p-4 bg-stone-100 rounded-2xl border border-stone-200 text-stone-600 text-[11px] leading-relaxed">
            <strong>تنبيه قانوني:</strong> منصة الأناقة تعمل كوسيط تقني ومعلوماتي منظم للمعاملات. تحويل الأموال وصرف مستحقات التجار يتم عبر القنوات البنكية والبريدية الرسمية في الجزائر (بريدي موب، الحساب البريدي الجاري CCP، والتحويلات البنكية المباشرة RIB).
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 bg-stone-100 border-t border-stone-200 flex items-center justify-between">
          <div className="text-[11px] text-stone-500 font-semibold">
            مرجع التشريع: الجريدة الرسمية للجمهورية الجزائرية الديمقراطية الشعبية
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2 bg-stone-900 text-white font-bold rounded-xl hover:bg-stone-800 transition-colors"
          >
            فهمت وموافق
          </button>
        </div>

      </div>
    </div>
  );
};
