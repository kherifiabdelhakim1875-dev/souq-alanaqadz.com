import React, { useEffect, useState } from 'react';
import { Package, Shield, Scale, Cpu, ArrowLeft, Zap, ShieldAlert, Handshake, Tag, Sparkles, Share2 } from 'lucide-react';
import { ClothingCategory, SaleType } from '../types';
import { getCurrentAlgerianSeasonalSnapshot, SEASONAL_MODE_EVENT } from '../utils/seasonalEngine';

interface HeroSectionProps {
  selectedCategory: 'all' | ClothingCategory;
  setSelectedCategory: (cat: 'all' | ClothingCategory) => void;
  selectedSaleType: 'all' | SaleType;
  setSelectedSaleType: (type: 'all' | SaleType) => void;
  onExploreClick: () => void;
  onVendorRegisterClick: () => void;
  onOpenFrameworksClick?: () => void;
  onOpenAutoRegisterMerchant?: () => void;
  onOpenTermsModal?: () => void;
  onOpenPartnersAndCodesClick?: () => void;
  onOpenNeutralityCharter?: () => void;
  onOpenSiteLinkAndGrowthClick?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = React.memo(({
  selectedCategory,
  setSelectedCategory,
  selectedSaleType,
  setSelectedSaleType,
  onExploreClick,
  onVendorRegisterClick,
  onOpenFrameworksClick,
  onOpenAutoRegisterMerchant,
  onOpenTermsModal,
  onOpenPartnersAndCodesClick,
  onOpenNeutralityCharter,
  onOpenSiteLinkAndGrowthClick,
}) => {
  const [seasonalSnap, setSeasonalSnap] = useState(() => getCurrentAlgerianSeasonalSnapshot());

  useEffect(() => {
    const syncSeason = () => setSeasonalSnap(getCurrentAlgerianSeasonalSnapshot());
    window.addEventListener(SEASONAL_MODE_EVENT, syncSeason);
    return () => window.removeEventListener(SEASONAL_MODE_EVENT, syncSeason);
  }, []);

  return (
    <section className="relative overflow-hidden bg-white border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        
        {/* Split Grid Hero: Text & Focal Image */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Column 1: Editorial Pitch */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Editorial Kicker (Zero-pill text) */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-600 tracking-wider">
              <span className="text-stone-900 font-bold">منصة ربط وتنسيق تجاري</span>
              <span aria-hidden="true" className="text-stone-300">·</span>
              <span className="text-amber-800 font-bold">داخل الجزائر فقط (58 ولاية)</span>
              <span aria-hidden="true" className="text-stone-300">·</span>
              <span className="text-rose-700 font-black">المنصة لا تتحمل أي ضرر (وسيط تكنولوجي حصري)</span>
            </div>

            {/* Display Headline */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900 tracking-tight leading-[1.25] text-balance">
              فضاء رقمي للربط التقني بين بائعي الملابس والمشترين في الجزائر
            </h1>

            {/* Sub-prose */}
            <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
              منصة وساطة تقنية وبرمجية فقط تعمل <strong>داخل الجزائر حصرياً</strong> دون أي صفة ضمان تجاري؛ تتيح للبائعين المستقلين عرض الألبسة بالأسعار بالدينار الجزائري (DZD) والمقاسات الواضحة، بينما تقع مسؤولية الجودة والتوصيل والاستبدال على عاتق البائع مباشرة.
            </p>

            {/* Crucial Zero Inventory & Platform Neutrality Declaration */}
            <div className="p-4 bg-gradient-to-r from-blue-50/80 via-white to-amber-50/60 rounded-2xl border border-blue-200/80 text-xs text-stone-800 space-y-2 shadow-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-blue-700 shrink-0" />
                  <strong className="text-stone-950 text-xs sm:text-sm font-black">
                    مبدأ حياد المنصة (قانون 18-05): لا نبيع ولا نشتري · لا نملك مخزوناً ولا سلعة
                  </strong>
                </div>
                {onOpenNeutralityCharter && (
                  <button
                    type="button"
                    onClick={onOpenNeutralityCharter}
                    className="text-[11px] font-bold text-blue-800 hover:text-blue-950 bg-white hover:bg-blue-50 px-2.5 py-1 rounded-lg transition-colors border border-blue-200 flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>ميثاق الحياد البرمجي</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                المنصة أداة وساطة تكنولوجية وبرمجية محايدة 100%؛ <strong>مسؤوليتنا تنحصر في البرمجيات والشفافية والتكاملات والتحكيم الرياضي</strong>. البضائع المعروضة ملك خالص للتجار والورشات الـ 1,450 المسجلين في الـ 58 ولاية، ولا تدفع المنصة أي تعويضات مادية، وتتقاضى فقط عمولة الربط المعتمدة (1%–1.5% جملة و 3% تجزئة).
              </p>
            </div>

            {/* Interactive Filters: Retail vs Wholesale & Categories */}
            <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-stone-700">
                <span>نوع التداول المطلوب:</span>
                <div className="flex items-center gap-1.5 p-1 bg-stone-200/70 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setSelectedSaleType('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                      selectedSaleType === 'all'
                        ? 'bg-white text-stone-900 shadow-sm font-bold scale-[1.01]'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
                    }`}
                  >
                    الكل (جملة وتجزئة)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSaleType('retail')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                      selectedSaleType === 'retail'
                        ? 'bg-white text-stone-900 shadow-sm font-bold scale-[1.01]'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
                    }`}
                  >
                    بالتجزئة (قطعة واحدة)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSaleType('wholesale')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                      selectedSaleType === 'wholesale'
                        ? 'bg-white text-stone-900 shadow-sm font-bold scale-[1.01]'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
                    }`}
                  >
                    بالجملة (كراتين وسيريات)
                  </button>
                </div>
              </div>

              {/* Category Segmented Control */}
              <div className="flex items-center gap-2 overflow-x-auto pt-1 border-t border-stone-200/60 scrollbar-none">
                <span className="text-xs font-bold text-stone-700 shrink-0">الفئة:</span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1 text-xs rounded-md whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] ${
                    selectedCategory === 'all'
                      ? 'bg-stone-900 text-white font-medium shadow-xs'
                      : 'text-stone-600 hover:bg-stone-200/60'
                  }`}
                >
                  جميع الألبسة
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('men')}
                  className={`px-3 py-1 text-xs rounded-md whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] ${
                    selectedCategory === 'men'
                      ? 'bg-stone-900 text-white font-medium shadow-xs'
                      : 'text-stone-600 hover:bg-stone-200/60'
                  }`}
                >
                  ملابس رجالية
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('women')}
                  className={`px-3 py-1 text-xs rounded-md whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] ${
                    selectedCategory === 'women'
                      ? 'bg-stone-900 text-white font-medium shadow-xs'
                      : 'text-stone-600 hover:bg-stone-200/60'
                  }`}
                >
                  ملابس نسائية
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('kids')}
                  className={`px-3 py-1 text-xs rounded-md whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] ${
                    selectedCategory === 'kids'
                      ? 'bg-stone-900 text-white font-medium shadow-xs'
                      : 'text-stone-600 hover:bg-stone-200/60'
                  }`}
                >
                  ملابس أولاد وأطفال
                </button>
              </div>
            </div>

