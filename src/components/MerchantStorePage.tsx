import React, { useState, useMemo, useEffect } from 'react';
import { 
  Building2, 
  Phone, 
  MessageCircle, 
  MapPin, 
  Star, 
  BadgeCheck, 
  ShieldCheck, 
  Share2, 
  Check, 
  ArrowRight, 
  Store, 
  PlusCircle, 
  Eye, 
  ShoppingCart, 
  CheckCircle2, 
  Award, 
  Clock, 
  Package, 
  SlidersHorizontal,
  FileCheck,
  ExternalLink,
  Globe,
  Sparkles,
  Percent,
  MessageSquare,
  ThumbsUp,
  Send,
  Bell,
  BellRing,
  Camera,
  Navigation,
  LayoutGrid,
  Grid3x3,
  List,
  Search,
  ArrowUpDown,
  Filter,
  Sun,
  Snowflake,
  Flower2,
  Leaf,
  Barcode,
  ChevronLeft,
  ChevronRight,
  X,
  Layers,
  ArrowDownWideNarrow,
  TrendingUp,
  TrendingDown,
  Flame
} from 'lucide-react';
import { Product, SaleType, MerchantProfile, VendorReview, ClothingCategory, Order, LiveOrderProgressState } from '../types';
import { ALGERIAN_MERCHANT_PROFILES, VENDOR_REPUTATIONS, ALGERIAN_WILAYAS, HISTORICAL_STORE_ORDER_LEDGER } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { MerchantPersonalStoreStudio } from './MerchantPersonalStoreStudio';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';
import { isStoreFollowed, toggleFollowStore } from '../utils/stockAlertManager';
import { MerchantWorkshopGeoMap } from './MerchantWorkshopGeoMap';
import { MerchantImageStudioModal } from './MerchantImageStudioModal';
import { MerchantSmartPriceAlertModal, analyzeProductCompetitivePricing } from './MerchantSmartPriceAlertModal';
import {
  SeasonalFilter,
  AudienceGroupFilter,
  SEASONAL_BLUEPRINTS,
  SEASONAL_MODE_EVENT,
  classifyProductSeason,
  getCurrentAlgerianSeasonalSnapshot,
  scoreProductForSeason,
  matchesAudienceGroup,
} from '../utils/seasonalEngine';
import { generateAlgerianEAN13, formatBarcodeDisplay } from '../utils/algerianBarcode';
import { computeStoreBestsellers } from '../utils/storeBestsellers';
import { computeMerchantAchievements } from '../utils/merchantAchievements';
import { MerchantAchievementBadgesCard } from './MerchantAchievementBadgesCard';
import { MetricProgressBar } from './MerchantComplianceProgressBar';
import { FadeInImage } from './FadeInImage';
import { MerchantLicensedPhotoSpace } from './MerchantLicensedPhotoSpace';
import { LoadingSkeleton } from './LoadingSkeleton';
import {
  HIDDEN_FROM_VISITORS_REGISTRY_LABEL,
  HIDDEN_FROM_VISITORS_TAX_LABEL,
  maskAlgerianPhonePublic,
  maskPersonalOwnerName,
  sanitizePublicMerchandiseText,
  sanitizeTelHref,
  sanitizeWhatsAppDigits,
} from '../utils/algerianPrivacy';
import { isLawfulPublicClothingProduct } from '../utils/statutoryGuardrailEngine';
const MerchantClothingJournalAndBuyerPreviewHub = React.lazy(() =>
  import('./MerchantClothingJournalAndBuyerPreviewHub').then((m) => ({
    default: m.MerchantClothingJournalAndBuyerPreviewHub,
  }))
);

export type GridViewMode = 'comfortable' | 'compact' | 'list';

interface MerchantStorePageProps {
  vendorId: string;
  products: Product[];
  orders?: Order[];
  liveOrderStates?: Record<string, LiveOrderProgressState>;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number, type: SaleType, selectedSize?: string, selectedColor?: string) => void;
  onOpenPublishModal: () => void;
  currency?: AllowedCurrency;
  onAddNewProduct?: (product: Product) => void;
  onUpdateProduct?: (product: Product) => void;
  onUpdateMerchantProfile?: (profile: MerchantProfile) => void;
  onOpenStockAlertHub?: () => void;
  onSwitchStore?: (vendorId: string) => void;
  onOpenLogistics?: () => void;
}

