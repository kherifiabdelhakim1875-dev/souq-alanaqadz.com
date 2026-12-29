import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Eye,
  FileCheck,
  Image as ImageIcon,
  Layers,
  MapPin,
  MessageCircle,
  Package,
  PenTool,
  Phone,
  Ruler,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  BuyerClothingNeed,
  ClothingCategory,
  MerchantClothingPost,
  MerchantClothingPostPhoto,
  MerchantClothingPostTopic,
  MerchantProfile,
  Product,
  SaleType,
} from '../types';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import {
  OFFICIAL_ALGERIAN_TEXTILE_CNRC_CODES,
  validateMerchantClothingPostWriting,
} from '../utils/clothingLegalAuthorization';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizePublicMerchandiseText } from '../utils/algerianPrivacy';
import {
  isAllowedPublicPublicationUnderAlgerianLaw,
  isStrictClothingOnlyTextClient,
} from '../utils/statutoryGuardrailEngine';

interface MerchantClothingJournalAndBuyerPreviewHubProps {
  products: Product[];
  currency?: AllowedCurrency;
  initialMode?: 'buyer_preview' | 'merchant_writer';
  merchant?: MerchantProfile;
  onSelectProduct?: (product: Product) => void;
  onOpenMerchantStore?: (vendorId: string) => void;
  onProductPublished?: (product: Product) => void;
  onFilterCatalogSearch?: (query: string) => void;
}

const TOPIC_LABELS: Record<MerchantClothingPostTopic, string> = {
  new_arrival: 'وصول تشكيلة ملابس جديدة',
  wholesale_offer: 'عرض جملة وسيريات',
  fabric_note: 'مواصفات قماش ونسيج',
  workshop_production: 'من داخل ورشة الخياطة',
  season_guide: 'توجيه موسمي للألبسة',
};

const QUICK_CLOTHING_SAMPLES: Array<{ url: string; caption: string; category: ClothingCategory }> = [
  {
    url: '/src/assets/images/mens_blazer_suit_1794586805012.jpg',
    caption: 'واجهة بدلة وبليزر رجالي',
    category: 'men',
  },
  {
    url: '/src/assets/images/mens_denim_jeans_1794586804577.jpg',
    caption: 'جينز دينيم وبولو رجالي',
    category: 'men',
  },
  {
    url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg',
    caption: 'عباية كريب نسائية',
    category: 'women',
  },
  {
    url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg',
    caption: 'كاراكو مخمل مطرز',
    category: 'women',
  },
  {
    url: '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg',
    caption: 'طقم أطفال قطني 100%',
    category: 'kids',
  },
  {
    url: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg',
    caption: 'توضيب سيريات جملة',
    category: 'men',
  },
  {
    url: '/src/assets/images/algerian_linen_shirt_men_1796042803594.jpg',
    caption: 'قميص كتان رجالي',
    category: 'men',
  },
  {
    url: '/src/assets/images/womens_caftan_atelier_showcase_1796042804175.jpg',
    caption: 'قفطان زمردي مطرز',
    category: 'women',
  },
  {
    url: '/src/assets/images/kids_eid_outfit_set_1796042804400.jpg',
    caption: 'طقم أطفال قطني',
    category: 'kids',
  },
  {
    url: '/src/assets/images/textile_atelier_macro_gsm_1796042805293.jpg',
    caption: 'فحص قماش ماكرو GSM',
    category: 'men',
  },
  {
    url: '/src/assets/images/merchant_showroom_rack_dz_1796042806658.jpg',
    caption: 'حوامل قاعة العرض',
    category: 'women',
  },
];

