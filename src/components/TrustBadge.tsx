import React, { useState } from 'react';
import { ShieldCheck, Award, CheckCircle2, FileText, BadgePercent, Lock, Info, X } from 'lucide-react';

interface TrustBadgeProps {
  score?: number; // e.g. 98
  merchantName?: string;
  isBaridiMobLinked?: boolean;
  isLaw1805Compliant?: boolean;
  isClothingLegalOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showDetailsButton?: boolean;
}

export const TrustBadge: React.FC<TrustBadgeProps> = ({
  score = 98,
  merchantName = 'تاجر معتمد',
  isBaridiMobLinked = true,
  isLaw1805Compliant = true,
  isClothingLegalOnly = true,
  size = 'md',
  showDetailsButton = true,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const getTier = (s: number) => {
    if (s >= 95) return { label: 'درجة الثقة: بلاتيني ممتاز', color: 'emerald', bg: 'bg-emerald-50 text-emerald-800 border-emerald-300' };
    if (s >= 85) return { label: 'درجة الثقة: ذهبي موثوق', color: 'amber', bg: 'bg-amber-50 text-amber-800 border-amber-300' };
    return { label: 'درجة الثقة: فضي نظامي', color: 'stone', bg: 'bg-stone-100 text-stone-800 border-stone-300' };
  };

  const tier = getTier(score);

  return (
    <>
      <div className="inline-flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => showDetailsButton && setIsModalOpen(true)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold border transition-all text-right ${tier.bg} ${
            size === 'sm' ? 'text-[11px]' : size === 'lg' ? 'text-sm px-3.5 py-1.5' : 'text-xs'
          } ${showDetailsButton ? 'hover:shadow-sm cursor-pointer' : 'cursor-default'}`}
          title="انقر لعرض تفاصيل درجة الثقة والتحقق المالي والقانوني"
        >
          <ShieldCheck className={`${size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-emerald-600 shrink-0`} />
          <span className="font-extrabold">{score}% ثقة</span>
          <span className="text-[10px] opacity-80 border-r pr-1.5 border-current">
            {isBaridiMobLinked ? 'بريدي موب مفعل' : 'موثق'}
          </span>
          {showDetailsButton && (
            <Info className="w-3 h-3 opacity-60 ml-0.5" />
          )}
        </button>
      </div>

      {/* Trust Score Breakdown Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" dir="rtl">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 text-stone-900 relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 left-4 p-1.5 text-stone-400 hover:text-stone-700 rounded-full hover:bg-stone-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-xl">
                {score}%
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-stone-900 flex items-center gap-2">
                  <span>بطاقة درجة الثقة والاعتماد التجاري</span>
                  <Award className="w-5 h-5 text-amber-500" />
                </h3>
                <p className="text-xs text-stone-500">
                  {merchantName} · معتمد لدى منصة الأناقة
                </p>
              </div>
            </div>

            <div className="space-y-3 my-4">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-stone-900">ربط مباشر بنظام بريدي موب (BaridiMob RIP / CCP)</div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    التحقق الآلي من رقم إشعار الحوالة ومنع العمليات المزيفة مع ربط فوري بالحساب الجاري.
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-stone-900">مطابقة الألبسة القانونية في الجزائر</div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    قبول حصري للألبسة المرخصة قانوناً (أزياء رجالية، نسائية، أطفال، وأزياء جزائرية تقليدية) وفق القانون 18-05 وقمع الغش 09-03.
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-stone-900">سيادة جدول السنتيمتر (cm) والحق بالمعاينة الحضورية</div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    معاينة الطرد مع شركة التوصيل قبل التحرير النهائي للأموال، وتوزيع المسؤولية بدقة علمية.
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-stone-900">0% نزاعات مالية وسجل سحب CCP منتظم</div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    تتم تسوية طلبات السحب عبر بريدي موب برقم CCP ومفتاح Clé خاضع لخوارزمية التحقق الرسمية.
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between">
              <span className="text-[11px] text-stone-400">
                محدث لحظياً عبر نود التدقيق الوطني 🇩🇿
              </span>
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition-colors"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
