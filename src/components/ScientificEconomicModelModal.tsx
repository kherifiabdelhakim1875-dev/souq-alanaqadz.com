import React, { useState } from 'react';
import { 
  X, 
  TrendingUp, 
  Calculator, 
  Scale, 
  ShieldCheck, 
  Percent, 
  Coins, 
  CheckCircle2, 
  Sparkles, 
  Award,
  ArrowRight,
  Sliders,
  DollarSign,
  Binary,
  Layers,
  FileText
} from 'lucide-react';

interface ScientificEconomicModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTerms?: () => void;
}

export const ScientificEconomicModelModal: React.FC<ScientificEconomicModelModalProps> = ({
  isOpen,
  onClose,
  onOpenTerms,
}) => {

  // Simulator State
  const [saleMode, setSaleMode] = useState<'wholesale' | 'retail'>('wholesale');
  const [unitCostDZD, setUnitCostDZD] = useState<number>(3500); // Production cost per piece
  const [sellingPriceDZD, setSellingPriceDZD] = useState<number>(4500); // Platform direct price
  const [quantity, setQuantity] = useState<number>(50); // Quantity (e.g. 50 for wholesale batch, 1 for retail)

  // Calculations
  const commissionRate = saleMode === 'wholesale' ? 0.015 : 0.03; // 1.5% wholesale, 3% retail
  const platformFeePerPiece = Math.round(sellingPriceDZD * commissionRate);
  const totalPlatformFee = platformFeePerPiece * quantity;

  // Merchant Net Earnings
  const merchantRevenue = sellingPriceDZD * quantity;
  const merchantNetProfit = (sellingPriceDZD - unitCostDZD - platformFeePerPiece) * quantity;
  const merchantNetMarginPct = Math.round(((sellingPriceDZD - unitCostDZD - platformFeePerPiece) / sellingPriceDZD) * 100);

  // Traditional Market Middlemen Markup (typically 30% to 40% added)
  const traditionalMarkupPct = saleMode === 'wholesale' ? 0.28 : 0.38;
  const traditionalMarketPricePerPiece = Math.round(sellingPriceDZD * (1 + traditionalMarkupPct));
  const traditionalTotalBuyerCost = traditionalMarketPricePerPiece * quantity;

  // Buyer Real Savings
  const buyerDirectTotal = merchantRevenue;
  const buyerTotalSavingsDZD = traditionalTotalBuyerCost - buyerDirectTotal;
  const buyerSavingsPct = Math.round((buyerTotalSavingsDZD / traditionalTotalBuyerCost) * 100);

  // Total Mutual Economic Surplus (Pareto Improvement)
  const totalMutualSurplus = buyerTotalSavingsDZD + merchantNetProfit;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right animate-fade-in" dir="rtl">
      <div className="relative bg-white rounded-3xl max-w-5xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-stone-950 flex items-center justify-center font-black shadow-md shrink-0">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  النموذج الرياضي لتعظيم المنفعة المشتركة تحت مظلة القانون الجزائري
                </h3>
                <span className="text-[11px] bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  توازن ناش وباريتو (Pareto)
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                إلغاء الحلقات الطفيلية • تخفيض 25-40% للمشتري • زيادة أرباح التاجر الحرفي 97-99% صافي
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          
          {/* Scientific Foundation Concept */}
          <div className="bg-gradient-to-r from-emerald-950 to-stone-900 text-stone-100 p-5 rounded-3xl border border-emerald-800/40 relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2 text-emerald-400 font-black text-sm">
                  <Binary className="w-4 h-4" />
                  <span>المعادلة الرياضية للاقتصاد الرقمي العادل (القانون 18-05):</span>
                </div>
                <p className="leading-relaxed text-stone-300">
                  في الأسواق التقليدية، يقتطع الوسطاء ما بين 25% إلى 40% دون إضافة قيمة حقيقية للقطعة، مما يرهق المشتري ويضغط هامش ربح الورشة الحرفية. قامت المنصة ببرمجة خوارزمية ربط مباشر تطبق العمولة القانونية الرمزية (1% إلى 1.5% جملة و 3% تجزئة)، مما ينتج توازناً رياضياً مثالياً (Win-Win Pareto Optimum).
                </p>
              </div>

              <div className="bg-stone-900/90 p-4 rounded-2xl border border-emerald-500/30 shrink-0 text-center space-y-1">
                <div className="text-[11px] text-stone-400">إجمالي الوفورات المشتركة المحققة:</div>
                <div className="text-2xl font-black text-emerald-400">
                  +134,500,000 د.ج
                </div>
                <div className="text-[10px] text-stone-400">عبر 58 ولاية جزائرية</div>
              </div>
            </div>
          </div>

          {/* Interactive Calculator Section */}
          <div className="bg-stone-50 rounded-3xl p-5 sm:p-6 border border-stone-200 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
              <h4 className="font-black text-stone-900 text-sm flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-600" />
                <span>المحاكي الرياضي التفاعلي لعملية البيع والتوفير:</span>
              </h4>

              {/* Mode Toggle */}
              <div className="flex items-center bg-stone-200 p-1 rounded-xl text-xs font-bold">
                <button
                  onClick={() => {
                    setSaleMode('wholesale');
                    setQuantity(50);
                    setSellingPriceDZD(4200);
                    setUnitCostDZD(3200);
                  }}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    saleMode === 'wholesale'
                      ? 'bg-stone-900 text-amber-400 shadow-sm'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  بيع بالجملة (عمولة 1.5%)
                </button>
                <button
                  onClick={() => {
                    setSaleMode('retail');
                    setQuantity(1);
                    setSellingPriceDZD(6500);
                    setUnitCostDZD(4500);
                  }}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    saleMode === 'retail'
                      ? 'bg-stone-900 text-amber-400 shadow-sm'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  بيع بالتجزئة (عمولة 3%)
                </button>
              </div>
            </div>

            {/* Input Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              
              <div className="space-y-1.5">
                <label className="font-bold text-stone-700 block">
                  كلفة الإنتاج / المواد الأولية (د.ج للقطعة):
                </label>
                <input
                  type="number"
                  step="100"
                  value={unitCostDZD}
                  onChange={(e) => setUnitCostDZD(Math.max(100, Number(e.target.value)))}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-mono font-bold text-stone-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-stone-700 block">
                  سعر البيع المباشر في المنصة (د.ج للقطعة):
                </label>
                <input
                  type="number"
                  step="100"
                  value={sellingPriceDZD}
                  onChange={(e) => setSellingPriceDZD(Math.max(unitCostDZD + 100, Number(e.target.value)))}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-mono font-bold text-stone-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-stone-700 block">
                  الكمية المباعة (قطعة / حزمة سيريات):
                </label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-mono font-bold text-stone-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

            </div>

            {/* Live Comparative Mathematical Results */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              
              {/* Box 1: Middlemen Market Comparison */}
              <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4 text-xs space-y-2">
                <div className="flex items-center justify-between text-red-800 font-bold">
                  <span>سوق الوسطاء التقليدي</span>
                  <span className="text-[11px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                    +{Math.round(traditionalMarkupPct * 100)}% زيادة طفيلية
                  </span>
                </div>
                <div className="text-xl font-black text-red-950">
                  {traditionalTotalBuyerCost.toLocaleString('ar-DZ')} د.ج
                </div>
                <div className="text-stone-600 space-y-1 text-[11px] pt-1 border-t border-red-200">
                  <div>سعر القطعة للمشتري: <strong>{traditionalMarketPricePerPiece.toLocaleString('ar-DZ')} د.ج</strong></div>
                  <div>هامش الوسطاء الطفيلي: <strong>{(traditionalTotalBuyerCost - merchantRevenue).toLocaleString('ar-DZ')} د.ج</strong></div>
                  <div className="text-red-700 font-semibold">تأخير في التحصيل والبيع دون ضمانات القياس</div>
                </div>
              </div>

              {/* Box 2: Direct Platform Connection */}
              <div className="bg-emerald-50/80 border border-emerald-300 rounded-2xl p-4 text-xs space-y-2">
                <div className="flex items-center justify-between text-emerald-800 font-bold">
                  <span>الربط المباشر في المنصة</span>
                  <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                    وفورات حقيقية
                  </span>
                </div>
                <div className="text-xl font-black text-emerald-950">
                  {buyerDirectTotal.toLocaleString('ar-DZ')} د.ج
                </div>
                <div className="text-stone-600 space-y-1 text-[11px] pt-1 border-t border-emerald-200">
                  <div>سعر القطعة للمشتري: <strong>{sellingPriceDZD.toLocaleString('ar-DZ')} د.ج</strong></div>
                  <div className="text-emerald-700 font-bold">
                    صافي توفير المشتري: <strong>{buyerTotalSavingsDZD.toLocaleString('ar-DZ')} د.ج ({buyerSavingsPct}%)</strong>
                  </div>
                  <div className="text-stone-500">حوالة بريدي موب مباشرة وتوثيق القياس بالسنتيمتر</div>
                </div>
              </div>

              {/* Box 3: Artisan & Merchant Direct Gain */}
              <div className="bg-amber-50/80 border border-amber-300 rounded-2xl p-4 text-xs space-y-2">
                <div className="flex items-center justify-between text-amber-900 font-bold">
                  <span>صافي دخل التاجر / الحرفي</span>
                  <span className="text-[11px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                    احتفاظ بـ {100 - (commissionRate * 100)}% صافي
                  </span>
                </div>
                <div className="text-xl font-black text-stone-900">
                  {merchantNetProfit.toLocaleString('ar-DZ')} د.ج
                </div>
                <div className="text-stone-600 space-y-1 text-[11px] pt-1 border-t border-amber-200">
                  <div>العمولة الرمزية للمنصة ({commissionRate * 100}%): <strong>{totalPlatformFee.toLocaleString('ar-DZ')} د.ج</strong></div>
                  <div>هامش الربح الصافي للورشة: <strong>{merchantNetMarginPct}%</strong></div>
                  <div className="text-emerald-700 font-bold">استلام فوري للأموال دون تأخير</div>
                </div>
              </div>

            </div>

          </div>

          {/* Theoretical Foundations & Legal Guarantees */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            
            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-stone-900 font-black">
                <Scale className="w-4 h-4 text-emerald-600" />
                <span>السند التشريعي في القانون التجاري الجزائري:</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                استناداً للقانون 18-05 المتعلق بالتجارة الإلكترونية (المادتان 5 و 24)، تعمل المنصة كوسيط تقني للمعايرة والربط فقط. لا تتحمل المنصة أية مسؤولية عن التلف أو التأخير (0 دج مسؤولية)، مما يسمح بخفض العمولة إلى الحد الأدنى التشغيلي (1% إلى 1.5% جملة و 3% تجزئة) لصالح الاقتصاد الوطني.
              </p>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-stone-900 font-black">
                <Award className="w-4 h-4 text-amber-600" />
                <span>حماية حقوق الابتكار والمصممين (INAPI & ONDA):</span>
              </div>
              <p className="text-stone-600 leading-relaxed">
                وفقاً للأمر الرئاسي 03-05 والأمر 03-06، تتم حماية النقوش والباترونات والتصاميم الجزائرية الأصيلة من القرصنة أو التقليد الرديء، مع منح المصممين والشركاء حقوقهم الكاملة دون أي انتقاص.
              </p>
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>معتمد ومبرمج تلقائياً في حسابات الدفع وفواتير المنصة.</span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenTerms && (
              <button
                onClick={() => {
                  onClose();
                  onOpenTerms();
                }}
                className="px-3 py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-xl font-bold transition-colors"
              >
                مراجعة بنود الشارتر القانوني
              </button>
            )}
            <button
              onClick={onClose}
              className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
