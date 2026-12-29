import React, { useState, useMemo } from 'react';
import { 
  Sparkles, 
  Search, 
  Store, 
  CheckCircle2, 
  ShieldCheck, 
  MapPin, 
  Phone, 
  MessageCircle, 
  ArrowRight, 
  BadgeCheck, 
  Truck, 
  Award, 
  Tag, 
  ExternalLink,
  SlidersHorizontal,
  X,
  Flame,
  ChevronRight
} from 'lucide-react';
import { Product, MerchantProfile, SpecialtyMatchItem } from '../types';
import { SPECIALTY_MATCH_CATEGORIES, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { maskAlgerianPhonePublic, sanitizeWhatsAppDigits, sanitizeTelHref } from '../utils/algerianPrivacy';
import { MerchantStoreScoreBars } from './MerchantComplianceProgressBar';

interface SpecializedMerchantMatcherProps {
  products: Product[];
  onOpenStore: (vendorId: string) => void;
  onSelectProduct: (product: Product) => void;
  onFilterCatalogBySearch?: (query: string) => void;
  currency?: AllowedCurrency;
}

export const SpecializedMerchantMatcher: React.FC<SpecializedMerchantMatcherProps> = ({
  products,
  onOpenStore,
  onSelectProduct,
  onFilterCatalogBySearch,
  currency = 'DZD'
}) => {
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<string>('spec-jeans');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // Match category based on query or selection
  const activeSpecialty = useMemo(() => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matched = SPECIALTY_MATCH_CATEGORIES.find(cat => 
        cat.keywords.some(kw => q.includes(kw.toLowerCase()) || kw.toLowerCase().includes(q)) ||
        cat.name.toLowerCase().includes(q)
      );
      if (matched) return matched;
    }
    return SPECIALTY_MATCH_CATEGORIES.find(c => c.id === selectedSpecialtyId) || SPECIALTY_MATCH_CATEGORIES[0];
  }, [searchQuery, selectedSpecialtyId]);

  // Primary Merchant
  const primaryMerchant: MerchantProfile | undefined = ALGERIAN_MERCHANT_PROFILES[activeSpecialty.primaryVendorId];

  // Supporting Specialist Merchants
  const supportingMerchants: MerchantProfile[] = useMemo(() => {
    return activeSpecialty.supportingVendorIds
      .map(id => ALGERIAN_MERCHANT_PROFILES[id])
      .filter((m): m is MerchantProfile => Boolean(m));
  }, [activeSpecialty]);

  // Matching products
  const matchingProducts: Product[] = useMemo(() => {
    const vIds = [activeSpecialty.primaryVendorId, ...activeSpecialty.supportingVendorIds];
    return products.filter(p => {
      const vendorMatch = vIds.includes(p.vendorId);
      const textMatch = activeSpecialty.keywords.some(kw => 
        p.name.toLowerCase().includes(kw.toLowerCase()) || 
        p.categoryLabel.toLowerCase().includes(kw.toLowerCase()) ||
        p.description.toLowerCase().includes(kw.toLowerCase())
      );
      return vendorMatch || textMatch;
    }).slice(0, 6);
  }, [products, activeSpecialty]);

  const handleApplyToCatalog = () => {
    if (onFilterCatalogBySearch) {
      onFilterCatalogBySearch(activeSpecialty.sampleItemsQuery);
      const el = document.getElementById('catalog-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-linear-to-b from-stone-900 via-stone-900 to-stone-950 text-white rounded-3xl p-5 sm:p-7 shadow-xl border border-stone-800 my-6 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 font-black text-xs inline-flex items-center gap-1 shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>مرشد التخصص وتوجيه المشتري الذكي</span>
            </span>
            <span className="text-[11px] text-stone-400 font-bold hidden sm:inline">
              دلالة مباشرة لأهل الصنعة والورشات
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>تبحث عن سروال جينز، بدلة رياضية، فستان، أو تريكو؟</span>
          </h2>
          <p className="text-xs text-stone-300 leading-relaxed max-w-2xl">
            حدّد ما تبحث عنه وسيدلك النظام فوراً إلى <strong className="text-amber-400">التاجر والورشة المتخصصة</strong> حصراً في هذا الصنف، مع عرض زملائه من تجار ذوي الاختصاص عبر الـ 58 ولاية لضمان أفضل سعر وجودة.
          </p>
        </div>

        {/* Quick query live search input */}
        <div className="w-full md:w-80 shrink-0">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="اكتب: جينز، بدلة رياضية، سرفيت..."
              className="w-full bg-stone-800/90 text-white placeholder-stone-400 text-xs rounded-xl pr-9 pl-8 py-2.5 border border-stone-700 focus:outline-hidden focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-medium transition-all"
            />
            <Search className="w-4 h-4 text-amber-400 absolute right-3 top-3 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-2.5 text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Specialization Quick Selector Chips */}
      <div className="relative z-10 py-4 flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth">
        <span className="text-xs text-stone-400 font-bold shrink-0 ml-1">
          التخصصات الرائجة:
        </span>
        {SPECIALTY_MATCH_CATEGORIES.map((cat) => {
          const isSelected = activeSpecialty.id === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedSpecialtyId(cat.id);
                setSearchQuery('');
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 border ${
                isSelected
                  ? 'bg-amber-400 text-stone-950 border-amber-300 shadow-md font-black scale-102'
                  : 'bg-stone-800/80 hover:bg-stone-800 text-stone-200 border-stone-700/80 hover:border-stone-600'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.name.split('(')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Specialty Guidance Container */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
        
        {/* Left Column: Top Verified Primary Specialist Merchant (7 cols) */}
        <div className="lg:col-span-7 bg-stone-800/70 border border-amber-500/30 rounded-2xl p-5 relative overflow-hidden backdrop-blur-xs flex flex-col justify-between">
          <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500/20 to-transparent w-full h-1" />
          
          <div className="space-y-4">
            {/* Badge Indicator */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[11px] font-black flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>التاجر المختص المباشر في هذا الصنف</span>
              </span>
              <span className="text-[11px] text-stone-300 font-mono bg-stone-900/80 px-2.5 py-0.5 rounded-md border border-stone-700">
                مطابق 100% لقانون 18-05
              </span>
            </div>

            {/* Merchant Identity */}
            {primaryMerchant ? (
              <div className="bg-stone-900/60 p-4 rounded-xl border border-stone-700/60 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-xl bg-amber-400 text-stone-950 font-black text-xl flex items-center justify-center shrink-0 shadow-md border-2 border-stone-800">
                      {primaryMerchant.storeName.slice(0, 2)}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-white">
                          {primaryMerchant.storeName}
                        </h3>
                        <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      </div>
                      <p className="text-xs text-amber-300/90 font-medium">
                        المسؤول: {primaryMerchant.ownerName}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-stone-400">
                        <span className="flex items-center gap-1 text-stone-300">
                          <MapPin className="w-3 h-3 text-amber-400" />
                          <span>{primaryMerchant.wilaya}</span>
                        </span>
                        <span>•</span>
                        <span className="text-emerald-400 font-bold tabular-nums">
                          دقة المقاسات: {primaryMerchant.cmComplianceRate}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Direct Store Button */}
                  <button
                    type="button"
                    onClick={() => onOpenStore(primaryMerchant.id)}
                    className="w-full sm:w-auto px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Store className="w-4 h-4" />
                    <span>دخول متجر الورشة</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="pt-2 border-t border-stone-800/80">
                  <MerchantStoreScoreBars
                    dark
                    compact
                    showTierText
                    reputationScore={primaryMerchant.reputationScore}
                    cmComplianceRate={primaryMerchant.cmComplianceRate}
                  />
                </div>
              </div>
            ) : (
              <div className="text-xs text-stone-400">جاري تحميل بيانات التاجر المختص...</div>
            )}

            {/* Specialization Specs Brief */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-stone-900/40 p-3.5 rounded-xl border border-stone-800">
              <div className="space-y-1">
                <span className="text-stone-400 text-[11px] block">نوع القماش المعتمد والوزن:</span>
                <span className="font-bold text-white block">{activeSpecialty.fabricSpecs}</span>
              </div>
              <div className="space-y-1">
                <span className="text-stone-400 text-[11px] block">متوسط الأسعار وسرعة الشحن:</span>
                <span className="font-bold text-amber-300 block">{activeSpecialty.estimatedPriceRangeDZD}</span>
              </div>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              {activeSpecialty.description}
            </p>
          </div>

          {/* Action Footer */}
          <div className="pt-4 mt-4 border-t border-stone-700/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {primaryMerchant && (
                <>
                  <a
                    href={sanitizeTelHref(primaryMerchant.phone)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 hover:bg-stone-700 text-stone-200 text-xs font-bold rounded-lg border border-stone-700 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>اتصال بالورشة المقبولة: {maskAlgerianPhonePublic(primaryMerchant.phone)}</span>
                  </a>
                  <a
                    href={`https://wa.me/${sanitizeWhatsAppDigits(primaryMerchant.whatsappPhone || primaryMerchant.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 text-xs font-bold rounded-lg border border-emerald-800/80 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                    <span>واتساب</span>
                  </a>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleApplyToCatalog}
              className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-extrabold underline underline-offset-4"
            >
              <span>حصر نتائج الكتالوج فقط على هذا التخصص</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column: Other Certified Specialist Merchants (5 cols) */}
        <div className="lg:col-span-5 bg-stone-800/50 border border-stone-700/80 rounded-2xl p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-black text-xs text-stone-200 flex items-center gap-1.5">
                <Store className="w-4 h-4 text-amber-400" />
                <span>تجار ذوو اختصاص معتمدون آخرون:</span>
              </span>
              <span className="text-[10px] text-stone-400 bg-stone-900 px-2 py-0.5 rounded-full border border-stone-700">
                {supportingMerchants.length} ورشات بديلة
              </span>
            </div>

            <div className="space-y-2.5">
              {supportingMerchants.map((merchant) => (
                <div
                  key={merchant.id}
                  className="p-3 bg-stone-900/80 hover:bg-stone-900 rounded-xl border border-stone-800 hover:border-amber-400/50 transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-xs text-white truncate">
                        {merchant.storeName}
                      </span>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    </div>
                    <p className="text-[11px] text-stone-400 truncate">
                      {merchant.wilaya} • {merchant.specialties.slice(0, 2).join('، ')}
                    </p>
                    <span className="text-[10px] text-amber-300/80 font-bold block">
                      تقييم المتجر: ⭐ {merchant.averageRating} ({merchant.completedOrdersCount} طلب مكتمل)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenStore(merchant.id)}
                    className="px-2.5 py-1.5 bg-stone-800 group-hover:bg-amber-400 group-hover:text-stone-950 text-stone-200 text-[11px] font-bold rounded-lg border border-stone-700 group-hover:border-amber-400 transition-all shrink-0 flex items-center gap-1"
                  >
                    <span>زيارة المتجر</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}

              {supportingMerchants.length === 0 && (
                <div className="p-4 text-center text-xs text-stone-400 bg-stone-900/40 rounded-xl">
                  التاجر الرئيسي هو المتخصص المعتمد الأول حالياً في قاعدة بيانات المنصة لهذا الصنف.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-stone-800 text-[11px] text-stone-400 flex items-center justify-between">
            <span>كل الورشات معتمدة بالسجل التجاري أو بطاقة الحرفي</span>
            <span className="text-emerald-400 font-bold">100% جزائرية 🇩🇿</span>
          </div>
        </div>

      </div>

      {/* Direct Products Preview Carousel for this Specialty */}
      {matchingProducts.length > 0 && (
        <div className="relative z-10 mt-6 pt-5 border-t border-stone-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-amber-400 uppercase tracking-wider">
                معاينة مباشرة
              </span>
              <span className="text-xs font-bold text-stone-300">
                سلع متوفرة حالياً من تجار هذا التخصص:
              </span>
            </div>
            <button
              type="button"
              onClick={handleApplyToCatalog}
              className="text-xs text-stone-400 hover:text-white font-bold flex items-center gap-1"
            >
              <span>عرض الكل في الكتالوج ({matchingProducts.length}+)</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {matchingProducts.map((prod) => (
              <div
                key={prod.id}
                onClick={() => onSelectProduct(prod)}
                className="bg-stone-800/80 hover:bg-stone-800 p-3 rounded-2xl border border-stone-700/80 hover:border-amber-400/60 transition-all cursor-pointer flex gap-3 group"
              >
                <div className="w-20 h-20 rounded-xl bg-stone-900 overflow-hidden shrink-0 border border-stone-700">
                  <img
                    src={prod.image?.trim() || '/src/assets/images/mens_blazer_suit_1794586805012.jpg'}
                    alt={prod.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/src/assets/images/fashion_men_collection_1792944779026.jpg';
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] text-amber-400 font-bold block truncate">
                      {prod.vendorName}
                    </span>
                    <h4 className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">
                      {prod.name}
                    </h4>
                    <p className="text-[10px] text-stone-400 truncate mt-0.5">
                      {prod.fabric}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs font-black text-emerald-400">
                      {prod.saleType === 'wholesale'
                        ? formatCurrencyPrice(prod.wholesalePriceDZD || prod.retailPriceDZD, currency).formatted
                        : formatCurrencyPrice(prod.retailPriceDZD, currency).formatted}
                      {prod.saleType === 'wholesale' && (
                        <span className="text-[9px] text-stone-400 font-normal mr-1">/سيريا</span>
                      )}
                    </span>
                    <span className="text-[10px] bg-stone-900 text-stone-300 px-2 py-0.5 rounded-md border border-stone-700">
                      طلب ومعاينة
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