export const MerchantStorePage: React.FC<MerchantStorePageProps> = ({
  vendorId,
  products,
  orders = [],
  liveOrderStates = {},
  onBack,
  onSelectProduct,
  onAddToCart,
  onOpenPublishModal,
  currency = 'DZD',
  onAddNewProduct,
  onUpdateProduct,
  onUpdateMerchantProfile,
  onOpenStockAlertHub,
  onSwitchStore,
  onOpenLogistics,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [selectedSaleType, setSelectedSaleType] = useState<'all' | SaleType>('all');
  const [favoritesFilter, setFavoritesFilter] = useState<'all' | SaleType>('all');
  const [heroCardTab, setHeroCardTab] = useState<'overview' | 'most_ordered'>('overview');
  useEffect(() => {
    setFavoritesFilter('all');
    setHeroCardTab('overview');
  }, [vendorId]);
  const [quickAddedId, setQuickAddedId] = useState<string | null>(null);
  const [isFollowed, setIsFollowed] = useState<boolean>(() => isStoreFollowed(vendorId));
  const [isImageStudioOpen, setIsImageStudioOpen] = useState(false);
  const [isSmartPriceAlertOpen, setIsSmartPriceAlertOpen] = useState(false);
  const [showPhotoPublishingSpace, setShowPhotoPublishingSpace] = useState(false);
  const [showGeoMap, setShowGeoMap] = useState(true);

  // Dynamic In-Store Grid & Filtering State
  const [gridViewMode, setGridViewMode] = useState<GridViewMode>('comfortable');
  const [storeSearchQuery, setStoreSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | ClothingCategory>('all');
  const [selectedAudience, setSelectedAudience] = useState<AudienceGroupFilter>('all');
  const [selectedSeason, setSelectedSeason] = useState<SeasonalFilter>('all');
  const [seasonalSnapshot, setSeasonalSnapshot] = useState(() => getCurrentAlgerianSeasonalSnapshot());
  useEffect(() => {
    const syncSeason = () => setSeasonalSnapshot(getCurrentAlgerianSeasonalSnapshot());
    window.addEventListener(SEASONAL_MODE_EVENT, syncSeason);
    return () => window.removeEventListener(SEASONAL_MODE_EVENT, syncSeason);
  }, []);
  const [sortBy, setSortBy] = useState<'newest' | 'bestselling' | 'price_asc' | 'price_desc' | 'rating' | 'stock'>('newest');
  const [itemsPerPage, setItemsPerPage] = useState<number>(12);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [includePartnerProducts, setIncludePartnerProducts] = useState<boolean>(false);

  // Review & Rating State
  const initialReviews: VendorReview[] = VENDOR_REPUTATIONS[vendorId]?.recentReviews || [
    {
      id: `rev-sample-1`,
      buyerName: 'ياسين ح. (محل ألبسة رجالية)',
      wilaya: '19 - سطيف',
      rating: 5,
      date: 'منذ يومين',
      comment: 'التعامل مع الورشة احترافي جداً، الأقمشة والخياطة مطابقة تماماً لما في الصور والمقاسات بالسنتيمتر cm مضبوطة 100%.',
      purchaseType: 'wholesale',
      cmMatchConfirmed: true
    },
    {
      id: `rev-sample-2`,
      buyerName: 'مريم ب.',
      wilaya: '16 - الجزائر العاصمة',
      rating: 5,
      date: 'منذ 4 أيام',
      comment: 'سلعة ممتازة وتغليف متقن ووصلت في وقت قياسي عبر ياليدين. أنصح بالتعامل معه.',
      purchaseType: 'retail',
      cmMatchConfirmed: true
    }
  ];

  const [reviewsList, setReviewsList] = useState<VendorReview[]>(initialReviews);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewName, setReviewName] = useState<string>('');
  const [reviewWilaya, setReviewWilaya] = useState<string>('16 - الجزائر العاصمة');
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewPurchaseType, setReviewPurchaseType] = useState<SaleType>('retail');
  const [reviewCmConfirmed, setReviewCmConfirmed] = useState<boolean>(true);
  const [isReviewSubmitted, setIsReviewSubmitted] = useState<boolean>(false);

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) return;

    const newRev: VendorReview = {
      id: `rev-${Date.now()}`,
      buyerName: reviewName.trim(),
      wilaya: reviewWilaya,
      rating: reviewRating,
      date: 'الآن (مباشر)',
      comment: reviewComment.trim(),
      purchaseType: reviewPurchaseType,
      cmMatchConfirmed: reviewCmConfirmed
    };

    setReviewsList(prev => [newRev, ...prev]);
    setIsReviewSubmitted(true);
    setReviewName('');
    setReviewComment('');
    setTimeout(() => setIsReviewSubmitted(false), 4000);
  };

  // Retrieve merchant profile or synthesize a compliant default
  const merchant: MerchantProfile = ALGERIAN_MERCHANT_PROFILES[vendorId] || {
    id: vendorId,
    storeName: products.find(p => p.vendorId === vendorId)?.vendorName || 'متجر التاجر المعتمد',
    ownerName: 'التاجر المعتمد',
    phone: products.find(p => p.vendorId === vendorId)?.vendorPhone || '0550 00 00 00',
    whatsappPhone: products.find(p => p.vendorId === vendorId)?.vendorWhatsapp || '213550000000',
    wilaya: products.find(p => p.vendorId === vendorId)?.originWilaya || '16 - الجزائر العاصمة',
    address: 'الجزائر',
    legalType: 'commercial_register',
    legalRegistrationNumber: 'RC-DZ-2026-VERIFIED',
    taxNif: '0020160098124032',
    bio: 'متجر ملابس معتمد داخل الجزائر يلتزم بجدول السنتيمتر وحق الاسترجاع طبقا للقانون 18-05.',
    establishedYear: 2020,
    reputationScore: 98,
    averageRating: 4.9,
    totalReviewsCount: 110,
    completedOrdersCount: 260,
    cmComplianceRate: 99.4,
    verifiedAlgerianLaw: true,
    specialties: ['ألبسة جاهزة', 'بيع بالجملة والتجزئة']
  };

  // Vendor's direct products
  const vendorDirectProducts = useMemo(() => {
    return products.filter(p => p.vendorId === vendorId);
  }, [products, vendorId]);
  const vendorProducts = vendorDirectProducts;

  const priceOptimizationCount = useMemo(() => {
    return vendorDirectProducts.filter((prod) => {
      const analysis = analyzeProductCompetitivePricing(prod, products);
      return analysis.status === 'needs_adjustment' || analysis.status === 'can_beat_tie';
    }).length;
  }, [vendorDirectProducts, products]);

  // Partner workshop products from the same wilaya/category
  const partnerProductsCount = useMemo(() => {
    const wilayaBase = merchant.wilaya.replace(/^\d+\s*-\s*/, '');
    return products.filter(p => p.vendorId !== vendorId && (p.originWilaya.includes(wilayaBase) || p.originWilaya.includes('سطيف') || p.originWilaya.includes('الجزائر'))).length;
  }, [products, vendorId, merchant.wilaya]);

  // Base product pool
  const baseProducts = useMemo(() => {
    if (includePartnerProducts) {
      const wilayaBase = merchant.wilaya.replace(/^\d+\s*-\s*/, '');
      const partners = products.filter(p => p.vendorId !== vendorId && (p.originWilaya.includes(wilayaBase) || p.originWilaya.includes('سطيف') || p.originWilaya.includes('الجزائر')));
      return [...vendorDirectProducts, ...partners];
    }
    return vendorDirectProducts;
  }, [vendorDirectProducts, includePartnerProducts, products, vendorId, merchant.wilaya]);

  // Category & Audience counts
  const categoryCounts = useMemo(() => {
    const men = baseProducts.filter(p => p.category === 'men').length;
    const women = baseProducts.filter(p => p.category === 'women').length;
    const kids = baseProducts.filter(p => p.category === 'kids').length;
    return {
      all: baseProducts.length,
      adults: men + women,
      men,
      women,
      kids,
    };
  }, [baseProducts]);

  // 4-Season counts
  const seasonCounts = useMemo(() => {
    const counts: Record<SeasonalFilter, number> = {
      all: baseProducts.length,
      winter: 0,
      spring: 0,
      summer: 0,
      autumn: 0,
    };
    baseProducts.forEach(p => {
      const s = classifyProductSeason(p);
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [baseProducts]);

  // Multi-criteria filtering + Algerian publication law compliance
  const filteredProducts = useMemo(() => {
    return baseProducts.filter(p => {
      if (!isLawfulPublicClothingProduct(p)) return false;
      // Sale Type
      if (selectedSaleType !== 'all' && p.saleType !== selectedSaleType) return false;
      // Category & Audience
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!matchesAudienceGroup(p.category, selectedAudience)) return false;
      // Season
      if (selectedSeason !== 'all' && classifyProductSeason(p) !== selectedSeason) return false;
      // In-store search query
      if (storeSearchQuery.trim() !== '') {
        const q = storeSearchQuery.trim().toLowerCase();
        const inName = p.name.toLowerCase().includes(q);
        const inFabric = p.fabric.toLowerCase().includes(q);
        const inWilaya = p.originWilaya.toLowerCase().includes(q);
        const inPack = (p.packDescription || '').toLowerCase().includes(q);
        const inDesc = (p.description || '').toLowerCase().includes(q);
        if (!inName && !inFabric && !inWilaya && !inPack && !inDesc) return false;
      }
      return true;
    });
  }, [baseProducts, selectedSaleType, selectedCategory, selectedAudience, selectedSeason, storeSearchQuery]);

  // Store Bestsellers ("مفضلات المتجر") derived from historical & live order ledger
  const bestsellersSummary = useMemo(() => {
    return computeStoreBestsellers(baseProducts, orders, HISTORICAL_STORE_ORDER_LEDGER, favoritesFilter);
  }, [baseProducts, orders, favoritesFilter]);

  // Verified Merchant Achievement Badges derived from completed logistics orders
  const achievementsEvaluation = useMemo(() => {
    return computeMerchantAchievements({
      merchant,
      vendorProducts: vendorDirectProducts,
      liveOrders: orders,
      historicalOrders: HISTORICAL_STORE_ORDER_LEDGER,
      liveOrderStates,
      reputation: VENDOR_REPUTATIONS[vendorId],
    });
  }, [merchant, vendorDirectProducts, orders, liveOrderStates, vendorId]);

  const cardMostOrderedProducts = useMemo(() => {
    const directSummary = computeStoreBestsellers(vendorDirectProducts, orders, HISTORICAL_STORE_ORDER_LEDGER, 'all');
    return directSummary.bestsellers.length > 0
      ? directSummary.bestsellers
      : directSummary.allRankedProducts.slice(0, 3);
  }, [vendorDirectProducts, orders]);

  const bestsellerStatsById = useMemo(() => {
    const fullSummary = computeStoreBestsellers(baseProducts, orders, HISTORICAL_STORE_ORDER_LEDGER, 'all');
    const lookup = new Map<string, { unitsSold: number; ordersCount: number; totalRevenueDZD: number; rank: number }>();
    fullSummary.allRankedProducts.forEach((item) => {
      lookup.set(item.product.id, {
        unitsSold: item.unitsSold,
        ordersCount: item.ordersCount,
        totalRevenueDZD: item.totalRevenueDZD,
        rank: item.rank,
      });
    });
    return lookup;
  }, [baseProducts, orders]);

  // Dynamic sorting
  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    switch (sortBy) {
      case 'bestselling':
        return list.sort((a, b) => {
          const statA = bestsellerStatsById.get(a.id);
          const statB = bestsellerStatsById.get(b.id);
          const unitsDiff = (statB?.unitsSold ?? 0) - (statA?.unitsSold ?? 0);
          if (unitsDiff !== 0) return unitsDiff;
          const ordersDiff = (statB?.ordersCount ?? 0) - (statA?.ordersCount ?? 0);
          if (ordersDiff !== 0) return ordersDiff;
          return (statB?.totalRevenueDZD ?? 0) - (statA?.totalRevenueDZD ?? 0);
        });
      case 'price_asc':
        return list.sort((a, b) => {
          const pA = a.saleType === 'wholesale' ? (a.wholesalePriceDZD || 0) : a.retailPriceDZD;
          const pB = b.saleType === 'wholesale' ? (b.wholesalePriceDZD || 0) : b.retailPriceDZD;
          return pA - pB;
        });
      case 'price_desc':
        return list.sort((a, b) => {
          const pA = a.saleType === 'wholesale' ? (a.wholesalePriceDZD || 0) : a.retailPriceDZD;
          const pB = b.saleType === 'wholesale' ? (b.wholesalePriceDZD || 0) : b.retailPriceDZD;
          return pB - pA;
        });
      case 'rating':
        return list.sort((a, b) => (b.vendorReputation?.averageRating || 0) - (a.vendorReputation?.averageRating || 0));
      case 'stock':
        return list.sort((a, b) => b.stock - a.stock);
      case 'newest':
      default:
        return list.sort(
          (a, b) =>
            scoreProductForSeason(b, seasonalSnapshot) -
            scoreProductForSeason(a, seasonalSnapshot)
        );
    }
  }, [filteredProducts, sortBy, bestsellerStatsById, seasonalSnapshot]);

  // Dynamic pagination
  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    if (itemsPerPage >= 999) return sortedProducts;
    const start = (safeCurrentPage - 1) * itemsPerPage;
    return sortedProducts.slice(start, start + itemsPerPage);
  }, [sortedProducts, safeCurrentPage, itemsPerPage]);

  const handleCopyStoreLink = async () => {
    let storeUrl = `https://souq-alanaqadz.com/?store=${encodeURIComponent(vendorId)}`;
    if (typeof window !== 'undefined' && window.location?.origin) {
      const url = new URL(window.location.origin + (window.location.pathname || '/'));
      url.searchParams.set('store', vendorId);
      storeUrl = url.toString();
    }

    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(storeUrl);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = storeUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        // ignore fallback copy errors
      }
    }

    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const handleQuickAdd = (product: Product) => {
    onAddToCart(product, 1, product.saleType, product.sizes?.[0] || 'M', product.colors?.[0] || 'عادي');
    setQuickAddedId(product.id);
    setTimeout(() => setQuickAddedId(null), 1500);
  };

  const safeTelHref = sanitizeTelHref(merchant.phone);
  const safeWaDigits = sanitizeWhatsAppDigits(merchant.whatsappPhone || merchant.phone);
  const maskedPublicPhone = maskAlgerianPhonePublic(merchant.phone);
  const maskedOwnerDisplay = maskPersonalOwnerName(merchant.ownerName);

  return (
    <div className="py-8 bg-stone-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Back navigation & action header */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 hover:text-stone-950 transition-colors bg-white px-3 py-2 rounded-xl border border-stone-200 shadow-xs"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للكتالوج العام</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyStoreLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-stone-100 text-stone-800 text-xs font-bold rounded-xl border border-stone-200 shadow-xs transition-colors"
              title="مشاركة رابط صفحة المتجر على فيسبوك ومجموعات التجارة"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">تم نسخ رابط المتجر!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-stone-600" />
                  <span>مشاركة صفحة المتجر</span>
                </>
              )}
            </button>

            <button
              onClick={() => {
                const res = toggleFollowStore(vendorId, merchant.storeName, merchant.wilaya);
                setIsFollowed(res.isNowFollowed);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black rounded-xl border shadow-xs transition-colors ${
                isFollowed 
                  ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                  : 'bg-white hover:bg-amber-50 text-stone-900 border-amber-300 hover:border-amber-400'
              }`}
              title="تلقي إشعارات فورية عند إضافة هذا المتجر لسلع جديدة أو تخفيض أسعاره"
            >
              <BellRing className={`w-4 h-4 ${isFollowed ? 'text-white' : 'text-amber-500'}`} />
              <span>{isFollowed ? 'متابع (تنبيهات المخزون نشطة 🔔)' : 'متابعة المتجر وتفعيل التنبيهات 🔔'}</span>
            </button>

            {onOpenStockAlertHub && (
              <button
                onClick={onOpenStockAlertHub}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold rounded-xl shadow-xs transition-colors"
                title="فتح مركز تنبيهات المخزون والتخفيضات"
              >
                <Bell className="w-4 h-4 text-emerald-600" />
                <span>مركز التنبيهات 🏷️</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsSmartPriceAlertOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-extrabold rounded-xl shadow-xs transition-colors whitespace-nowrap"
              title="تحليل أسعار المنافسين لنفس الفئة واقتراح السعر الأكثر جاذبية داخل المنصة"
            >
              <TrendingDown className="w-4 h-4 text-amber-700" />
              <span>تنبيه ذكي للأسعار</span>
              {priceOptimizationCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-mono tabular-nums font-extrabold">
                  {priceOptimizationCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsImageStudioOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-stone-900 to-stone-800 hover:from-stone-800 hover:to-stone-700 text-amber-400 text-xs font-black rounded-xl border border-stone-700 shadow-xs transition-all"
              title="تحميل وتعديل صور السلع داخل التطبيق (استوديو الصور وقص ووضع العلامة المائية)"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>استوديو الصور والتعديل 📸✂️</span>
            </button>

            <button
              onClick={() => setShowGeoMap((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black rounded-xl border shadow-xs transition-colors ${
                showGeoMap
                  ? 'bg-blue-600 text-white border-blue-500 hover:bg-blue-700'
                  : 'bg-white hover:bg-blue-50 text-blue-900 border-blue-300'
              }`}
              title="عرض أو إخفاء موقع الورشة والخرائط عبر الولايات الـ 58"
            >
              <MapPin className="w-4 h-4" />
              <span>{showGeoMap ? 'إخفاء الخريطة 🗺️' : 'موقع الورشة والخرائط 🗺️'}</span>
            </button>

            <button
              onClick={() => setIsStudioOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black rounded-xl border border-stone-700 shadow-xs transition-colors"
              title="تخصيص الصفحة الشخصية للتاجر وربط السلع بأطر تليق بالعصرنة"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>استوديو الصفحة ✨</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPhotoPublishingSpace((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black rounded-xl border shadow-xs transition-colors ${
                showPhotoPublishingSpace
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border-emerald-300'
              }`}
              title="مساحة نشر صور السلع المطلوبة والمرخصة للمتجر"
            >
              <Camera className="w-4 h-4" />
              <span>{showPhotoPublishingSpace ? 'إغلاق مساحة نشر الصور' : 'مساحة نشر صور السلع المرخصة'}</span>
            </button>

            <button
              onClick={onOpenPublishModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black rounded-xl shadow-xs transition-colors"
            >
              <PlusCircle className="w-4 h-4 text-stone-950" />
              <span>نشر سلعة جديدة</span>
            </button>
          </div>
        </div>

        {/* Verified Store Direct Entry Links Switcher */}
        <div className="bg-white rounded-2xl border border-stone-200 p-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-stone-900 shrink-0">
            <Store className="w-4 h-4 text-amber-600" />
            <span>روابط الدخول المباشر للمتاجر المعتمدة:</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            {Object.values(ALGERIAN_MERCHANT_PROFILES).map((st) => {
              const isCurrent = st.id === vendorId;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    if (onSwitchStore) {
                      onSwitchStore(st.id);
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors flex items-center gap-1.5 shrink-0 border ${
                    isCurrent
                      ? 'bg-stone-900 text-amber-300 border-stone-900 shadow-xs'
                      : 'bg-stone-50 hover:bg-amber-50 text-stone-700 border-stone-200 hover:border-amber-300'
                  }`}
                >
                  <span>{st.storeName}</span>
                  <span className="font-mono text-[10px] opacity-75">?store={st.id}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Merchant Hero Profile Card */}
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
          
          {/* Cover decorative strip */}
          <div className="h-32 sm:h-44 bg-gradient-to-r from-stone-900 via-stone-800 to-amber-950 relative p-6 flex flex-col justify-end">
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-[11px] font-black shadow-xs flex items-center gap-1">
                <Store className="w-3.5 h-3.5" />
                <span>متجر ورشة معتمد بالجزائر</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-xs flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>مطابق للقانون 18-05</span>
              </span>
            </div>
          </div>

          {/* Profile Details Container */}
          <div className="p-6 sm:p-8 pt-0">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 -mt-12 sm:-mt-16">
              
              {/* Avatar + Main Title */}
              <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white p-1.5 shadow-md border-2 border-stone-200 shrink-0 overflow-hidden">
                  <div className="w-full h-full rounded-xl bg-stone-900 flex items-center justify-center text-white text-2xl font-black">
                    {merchant.storeName.slice(0, 2)}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-950 tracking-tight">
                      {merchant.storeName}
                    </h1>
                    <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>موثق رسمياً</span>
                    </span>
                  </div>

                  <p className="text-xs text-stone-600 flex items-center gap-2 flex-wrap">
                    <span>المسؤول: <strong className="text-stone-900 font-bold">{maskedOwnerDisplay}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1 text-stone-700 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-stone-500" />
                      <span>{merchant.wilaya} ({merchant.address})</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>سنة التأسيس: {merchant.establishedYear}</span>
                  </p>
                  {merchant.customSlogan && (
                    <p className="text-xs text-amber-700 font-black flex items-center gap-1.5 mt-1 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80 w-fit">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{merchant.customSlogan}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Direct Instant Contact & Share Actions Strip */}
              <div className="flex items-center gap-3 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => void handleCopyStoreLink()}
                  className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl font-extrabold text-xs border shadow-sm transition-colors ${
                    copiedLink
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-400'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300'
                  }`}
                  title={`نسخ رابط المتجر المباشر (?store=${vendorId}) إلى الحافظة`}
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>تم نسخ رابط المتجر ✓</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-amber-700" />
                      <span>مشاركة المتجر</span>
                    </>
                  )}
                </button>

                <a
                  href={safeTelHref}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs shadow-sm transition-colors"
                  title="اتصال هاتفي مباشر بالمتجر (محمي بالقانون 18-07)"
                >
                  <Phone className="w-4 h-4 text-amber-400" />
                  <span>اتصال آمن: {maskedPublicPhone}</span>
                </a>

                <a
                  href={`https://wa.me/${safeWaDigits}?text=${encodeURIComponent(`السلام عليكم ورحمة الله، اطلعت على متجركم "${merchant.storeName}" على منصة الأناقة وأريد الاستفسار عن سلعتكم وإجراء طلبية`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-sm transition-colors"
                  title="مراسلة واتساب فورية"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>واتساب فوري (WhatsApp)</span>
                </a>
              </div>
            </div>

            {/* Merchant Card Section Tabs: Overview vs Most Ordered Products */}
            <div className="mt-6 pt-5 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200">
                <button
                  type="button"
                  onClick={() => setHeroCardTab('overview')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-colors flex items-center gap-1.5 ${
                    heroCardTab === 'overview'
                      ? 'bg-stone-900 text-amber-300 shadow-xs'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>ملف التاجر والسمعة والاعتماد</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHeroCardTab('most_ordered')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-colors flex items-center gap-1.5 ${
                    heroCardTab === 'most_ordered'
                      ? 'bg-amber-400 text-stone-950 shadow-xs'
                      : 'text-stone-700 hover:text-stone-950 hover:bg-amber-50'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-amber-600" />
                  <span>أكثر المنتجات طلباً</span>
                  <span className="px-1.5 py-0.2 rounded bg-stone-900 text-amber-300 text-[10px] font-mono tabular-nums">
                    {cardMostOrderedProducts.length}
                  </span>
                </button>
              </div>
              <span className="text-[11px] font-bold text-stone-500">
                الترتيب مبني على سجل الطلبات الفعلية للتاجر عبر 58 ولاية
              </span>
            </div>

            {heroCardTab === 'most_ordered' ? (
              <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="merchant-card-most-ordered-panel">
                {cardMostOrderedProducts.length === 0 ? (
                  <div className="md:col-span-3 p-6 rounded-2xl bg-stone-50 border border-dashed border-stone-300 text-center text-xs font-bold text-stone-500">
                    لا توجد منتجات متاحة لهذا المتجر حالياً.
                  </div>
                ) : (
                  cardMostOrderedProducts.map((item) => {
                    const prod = item.product;
                    const priceDZD =
                      prod.saleType === 'wholesale'
                        ? prod.wholesalePriceDZD || prod.retailPriceDZD
                        : prod.retailPriceDZD;
                    const formatted = formatCurrencyPrice(priceDZD, currency).formatted;
                    const isJustAdded = quickAddedId === prod.id;

                    return (
                      <div
                        key={prod.id}
                        className="rounded-2xl border border-stone-200 bg-stone-50/70 hover:bg-white hover:border-amber-300 transition-all p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <img
                            src={prod.image}
                            alt={prod.name}
                            onClick={() => onSelectProduct(prod)}
                            className="w-16 h-16 rounded-xl object-cover border border-stone-200 shrink-0 cursor-pointer bg-stone-100"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-stone-900 text-amber-300 text-[10px] font-black tabular-nums">
                                #{item.rank} طلباً
                              </span>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 tabular-nums">
                                {item.ordersCount} طلب ({item.unitsSold} {prod.saleType === 'wholesale' ? 'حزمة' : 'قطعة'})
                              </span>
                            </div>
                            <h4
                              onClick={() => onSelectProduct(prod)}
                              className="text-xs font-black text-stone-950 line-clamp-2 cursor-pointer hover:text-amber-700"
                            >
                              {prod.name}
                            </h4>
                            <p className="text-[10px] text-stone-500 truncate">
                              {prod.fabric} · {item.topWilaya}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-stone-200/80 flex items-center justify-between gap-2">
                          <div>
                            <span className="block text-[10px] text-stone-500">
                              {prod.saleType === 'wholesale' ? 'سعر الجملة' : 'سعر التجزئة'}
                            </span>
                            <span className="text-sm font-black text-stone-950 tabular-nums">
                              {formatted}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickAdd(prod)}
                            disabled={prod.stock <= 0}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-colors shrink-0 ${
                              isJustAdded
                                ? 'bg-emerald-600 text-white'
                                : 'bg-stone-950 hover:bg-stone-800 text-amber-300 disabled:opacity-40'
                            }`}
                          >
                            {isJustAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>تمت الإضافة ✓</span>
                              </>
                            ) : (
                              <>
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>إضافة للسلة</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
            <>
            {/* Merchant Bio & Specialties */}
            <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
              <div className="lg:col-span-2 space-y-3">
                <p className="text-stone-700 leading-relaxed text-sm">
                  {sanitizePublicMerchandiseText(merchant.bio)}
                </p>

                {/* Specialties Badges */}
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <span className="font-bold text-stone-500">التخصصات:</span>
                  {merchant.specialties.map((spec, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 font-semibold text-[11px] border border-stone-200">
                      {sanitizePublicMerchandiseText(spec)}
                    </span>
                  ))}
                </div>

                {/* Direct Merchant Social Media Channels (Facebook, Instagram, TikTok, Telegram, Viber) */}
                {merchant.socialLinks && (
                  <div className="pt-3 border-t border-stone-100 space-y-2">
                    <span className="text-[11px] font-extrabold text-stone-900 block">
                      مواقع وقنوات تواصل التاجر المباشرة مع الزبائن والتجار:
                    </span>
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      {(() => {
                        const fbUrl = sanitizeExternalHttpUrl(merchant.socialLinks?.facebook);
                        return fbUrl ? (
                          <a
                            href={fbUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 font-bold transition-colors"
                            title="صفحة المتجر الرسمية على فيسبوك"
                          >
                            <span>فيسبوك (Facebook)</span>
                            <ExternalLink className="w-3 h-3 text-blue-700" />
                          </a>
                        ) : null;
                      })()}

                      {(() => {
                        const igUrl = sanitizeExternalHttpUrl(merchant.socialLinks?.instagram);
                        return igUrl ? (
                          <a
                            href={igUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-900 border border-pink-200 font-bold transition-colors"
                            title="حساب المتجر على إنستغرام لمشاهدة الصور"
                          >
                            <span>إنستغرام (Instagram)</span>
                            <ExternalLink className="w-3 h-3 text-pink-700" />
                          </a>
                        ) : null;
                      })()}

                      {(() => {
                        const ttUrl = sanitizeExternalHttpUrl(merchant.socialLinks?.tiktok);
                        return ttUrl ? (
                          <a
                            href={ttUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold transition-colors"
                            title="فيديوهات تيك توك لعرض الأقمشة والقصات"
                          >
                            <span>تيك توك (TikTok)</span>
                            <ExternalLink className="w-3 h-3 text-amber-400" />
                          </a>
                        ) : null;
                      })()}

                      {(() => {
                        const tgUrl = sanitizeExternalHttpUrl(merchant.socialLinks?.telegram);
                        return tgUrl ? (
                          <a
                            href={tgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-bold transition-colors"
                            title="قناة التيليغرام لجديد الكتالوج والجملة"
                          >
                            <span>تيليغرام (Telegram)</span>
                            <ExternalLink className="w-3 h-3 text-sky-600" />
                          </a>
                        ) : null;
                      })()}

                      {merchant.socialLinks.viber && (
                        <a
                          href={`viber://chat?number=${merchant.socialLinks.viber.replace(/\D/g, '')}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 font-bold transition-colors"
                          title="محادثة فايبر مع التاجر"
                        >
                          <span>فايبر (Viber)</span>
                          <ExternalLink className="w-3 h-3 text-purple-600" />
                        </a>
                      )}

                      {(() => {
                        const webUrl = sanitizeExternalHttpUrl(merchant.socialLinks?.website);
                        return webUrl ? (
                          <a
                            href={webUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 font-bold transition-colors"
                            title="الموقع الإلكتروني الرسمي"
                          >
                            <Globe className="w-3 h-3 text-stone-600" />
                            <span>الموقع الإلكتروني</span>
                          </a>
                        ) : null;
                      })()}
                    </div>
                  </div>
                )}

                {/* Professional Merchandise Quality & Buyer Guarantee Callout (No Private Profit/Commission Exposed) */}
                <div className="p-3 bg-emerald-50/90 rounded-2xl border border-emerald-200 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="text-emerald-950 font-medium">
                      <strong>عرض تجاري احترافي للملابس فقط:</strong> معايرة مقاسات بالسنتيمتر (cm)، أسعار معلنة شاملة كافة الرسوم (TTC)، وحق المعاينة قبل الدفع.
                    </span>
                  </div>
                  <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded font-black shrink-0">
                    قانون 18-05 🇩🇿
                  </span>
                </div>
              </div>

              {/* Legal Verification Status (Registry & Tax Numbers Completely Hidden From Visitors/Buyers) */}
              <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center justify-between font-bold text-stone-900 pb-2 border-b border-stone-200">
                  <span className="flex items-center gap-1.5 text-xs">
                    <FileCheck className="w-4 h-4 text-emerald-700" />
                    <span>الاعتماد القانوني الجزائري</span>
                  </span>
                  <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-extrabold">قانون 18-05</span>
                </div>

                <div className="space-y-1.5 text-[11px] text-stone-600">
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">طبيعة النشاط:</span>
                    <span className="font-bold text-stone-800">
                      {merchant.legalType === 'commercial_register' ? 'سجل تجاري نظامي (ملابس)' : merchant.legalType === 'artisan_card' ? 'بطاقة حرفي معتمد' : 'مقاول ذاتي معتمد'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">رقم السجل التجاري / القيد:</span>
                    <span className="font-bold text-emerald-800">{HIDDEN_FROM_VISITORS_REGISTRY_LABEL}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-stone-500">الرقم الضريبي / الجبائي:</span>
                    <span className="font-bold text-emerald-800">{HIDDEN_FROM_VISITORS_TAX_LABEL}</span>
                  </div>
                  <div className="text-[10px] text-emerald-800 pt-1 border-t border-stone-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>ممتثل لضمان الاسترجاع والتسعير بالدينار TTC</span>
                  </div>
                  <div className="text-[10px] text-stone-700 bg-white px-2.5 py-1.5 rounded-lg border border-stone-200 flex items-center gap-1.5 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>خصوصية التاجر والورشة والحرفي محمية (القانون 18-07 والأمر 03-05/03-07)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Merchant Reputation Metrics Strip */}
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-stone-500 text-[11px] font-medium">مؤشر السمعة العامة:</div>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-emerald-700 tabular-nums">{merchant.reputationScore}%</span>
                    <span className="text-[10px] text-emerald-800 font-bold">
                      {merchant.reputationScore >= 98 ? 'ثقة فائقة' : merchant.reputationScore >= 92 ? 'ممتاز' : 'جيد'}
                    </span>
                  </div>
                </div>
                <MetricProgressBar
                  label="مؤشر السمعة العامة"
                  value={merchant.reputationScore}
                  fallbackValue={98}
                  variant="reputation"
                  hideHeader
                />
              </div>

              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 flex flex-col justify-between gap-2">
                <div className="text-stone-500 text-[11px] font-medium">تقييم المشترين:</div>
                <div className="flex items-center gap-1 mt-1 text-amber-500">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span className="text-xl font-black text-stone-900 tabular-nums">{merchant.averageRating}</span>
                  <span className="text-stone-400 text-[11px] tabular-nums">({merchant.totalReviewsCount} تقييم)</span>
                </div>
              </div>

              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 flex flex-col justify-between gap-2">
                <div className="text-stone-500 text-[11px] font-medium">الطلبيات المكتملة:</div>
                <div className="text-2xl font-black text-stone-900 mt-1 tabular-nums">
                  {merchant.completedOrdersCount} <span className="text-xs font-normal text-stone-500">صفقة</span>
                </div>
              </div>

              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-200 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-stone-500 text-[11px] font-medium">مطابقة السنتيمتر (cm):</div>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-emerald-700 tabular-nums">
                      {merchant.cmComplianceRate}%
                    </span>
                    <span className="text-[10px] text-emerald-800 font-bold">
                      {merchant.cmComplianceRate >= 98 ? 'امتثال فائق' : merchant.cmComplianceRate >= 92 ? 'ممتاز' : 'جيد'}
                    </span>
                  </div>
                </div>
                <MetricProgressBar
                  label="مطابقة السنتيمتر (cm)"
                  value={merchant.cmComplianceRate}
                  fallbackValue={99.4}
                  variant="cm"
                  hideHeader
                />
              </div>
            </div>

            {/* Platform Non-Liability Notice & Strict Law 18-05 Banner */}
            <div className="mt-4 p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                <span className="text-[11px] leading-relaxed">
                  <strong>تنبيه قانوني غير قابل للتفاوض:</strong> هذا المتجر يدار مستقلاً ومباشرة من طرف التاجر. المنصة وسيط تكنولوجي رقمي حصري ولا تتحمل أي مسؤولية أو ضرر عن السلع أو المعاملات المباشرة.
                </span>
              </div>
              <span className="text-[10px] bg-white px-2 py-1 rounded font-bold border border-amber-300 text-amber-900 shrink-0">
                معاينة حضورية مكفولة 🇩🇿
              </span>
            </div>
            </>
            )}

          </div>
        </div>

        {/* Verified Merchant Achievement Badges Card (synced from [data-canonical-tab='logistics']) */}
        <MerchantAchievementBadgesCard
          storeName={merchant.storeName}
          evaluation={achievementsEvaluation}
          currency={currency}
          onOpenLogistics={onOpenLogistics}
        />

        {/* Google Maps & 58 Wilaya Workshop Locator Component */}
        {showGeoMap && (
          <MerchantWorkshopGeoMap
            currentMerchant={merchant}
            allMerchants={ALGERIAN_MERCHANT_PROFILES}
          />
        )}

        {/* Inline Merchant Licensed & Requested Product Photo Publishing Space */}
        {showPhotoPublishingSpace && (
          <div className="space-y-6">
            <MerchantLicensedPhotoSpace
              products={products}
              merchant={merchant}
              currency={currency}
              onProductPublished={(newProd) => {
                onAddNewProduct?.(newProd);
              }}
              onSelectProduct={onSelectProduct}
              onOpenStore={onSwitchStore}
            />
            <React.Suspense
              fallback={<LoadingSkeleton variant="compact" label="جارٍ تحميل فضاء الكتابة ونشر صور الملابس..." />}
            >
              <MerchantClothingJournalAndBuyerPreviewHub
                products={products}
                merchant={merchant}
                currency={currency}
                initialMode="merchant_writer"
                onProductPublished={(newProd) => {
                  onAddNewProduct?.(newProd);
                }}
                onSelectProduct={onSelectProduct}
                onOpenMerchantStore={onSwitchStore}
              />
            </React.Suspense>
          </div>
        )}

        {/* Store Favorites / Bestsellers View ("مفضلات المتجر") */}
        <section
          aria-labelledby="store-favorites-heading"
          className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 shadow-2xs"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
                <TrendingUp className="w-4 h-4 text-amber-700" />
                <span>مفضلات المتجر · الأكثر مبيعاً حسب الطلبات التاريخية</span>
              </div>
              <h2
                id="store-favorites-heading"
                className="text-xl sm:text-2xl font-black text-stone-950 mt-1"
              >
                مفضلات متجر {merchant.storeName}
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200 self-start md:self-center">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'retail', label: 'تجزئة' },
                  { id: 'wholesale', label: 'جملة' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFavoritesFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    favoritesFilter === tab.id
                      ? 'bg-stone-900 text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-950 hover:bg-stone-200/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1-Row Tabular Historical Sales Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-stone-200 bg-stone-50 rounded-xl border border-stone-200">
            <div className="px-4 py-3 flex items-center justify-between sm:block">
              <span className="text-[11px] font-bold text-stone-500">إجمالي الطلبات التاريخية</span>
              <p className="text-base sm:text-lg font-black text-stone-950 tabular-nums sm:mt-0.5">
                {bestsellersSummary.totalHistoricalOrders.toLocaleString()} طلب
              </p>
            </div>
            <div className="px-4 py-3 flex items-center justify-between sm:block">
              <span className="text-[11px] font-bold text-stone-500">إجمالي الكميات المباعة</span>
              <p className="text-base sm:text-lg font-black text-stone-950 tabular-nums sm:mt-0.5">
                {bestsellersSummary.totalUnitsSold.toLocaleString()} قطعة / حزمة
              </p>
            </div>
            <div className="px-4 py-3 flex items-center justify-between sm:block">
              <span className="text-[11px] font-bold text-stone-500">توافر المنتجات</span>
              <p className="text-base sm:text-lg font-black text-emerald-800 sm:mt-0.5">
                متاح للطلب المباشر
              </p>
            </div>
          </div>

          {bestsellersSummary.bestsellers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bestsellersSummary.bestsellers.map((item) => {
                const { product, rank, ordersCount, unitsSold, salesSharePercent, topWilaya } = item;
                const priceDZD =
                  product.saleType === 'wholesale'
                    ? product.wholesalePriceDZD || 0
                    : product.retailPriceDZD;
                const formattedPrice = formatCurrencyPrice(priceDZD, currency).formatted;
                const isJustAdded = quickAddedId === product.id;
                const hasImage = Boolean(product.image && product.image.trim() !== '');

                return (
                  <article
                    key={product.id}
                    className="group bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div
                        onClick={() => onSelectProduct(product)}
                        className="relative aspect-4/3 bg-stone-100 overflow-hidden cursor-pointer"
                      >
                        {hasImage ? (
                          <FadeInImage
                            src={product.image}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-stone-100 text-stone-400 p-4 text-center">
                            <Package className="w-10 h-10 mb-2 text-stone-300" />
                            <span className="text-xs font-bold text-stone-500">{product.name}</span>
                          </div>
                        )}
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-stone-950/90 text-white text-[11px] font-black tabular-nums shadow-xs">
                          #{rank} الأكثر مبيعاً
                        </span>
                      </div>

                      <div className="p-4 space-y-3">
                        <p className="text-[11px] font-bold text-stone-500 truncate">
                          {product.categoryLabel} · {product.fabric} · {product.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}
                        </p>

                        <h3
                          onClick={() => onSelectProduct(product)}
                          className="text-sm sm:text-base font-black text-stone-950 line-clamp-2 cursor-pointer hover:text-amber-800 transition-colors leading-snug"
                        >
                          {product.name}
                        </h3>

                        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-stone-100 text-xs">
                          <div className="flex items-center justify-between text-stone-600">
                            <span>عدد الطلبات:</span>
                            <strong className="text-stone-950 font-black tabular-nums">{ordersCount}</strong>
                          </div>
                          <div className="flex items-center justify-between text-stone-600">
                            <span>المباع:</span>
                            <strong className="text-stone-950 font-black tabular-nums">
                              {unitsSold} {product.saleType === 'wholesale' ? 'حزمة' : 'قطعة'}
                            </strong>
                          </div>
                          <div className="flex items-center justify-between text-stone-600 col-span-2">
                            <span>الأكثر طلباً:</span>
                            <strong className="text-stone-800 font-bold truncate max-w-[160px]">{topWilaya}</strong>
                          </div>
                          <div className="flex items-center justify-between text-stone-600 col-span-2">
                            <span>حصة المبيعات:</span>
                            <strong className="text-emerald-700 font-black tabular-nums">{salesSharePercent}%</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 bg-stone-50/80 border-t border-stone-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-[10px] font-bold text-stone-500">
                          {product.saleType === 'wholesale' ? 'سعر الحزمة (جملة)' : 'سعر القطعة (تجزئة)'}
                        </span>
                        <span className="text-sm sm:text-base font-black text-stone-950 tabular-nums">
                          {formattedPrice}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="px-2.5 py-2 rounded-xl bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>معاينة</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product)}
                          disabled={product.stock <= 0}
                          className={`px-3 py-2 rounded-xl text-xs font-black transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                            isJustAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-950 hover:bg-stone-800 text-white disabled:bg-stone-300 disabled:text-stone-500'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>تمت الإضافة</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>طلب سريع</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="p-6 rounded-xl border border-dashed border-stone-300 bg-stone-50 text-center space-y-2.5">
              <Award className="w-8 h-8 text-stone-400 mx-auto" />
              <p className="text-sm font-bold text-stone-800">
                {favoritesFilter === 'all'
                  ? 'لا توجد طلبات تاريخية مسجلة لمنتجات هذا المتجر حتى الآن'
                  : `لا توجد طلبات تاريخية ضمن تصنيف ${favoritesFilter === 'wholesale' ? 'الجملة' : 'التجزئة'} حالياً`}
              </p>
              {favoritesFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFavoritesFilter('all')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>عرض جميع مفضلات المتجر</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* Products Section Header & Advanced Filter Toolbar */}
        <div className="space-y-4 pt-4 border-t border-stone-200">
          
          {/* Header Row: Title, Store Scope Toggle & Quick Stats */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
                <Store className="w-4 h-4 text-amber-700" />
                <span>كتالوج منتجات المتجر المباشر</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700">توصيل 58 ولاية</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-stone-950 mt-1">
                جميع السلع المعروضة في متجر {merchant.storeName}
              </h2>
              <p className="text-xs text-stone-600 mt-1 flex items-center gap-2 flex-wrap">
                <span>
                  يعرض <strong className="text-stone-900 font-extrabold">{paginatedProducts.length}</strong> من أصل <strong className="text-stone-900 font-extrabold">{filteredProducts.length}</strong> منتج متاح
                </span>
                {baseProducts.length !== vendorDirectProducts.length && (
                  <span className="text-stone-400">·</span>
                )}
                {partnerProductsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIncludePartnerProducts(!includePartnerProducts);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                      includePartnerProducts
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300 hover:text-amber-900'
                    }`}
                  >
                    <Layers className="w-3 h-3 text-amber-600" />
                    <span>
                      {includePartnerProducts
                        ? `توسيع تشكيلة الورشات الشريكة (${baseProducts.length} منتج) ✓`
                        : `توسيع العرض ليشمل سلع ورشات الشراكة (+${partnerProductsCount} منتج)`}
                    </span>
                  </button>
                )}
              </p>
            </div>

            {/* View Mode Switcher (Grid View Controls) */}
            <div className="flex items-center gap-2 self-start lg:self-center flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-xl border border-stone-300/60 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setGridViewMode('comfortable')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    gridViewMode === 'comfortable'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
                  }`}
                  title="عرض شبكي واسع ومريح (3 أعمدة مع تفاصيل كاملة)"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">شبكة مريحة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGridViewMode('compact')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    gridViewMode === 'compact'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
                  }`}
                  title="عرض شبكي ديناميكي مكثف (4-5 أعمدة لتصفح سريع للسلع الكثيرة)"
                >
                  <Grid3x3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">شبكة مكثفة (Grid)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGridViewMode('list')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    gridViewMode === 'list'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-950 hover:bg-stone-100'
                  }`}
                  title="عرض القائمة الأفقية (مواصفات جدولية ومقارنة سريعة)"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">قائمة جدولية</span>
                </button>
              </div>

              {/* Items Per Page */}
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-white border border-stone-200 text-stone-700 text-xs font-bold rounded-xl px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs"
                title="عدد السلع بالصفحة"
              >
                <option value={12}>12 بالصفحة</option>
                <option value={24}>24 بالصفحة</option>
                <option value={48}>48 بالصفحة</option>
                <option value={999}>عرض الكل</option>
              </select>
            </div>
          </div>

          {/* Search & Sort Controls Bar */}
          <div className="p-3 sm:p-4 bg-white rounded-2xl border border-stone-200/90 shadow-2xs space-y-3">
            
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              
              {/* In-Store Instant Search Box */}
              <div className="relative flex-1">
                <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  placeholder="ابحث في ألبسة هذا المتجر (اسم الموديل، القماش، الحزمة)..."
                  value={storeSearchQuery}
                  onChange={(e) => {
                    setStoreSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-10 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900 text-stone-900 placeholder:text-stone-400 transition-colors"
                />
                {storeSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setStoreSearchQuery('');
                      setCurrentPage(1);
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700"
                    title="مسح البحث"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Dynamic Sorting Dropdown */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5 text-xs text-stone-500 font-bold whitespace-nowrap">
                  <ArrowUpDown className="w-3.5 h-3.5 text-stone-500" />
                  <span>الترتيب:</span>
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'newest' | 'bestselling' | 'price_asc' | 'price_desc' | 'rating' | 'stock')}
                  className="bg-stone-50 border border-stone-200 text-stone-800 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
                >
                  <option value="newest">الأحدث إضافة أولاً</option>
                  <option value="bestselling">الأكثر مبيعاً (الطلبات التاريخية)</option>
                  <option value="price_asc">السعر: من الأقل للأعلى</option>
                  <option value="price_desc">السعر: من الأعلى للأقل</option>
                  <option value="rating">الأعلى تقييماً</option>
                  <option value="stock">الأكثر توفراً بالمخزون</option>
                </select>
              </div>

            </div>

            {/* Filter Tabs Row: Sale Type + Category + Seasons */}
            <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              
              {/* Sale Type Pills */}
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
                <span className="text-[11px] font-bold text-stone-400 px-2">البيع:</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSaleType('all');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                    selectedSaleType === 'all' ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSaleType('wholesale');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                    selectedSaleType === 'wholesale' ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  جملة (سيريا)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSaleType('retail');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                    selectedSaleType === 'retail' ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  تجزئة (قطعة)
                </button>
              </div>

              {/* Category & Audience Filter Pills */}
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
                <span className="text-[11px] font-bold text-stone-400 px-2">الفئة:</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedAudience('all');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    selectedCategory === 'all' && selectedAudience === 'all' ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  الكل ({categoryCounts.all})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedAudience('adults');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    selectedAudience === 'adults' && selectedCategory === 'all' ? 'bg-stone-900 text-amber-300 shadow-2xs' : 'text-stone-700 hover:text-stone-950'
                  }`}
                >
                  الكبار ({categoryCounts.adults})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAudience('adults');
                    setSelectedCategory('men');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    selectedCategory === 'men' ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  رجال ({categoryCounts.men})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAudience('adults');
                    setSelectedCategory('women');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    selectedCategory === 'women' ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  نساء ({categoryCounts.women})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAudience('kids');
                    setSelectedCategory('kids');
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    selectedCategory === 'kids' || selectedAudience === 'kids' ? 'bg-sky-700 text-white shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  الأولاد والأطفال ({categoryCounts.kids})
                </button>
              </div>

              {/* 4-Season Classification Filter */}
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
                <span className="text-[11px] font-bold text-stone-500 px-2 flex items-center gap-1 whitespace-nowrap">
                  <Layers className="w-3 h-3 text-orange-700" />
                  <span>{seasonalSnapshot.blueprint.shortLabelAr}:</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSeason('all');
                    setCurrentPage(1);
                  }}
                  className={`px-2 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    selectedSeason === 'all' ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  كافة الفصول ({seasonCounts.all})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSeason('autumn');
                    setCurrentPage(1);
                  }}
                  className={`px-2 py-1 rounded-md font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                    selectedSeason === 'autumn' ? 'bg-orange-700 text-white shadow-2xs' : 'text-orange-800 hover:bg-orange-100/60'
                  }`}
                >
                  <Leaf className="w-3 h-3" />
                  <span>خريفي ({seasonCounts.autumn})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSeason('winter');
                    setCurrentPage(1);
                  }}
                  className={`px-2 py-1 rounded-md font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                    selectedSeason === 'winter' ? 'bg-sky-700 text-white shadow-2xs' : 'text-sky-800 hover:bg-sky-100/60'
                  }`}
                >
                  <Snowflake className="w-3 h-3" />
                  <span>شتوي ({seasonCounts.winter})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSeason('spring');
                    setCurrentPage(1);
                  }}
                  className={`px-2 py-1 rounded-md font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                    selectedSeason === 'spring' ? 'bg-emerald-700 text-white shadow-2xs' : 'text-emerald-800 hover:bg-emerald-100/60'
                  }`}
                >
                  <Flower2 className="w-3 h-3" />
                  <span>ربيعي ({seasonCounts.spring})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSeason('summer');
                    setCurrentPage(1);
                  }}
                  className={`px-2 py-1 rounded-md font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                    selectedSeason === 'summer' ? 'bg-amber-600 text-white shadow-2xs' : 'text-amber-800 hover:bg-amber-100/60'
                  }`}
                >
                  <Sun className="w-3 h-3" />
                  <span>صيفي ({seasonCounts.summer})</span>
                </button>
              </div>

            </div>

            {/* Active Filters Summary Bar */}
            {(storeSearchQuery || selectedSaleType !== 'all' || selectedCategory !== 'all' || selectedSeason !== 'all') && (
              <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-stone-400 font-bold">الفلاتر النشطة:</span>
                
                {storeSearchQuery && (
                  <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                    <span>بحث: "{storeSearchQuery}"</span>
                    <button type="button" onClick={() => setStoreSearchQuery('')}><X className="w-3 h-3" /></button>
                  </span>
                )}

                {selectedSaleType !== 'all' && (
                  <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-800 border border-stone-200 px-2 py-0.5 rounded-md font-bold">
                    <span>نمط البيع: {selectedSaleType === 'wholesale' ? 'جملة' : 'تجزئة'}</span>
                    <button type="button" onClick={() => setSelectedSaleType('all')}><X className="w-3 h-3" /></button>
                  </span>
                )}

                {selectedCategory !== 'all' && (
                  <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-800 border border-stone-200 px-2 py-0.5 rounded-md font-bold">
                    <span>الفئة: {selectedCategory === 'men' ? 'رجال' : selectedCategory === 'women' ? 'نساء' : 'أطفال'}</span>
                    <button type="button" onClick={() => setSelectedCategory('all')}><X className="w-3 h-3" /></button>
                  </span>
                )}

                {selectedSeason !== 'all' && (
                  <span className="inline-flex items-center gap-1 bg-stone-100 text-stone-800 border border-stone-200 px-2 py-0.5 rounded-md font-bold">
                    <span>الموسم: {SEASONAL_BLUEPRINTS[selectedSeason].labelAr}</span>
                    <button type="button" onClick={() => setSelectedSeason('all')}><X className="w-3 h-3" /></button>
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setStoreSearchQuery('');
                    setSelectedSaleType('all');
                    setSelectedCategory('all');
                    setSelectedSeason('all');
                    setCurrentPage(1);
                  }}
                  className="text-rose-700 hover:text-rose-900 underline text-[11px] font-bold pr-2"
                >
                  إعادة ضبط جميع الفلاتر
                </button>
              </div>
            )}

          </div>

        </div>

        {/* ========================================================================= */}
        {/* Dynamic Product Displays (Comfortable Grid vs Compact Grid vs List View)  */}
        {/* ========================================================================= */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-stone-200 p-8 space-y-3">
            <Package className="w-10 h-10 text-stone-300 mx-auto" />
            <h3 className="text-sm font-bold text-stone-800">لا توجد سلع مطابقة لخيارات الفلترة المحددة</h3>
            <p className="text-xs text-stone-500">
              جرب تغيير معايير البحث أو تصفير الفلاتر لاستعراض جميع سلع المتجر.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  setStoreSearchQuery('');
                  setSelectedSaleType('all');
                  setSelectedCategory('all');
                  setSelectedSeason('all');
                }}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold transition-colors"
              >
                تصفير الفلاتر
              </button>
              <button
                onClick={onOpenPublishModal}
                className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors"
              >
                ➕ نشر سلعة جديدة في هذا المتجر
              </button>
            </div>
          </div>
        ) : gridViewMode === 'comfortable' ? (
          /* ======================================================= */
          /* 1. COMFORTABLE GRID (شبكة واسعة 3 أعمدة مع تفاصيل كاملة) */
          /* ======================================================= */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedProducts.map((product) => {
              const isWholesale = product.saleType === 'wholesale';
              const price = isWholesale ? (product.wholesalePriceDZD || 0) : product.retailPriceDZD;
              const season = classifyProductSeason(product);
              const barcode = generateAlgerianEAN13(product.id);

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div 
                    className="relative aspect-4/3 bg-stone-100 cursor-pointer overflow-hidden"
                    onClick={() => onSelectProduct(product)}
                  >
                    {product.image?.trim() && (
                      <FadeInImage
                        src={product.image.trim()}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    
                    {/* Sale Type Tag */}
                    <div className="absolute top-3 right-3 bg-stone-900/80 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-1 rounded-md">
                      {isWholesale ? 'بيع بالجملة (سيريا)' : 'بيع بالتجزئة (قطعة)'}
                    </div>

                    {/* 4-Season Tag */}
                    <div className="absolute top-3 left-3">
                      {season === 'summer' && (
                        <span className="bg-amber-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Sun className="w-3 h-3" />
                          <span>صيفي ☀️</span>
                        </span>
                      )}
                      {season === 'winter' && (
                        <span className="bg-sky-700/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Snowflake className="w-3 h-3" />
                          <span>شتوي ❄️</span>
                        </span>
                      )}
                      {season === 'spring' && (
                        <span className="bg-emerald-700/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Flower2 className="w-3 h-3" />
                          <span>ربيعي 🌸</span>
                        </span>
                      )}
                      {season === 'autumn' && (
                        <span className="bg-orange-700/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Leaf className="w-3 h-3" />
                          <span>خريفي 🍂</span>
                        </span>
                      )}
                    </div>

                    {product.galleryImages && product.galleryImages.length > 0 && (
                      <div className="absolute bottom-3 left-3 bg-stone-950/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-xs">
                        <span>📷 {product.galleryImages.length + 1} زوايا</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-stone-500 font-semibold">
                        <span>{product.categoryLabel} · {product.fabric}</span>
                        <span className="text-emerald-700 font-mono text-[10px]">مخزون: {product.stock} ق</span>
                      </div>
                      
                      <h3
                        onClick={() => onSelectProduct(product)}
                        className="font-extrabold text-stone-900 text-sm leading-snug cursor-pointer hover:text-amber-800 transition-colors line-clamp-2"
                      >
                        {product.name}
                      </h3>

                      {isWholesale && product.packDescription && (
                        <p className="text-xs text-stone-600 bg-stone-50 p-2 rounded-lg border border-stone-100">
                          📦 {product.packDescription}
                        </p>
                      )}

                      {/* Barcode Tag */}
                      <div className="flex items-center justify-between text-[10px] text-indigo-950 bg-indigo-50/70 p-1.5 px-2 rounded-lg border border-indigo-200/70 font-mono">
                        <span className="flex items-center gap-1">
                          <Barcode className="w-3 h-3 text-indigo-600" />
                          <span>GS1 DZ: {formatBarcodeDisplay(barcode)}</span>
                        </span>
                        <span className="text-[9px] bg-white text-indigo-700 px-1 rounded">مطابق 🇩🇿</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-[11px] text-stone-500 block">
                            {isWholesale ? 'سعر الحزمة (TTC):' : 'السعر النهائي (TTC):'}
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

                        {isWholesale && product.wholesaleMinPack && (
                          <div className="text-left">
                            <span className="text-[10px] text-stone-500 block">سعر القطعة</span>
                            <span className="text-xs font-bold text-stone-700 tabular-nums">
                              {formatCurrencyPrice(Math.round(price / product.wholesaleMinPack), currency).formatted}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Algerian Law 18-05 Tag */}
                      <div className="p-2 bg-emerald-50 rounded-lg text-[10px] text-emerald-900 flex items-center justify-between font-semibold border border-emerald-100">
                        <span>✓ كفالة المعاينة بالسنتيمتر</span>
                        <span>حق الاسترجاع مكفول</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onSelectProduct(product)}
                          className="flex-1 py-2 px-3 text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>معاينة وتفاصيل</span>
                        </button>

                        <button
                          onClick={() => handleQuickAdd(product)}
                          className={`py-2 px-4 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 shrink-0 ${
                            quickAddedId === product.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-stone-900 hover:bg-stone-800 text-white shadow-xs'
                          }`}
                        >
                          {quickAddedId === product.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>أضيف!</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>طلب</span>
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
        ) : gridViewMode === 'compact' ? (
          /* ======================================================= */
          /* 2. COMPACT DYNAMIC GRID (شبكة مكثفة 4-5 أعمدة للمنتجات الكثيرة) */
          /* ======================================================= */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
            {paginatedProducts.map((product) => {
              const isWholesale = product.saleType === 'wholesale';
              const price = isWholesale ? (product.wholesalePriceDZD || 0) : product.retailPriceDZD;
              const season = classifyProductSeason(product);

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-xl border border-stone-200 overflow-hidden hover:shadow-md transition-all flex flex-col justify-between group relative"
                >
                  {/* Compact Image with Quick Hover Actions */}
                  <div
                    className="relative aspect-square sm:aspect-4/3 bg-stone-100 cursor-pointer overflow-hidden"
                    onClick={() => onSelectProduct(product)}
                  >
                    {product.image?.trim() && (
                      <FadeInImage
                        src={product.image.trim()}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                    )}

                    {/* Sale Type Pill */}
                    <div className="absolute top-2 right-2 bg-stone-900/80 backdrop-blur-2xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      {isWholesale ? 'جملة' : 'تجزئة'}
                    </div>

                    {/* Season Icon Tag */}
                    <div className="absolute top-2 left-2">
                      {season === 'summer' && (
                        <span className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs" title="صيفي">
                          ☀️
                        </span>
                      )}
                      {season === 'winter' && (
                        <span className="bg-sky-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs" title="شتوي">
                          ❄️
                        </span>
                      )}
                      {season === 'spring' && (
                        <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs" title="ربيعي">
                          🌸
                        </span>
                      )}
                      {season === 'autumn' && (
                        <span className="bg-orange-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs" title="خريفي">
                          🍂
                        </span>
                      )}
                    </div>

                    {/* Quick View Floating Overlay on Hover */}
                    <div className="absolute inset-0 bg-stone-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProduct(product);
                        }}
                        className="p-2 bg-white text-stone-900 rounded-full shadow-md hover:bg-stone-100 transition-transform hover:scale-110"
                        title="معاينة فورية"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickAdd(product);
                        }}
                        className="p-2 bg-emerald-600 text-white rounded-full shadow-md hover:bg-emerald-700 transition-transform hover:scale-110"
                        title="طلب سريع وإضافة للسلة"
                      >
                        <ShoppingCart className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Compact Body */}
                  <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex items-center justify-between text-[10px] text-stone-400 font-medium">
                        <span className="truncate">{product.categoryLabel}</span>
                        <span className="text-emerald-700 font-bold shrink-0">{product.stock} ق</span>
                      </div>

                      <h4
                        onClick={() => onSelectProduct(product)}
                        className="text-xs font-bold text-stone-900 hover:text-amber-800 transition-colors line-clamp-2 mt-1 leading-snug cursor-pointer"
                        title={product.name}
                      >
                        {product.name}
                      </h4>

                      <div className="text-[10px] text-stone-500 truncate mt-0.5">
                        🧵 {product.fabric}
                      </div>
                    </div>

                    {/* Price and Add button */}
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-1">
                      <div>
                        <div className="text-xs sm:text-sm font-black text-stone-950 tabular-nums">
                          {formatCurrencyPrice(price, currency).formatted}
                        </div>
                        {isWholesale && product.wholesaleMinPack && (
                          <div className="text-[9px] text-stone-500 font-semibold">
                            {formatCurrencyPrice(Math.round(price / product.wholesaleMinPack), currency).formatted}/ق
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className={`p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 ${
                          quickAddedId === product.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-900 hover:bg-stone-800 text-white shadow-2xs'
                        }`}
                        title="طلب سريع"
                      >
                        {quickAddedId === product.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <>
                            <ShoppingCart className="w-3 h-3" />
                            <span className="hidden sm:inline text-[11px]">أضف</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ======================================================= */
          /* 3. LIST VIEW (قائمة أفقية تفصيلية ومقارنة سريعة)         */
          /* ======================================================= */
          <div className="space-y-3">
            {paginatedProducts.map((product) => {
              const isWholesale = product.saleType === 'wholesale';
              const price = isWholesale ? (product.wholesalePriceDZD || 0) : product.retailPriceDZD;
              const season = classifyProductSeason(product);
              const barcode = generateAlgerianEAN13(product.id);

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-stone-200/90 p-3 sm:p-4 hover:shadow-md transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
                >
                  {/* Left (Image + Core Info) */}
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    <div
                      className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-stone-100 overflow-hidden shrink-0 cursor-pointer group"
                      onClick={() => onSelectProduct(product)}
                    >
                      {product.image?.trim() && (
                        <FadeInImage
                          src={product.image.trim()}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                      )}
                      <div className="absolute top-1 right-1 bg-stone-900/80 text-white text-[9px] font-bold px-1.5 py-0.2 rounded">
                        {isWholesale ? 'جملة' : 'تجزئة'}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap text-[11px]">
                        <span className="font-semibold text-stone-500">{product.categoryLabel}</span>
                        <span className="text-stone-300">·</span>
                        <span className="text-stone-500">🧵 {product.fabric}</span>
                        <span className="text-stone-300">·</span>
                        {season === 'summer' && (
                          <span className="text-amber-800 bg-amber-50 px-1.5 py-0.2 rounded font-bold border border-amber-200">
                            صيفي ☀️
                          </span>
                        )}
                        {season === 'winter' && (
                          <span className="text-sky-800 bg-sky-50 px-1.5 py-0.2 rounded font-bold border border-sky-200">
                            شتوي ❄️
                          </span>
                        )}
                        {season === 'spring' && (
                          <span className="text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded font-bold border border-emerald-200">
                            ربيعي 🌸
                          </span>
                        )}
                        {season === 'autumn' && (
                          <span className="text-orange-800 bg-orange-50 px-1.5 py-0.2 rounded font-bold border border-orange-200">
                            خريفي 🍂
                          </span>
                        )}
                      </div>

                      <h3
                        onClick={() => onSelectProduct(product)}
                        className="text-sm font-extrabold text-stone-900 hover:text-amber-800 transition-colors cursor-pointer truncate"
                        title={product.name}
                      >
                        {product.name}
                      </h3>

                      {isWholesale && product.packDescription && (
                        <p className="text-xs text-stone-500 truncate">
                          📦 {product.packDescription}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-[11px] text-stone-500">
                        <span className="font-mono text-indigo-900 bg-indigo-50 px-1.5 py-0.2 rounded">
                          GS1: {formatBarcodeDisplay(barcode)}
                        </span>
                        <span className="text-emerald-700 font-bold">
                          المخزون المتوفر: {product.stock} قطعة
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right (Price + Action Buttons) */}
                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                    <div className="text-right sm:text-left">
                      <div className="text-base sm:text-lg font-black text-stone-950 tabular-nums">
                        {formatCurrencyPrice(price, currency).formatted}
                      </div>
                      {isWholesale && product.wholesaleMinPack && (
                        <div className="text-[11px] text-stone-500 font-semibold">
                          سعر القطعة: {formatCurrencyPrice(Math.round(price / product.wholesaleMinPack), currency).formatted}
                        </div>
                      )}
                      <div className="text-[10px] text-emerald-800 font-bold">
                        معاينة بالسنتيمتر cm مكفولة
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1"
                        title="تفاصيل القطعة"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">معاينة</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className={`py-2 px-4 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                          quickAddedId === product.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-900 hover:bg-stone-800 text-white shadow-2xs'
                        }`}
                      >
                        {quickAddedId === product.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>أضيف!</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>طلب</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Dynamic Pagination Bar */}
        {totalPages > 1 && (
          <div className="pt-6 pb-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-stone-200 text-xs">
            <div className="text-stone-500 font-medium">
              الصفحة <strong className="text-stone-900 font-bold">{safeCurrentPage}</strong> من <strong className="text-stone-900 font-bold">{totalPages}</strong> (إجمالي {sortedProducts.length} منتج)
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>السابق</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                      safeCurrentPage === page
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white font-bold text-stone-700 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
              >
                <span>التالي</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* Rating & Reviews System (نظام تقييم ونجوم التجار وآراء المشترين لتعزيز الشفافية) */}
        {/* ========================================================================= */}
        <section className="mt-12 pt-8 border-t border-stone-200 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>نظام التقييم والشفافية التنافسية</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700">مطابقة المقاسات بالـ cm</span>
              </div>
              <h2 className="text-2xl font-extrabold text-stone-950 mt-1">
                تقييمات وآراء المشترين في متجر {merchant.storeName}
              </h2>
              <p className="text-xs text-stone-600 mt-1">
                تجارب حقيقية موثقة من تجار المحلات والمشترين عبر الـ 58 ولاية بعد المعاينة الحضورية والاستلام.
              </p>
            </div>

            <div className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-stone-200 shadow-xs shrink-0">
              <div className="text-center pl-3 border-l border-stone-200">
                <div className="text-2xl font-black text-stone-950 tabular-nums">
                  {merchant.averageRating}
                </div>
                <div className="flex items-center justify-center text-amber-400 mt-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${s <= Math.round(merchant.averageRating) ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`}
                    />
                  ))}
                </div>
                <div className="text-[10px] text-stone-500 mt-0.5 font-medium">
                  {reviewsList.length} تقييم مسجل
                </div>
              </div>

              <div className="text-xs space-y-1 text-stone-600">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{merchant.cmComplianceRate}% دقة السنتيمتر (cm)</span>
                </div>
                <div className="text-[11px] text-stone-500">
                  ✓ {merchant.completedOrdersCount} معاملة تسليم ناجحة
                </div>
                <div className="text-[11px] text-stone-500">
                  ✓ 0% نزاعات مفتوحة حالياً
                </div>
              </div>
            </div>
          </div>

          {/* Reviews Grid & Review Form Container */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Reviews List (8 Columns) */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-stone-600" />
                <span>تعليقات المشترين الأخيرة ({reviewsList.length}):</span>
              </h3>

              <div className="space-y-3.5">
                {reviewsList.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs space-y-2.5 transition-all hover:border-stone-300"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-stone-900">{rev.buyerName}</span>
                          <span className="text-[11px] text-stone-500 font-medium">({rev.wilaya})</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex items-center text-amber-400">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] text-stone-400 font-medium">{rev.date}</span>
                          <span className="text-[10px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded font-bold">
                            {rev.purchaseType === 'wholesale' ? 'شراء بالجملة' : 'شراء بالتجزئة'}
                          </span>
                        </div>
                      </div>

                      {rev.cmMatchConfirmed && (
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>مطابقة cm مؤكدة</span>
                        </div>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed bg-stone-50/60 p-3 rounded-xl border border-stone-100 font-medium">
                      "{rev.comment}"
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Review Form (5 Columns) */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <Star className="w-4 h-4 text-amber-600 fill-amber-400" />
                  <span>شارك تجربتك بكل شفافية</span>
                </div>
                <h3 className="text-base font-extrabold text-stone-950 mt-1">
                  أضف تقييمك وتجربتك للتاجر
                </h3>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                  رأيك يساعد المشترين وأصحاب المحلات في اختيار الورشات الموثوقة ويعزز الشفافية في السوق الجزائري.
                </p>
              </div>

              {isReviewSubmitted && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 font-bold flex items-center gap-2 animate-fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>شكراً لك! تم نشر تقييمك للتاجر بنجاح وتحديث مؤشر السمعة.</span>
                </div>
              )}

              <form onSubmit={handleAddReview} className="space-y-3.5 text-xs">
                {/* Clickable Star Rating Picker */}
                <div>
                  <label className="block text-stone-700 font-bold mb-1.5">
                    التقييم بالنجوم: *
                  </label>
                  <div className="flex items-center gap-2 bg-stone-50 p-2.5 rounded-xl border border-stone-200">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setReviewRating(s)}
                          className="p-1 hover:scale-115 transition-transform focus:outline-none"
                          title={`${s} نجوم`}
                        >
                          <Star
                            className={`w-6 h-6 ${
                              s <= reviewRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-stone-300 hover:text-amber-200'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="font-extrabold text-stone-900 mr-2">
                      {reviewRating === 5 ? '5/5 (ممتاز ومطابق)' : reviewRating === 4 ? '4/5 (جيد جداً)' : reviewRating === 3 ? '3/5 (متوسط)' : `${reviewRating}/5`}
                    </span>
                  </div>
                </div>

                {/* Buyer Name */}
                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    اسمك أو اسم المحل: *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: كريم ح. (محل النور للألبسة)"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-stone-900 text-stone-900"
                  />
                </div>

                {/* Wilaya Selection */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-stone-700 font-bold mb-1">
                      الولاية: *
                    </label>
                    <select
                      value={reviewWilaya}
                      onChange={(e) => setReviewWilaya(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                    >
                      {ALGERIAN_WILAYAS.map((w) => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-stone-700 font-bold mb-1">
                      نوع الصفقة:
                    </label>
                    <select
                      value={reviewPurchaseType}
                      onChange={(e) => setReviewPurchaseType(e.target.value as SaleType)}
                      className="w-full px-2.5 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-900 font-bold"
                    >
                      <option value="retail">تجزئة (بالقطعة)</option>
                      <option value="wholesale">جملة (كرتون / سيريا)</option>
                    </select>
                  </div>
                </div>

                {/* Review Comment Text */}
                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    رأيك وتجربتك بالتفصيل (الخامة، المقاسات بالسنتيمتر، الشحن): *
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="اكتب ملاحظاتك بصدق حول جودة القماش، سرعة وصول الطرد، ودقة المقاسات بالسنتيمتر..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full p-3 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-stone-900 text-stone-900 leading-relaxed"
                  />
                </div>

                {/* cm Match Confirmation Checkbox */}
                <label className="flex items-start gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200 cursor-pointer text-stone-900 font-medium">
                  <input
                    type="checkbox"
                    checked={reviewCmConfirmed}
                    onChange={(e) => setReviewCmConfirmed(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-700 focus:ring-emerald-700 border-stone-300"
                  />
                  <span className="text-[11px] leading-relaxed">
                    أؤكد أنني عاينت السلعة حضورياً وتأكدت من مطابقة القياسات بالسنتيمتر (cm) قبل استلام الطرد.
                  </span>
                </label>

                {/* Submit Review Button */}
                <button
                  type="submit"
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-extrabold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>إرسال التقييم ونشره فوراً ⭐</span>
                </button>
              </form>
            </div>

          </div>
        </section>

      </div>

      {/* Modern Personal Store Studio & Apparel Linking */}
      <MerchantPersonalStoreStudio
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
        vendorId={vendorId}
        onAddNewProduct={onAddNewProduct}
        onUpdateMerchantProfile={onUpdateMerchantProfile}
        currency={currency}
      />

      {/* In-App Merchant Image Upload & Photo Studio (تحميل وتعديل صور السلع داخل التطبيق) */}
      <MerchantImageStudioModal
        isOpen={isImageStudioOpen}
        onClose={() => setIsImageStudioOpen(false)}
        merchant={merchant}
        products={vendorProducts}
        onSaveImage={(editedDataUrl, targetProductId) => {
          if (targetProductId) {
            const targetProd = products.find(p => p.id === targetProductId);
            if (targetProd && onAddNewProduct) {
              onAddNewProduct({
                ...targetProd,
                image: editedDataUrl,
                galleryImages: [editedDataUrl, ...(targetProd.galleryImages || [])],
              });
            }
          }
        }}
      />

      {/* Smart Price Alert & Category Competitor Analyzer Modal */}
      <MerchantSmartPriceAlertModal
        isOpen={isSmartPriceAlertOpen}
        onClose={() => setIsSmartPriceAlertOpen(false)}
        merchant={merchant}
        vendorProducts={vendorDirectProducts}
        allPlatformProducts={products}
        currency={currency}
        onApplyProductPrice={(updatedProduct) => {
          if (onUpdateProduct) {
            onUpdateProduct(updatedProduct);
          } else if (onAddNewProduct) {
            onAddNewProduct(updatedProduct);
          }
        }}
      />
    </div>
  );
};
