import React, { useState, useMemo, useEffect, useRef, Suspense, lazy } from 'react';
import { Search, SlidersHorizontal, Eye, ShoppingCart, Check, Star, BadgeCheck, Phone, MessageCircle, ShieldCheck, MapPin, ExternalLink, Sparkles, Building2, Store, Radio, Mic, MicOff, Scale, Ban, Layers, Package, Barcode, QrCode, CreditCard, Printer, Copy, X, Sun, Snowflake, Flower2, Leaf, Info, ChevronDown, ChevronUp, Camera, PlusCircle, Bell, BellRing, Tag, Zap, Upload, Image as ImageIcon, ShieldAlert, Trash2, TrendingDown, Flame, Calendar, RefreshCw, Bot, Users, CheckCircle2, Globe } from 'lucide-react';
import { Product, ClothingCategory, SaleType, MerchantArrivalPost, AiSeasonalTrendingFilterResult, AiSeasonalTrendingItemInsight, SeasonalTriSatisfactionReport } from '../types';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';
import {
  maskAlgerianPhonePublic,
  sanitizePublicMerchandiseText,
  sanitizeWhatsAppDigits,
  sanitizeTelHref,
} from '../utils/algerianPrivacy';
import { isLawfulPublicClothingProduct } from '../utils/statutoryGuardrailEngine';
import { FadeInImage } from './FadeInImage';
import {
  SeasonalFilter,
  SeasonId,
  SeasonalAutopilotMode,
  AudienceGroupFilter,
  SEASONAL_BLUEPRINTS,
  SEASONAL_MODE_EVENT,
  classifyProductSeason,
  getCurrentAlgerianSeasonalSnapshot,
  detectSeasonFromDeviceDate,
  getStoredSeasonalMode,
  setStoredSeasonalMode,
  scoreProductForSeason,
  isProductRecommendedForSeason,
  matchesAudienceGroup,
  getSeasonalPublishRuleLabel,
} from '../utils/seasonalEngine';