            {/* CTAs: Clear Focal Hierarchy */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onExploreClick}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors shadow-sm whitespace-nowrap shrink-0"
                >
                  <span>تصفح تشكيلة الأزياء المتوفرة</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>

                {onOpenAutoRegisterMerchant && (
                  <button
                    type="button"
                    onClick={onOpenAutoRegisterMerchant}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-black text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors shadow-xs whitespace-nowrap shrink-0"
                  >
                    <Zap className="w-4 h-4" />
                    <span>انضم كتاجر (قبول أوتوماتيكي)</span>
                  </button>
                )}

                {onOpenSiteLinkAndGrowthClick && (
                  <button
                    type="button"
                    onClick={onOpenSiteLinkAndGrowthClick}
                    className="inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-950 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors shadow-xs whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-4 h-4 text-emerald-700" />
                    <span>مشاركة رابط الموقع وجلب البائعين والمشترين</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-600">
                {onOpenPartnersAndCodesClick && (
                  <button
                    type="button"
                    onClick={onOpenPartnersAndCodesClick}
                    className="inline-flex items-center gap-1.5 font-bold text-emerald-800 hover:text-emerald-950 underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                  >
                    <Handshake className="w-3.5 h-3.5 text-emerald-700" />
                    <span>الشركاء والأكواد النشطة</span>
                  </button>
                )}

                {onOpenTermsModal && (
                  <>
                    <span aria-hidden="true" className="text-stone-300">·</span>
                    <button
                      type="button"
                      onClick={onOpenTermsModal}
                      className="inline-flex items-center gap-1.5 font-bold text-rose-800 hover:text-rose-950 underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-700" />
                      <span>ميثاق وشروط المنصة (18-05)</span>
                    </button>
                  </>
                )}

                <span aria-hidden="true" className="text-stone-300">·</span>
                <button
                  type="button"
                  onClick={onOpenFrameworksClick}
                  className="inline-flex items-center gap-1 font-semibold text-stone-700 hover:text-stone-950 underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                >
                  <span>الأطر العلمية (7 مواد)</span>
                </button>
              </div>
            </div>

          </div>

          {/* Column 2: Editorial Hero Image Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl overflow-hidden border border-stone-200 shadow-md bg-stone-100 aspect-16/10 lg:aspect-4/3">
              <img
                src="/src/assets/images/hero_fashion_dz_1792944779084.jpg"
                alt="تشكيلة أزياء جزائرية راقية - رجال ونساء وأولاد"
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/30 to-transparent flex flex-col justify-end p-6 text-white">
                <span className="text-xs font-semibold text-amber-300 tracking-wide inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{seasonalSnap.phaseLabelAr} · كثافة {seasonalSnap.targetGsmRangeAr}</span>
                </span>
                <h3 className="text-lg font-bold text-white mt-1 leading-snug">
                  {seasonalSnap.blueprint.heroSubtitle}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-200 mt-2">
                  <span>برمجة فصول تلقائية 4/4</span>
                  <span aria-hidden="true">·</span>
                  <span>معاينة حضورية</span>
                  <span aria-hidden="true">·</span>
                  <span>المنصة لا تدفع لأي ضرر</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Full-width 4-Column Proof & Core Pillars Strip */}
        <div className="mt-12 pt-8 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-lg bg-stone-100 text-stone-800 shrink-0">
              <Shield className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-stone-900">المنصة لا تدفع لأي ضرر</h4>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                إخلاء مسؤولية صريح؛ المنصة أداة ربط وتنسيق معلوماتي، والمتسبب في الخطأ يتحمل جبر الضرر مباشرة.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-lg bg-stone-100 text-stone-800 shrink-0">
              <Package className="w-5 h-5 text-stone-800" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-stone-900">تنسيق بأطر علمية دقيقة</h4>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                معايرة المقاسات بالسنتيمتر (cm)، فحص كثافة الأقمشة GSM، ومحضر المعاينة الثنائية عند التسليم.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-lg bg-stone-100 text-stone-800 shrink-0">
              <Scale className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-stone-900">حصرياً داخل الجزائر (58 ولاية)</h4>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                ربط محلي خالص لشبكة تجار ومحلات الألبسة الجزائرية عبر شبكات الشحن السريع المعتمدة.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-lg bg-stone-100 text-stone-800 shrink-0">
              <Cpu className="w-5 h-5 text-stone-800" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-stone-900">ذكاء اصطناعي دوري كاشف للأخطاء</h4>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                فحص دوري للأطراف يكشف انحراف القياسات أو الرفض التعسفي مع عمولة منصبة قانوناً 1% إلى 1.5% جملة و 3% تجزئة.
              </p>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
});
