import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Mic,
  MicOff,
  Search,
  Sparkles,
  X,
  MapPin,
  Layers,
  ShoppingCart,
  Eye,
  ShieldAlert,
  RotateCcw,
  Check,
  Tag,
} from 'lucide-react';
import { ClothingCategory, Product, SaleType } from '../types';
import { ALGERIAN_WILAYAS, INITIAL_PRODUCTS } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import {
  parseVoiceSearchIntent,
  searchCatalogWithVoiceFilters,
} from '../utils/voiceSearchParser';

export interface VoiceAppliedFilters {
  query: string;
  category: 'all' | ClothingCategory;
  wilaya: string;
  saleType: 'all' | SaleType;
}

interface VoiceSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTranscript?: (query: string) => void;
  onApplyFilters?: (filters: VoiceAppliedFilters) => void;
  products?: Product[];
  currency?: AllowedCurrency;
  onSelectProduct?: (product: Product) => void;
  onAddToCart?: (product: Product, quantity: number, type: SaleType, selectedSize?: string, selectedColor?: string) => void;
}

const VOICE_DEMO_PHRASES = [
  { label: 'كاراكو نسائي في الجزائر العاصمة', phrase: 'كاراكو نسائي في الجزائر العاصمة' },
  { label: 'بدلة رجالية قطنية في البليدة', phrase: 'بدلة رجالية قطنية في البليدة' },
  { label: 'سيريات قمصان جملة في العلمة سطيف', phrase: 'سيريات قمصان جملة في العلمة سطيف' },
  { label: 'طقم أطفال قطني في البليدة', phrase: 'طقم أطفال قطني في البليدة' },
];