const DEFAULT_FALLBACK_POSTS: MerchantClothingPost[] = [
  {
    id: 'POST-DZ-301',
    merchantId: 'v-01',
    merchantName: 'أتيليه المتيجة للأزياء الرجالية',
    merchantWilaya: '09 - البليدة (أولاد يعيش)',
    merchantPhone: '0550 12 34 56',
    merchantWhatsapp: '213550123456',
    cnrcTextileCode: '501.102',
    licenseRegistryNumber: 'RC-09/00-441290-B',
    postTopic: 'new_arrival',
    title: 'وصول دفعة بدلات رسمية وبليزر صوفي للرجال — تفصيل جزائري متقن ومعايرة cm',
    content:
      'تم الانتهاء في ورشة أولاد يعيش من تجهيز 120 بدلة رجالية كلاسيك بقماش صوفي معالج 310 GSM مع بطانة مسامية، وجاهزة للمعاينة بالسنتيمتر قبل التسليم.',
    category: 'men',
    saleType: 'wholesale',
    fabric: 'صوف إيطالي وجزائري معالج (310 GSM)',
    sizes: ['46', '48', '50', '52', '54'],
    cmGuide: 'الصدر: 98-114 سم · الكتف: 45-50 سم · الطول: 74-79 سم',
    priceNoteDZD: '13,500 د.ج/جملة · 16,500 د.ج/تجزئة',
    images: [
      { url: '/src/assets/images/mens_blazer_suit_1794586805012.jpg', caption: 'الواجهة الكاملة للبدلة' },
      { url: '/src/assets/images/algerian_linen_shirt_men_1796042803594.jpg', caption: 'تفصيل قمصان الكتان والياقة مع مسطرة cm' },
      { url: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg', caption: 'توضيب السيريات للشحن' },
    ],
    law1805Compliant: true,
    clothingOnlyCertified: true,
    createdAt: 'منذ ساعة',
    linkedProductId: 'prod-1',
  },
  {
    id: 'POST-DZ-302',
    merchantId: 'v-03',
    merchantName: 'دار الأناقة العاصمية',
    merchantWilaya: '16 - الجزائر العاصمة (القصبة)',
    merchantPhone: '0770 99 88 77',
    merchantWhatsapp: '213770998877',
    cnrcTextileCode: '601.201',
    licenseRegistryNumber: 'ART-16/00-771022',
    postTopic: 'workshop_production',
    title: 'تشكيلة عبايات كريب كوري وكاراكو مطرز بالمجبود لاحتياجات المناسبات والعيد',
    content:
      'أحدث صور إنتاج الورشة من عبايات الكريب الكوري الأصلي (240 GSM غير شفاف) والكاراكو العاصمي المخملي المطرّز يدوياً بمقاسات دقيقة بالسنتيمتر.',
    category: 'women',
    saleType: 'retail',
    fabric: 'كريب ملكي ومخمل قطيفة حرة (240-360 GSM)',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    cmGuide: 'الصدر: 94-118 سم · الطول الكلي: 140-146 سم',
    priceNoteDZD: '7,800 - 38,000 د.ج حسب الموديل',
    images: [
      { url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg', caption: 'عباية كريب نسائية عملية' },
      { url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg', caption: 'كاراكو مخملي مطرز' },
      { url: '/src/assets/images/womens_caftan_atelier_showcase_1796042804175.jpg', caption: 'عرض القفطان والفتلة داخل الورشة' },
    ],
    law1805Compliant: true,
    clothingOnlyCertified: true,
    createdAt: 'منذ 3 ساعات',
    linkedProductId: 'prod-3',
  },
  {
    id: 'POST-DZ-303',
    merchantId: 'v-02',
    merchantName: 'مؤسسة الهضاب لتجارة الألبسة بالجملة',
    merchantWilaya: '19 - سطيف (سوق دبي - العلمة)',
    merchantPhone: '0661 55 44 33',
    merchantWhatsapp: '213661554433',
    cnrcTextileCode: '301.102',
    licenseRegistryNumber: 'RC-19/00-228410-A',
    postTopic: 'wholesale_offer',
    title: 'كراتين وسيريات دينيم رجالي وأطقم أطفال قطنية جاهزة للتوزيع في 58 ولاية',
    content:
      'تتوفر سيريات جينز دينيم مطاطي 98/2 وأطقم أطفال قطنية ناعمة 100% للأعمار من 4 إلى 14 سنة مع حق المعاينة قبل الدفع.',
    category: 'kids',
    saleType: 'wholesale',
    fabric: 'قطن بيولوجي 100% ودينيم مطاطي 98/2',
    sizes: ['4-6 سنوات', '8-10 سنوات', '12-14 سنة'],
    cmGuide: 'أطقم الأطفال: طول السترة 46-62 سم · الجينز الخصر: 78-96 سم',
    priceNoteDZD: '14,800 د.ج / سيري جملة (12 قطعة)',
    images: [
      { url: '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg', caption: 'طقم أطفال قطني 100%' },
      { url: '/src/assets/images/kids_eid_outfit_set_1796042804400.jpg', caption: 'تصوير أفقي كامل لطقم الأطفال القطني' },
      { url: '/src/assets/images/mens_denim_jeans_1794586804577.jpg', caption: 'جينز دينيم رجالي متين' },
    ],
    law1805Compliant: true,
    clothingOnlyCertified: true,
    createdAt: 'منذ 5 ساعات',
    linkedProductId: 'prod-5',
  },
  {
    id: 'POST-DZ-304',
    merchantId: 'v-10',
    merchantName: 'مصنع وهران للأقمصة والكتان الرجالي',
    merchantWilaya: '31 - وهران (حي الصديقية)',
    merchantPhone: '0770 42 18 90',
    merchantWhatsapp: '213770421890',
    cnrcTextileCode: '501.102',
    licenseRegistryNumber: 'RC-31/00-662910-B',
    postTopic: 'fabric_note',
    title: 'لقطات ماكرو لنسيج الكتان والقطن الصيفي (210 GSM) وأقمصة رجالية بقياسات cm مضبوطة',
    content:
      'توثيق دفعة أقمصة كتان وقطن طبيعي للرجال بلونين أبيض وكحلي عبر صور ماكرو عالية الدقة توضّح كثافة الغزل مع مسطرة السنتيمتر.',
    category: 'men',
    saleType: 'wholesale',
    fabric: 'كتان صيفي طبيعي 65% + قطن 35% (210 GSM)',
    sizes: ['M', 'L', 'XL', 'XXL'],
    cmGuide: 'الصدر: 102-118 سم · الأكمام: 63-66 سم · الطول: 75-80 سم',
    priceNoteDZD: '2,950 د.ج/قطعة · 25,800 د.ج/سيري (12 قميص)',
    images: [
      { url: '/src/assets/images/algerian_linen_shirt_men_1796042803594.jpg', caption: 'قميص كتان رجالي أبيض وكحلي مع مسطرة cm' },
      { url: '/src/assets/images/textile_atelier_macro_gsm_1796042805293.jpg', caption: 'لقطة ماكرو لكثافة القماش 210 GSM' },
      { url: '/src/assets/images/merchant_showroom_rack_dz_1796042806658.jpg', caption: 'عرض السيريات المعلقة داخل قاعة العرض' },
    ],
    law1805Compliant: true,
    clothingOnlyCertified: true,
    createdAt: 'منذ ساعتين',
    linkedProductId: 'prod-men-01',
  },
  {
    id: 'POST-DZ-305',
    merchantId: 'v-07',
    merchantName: 'أتيليه الزياني للقفطان والتطريز اليدوي',
    merchantWilaya: '13 - تلمسان (المدينة العتيقة)',
    merchantPhone: '0551 74 20 88',
    merchantWhatsapp: '213551742088',
    cnrcTextileCode: '601.201',
    licenseRegistryNumber: 'ART-13/00-318455',
    postTopic: 'workshop_production',
    title: 'قفاطين زمردية مطرزة بخيوط الفتلة الذهبية — تصوير ورشة من 3 زوايا للمعاينة',
    content:
      'صور عالية الوضوح لقفاطين الأعراس بخامة حرير الكريب الزمردي وتطريز الفتلة التلمسانية الأصيلة مع مقاسات الصدر والخصر والطول بالسنتيمتر.',
    category: 'women',
    saleType: 'retail',
    fabric: 'حرير كريب فاخر + خيوط الفتلة الذهبية (260 GSM)',
    sizes: ['38', '40', '42', '44', '46'],
    cmGuide: 'الصدر: 90-108 سم · الخصر: 74-92 سم · الطول: 144 سم',
    priceNoteDZD: '24,500 د.ج / قطعة مفصلة مع حزام مطرز',
    images: [
      { url: '/src/assets/images/womens_caftan_atelier_showcase_1796042804175.jpg', caption: 'قفطان زمردي على المانيكان داخل الورشة' },
      { url: '/src/assets/images/textile_atelier_macro_gsm_1796042805293.jpg', caption: 'فحص قريب لخامة الحرير والغزل' },
      { url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg', caption: 'تطريز تقليدي مماثل من نفس الورشة' },
    ],
    law1805Compliant: true,
    clothingOnlyCertified: true,
    createdAt: 'منذ 4 ساعات',
    linkedProductId: 'prod-trad-01',
  },
  {
    id: 'POST-DZ-306',
    merchantId: 'v-hafsa',
    merchantName: 'دار حفصة وقاعات عرض ألبسة العائلة',
    merchantWilaya: '19 - سطيف (حي الأناقة - العلمة)',
    merchantPhone: '0550 99 88 77',
    merchantWhatsapp: '213550998877',
    cnrcTextileCode: '501.103',
    licenseRegistryNumber: 'RC-19/00-884310-A',
    postTopic: 'season_guide',
    title: 'جولة مصوّرة في قاعة العرض: أطقم أطفال قطنية وعبايات كريب بأسعار الورشة',
    content:
      'صور جديدة من حوامل قاعة العرض بالإضافة إلى أطقم الأطفال القطنية المريحة للأعمار من 3 إلى 12 سنة بتوثيق GS1 DZ وضمان الجودة عند الاستلام.',
    category: 'kids',
    saleType: 'retail',
    fabric: 'قطن بيولوجي ممشط 220 GSM + كريب حريري غير شفاف',
    sizes: ['3-4 سنوات', '6-8 سنوات', '10-12 سنة', '38-46 نسائي'],
    cmGuide: 'الأطفال: الصدر 62-78 سم · العبايات: الطول 142-146 سم',
    priceNoteDZD: '3,900 د.ج لأطقم الأطفال · 7,900 د.ج للفساتين',
    images: [
      { url: '/src/assets/images/kids_eid_outfit_set_1796042804400.jpg', caption: 'طقم أطفال قطني مع حذاء منسق' },
      { url: '/src/assets/images/merchant_showroom_rack_dz_1796042806658.jpg', caption: 'حوامل العرض المنظمة لملابس الموسم' },
      { url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg', caption: 'عبايات الكريب الجاهزة للتسليم' },
    ],
    law1805Compliant: true,
    clothingOnlyCertified: true,
    createdAt: 'منذ 6 ساعات',
    linkedProductId: 'prod-hafsa-01',
  },
];

async function compressClothingPhoto(file: File, maxDim = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const MerchantClothingJournalAndBuyerPreviewHub: React.FC<
  MerchantClothingJournalAndBuyerPreviewHubProps
> = ({
  products,
  currency = 'DZD',
  initialMode = 'buyer_preview',
  merchant,
  onSelectProduct,
  onOpenMerchantStore,
  onProductPublished,
  onFilterCatalogSearch,
}) => {
  const [activeMode, setActiveMode] = useState<'buyer_preview' | 'merchant_writer'>(initialMode);
  const [posts, setPosts] = useState<MerchantClothingPost[]>(DEFAULT_FALLBACK_POSTS);
  const [buyerNeeds, setBuyerNeeds] = useState<BuyerClothingNeed[]>([]);

  // Buyer Inspection & Needs Filter State
  const [needCategory, setNeedCategory] = useState<'all' | ClothingCategory>('all');
  const [needSaleType, setNeedSaleType] = useState<'all' | SaleType>('all');
  const [needWilaya, setNeedWilaya] = useState<string>('all');
  const [needQuery, setNeedQuery] = useState<string>('');
  const [showNeedForm, setShowNeedForm] = useState(false);

  // Buyer Need Submission Form
  const [buyerNameInput, setBuyerNameInput] = useState('');
  const [needTitleInput, setNeedTitleInput] = useState('');
  const [needFabricInput, setNeedFabricInput] = useState('');
  const [needCmInput, setNeedCmInput] = useState('');
  const [needWilayaInput, setNeedWilayaInput] = useState('16 - الجزائر العاصمة');
  const [needCategoryInput, setNeedCategoryInput] = useState<ClothingCategory>('men');
  const [needSaleTypeInput, setNeedSaleTypeInput] = useState<SaleType>('retail');
  const [needSubmitting, setNeedSubmitting] = useState(false);
  const [needError, setNeedError] = useState<string | null>(null);
  const [needSuccess, setNeedSuccess] = useState<string | null>(null);

  // Card active image index & Zoom Lightbox state
  const [activePhotoIndexByPost, setActivePhotoIndexByPost] = useState<Record<string, number>>({});
  const [inspectedPost, setInspectedPost] = useState<{
    post: MerchantClothingPost;
    photoIdx: number;
  } | null>(null);
  const [isLightboxZoomed, setIsLightboxZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  // Merchant-Only Writer Form State
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [merchantName, setMerchantName] = useState(
    merchant?.storeName || 'ورشة الأناقة للألبسة الموثقة'
  );
  const [merchantWilaya, setMerchantWilaya] = useState(merchant?.wilaya || '19 - سطيف');
  const [merchantPhone, setMerchantPhone] = useState(merchant?.phone || '0550 88 99 11');
  const [cnrcTextileCode, setCnrcTextileCode] = useState('501.102');
  const [licenseRegistryNumber, setLicenseRegistryNumber] = useState(
    merchant?.legalRegistrationNumber || 'RC-19/00-••••••-A'
  );
  const [postTopic, setPostTopic] = useState<MerchantClothingPostTopic>('new_arrival');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState<ClothingCategory>('men');
  const [postSaleType, setPostSaleType] = useState<SaleType>('wholesale');
  const [postFabric, setPostFabric] = useState('قطن جزائري 100% ممتاز');
  const [postSizes, setPostSizes] = useState('M, L, XL, XXL');
  const [postCmGuide, setPostCmGuide] = useState('الصدر: 102-114 سم · الطول: 74-78 سم');
  const [postPriceNote, setPostPriceNote] = useState('14,500 د.ج / سيري جملة');
  const [alsoAddToCatalog, setAlsoAddToCatalog] = useState(false);
  const [catalogNumericPriceDZD, setCatalogNumericPriceDZD] = useState(14500);
  const [postPhotos, setPostPhotos] = useState<MerchantClothingPostPhoto[]>([
    {
      url: QUICK_CLOTHING_SAMPLES[0].url,
      caption: QUICK_CLOTHING_SAMPLES[0].caption,
    },
  ]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isMerchantConfirmed, setIsMerchantConfirmed] = useState(true);
  const [isPublishingPost, setIsPublishingPost] = useState(false);
  const [writerError, setWriterError] = useState<string | null>(null);
  const [writerSuccess, setWriterSuccess] = useState<string | null>(null);
  const [campaignStats, setCampaignStats] = useState<{
    totalPublishedClothingPhotos: number;
    targetGoalPhotos: number;
    participatingMerchantsCount: number;
    multiAngleListingsCount: number;
    merchantCoPublishPrompts: Array<{
      id: string;
      label: string;
      category: ClothingCategory;
      saleType: SaleType;
      fabric: string;
      cmGuide: string;
      priceNoteDZD: string;
      images: MerchantClothingPostPhoto[];
    }>;
  } | null>(null);
  const [isBulkCoPublishing, setIsBulkCoPublishing] = useState(false);
  const [isAiCaptionBusy, setIsAiCaptionBusy] = useState(false);

  useEffect(() => {
    setActiveMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (merchant) {
      setMerchantName(merchant.storeName);
      setMerchantWilaya(merchant.wilaya);
      setMerchantPhone(merchant.phone);
      setLicenseRegistryNumber(merchant.legalRegistrationNumber);
    }
  }, [merchant]);

  // Load live merchant clothing posts & buyer needs
  useEffect(() => {
    let active = true;
    fetch('/api/merchants/clothing-posts')
      .then((res) => safeReadJsonBody<{ success?: boolean; posts?: MerchantClothingPost[] }>(res))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.posts) && data.posts.length > 0) {
          setPosts(data.posts);
        }
      })
      .catch(() => {});

    fetch('/api/buyers/clothing-needs')
      .then((res) => safeReadJsonBody<{ success?: boolean; needs?: BuyerClothingNeed[] }>(res))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.needs)) {
          setBuyerNeeds(data.needs);
        }
      })
      .catch(() => {});

    fetch('/api/merchants/photo-publishing-campaign')
      .then((res) => safeReadJsonBody<{ success?: boolean; campaign?: any }>(res))
      .then((data) => {
        if (active && data?.success && data.campaign) {
          setCampaignStats(data.campaign);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Listen for live WebSocket clothing post broadcasts
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.type === 'merchant:clothing_post_published' && detail?.post?.id) {
        const incoming = detail.post as MerchantClothingPost;
        setPosts((prev) => (prev.some((p) => p.id === incoming.id) ? prev : [incoming, ...prev]));
      }
    };
    window.addEventListener('dz_ws_message', handler);
    return () => window.removeEventListener('dz_ws_message', handler);
  }, []);

  // Live legal validation for Merchant Writing
  const merchantWritingGuard = useMemo(
    () => validateMerchantClothingPostWriting(postTitle, postContent, postFabric),
    [postTitle, postContent, postFabric]
  );

  // Live legal validation for Buyer Need Entry
  const buyerNeedGuard = useMemo(
    () => validateMerchantClothingPostWriting(needTitleInput, needCmInput, needFabricInput),
    [needTitleInput, needCmInput, needFabricInput]
  );

  // Filtered Posts for Buyer Inspection (strictly lawful clothing-only publications)
  const filteredPosts = useMemo(() => {
    const q = needQuery.trim().toLowerCase();
    const wilayaCode = needWilaya !== 'all' ? needWilaya.slice(0, 2) : '';
    return posts.filter((post) => {
      const combined = `${post.title} ${post.content} ${post.fabric} ${post.cmGuide}`;
      if (!isAllowedPublicPublicationUnderAlgerianLaw(combined) || !isStrictClothingOnlyTextClient(combined)) {
        return false;
      }
      if (needCategory !== 'all' && post.category !== needCategory) return false;
      if (needSaleType !== 'all' && post.saleType !== needSaleType) return false;
      if (wilayaCode && !post.merchantWilaya.includes(wilayaCode)) return false;
      if (q) {
        const hay = `${post.title} ${post.content} ${post.fabric} ${post.cmGuide} ${post.merchantName} ${post.merchantWilaya}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, needCategory, needSaleType, needWilaya, needQuery]);

  // Matching Catalog Products for Buyer Needs Inspection
  const matchedCatalogProducts = useMemo(() => {
    const q = needQuery.trim().toLowerCase();
    const wilayaCode = needWilaya !== 'all' ? needWilaya.slice(0, 2) : '';
    return products
      .filter((prod) => {
        if (needCategory !== 'all' && prod.category !== needCategory) return false;
        if (needSaleType !== 'all' && prod.saleType !== needSaleType) return false;
        if (wilayaCode && !prod.originWilaya.includes(wilayaCode)) return false;
        if (q) {
          const hay = `${prod.name} ${prod.fabric} ${prod.description || ''} ${prod.originWilaya} ${prod.sizes.join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 3);
  }, [products, needCategory, needSaleType, needWilaya, needQuery]);

  const handleUploadClothingPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, 6 - postPhotos.length));
    if (files.length === 0) return;

    setIsCompressing(true);
    setWriterError(null);
    try {
      const compressed = await Promise.all(files.map((f) => compressClothingPhoto(f, 900)));
      setPostPhotos((prev) => {
        const next = [...prev];
        compressed.forEach((url, idx) => {
          if (next.length < 6) {
            next.push({ url, caption: `صورة ملابس حقيقية ${next.length + idx + 1}` });
          }
        });
        return next;
      });
    } catch (err: any) {
      setWriterError(err?.message || 'تعذر معالجة الصور المرفوعة.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleToggleSamplePhoto = (sample: { url: string; caption: string }) => {
    setPostPhotos((prev) => {
      const exists = prev.some((p) => p.url === sample.url);
      if (exists && prev.length > 1) {
        return prev.filter((p) => p.url !== sample.url);
      }
      if (exists || prev.length >= 6) return prev;
      return [...prev, { url: sample.url, caption: sample.caption }];
    });
  };

  const handleBulkCoPublishPack = async (packId?: string) => {
    const promptPack =
      campaignStats?.merchantCoPublishPrompts.find((p) => p.id === packId) ||
      campaignStats?.merchantCoPublishPrompts[0] || {
        id: 'pack-men-linen',
        label: 'باقة أقمصة الكتان الرجالية + ماكرو GSM (3 زوايا)',
        category: 'men' as ClothingCategory,
        saleType: 'wholesale' as SaleType,
        fabric: 'كتان طبيعي 65% + قطن 35% (210 GSM)',
        cmGuide: 'الصدر: 102-118 سم · الطول: 75-80 سم',
        priceNoteDZD: '24,600 د.ج / سيري جملة (12 قميص)',
        images: [
          { url: '/src/assets/images/algerian_linen_shirt_men_1796042803594.jpg', caption: 'الواجهة وتفصيل الياقة بالكتان' },
          { url: '/src/assets/images/textile_atelier_macro_gsm_1796042805293.jpg', caption: 'لقطة قريبة لكثافة القماش 210 GSM' },
          { url: '/src/assets/images/merchant_showroom_rack_dz_1796042806658.jpg', caption: 'عرض السيريات على حوامل الورشة' },
        ],
      };

    setIsBulkCoPublishing(true);
    setWriterError(null);
    setWriterSuccess(null);
    try {
      const res = await fetch('/api/merchants/bulk-photo-publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId: merchant?.id || 'v-01',
          merchantName: merchantName.trim() || 'أتيليه المتيجة للأزياء الرجالية',
          licenseRegistryNumber: licenseRegistryNumber.trim() || 'RC-19/00-981240-A',
          cnrcTextileCode,
          merchantWilaya,
          merchantPhone,
          merchantWhatsapp: merchant?.whatsappPhone || merchantPhone.replace(/\D/g, ''),
          title: promptPack.label,
          category: promptPack.category,
          saleType: promptPack.saleType,
          fabric: promptPack.fabric,
          cmGuide: promptPack.cmGuide,
          priceNoteDZD: promptPack.priceNoteDZD,
          images: promptPack.images,
        }),
      });
      const data = await safeReadJsonBody<{
        success?: boolean;
        posts?: MerchantClothingPost[];
        campaign?: any;
        message?: string;
        error?: string;
      }>(res);

      if (!res.ok || !data?.success || !Array.isArray(data.posts)) {
        setWriterError(data?.error || 'تعذر نشر باقة الصور المجمعة للتاجر.');
        return;
      }

      setPosts((prev) => {
        const incomingIds = new Set(data.posts!.map((p) => p.id));
        return [...data.posts!, ...prev.filter((p) => !incomingIds.has(p.id))];
      });
      if (data.campaign) setCampaignStats(data.campaign);
      setWriterSuccess(
        data.message || 'تم نشر باقة صور الملابس بنجاح في التغذية المباشرة للمشترين.'
      );
      setActiveMode('buyer_preview');
    } catch {
      setWriterError('تعذر الاتصال بالخادم أثناء النشر الجماعي.');
    } finally {
      setIsBulkCoPublishing(false);
    }
  };

  const handleAiWriterCaptionAssist = async () => {
    setIsAiCaptionBusy(true);
    setWriterError(null);
    try {
      const res = await fetch('/api/ai/merchant-photo-caption-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: postCategory,
          saleType: postSaleType,
          fabricHint: postFabric,
          wilaya: merchantWilaya,
          photoCount: postPhotos.length,
          modelHint: postTitle,
        }),
      });
      const data = await safeReadJsonBody<{
        success?: boolean;
        suggestedTitle?: string;
        suggestedDescription?: string;
        suggestedCmGuide?: string;
        suggestedAngleCaptions?: string[];
      }>(res);

      if (res.ok && data?.success) {
        if (data.suggestedTitle) setPostTitle(data.suggestedTitle);
        if (data.suggestedDescription) setPostContent(data.suggestedDescription);
        if (data.suggestedCmGuide) setPostCmGuide(data.suggestedCmGuide);
        if (Array.isArray(data.suggestedAngleCaptions) && data.suggestedAngleCaptions.length > 0) {
          setPostPhotos((prev) =>
            prev.map((p, idx) => ({
              ...p,
              caption: data.suggestedAngleCaptions![idx] || p.caption,
            }))
          );
        }
      }
    } catch {
      setWriterError('تعذر توليد الصياغة بالذكاء الاصطناعي حالياً.');
    } finally {
      setIsAiCaptionBusy(false);
    }
  };

  const handlePublishMerchantPost = async (e: React.FormEvent) => {
    e.preventDefault();
    setWriterError(null);
    setWriterSuccess(null);

    if (!postTitle.trim() || !postContent.trim() || !postFabric.trim()) {
      setWriterError('يرجى كتابة عنوان المنشور ونصه الخاص بتجارة الملابس ونوع القماش.');
      return;
    }

    if (!merchantWritingGuard.isValid) {
      setWriterError(merchantWritingGuard.reason);
      return;
    }

    if (postPhotos.length === 0) {
      setWriterError('يجب إرفاق صورة ملابس واحدة على الأقل لمعاينة المشتري.');
      return;
    }

    setIsPublishingPost(true);
    try {
      let linkedProductId: string | undefined;

      // Optional cross-publish as a full purchasable product in catalog
      if (alsoAddToCatalog && onProductPublished) {
        const candidateProd: Product = {
          id: `prod-journal-${Date.now()}`,
          name: postTitle.trim(),
          category: postCategory,
          categoryLabel:
            postCategory === 'women'
              ? 'ملابس نسائية'
              : postCategory === 'kids'
              ? 'ملابس أطفال وأولاد'
              : 'ملابس رجالية',
          saleType: postSaleType,
          retailPriceDZD:
            postSaleType === 'retail'
              ? catalogNumericPriceDZD
              : Math.round((catalogNumericPriceDZD / 12) * 1.3),
          wholesalePriceDZD: postSaleType === 'wholesale' ? catalogNumericPriceDZD : undefined,
          wholesaleMinPack: postSaleType === 'wholesale' ? 12 : undefined,
          packDescription:
            postSaleType === 'wholesale' ? 'سيريا جملة 12 قطعة مقاسات متسلسلة' : undefined,
          commissionRate: postSaleType === 'wholesale' ? 0.015 : 0.03,
          fabric: postFabric.trim(),
          originWilaya: merchantWilaya,
          vendorName: merchantName.trim(),
          vendorId: merchant?.id || `v-dz-${Date.now().toString().slice(-4)}`,
          vendorPhone: merchantPhone.trim(),
          vendorWhatsapp: merchant?.whatsappPhone || merchantPhone.replace(/\D/g, ''),
          stock: 30,
          sizes: postSizes.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
          colors: ['متعدد الألوان حسب العرض'],
          image: postPhotos[0].url,
          galleryImages: postPhotos.map((p) => p.url),
          photoCaptions: postPhotos.map((p) => p.caption),
          description: postContent.trim(),
          cmDimensionsGuide: { chestCm: postCmGuide.trim() },
          law1805Compliant: true,
          clothingOnlyCertified: true,
          cnrcTextileCode,
          licenseRegistryNumber: licenseRegistryNumber.trim(),
        };

        const prodRes = await fetch('/api/products/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product: candidateProd }),
        });
        const prodData = await safeReadJsonBody<{ success?: boolean; product?: Product }>(prodRes);
        if (prodRes.ok && prodData?.success && prodData.product) {
          linkedProductId = prodData.product.id;
          onProductPublished(prodData.product);
        }
      }

      const res = await fetch('/api/merchants/clothing-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post: {
            merchantId: merchant?.id || `v-dz-${Date.now().toString().slice(-4)}`,
            merchantName: merchantName.trim(),
            merchantWilaya,
            merchantPhone: merchantPhone.trim(),
            merchantWhatsapp: merchant?.whatsappPhone || merchantPhone.replace(/\D/g, ''),
            cnrcTextileCode,
            licenseRegistryNumber: licenseRegistryNumber.trim(),
            postTopic,
            title: postTitle.trim(),
            content: postContent.trim(),
            category: postCategory,
            saleType: postSaleType,
            fabric: postFabric.trim(),
            sizes: postSizes.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
            cmGuide: postCmGuide.trim(),
            priceNoteDZD: postPriceNote.trim(),
            images: postPhotos,
            linkedProductId,
          },
        }),
      });

      const data = await safeReadJsonBody<{
        success?: boolean;
        post?: MerchantClothingPost;
        error?: string;
        message?: string;
      }>(res);

      if (!res.ok || !data?.success || !data.post) {
        setWriterError(
          data?.error || 'تعذر النشر؛ تأكد من أن المحتوى يخص تجارة الملابس فقط ومطابق لقانون المنصة.'
        );
        return;
      }

      setPosts((prev) => [data.post!, ...prev.filter((p) => p.id !== data.post!.id)]);
      setWriterSuccess(
        'تم نشر كتابتك وصور الملابس بنجاح! يمكن للمشترين الآن رؤية الصور ومعاينة تفاصيل الملابس.'
      );
      setPostTitle('');
      setPostContent('');
      setActiveMode('buyer_preview');
    } catch {
      setWriterError('تعذر الاتصال بالخادم حالياً؛ يرجى إعادة المحاولة.');
    } finally {
      setIsPublishingPost(false);
    }
  };

  const handleSubmitBuyerNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setNeedError(null);
    setNeedSuccess(null);

    if (!needTitleInput.trim() || !needFabricInput.trim()) {
      setNeedError('يرجى تحديد قطعة الملابس المطلوبة ونوع القماش.');
      return;
    }

    if (!buyerNeedGuard.isValid) {
      setNeedError(buyerNeedGuard.reason);
      return;
    }

    setNeedSubmitting(true);
    try {
      const res = await fetch('/api/buyers/clothing-needs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerName: buyerNameInput.trim() || 'مشتري بالمنصة',
          wilaya: needWilayaInput,
          category: needCategoryInput,
          saleType: needSaleTypeInput,
          title: needTitleInput.trim(),
          fabricRequirement: needFabricInput.trim(),
          cmTarget: needCmInput.trim() || 'مقاس مطابق بالسنتيمتر (cm)',
        }),
      });

      const data = await safeReadJsonBody<{
        success?: boolean;
        need?: BuyerClothingNeed;
        error?: string;
      }>(res);

      if (!res.ok || !data?.success || !data.need) {
        setNeedError(data?.error || 'يرجى التأكد من أن الاحتياج يخص الملابس فقط طبقاً لقانون المنصة.');
        return;
      }

      setBuyerNeeds((prev) => [data.need!, ...prev]);
      setNeedCategory(needCategoryInput);
      setNeedSaleType(needSaleTypeInput);
      setNeedQuery(needTitleInput.trim().split(/\s+/)[0] || '');
      setNeedSuccess('تم تسجيل احتياجك وتصفية صور الملابس المطابقة له بالأسفل.');
      setNeedTitleInput('');
      setNeedFabricInput('');
      setNeedCmInput('');
      setShowNeedForm(false);
    } catch {
      setNeedError('تعذر تسجيل الاحتياج حالياً.');
    } finally {
      setNeedSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="merchant-clothing-journal-heading"
      className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden"
      dir="rtl"
    >
      {/* Editorial Top Header + Role Switcher */}
      <div className="bg-stone-900 text-white p-5 sm:p-6 border-b border-stone-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-300 font-semibold">
              <span className="text-amber-400 font-bold">فضاء الملابس والأنسجة الحصري</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400">القانون 18-05 و 09-03</span>
              <span aria-hidden="true">·</span>
              <span>حصر تجارة الملابس فقط</span>
            </div>
            <h3
              id="merchant-clothing-journal-heading"
              className="text-lg sm:text-xl font-extrabold text-white tracking-tight text-balance"
            >
              منشورات وصور تجار الملابس — ومعاينة احتياجات المشتري في إطار قانون المنصة
            </h3>
            <p className="text-xs text-stone-300 leading-relaxed">
              يكتب التاجر المعتمد تفاصيل سلع الملابس وينشر صورها الحقيقية، ويعاين المشتري الصور والمقاسات بالسنتيمتر (cm) لمطابقة احتياجاته قبل الطلب.
            </p>
          </div>

          {/* 2-Role Segmented Switcher */}
          <div className="flex items-center gap-1 p-1 bg-stone-800 border border-stone-700 rounded-xl self-start lg:self-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveMode('buyer_preview')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeMode === 'buyer_preview'
                  ? 'bg-emerald-500 text-stone-950'
                  : 'text-stone-200 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>للمشتري: رؤية الصور ومعاينة الاحتياجات</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode('merchant_writer')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeMode === 'merchant_writer'
                  ? 'bg-amber-400 text-stone-950'
                  : 'text-stone-200 hover:text-white'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>للتاجر فقط: كتابة ونشر صور ملابس</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: BUYER CLOTHING PREVIEW & NEEDS MATCHER */}
      {activeMode === 'buyer_preview' && (
        <div className="p-5 sm:p-6 space-y-6">
          {writerSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{writerSuccess}</span>
              </div>
              <button
                type="button"
                onClick={() => setWriterSuccess(null)}
                className="text-emerald-800 hover:text-emerald-950 font-black"
              >
                إغلاق
              </button>
            </div>
          )}

          {needSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{needSuccess}</span>
              </div>
              <button
                type="button"
                onClick={() => setNeedSuccess(null)}
                className="text-emerald-800 hover:text-emerald-950 font-black"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* Cooperative Merchant Photo Publishing Campaign Strip */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-stone-900">
                <Camera className="w-4 h-4 text-amber-700" />
                <span>حملة توسيع نشر صور الملابس مع التجار</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-800 tabular-nums">
                  {campaignStats?.totalPublishedClothingPhotos ?? 54} صورة منشورة ·{' '}
                  {campaignStats?.participatingMerchantsCount ?? 8} تجار وورشات
                </span>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                انشر مع التجار باقات صور جاهزة من 3 زوايا (الواجهة، ماكرو GSM، قاعة العرض) أو افتح محرر التاجر لرفع حتى 6 صور حقيقية.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isBulkCoPublishing}
                onClick={() => handleBulkCoPublishPack()}
                className="px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {isBulkCoPublishing ? 'جارٍ النشر...' : 'نشر باقة صور جاهزة للتاجر (3 زوايا)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('merchant_writer')}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-900 text-xs font-bold transition-colors"
              >
                إضافة حتى 6 صور يدوياً
              </button>
            </div>
          </div>

          {/* Buyer Needs Preview Bar */}
          <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold text-stone-900">
                  معاينة احتياجات المشتري من الملابس ({filteredPosts.length} منشور ملابس متاح)
                </h4>
                <p className="text-xs text-stone-600 mt-0.5">
                  حدّد فئة الملابس أو القماش أو الولاية لمعاينة صور التجار ومقاسات cm قبل الشراء.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowNeedForm(!showNeedForm)}
                className="px-3.5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-bold transition-colors self-start sm:self-center whitespace-nowrap"
              >
                {showNeedForm ? 'إخفاء نموذج الاحتياج' : 'سجّل احتياجك من الملابس للمعاينة'}
              </button>
            </div>

            {/* Buyer Need Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={needQuery}
                  onChange={(e) => setNeedQuery(e.target.value)}
                  placeholder="ابحث حسب احتياجك (قطن، بدلة، عباية، 104 سم)..."
                  className="w-full pr-9 pl-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                />
              </div>

              <select
                value={needCategory}
                onChange={(e) => setNeedCategory(e.target.value as 'all' | ClothingCategory)}
                aria-label="فئة الملابس المطلوبة"
                className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold text-stone-900"
              >
                <option value="all">جميع فئات الملابس</option>
                <option value="men">ملابس رجالية</option>
                <option value="women">ملابس نسائية وعبايات</option>
                <option value="kids">ملابس أطفال وأولاد</option>
              </select>

              <select
                value={needSaleType}
                onChange={(e) => setNeedSaleType(e.target.value as 'all' | SaleType)}
                aria-label="نوع التعامل المطلوب"
                className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold text-stone-900"
              >
                <option value="all">جملة وتجزئة</option>
                <option value="retail">شراء بالتجزئة (قطعة)</option>
                <option value="wholesale">شراء بالجملة (سيريا)</option>
              </select>

              <select
                value={needWilaya}
                onChange={(e) => setNeedWilaya(e.target.value)}
                aria-label="الولاية"
                className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold text-stone-900"
              >
                <option value="all">كل الولايات (58 ولاية)</option>
                {ALGERIAN_WILAYAS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            {/* Collapsible Buyer Clothing Need Registration Form */}
            {showNeedForm && (
              <form
                onSubmit={handleSubmitBuyerNeed}
                className="pt-4 border-t border-stone-200 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2 text-stone-700 font-bold">
                  <span>تدوين احتياج ملابس للمعاينة (خاضع لقانون المنصة: ملابس فقط)</span>
                  <span className="text-emerald-700">القانون 18-05</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={buyerNameInput}
                    onChange={(e) => setBuyerNameInput(e.target.value)}
                    placeholder="اسم المشتري أو المحل (اختياري)"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={needTitleInput}
                    onChange={(e) => setNeedTitleInput(e.target.value)}
                    placeholder="احتياجك من الملابس (مثلاً: قميص قطني أو طقم أطفال) *"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold"
                  />
                  <input
                    type="text"
                    required
                    value={needFabricInput}
                    onChange={(e) => setNeedFabricInput(e.target.value)}
                    placeholder="نوع القماش المفضل (مثلاً: قطن 100% أو كريب) *"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  />
                  <input
                    type="text"
                    value={needCmInput}
                    onChange={(e) => setNeedCmInput(e.target.value)}
                    placeholder="المقاس بالسنتيمتر (مثلاً: صدر 104 سم / طول 76 سم)"
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  />
                  <select
                    value={needCategoryInput}
                    onChange={(e) => setNeedCategoryInput(e.target.value as ClothingCategory)}
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  >
                    <option value="men">ملابس رجالية</option>
                    <option value="women">ملابس نسائية</option>
                    <option value="kids">ملابس أطفال</option>
                  </select>
                  <select
                    value={needWilayaInput}
                    onChange={(e) => setNeedWilayaInput(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  >
                    {ALGERIAN_WILAYAS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                {!buyerNeedGuard.isValid && needTitleInput.trim().length > 3 && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 font-bold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{buyerNeedGuard.reason}</span>
                  </div>
                )}

                {needError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 font-bold">
                    {needError}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 font-semibold text-stone-700">
                      <input
                        type="radio"
                        checked={needSaleTypeInput === 'retail'}
                        onChange={() => setNeedSaleTypeInput('retail')}
                      />
                      <span>تجزئة</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-semibold text-stone-700">
                      <input
                        type="radio"
                        checked={needSaleTypeInput === 'wholesale'}
                        onChange={() => setNeedSaleTypeInput('wholesale')}
                      />
                      <span>جملة</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={needSubmitting || !buyerNeedGuard.isValid}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold transition-colors disabled:opacity-50"
                  >
                    {needSubmitting ? 'جارٍ التسجيل...' : 'تأكيد احتياج الملابس للمعاينة'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Merchant Clothing Posts & Multi-Photo Cards */}
          {filteredPosts.length === 0 ? (
            <div className="py-10 text-center border border-stone-200 rounded-xl bg-stone-50 space-y-2">
              <p className="text-sm font-bold text-stone-800">
                لا توجد منشورات تطابق فلتر البحث الحالي في هذا القسم.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNeedCategory('all');
                  setNeedSaleType('all');
                  setNeedWilaya('all');
                  setNeedQuery('');
                }}
                className="px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-bold"
              >
                عرض جميع صور ومنشورات التجار ({posts.length})
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {filteredPosts.map((post) => {
                const activeIdx = Math.min(
                  activePhotoIndexByPost[post.id] || 0,
                  Math.max(0, post.images.length - 1)
                );
                const activePhoto = post.images[activeIdx] || post.images[0];
                const linkedCatalogProduct = post.linkedProductId
                  ? products.find((p) => p.id === post.linkedProductId)
                  : undefined;

                return (
                  <article
                    key={post.id}
                    className="rounded-xl border border-stone-200 bg-white overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {/* Photo Canvas + Zoom Button */}
                      <div
                        className="relative aspect-4/3 bg-stone-100 overflow-hidden cursor-pointer group"
                        onClick={() => {
                          setInspectedPost({ post, photoIdx: activeIdx });
                          setIsLightboxZoomed(false);
                        }}
                      >
                        {activePhoto?.url && (
                          <img
                            src={activePhoto.url}
                            alt={activePhoto.caption || post.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/80 via-stone-950/30 to-transparent p-3 flex items-end justify-between text-white">
                          <span className="text-[11px] font-semibold truncate">
                            {activePhoto?.caption || 'صورة ملابس حقيقية'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-stone-950/85 px-2 py-1 rounded-md shrink-0">
                            <ZoomIn className="w-3 h-3 text-amber-300" />
                            <span>معاينة</span>
                          </span>
                        </div>
                      </div>

                      {/* Multi-Photo Switcher Strip */}
                      {post.images.length > 1 && (
                        <div className="px-3.5 pt-2.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                          {post.images.map((imgItem, idx) => (
                            <button
                              key={`${post.id}-img-${idx}`}
                              type="button"
                              onClick={() =>
                                setActivePhotoIndexByPost((prev) => ({ ...prev, [post.id]: idx }))
                              }
                              className={`w-12 h-9 rounded-md overflow-hidden border shrink-0 transition-all ${
                                activeIdx === idx
                                  ? 'border-stone-900 ring-1 ring-stone-900'
                                  : 'border-stone-200 opacity-75 hover:opacity-100'
                              }`}
                              title={imgItem.caption}
                            >
                              <img
                                src={imgItem.url}
                                alt={imgItem.caption}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Post Body: Merchant's Written Content & Garment Specs */}
                      <div className="p-4 space-y-2.5">
                        <div className="text-[11px] text-stone-500 font-semibold flex flex-wrap items-center gap-1.5">
                          <span className="text-stone-900 font-bold">{TOPIC_LABELS[post.postTopic]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">CNRC {post.cnrcTextileCode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.createdAt}</span>
                        </div>

                        <h4 className="text-sm font-extrabold text-stone-950 leading-snug">
                          {sanitizePublicMerchandiseText(post.title)}
                        </h4>

                        <p className="text-xs text-stone-700 leading-relaxed line-clamp-3">
                          {sanitizePublicMerchandiseText(post.content)}
                        </p>

                        <div className="pt-2 border-t border-stone-100 space-y-1 text-[11px] text-stone-600">
                          <div>
                            <strong className="text-stone-900">القماش:</strong> {sanitizePublicMerchandiseText(post.fabric)}
                          </div>
                          <div className="flex items-center gap-1.5 tabular-nums">
                            <Ruler className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>{sanitizePublicMerchandiseText(post.cmGuide)}</span>
                          </div>
                          <div className="font-bold text-emerald-800 tabular-nums">
                            {sanitizePublicMerchandiseText(post.priceNoteDZD)}
                          </div>
                          <div className="text-[10px] text-stone-500">
                            الوثيقة الرسمية للتاجر: <span className="font-semibold text-emerald-800">موثق — غير مرئي للزوار (قانون 18-07)</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="px-4 py-3 bg-stone-50 border-t border-stone-100 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-stone-600">
                        <span className="font-bold text-stone-900 truncate">{post.merchantName}</span>
                        <span className="shrink-0">{post.merchantWilaya}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedPost({ post, photoIdx: activeIdx });
                            setIsLightboxZoomed(false);
                          }}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-bold transition-colors flex items-center justify-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>معاينة الصور والاحتياج</span>
                        </button>

                        {linkedCatalogProduct && onSelectProduct ? (
                          <button
                            type="button"
                            onClick={() => onSelectProduct(linkedCatalogProduct)}
                            className="py-1.5 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold transition-colors shrink-0"
                          >
                            اطلب الآن
                          </button>
                        ) : (
                          onOpenMerchantStore && (
                            <button
                              type="button"
                              onClick={() => onOpenMerchantStore(post.merchantId)}
                              className="py-1.5 px-2.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-stone-900 font-bold transition-colors shrink-0"
                            >
                              المتجر
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Buyer Needs Queue & Matching Catalog Quick Strip */}
          {(buyerNeeds.length > 0 || (matchedCatalogProducts.length > 0 && needQuery.trim())) && (
            <div className="pt-4 border-t border-stone-200 grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {buyerNeeds.length > 0 && (
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5">
                  <div className="font-extrabold text-stone-900 flex items-center justify-between">
                    <span>احتياجات المشترين المسجلة للمعاينة (ملابس فقط)</span>
                    <span className="text-stone-500 font-normal tabular-nums">{buyerNeeds.length} احتياج</span>
                  </div>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {buyerNeeds.slice(0, 4).map((need) => (
                      <div
                        key={need.id}
                        className="p-2.5 rounded-lg bg-white border border-stone-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-stone-900 truncate">{need.title}</p>
                          <p className="text-[11px] text-stone-500 truncate">
                            {need.fabricRequirement} · {need.wilaya} · {need.createdAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNeedQuery(need.fabricRequirement.split(' ')[0] || '')}
                          className="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold shrink-0"
                        >
                          مطابقة الصور
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {matchedCatalogProducts.length > 0 && (
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5">
                  <div className="font-extrabold text-stone-900 flex items-center justify-between">
                    <span>قطع ملابس بالكتالوج مطابقة لاحتياجاتك</span>
                    {onFilterCatalogSearch && needQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => onFilterCatalogSearch(needQuery.trim())}
                        className="text-amber-800 hover:underline font-bold"
                      >
                        تصفية الكتالوج بهذا الاحتياج
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {matchedCatalogProducts.map((prod) => {
                      const pPrice =
                        prod.saleType === 'wholesale'
                          ? prod.wholesalePriceDZD || prod.retailPriceDZD
                          : prod.retailPriceDZD;
                      return (
                        <div
                          key={prod.id}
                          className="p-2 rounded-lg bg-white border border-stone-200 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={prod.image}
                              alt={prod.name}
                              loading="lazy"
                              className="w-11 h-11 rounded-lg object-cover shrink-0 bg-stone-100"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-stone-900 truncate">{prod.name}</p>
                              <p className="text-[11px] text-stone-500 truncate tabular-nums">
                                {prod.fabric} · {formatCurrencyPrice(pPrice, currency).formatted}
                              </p>
                            </div>
                          </div>
                          {onSelectProduct && (
                            <button
                              type="button"
                              onClick={() => onSelectProduct(prod)}
                              className="px-2.5 py-1.5 rounded-lg bg-stone-900 text-white font-bold shrink-0"
                            >
                              معاينة
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: MERCHANT-ONLY CLOTHING WRITING & PHOTO PUBLISHING */}
      {activeMode === 'merchant_writer' && (
        <form onSubmit={handlePublishMerchantPost} className="p-5 sm:p-6 space-y-6 text-xs">
          {/* Merchant Credentials & Law 18-05 Guard Notice */}
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-emerald-950">
                <FileCheck className="w-4 h-4 text-emerald-700" />
                <span>بوابة الكتابة ونشر الصور — خاصة بالتجار المعتمدين لتجارة الملابس فقط</span>
              </div>
              <span className="text-[11px] font-bold text-emerald-900">
                القانون 18-05 و CNRC
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block font-bold text-stone-800 mb-1">اسم التاجر / الورشة: *</label>
                <input
                  type="text"
                  required
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-bold text-stone-900"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-800 mb-1">السجل التجاري / الحرفي: *</label>
                <input
                  type="text"
                  required
                  value={licenseRegistryNumber}
                  onChange={(e) => setLicenseRegistryNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono font-bold text-stone-900"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-800 mb-1">كود CNRC للملابس: *</label>
                <select
                  value={cnrcTextileCode}
                  onChange={(e) => setCnrcTextileCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-emerald-300 bg-white font-bold text-stone-900"
                >
                  {OFFICIAL_ALGERIAN_TEXTILE_CNRC_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-800 mb-1">الولاية (58 ولاية):</label>
                <select
                  value={merchantWilaya}
                  onChange={(e) => setMerchantWilaya(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-bold text-stone-900"
                >
                  {ALGERIAN_WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-800 mb-1">هاتف التاجر المباشر:</label>
                <input
                  type="tel"
                  required
                  value={merchantPhone}
                  onChange={(e) => setMerchantPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono font-bold text-stone-900"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: Clothing Writing Editor */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">موضوع المنشور التجاري:</label>
                  <select
                    value={postTopic}
                    onChange={(e) => setPostTopic(e.target.value as MerchantClothingPostTopic)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50 font-bold text-stone-900"
                  >
                    {Object.entries(TOPIC_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">فئة الملابس:</label>
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as ClothingCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50 font-bold text-stone-900"
                  >
                    <option value="men">ملابس رجالية</option>
                    <option value="women">ملابس نسائية</option>
                    <option value="kids">ملابس أطفال</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">طبيعة التداول:</label>
                  <select
                    value={postSaleType}
                    onChange={(e) => setPostSaleType(e.target.value as SaleType)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50 font-bold text-stone-900"
                  >
                    <option value="wholesale">جملة (سيريا / كرتون)</option>
                    <option value="retail">تجزئة (بالقطعة)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="block font-bold text-stone-800">
                    عنوان المنشور (تجارة الملابس فقط): *
                  </label>
                  <button
                    type="button"
                    disabled={isAiCaptionBusy}
                    onClick={handleAiWriterCaptionAssist}
                    className="px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{isAiCaptionBusy ? 'جارٍ التوليد...' : 'توليد عنوان ووصف وزوايا الصور بالذكاء الاصطناعي'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="مثلاً: وصول سيريات قمصان قطن صيفي وبدلات كلاسيك للتوزيع بالولايات"
                  className={`w-full px-3.5 py-2.5 rounded-lg border font-bold text-stone-900 ${
                    !merchantWritingGuard.isValid
                      ? 'bg-rose-50 border-rose-400 text-rose-950'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  ما يكتبه التاجر داخل المنصة (وصف الملابس، القماش، المقاسات cm، وتوفر الشحن): *
                </label>
                <textarea
                  rows={4}
                  required
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="اكتب هنا كل ما يخص بضاعتك من الملابس: نوع القماش وكثافة GSM، طريقة الخياطة، توفر الألوان والمقاسات بالسنتيمتر (cm)، وأسعار الجملة أو التجزئة..."
                  className={`w-full px-3.5 py-2.5 rounded-lg border leading-relaxed text-stone-900 ${
                    !merchantWritingGuard.isValid
                      ? 'bg-rose-50 border-rose-400 text-rose-950'
                      : 'bg-white border-stone-300'
                  }`}
                />
              </div>

              {/* Live Law Guard Status */}
              {!merchantWritingGuard.isValid ? (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-rose-950 space-y-1">
                  <div className="flex items-center gap-1.5 font-extrabold">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>مرفوض بموجب قانون المنصة (القانون 18-05):</span>
                  </div>
                  <p>{merchantWritingGuard.reason}</p>
                </div>
              ) : (postTitle.trim().length > 2 || postContent.trim().length > 5) ? (
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>النص مطابق لقانون المنصة (تجارة الملابس والأنسجة فقط)</span>
                  </span>
                  <span className="font-mono text-[11px]">CNRC {cnrcTextileCode}</span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">نوع القماش والخامة: *</label>
                  <input
                    type="text"
                    required
                    value={postFabric}
                    onChange={(e) => setPostFabric(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-800 mb-1">السعر / النطاق السعري (د.ج):</label>
                  <input
                    type="text"
                    value={postPriceNote}
                    onChange={(e) => setPostPriceNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-800 mb-1">المقاسات المتوفرة:</label>
                  <input
                    type="text"
                    value={postSizes}
                    onChange={(e) => setPostSizes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-800 mb-1">معايرة السنتيمتر (cm):</label>
                  <input
                    type="text"
                    value={postCmGuide}
                    onChange={(e) => setPostCmGuide(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white tabular-nums"
                  />
                </div>
              </div>

              {onProductPublished && (
                <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 font-bold text-stone-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alsoAddToCatalog}
                      onChange={(e) => setAlsoAddToCatalog(e.target.checked)}
                    />
                    <span>إدراج هذه الملابس أيضاً في الكتالوج العام للطلب المباشر</span>
                  </label>

                  {alsoAddToCatalog && (
                    <div className="flex items-center gap-2">
                      <span className="text-stone-600 font-semibold">السعر بالكتالوج (د.ج):</span>
                      <input
                        type="number"
                        min={500}
                        step={100}
                        value={catalogNumericPriceDZD}
                        onChange={(e) => setCatalogNumericPriceDZD(Number(e.target.value))}
                        className="w-28 px-2.5 py-1 rounded-md border border-stone-300 bg-white font-bold tabular-nums"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right 5 Cols: Clothing Photo Publisher (Up to 6 Photos) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 text-center space-y-3">
                <div className="w-10 h-10 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-extrabold text-stone-900">
                    نشر صور الملابس الحقيقية للمشتري ({postPhotos.length}/6)
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    يُسمح بصور الملابس والأنسجة فقط ليتمكن المشتري من معاينتها بوضوح.
                  </p>
                </div>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    handleUploadClothingPhotos(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isCompressing || postPhotos.length >= 6}
                  onClick={() => photoInputRef.current?.click()}
                  className="px-4 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isCompressing ? 'جارٍ ضغط الصور...' : 'رفع صور ملابس من الجهاز'}</span>
                </button>
              </div>

              {/* Selected Photos Preview */}
              <div className="grid grid-cols-2 gap-2.5">
                {postPhotos.map((photo, idx) => (
                  <div
                    key={`${photo.url.slice(0, 24)}-${idx}`}
                    className="rounded-lg border border-stone-200 bg-white p-2 space-y-1.5"
                  >
                    <div className="relative aspect-4/3 rounded overflow-hidden bg-stone-100">
                      <img src={photo.url} alt={photo.caption} className="w-full h-full object-cover" />
                      {postPhotos.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPostPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-1.5 left-1.5 p-1 rounded bg-stone-950/80 text-white hover:bg-rose-600"
                          title="حذف الصورة"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) =>
                        setPostPhotos((prev) =>
                          prev.map((p, i) => (i === idx ? { ...p, caption: e.target.value } : p))
                        )
                      }
                      placeholder="وصف الزاوية أو القماش"
                      className="w-full px-2 py-1 rounded border border-stone-200 bg-stone-50 text-[11px]"
                    />
                  </div>
                ))}
              </div>

              {/* Quick Workshop Clothing Presets */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <span className="text-[11px] font-bold text-stone-700 block">
                  إضافة سريعة من صور نماذج الملابس:
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {QUICK_CLOTHING_SAMPLES.map((sample) => {
                    const selected = postPhotos.some((p) => p.url === sample.url);
                    return (
                      <button
                        key={sample.url}
                        type="button"
                        onClick={() => handleToggleSamplePhoto(sample)}
                        className={`p-1 rounded-lg border bg-white text-center transition-colors ${
                          selected ? 'border-emerald-600 ring-1 ring-emerald-500' : 'border-stone-200'
                        }`}
                      >
                        <img
                          src={sample.url}
                          alt={sample.caption}
                          loading="lazy"
                          className="w-full aspect-4/3 object-cover rounded"
                        />
                        <span className="block text-[10px] font-semibold text-stone-700 truncate mt-1">
                          {sample.caption}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mandatory Law Pledge & Submit */}
              <label className="flex items-start gap-2 p-3 rounded-lg bg-stone-100 border border-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMerchantConfirmed}
                  onChange={(e) => setIsMerchantConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="text-[11px] text-stone-700 leading-relaxed">
                  أقرّ بأنني تاجر ملابس معتمد، وأن ما أكتبه وأرفقه من صور يخص{' '}
                  <strong>تجارة الملابس فقط</strong> تحت إطار قانون المنصة (18-05 و 09-03) دون أي مسؤولية مادية على المنصة.
                </span>
              </label>

              {writerError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-300 text-rose-900 font-bold">
                  {writerError}
                </div>
              )}

              <button
                type="submit"
                disabled={
                  isPublishingPost ||
                  !isMerchantConfirmed ||
                  !merchantWritingGuard.isValid ||
                  !postTitle.trim() ||
                  !postContent.trim()
                }
                className="w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 font-extrabold text-sm transition-colors disabled:opacity-45 flex items-center justify-center gap-2"
              >
                <ImageIcon className="w-4 h-4" />
                <span>
                  {isPublishingPost
                    ? 'جارٍ التحقق القانوني ونشر المنشور...'
                    : `نشر الكتابة وصور الملابس (${postPhotos.length} صور)`}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* BUYER HIGH-CLARITY CLOTHING PHOTO & NEEDS INSPECTION LIGHTBOX */}
      {inspectedPost && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setInspectedPost(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full border border-stone-200 shadow-2xl overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 bg-stone-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-amber-300 font-bold flex flex-wrap items-center gap-2">
                  <span>{inspectedPost.post.merchantName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{inspectedPost.post.merchantWilaya}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">CNRC {inspectedPost.post.cnrcTextileCode}</span>
                </div>
                <h4 className="text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
                  {inspectedPost.post.title}
                </h4>
              </div>

              <button
                type="button"
                onClick={() => setInspectedPost(null)}
                className="p-2 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-200 shrink-0"
                aria-label="إغلاق المعاينة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Photo Zoom Pane */}
              <div className="md:col-span-7 bg-stone-100 p-4 space-y-3">
                <div
                  onClick={() => setIsLightboxZoomed(!isLightboxZoomed)}
                  onMouseMove={(e) => {
                    if (!isLightboxZoomed) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                    setZoomOrigin({ x, y });
                  }}
                  className="relative aspect-4/3 rounded-xl overflow-hidden bg-white border border-stone-200 cursor-zoom-in"
                >
                  {inspectedPost.post.images[inspectedPost.photoIdx] && (
                    <img
                      src={inspectedPost.post.images[inspectedPost.photoIdx].url}
                      alt={inspectedPost.post.images[inspectedPost.photoIdx].caption}
                      style={
                        isLightboxZoomed
                          ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` }
                          : undefined
                      }
                      className={`w-full h-full object-cover transition-transform duration-200 ${
                        isLightboxZoomed ? 'scale-200 cursor-zoom-out' : ''
                      }`}
                    />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-stone-800">
                    {inspectedPost.post.images[inspectedPost.photoIdx]?.caption}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsLightboxZoomed(!isLightboxZoomed)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-stone-300 font-bold text-stone-900 inline-flex items-center gap-1"
                  >
                    <ZoomIn className="w-3.5 h-3.5 text-amber-700" />
                    <span>{isLightboxZoomed ? 'إلغاء التكبير (2x)' : 'تكبير نسيج وخياطة (2x)'}</span>
                  </button>
                </div>

                {inspectedPost.post.images.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {inspectedPost.post.images.map((imgItem, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setInspectedPost((prev) => (prev ? { ...prev, photoIdx: idx } : null));
                          setIsLightboxZoomed(false);
                        }}
                        className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 ${
                          inspectedPost.photoIdx === idx
                            ? 'border-stone-900'
                            : 'border-stone-200 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img src={imgItem.url} alt={imgItem.caption} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Buyer Needs & Legal Compliance Summary */}
              <div className="md:col-span-5 p-5 space-y-4 text-xs flex flex-col justify-between">
                <div className="space-y-3">
                  <div>
                    <span className="text-[11px] font-bold text-stone-500 block mb-1">
                      ما كتبه التاجر عن هذه الملابس:
                    </span>
                    <p className="text-stone-800 leading-relaxed">{inspectedPost.post.content}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
                    <div>
                      <strong className="text-stone-900">القماش:</strong> {inspectedPost.post.fabric}
                    </div>
                    <div>
                      <strong className="text-stone-900">المقاسات:</strong>{' '}
                      {inspectedPost.post.sizes.join(' · ')}
                    </div>
                    <div className="tabular-nums">
                      <strong className="text-stone-900">معايرة السنتيمتر:</strong>{' '}
                      {inspectedPost.post.cmGuide}
                    </div>
                    <div className="font-bold text-emerald-800 tabular-nums">
                      <strong className="text-stone-900">السعر المعلن:</strong>{' '}
                      {inspectedPost.post.priceNoteDZD}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
                    <div className="font-extrabold flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>إطار قانون المنصة للمشتري (المادة 24)</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      يحق للمشتري معاينة الملابس ومطابقة المقاسات بالسنتيمتر (cm) وجودة القماش عند الاستلام، مع صيانة كامل الحقوق عبر البريد الجزائري والضمان المحايد.
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-stone-200">
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${inspectedPost.post.merchantPhone.replace(/\s+/g, '')}`}
                      className="flex-1 py-2 px-3 rounded-lg bg-stone-900 text-white font-bold flex items-center justify-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-amber-400" />
                      <span className="font-mono tabular-nums">{inspectedPost.post.merchantPhone}</span>
                    </a>
                    {inspectedPost.post.merchantWhatsapp && (
                      <a
                        href={`https://wa.me/${inspectedPost.post.merchantWhatsapp}?text=${encodeURIComponent(
                          `السلام عليكم، أستفسر عن منشور الملابس "${inspectedPost.post.title}" للمعاينة على المنصة.`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>واتساب</span>
                      </a>
                    )}
                  </div>

                  {onOpenMerchantStore && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetVendor = inspectedPost.post.merchantId;
                        setInspectedPost(null);
                        onOpenMerchantStore(targetVendor);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <Store className="w-4 h-4" />
                      <span>زيارة متجر التاجر ومعاينة باقي الملابس</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