export type { SeasonalFilter, SeasonId };
export const AI_SEASONAL_REPORTS = SEASONAL_BLUEPRINTS;
export const getProductSeason = classifyProductSeason;
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { TrustBadge } from './TrustBadge';
const SpecializedMerchantMatcher = lazy(() =>
  import('./SpecializedMerchantMatcher').then((m) => ({ default: m.SpecializedMerchantMatcher }))
);
import { generateAlgerianEAN13, formatBarcodeDisplay } from '../utils/algerianBarcode';
import { BarcodeVisual } from './BarcodeVisual';
import { LoadingSkeleton } from './LoadingSkeleton';
const SmartOrderDemandPredictor = lazy(() =>
  import('./SmartOrderDemandPredictor').then((m) => ({ default: m.SmartOrderDemandPredictor }))
);
const MerchantClothingJournalAndBuyerPreviewHub = lazy(() =>
  import('./MerchantClothingJournalAndBuyerPreviewHub').then((m) => ({
    default: m.MerchantClothingJournalAndBuyerPreviewHub,
  }))
);
import { linkActivePromoCode, getLinkedPromoCode } from '../utils/promoCodes';
import { ALGERIAN_WILAYAS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { MerchantStoreScoreBars } from './MerchantComplianceProgressBar';
import {
  parseVoiceSearchIntent,
  matchesWilayaSelection,
  normalizeArabicText,
  matchesArabicQueryWithSynonyms,
} from '../utils/voiceSearchParser';
import {
  buildPredictiveSuggestions,
  PREDICTIVE_QUICK_PROMPTS,
  splitHighlightSegments,
  PredictiveStoreSuggestion,
  PredictiveProductSuggestion,
} from '../utils/predictiveSearch';

async function resizeImageFileToDataUrl(file: File, maxDim = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('فشل قراءة الصورة'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

interface ProductCatalogProps {
  products: Product[];
  selectedCategory: 'all' | ClothingCategory;
  setSelectedCategory: (cat: 'all' | ClothingCategory) => void;
  selectedSaleType: 'all' | SaleType;
  setSelectedSaleType: (type: 'all' | SaleType) => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  selectedWilaya?: string;
  setSelectedWilaya?: (w: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number, type: SaleType, selectedSize?: string, selectedColor?: string) => void;
  onOpenMerchantStore?: (vendorId: string) => void;
  onOpenCallbackModal?: (product: Product) => void;
  onOpenLegalSanitization?: () => void;
  onOpenBarcodeHub?: () => void;
  onOpenPublishModal?: () => void;
  onOpenVendorPhotoSpace?: () => void;
  inspectionStats?: Record<string, { views: number; photoInspections: number }>;
  isProductTracked?: (productId: string) => boolean;
  onToggleTrackProduct?: (product: Product) => void;
  onOpenPriceWatchBot?: () => void;
  onProductPublished?: (product: Product) => void;
  currency?: AllowedCurrency;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  selectedCategory,
  setSelectedCategory,
  selectedSaleType,
  setSelectedSaleType,
  searchQuery: controlledSearchQuery,
  setSearchQuery: setControlledSearchQuery,
  selectedWilaya: controlledWilaya,
  setSelectedWilaya: setControlledWilaya,
  onSelectProduct,
  onAddToCart,
  onOpenMerchantStore,
  onOpenCallbackModal,
  onOpenLegalSanitization,
  onOpenBarcodeHub,
  onOpenPublishModal,
  onOpenVendorPhotoSpace,
  inspectionStats = {},
  isProductTracked,
  onToggleTrackProduct,
  onOpenPriceWatchBot,
  onProductPublished,
  currency = 'DZD',
}) => {
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [localSelectedWilaya, setLocalSelectedWilaya] = useState<string>('all');
  const searchQuery = controlledSearchQuery !== undefined ? controlledSearchQuery : localSearchQuery;
  const setSearchQuery = setControlledSearchQuery || setLocalSearchQuery;
  const selectedWilaya = controlledWilaya !== undefined ? controlledWilaya : localSelectedWilaya;
  const setSelectedWilaya = setControlledWilaya || setLocalSelectedWilaya;
  const [selectedGarmentType, setSelectedGarmentType] = useState<'all' | 'suits' | 'shirts' | 'denim' | 'dresses' | 'traditional' | 'outerwear' | 'sport_knit' | 'kids_sets'>('all');
  const [selectedFabric, setSelectedFabric] = useState<'all' | 'cotton' | 'linen' | 'crepe' | 'wool' | 'denim' | 'silk' | 'velvet'>('all');
  const [selectedPriceBand, setSelectedPriceBand] = useState<'all' | 'under_3000' | '3000_7000' | '7000_15000' | 'over_15000'>('all');
  const [showVoicePanel, setShowVoicePanel] = useState(false);
  const [showVisualSearchPanel, setShowVisualSearchPanel] = useState(false);
  const [showSeasonalAiPanel, setShowSeasonalAiPanel] = useState(false);
  const [activeCardPhotos, setActiveCardPhotos] = useState<Record<string, string>>({});
  const [brokenCardImages, setBrokenCardImages] = useState<Record<string, boolean>>({});
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceErrorMsg, setVoiceErrorMsg] = useState<string | null>(null);
  const [voiceDialect, setVoiceDialect] = useState<'ar-DZ' | 'ar-SA'>('ar-DZ');
  const [voiceInterimTranscript, setVoiceInterimTranscript] = useState<string>('');
  const [lastVoiceIntentSummary, setLastVoiceIntentSummary] = useState<{
    transcript: string;
    appliedLabels: string[];
  } | null>(null);
  const speechRecognitionRef = useRef<any>(null);
  const isSpeechApiSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  const [viewingBarcodeProduct, setViewingBarcodeProduct] = useState<Product | null>(null);
  const [copiedBarcode, setCopiedBarcode] = useState(false);
  const [isDemandPredictorOpen, setIsDemandPredictorOpen] = useState(false);
  const [autopilotMode, setAutopilotMode] = useState<SeasonalAutopilotMode>(() => getStoredSeasonalMode());
  const seasonalSnapshot = useMemo(() => getCurrentAlgerianSeasonalSnapshot(autopilotMode), [autopilotMode]);
  const [deviceSeasonContext, setDeviceSeasonContext] = useState(() => detectSeasonFromDeviceDate(new Date()));
  const [selectedSeason, setSelectedSeason] = useState<SeasonalFilter>('all');
  const [selectedAudience, setSelectedAudience] = useState<AudienceGroupFilter>('all');
  const [autoSeasonSort, setAutoSeasonSort] = useState<boolean>(true);
  const [strictSeasonalPublishOnly, setStrictSeasonalPublishOnly] = useState<boolean>(false);
  const [showAISeasonalReport, setShowAISeasonalReport] = useState<boolean>(true);
  const [triSatisfactionReport, setTriSatisfactionReport] = useState<SeasonalTriSatisfactionReport | null>(null);
  const [isRunningTriScan, setIsRunningTriScan] = useState<boolean>(false);
  const [triScanError, setTriScanError] = useState<string | null>(null);
  const [marketScanQuery, setMarketScanQuery] = useState<string>('');
  const [aiTrendingFilterMode, setAiTrendingFilterMode] = useState<'prioritize' | 'trending_only' | 'off'>('prioritize');
  const [aiTrendingResult, setAiTrendingResult] = useState<AiSeasonalTrendingFilterResult | null>(null);
  const [aiTrendingLoading, setAiTrendingLoading] = useState<boolean>(false);
  const [aiTrendingError, setAiTrendingError] = useState<string | null>(null);
  const aiTrendingCacheRef = useRef<Record<string, AiSeasonalTrendingFilterResult>>({});
  const aiTrendingRequestSeqRef = useRef<number>(0);
  const aiTrendingAbortRef = useRef<AbortController | null>(null);

  // Predictive Search State (أسماء المتاجر والمنتجات أثناء الكتابة)
  const searchBoxContainerRef = useRef<HTMLDivElement | null>(null);
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [storeRegistryVersion, setStoreRegistryVersion] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('dz_catalog_recent_searches');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 5).map((s) => String(s)) : [];
    } catch {
      return [];
    }
  });

  const fetchTriSatisfactionStatus = async () => {
    try {
      const res = await fetch('/api/seasonal-market/tri-satisfaction-status');
      const data = await safeReadJsonBody<SeasonalTriSatisfactionReport>(res);
      if (res.ok && data?.success) {
        setTriSatisfactionReport(data);
      }
    } catch {
      // keep existing state on transient error
    }
  };

  useEffect(() => {
    const syncMode = () => setAutopilotMode(getStoredSeasonalMode());
    const bumpStoreRegistry = () => {
      setStoreRegistryVersion((v) => v + 1);
      void fetchTriSatisfactionStatus();
    };
    const handleTriSynced = (ev: Event) => {
      const customEv = ev as CustomEvent<SeasonalTriSatisfactionReport>;
      if (customEv.detail?.success) {
        setTriSatisfactionReport(customEv.detail);
      } else {
        void fetchTriSatisfactionStatus();
      }
    };
    const handleClickOutside = (ev: MouseEvent) => {
      if (searchBoxContainerRef.current && !searchBoxContainerRef.current.contains(ev.target as Node)) {
        setIsSearchDropdownOpen(false);
        setActiveSuggestionIndex(-1);
      }
    };
    void fetchTriSatisfactionStatus();
    window.addEventListener(SEASONAL_MODE_EVENT, syncMode);
    window.addEventListener('dz_merchant_store_registered', bumpStoreRegistry);
    window.addEventListener('dz_platform_updated_acquired', bumpStoreRegistry);
    window.addEventListener('dz_seasonal_robots_ai_google_synced', handleTriSynced);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener(SEASONAL_MODE_EVENT, syncMode);
      window.removeEventListener('dz_merchant_store_registered', bumpStoreRegistry);
      window.removeEventListener('dz_platform_updated_acquired', bumpStoreRegistry);
      window.removeEventListener('dz_seasonal_robots_ai_google_synced', handleTriSynced);
      document.removeEventListener('mousedown', handleClickOutside);
      aiTrendingAbortRef.current?.abort();
    };
  }, []);

  const handleRunTriSatisfactionScan = async () => {
    setIsRunningTriScan(true);
    setTriScanError(null);
    try {
      const focusSeason = selectedSeason === 'all' ? seasonalSnapshot.currentSeason : selectedSeason;
      const res = await fetch('/api/seasonal-market/run-robots-ai-google-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusSeason,
          buyerRequirementQuery: marketScanQuery.trim(),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setTriScanError(data?.error || 'تعذر تشغيل فحص الروبوتات والذكاء الاصطناعي وڨوڨل لمتطلبات السوق.');
        return;
      }
      setTriSatisfactionReport(data as SeasonalTriSatisfactionReport);
    } catch {
      setTriScanError('حدث خطأ في الاتصال بغرفة الروبوتات والذكاء الاصطناعي وڨوڨل.');
    } finally {
      setIsRunningTriScan(false);
    }
  };

  const handleChangeAutopilotMode = (mode: SeasonalAutopilotMode) => {
    setAutopilotMode(mode);
    setStoredSeasonalMode(mode);
    fetch('/api/platform/seasonal-calibration/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    }).catch(() => {});
  };

  const runAiSeasonalTrendingFilter = async (options?: { forceRefresh?: boolean; seasonOverride?: SeasonalAutopilotMode }) => {
    if (products.length === 0) return;
    const freshDeviceCtx = detectSeasonFromDeviceDate(new Date());
    setDeviceSeasonContext(freshDeviceCtx);

    const requestedSeason =
      options?.seasonOverride ??
      (selectedSeason !== 'all' ? selectedSeason : autopilotMode);

    const cacheKey = `${requestedSeason}|${freshDeviceCtx.monthDayCode}|${selectedCategory}|${selectedAudience}|${selectedSaleType}|${selectedWilaya}|${products.length}`;
    if (!options?.forceRefresh && aiTrendingCacheRef.current[cacheKey]) {
      aiTrendingAbortRef.current?.abort();
      setAiTrendingResult(aiTrendingCacheRef.current[cacheKey]);
      setAiTrendingError(null);
      setAiTrendingLoading(false);
      return;
    }

    aiTrendingAbortRef.current?.abort();
    const controller = new AbortController();
    aiTrendingAbortRef.current = controller;

    const requestSeq = ++aiTrendingRequestSeqRef.current;
    setAiTrendingLoading(true);
    setAiTrendingError(null);

    try {
      const catalogSummary = products
        .filter((p) => {
          const okCat = selectedCategory === 'all' || p.category === selectedCategory;
          const okAud = matchesAudienceGroup(p.category, selectedAudience);
          const okType = selectedSaleType === 'all' || p.saleType === selectedSaleType;
          const okWil = matchesWilayaSelection(p, selectedWilaya);
          return okCat && okAud && okType && okWil;
        })
        .map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          categoryLabel: p.categoryLabel,
          fabric: p.fabric,
          gsm: p.fabricSpecs?.gsmDensity,
          recommendedSeason: p.fabricSpecs?.recommendedSeason,
          saleType: p.saleType,
          originWilaya: p.originWilaya,
          retailPriceDZD: p.retailPriceDZD,
          wholesalePriceDZD: p.wholesalePriceDZD,
          stock: p.stock,
          rating: p.vendorReputation?.averageRating,
        }));

      const payloadCatalog = catalogSummary.length > 0
        ? catalogSummary
        : products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            categoryLabel: p.categoryLabel,
            fabric: p.fabric,
            gsm: p.fabricSpecs?.gsmDensity,
            recommendedSeason: p.fabricSpecs?.recommendedSeason,
            saleType: p.saleType,
            originWilaya: p.originWilaya,
            retailPriceDZD: p.retailPriceDZD,
            wholesalePriceDZD: p.wholesalePriceDZD,
            stock: p.stock,
            rating: p.vendorReputation?.averageRating,
          }));

      const res = await fetch('/api/ai/seasonal-trending-filter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          deviceDateIso: freshDeviceCtx.deviceDateIso,
          deviceDateDisplayAr: freshDeviceCtx.deviceDateFormattedAr,
          requestedSeason,
          selectedCategory,
          selectedAudience,
          selectedSaleType,
          selectedWilaya,
          catalogSummary: payloadCatalog,
          forceRefresh: Boolean(options?.forceRefresh),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (requestSeq !== aiTrendingRequestSeqRef.current) return;

      if (!res.ok || !data?.success) {
        setAiTrendingError(data?.error || 'تعذر تحديث ترشيحات الذكاء الاصطناعي للموسم الحالي.');
        return;
      }

      aiTrendingCacheRef.current[cacheKey] = data as AiSeasonalTrendingFilterResult;
      setAiTrendingResult(data as AiSeasonalTrendingFilterResult);
    } catch (err: any) {
      if (err?.name === 'AbortError' || controller.signal.aborted || requestSeq !== aiTrendingRequestSeqRef.current) {
        return;
      }
      setAiTrendingError('تعذر الاتصال بمحرك الذكاء الاصطناعي لترشيحات الموسم.');
    } finally {
      if (requestSeq === aiTrendingRequestSeqRef.current) {
        setAiTrendingLoading(false);
      }
    }
  };

  useEffect(() => {
    if (aiTrendingFilterMode === 'off') return;
    const timer = window.setTimeout(() => {
      void runAiSeasonalTrendingFilter();
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTrendingFilterMode, autopilotMode, selectedSeason, selectedCategory, selectedAudience, selectedSaleType, selectedWilaya, products.length]);

  // Multi-Image Visual Search & Buyer Comfort State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedVisualImages, setUploadedVisualImages] = useState<Array<{ dataUrl: string; label: string }>>([]);
  const [visualDemandType, setVisualDemandType] = useState<string>('');
  const [isAnalyzingVisual, setIsAnalyzingVisual] = useState(false);
  const [visualMatchedIds, setVisualMatchedIds] = useState<string[] | null>(null);
  const [visualAnalysisResult, setVisualAnalysisResult] = useState<{
    aiEngineUsed: string;
    detectedStyleAr: string;
    detectedGarmentType: string;
    recommendedFabrics: string[];
    marketDemandAdvice: string;
    buyerComfortTip: string;
  } | null>(null);
  const [visualSearchError, setVisualSearchError] = useState<string | null>(null);
  const [cmGuaranteedOnly, setCmGuaranteedOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [trackedOnly, setTrackedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'rating' | 'stock'>('default');
  const [linkedPromoCode, setLinkedPromoCode] = useState<string | null>(() => getLinkedPromoCode());
  const [visibleLimit, setVisibleLimit] = useState<number>(6);
  const [activeCatalogSection, setActiveCatalogSection] = useState<
    'catalog-specialized-merchants' | 'catalog-filters-bar' | 'catalog-seasonal-ai' | 'catalog-products-grid' | 'merchant-clothing-journal-hub'
  >('catalog-products-grid');
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev'>('next');
  const prevCategoryRankRef = useRef<number>(0);

  const computeCategoryRank = (
    cat: 'all' | ClothingCategory,
    aud: AudienceGroupFilter,
    sale: 'all' | SaleType,
    garment: string,
    season: SeasonalFilter
  ) => {
    const catRank = cat === 'all' ? (aud === 'adults' ? 1 : 0) : cat === 'men' ? 2 : cat === 'women' ? 3 : 4;
    const saleRank = sale === 'all' ? 0 : sale === 'retail' ? 10 : 20;
    const seasonRank =
      season === 'all' ? 0 : season === 'autumn' ? 100 : season === 'winter' ? 200 : season === 'spring' ? 300 : 400;
    const garmentRank = garment === 'all' ? 0 : garment.charCodeAt(0);
    return catRank + saleRank + seasonRank + garmentRank;
  };

  useEffect(() => {
    const nextRank = computeCategoryRank(
      selectedCategory,
      selectedAudience,
      selectedSaleType,
      selectedGarmentType,
      selectedSeason
    );
    if (nextRank < prevCategoryRankRef.current) {
      setSlideDirection('prev');
    } else {
      setSlideDirection('next');
    }
    prevCategoryRankRef.current = nextRank;
  }, [selectedCategory, selectedAudience, selectedSaleType, selectedGarmentType, selectedSeason]);

  const jumpToCatalogSection = (
    sectionId:
      | 'catalog-specialized-merchants'
      | 'catalog-filters-bar'
      | 'catalog-seasonal-ai'
      | 'catalog-products-grid'
      | 'merchant-clothing-journal-hub'
  ) => {
    setActiveCatalogSection(sectionId);
    if (typeof document === 'undefined') return;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const catalogGridTransitionKey = `${selectedCategory}|${selectedAudience}|${selectedSaleType}|${selectedGarmentType}|${selectedSeason}|${selectedWilaya}|${sortBy}|${inStockOnly}|${trackedOnly}`;

  useEffect(() => {
    setVisibleLimit(9);
  }, [
    selectedCategory,
    selectedAudience,
    selectedSaleType,
    selectedSeason,
    strictSeasonalPublishOnly,
    aiTrendingFilterMode,
    selectedWilaya,
    selectedGarmentType,
    searchQuery,
    cmGuaranteedOnly,
    inStockOnly,
    trackedOnly,
    sortBy,
  ]);

  useEffect(() => {
    const syncPromo = () => setLinkedPromoCode(getLinkedPromoCode());
    window.addEventListener('dz_active_promo_linked', syncPromo);
    return () => window.removeEventListener('dz_active_promo_linked', syncPromo);
  }, []);

  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    if (files.length === 0) return;
    setVisualSearchError(null);
    try {
      const processed = await Promise.all(
        files.map(async (file) => ({
          dataUrl: await resizeImageFileToDataUrl(file),
          label: file.name,
        }))
      );
      setUploadedVisualImages((prev) => [...prev, ...processed].slice(0, 3));
    } catch {
      setVisualSearchError('تعذر معالجة إحدى الصور المرفوعة؛ يرجى اختيار صور JPG أو PNG.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRunMultiImageSearch = async (overrideDemandType?: string, overrideImages?: Array<{ dataUrl: string; label: string }>) => {
    const activeImages = overrideImages ?? uploadedVisualImages;
    const activeDemand = overrideDemandType !== undefined ? overrideDemandType : visualDemandType;

    setIsAnalyzingVisual(true);
    setVisualSearchError(null);
    try {
      const catalogSummary = products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        fabric: p.fabric,
        originWilaya: p.originWilaya,
        saleType: p.saleType,
        retailPriceDZD: p.retailPriceDZD,
      }));

      const res = await fetch('/api/ai/multi-image-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: activeImages,
          queryText: searchQuery,
          marketDemandType: activeDemand,
          catalogSummary,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setVisualSearchError(data?.error || 'تعذر إتمام البحث بالصور المتعددة.');
        if (data?.autoDeleted) {
          setSearchQuery('');
          setVisualMatchedIds(null);
        }
        return;
      }

      setVisualMatchedIds(Array.isArray(data.matchedProductIds) ? data.matchedProductIds : null);
      setVisualAnalysisResult({
        aiEngineUsed: data.aiEngineUsed,
        detectedStyleAr: data.detectedStyleAr,
        detectedGarmentType: data.detectedGarmentType,
        recommendedFabrics: Array.isArray(data.recommendedFabrics) ? data.recommendedFabrics : [],
        marketDemandAdvice: data.marketDemandAdvice,
        buyerComfortTip: data.buyerComfortTip,
      });
    } catch {
      setVisualSearchError('حدث خطأ في الاتصال بمحرك البحث البصري.');
    } finally {
      setIsAnalyzingVisual(false);
    }
  };

  const handleQuickActivatePromo = (code: string) => {
    const activated = linkActivePromoCode(code);
    if (activated) {
      setLinkedPromoCode(activated.code);
    }
  };

  // Seasonal counts across all 4 distinct seasons
  const seasonalCounts = useMemo(() => {
    const counts: Record<SeasonalFilter, number> = {
      all: products.length,
      winter: 0,
      spring: 0,
      summer: 0,
      autumn: 0,
    };
    products.forEach((p) => {
      const s = classifyProductSeason(p);
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Active seasonal report data (defaults to live auto-detected season report when 'all' is viewed if desired, or selected season)
  const activeSeasonalReport = useMemo(() => {
    if (selectedSeason === 'all') {
      return SEASONAL_BLUEPRINTS[seasonalSnapshot.currentSeason];
    }
    return SEASONAL_BLUEPRINTS[selectedSeason] || SEASONAL_BLUEPRINTS.all;
  }, [selectedSeason, seasonalSnapshot.currentSeason]);

  useEffect(() => {
    return () => {
      try {
        speechRecognitionRef.current?.abort?.();
      } catch {
        // ignore cleanup error
      }
      speechRecognitionRef.current = null;
    };
  }, []);

  const resetVoiceAppliedFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedAudience('all');
    setSelectedGarmentType('all');
    setSelectedSeason('all');
    setSelectedSaleType('all');
    setSelectedWilaya('all');
    setLastVoiceIntentSummary(null);
    setVoiceErrorMsg(null);
  };

  const applyArabicVoiceTranscript = (transcript: string) => {
    const cleanTranscript = (transcript || '').trim();
    if (!cleanTranscript) return;

    const norm = normalizeArabicText(cleanTranscript);
    if (
      norm === 'كل الملابس' ||
      norm === 'عرض الكل' ||
      norm === 'مسح البحث' ||
      norm === 'كل الفئات' ||
      norm === 'الغاء التصفيه'
    ) {
      resetVoiceAppliedFilters();
      setLastVoiceIntentSummary({
        transcript: cleanTranscript,
        appliedLabels: ['تم عرض كل الملابس في الكتالوج'],
      });
      return;
    }

    const intent = parseVoiceSearchIntent(cleanTranscript);
    if (intent.prohibitedMatch) {
      setVoiceErrorMsg(
        `تنبيه القانون 18-05: المنصة مخصصة للملابس والأنسجة فقط. تم استبعاد العبارة غير المطابقة («${intent.prohibitedMatch}»).`
      );
      return;
    }

    const appliedLabels = [...intent.matchedLabelsAr];

    setSelectedCategory(intent.category);
    setSelectedAudience(
      intent.category === 'kids'
        ? 'kids'
        : intent.category === 'all'
          ? 'all'
          : 'adults'
    );
    setSelectedGarmentType(intent.garmentType);
    setSelectedSeason(intent.season);
    setSelectedSaleType(intent.saleType);
    setSelectedWilaya(intent.wilaya);

    const nextQuery = intent.cleanedQuery;
    setSearchQuery(nextQuery);
    if (nextQuery) {
      appliedLabels.push(`كلمات البحث: ${nextQuery}`);
    }

    setLastVoiceIntentSummary({
      transcript: cleanTranscript,
      appliedLabels: appliedLabels.length > 0 ? appliedLabels : [`بحث مباشر: ${cleanTranscript}`],
    });
  };

  const startArabicVoiceRecognition = (langCode: 'ar-DZ' | 'ar-SA', allowLangFallback = true) => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceErrorMsg(
        'المتصفح الحالي لا يدعم واجهة التعرف الصوتي (Web Speech API). يُنصح باستخدام Chrome أو Edge أو البحث النصي أدناه.'
      );
      return;
    }

    try {
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.abort();
        } catch {
          // ignore
        }
      }

      const recognition = new SpeechRecognition();
      speechRecognitionRef.current = recognition;
      recognition.lang = langCode;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;

      let finalCaptured = false;

      recognition.onstart = () => {
        setIsListeningVoice(true);
        setVoiceErrorMsg(null);
        setVoiceInterimTranscript('');
      };

      recognition.onresult = (event: any) => {
        let interimBuffer = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const resultItem = event.results[i];
          if (resultItem.isFinal) {
            finalCaptured = true;
            const candidates: string[] = [];
            for (let altIdx = 0; altIdx < resultItem.length; altIdx += 1) {
              const altText = String(resultItem[altIdx]?.transcript || '').trim();
              if (altText) candidates.push(altText);
            }
            const bestTranscript =
              candidates.find((cand) => {
                const parsed = parseVoiceSearchIntent(cand);
                return (
                  parsed.category !== 'all' ||
                  parsed.garmentType !== 'all' ||
                  parsed.season !== 'all' ||
                  parsed.wilaya !== 'all'
                );
              }) || candidates[0] || '';

            setVoiceInterimTranscript('');
            if (bestTranscript) {
              applyArabicVoiceTranscript(bestTranscript);
            }
          } else {
            interimBuffer += String(resultItem[0]?.transcript || '');
          }
        }
        if (!finalCaptured && interimBuffer.trim()) {
          setVoiceInterimTranscript(interimBuffer.trim());
        }
      };

      recognition.onerror = (event: any) => {
        const errType = String(event?.error || '');
        if (errType === 'language-not-supported' && allowLangFallback && langCode === 'ar-DZ') {
          setVoiceDialect('ar-SA');
          startArabicVoiceRecognition('ar-SA', false);
          return;
        }
        setIsListeningVoice(false);
        setVoiceInterimTranscript('');
        if (errType === 'not-allowed' || errType === 'service-not-allowed') {
          setVoiceErrorMsg(
            'يرجى السماح بصلاحية الميكروفون في إعدادات المتصفح لتفعيل البحث الصوتي بالعربية.'
          );
        } else if (errType === 'no-speech') {
          setVoiceErrorMsg(
            'لم يتم التقاط صوت واضح؛ اضغط على زر الميكروفون وتحدث باسم الفئة أو القطعة بالعربية (مثال: معطف شتوي رجالي).'
          );
        } else if (errType === 'audio-capture') {
          setVoiceErrorMsg('لم يتم العثور على ميكروفون متصل بالجهاز.');
        } else if (errType === 'network') {
          setVoiceErrorMsg('تعذر الاتصال بخدمة التعرف الصوتي للمتصفح؛ تحقق من الشبكة أو اكتب البحث نصياً.');
        } else if (errType !== 'aborted') {
          setVoiceErrorMsg('توقف التسجيل الصوتي مؤقتاً؛ يمكنك إعادة المحاولة أو الكتابة مباشرة.');
        }
      };

      recognition.onend = () => {
        setIsListeningVoice(false);
        setVoiceInterimTranscript('');
        if (speechRecognitionRef.current === recognition) {
          speechRecognitionRef.current = null;
        }
      };

      recognition.start();
    } catch {
      setIsListeningVoice(false);
      setVoiceInterimTranscript('');
      setVoiceErrorMsg('تعذر تشغيل الميكروفون عبر Web Speech API؛ يرجى التحقق من الأذونات.');
    }
  };

  const handleToggleVoiceSearch = () => {
    if (isListeningVoice) {
      try {
        speechRecognitionRef.current?.stop?.();
      } catch {
        // ignore stop failure
      }
      setIsListeningVoice(false);
      setVoiceInterimTranscript('');
      return;
    }

    setVoiceErrorMsg(null);
    startArabicVoiceRecognition(voiceDialect, true);
  };

  const aiTrendingByProductId = useMemo(() => {
    const map = new Map<string, AiSeasonalTrendingItemInsight>();
    if (aiTrendingResult?.trendingItems) {
      aiTrendingResult.trendingItems.forEach((item) => {
        map.set(item.productId, item);
      });
    }
    return map;
  }, [aiTrendingResult]);

  // Filter & Sort products (strictly enforcing Algerian publication law & clothing-only scope)
  const filteredProducts = useMemo(() => {
    const filtered = products.filter((p) => {
      if (!isLawfulPublicClothingProduct(p)) return false;
      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchesAudience = matchesAudienceGroup(p.category, selectedAudience);
      const matchesType = selectedSaleType === 'all' || p.saleType === selectedSaleType;
      const effectiveSeasonFilter =
        selectedSeason !== 'all'
          ? selectedSeason
          : strictSeasonalPublishOnly
            ? seasonalSnapshot.currentSeason
            : 'all';
      const matchesSeason = effectiveSeasonFilter === 'all' || classifyProductSeason(p) === effectiveSeasonFilter;
      const matchesVisual = !visualMatchedIds || visualMatchedIds.includes(p.id);
      const matchesAiTrending =
        aiTrendingFilterMode !== 'trending_only' ||
        aiTrendingByProductId.size === 0 ||
        aiTrendingByProductId.has(p.id);
      const matchesCm = !cmGuaranteedOnly || Boolean(p.cmDimensionsGuide?.chestCm || p.cmDimensionsGuide?.lengthCm);
      const matchesStock = !inStockOnly || (p.stock || 0) > 0;
      const matchesTracked = !trackedOnly || !isProductTracked || isProductTracked(p.id);
      const fullText = `${p.name} ${p.categoryLabel} ${p.fabric} ${p.description || ''}`.toLowerCase();
      const fabricText = `${p.fabric || ''} ${p.name}`.toLowerCase();
      const matchesGarmentType =
        selectedGarmentType === 'all' ||
        (selectedGarmentType === 'suits' && (fullText.includes('سترة') || fullText.includes('بدلة') || fullText.includes('بليزر') || fullText.includes('كوستيم'))) ||
        (selectedGarmentType === 'shirts' && (fullText.includes('قميص') || fullText.includes('تيشرت') || fullText.includes('تشيرت') || fullText.includes('شوميز') || fullText.includes('بلوزة') || fullText.includes('بولو'))) ||
        (selectedGarmentType === 'denim' && (fullText.includes('جينز') || fullText.includes('دينيم') || fullText.includes('سروال') || fullText.includes('بنطال'))) ||
        (selectedGarmentType === 'dresses' && (fullText.includes('فستان') || fullText.includes('عباي') || fullText.includes('حجاب') || fullText.includes('جلباب') || fullText.includes('خمار'))) ||
        (selectedGarmentType === 'traditional' && (fullText.includes('كراكو') || fullText.includes('قفطان') || fullText.includes('قشاب') || fullText.includes('تقليد') || fullText.includes('برنوس') || fullText.includes('جبة') || fullText.includes('شاش'))) ||
        (selectedGarmentType === 'outerwear' && (fullText.includes('معطف') || fullText.includes('جاكيت') || fullText.includes('مونطو') || fullText.includes('كابوت') || fullText.includes('شتو') || fullText.includes('تريكو'))) ||
        (selectedGarmentType === 'kids_sets' && p.category === 'kids') ||
        (selectedGarmentType === 'sport_knit' && (fullText.includes('رياض') || fullText.includes('تريكو') || fullText.includes('صوف') || fullText.includes('هودي') || fullText.includes('سورفيت') || fullText.includes('كاجوال')));
      const matchesFabric =
        selectedFabric === 'all' ||
        (selectedFabric === 'cotton' && (fabricText.includes('قطن') || fabricText.includes('cotton') || fabricText.includes('كوطون'))) ||
        (selectedFabric === 'linen' && (fabricText.includes('كتان') || fabricText.includes('لينان') || fabricText.includes('linen'))) ||
        (selectedFabric === 'crepe' && (fabricText.includes('كريب') || fabricText.includes('crepe') || fabricText.includes('جورجيت'))) ||
        (selectedFabric === 'wool' && (fabricText.includes('صوف') || fabricText.includes('كشمير') || fabricText.includes('wool'))) ||
        (selectedFabric === 'denim' && (fabricText.includes('دينيم') || fabricText.includes('جينز') || fabricText.includes('denim'))) ||
        (selectedFabric === 'silk' && (fabricText.includes('حرير') || fabricText.includes('ساتان') || fabricText.includes('silk') || fabricText.includes('موسلين'))) ||
        (selectedFabric === 'velvet' && (fabricText.includes('قطيفة') || fabricText.includes('مخمل') || fabricText.includes('velvet') || fabricText.includes('قماش تقليد')));
      const effectiveItemPrice =
        p.saleType === 'wholesale' ? (p.wholesalePriceDZD || p.retailPriceDZD || 0) : (p.retailPriceDZD || 0);
      const matchesPriceBand =
        selectedPriceBand === 'all' ||
        (selectedPriceBand === 'under_3000' && effectiveItemPrice < 3000) ||
        (selectedPriceBand === '3000_7000' && effectiveItemPrice >= 3000 && effectiveItemPrice <= 7000) ||
        (selectedPriceBand === '7000_15000' && effectiveItemPrice > 7000 && effectiveItemPrice <= 15000) ||
        (selectedPriceBand === 'over_15000' && effectiveItemPrice > 15000);
      const matchesQuery = matchesArabicQueryWithSynonyms(
        `${p.name} ${p.fabric} ${p.vendorName} ${p.originWilaya} ${p.categoryLabel} ${p.description || ''}`,
        searchQuery
      );
      const matchesWilaya = matchesWilayaSelection(p, selectedWilaya);
      return matchesCat && matchesAudience && matchesType && matchesSeason && matchesVisual && matchesAiTrending && matchesCm && matchesStock && matchesTracked && matchesGarmentType && matchesFabric && matchesPriceBand && matchesQuery && matchesWilaya;
    });

    if (sortBy === 'default') {
      if (!autoSeasonSort && aiTrendingFilterMode === 'off') return filtered;
      return [...filtered].sort((a, b) => {
        if (aiTrendingFilterMode !== 'off' && aiTrendingByProductId.size > 0) {
          const aiScoreA = aiTrendingByProductId.get(a.id)?.trendScore ?? 0;
          const aiScoreB = aiTrendingByProductId.get(b.id)?.trendScore ?? 0;
          if (aiScoreB !== aiScoreA) return aiScoreB - aiScoreA;
        }
        return autoSeasonSort
          ? scoreProductForSeason(b, seasonalSnapshot) - scoreProductForSeason(a, seasonalSnapshot)
          : 0;
      });
    }

    const getEffectivePrice = (prod: Product) =>
      prod.saleType === 'wholesale'
        ? (prod.wholesalePriceDZD || prod.retailPriceDZD || 0)
        : (prod.retailPriceDZD || 0);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_asc') return getEffectivePrice(a) - getEffectivePrice(b);
      if (sortBy === 'price_desc') return getEffectivePrice(b) - getEffectivePrice(a);
      if (sortBy === 'rating') return (b.vendorReputation?.averageRating || 0) - (a.vendorReputation?.averageRating || 0);
      if (sortBy === 'stock') return (b.stock || 0) - (a.stock || 0);
      return 0;
    });
  }, [products, selectedCategory, selectedAudience, selectedSaleType, selectedSeason, strictSeasonalPublishOnly, visualMatchedIds, aiTrendingFilterMode, aiTrendingByProductId, cmGuaranteedOnly, inStockOnly, trackedOnly, isProductTracked, selectedGarmentType, selectedFabric, selectedPriceBand, searchQuery, selectedWilaya, sortBy, autoSeasonSort, seasonalSnapshot]);

  const predictiveResults = useMemo(
    () => buildPredictiveSuggestions(searchQuery, products, { maxStores: 4, maxProducts: 6 }),
    [searchQuery, products, storeRegistryVersion]
  );

  const flattenedSuggestions = useMemo<
    Array<{ kind: 'store'; data: PredictiveStoreSuggestion } | { kind: 'product'; data: PredictiveProductSuggestion }>
  >(
    () => [
      ...predictiveResults.stores.map((s) => ({ kind: 'store' as const, data: s })),
      ...predictiveResults.products.map((p) => ({ kind: 'product' as const, data: p })),
    ],
    [predictiveResults]
  );

  useEffect(() => {
    setActiveSuggestionIndex(-1);
  }, [searchQuery]);

  const recordRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t !== clean)].slice(0, 5);
      try {
        localStorage.setItem('dz_catalog_recent_searches', JSON.stringify(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  const handlePickStoreSuggestion = (store: PredictiveStoreSuggestion, openStoreDirectly = false) => {
    recordRecentSearch(store.storeName);
    setIsSearchDropdownOpen(false);
    setActiveSuggestionIndex(-1);
    if (openStoreDirectly && onOpenMerchantStore) {
      onOpenMerchantStore(store.vendorId);
      return;
    }
    setSearchQuery(store.storeName);
    setSelectedCategory('all');
    setSelectedAudience('all');
    setSelectedWilaya('all');
  };

  const handlePickProductSuggestion = (item: PredictiveProductSuggestion) => {
    recordRecentSearch(item.product.name);
    setSearchQuery(item.product.name);
    setIsSearchDropdownOpen(false);
    setActiveSuggestionIndex(-1);
    onSelectProduct(item.product);
  };

  const handleSearchInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSearchDropdownOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsSearchDropdownOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setIsSearchDropdownOpen(false);
      setActiveSuggestionIndex(-1);
      return;
    }
    if (e.key === 'ArrowDown' && flattenedSuggestions.length > 0) {
      e.preventDefault();
      setActiveSuggestionIndex((prev) => (prev + 1) % flattenedSuggestions.length);
      return;
    }
    if (e.key === 'ArrowUp' && flattenedSuggestions.length > 0) {
      e.preventDefault();
      setActiveSuggestionIndex((prev) => (prev <= 0 ? flattenedSuggestions.length - 1 : prev - 1));
      return;
    }
    if (e.key === 'Enter') {
      if (isSearchDropdownOpen && activeSuggestionIndex >= 0 && flattenedSuggestions[activeSuggestionIndex]) {
        e.preventDefault();
        const selected = flattenedSuggestions[activeSuggestionIndex];
        if (selected.kind === 'store') {
          handlePickStoreSuggestion(selected.data, false);
        } else {
          handlePickProductSuggestion(selected.data);
        }
      } else {
        if (searchQuery.trim()) recordRecentSearch(searchQuery.trim());
        setIsSearchDropdownOpen(false);
      }
    }
  };

  const renderHighlightedMatch = (label: string) => {
    const segments = splitHighlightSegments(label, searchQuery);
    return segments.map((seg, i) =>
      seg.highlight ? (
        <mark key={i} className="bg-amber-200/80 text-stone-950 font-black rounded px-0.5">
          {seg.text}
        </mark>
      ) : (
        <React.Fragment key={i}>{seg.text}</React.Fragment>
      )
    );
  };

  const handleQuickAdd = (product: Product) => {
    onAddToCart(product, 1, product.saleType, product.sizes?.[0] || 'M', product.colors?.[0] || 'عادي');
    setAddedProductId(product.id);
    setTimeout(() => setAddedProductId(null), 1600);
  };

  return (
    <section id="catalog-section" className="py-8 sm:py-10 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Clean Buyer-First Catalog Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-stone-200">
          <div>
            <p className="text-xs font-bold text-emerald-800">
              تشكيلة الألبسة والأقمشة · 58 ولاية
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-stone-950 mt-0.5">
              اختر نوع اللباس، القماش، والمقاس بالسنتيمتر (cm)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 text-xs">
            <span className="text-stone-600 font-semibold tabular-nums">
              عرض <strong className="text-stone-950">{filteredProducts.length}</strong> من {products.length} قطعة
            </span>
            {onOpenPublishModal && (
              <button
                type="button"
                onClick={onOpenPublishModal}
                className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-amber-300 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>أضف منتجك</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div id="catalog-filters-bar" className="mt-6 p-4 bg-white rounded-xl border border-stone-200/90 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 scroll-mt-32">
          
          {/* Predictive Search Box with Store + Product Autocomplete & Arabic Web Speech API */}
          <div ref={searchBoxContainerRef} className="relative flex-1">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            <input
              type="text"
              role="combobox"
              aria-expanded={isSearchDropdownOpen && !isListeningVoice}
              aria-controls="catalog-predictive-listbox"
              aria-activedescendant={
                activeSuggestionIndex >= 0 ? `predictive-option-${activeSuggestionIndex}` : undefined
              }
              aria-autocomplete="list"
              placeholder={
                isListeningVoice
                  ? 'جاري الاستماع الآن... انطق اسم الملابس أو الفئة بالعربية 🎙️'
                  : 'ابحث باسم المنتج أو اسم المتجر أو تحدث صوتياً: أتيليه المتيجة، عبايات، كاراكو...'
              }
              value={isListeningVoice && voiceInterimTranscript ? voiceInterimTranscript : searchQuery}
              onFocus={() => setIsSearchDropdownOpen(true)}
              onKeyDown={handleSearchInputKeyDown}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsSearchDropdownOpen(true);
                if (!e.target.value) setLastVoiceIntentSummary(null);
              }}
              className={`w-full pl-28 pr-10 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900 text-stone-900 placeholder:text-stone-400 transition-colors ${
                isListeningVoice ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-300' : 'bg-stone-50 border border-stone-200'
              }`}
            />
            {searchQuery && !isListeningVoice && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setLastVoiceIntentSummary(null);
                  setIsSearchDropdownOpen(true);
                }}
                aria-label="مسح نص البحث"
                className="absolute left-20 top-1/2 -translate-y-1/2 p-1 rounded-full text-stone-400 hover:text-stone-800 hover:bg-stone-200/70 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {/* Click-to-Speak Arabic Web Speech API Button */}
            <button
              type="button"
              onClick={handleToggleVoiceSearch}
              aria-pressed={isListeningVoice}
              aria-label={isListeningVoice ? 'إيقاف البحث الصوتي' : 'تفعيل البحث الصوتي بالعربية'}
              className={`absolute left-2 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                isListeningVoice
                  ? 'bg-rose-600 text-white animate-pulse shadow-sm'
                  : 'bg-stone-900 hover:bg-stone-800 text-amber-300'
              }`}
              title="بحث صوتي باللغة العربية عبر Web Speech API"
            >
              {isListeningVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span className="text-[10px] font-black">{isListeningVoice ? 'إيقاف' : 'بحث صوتي'}</span>
            </button>

            {/* Predictive Search Dropdown (Stores & Products) */}
            {isSearchDropdownOpen && !isListeningVoice && (
              <div
                id="catalog-predictive-listbox"
                role="listbox"
                aria-label="اقتراحات البحث التنبؤي للمتاجر والمنتجات"
                className="absolute right-0 left-0 top-full mt-1.5 z-40 bg-white border border-stone-200 rounded-xl shadow-2xl overflow-hidden text-right max-h-[430px] overflow-y-auto"
              >
                {!searchQuery.trim() ? (
                  <div className="p-3.5 space-y-3 text-xs">
                    {recentSearches.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold text-stone-500 block">عمليات البحث الأخيرة:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {recentSearches.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => {
                                setSearchQuery(term);
                                setIsSearchDropdownOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-[11px] transition-colors"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-stone-500 block">اقتراحات سريعة للمتاجر والمنتجات:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {PREDICTIVE_QUICK_PROMPTS.map((prompt) => (
                          <button
                            key={prompt.label}
                            type="button"
                            onClick={() => {
                              setSearchQuery(prompt.query);
                              setIsSearchDropdownOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 font-bold text-[11px] transition-colors"
                          >
                            {prompt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : predictiveResults.prohibitedKeyword ? (
                  <div className="p-4 bg-rose-50 text-rose-900 text-xs font-bold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      تنبيه القانون الجزائري 18-05: المنصة مخصصة للملابس والأنسجة فقط. تم استبعاد «{predictiveResults.prohibitedKeyword}».
                    </span>
                  </div>
                ) : flattenedSuggestions.length === 0 ? (
                  <div className="p-4 text-xs text-stone-500 text-center">
                    لا توجد متاجر أو منتجات مطابقة لـ «{searchQuery}» — جرّب اسم ولاية، خامة (قطن، كتان، صوف) أو متجر آخر.
                  </div>
                ) : (
                  <div className="divide-y divide-stone-100">
                    <div className="px-3.5 py-2 bg-stone-50 flex items-center justify-between text-[11px] text-stone-500 font-bold">
                      <span>نتائج البحث التنبؤي الفوري</span>
                      <span className="tabular-nums text-stone-700">
                        {predictiveResults.stores.length} متاجر · {predictiveResults.products.length} منتجات
                      </span>
                    </div>

                    {predictiveResults.stores.length > 0 && (
                      <div className="p-2 space-y-1">
                        <div className="px-2 py-1 text-[11px] font-black text-emerald-800 flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 text-emerald-600" />
                          <span>المتاجر والورشات المطابقة</span>
                        </div>
                        {predictiveResults.stores.map((store, idx) => {
                          const flatIdx = idx;
                          const isHighlighted = activeSuggestionIndex === flatIdx;
                          return (
                            <div
                              key={store.vendorId}
                              id={`predictive-option-${flatIdx}`}
                              role="option"
                              aria-selected={isHighlighted}
                              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg transition-colors ${
                                isHighlighted ? 'bg-amber-50 ring-1 ring-amber-300' : 'hover:bg-stone-50'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handlePickStoreSuggestion(store, false)}
                                className="flex-1 text-right min-w-0 flex items-center gap-2.5"
                              >
                                <div className="w-9 h-9 rounded-lg bg-stone-900 text-amber-300 flex items-center justify-center shrink-0">
                                  <Building2 className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="text-xs font-extrabold text-stone-900 truncate flex items-center gap-1.5">
                                    <span>{renderHighlightedMatch(store.storeName)}</span>
                                    {store.verifiedAlgerianLaw && (
                                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    )}
                                  </div>
                                  <div className="text-[11px] text-stone-500 truncate flex items-center gap-1.5">
                                    <span>{store.wilaya}</span>
                                    <span>·</span>
                                    <span className="truncate">{store.specialty}</span>
                                    {store.productsCount > 0 && (
                                      <>
                                        <span>·</span>
                                        <span className="tabular-nums font-bold text-stone-700">{store.productsCount} منتج</span>
                                      </>
                                    )}
                                  </div>
                                  {(() => {
                                    const merchantProfile = ALGERIAN_MERCHANT_PROFILES[store.vendorId];
                                    return (
                                      <MerchantStoreScoreBars
                                        compact
                                        reputationScore={merchantProfile?.reputationScore ?? 98}
                                        cmComplianceRate={merchantProfile?.cmComplianceRate ?? 99.4}
                                      />
                                    );
                                  })()}
                                </div>
                              </button>
                              {onOpenMerchantStore && (
                                <button
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    handlePickStoreSuggestion(store, true);
                                  }}
                                  className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] font-bold shrink-0 transition-colors"
                                >
                                  فتح المتجر
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {predictiveResults.products.length > 0 && (
                      <div className="p-2 space-y-1">
                        <div className="px-2 py-1 text-[11px] font-black text-amber-800 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-amber-600" />
                          <span>المنتجات المطابقة للوصول السريع</span>
                        </div>
                        {predictiveResults.products.map((item, idx) => {
                          const flatIdx = predictiveResults.stores.length + idx;
                          const isHighlighted = activeSuggestionIndex === flatIdx;
                          const prod = item.product;
                          const displayPrice =
                            prod.saleType === 'wholesale'
                              ? prod.wholesalePriceDZD || prod.retailPriceDZD
                              : prod.retailPriceDZD;
                          return (
                            <button
                              key={prod.id}
                              id={`predictive-option-${flatIdx}`}
                              role="option"
                              aria-selected={isHighlighted}
                              type="button"
                              onClick={() => handlePickProductSuggestion(item)}
                              className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-right transition-colors ${
                                isHighlighted ? 'bg-amber-50 ring-1 ring-amber-300' : 'hover:bg-stone-50'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={prod.image}
                                  alt={prod.name}
                                  className="w-10 h-10 rounded-lg object-cover bg-stone-100 border border-stone-200 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-extrabold text-stone-900 truncate">
                                    {renderHighlightedMatch(prod.name)}
                                  </div>
                                  <div className="text-[11px] text-stone-500 truncate flex items-center gap-1.5">
                                    <span className="font-bold text-stone-700">{renderHighlightedMatch(prod.vendorName)}</span>
                                    <span>·</span>
                                    <span>{prod.originWilaya}</span>
                                    <span>·</span>
                                    <span>{prod.fabric}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="shrink-0 text-left">
                                <div className="text-xs font-black text-stone-900 tabular-nums">
                                  {formatCurrencyPrice(displayPrice, currency).fullLabel}
                                </div>
                                <span
                                  className={`inline-block text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                    prod.saleType === 'wholesale'
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-stone-100 text-stone-700'
                                  }`}
                                >
                                  {prod.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Category & Audience Tabs (Adults & Kids) */}
          <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-lg overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedAudience('all');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedCategory === 'all' && selectedAudience === 'all'
                  ? 'bg-white text-stone-900 shadow-xs scale-[1.01]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              الكل
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedAudience('adults');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedAudience === 'adults' && selectedCategory === 'all'
                  ? 'bg-stone-900 text-amber-300 shadow-xs scale-[1.01]'
                  : 'text-stone-700 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              الكبار (رجال ونساء)
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedAudience('adults');
                setSelectedCategory('men');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedCategory === 'men'
                  ? 'bg-white text-stone-900 shadow-xs scale-[1.01]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              رجال
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedAudience('adults');
                setSelectedCategory('women');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedCategory === 'women'
                  ? 'bg-white text-stone-900 shadow-xs scale-[1.01]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              نساء
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedAudience('kids');
                setSelectedCategory('kids');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedCategory === 'kids' || selectedAudience === 'kids'
                  ? 'bg-sky-700 text-white shadow-xs scale-[1.01]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              الأولاد والأطفال
            </button>
          </div>

          {/* Sale Type Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedSaleType('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedSaleType === 'all'
                  ? 'bg-white text-stone-900 shadow-xs scale-[1.01]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              الكل
            </button>
            <button
              type="button"
              onClick={() => setSelectedSaleType('retail')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedSaleType === 'retail'
                  ? 'bg-white text-stone-900 shadow-xs scale-[1.01]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              تجزئة
            </button>
            <button
              type="button"
              onClick={() => setSelectedSaleType('wholesale')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] whitespace-nowrap shrink-0 ${
                selectedSaleType === 'wholesale'
                  ? 'bg-white text-stone-900 shadow-xs scale-[1.01]'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              جملة (بالحزمة)
            </button>
          </div>

          {/* 58-Wilaya Filter Dropdown */}
          <div className="shrink-0">
            <select
              value={selectedWilaya}
              onChange={(e) => setSelectedWilaya(e.target.value)}
              aria-label="تصفية حسب الولاية"
              className="w-full lg:w-44 px-3 py-2 text-xs font-bold bg-stone-100 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
            >
              <option value="all">كل الولايات (58 ولاية)</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>

          {onOpenPriceWatchBot && (
            <button
              type="button"
              onClick={onOpenPriceWatchBot}
              className="px-3 py-2 text-xs font-black bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              title="إدارة تنبيهات انخفاض الأسعار للمفضلة عبر PriceWatchBot"
            >
              <TrendingDown className="w-3.5 h-3.5 text-emerald-700" />
              <span>مراقبة أسعار المفضلة</span>
            </button>
          )}

        </div>

        {/* Collapsible Arabic Voice-Activated Search Bar & Live Speech Feedback */}
        {(showVoicePanel || isListeningVoice || Boolean(lastVoiceIntentSummary)) && (
        <div className="mt-2.5 px-3.5 py-2.5 bg-white rounded-xl border border-stone-200/90 flex flex-col gap-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-black text-stone-900">
                <Mic className={`w-3.5 h-3.5 ${isListeningVoice ? 'text-rose-600 animate-pulse' : 'text-amber-600'}`} />
                <span>البحث الصوتي بالعربية (Web Speech API):</span>
              </span>

              <div className="inline-flex items-center rounded-lg bg-stone-100 p-0.5 border border-stone-200">
                <button
                  type="button"
                  onClick={() => setVoiceDialect('ar-DZ')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                    voiceDialect === 'ar-DZ' ? 'bg-stone-900 text-amber-300' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  الجزائرية (ar-DZ)
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceDialect('ar-SA')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                    voiceDialect === 'ar-SA' ? 'bg-stone-900 text-amber-300' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  الفصحى (ar-SA)
                </button>
              </div>

              {!isSpeechApiSupported && (
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  الميكروفون غير متاح في هذا المتصفح — يمكنك تجربة الأوامر السريعة:
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-stone-500 font-semibold">أمثلة منطوقة:</span>
              {[
                'معطف شتوي رجالي',
                'عبايات نسائية',
                'ملابس أطفال شتوية',
                'كراكو عاصمي',
                'جينز وهران جملة',
              ].map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => applyArabicVoiceTranscript(phrase)}
                  className="px-2 py-0.5 rounded-md bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-amber-950 border border-stone-200 text-[11px] font-bold transition-colors"
                >
                  «{phrase}»
                </button>
              ))}
            </div>
          </div>

          {isListeningVoice && (
            <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping" />
                <span className="font-bold">
                  {voiceInterimTranscript
                    ? `يتم التقاط صوتك: «${voiceInterimTranscript}»`
                    : 'جاري الاستماع لصوتك... انطق اسم الفئة أو نوع الملابس بالعربية الآن.'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleVoiceSearch}
                className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-black shrink-0"
              >
                إيقاف
              </button>
            </div>
          )}

          {lastVoiceIntentSummary && !isListeningVoice && (
            <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-black">✓ تم فهم البحث الصوتي: «{lastVoiceIntentSummary.transcript}»</span>
                {lastVoiceIntentSummary.appliedLabels.map((lbl, idx) => (
                  <span
                    key={`${lbl}-${idx}`}
                    className="px-2 py-0.5 rounded bg-white border border-emerald-300 text-emerald-900 text-[11px] font-bold"
                  >
                    {lbl}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={resetVoiceAppliedFilters}
                className="px-2.5 py-1 rounded bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-[11px] font-black transition-colors"
              >
                مسح فلاتر الصوت
              </button>
            </div>
          )}
        </div>
        )}

        {voiceErrorMsg && (
          <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center justify-between gap-2">
            <span>{voiceErrorMsg}</span>
            <button
              type="button"
              onClick={() => setVoiceErrorMsg(null)}
              className="font-bold text-amber-800 px-1.5"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Buyer-First Garment Type, Fabric, Season, Price & Sort Toolbar */}
        <div className="mt-3 p-3.5 bg-white rounded-xl border border-stone-200/90 space-y-3 text-xs">
          {/* Row 1: Rich Garment Type Quick-Picker */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
            <span className="font-black text-stone-700 whitespace-nowrap shrink-0">نوع اللباس:</span>
            {[
              { id: 'all', label: 'كل الأنواع' },
              { id: 'suits', label: 'بدلات وسترات' },
              { id: 'shirts', label: 'أقمصة وتيشرتات' },
              { id: 'denim', label: 'سراويل وجينز' },
              { id: 'dresses', label: 'عبايات وفساتين' },
              { id: 'traditional', label: 'تقليدي (كاراكو / قفطان)' },
              { id: 'outerwear', label: 'معاطف وشتوي' },
              { id: 'sport_knit', label: 'رياضي وكاجوال' },
              { id: 'kids_sets', label: 'أطقم أطفال' },
            ].map((gt) => (
              <button
                key={gt.id}
                type="button"
                onClick={() => setSelectedGarmentType(gt.id as any)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedGarmentType === gt.id
                    ? 'bg-stone-900 text-amber-300 shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {gt.label}
              </button>
            ))}
          </div>

          {/* Row 2: Fabric, Season, Price Range, CM Guarantee, Stock, Sort & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-stone-100">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedFabric}
                onChange={(e) => setSelectedFabric(e.target.value as any)}
                aria-label="تصفية حسب نوع القماش"
                className="px-2.5 py-1.5 text-xs font-bold bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="all">كل الأقمشة</option>
                <option value="cotton">قطن</option>
                <option value="linen">كتان</option>
                <option value="crepe">كريب</option>
                <option value="wool">صوف</option>
                <option value="denim">دينيم / جينز</option>
                <option value="silk">حرير / ساتان</option>
                <option value="velvet">قطيفة / مخمل</option>
              </select>

              <select
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value as SeasonalFilter)}
                aria-label="تصفية حسب الموسم"
                className="px-2.5 py-1.5 text-xs font-bold bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="all">كل الفصول</option>
                <option value="autumn">خريفي</option>
                <option value="winter">شتوي</option>
                <option value="spring">ربيعي</option>
                <option value="summer">صيفي</option>
              </select>

              <select
                value={selectedPriceBand}
                onChange={(e) => setSelectedPriceBand(e.target.value as any)}
                aria-label="تصفية حسب نطاق السعر"
                className="px-2.5 py-1.5 text-xs font-bold bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="all">كل الأسعار (د.ج)</option>
                <option value="under_3000">أقل من 3,000 د.ج</option>
                <option value="3000_7000">3,000 – 7,000 د.ج</option>
                <option value="7000_15000">7,000 – 15,000 د.ج</option>
                <option value="over_15000">أكثر من 15,000 د.ج</option>
              </select>

              <button
                type="button"
                onClick={() => setCmGuaranteedOnly((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                  cmGuaranteedOnly
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {cmGuaranteedOnly ? '✓ مقاسات cm' : 'مقاسات cm'}
              </button>

              <button
                type="button"
                onClick={() => setInStockOnly((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                  inStockOnly
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {inStockOnly ? '✓ المتوفر فقط' : 'المتوفر فقط'}
              </button>

              {isProductTracked && (
                <button
                  type="button"
                  onClick={() => setTrackedOnly((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg font-bold border transition-colors whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                    trackedOnly
                      ? 'bg-amber-500 text-stone-950 border-amber-500'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span>{trackedOnly ? '✓ المفضلة' : 'المفضلة'}</span>
                </button>
              )}

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'default' | 'price_asc' | 'price_desc' | 'rating' | 'stock')}
                aria-label="ترتيب المنتجات"
                className="px-2.5 py-1.5 text-xs font-bold bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="default">الأنسب تلقائياً</option>
                <option value="price_asc">الأقل سعراً</option>
                <option value="price_desc">الأعلى سعراً</option>
                <option value="rating">الأعلى تقييماً</option>
                <option value="stock">الأكثر توفراً</option>
              </select>

              {(selectedCategory !== 'all' ||
                selectedAudience !== 'all' ||
                selectedSaleType !== 'all' ||
                selectedSeason !== 'all' ||
                selectedGarmentType !== 'all' ||
                selectedFabric !== 'all' ||
                selectedPriceBand !== 'all' ||
                selectedWilaya !== 'all' ||
                cmGuaranteedOnly ||
                inStockOnly ||
                trackedOnly ||
                searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedAudience('all');
                    setSelectedSaleType('all');
                    setSelectedSeason('all');
                    setSelectedGarmentType('all');
                    setSelectedFabric('all');
                    setSelectedPriceBand('all');
                    setSelectedWilaya('all');
                    setCmGuaranteedOnly(false);
                    setInStockOnly(false);
                    setTrackedOnly(false);
                    setSortBy('default');
                    setVisualMatchedIds(null);
                    setVisualAnalysisResult(null);
                    setVisualDemandType('');
                    setSearchQuery('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  إعادة ضبط
                </button>
              )}
            </div>

            {/* Quiet 1-click toggles for advanced buyer AI helpers */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowVoicePanel((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 border transition-colors whitespace-nowrap cursor-pointer ${
                  showVoicePanel
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>بحث صوتي</span>
              </button>
              <button
                type="button"
                onClick={() => setShowVisualSearchPanel((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 border transition-colors whitespace-nowrap cursor-pointer ${
                  showVisualSearchPanel
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>بحث بالصورة</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSeasonalAiPanel((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1 border transition-colors whitespace-nowrap cursor-pointer ${
                  showSeasonalAiPanel
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>ترشيحات الموسم</span>
              </button>
            </div>
          </div>
        </div>

        {/* COLLAPSIBLE MULTI-IMAGE VISUAL SEARCH STUDIO & MARKET DEMAND HUB */}
        {showVisualSearchPanel && (
        <div className="mt-4 bg-white rounded-2xl border border-stone-200 shadow-xs p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-black text-amber-800">
                <Camera className="w-4 h-4 text-amber-600" />
                <span>استوديو البحث الاحترافي بالصور المتعددة والأنواع المطلوبة في السوق</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-bold border border-emerald-200">
                  الذكاء الاصطناعي Gemini 4 · القانون 18-05
                </span>
              </div>
              <p className="text-xs text-stone-600">
                ارفع حتى 3 صور للموديل أو القماش المطلوب، أو اختر الصنف الأكثر طلباً في السوق الجزائري لراحة المشتري وإيجاد القطعة المطابقة بالسنتيمتر (cm).
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleMultiImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-xs rounded-xl border border-stone-300 transition-colors flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-amber-700" />
                <span>إرفاق صور متعددة ({uploadedVisualImages.length}/3)</span>
              </button>

              <button
                type="button"
                disabled={isAnalyzingVisual}
                onClick={() => handleRunMultiImageSearch()}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs rounded-xl transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-60"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isAnalyzingVisual ? 'animate-spin' : ''}`} />
                <span>{isAnalyzingVisual ? 'جارٍ التحليل البصري...' : 'بحث ذكي بالصور الآن'}</span>
              </button>
            </div>
          </div>

          {/* Uploaded Reference Photos Strip */}
          {uploadedVisualImages.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200">
              <span className="text-[11px] font-bold text-stone-700 flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
                <span>الصور المرفقة للتحليل المتزامن:</span>
              </span>
              {uploadedVisualImages.map((img, idx) => (
                <div key={idx} className="relative group w-16 h-16 rounded-lg overflow-hidden border border-stone-300 bg-stone-100">
                  <FadeInImage src={img.dataUrl} alt={img.label || `صورة ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setUploadedVisualImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-stone-950/80 text-white flex items-center justify-center opacity-90 hover:bg-rose-600"
                    title="حذف الصورة"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Market Demand Types & Buyer Comfort Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 lg:pb-0">
              <span className="font-bold text-stone-700 shrink-0">الأكثر طلباً في السوق:</span>
              {[
                { id: 'suits', label: 'بدلات رسمية مطلوبة' },
                { id: 'dresses', label: 'عبايات وفساتين كريب' },
                { id: 'traditional', label: 'كاراكو وقفطان الأعراس' },
                { id: 'denim', label: 'جينز ودينيم يومي' },
                { id: 'kids', label: 'أطقم أطفال قطن' },
                { id: 'wholesale', label: 'سيريات جملة المصنع' },
              ].map((demand) => (
                <button
                  key={demand.id}
                  type="button"
                  onClick={() => {
                    const next = visualDemandType === demand.id ? '' : demand.id;
                    setVisualDemandType(next);
                    if (next) {
                      handleRunMultiImageSearch(next);
                    } else {
                      setVisualMatchedIds(null);
                      setVisualAnalysisResult(null);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-all border ${
                    visualDemandType === demand.id
                      ? 'bg-amber-400 text-stone-950 border-amber-500 shadow-2xs'
                      : 'bg-stone-50 hover:bg-amber-50 text-stone-700 border-stone-200'
                  }`}
                >
                  {demand.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCmGuaranteedOnly(!cmGuaranteedOnly)}
                className={`px-3 py-1.5 rounded-lg font-bold border transition-colors ${
                  cmGuaranteedOnly
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                {cmGuaranteedOnly ? '✓ جدول مقاس بالسنتيمتر (cm)' : 'تصفية بمقاسات (cm) لراحة المشتري'}
              </button>

              {(visualMatchedIds || visualAnalysisResult) && (
                <button
                  type="button"
                  onClick={() => {
                    setVisualMatchedIds(null);
                    setVisualAnalysisResult(null);
                    setVisualDemandType('');
                    setUploadedVisualImages([]);
                  }}
                  className="px-3 py-1.5 rounded-lg font-bold bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100"
                >
                  عرض كل السلع ({products.length}) ✕
                </button>
              )}
            </div>
          </div>

          {/* Quick Promo Code Activation Strip Linked to Cart */}
          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <Tag className="w-4 h-4 text-amber-700 shrink-0" />
              <span>تفعيل سريع لأكواد المنفعة وربطها تلقائياً بسلة الشراء:</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {[
                { code: 'DZ-PARTNER-2026', label: 'DZ-PARTNER (-500 د.ج)' },
                { code: 'YALIDINE-EXP-0DZD', label: 'YALIDINE (توصيل 0 د.ج)' },
                { code: 'ALGERIE-TEXTILE', label: 'TEXTILE (-10%)' },
                { code: 'BARIDIMOB-VIP', label: 'BARIDIMOB (-300 د.ج)' },
              ].map((item) => {
                const isLinked = linkedPromoCode === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleQuickActivatePromo(item.code)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition-all whitespace-nowrap flex items-center gap-1 border ${
                      isLinked
                        ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                        : 'bg-white hover:bg-stone-900 hover:text-amber-300 text-stone-900 border-amber-300'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    <span>{isLinked ? `✓ مفعل بالسلة: ${item.code}` : item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visual AI Search Error / Law Auto-Delete Banner */}
          {visualSearchError && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-900 font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{visualSearchError}</span>
            </div>
          )}

          {/* Visual AI Search Analysis Result Card */}
          {visualAnalysisResult && (
            <div className="p-4 bg-stone-900 text-white rounded-xl border border-stone-800 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-black text-amber-300">
                  <Sparkles className="w-4 h-4" />
                  <span>{visualAnalysisResult.detectedStyleAr}</span>
                </div>
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                  {visualAnalysisResult.aiEngineUsed}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-stone-300">
                <div>
                  <strong className="text-white block">نبض الطلب في السوق:</strong>
                  <p className="leading-relaxed mt-0.5">{visualAnalysisResult.marketDemandAdvice}</p>
                </div>
                <div>
                  <strong className="text-emerald-300 block">توصية راحة المشتري والتوفير:</strong>
                  <p className="leading-relaxed mt-0.5">{visualAnalysisResult.buyerComfortTip}</p>
                </div>
              </div>
              {visualAnalysisResult.recommendedFabrics.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-stone-400">الأقمشة المطابقة:</span>
                  {visualAnalysisResult.recommendedFabrics.map((fab, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSearchQuery(fab)}
                      className="px-2 py-0.5 bg-stone-800 hover:bg-amber-400 hover:text-stone-950 rounded text-[11px] font-bold transition-colors"
                    >
                      {fab}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        )}

        {/* Collapsible Live 4-Season Apparel AI Banner & Filter Toolbar */}
        {showSeasonalAiPanel && (
        <>
        <div id="catalog-seasonal-ai" className="mt-4 p-4 sm:p-5 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-4 scroll-mt-32">
          {/* Top Self-Programming Seasonal Status Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-700">
                <Layers className="w-4 h-4 text-orange-700 shrink-0" />
                <span className="font-black text-stone-950">البرمجة الذاتية لأزياء الفصول الأربعة (ملابس فقط 🇩🇿)</span>
                <span className="font-mono text-[11px] bg-orange-50 text-orange-900 border border-orange-200 px-2 py-0.5 rounded-md font-bold">
                  {seasonalSnapshot.phaseLabelAr}
                </span>
                {seasonalSnapshot.isAutoDetected && (
                  <span className="text-[11px] text-sky-900 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md font-bold tabular-nums">
                    متبقي {seasonalSnapshot.daysUntilNextSeason} يوماً على تشكيلة {seasonalSnapshot.upcomingBlueprint.shortLabelAr} {seasonalSnapshot.upcomingBlueprint.emoji}
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                {seasonalSnapshot.transitionHeadlineAr} — الكثافة النسيجية المستهدفة الآن: <strong className="text-stone-900">{seasonalSnapshot.targetGsmRangeAr}</strong>.
              </p>
            </div>

            {/* Autopilot Controls & Season Priority Toggle */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleChangeAutopilotMode('auto')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                  autopilotMode === 'auto'
                    ? 'bg-stone-900 text-amber-300 border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
              >
                ضبط تلقائي بتقويم الأزياء
              </button>
              <button
                type="button"
                onClick={() => setAutoSeasonSort((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                  autoSeasonSort
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                }`}
              >
                {autoSeasonSort ? 'ترتيب الأولوية لموضة الفصل: نشط ✓' : 'تفعيل ترتيب موضة الفصل'}
              </button>
              <button
                type="button"
                onClick={() => setStrictSeasonalPublishOnly((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                  strictSeasonalPublishOnly
                    ? 'bg-amber-500 text-stone-950 border-amber-500 font-black'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
                title="نشر وعرض ملابس الفصل النشط فقط أو إظهار جميع الفصول الأربعة"
              >
                {strictSeasonalPublishOnly ? `نشر الموسم الحالي حصراً (${seasonalSnapshot.blueprint.shortLabelAr}) 🔒` : 'قصر العرض على الفصل الحالي 🔒'}
              </button>
            </div>
          </div>

          {/* 4-Season Selector Tabs (All + Autumn Crafts + Winter + Spring + Summer) */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-xl overflow-x-auto scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedSeason('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  selectedSeason === 'all'
                    ? SEASONAL_BLUEPRINTS.all.theme.tabActiveBg
                    : SEASONAL_BLUEPRINTS.all.theme.tabIdleText
                }`}
              >
                <span>كافة الفصول</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${selectedSeason === 'all' ? 'bg-stone-700 text-stone-100' : 'bg-stone-200 text-stone-700'}`}>
                  {seasonalCounts.all}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedSeason('autumn');
                  handleChangeAutopilotMode('autumn');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  selectedSeason === 'autumn'
                    ? SEASONAL_BLUEPRINTS.autumn.theme.tabActiveBg
                    : SEASONAL_BLUEPRINTS.autumn.theme.tabIdleText
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
                <span>ملابس الحرفية (الخريف) 🍂🧵</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${selectedSeason === 'autumn' ? 'bg-orange-800 text-orange-100' : 'bg-orange-100 text-orange-900'}`}>
                  {seasonalCounts.autumn}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedSeason('winter');
                  handleChangeAutopilotMode('winter');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  selectedSeason === 'winter'
                    ? SEASONAL_BLUEPRINTS.winter.theme.tabActiveBg
                    : SEASONAL_BLUEPRINTS.winter.theme.tabIdleText
                }`}
              >
                <Snowflake className="w-3.5 h-3.5" />
                <span>ملابس الشتاء ❄️</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${selectedSeason === 'winter' ? 'bg-sky-800 text-sky-100' : 'bg-sky-100 text-sky-800'}`}>
                  {seasonalCounts.winter}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedSeason('spring');
                  handleChangeAutopilotMode('spring');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  selectedSeason === 'spring'
                    ? SEASONAL_BLUEPRINTS.spring.theme.tabActiveBg
                    : SEASONAL_BLUEPRINTS.spring.theme.tabIdleText
                }`}
              >
                <Flower2 className="w-3.5 h-3.5" />
                <span>ملابس الربيع 🌸</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${selectedSeason === 'spring' ? 'bg-emerald-800 text-emerald-100' : 'bg-emerald-100 text-emerald-800'}`}>
                  {seasonalCounts.spring}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedSeason('summer');
                  handleChangeAutopilotMode('summer');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  selectedSeason === 'summer'
                    ? SEASONAL_BLUEPRINTS.summer.theme.tabActiveBg
                    : SEASONAL_BLUEPRINTS.summer.theme.tabIdleText
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>ملابس الصيف ☀️</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${selectedSeason === 'summer' ? 'bg-amber-700 text-amber-100' : 'bg-amber-100 text-amber-800'}`}>
                  {seasonalCounts.summer}
                </span>
              </button>
            </div>

            {/* Toggle AI Seasonal Report Button */}
            <button
              type="button"
              onClick={() => setShowAISeasonalReport(!showAISeasonalReport)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/90 rounded-lg transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>دليل الأزياء والأقمشة الفصلية AI</span>
              {showAISeasonalReport ? <ChevronUp className="w-3.5 h-3.5 text-stone-500" /> : <ChevronDown className="w-3.5 h-3.5 text-stone-500" />}
            </button>
          </div>

          {/* AI-Driven Seasonal Trending Filter Control Strip (Detected from Device System Date) */}
          <div className="pt-3 border-t border-stone-200/80 space-y-2.5">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-900 text-amber-300 font-black">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>فلتر الرائج موسمياً بالذكاء الاصطناعي (Gemini AI)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 border border-stone-200 text-stone-800 font-bold text-[11px]">
                  <Calendar className="w-3.5 h-3.5 text-sky-700" />
                  <span>تاريخ الجهاز: {deviceSeasonContext.deviceDateFormattedAr}</span>
                  <span className="text-sky-800 font-black">({deviceSeasonContext.blueprint.labelAr})</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAiTrendingFilterMode('prioritize')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    aiTrendingFilterMode === 'prioritize'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  تصدّر الرائج في الكتالوج ✨ {aiTrendingResult ? `(${aiTrendingResult.trendingItems.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setAiTrendingFilterMode('trending_only')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    aiTrendingFilterMode === 'trending_only'
                      ? 'bg-amber-500 text-stone-950 border-amber-500 shadow-2xs font-black'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  حصر الرائج فقط 🔥 {aiTrendingResult ? `(${aiTrendingResult.trendingItems.length})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setAiTrendingFilterMode('off')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    aiTrendingFilterMode === 'off'
                      ? 'bg-stone-800 text-white border-stone-800'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  عرض قياسي
                </button>
                <button
                  type="button"
                  disabled={aiTrendingLoading}
                  onClick={() => {
                    if (aiTrendingFilterMode === 'off') setAiTrendingFilterMode('prioritize');
                    runAiSeasonalTrendingFilter({ forceRefresh: true });
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 flex items-center gap-1 disabled:opacity-60 transition-colors"
                  title="إعادة فحص الكتالوج بالذكاء الاصطناعي وفق تاريخ الجهاز"
                >
                  <RefreshCw className={`w-3 h-3 ${aiTrendingLoading ? 'animate-spin' : ''}`} />
                  <span>{aiTrendingLoading ? 'جارٍ ترشيح AI...' : 'تحديث ترشيحات AI'}</span>
                </button>
              </div>
            </div>

            {aiTrendingError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center justify-between gap-2">
                <span className="font-bold">{aiTrendingError}</span>
                <button
                  type="button"
                  onClick={() => runAiSeasonalTrendingFilter({ forceRefresh: true })}
                  className="px-2.5 py-1 bg-rose-700 hover:bg-rose-600 text-white rounded-lg text-[11px] font-bold shrink-0"
                >
                  إعادة المحاولة
                </button>
              </div>
            )}

            {aiTrendingFilterMode !== 'off' && aiTrendingResult && (
              <div className="p-3 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 text-white rounded-xl border border-stone-700 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-black text-amber-300">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{aiTrendingResult.trendHeadlineAr}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30 font-mono">
                      {aiTrendingResult.aiEngineUsed}
                    </span>
                    <span className="bg-white/10 text-stone-200 px-2 py-0.5 rounded font-bold">
                      {aiTrendingResult.recommendedGsmAr}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-stone-200 leading-relaxed">
                  {aiTrendingResult.trendRationaleAr}
                </p>
                {aiTrendingResult.hotFabrics && aiTrendingResult.hotFabrics.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[11px] text-stone-400 font-semibold">أقمشة رائجة الآن:</span>
                    {aiTrendingResult.hotFabrics.map((fab, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSearchQuery(fab)}
                        className="px-2 py-0.5 rounded bg-white/10 hover:bg-amber-400 hover:text-stone-950 text-[11px] font-bold transition-colors"
                      >
                        🔥 {fab}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* AI Seasonal Insight Report Card */}
        {showAISeasonalReport && (
          <div className={`mt-3 p-5 sm:p-6 rounded-2xl bg-gradient-to-br ${activeSeasonalReport.theme.bg} border ${activeSeasonalReport.theme.border} shadow-xs transition-all`}>
            
            {/* Header: Title + Badges */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white rounded-xl shadow-2xs border border-stone-200/80">
                  {activeSeasonalReport.id === 'summer' && <Sun className="w-5 h-5 text-amber-600" />}
                  {activeSeasonalReport.id === 'winter' && <Snowflake className="w-5 h-5 text-sky-600" />}
                  {activeSeasonalReport.id === 'spring' && <Flower2 className="w-5 h-5 text-emerald-600" />}
                  {activeSeasonalReport.id === 'autumn' && <Leaf className="w-5 h-5 text-orange-600" />}
                  {activeSeasonalReport.id === 'all' && <Sparkles className="w-5 h-5 text-amber-600" />}
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-stone-900 flex items-center gap-2">
                    <span>{activeSeasonalReport.title}</span>
                  </h4>
                  <p className="text-xs text-stone-600 mt-0.5">
                    {activeSeasonalReport.seasonLabel} · {activeSeasonalReport.dateRangeAr} · 58 ولاية
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                <span className={`text-[11px] font-extrabold px-3 py-1 rounded-full shadow-2xs ${activeSeasonalReport.theme.badgeBg}`}>
                  {activeSeasonalReport.badge}
                </span>
              </div>
            </div>

            {/* Quick Metrics Bar: Garments Focus + GSM + Textile Quality */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
              <div className="p-3 bg-white/90 rounded-xl border border-stone-200/70">
                <div className="flex items-center gap-1.5 text-xs text-stone-500 font-semibold mb-1">
                  <Tag className="w-3.5 h-3.5 text-amber-600" />
                  <span>أبرز أصناف الملابس للفصل</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-stone-900">
                  {activeSeasonalReport.garmentFocus}
                </div>
              </div>

              <div className="p-3 bg-white/90 rounded-xl border border-stone-200/70">
                <div className="flex items-center gap-1.5 text-xs text-stone-500 font-semibold mb-1">
                  <Scale className="w-3.5 h-3.5 text-indigo-600" />
                  <span>كثافة القماش الموصى بها (GSM)</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-stone-900">
                  {activeSeasonalReport.recommendedGsm}
                </div>
              </div>

              <div className="p-3 bg-white/90 rounded-xl border border-stone-200/70">
                <div className="flex items-center gap-1.5 text-xs text-stone-500 font-semibold mb-1">
                  <Layers className="w-3.5 h-3.5 text-teal-600" />
                  <span>معيار جودة النسيج والخياطة</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-stone-900">
                  {activeSeasonalReport.textileQualityIndex}
                </div>
              </div>
            </div>

            {/* Apparel Channels Matrix (Retail, Wholesale, Workshops) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mb-4 text-[11px]">
              <div className="p-2.5 bg-white/90 rounded-lg border border-stone-200/70 text-stone-700">
                <strong className="text-stone-950 block mb-0.5">🛍️ مبيعات التجزئة:</strong>
                <span>{activeSeasonalReport.apparelChannels.retail}</span>
              </div>
              <div className="p-2.5 bg-white/90 rounded-lg border border-stone-200/70 text-stone-700">
                <strong className="text-stone-950 block mb-0.5">📦 سيريات الجملة:</strong>
                <span>{activeSeasonalReport.apparelChannels.wholesale}</span>
              </div>
              <div className="p-2.5 bg-white/90 rounded-lg border border-stone-200/70 text-stone-700">
                <strong className="text-stone-950 block mb-0.5">🧵 الورشات والمصانع:</strong>
                <span>{activeSeasonalReport.apparelChannels.workshops}</span>
              </div>
            </div>

            {/* In-depth 3-Column Apparel Diagnostic & Advice */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
              
              {/* Collection Context & AI Diagnostic */}
              <div className="p-3.5 bg-white/80 rounded-xl border border-stone-200/70 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-stone-900">
                  <span className="w-2 h-2 rounded-full bg-amber-600" />
                  <span>تحليل الأزياء والطلب بالذكاء الاصطناعي:</span>
                </div>
                <p className="text-stone-600 leading-relaxed">
                  {activeSeasonalReport.collectionContext}
                </p>
                <div className="p-2 bg-stone-50 rounded-lg border border-stone-100 text-stone-700 leading-relaxed font-medium">
                  💡 {activeSeasonalReport.aiDiagnostic}
                </div>
              </div>

              {/* Buyer & Retailer Advice */}
              <div className="p-3.5 bg-white/80 rounded-xl border border-stone-200/70 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-stone-900">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  <span>إرشادات المشترين وتجار التجزئة:</span>
                </div>
                <p className="text-stone-700 leading-relaxed">
                  {activeSeasonalReport.buyerAdvice}
                </p>
                <div className="text-[11px] text-stone-500 pt-1 border-t border-stone-100">
                  📦 {activeSeasonalReport.packagingApparelProtocol}
                </div>
              </div>

              {/* Workshop & Manufacturing Insights */}
              <div className="p-3.5 bg-white/80 rounded-xl border border-stone-200/70 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-stone-900">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  <span>توجيهات لورشات الخياطة والإنتاج:</span>
                </div>
                <p className="text-stone-700 leading-relaxed">
                  {activeSeasonalReport.workshopAdvice}
                </p>
                <div className="text-[11px] text-stone-500 pt-1 border-t border-stone-100">
                  توليد باركود GS1 DZ (613) فوري ومقاسات السنتيمتر cm لكل قطعة.
                </div>
              </div>

            </div>

            {/* Kids vs Adults AI 4-Season Tailoring Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 text-xs">
              <div className="p-3.5 bg-white/95 rounded-xl border border-sky-200/80 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-sky-950">تخصيص الأولاد والأطفال ({activeSeasonalReport.shortLabelAr})</span>
                  <span className="text-[11px] font-bold bg-sky-50 text-sky-900 border border-sky-200 px-2 py-0.5 rounded-md">
                    {activeSeasonalReport.kidsVsAdultsGuidance.gsmKidsAr}
                  </span>
                </div>
                <p className="text-stone-700 leading-relaxed">{activeSeasonalReport.kidsVsAdultsGuidance.kidsAr}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeason('winter');
                      handleChangeAutopilotMode('winter');
                      setSelectedAudience('kids');
                      setSelectedCategory('kids');
                    }}
                    className="px-2.5 py-1 bg-sky-700 hover:bg-sky-600 text-white rounded-lg text-[11px] font-bold transition-colors"
                  >
                    عرض ملابس الشتاء للأولاد ❄️
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAudience('kids');
                      setSelectedCategory('kids');
                    }}
                    className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-[11px] font-bold transition-colors"
                  >
                    كل أزياء الأولاد ({products.filter((p) => p.category === 'kids').length})
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-white/95 rounded-xl border border-stone-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-stone-950">تخصيص الكبار: رجال ونساء ({activeSeasonalReport.shortLabelAr})</span>
                  <span className="text-[11px] font-bold bg-stone-100 text-stone-800 border border-stone-200 px-2 py-0.5 rounded-md">
                    {activeSeasonalReport.kidsVsAdultsGuidance.gsmAdultsAr}
                  </span>
                </div>
                <p className="text-stone-700 leading-relaxed">{activeSeasonalReport.kidsVsAdultsGuidance.adultsAr}</p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeason('winter');
                      handleChangeAutopilotMode('winter');
                      setSelectedCategory('all');
                      setSelectedAudience('adults');
                    }}
                    className="px-2.5 py-1 bg-stone-900 hover:bg-stone-800 text-amber-300 rounded-lg text-[11px] font-bold transition-colors"
                  >
                    عرض ملابس الشتاء للكبار ❄️
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedAudience('adults');
                    }}
                    className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-[11px] font-bold transition-colors"
                  >
                    كل أزياء الكبار ({products.filter((p) => p.category === 'men' || p.category === 'women').length})
                  </button>
                </div>
              </div>
            </div>

            {/* Clickable Recommended Fabrics Chips */}
            <div className="mt-4 pt-3 border-t border-stone-200/60 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1">
                <span>أبرز خامات الموسم الموصى بها:</span>
              </span>
              {activeSeasonalReport.recommendedFabrics.map((fabric, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSearchQuery(fabric)}
                  className="text-xs bg-white hover:bg-amber-100 text-stone-700 hover:text-amber-900 px-2.5 py-1 rounded-lg border border-stone-200 hover:border-amber-300 transition-all font-medium flex items-center gap-1 shadow-2xs"
                  title={`بحث فوري عن ملابس بقماش: ${fabric}`}
                >
                  <span>🧵 {fabric}</span>
                </button>
              ))}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[11px] text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded-lg border border-rose-200 transition-colors"
                >
                  مسح كلمة البحث ✕
                </button>
              )}
            </div>

          </div>
        )}

        {/* Robots + Gemini AI + Google Market Requirements & Tri-Party Satisfaction Room */}
        <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-stone-950 via-stone-900 to-stone-950 text-white border border-stone-800 shadow-md space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-stone-800">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400 text-stone-950 text-xs font-black">
                  <Bot className="w-3.5 h-3.5" />
                  <span>غرفة الروبوتات والذكاء الاصطناعي وڨوڨل</span>
                </span>
                <span className="text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  {triSatisfactionReport ? `${triSatisfactionReport.robotsActivatedCount} روبوتات مفعّلة` : '6 روبوتات فحص السوق'}
                </span>
                <span className="text-[11px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  <span>{triSatisfactionReport?.aiEngineUsed || 'Gemini + Google Search'}</span>
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-white">
                فحص متطلبات السوق والمشترين وإرضاء المشترين والتجار وأصحاب الورشات حسب الفصول الأربعة
              </h3>
              <p className="text-[11px] text-stone-300">
                الصيف في الصيف ☀️ · الشتاء في الشتاء ❄️ · الملابس الحرفية والورشات في الخريف 🍂🧵 · الربيع في الربيع 🌸 (ملابس وأنسجة مرخصة فقط — القانون 18-05)
              </p>
            </div>

            {triSatisfactionReport && (
              <div className="flex items-center gap-3 shrink-0 bg-white/5 border border-white/10 px-3.5 py-2 rounded-xl">
                <div>
                  <div className="text-[10px] text-stone-400 font-bold">مؤشر التناغم وإرضاء السوق</div>
                  <div className="text-lg font-black text-emerald-400 tabular-nums">
                    {triSatisfactionReport.overallMarketHarmonyPct}%
                  </div>
                </div>
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              </div>
            )}
          </div>

          {/* Interactive Market Scan Input + Launch CTA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={marketScanQuery}
              onChange={(e) => setMarketScanQuery(e.target.value)}
              placeholder="اكتب متطلب سوق أو طلب مشتري لفحصه (مثال: كراكو خريفي مطرز بالمجبود أو معاطف شتوية صوف)..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-700 text-xs text-white placeholder:text-stone-400 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              disabled={isRunningTriScan}
              onClick={handleRunTriSatisfactionScan}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black flex items-center justify-center gap-2 disabled:opacity-60 transition-colors shrink-0 shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningTriScan ? 'animate-spin' : ''}`} />
              <span>{isRunningTriScan ? 'جارٍ فحص السوق وڨوڨل...' : 'تشغيل الروبوتات + AI + ڨوڨل الآن 🚀'}</span>
            </button>
          </div>

          {triScanError && (
            <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs text-rose-200 font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{triScanError}</span>
            </div>
          )}

          {triSatisfactionReport && (
            <>
              {/* 4-Season Publishing Matrix */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {triSatisfactionReport.seasonalMatrix.map((row) => {
                  const isCurrentSelected = selectedSeason === row.seasonId;
                  return (
                    <button
                      key={row.seasonId}
                      type="button"
                      onClick={() => {
                        setSelectedSeason(row.seasonId);
                        handleChangeAutopilotMode(row.seasonId);
                      }}
                      className={`text-right p-3 rounded-xl border transition-all space-y-1.5 ${
                        isCurrentSelected
                          ? 'bg-amber-400/15 border-amber-400 ring-1 ring-amber-400/50'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-amber-300">{row.seasonLabelAr}</span>
                        <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          {row.satisfactionMatchPct}% مطابقة
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-white leading-snug">{row.garmentRuleAr}</div>
                      <div className="flex items-center justify-between text-[10px] text-stone-300 pt-1 border-t border-white/10">
                        <span>منشور: <strong className="text-white tabular-nums">{row.publishedCatalogCount}</strong></span>
                        <span>طلب مفتوح: <strong className="text-amber-300 tabular-nums">{row.openBuyersDemandCount}</strong></span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 3 Live Satisfaction Pillars: Buyers + Merchants + Workshop Artisans */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-white/5 border border-sky-500/30 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-sky-300 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>إرضاء المشترين</span>
                    </span>
                    <span className="text-sm font-black text-white tabular-nums">
                      {triSatisfactionReport.buyerSatisfactionPct}%
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-200 leading-relaxed">
                    {triSatisfactionReport.buyerSatisfactionActionAr}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-amber-500/30 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5" />
                      <span>إرضاء التجار</span>
                    </span>
                    <span className="text-sm font-black text-white tabular-nums">
                      {triSatisfactionReport.merchantSatisfactionPct}%
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-200 leading-relaxed">
                    {triSatisfactionReport.merchantSatisfactionActionAr}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/5 border border-emerald-500/30 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>إرضاء أصحاب الورشات والحرفيين</span>
                    </span>
                    <span className="text-sm font-black text-white tabular-nums">
                      {triSatisfactionReport.workshopSatisfactionPct}%
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-200 leading-relaxed">
                    {triSatisfactionReport.workshopSatisfactionActionAr}
                  </p>
                </div>
              </div>

              {/* Market Pulse Summary + Google Grounding Sources */}
              <div className="p-3 rounded-xl bg-black/30 border border-white/10 text-[11px] space-y-2">
                <div className="text-stone-100 leading-relaxed">
                  <strong className="text-amber-300">نبض السوق والمتطلبات: </strong>
                  <span>{triSatisfactionReport.marketPulseSummaryAr}</span>
                </div>
                <div className="text-sky-200 leading-relaxed">
                  <strong className="text-sky-300">إشارة ڨوڨل والسوق الوطني: </strong>
                  <span>{triSatisfactionReport.googleTrendsHighlightAr}</span>
                </div>
                {triSatisfactionReport.googleGroundingSources && triSatisfactionReport.googleGroundingSources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                    <span className="text-[10px] text-stone-400 font-bold">مصادر ڨوڨل المرجعية:</span>
                    {triSatisfactionReport.googleGroundingSources.map((src, sIdx) => {
                      const safeUri = sanitizeExternalHttpUrl(src?.uri);
                      if (!safeUri) return null;
                      return (
                        <a
                          key={sIdx}
                          href={safeUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-950/80 hover:bg-sky-900 text-sky-200 border border-sky-700/60 text-[10px] font-bold transition-colors"
                        >
                          <ExternalLink className="w-2.5 h-2.5" />
                          <span className="max-w-[180px] truncate">{src.title}</span>
                        </a>
                      );
                    })}
                  </div>
                )}
                <div className="text-[10px] text-emerald-300/90 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                  <span>{triSatisfactionReport.law1805NoticeAr}</span>
                  <span className="font-mono text-stone-400">آخر فحص: {triSatisfactionReport.scannedAtAr}</span>
                </div>
              </div>
            </>
          )}
        </div>
        </>
        )}

        {/* Product Grid: 3-column on desktop with smooth directional category slide */}
        <div
          id="catalog-products-grid"
          key={catalogGridTransitionKey}
          className={`scroll-mt-32 ${
            slideDirection === 'prev' ? 'animate-category-slide-prev' : 'animate-category-slide-next'
          }`}
        >
        {filteredProducts.length === 0 ? (
          <div className="mt-12 py-16 text-center bg-white rounded-2xl border border-stone-200">
            <SlidersHorizontal className="w-8 h-8 text-stone-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-stone-800">لا توجد ألبسة مطابقة لبحثك</h3>
            <p className="text-xs text-stone-500 mt-1">
              جرب تغيير معايير التصفية، اختيار موسم آخر (صيفي، شتوي، انتقالي)، أو البحث عن فئات أخرى.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedAudience('all');
                setSelectedSaleType('all');
                setSelectedSeason('all');
                setAiTrendingFilterMode('prioritize');
                setSelectedWilaya('all');
                setSelectedGarmentType('all');
                setSelectedFabric('all');
                setSelectedPriceBand('all');
                setCmGuaranteedOnly(false);
                setInStockOnly(false);
                setTrackedOnly(false);
                setSortBy('default');
                setVisualMatchedIds(null);
                setVisualAnalysisResult(null);
                setVisualDemandType('');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors"
            >
              إعادة ضبط الفلاتر والمواسم
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.slice(0, visibleLimit).map((product, productIdx) => {
              const isWholesale = product.saleType === 'wholesale';
              const price = isWholesale ? (product.wholesalePriceDZD || 0) : product.retailPriceDZD;
              const productGallery = Array.from(new Set([product.image, ...(product.galleryImages || [])].map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)));
              const displayedPhoto = (activeCardPhotos[product.id] || '').trim() || productGallery[0] || null;
              const productViews = inspectionStats[product.id]?.views || 140;

              return (
                <div
                  key={product.id}
                  style={{ animationDelay: `${Math.min(productIdx * 25, 150)}ms` }}
                  className="cv-card animate-catalog-card group bg-white rounded-2xl border border-stone-200/90 overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                >
                  {/* Image Slot + Multi-Photo Quick Inspector */}
                  <div>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`معاينة تفاصيل ${product.name}`}
                      className="relative aspect-4/3 bg-stone-50 overflow-hidden cursor-pointer border-b border-stone-100"
                      onClick={() => onSelectProduct(product)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectProduct(product);
                        }
                      }}
                    >
                      {(() => {
                        const fallbackBuildPhoto =
                          product.category === 'women'
                            ? '/src/assets/images/womens_crepe_abaya_1794586805831.jpg'
                            : product.category === 'kids'
                            ? '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg'
                            : '/src/assets/images/mens_blazer_suit_1794586805012.jpg';
                        const resolvedSrc =
                          displayedPhoto && !brokenCardImages[displayedPhoto] ? displayedPhoto : fallbackBuildPhoto;
                        return (
                          <FadeInImage
                            src={resolvedSrc}
                            alt={product.name}
                            loading={productIdx < 3 ? 'eager' : 'lazy'}
                            decoding="async"
                            onError={() => {
                              if (displayedPhoto && !brokenCardImages[displayedPhoto]) {
                                setBrokenCardImages((prev) => ({ ...prev, [displayedPhoto]: true }));
                              }
                            }}
                            className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.04] group-hover:scale-103 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        );
                      })()}

                      {/* Compact Top Type Kicker */}
                      <div className="absolute top-2.5 right-2.5 bg-stone-950/75 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md">
                        {isWholesale ? 'جملة (كرتون)' : 'تجزئة (قطعة)'}
                      </div>

                      {product.isArtisanalLuxury && (
                        <div className="absolute top-2.5 left-2.5 bg-amber-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                          حرفي يدوي
                        </div>
                      )}
                    </div>

                    {/* Multi-Photo Thumbnail Switcher Strip & Clarity Count */}
                    <div className="px-4 pt-2.5 flex items-center justify-between gap-2 bg-white">
                      {productGallery.length > 1 ? (
                        <div className="flex items-center gap-1.5 overflow-x-auto">
                          {productGallery.slice(0, 4).map((thumbUrl, tIdx) => (
                            <button
                              key={tIdx}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveCardPhotos((prev) => ({ ...prev, [product.id]: thumbUrl }));
                                fetch('/api/products/inspect-view', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ productId: product.id, action: 'photo_switch' })
                                }).catch(() => {});
                              }}
                              className={`w-11 h-9 rounded-md overflow-hidden border transition-all shrink-0 ${
                                displayedPhoto === thumbUrl
                                  ? 'border-stone-900 ring-1 ring-stone-900'
                                  : 'border-stone-200 opacity-80 hover:opacity-100'
                              }`}
                              title={`معاينة الصورة ${tIdx + 1}`}
                            >
                              <FadeInImage
                                src={thumbUrl}
                                alt={`${product.name} ${tIdx + 1}`}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover brightness-[1.03] contrast-[1.04]"
                              />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-600">
                          <Camera className="w-3 h-3 text-amber-600" />
                          <span>صورة عالية الوضوح</span>
                        </span>
                      )}
                      <span className="text-[10px] font-mono tabular-nums text-stone-500 shrink-0">
                        {productGallery.length} صور · {productViews.toLocaleString('ar-DZ')} معاينة
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Metadata Row with Season Tag */}
                      <div className="flex items-center justify-between gap-1.5 mb-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-stone-500 font-medium truncate">
                          <span>{product.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{product.originWilaya}</span>
                        </div>

                        {/* Interactive 4-Season Badge */}
                        {(() => {
                          const season = classifyProductSeason(product);
                          const bp = SEASONAL_BLUEPRINTS[season];
                          const isSeasonMatch = isProductRecommendedForSeason(product, seasonalSnapshot);
                          const isArtisanalAutumn =
                            season === 'autumn' &&
                            Boolean(product.isArtisanalCraft || product.isArtisanalLuxury);

                          return (
                            <div className="flex items-center gap-1 shrink-0">
                              {isArtisanalAutumn && (
                                <span
                                  className="text-[9px] font-black text-orange-950 bg-orange-100 border border-orange-300 px-1.5 py-0.5 rounded-md"
                                  title="ملابس حرفية وورشات منشورة في موسم الخريف"
                                >
                                  حرفي يدوي 🧵
                                </span>
                              )}
                              {isSeasonMatch && (
                                <span
                                  className="text-[9px] font-black text-emerald-900 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md"
                                  title="ملائم لتشكيلة الموسم الحالي للألبسة"
                                >
                                  موسم حالي
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSeason(season);
                                }}
                                className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-md border transition-all ${bp.theme.cardBadgeClass}`}
                                title={getSeasonalPublishRuleLabel(season)}
                              >
                                <span>{bp.shortLabelAr} {bp.emoji}</span>
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Fabric Type Indicator */}
                      <div className="text-[11px] text-stone-500 font-medium mb-1 truncate">
                        <span>🧵 {sanitizePublicMerchandiseText(product.fabric)}</span>
                      </div>

                      {/* Product Title */}
                      <h3
                        onClick={() => onSelectProduct(product)}
                        className="text-base font-bold text-stone-900 leading-snug line-clamp-2 cursor-pointer hover:text-amber-800 transition-colors"
                      >
                        {sanitizePublicMerchandiseText(product.name)}
                      </h3>

                      {/* AI Seasonal Trending Insight Badge (when matched by Gemini for current season) */}
                      {aiTrendingFilterMode !== 'off' && (() => {
                        const aiInsight = aiTrendingByProductId.get(product.id);
                        if (!aiInsight) return null;
                        return (
                          <div className="mt-2 p-2 bg-amber-50/90 border border-amber-200 rounded-lg text-[11px] space-y-0.5">
                            <div className="flex items-center justify-between gap-1 font-black text-amber-950">
                              <span className="inline-flex items-center gap-1">
                                <Flame className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>{aiInsight.trendBadgeAr}</span>
                              </span>
                              <span className="text-[10px] font-mono bg-amber-200/80 text-amber-950 px-1.5 py-0.2 rounded">
                                AI {aiInsight.trendScore}%
                              </span>
                            </div>
                            <p className="text-[10px] text-amber-900/90 leading-snug line-clamp-2">
                              {sanitizePublicMerchandiseText(aiInsight.whyTrendingAr)}
                            </p>
                          </div>
                        );
                      })()}

                      {/* Wholesale Specifics */}
                      {isWholesale && product.packDescription && (
                        <p className="mt-2 text-xs text-stone-600 bg-stone-50 p-2 rounded-lg border border-stone-100 leading-relaxed">
                          📦 {sanitizePublicMerchandiseText(product.packDescription)}
                        </p>
                      )}

                      {/* Algerian National Barcode (GS1 DZ - 613) Tag Badge */}
                      {(() => {
                        const barcode = generateAlgerianEAN13(product.id);
                        return (
                          <div className="mt-2.5 flex items-center justify-between p-1.5 px-2.5 bg-indigo-50/70 border border-indigo-200/80 rounded-lg text-[11px]">
                            <div className="flex items-center gap-1.5 font-mono text-indigo-950 font-bold">
                              <Barcode className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span className="tracking-wider">GS1: {formatBarcodeDisplay(barcode)}</span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewingBarcodeProduct(product);
                              }}
                              className="text-[10px] font-bold text-indigo-800 hover:text-indigo-950 bg-white hover:bg-indigo-100 px-2 py-0.5 rounded border border-indigo-300 transition-colors flex items-center gap-1 shrink-0 shadow-2xs"
                              title="معاينة باركود وتذكرة القماش الرسمية (EAN-13 معتمد)"
                            >
                              <span>بطاقة القطعة 🏷️</span>
                            </button>
                          </div>
                        );
                      })()}

                      {/* Vendor name, direct contacts and reputation badge */}
                      <div className="mt-2.5 pt-2 border-t border-stone-100 space-y-2">
                        <div className="flex items-center justify-between text-xs text-stone-500">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onOpenMerchantStore) onOpenMerchantStore(product.vendorId);
                            }}
                            className="text-right hover:text-amber-800 transition-colors font-semibold text-stone-900 flex items-center gap-1.5 group/vendor"
                            title="عرض صفحة المتجر الشخصية للتاجر"
                          >
                            <span>التاجر: {product.vendorName}</span>
                            <span className="text-[10px] text-amber-800 bg-amber-50 group-hover/vendor:bg-amber-100 px-1.5 py-0.5 rounded border border-amber-200">متجر التاجر 🏬</span>
                          </button>

                          <TrustBadge
                            score={product.vendorReputation?.reputationScore || 98}
                            merchantName={product.vendorName}
                            size="sm"
                          />

                          {product.vendorReputation && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onOpenMerchantStore) onOpenMerchantStore(product.vendorId);
                              }}
                              className="inline-flex items-center gap-1.5 font-bold text-stone-800 bg-stone-50 hover:bg-stone-100 px-2 py-1 rounded-lg text-[11px] border border-stone-200 shrink-0 transition-colors"
                              title="عرض تقييمات وآراء المشترين في متجر التاجر"
                            >
                              <div className="flex items-center text-amber-400">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3 h-3 ${
                                      star <= Math.round(product.vendorReputation!.averageRating)
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-stone-300'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="font-black text-stone-900">{product.vendorReputation.averageRating}</span>
                              <span className="text-[10px] text-stone-500 font-normal">({product.vendorReputation.totalReviewsCount} تقييم)</span>
                            </button>
                          )}
                        </div>

                        {/* Compact CM Compliance & Reputation Visual Progress Bars */}
                        <MerchantStoreScoreBars
                          compact
                          reputationScore={product.vendorReputation?.reputationScore ?? 98}
                          cmComplianceRate={product.vendorReputation?.cmComplianceRate ?? 99.4}
                        />

                        {/* Direct Vendor Phone & WhatsApp Contacts (Law 18-07 Masked + 1-to-1 Accepted Frame) */}
                        {product.vendorPhone && (
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <a
                              href={sanitizeTelHref(product.vendorPhone)}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold transition-colors"
                              title="اتصال هاتفي خاص بالتاجر المقبول (محمي 18-07)"
                            >
                              <Phone className="w-3 h-3 text-stone-600" />
                              <span className="tabular-nums font-mono">{maskAlgerianPhonePublic(product.vendorPhone)}</span>
                            </a>
                            {product.vendorWhatsapp && (
                              <a
                                href={`https://wa.me/${sanitizeWhatsAppDigits(product.vendorWhatsapp)}?text=${encodeURIComponent(`السلام عليكم، استفسار عن منتج ${product.name} على منصة الأناقة`)}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold border border-emerald-200 transition-colors"
                                title="مراسلة التاجر المقبول فورياً في إطاره الخاص على واتساب"
                              >
                                <MessageCircle className="w-3 h-3 text-emerald-600" />
                                <span>واتساب</span>
                              </a>
                            )}
                          </div>
                        )}
                        {/* Optional Merchant Links (إن وجدت) */}
                        {((product.optionalLinks && product.optionalLinks.length > 0) || product.vendorSocialLinks?.website) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                            {(() => {
                              const webSafe = sanitizeExternalHttpUrl(product.vendorSocialLinks?.website);
                              return webSafe ? (
                                <a
                                  href={webSafe}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold border border-stone-200 transition-colors"
                                >
                                  <Globe className="w-3 h-3 text-stone-600" />
                                  <span>رابط المتجر</span>
                                </a>
                              ) : null;
                            })()}
                            {(product.optionalLinks || []).slice(0, 2).map((lnk, idx) => {
                              const safeUrl = sanitizeExternalHttpUrl(lnk.url);
                              if (!safeUrl) return null;
                              return (
                                <a
                                  key={`${safeUrl}-${idx}`}
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold border border-amber-200 transition-colors max-w-[160px]"
                                >
                                  <ExternalLink className="w-3 h-3 text-amber-700 shrink-0" />
                                  <span className="truncate">{lnk.label || 'رابط التاجر'}</span>
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Price and Consumer Protection Strip (Platform Profits Hidden) */}
                    <div className="mt-5 pt-4 border-t border-stone-100">
                      
                      {/* Price Lead */}
                      {/* Price & Live Inventory Status */}
                      <div className="flex items-baseline justify-between mb-2 gap-2">
                        <div>
                          <span className="text-xs text-stone-500 font-medium block">
                            {isWholesale ? 'سعر الحزمة الإجمالي (TTC)' : 'سعر البيع النهائي (TTC)'}
                          </span>
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-xl font-extrabold text-stone-950 tabular-nums">
                              {formatCurrencyPrice(price, currency).formatted}
                            </span>
                            {currency !== 'DZD' && (
                              <span className="text-xs text-stone-500 font-bold">
                                ({price.toLocaleString()} د.ج)
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          {isWholesale && product.wholesaleMinPack && (
                            <div className="mb-0.5">
                              <span className="text-[11px] text-stone-500 block">سعر القطعة</span>
                              <span className="text-xs font-bold text-stone-700 tabular-nums">
                                {formatCurrencyPrice(Math.round(price / product.wholesaleMinPack), currency).formatted}
                              </span>
                            </div>
                          )}
                          <span
                            className={`text-[11px] font-bold block ${
                              product.stock <= 0
                                ? 'text-rose-700'
                                : product.stock <= 5
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {product.stock <= 0
                              ? 'نفد المخزون'
                              : product.stock <= 5
                              ? `مخزون محدود (${product.stock})`
                              : `متوفر (${product.stock})`}
                          </span>
                        </div>
                      </div>

                      {/* Algerian Law 18-05 Consumer Trust & Guarantee Box (No Platform Profit Displayed) */}
                      <div className="p-2.5 bg-emerald-50/80 rounded-lg text-[11px] text-emerald-950 border border-emerald-200/80 space-y-1">
                        <div className="flex items-center justify-between font-bold text-emerald-900">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                            <span>مطابق للقانون الجزائري 18-05</span>
                          </span>
                          <span className="text-[10px] bg-emerald-200/70 text-emerald-900 px-1.5 py-0.2 rounded font-extrabold">TTC</span>
                        </div>
                        <div className="flex items-center justify-between text-stone-600 text-[10px]">
                          <span>✓ حق المعاينة والاسترجاع (المادة 24)</span>
                          <span>✓ مقاس بالسنتيمتر (cm) مضمون</span>
                        </div>
                      </div>

                      {/* Track Price Drops & Inventory Status + Callback Request */}
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {onToggleTrackProduct && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleTrackProduct(product);
                            }}
                            className={`py-1.5 px-2.5 text-[11px] font-bold rounded-lg border transition-colors flex items-center justify-center gap-1.5 ${
                              isProductTracked?.(product.id)
                                ? 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700'
                                : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-100'
                            }`}
                            title="تفعيل تنبيهات WebSocket الفورية عند انخفاض السعر أو تغيّر المخزون"
                          >
                            {isProductTracked?.(product.id) ? (
                              <>
                                <BellRing className="w-3.5 h-3.5" />
                                <span>تتم المراقبة (PriceWatch) ✓</span>
                              </>
                            ) : (
                              <>
                                <Bell className="w-3.5 h-3.5 text-amber-600" />
                                <span>مفضلة وتنبيه السعر</span>
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenCallbackModal) {
                              onOpenCallbackModal(product);
                            } else {
                              onSelectProduct(product);
                            }
                          }}
                          className={`py-1.5 px-2.5 text-[11px] font-bold text-amber-950 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs ${
                            onToggleTrackProduct ? '' : 'sm:col-span-2'
                          }`}
                          title="اترك رقم هاتفك ليتصل بك البائع فوراً لتنسيق المقاس والشحن"
                        >
                          <Phone className="w-3.5 h-3.5 text-amber-700" />
                          <span>اطلب اتصال التاجر</span>
                        </button>
                      </div>

                      {/* Card Action Buttons */}
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={() => onSelectProduct(product)}
                          className="flex-1 py-2 px-3 text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>معاينة وتفاصيل</span>
                        </button>

                        <button
                          onClick={() => handleQuickAdd(product)}
                          disabled={product.stock <= 0}
                          className={`py-2 px-4 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-45 ${
                            addedProductId === product.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-900 hover:bg-stone-800 text-white shadow-xs'
                          }`}
                        >
                          {addedProductId === product.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>أضيف للسلة</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>{product.stock <= 0 ? 'نفد المخزون' : 'طلب مباشر'}</span>
                            </>
                          )}
                        </button>
                      </div>

                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>

        {filteredProducts.length > visibleLimit && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 9)}
                className="px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all duration-200 active:scale-[0.98] flex items-center gap-2 cursor-pointer"
              >
                <span>عرض المزيد من المنتجات (+{filteredProducts.length - visibleLimit} قطعة متبقية)</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredProducts.length)}
                className="px-5 py-3 bg-white hover:bg-stone-100 text-stone-900 border border-stone-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                عرض الكل دفعة واحدة ({filteredProducts.length})
              </button>
            </div>
            <span className="text-[11px] text-stone-500">
              يتم عرض {Math.min(visibleLimit, filteredProducts.length)} من أصل {filteredProducts.length} قطعة لتسريع التصفح
            </span>
          </div>
        )}

        {/* Specialized Merchant Matcher (placed gracefully below the catalog grid) */}
        <div id="catalog-specialized-merchants" className="cv-auto mt-12 scroll-mt-32">
          <Suspense fallback={<LoadingSkeleton variant="compact" />}>
            <SpecializedMerchantMatcher
              products={products}
              onOpenStore={(vendorId) => {
                if (onOpenMerchantStore) onOpenMerchantStore(vendorId);
              }}
              onSelectProduct={onSelectProduct}
              onFilterCatalogBySearch={(query) => {
                setSearchQuery(query);
                document.getElementById('catalog-filters-bar')?.scrollIntoView({ behavior: 'smooth' });
              }}
              currency={currency}
            />
          </Suspense>
        </div>

        {/* Merchant Clothing Writing & Buyer Photo/Needs Preview Hub */}
        <div id="merchant-clothing-journal-hub" className="mt-12 scroll-mt-32">
          <Suspense fallback={<LoadingSkeleton variant="compact" label="جارٍ تحميل منشورات التجار ومعاينة الملابس..." />}>
            <MerchantClothingJournalAndBuyerPreviewHub
              products={products}
              currency={currency}
              initialMode="buyer_preview"
              onSelectProduct={onSelectProduct}
              onOpenMerchantStore={onOpenMerchantStore}
              onProductPublished={onProductPublished}
              onFilterCatalogSearch={(q) => setSearchQuery(q)}
            />
          </Suspense>
        </div>

      </div>

      {/* Garment Barcode & GS1 DZ Verification Modal */}
      {viewingBarcodeProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-stone-200 shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-stone-900 via-indigo-950 to-stone-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
                  <Barcode className="w-5 h-5 text-indigo-300" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-2">
                    <span>بطاقة القطعة والباركود الوطني المعتمد</span>
                    <span className="text-[10px] bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded-full border border-indigo-400/30">
                      GS1 DZ 🇩🇿
                    </span>
                  </h3>
                  <p className="text-xs text-stone-300">
                    توثيق معتمد وفق معايير GS1 الجزائر والقانون الجزائري 18-05
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingBarcodeProduct(null)}
                className="w-8 h-8 rounded-full bg-stone-800/80 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5">
              {/* Product Quick Info Card */}
              <div className="flex items-center gap-4 p-3 bg-stone-50 rounded-2xl border border-stone-200">
                {viewingBarcodeProduct.image?.trim() && !brokenCardImages[viewingBarcodeProduct.image.trim()] ? (
                  <FadeInImage
                    src={viewingBarcodeProduct.image.trim()}
                    alt={viewingBarcodeProduct.name}
                    loading="lazy"
                    decoding="async"
                    onError={() => {
                      const url = viewingBarcodeProduct.image?.trim();
                      if (url) setBrokenCardImages((prev) => ({ ...prev, [url]: true }));
                    }}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-stone-200 bg-stone-100"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
                    <Barcode className="w-6 h-6 text-indigo-400" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    {viewingBarcodeProduct.categoryLabel} · {viewingBarcodeProduct.originWilaya}
                  </span>
                  <h4 className="font-bold text-stone-900 text-sm truncate mt-1">
                    {viewingBarcodeProduct.name}
                  </h4>
                  <p className="text-xs font-semibold text-stone-600 mt-0.5">
                    التاجر: {viewingBarcodeProduct.vendorName}
                  </p>
                </div>
                <div className="text-left shrink-0">
                  <span className="text-xs text-stone-500 block">السعر النهائي</span>
                  <span className="font-extrabold text-base text-stone-900 tabular-nums">
                    {formatCurrencyPrice(
                      viewingBarcodeProduct.saleType === 'wholesale'
                        ? (viewingBarcodeProduct.wholesalePriceDZD || 0)
                        : viewingBarcodeProduct.retailPriceDZD,
                      currency
                    ).formatted}
                  </span>
                </div>
              </div>

              {/* High-res Algerian EAN-13 Barcode Visual */}
              {(() => {
                const barcode = generateAlgerianEAN13(viewingBarcodeProduct.id);
                return (
                  <div className="p-4 bg-white rounded-2xl border-2 border-dashed border-indigo-200 text-center space-y-3">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span className="font-bold text-indigo-900 flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>منشأ جزائري موثق (رمز الدولة 613)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(barcode);
                          setCopiedBarcode(true);
                          setTimeout(() => setCopiedBarcode(false), 2000);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-stone-600 hover:text-stone-900 bg-stone-100 px-2 py-1 rounded-md transition-colors"
                      >
                        {copiedBarcode ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700 font-bold">تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>نسخ الرمز</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="py-2 flex justify-center">
                      <BarcodeVisual
                        barcode={barcode}
                        productName={viewingBarcodeProduct.name}
                        sku={viewingBarcodeProduct.id.toUpperCase()}
                        priceDZD={
                          viewingBarcodeProduct.saleType === 'wholesale'
                            ? (viewingBarcodeProduct.wholesalePriceDZD || 0)
                            : viewingBarcodeProduct.retailPriceDZD
                        }
                        workshopName={viewingBarcodeProduct.vendorName}
                        size="md"
                        showTagDetails={false}
                        onVerifyClick={() => {
                          if (onOpenBarcodeHub) {
                            setViewingBarcodeProduct(null);
                            onOpenBarcodeHub();
                          }
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-stone-100">
                      <div className="p-2 bg-stone-50 rounded-lg">
                        <span className="text-stone-400 block text-[10px]">رمز الدولة</span>
                        <span className="font-black text-stone-800 font-mono">613 (الجزائر)</span>
                      </div>
                      <div className="p-2 bg-stone-50 rounded-lg">
                        <span className="text-stone-400 block text-[10px]">رمز الورشة</span>
                        <span className="font-black text-stone-800 font-mono">8410</span>
                      </div>
                      <div className="p-2 bg-stone-50 rounded-lg">
                        <span className="text-stone-400 block text-[10px]">المطابقة</span>
                        <span className="font-black text-emerald-700">Modulo-10 ✓</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Garment Specifications & Law 18-05 Compliance Details */}
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
                <div className="font-bold text-stone-800 flex items-center justify-between">
                  <span>المواصفات الفنية للقطعة (مطابقة للقانون 18-05):</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                    ألبسة وأقمشة فقط ✓
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-stone-700 text-[11px]">
                  <div>• نوع القماش: <span className="font-bold text-stone-900">{viewingBarcodeProduct.fabric}</span></div>
                  <div>• الولاية: <span className="font-bold text-stone-900">{viewingBarcodeProduct.originWilaya}</span></div>
                  <div>• المقاسات المتوفرة: <span className="font-bold text-stone-900">{viewingBarcodeProduct.sizes?.join(', ') || 'S, M, L, XL'}</span></div>
                  <div>• حق المعاينة: <span className="font-bold text-emerald-700">مكفول قبل الدفع</span></div>
                </div>
              </div>

              {/* Direct 1-Click Connectors: WhatsApp, Phone */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-bold text-stone-700">الربط التلقائي المباشر بالتاجر والدفع الإلكتروني:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {viewingBarcodeProduct.vendorWhatsapp && (
                    <a
                      href={`https://wa.me/${sanitizeWhatsAppDigits(viewingBarcodeProduct.vendorWhatsapp)}?text=${encodeURIComponent(
                        `السلام عليكم، أنا مهتم بمنتج "${viewingBarcodeProduct.name}" (الباركود: ${generateAlgerianEAN13(viewingBarcodeProduct.id)}) على منصة الأناقة، أرجو تأكيد توفر المقاس والتوصيل.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-2 p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>تواصل واتساب خاص بالتاجر المقبول</span>
                    </a>
                  )}

                  {viewingBarcodeProduct.vendorPhone && (
                    <a
                      href={sanitizeTelHref(viewingBarcodeProduct.vendorPhone)}
                      className="flex items-center justify-center gap-2 p-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-bold text-xs shadow-xs transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span>اتصال هاتفي ({maskAlgerianPhonePublic(viewingBarcodeProduct.vendorPhone)})</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {onOpenBarcodeHub && (
                    <button
                      type="button"
                      onClick={() => {
                        setViewingBarcodeProduct(null);
                        onOpenBarcodeHub();
                      }}
                      className="flex-1 py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold text-xs rounded-xl border border-indigo-300 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Barcode className="w-3.5 h-3.5 text-indigo-700" />
                      <span>مركز التوثيق الشامل والباركود</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
                    title="طباعة بطاقة القطعة والباركود"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة البطاقة</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-stone-100 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>المنصة وسيط برمجي محايد (مسؤولية مادية 0 د.ج)</span>
              </span>
              <button
                type="button"
                onClick={() => setViewingBarcodeProduct(null)}
                className="px-4 py-1.5 bg-stone-800 hover:bg-stone-900 text-white font-bold rounded-lg transition-colors"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