export const VoiceSearchModal: React.FC<VoiceSearchModalProps> = ({
  isOpen,
  onClose,
  onTranscript,
  onApplyFilters,
  products = INITIAL_PRODUCTS,
  currency = 'DZD',
  onSelectProduct,
  onAddToCart,
}) => {
  const recognitionRef = useRef<any>(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | ClothingCategory>('all');
  const [selectedWilaya, setSelectedWilaya] = useState<string>('all');
  const [selectedSaleType, setSelectedSaleType] = useState<'all' | SaleType>('all');
  const [parsedKeywords, setParsedKeywords] = useState('');
  const [prohibitedWarning, setProhibitedWarning] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  };

  // Parse spoken or edited text into Category + Wilaya + SaleType + Keywords
  const applySmartIntentFromText = (text: string) => {
    setTranscript(text);
    const intent = parseVoiceSearchIntent(text);
    if (intent.prohibitedMatch) {
      setProhibitedWarning(
        `الخط الأحمر (القانون الجزائري 18-05): المنصة مخصصة حصراً للملابس والأنسجة؛ تم حجب البحث عن «${intent.prohibitedMatch}».`
      );
      setParsedKeywords('');
      return;
    }

    setProhibitedWarning(null);
    setSelectedCategory(intent.category);
    setSelectedWilaya(intent.wilaya);
    setSelectedSaleType(intent.saleType);
    setParsedKeywords(intent.cleanedQuery);
  };

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg('المتصفح لا يدعم التعرف الصوتي المباشر؛ يمكنك كتابة طلبك أو اختيار الفئة والولاية أدناه للحصول على نتائج فورية.');
      return;
    }

    stopListening();

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = 'ar-DZ';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
        setErrorMsg(null);
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        applySmartIntentFromText(currentTranscript);
      };

      recognition.onerror = (e: any) => {
        setIsListening(false);
        if (e.error !== 'no-speech' && e.error !== 'aborted') {
          setErrorMsg('تعذر التقاط الصوت بوضوح. يمكنك المحاولة مجدداً أو الكتابة وتعديل الفلاتر يدوياً أدناه.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setErrorMsg('يرجى السماح بصلاحية الميكروفون أو استخدام الإدخال المباشر وفلاتر الفئة والولاية.');
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      return;
    }
    startListening();
    return () => {
      stopListening();
    };
  }, [isOpen]);

  const handleResetFilters = () => {
    setTranscript('');
    setParsedKeywords('');
    setSelectedCategory('all');
    setSelectedWilaya('all');
    setSelectedSaleType('all');
    setProhibitedWarning(null);
    setErrorMsg(null);
  };

  // Real-time catalog matching based on active Category, Wilaya, SaleType & keywords
  const matchingProducts = useMemo(() => {
    if (prohibitedWarning) return [];
    const activeQuery = parsedKeywords.trim() || (!selectedCategory || selectedCategory === 'all' ? transcript.trim() : '');
    return searchCatalogWithVoiceFilters(products, {
      query: activeQuery,
      category: selectedCategory,
      wilaya: selectedWilaya,
      saleType: selectedSaleType,
    });
  }, [products, parsedKeywords, transcript, selectedCategory, selectedWilaya, selectedSaleType, prohibitedWarning]);

  const hasActiveCriteria =
    Boolean(transcript.trim()) ||
    Boolean(parsedKeywords.trim()) ||
    selectedCategory !== 'all' ||
    selectedWilaya !== 'all' ||
    selectedSaleType !== 'all';

  const handleApplyToCatalog = () => {
    if (prohibitedWarning) return;
    const effectiveQuery = parsedKeywords.trim();
    if (onApplyFilters) {
      onApplyFilters({
        query: effectiveQuery,
        category: selectedCategory,
        wilaya: selectedWilaya,
        saleType: selectedSaleType,
      });
    } else if (onTranscript) {
      onTranscript(effectiveQuery || transcript.trim());
    }
    stopListening();
    onClose();
  };

  const handleQuickAdd = (product: Product) => {
    if (!onAddToCart) return;
    onAddToCart(
      product,
      1,
      product.saleType,
      product.sizes?.[0] || 'M',
      product.colors?.[0] || 'عادي'
    );
    setAddedProductId(product.id);
    setTimeout(() => setAddedProductId(null), 1500);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      dir="rtl"
    >
      <div className="relative bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-7 shadow-2xl border border-stone-200 space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-4">
          <div className="space-y-1 text-right">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-black border border-amber-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>محرك البحث الصوتي الذكي بالدارجة والفصحى · 58 ولاية</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-stone-900">
              ابحث بصوتك حسب الفئة والولاية وشاهد النتائج المتوافقة فوراً
            </h3>
          </div>

          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="p-2 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-full transition-colors shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Microphone Control + Editable Transcript Input */}
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-stone-50 border border-stone-200 rounded-2xl p-4">
          <div className="relative shrink-0">
            {isListening && (
              <div className="absolute -inset-2.5 rounded-full bg-rose-500/20 animate-ping" />
            )}
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                isListening
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                  : 'bg-stone-900 text-amber-400 hover:bg-stone-800'
              }`}
              title={isListening ? 'إيقاف الاستماع' : 'تشغيل الميكروفون'}
            >
              {isListening ? (
                <Mic className="w-7 h-7 animate-bounce" />
              ) : (
                <MicOff className="w-7 h-7 text-amber-300" />
              )}
            </button>
          </div>

          <div className="flex-1 w-full space-y-2 text-right">
            <div className="flex items-center justify-between text-xs">
              <span className="font-black text-stone-900">
                {isListening ? 'جاري الاستماع لصوتك... تكلم الآن' : 'انطق طلبك أو عدّل النص مباشرة'}
              </span>
              {hasActiveCriteria && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[11px] font-bold text-stone-500 hover:text-rose-700 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>إعادة ضبط</span>
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={transcript}
                onChange={(e) => applySmartIntentFromText(e.target.value)}
                placeholder="مثال: بدلة رجالية صوف في البليدة، أو كاراكو نسائي في العاصمة..."
                className="w-full pr-9 pl-3 py-2.5 text-sm bg-white border border-stone-300 rounded-xl text-stone-900 font-bold focus:outline-none focus:border-stone-900"
              />
            </div>

            {/* Voice Quick Example Presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-0.5">
              <span className="text-[10px] text-stone-500 font-bold shrink-0">جرّب نطق:</span>
              {VOICE_DEMO_PHRASES.map((demo) => (
                <button
                  key={demo.label}
                  type="button"
                  onClick={() => applySmartIntentFromText(demo.phrase)}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 border border-stone-200 hover:border-amber-300 text-[11px] font-semibold text-stone-700 whitespace-nowrap transition-colors"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Smart Extracted & Manual Filters: Category + 58 Wilayas + Sale Type */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Category Filter */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-1.5">
            <label className="font-bold text-stone-700 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-700" />
              <span>الفئة المستخرجة:</span>
            </label>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'men', label: 'رجال' },
                { id: 'women', label: 'نساء' },
                { id: 'kids', label: 'أطفال' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id as 'all' | ClothingCategory)}
                  className={`py-1.5 rounded-lg font-bold transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-stone-900 text-amber-300'
                      : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* 58-Wilaya Filter */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-1.5">
            <label className="font-bold text-stone-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-600" />
              <span>الولاية (58 ولاية):</span>
            </label>
            <select
              value={selectedWilaya}
              onChange={(e) => setSelectedWilaya(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-900 focus:outline-none focus:border-stone-900"
            >
              <option value="all">كل الولايات (58 ولاية)</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          {/* Sale Type Filter */}
          <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-1.5">
            <label className="font-bold text-stone-700 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-emerald-700" />
              <span>صيغة الشراء:</span>
            </label>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'retail', label: 'تجزئة' },
                { id: 'wholesale', label: 'جملة' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedSaleType(st.id as 'all' | SaleType)}
                  className={`py-1.5 rounded-lg font-bold transition-colors ${
                    selectedSaleType === st.id
                      ? 'bg-emerald-800 text-white'
                      : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Law 18-05 Red-Line Warning or Mic Error */}
        {prohibitedWarning && (
          <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-xl text-xs font-bold text-rose-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{prohibitedWarning}</span>
          </div>
        )}

        {errorMsg && !prohibitedWarning && (
          <div className="text-xs text-amber-900 font-bold bg-amber-50 p-2.5 rounded-xl border border-amber-200">
            {errorMsg}
          </div>
        )}

        {/* Instant Matching Catalog Results */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-stone-100 pb-2">
            <span className="font-black text-stone-900">
              النتائج الفورية المتوافقة مع الكتالوج ({matchingProducts.length} منتج)
            </span>
            {parsedKeywords && (
              <span className="text-[11px] text-stone-500">
                كلمات مطابقة: <strong className="text-stone-800">{parsedKeywords}</strong>
              </span>
            )}
          </div>

          {matchingProducts.length === 0 ? (
            <div className="p-6 bg-stone-50 rounded-2xl border border-stone-200 text-center space-y-2">
              <p className="text-xs font-bold text-stone-700">
                لا توجد قطع مطابقة تماماً لهذه التركيبة من الفئة والولاية والكلمات.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-3.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-800 hover:bg-stone-100"
              >
                عرض جميع المنتجات بالكتالوج
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
              {matchingProducts.slice(0, 6).map((product) => {
                const isWholesale = product.saleType === 'wholesale';
                const priceDZD = isWholesale
                  ? product.wholesalePriceDZD || product.retailPriceDZD
                  : product.retailPriceDZD;
                const priceInfo = formatCurrencyPrice(priceDZD, currency);
                const imgSrc = product.image?.trim() || null;
                const isJustAdded = addedProductId === product.id;

                return (
                  <div
                    key={product.id}
                    className="p-3 bg-white border border-stone-200 hover:border-stone-400 rounded-2xl flex items-center gap-3 transition-all text-right"
                  >
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={product.name}
                        className="w-16 h-16 rounded-xl object-cover bg-stone-100 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                        <span className="text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 truncate">
                          {product.originWilaya}
                        </span>
                        <span className="text-stone-500 shrink-0">
                          {product.categoryLabel}
                        </span>
                      </div>

                      <h4 className="text-xs font-black text-stone-900 line-clamp-1">
                        {product.name}
                      </h4>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-xs font-black text-emerald-800 tabular-nums">
                          {priceInfo.formatted}
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          {onSelectProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                stopListening();
                                onClose();
                                onSelectProduct(product);
                              }}
                              className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
                              title="معاينة التفاصيل بالسنتيمتر"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onAddToCart && (
                            <button
                              type="button"
                              onClick={() => handleQuickAdd(product)}
                              className={`px-2 py-1.5 rounded-lg text-[10px] font-black transition-colors flex items-center gap-1 ${
                                isJustAdded
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-stone-900 hover:bg-stone-800 text-amber-300'
                              }`}
                            >
                              {isJustAdded ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>أُضيف</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="w-3 h-3" />
                                  <span>للسلة</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-stone-100">
          <button
            type="button"
            disabled={Boolean(prohibitedWarning)}
            onClick={handleApplyToCatalog}
            className="flex-1 py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Search className="w-4 h-4 text-amber-400" />
            <span>
              تطبيق الفلاتر وعرض النتائج في الكتالوج ({matchingProducts.length})
            </span>
          </button>

          <button
            type="button"
            onClick={isListening ? stopListening : startListening}
            className="py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold"
          >
            {isListening ? 'إيقاف الميكروفون' : 'تحدث مجدداً'}
          </button>
        </div>
      </div>
    </div>
  );
};

