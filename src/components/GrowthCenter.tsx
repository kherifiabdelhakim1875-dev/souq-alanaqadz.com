import React, { useState, useEffect, useCallback } from 'react';
import { 
  Users, 
  Share2, 
  Megaphone, 
  UserPlus, 
  Gift, 
  Sparkles, 
  TrendingUp, 
  Copy, 
  Check, 
  ExternalLink, 
  MessageCircle, 
  Store, 
  ShoppingBag, 
  Zap, 
  Award, 
  Mail, 
  FileText,
  Clock,
  MapPin,
  Tag,
  Search,
  Phone,
  DollarSign,
  Building2,
  Briefcase,
  RefreshCw,
  Radio,
  ArrowRight,
  Send,
  BadgeCheck,
  CheckCircle2,
  ShieldCheck,
  Globe,
  GitCompareArrows
} from 'lucide-react';
import { ALGERIAN_WILAYAS, PLATFORM_OWNER_SECURITY_PROFILE, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { AiScoutResult, ScoutedProspect, MerchantProfile, Order, Product, SaleType } from '../types';
import { AllowedCurrency } from '../utils/currency';
import { DirectConnectionOptimizer } from './DirectConnectionOptimizer';
import { GrowthWeeklyMerchantVsPlatformChart } from './GrowthWeeklyMerchantVsPlatformChart';
import { GrowthPerpetualAiBotHub } from './GrowthPerpetualAiBotHub';
import { PlatformLinkAndAcquisitionCard } from './PlatformLinkAndAcquisitionCard';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';
import { setInMemoryMerchantSessionToken } from '../utils/ownerSecurity';
import { maskPersonalOwnerName } from '../utils/algerianPrivacy';

function getLivePlatformOrigin(): string {
  if (typeof window !== 'undefined' && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
    return window.location.origin;
  }
  return 'https://souq-alanaqadz.com';
}

interface MatchedStoreBadge {
  vendorId: string;
  storeName: string;
  wilaya: string;
  specialty: string;
}

interface BuyerRequest {
  id: string;
  buyerName: string;
  wilaya: string;
  clothingType: 'رجال' | 'نساء' | 'أطفال';
  saleType: 'wholesale' | 'retail';
  quantityNeeded: number;
  targetBudgetDZD: number;
  description: string;
  status: 'open' | 'matched' | 'fulfilled';
  createdAt: string;
  offersCount: number;
  matchedStores?: MatchedStoreBadge[];
  recommendedSupplierWilaya?: string;
}

interface LivePulseItem {
  id?: string;
  wilaya: string;
  time: string;
  text: string;
  tag: string;
  tagColor: string;
}

interface AcquisitionSummaryState {
  verifiedStoresCount: number;
  totalActiveRequests: number;
  totalDemandDZD: number;
  totalOffersSubmitted: number;
  coveredWilayasCount: number;
  lastSyncedAt?: string;
}

const INITIAL_BUYER_REQUESTS: BuyerRequest[] = [
  {
    id: 'RFQ-DZ-2026-081',
    buyerName: 'بوتيك الأناقة الوهرانية (تجزئة)',
    wilaya: '31 - وهران',
    clothingType: 'نساء',
    saleType: 'wholesale',
    quantityNeeded: 50,
    targetBudgetDZD: 145000,
    description: 'سيريا فساتين محجبات كتان وصيفية ناعمة (50 قطعة مقاسات S, M, L, XL مع جدول قياسات بالسنتيمتر cm).',
    status: 'open',
    createdAt: 'منذ ساعتين',
    offersCount: 3,
  },
  {
    id: 'RFQ-DZ-2026-082',
    buyerName: 'مؤسسة النور لتوزيع الألبسة بالجملة',
    wilaya: '25 - قسنطينة',
    clothingType: 'رجال',
    saleType: 'wholesale',
    quantityNeeded: 120,
    targetBudgetDZD: 220000,
    description: 'كراتين قمصان رجالية قطن 100% كود CNRC 501.102 (120 قميص في 10 كراتين متسلسلة مع جدول المقاسات cm).',
    status: 'open',
    createdAt: 'منذ 4 ساعات',
    offersCount: 5,
  },
  {
    id: 'RFQ-DZ-2026-083',
    buyerName: 'محل براعم الطفولة (تجزئة أطفال)',
    wilaya: '07 - بسكرة',
    clothingType: 'أطفال',
    saleType: 'retail',
    quantityNeeded: 30,
    targetBudgetDZD: 68000,
    description: 'أطقم صيفية ولادية وبناتية قطن هيبوالرجينيك (30 طقم أطفال بمقاسات سنتيمتر دقيقة ومطابقة للمواصفة).',
    status: 'matched',
    createdAt: 'منذ 6 ساعات',
    offersCount: 2,
  },
  {
    id: 'RFQ-DZ-2026-084',
    buyerName: 'متجر سحر الشرق للعبايات',
    wilaya: '16 - الجزائر العاصمة',
    clothingType: 'نساء',
    saleType: 'wholesale',
    quantityNeeded: 25,
    targetBudgetDZD: 115000,
    description: 'عبايات خليجية نيدا ملكية وتطريز جزائري حريري (25 عباية مع الحجاب المطابق وجدول القياس cm).',
    status: 'open',
    createdAt: 'منذ يوم',
    offersCount: 4,
  },
];

const RECENT_LIVE_PULSES: LivePulseItem[] = [
  {
    wilaya: '19 - سطيف (سوق العلمة)',
    time: 'نشط الآن',
    text: 'شبكة التجار المعتمدين بالمنصة مفتوحة للتسجيل الفوري بعرض انطلاقة 0% عمولة.',
    tag: 'بائع معتمد',
    tagColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    wilaya: '16 - الجزائر العاصمة',
    time: 'منذ 7 دقائق',
    text: 'تم تنسيق استلام مباشر بنجاح لطلبية 50 قميص رجالي مع توقيع محضر المعاينة الثنائية الموحد.',
    tag: 'معاملة مكتملة',
    tagColor: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  {
    wilaya: '31 - وهران (المدينة الجديدة)',
    time: 'منذ 14 دقيقة',
    text: 'طرح طلب شراء تشاركي لجملة ملابس أطفال قطنية بمشاركة 3 محلات تجارية.',
    tag: 'طلب شراء حي',
    tagColor: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    wilaya: '06 - بجاية',
    time: 'منذ 22 دقيقة',
    text: 'فحص مقاسات شحنة أزياء نسائية بالسنتيمتر وحصولها على شهادة تطابق بدون أي نزاع.',
    tag: 'تنسيق علمي',
    tagColor: 'bg-purple-50 text-purple-800 border-purple-200',
  },
];

const COMMERCIAL_HUBS = [
  'العلمة - سطيف (سوق دبي وتجارة الجملة الكبرى)',
  'عين فكرون - أم البواقي (عاصمة الألبسة الجاهزة وسيريات الجملة)',
  'وهران (سوق المدينة الجديدة وحي الصديقية وتجارة الغرب)',
  'الجزائر العاصمة (ساحة الشهداء، حي براقي، القبة وبلكور)',
  'قسنطينة (سوق العصر وسيرتا للمنسوجات والزي التقليدي)',
  'تلمسان (حرفيات القفطان والأزياء التقليدية الفاخرة)',
  'البليدة وبرج بوعريريج (مصانع ألبسة الأطفال والأولاد)',
  'كافة الـ 58 ولاية جزائرية (مسح وطني شامل)'
];

const INITIAL_AI_SCOUT_RESULT: AiScoutResult = {
  scanTimestamp: '2026-10-28 10:15',
  scoutedHub: 'العلمة - سطيف (سوق دبي وتجارة الجملة الكبرى)',
  category: 'all',
  prospectsFound: 4,
  totalProjectedTurnoverDZD: 16800000,
  totalProjectedPlatformProfitDZD: 324000, // 1% - 1.5% wholesale & 3% retail
  commissionBreakdown: {
    wholesaleEstimatedProfitDZD: 180000,
    retailEstimatedProfitDZD: 144000
  },
  prospects: [
    {
      id: 'PROS-DZ-01',
      type: 'merchant_workshop',
      businessName: 'مجمع النور للألبسة الجاهزة وسيريات الجملة',
      contactPerson: 'الحاج رابح عمارة',
      wilaya: '19 - سطيف',
      districtOrMarket: 'سوق دبي التجاري - العلمة',
      phone: '0661 45 88 12',
      productFocus: 'أقمصة وبدلات رجالية وأطقم كلاسيك بالجملة',
      estimatedMonthlyVolumeDZD: 6000000,
      projectedPlatformProfitDZD: 90000, // 1.5%
      aiPersonalizedPitch: 'السلام عليكم عمي رابح، منصة الأناقة تفتح لكم نافذة رقمية لتصريف سيرياتكم لمحلات الـ 58 ولاية مباشرة دون سماسرة. نوفر لكم حماية بالمقاسات بالسنتيمتر وعمولة منصبة قانوناً 1.5% فقط مع احتفاظكم بـ 98.5% صافي وتحرير فوري لأموالكم.',
      matchScore: 98,
      potentialImpact: 'عائد مرتفع جداً'
    },
    {
      id: 'PROS-DZ-02',
      type: 'merchant_workshop',
      businessName: 'أتيليه الأصالة للقفطان والأزياء النسائية',
      contactPerson: 'السيدة نجية قادري',
      wilaya: '31 - وهران',
      districtOrMarket: 'المدينة الجديدة وحي الصديقية',
      phone: '0770 12 34 56',
      productFocus: 'فساتين سهرة وقفاطين جزائرية عصرية وتفصيل يدوي',
      estimatedMonthlyVolumeDZD: 3800000,
      projectedPlatformProfitDZD: 114000, // 3%
      aiPersonalizedPitch: 'أهلاً سيدة نجية، تصاميمكم الفاخرة تستحق الوصول لكل العائلات الجزائرية. المنصة تضمن لكم توثيق الحرفي، وتمنحكم تسويقاً واسعاً مع حماية ضد الرفض المزاجي عبر محضر المعاينة الثنائية وعمولة 3% فقط.',
      matchScore: 96,
      potentialImpact: 'عائد ممتاز'
    },
    {
      id: 'PROS-DZ-03',
      type: 'wholesale_buyer',
      businessName: 'سلسلة محلات الفخامة لتجارة التجزئة',
      contactPerson: 'الأخ فريد بولنوار',
      wilaya: '25 - قسنطينة',
      districtOrMarket: 'وسط المدينة وحي سيدي مبروك',
      phone: '0550 99 88 77',
      productFocus: 'شراء كراتين جملة منتظمة (ملابس أطفال ورجال)',
      estimatedMonthlyVolumeDZD: 4500000,
      projectedPlatformProfitDZD: 67500, // 1.5%
      aiPersonalizedPitch: 'خويا فريد، وداعاً لمصاريف التنقل الأسبوعي وتعب السفر؛ يمكنك طلب كراتين الجملة مباشرة من ورشات العلمة ووهران عبر الأناقة مع المعاينة عند الاستلام وضمان استرداد الحقوق.',
      matchScore: 94,
      potentialImpact: 'عائد ممتاز'
    },
    {
      id: 'PROS-DZ-04',
      type: 'retail_boutique',
      businessName: 'بوتيك سندريلا لألبسة البنات والمناسبات',
      contactPerson: 'الأستاذة كريمة ب.',
      wilaya: '16 - الجزائر العاصمة',
      districtOrMarket: 'القبة وشارع ديدوش مراد',
      phone: '0560 33 22 11',
      productFocus: 'أزياء أطفال ومواليد وبنات',
      estimatedMonthlyVolumeDZD: 2500000,
      projectedPlatformProfitDZD: 75000, // 3% retail (law-enacted)
      aiPersonalizedPitch: 'سلام كريمة، وفري لزبائنك أرقى الموديلات الجزائرية الصنع بأسعار الورشات التنافسية. تسجيل فوري ومجاني مع توصيل آمن لمحلك في العاصمة والدفع عند المعاينة وعمولة 3% فقط.',
      matchScore: 92,
      potentialImpact: 'واعد ومستمر'
    }
  ],
  aiGrowthStrategy: [
    'تخصيص مندوب تواصل واتساب لأسواق الجملة الكبرى (العلمة، عين فكرون، وهران) لربط كبار الموردين بالمنصة خلال 48 ساعة.',
    'استهداف أصحاب محلات التجزئة بحملات ممولة على مجموعات فيسبوك التجارية برابط المنصة المباشر.',
    'تفعيل مكافأة التاجر الذهبي (تخفيض عمولة الجملة إلى 1.0% وعمولة التجزئة إلى 2.5% بأطر علمية للتاجر الذي يحقق مبيعات تفوق 2 مليون د.ج شهرياً) لتحفيز الحجم المالي.',
    'ربط كل عملية بيع بإشعار فوري لبريد المالك direction@souq-alanaqadz.com لمتابعة تحصيل العمولات.'
  ]
};

export interface GooglePartnerGarmentMerchant {
  id: string;
  name: string;
  manager: string;
  wilaya: string;
  hubMarket: string;
  phone: string;
  whatsapp: string;
  specialty: string;
  monthlyCapacity: string;
  googleRating: number;
  googleReviews: number;
  googleVerified: boolean;
  onboardStatus: 'scouted_ready' | 'auto_approved_active';
  sampleOffer: string;
}

const INITIAL_GOOGLE_PARTNER_MERCHANTS: GooglePartnerGarmentMerchant[] = [
  {
    id: 'GP-MER-01',
    name: 'مجمع عين فكرون للملابس الجاهزة وسيريات الجملة',
    manager: 'عمار بوذن',
    wilaya: '04 - أم البواقي',
    hubMarket: 'عين فكرون - القطب الوطني للألبسة الجاهزة',
    phone: '0661 22 33 44',
    whatsapp: '213661223344',
    specialty: 'سيريات قمصان، بدلات وسراويل رجالية وأطفال بالجملة',
    monthlyCapacity: '25,000 قطعة شهرياً',
    googleRating: 4.9,
    googleReviews: 184,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'سيريات قمصان قطن صيفي 100% متطابقة بالمقاسات (cm) بسعر ورشة الجملة مباشرة مع حق المعاينة عند الاستلام.'
  },
  {
    id: 'GP-MER-02',
    name: 'أتيليه وهران الباهية للأزياء والقفطان العصري',
    manager: 'السيدة فتيحة بن عودة',
    wilaya: '31 - وهران',
    hubMarket: 'سوق المدينة الجديدة وشارع الأوراس',
    phone: '0770 11 22 33',
    whatsapp: '213770112233',
    specialty: 'فساتين صيفية نسائية، قفطان عصري، وجلابات محتشمة',
    monthlyCapacity: '8,500 قطعة شهرياً',
    googleRating: 4.85,
    googleReviews: 142,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'أزياء نسائية راقية خامات نسيج خفيفة مع التزام بجدول السنتيمتر والتسليم عبر الـ 58 ولاية.'
  },
  {
    id: 'GP-MER-03',
    name: 'مؤسسة المتيجة للبدلات والأقمصة الكلاسيك',
    manager: 'رشيد مزيان',
    wilaya: '09 - البليدة',
    hubMarket: 'المنطقة الحرفية بوفاريك وبوعرفة',
    phone: '0550 44 55 66',
    whatsapp: '213550445566',
    specialty: 'بدلات رجالية رسمية وسترات بليزر وأقمصة كلاسيك',
    monthlyCapacity: '15,000 قطعة شهرياً',
    googleRating: 4.95,
    googleReviews: 230,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'بدلات رسمية فاخرة مقاسات محددة بالصدر والكتف (cm) مع إمكانية الشحن السريع بالكرتون أو التجزئة.'
  },
  {
    id: 'GP-MER-04',
    name: 'مجمع سوق دبي بالعلمة لتجارة الملابس بالجملة',
    manager: 'الحاج رابح عمارة',
    wilaya: '19 - سطيف',
    hubMarket: 'شارع سوق دبي - العلمة',
    phone: '0662 77 88 99',
    whatsapp: '213662778899',
    specialty: 'كراتين وسيريات ألبسة أطفال ومواليد وبناتي للمحلات',
    monthlyCapacity: '35,000 كرتونة شهرياً',
    googleRating: 4.9,
    googleReviews: 310,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'توزيع فوري لكراتين الألبسة الجاهزة لأصحاب المحلات في 58 ولاية مع عمولة وساطة تنافسية 1.5% فقط.'
  },
  {
    id: 'GP-MER-05',
    name: 'مشاغل سيرتا للأزياء المطرزة وقنادر الدار',
    manager: 'الحرفية كريمة بن الشيخ',
    wilaya: '25 - قسنطينة',
    hubMarket: 'حي سيدي مبروك وسوق العصر',
    phone: '0541 33 22 11',
    whatsapp: '213541332211',
    specialty: 'قنادر قطيفة، قنادر صيفية مشجرة، ودشاديش حياكة يدوية',
    monthlyCapacity: '12,000 قطعة شهرياً',
    googleRating: 4.88,
    googleReviews: 165,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'قنادر جزائرية أصيلة خياطة متقونة بمقاسات حقيقية وأقمشة قطنية باردة مضمونة المعاينة.'
  },
  {
    id: 'GP-MER-06',
    name: 'دار القصبة للخياطة الراقية والكاراكو العاصمي',
    manager: 'نسيم خوجة',
    wilaya: '16 - الجزائر العاصمة',
    hubMarket: 'القصبة السفلى وباب الواد',
    phone: '0561 99 88 77',
    whatsapp: '213561998877',
    specialty: 'كاراكو عاصمي فاخر، برنوس، وألبسة مناسبات تقليدية',
    monthlyCapacity: '4,500 قطعة شهرياً',
    googleRating: 4.92,
    googleReviews: 96,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'أزياء تقليدية جزائرية مطرزة بالفتلة والمجبود مع بطاقة حرفي معتمدة وحق المعاينة عند التسليم.'
  },
  {
    id: 'GP-MER-07',
    name: 'مصنع الهضاب للجينز والملابس الرياضية',
    manager: 'توفيق زروقي',
    wilaya: '34 - برج بوعريريج',
    hubMarket: 'المنطقة الصناعية لبرج بوعريريج',
    phone: '0670 55 66 77',
    whatsapp: '213670556677',
    specialty: 'سراويل جينز رجالي وبناتي وأطقم رياضية قطن',
    monthlyCapacity: '28,000 قطعة شهرياً',
    googleRating: 4.82,
    googleReviews: 178,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'سراويل جينز خامات متينة بمقاسات الخصر والطول بالسنتيمتر مع تغليف مصنعي محكم.'
  },
  {
    id: 'GP-MER-08',
    name: 'دار لالة تلمسان للقفطان والجلابة الجزائرية',
    manager: 'زهرة بوخاري',
    wilaya: '13 - تلمسان',
    hubMarket: 'وسط مدينة تلمسان العتيقة',
    phone: '0772 44 33 22',
    whatsapp: '213772443322',
    specialty: 'قفاطين وجلابات نسائية فاخرة بأقمشة حريرية',
    monthlyCapacity: '6,000 قطعة شهرياً',
    googleRating: 4.9,
    googleReviews: 120,
    googleVerified: true,
    onboardStatus: 'scouted_ready',
    sampleOffer: 'خياطة فاخرة معتمدة لحفلات الأعراس والمناسبات، مقاسات مضبوطة مع وثيقة المعاينة الحضورية.'
  }
];

interface GrowthCenterProps {
  orders?: Order[];
  products?: Product[];
  currency?: AllowedCurrency;
  onAutoRegisterMerchant?: (merchant: MerchantProfile) => void;
  onOpenDedicatedStore?: (vendorId: string) => void;
  onOpenTermsModal?: () => void;
  onSelectProduct?: (product: Product) => void;
  onAddToCart?: (
    product: Product,
    quantity: number,
    saleType: SaleType,
    selectedSize?: string,
    selectedColor?: string
  ) => void;
}

export const GrowthCenter: React.FC<GrowthCenterProps> = ({
  orders,
  products,
  currency = 'DZD',
  onAutoRegisterMerchant,
  onOpenDedicatedStore,
  onOpenTermsModal,
  onSelectProduct,
  onAddToCart,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'perpetual-growth' | 'google-scout' | 'direct-optimizer' | 'ai-scout' | 'vendors' | 'buyers' | 'requests' | 'marketing'>('perpetual-growth');
  const [googleMerchants, setGoogleMerchants] = useState<GooglePartnerGarmentMerchant[]>(INITIAL_GOOGLE_PARTNER_MERCHANTS);
  const [googleSearchQuery, setGoogleSearchQuery] = useState('');
  const [googleSelectedWilaya, setGoogleSelectedWilaya] = useState('all');
  const [googleSelectedCategory, setGoogleSelectedCategory] = useState('all');
  const [googleSyncToast, setGoogleSyncToast] = useState<string | null>(null);
  const [autoApprovedIds, setAutoApprovedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // AI Scout & Prospecting Engine State
  const [selectedHub, setSelectedHub] = useState<string>(COMMERCIAL_HUBS[0]);
  const [selectedScoutCategory, setSelectedScoutCategory] = useState<string>('all');
  const [selectedTargetRole, setSelectedTargetRole] = useState<'both' | 'vendors' | 'buyers'>('both');
  const [customGoal, setCustomGoal] = useState<string>('استقطاب كبار ورشات الخياطة وتجار الجملة لتحقيق أكبر فائدة وأرباح للمنصة');
  const [isScouting, setIsScouting] = useState<boolean>(false);
  const [scoutStage, setScoutStage] = useState<string>('');
  const [scoutResult, setScoutResult] = useState<AiScoutResult | null>(INITIAL_AI_SCOUT_RESULT);

  const liveOrigin = getLivePlatformOrigin();

  // Live Buyer Requests, Pulses & Unified Acquisition Summary
  const [requests, setRequests] = useState<BuyerRequest[]>(INITIAL_BUYER_REQUESTS);
  const [livePulses, setLivePulses] = useState<LivePulseItem[]>(RECENT_LIVE_PULSES);
  const [acquisitionSummary, setAcquisitionSummary] = useState<AcquisitionSummaryState>({
    verifiedStoresCount: Object.keys(ALGERIAN_MERCHANT_PROFILES).length,
    totalActiveRequests: INITIAL_BUYER_REQUESTS.length,
    totalDemandDZD: INITIAL_BUYER_REQUESTS.reduce((acc, r) => acc + r.targetBudgetDZD, 0),
    totalOffersSubmitted: INITIAL_BUYER_REQUESTS.reduce((acc, r) => acc + r.offersCount, 0),
    coveredWilayasCount: 58,
  });
  const [isRefreshingPlatform, setIsRefreshingPlatform] = useState(false);
  const [platformRefreshFeedback, setPlatformRefreshFeedback] = useState<string | null>(null);

  const [newBuyerName, setNewBuyerName] = useState('');
  const [newWilaya, setNewWilaya] = useState(ALGERIAN_WILAYAS[15]); // الجزائر العاصمة
  const [newClothingType, setNewClothingType] = useState<'رجال' | 'نساء' | 'أطفال'>('رجال');
  const [newSaleType, setNewSaleType] = useState<'wholesale' | 'retail'>('wholesale');
  const [newQuantity, setNewQuantity] = useState(20);
  const [newBudget, setNewBudget] = useState(50000);
  const [newDescription, setNewDescription] = useState('');
  const [showAddRequestModal, setShowAddRequestModal] = useState(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [rfqError, setRfqError] = useState<string | null>(null);

  // Email invitation state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'vendor' | 'buyer'>('vendor');
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);

  const fetchAcquisitionSnapshot = useCallback(async () => {
    try {
      const res = await fetch('/api/growth/acquisition-summary');
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (Array.isArray(data.buyerRequests)) {
          setRequests(data.buyerRequests);
        }
        if (Array.isArray(data.pulses) && data.pulses.length > 0) {
          setLivePulses(data.pulses);
        }
        if (data.summary) {
          setAcquisitionSummary(data.summary);
        }
      }
    } catch {
      // keep initial view if offline
    }
  }, []);

  useEffect(() => {
    fetchAcquisitionSnapshot();
    const handleRfqWs = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (detail?.buyerRequest) {
        setRequests((prev) => {
          const exists = prev.some((r) => r.id === detail.buyerRequest.id);
          if (exists) {
            return prev.map((r) => (r.id === detail.buyerRequest.id ? detail.buyerRequest : r));
          }
          return [detail.buyerRequest, ...prev];
        });
      }
      if (detail?.pulse) {
        setLivePulses((prev) => [detail.pulse, ...prev.filter((p) => p.id !== detail.pulse.id)].slice(0, 6));
      }
      if (detail?.summary) {
        setAcquisitionSummary(detail.summary);
      }
    };
    const handleStoreRegWs = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (detail?.summary) setAcquisitionSummary(detail.summary);
      if (detail?.pulse) {
        setLivePulses((prev) => [detail.pulse, ...prev.filter((p) => p.id !== detail.pulse.id)].slice(0, 6));
      }
    };
    const handlePlatformUpdatedWs = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (Array.isArray(detail?.buyerRequests)) setRequests(detail.buyerRequests);
      if (Array.isArray(detail?.pulses) && detail.pulses.length > 0) setLivePulses(detail.pulses);
      if (detail?.summary) setAcquisitionSummary(detail.summary);
    };

    window.addEventListener('dz_buyer_rfq_updated', handleRfqWs);
    window.addEventListener('dz_merchant_store_registered', handleStoreRegWs);
    window.addEventListener('dz_platform_updated_acquired', handlePlatformUpdatedWs);
    return () => {
      window.removeEventListener('dz_buyer_rfq_updated', handleRfqWs);
      window.removeEventListener('dz_merchant_store_registered', handleStoreRegWs);
      window.removeEventListener('dz_platform_updated_acquired', handlePlatformUpdatedWs);
    };
  }, [fetchAcquisitionSnapshot]);

  const handleRefreshPlatformAndAcquire = async () => {
    setIsRefreshingPlatform(true);
    setPlatformRefreshFeedback(null);
    try {
      const res = await fetch('/api/growth/platform-update-and-acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (Array.isArray(data.buyerRequests)) setRequests(data.buyerRequests);
        if (Array.isArray(data.pulses) && data.pulses.length > 0) setLivePulses(data.pulses);
        if (data.summary) setAcquisitionSummary(data.summary);
        setPlatformRefreshFeedback(
          `تم تحديث المنصة ومطابقة ${data.newlyMatchedRequests || data.summary?.totalActiveRequests || 0} طلب شراء مع ${data.summary?.verifiedStoresCount || 0} متجراً معتمداً بنجاح.`
        );
      } else {
        setPlatformRefreshFeedback(data?.error || 'تعذر إتمام التحديث الشامل الآن.');
      }
    } catch {
      setPlatformRefreshFeedback('تعذر الاتصال بالخادم لتحديث بيانات التطابق.');
    } finally {
      setIsRefreshingPlatform(false);
    }
  };

  // Helper for copying text
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Google Partner Auto-Approve & Import Merchant (قبول وتسجيل أوتوماتيكي حقيقي عبر الخادم)
  const handleAutoApproveGoogleMerchant = async (mer: GooglePartnerGarmentMerchant) => {
    const timestamp = Date.now();
    const vendorId = `v-gp-${mer.id.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    
    const newProfile: MerchantProfile = {
      id: vendorId,
      storeName: mer.name,
      ownerName: mer.manager,
      phone: mer.phone,
      whatsappPhone: mer.whatsapp,
      wilaya: mer.wilaya,
      address: mer.hubMarket,
      legalType: 'commercial_register',
      legalRegistrationNumber: `RC-GP-${mer.id}-DZ`,
      taxNif: `NIF-GP-${timestamp.toString().slice(-8)}`,
      bio: `${mer.specialty}. تم التوثيق والقبول الأوتوماتيكي الفوري عبر محرك شريك ڨوڨل بالأناقة.`,
      establishedYear: 2018,
      reputationScore: Math.round(mer.googleRating * 20),
      averageRating: mer.googleRating,
      totalReviewsCount: mer.googleReviews,
      completedOrdersCount: Math.round(mer.googleReviews * 2.5),
      cmComplianceRate: 99.7,
      verifiedAlgerianLaw: true,
      specialties: [mer.specialty, 'جملة وسيريات']
    };

    try {
      const res = await fetch('/api/merchants/register-store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vendorId,
          storeName: mer.name,
          ownerName: mer.manager,
          wilaya: mer.wilaya,
          phone: mer.phone,
          specialty: mer.specialty,
          specialties: newProfile.specialties,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.merchantSessionToken) {
        setInMemoryMerchantSessionToken(data.merchantSessionToken);
      }
      if (data?.summary) setAcquisitionSummary(data.summary);
      if (data?.pulse) {
        setLivePulses((prev) => [data.pulse, ...prev].slice(0, 6));
      }
    } catch {
      // continue local sync cleanly
    }

    ALGERIAN_MERCHANT_PROFILES[vendorId] = newProfile;
    try {
      const raw = localStorage.getItem('dz_registered_merchants');
      const list: MerchantProfile[] = raw ? JSON.parse(raw) : [];
      if (!list.some((m) => m.id === vendorId)) {
        list.push({
          ...newProfile,
          legalRegistrationNumber: `RC-GP-••••-${mer.id}`,
          taxNif: `NIF-••••-${timestamp.toString().slice(-4)}`,
        });
        localStorage.setItem('dz_registered_merchants', JSON.stringify(list));
      }
    } catch {
      // ignore storage errors
    }

    setAutoApprovedIds(prev => ({ ...prev, [mer.id]: true }));
    setGoogleSyncToast(`⚡ تم قبول وتفعيل متجر "${mer.name}" أوتوماتيكياً وتوثيقه بالمنصة! المتجر نشط ومتاح الآن للمشترين.`);
    setTimeout(() => setGoogleSyncToast(null), 5000);
  };

  const handleCopyGoogleMerchantXml = (mer: GooglePartnerGarmentMerchant) => {
    const xml = `<?xml version="1.0"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>الأناقة - متجر ${mer.name}</title>
    <link>${liveOrigin}?vendor=${encodeURIComponent(mer.id)}</link>
    <description>تنسيق ملابس وأزياء جزائرية بمقاسات السنتيمتر (cm) مع إعفاء المنصة من أي ضرر</description>
    <item>
      <g:id>${mer.id}-01</g:id>
      <g:title>${mer.specialty}</g:title>
      <g:link>${liveOrigin}?store=v-gp-${encodeURIComponent(mer.id.toLowerCase().replace(/[^a-z0-9]/g, ''))}</g:link>
      <g:price>DZD</g:price>
      <g:availability>in_stock</g:availability>
      <g:condition>new</g:condition>
      <g:origin_country>DZ</g:origin_country>
    </item>
  </channel>
</rss>`;
    navigator.clipboard.writeText(xml);
    setGoogleSyncToast(`تم نسخ كود Google Merchant Center XML Feed لمتجر "${mer.name}"!`);
    setTimeout(() => setGoogleSyncToast(null), 4000);
  };

  // Facebook Viral Campaign Generator State
  const [fbTargetAudience, setFbTargetAudience] = useState<'merchants' | 'buyers'>('merchants');
  const [fbHubName, setFbHubName] = useState<string>('العلمة - سطيف (سوق دبي)');
  const [isGeneratingFbPost, setIsGeneratingFbPost] = useState(false);
  const [fbPostTitle, setFbPostTitle] = useState('📢 إعلان خاص بورشات الخياطة وتجار الجملة في العلمة - سطيف والـ 58 ولاية 🇩🇿');
  const [fbPostBody, setFbPostBody] = useState(
`السلام عليكم ورحمة الله خاوتنا التجار وأصحاب الورشات،

حاب تفرّغ ستوكك وتبيع سيرياتك بالجملة لمحلات في كل أنحاء الجزائر بلا ما تتنقل وتضيع وقتك ومصاريفك؟ 📦👗

منصة "الأناقة" تفتح أبوابها رسمياً لكم:
✅ عرض خاص: 0% عمولة على أول مبيعاتك!
✅ عمولة منصبة قانوناً 1% إلى 1.5% فقط لصفقات الجملة لاحقاً و 3% للتجزئة (التاجر يحتفظ بـ 97% إلى 99% صافي).
✅ حماية كاملة لحقوقك عبر "محضر المعاينة الثنائية الموحد" (المادة 4) - لا يوجد إرجاع كيدي!
✅ تسليم وتوزيع لجميع الـ 58 ولاية مع كبرى شركات الشحن (ياليدين، زاد آر، بروكوليس).
✅ تحويل مستحقاتك مباشرة لحسابك بريدي موب (BaridiMob) أو CCP بعد استلام الطرد.

🔗 سجّل ورشتك أو متجرك الآن في دقيقة واحدة ومجاناً:
${liveOrigin}?source=fb_growth

(المقاعد محدودة في عرض الانطلاقة - انضم لشبكة تجار الجزائر الآن)`
  );
  const [fbHashtags, setFbHashtags] = useState('#تجارة_الجملة #ملابس_العلمة #عين_فكرون #سوق_دبي #خياطة_جزائرية #ملابس_نساء_رجال_أطفال #سوق_الأناقة #58ولاية');

  // Trigger Dynamic Facebook Post Generation
  const handleRegenerateFbPost = async (audience: 'merchants' | 'buyers', hub: string) => {
    setIsGeneratingFbPost(true);
    try {
      const res = await fetch('/api/growth/generate-facebook-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetAudience: audience,
          hubName: hub,
          specialOffer: '0% عمولة انطلاقة',
          originUrl: liveOrigin,
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.campaign) {
        setFbPostTitle(data.campaign.title);
        setFbPostBody(data.campaign.postBody);
        setFbHashtags(data.campaign.hashtags);
      }
    } catch (err) {
      console.error('FB campaign generation error', err);
    } finally {
      setIsGeneratingFbPost(false);
    }
  };

  // Quick Self-Serve Onboarding Modal State
  const [showQuickOnboardModal, setShowQuickOnboardModal] = useState(false);
  const [onboardRole, setOnboardRole] = useState<'merchant' | 'workshop' | 'artisan' | 'buyer'>('merchant');
  const [onboardName, setOnboardName] = useState('');
  const [onboardPhone, setOnboardPhone] = useState('');
  const [onboardWilaya, setOnboardWilaya] = useState(ALGERIAN_WILAYAS[15]);
  const [onboardField, setOnboardField] = useState('ألبسة رجالية ونسائية بالجملة');
  const [onboardSuccessData, setOnboardSuccessData] = useState<any | null>(null);
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [onboardError, setOnboardError] = useState<string | null>(null);

  // Submit quick onboarding
  const handleExecuteQuickOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onboardName || !onboardPhone) return;
    setIsOnboarding(true);
    setOnboardError(null);

    const apiRole = onboardRole === 'buyer' ? 'buyer' : 'merchant';
    const roleFieldFallback =
      onboardRole === 'workshop'
        ? 'ورشة خياطة وتفصيل ملابس بالسنتيمتر'
        : onboardRole === 'artisan'
          ? 'منتج حرفي تقليدي (كاراكو وقفطان وقندورة)'
          : 'ملابس جاهزة جملة وتجزئة';

    try {
      const res = await fetch('/api/security/automatic-onboarding-eval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: apiRole,
          merchantType: apiRole === 'merchant' ? onboardRole : undefined,
          name: onboardName,
          phone: onboardPhone,
          wilaya: onboardWilaya,
          activityField: onboardField || roleFieldFallback,
        })
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || data?.blocked) {
        setOnboardError(data?.error || 'تعذر اعتماد التسجيل بموجب القانون الجزائري 18-05.');
        return;
      }

      if (onboardRole !== 'buyer') {
        const vendorId = `v-onb-${Date.now().toString().slice(-6)}`;
        const regRes = await fetch('/api/merchants/register-store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vendorId,
            storeName: onboardName.trim(),
            ownerName: onboardName.trim(),
            wilaya: onboardWilaya,
            phone: onboardPhone.trim(),
            specialty: onboardField.trim() || roleFieldFallback,
            merchantType: onboardRole,
          }),
        });
        const regData = await safeReadJsonBody<any>(regRes);
        if (!regRes.ok || !regData?.success) {
          setOnboardError(regData?.error || 'تم رفض تسجيل المتجر لمخالفة شروط المنصة.');
          return;
        }
        if (regData.merchantSessionToken) {
          setInMemoryMerchantSessionToken(regData.merchantSessionToken);
        }
        if (regData.summary) setAcquisitionSummary(regData.summary);
        if (regData.pulse) setLivePulses((prev) => [regData.pulse, ...prev].slice(0, 6));

        const profile: MerchantProfile = {
          id: vendorId,
          storeName: onboardName.trim(),
          ownerName: onboardName.trim(),
          phone: onboardPhone.trim(),
          whatsappPhone: `213${onboardPhone.replace(/\D/g, '').slice(-9)}`,
          wilaya: onboardWilaya,
          address: `السوق التجاري - ${onboardWilaya}`,
          legalType: onboardRole === 'artisan' ? 'artisan_card' : 'commercial_register',
          legalRegistrationNumber:
            onboardRole === 'artisan'
              ? `ART-DZ-${Date.now().toString().slice(-6)}`
              : `RC-DZ-${Date.now().toString().slice(-6)}`,
          taxNif: `NIF-${Date.now().toString().slice(-8)}`,
          bio: `${onboardField || roleFieldFallback}. موثق عبر بوابة التنمية الدائمة بالمنصة.`,
          establishedYear: new Date().getFullYear(),
          reputationScore: 98,
          averageRating: 5.0,
          totalReviewsCount: 1,
          completedOrdersCount: 0,
          cmComplianceRate: 100,
          verifiedAlgerianLaw: true,
          specialties: [onboardField.trim() || roleFieldFallback],
        };
        ALGERIAN_MERCHANT_PROFILES[vendorId] = profile;
        if (onAutoRegisterMerchant) {
          onAutoRegisterMerchant(profile);
        }
        try {
          const raw = localStorage.getItem('dz_registered_merchants');
          const list: MerchantProfile[] = raw ? JSON.parse(raw) : [];
          if (!list.some((m) => m.id === vendorId)) {
            list.push(profile);
            localStorage.setItem('dz_registered_merchants', JSON.stringify(list));
          }
        } catch {
          // ignore storage errors
        }
        const roleSuccessLabel =
          onboardRole === 'workshop'
            ? 'ورشتك'
            : onboardRole === 'artisan'
              ? 'مشغلك الحرفي'
              : 'متجرك';
        setOnboardSuccessData({
          ...(data || {}),
          registeredVendorId: vendorId,
          passportCode: data?.passportCode || `DZ-STORE-${vendorId.toUpperCase()}`,
          explanation: `تم تفعيل ${roleSuccessLabel} "${onboardName.trim()}" وإدراجه في دليل المنصة بنجاح مع 0% عمولة انطلاقة وحماية قانونية كاملة.`,
        });
      } else {
        // Also post an open buyer demand notice so registered merchants see the new buyer immediately
        const buyerRfqRes = await fetch('/api/buyers/live-requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            buyerName: onboardName.trim(),
            wilaya: onboardWilaya,
            clothingType: onboardField.includes('أطفال') ? 'أطفال' : onboardField.includes('نسائ') ? 'نساء' : 'رجال',
            saleType: onboardField.includes('جملة') ? 'wholesale' : 'retail',
            quantityNeeded: 10,
            targetBudgetDZD: 35000,
            description: `مشتري مسجل حديثاً يبحث عن: ${onboardField.trim() || 'ألبسة جزائرية بمقاسات بالسنتيمتر cm'}`,
          }),
        });
        const buyerRfqData = await safeReadJsonBody<any>(buyerRfqRes);
        if (buyerRfqData?.success && buyerRfqData.buyerRequest) {
          setRequests((prev) => [buyerRfqData.buyerRequest, ...prev]);
          if (buyerRfqData.summary) setAcquisitionSummary(buyerRfqData.summary);
          if (buyerRfqData.pulse) setLivePulses((prev) => [buyerRfqData.pulse, ...prev].slice(0, 6));
        }
        setOnboardSuccessData(
          data || {
            success: true,
            category: 'مشتري جاد مرحب به',
            passportCode: `DZ-BUYER-${Date.now().toString().slice(-6)}`,
            explanation: 'تم تفعيل حساب المشتري وربطه بأقرب ورشات ومتاجر الولاية بنجاح.',
          }
        );
      }
    } catch (err) {
      console.error('Onboard error', err);
      setOnboardError('تعذر الاتصال بالخادم لإتمام التسجيل.');
    } finally {
      setIsOnboarding(false);
    }
  };

  // Offer submission modal state
  const [selectedRequestForOffer, setSelectedRequestForOffer] = useState<BuyerRequest | null>(null);
  const [offerMerchantName, setOfferMerchantName] = useState<string>('ورشة الأصالة للألبسة (معتمدة)');
  const [offerPrice, setOfferPrice] = useState<number>(45000);
  const [offerNote, setOfferNote] = useState<string>('متوفر تسليم فوري خلال 48 ساعة مع خامة قطن 100% ومعاينة بالسنتيمتر');
  const [isSubmittingOffer, setIsSubmittingOffer] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [offerSuccessToast, setOfferSuccessToast] = useState<string | null>(null);

  const handleSubmitOfferToBuyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequestForOffer) return;
    setIsSubmittingOffer(true);
    setOfferError(null);

    try {
      const res = await fetch(`/api/buyers/live-requests/${encodeURIComponent(selectedRequestForOffer.id)}/offer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantName: offerMerchantName.trim() || 'متجر ملابس معتمد بالمنصة',
          priceDZD: Number(offerPrice),
          note: offerNote.trim(),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setOfferError(data?.error || 'تعذر إرسال عرض السعر.');
        return;
      }

      if (data.buyerRequest) {
        setRequests((prev) => prev.map((r) => (r.id === data.buyerRequest.id ? data.buyerRequest : r)));
      }
      if (data.summary) setAcquisitionSummary(data.summary);
      if (data.pulse) setLivePulses((prev) => [data.pulse, ...prev].slice(0, 6));

      setOfferSuccessToast(`تم تقديم عرض سعرك (${Number(offerPrice).toLocaleString('ar-DZ')} د.ج) بنجاح لـ ${maskPersonalOwnerName(selectedRequestForOffer.buyerName)}!`);
      setSelectedRequestForOffer(null);
      setTimeout(() => setOfferSuccessToast(null), 4000);
    } catch {
      setOfferError('تعذر الاتصال بالخادم لإرسال العرض.');
    } finally {
      setIsSubmittingOffer(false);
    }
  };

  // Trigger AI Scout for Merchants & Customers
  const handleRunAiScout = async () => {
    setIsScouting(true);
    setScoutStage(`جاري مسح الأنشطة التجارية في ${selectedHub}...`);

    try {
      setTimeout(() => {
        setScoutStage('تحليل حجم التداول وحساب فائدة المنصة بنموذج Gemini 4 Hydrogen...');
      }, 700);

      const res = await fetch('/api/ai-scout-merchants-customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hub: selectedHub,
          category: selectedScoutCategory,
          targetRole: selectedTargetRole,
          customGoal
        })
      });

      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.scoutResult) {
        setScoutResult(data.scoutResult);
      }
    } catch (err) {
      console.error('AI Scout failed:', err);
    } finally {
      setIsScouting(false);
      setScoutStage('');
    }
  };

  // Submit new request (persisted on server with Law 18-05 gating)
  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBuyerName || !newDescription) return;
    setIsSubmittingRequest(true);
    setRfqError(null);

    try {
      const res = await fetch('/api/buyers/live-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerName: newBuyerName.trim(),
          wilaya: newWilaya,
          clothingType: newClothingType,
          saleType: newSaleType,
          quantityNeeded: Number(newQuantity),
          targetBudgetDZD: Number(newBudget),
          description: newDescription.trim(),
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setRfqError(data?.error || 'تعذر نشر طلب الشراء. تأكد من موافقة المواصفات للقانون 18-05.');
        return;
      }

      if (data.buyerRequest) {
        setRequests((prev) => [data.buyerRequest, ...prev.filter((r) => r.id !== data.buyerRequest.id)]);
      }
      if (data.summary) setAcquisitionSummary(data.summary);
      if (data.pulse) setLivePulses((prev) => [data.pulse, ...prev].slice(0, 6));

      setNewBuyerName('');
      setNewDescription('');
      setShowAddRequestModal(false);
      setActiveSubTab('requests');
      setOfferSuccessToast(`تم نشر طلب الشراء ومطابقته تلقائياً مع أقرب المتاجر!`);
      setTimeout(() => setOfferSuccessToast(null), 4000);
    } catch {
      setRfqError('تعذر الاتصال بالخادم لنشر طلب الشراء.');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  // Send Invitation via Mailto or connected email
  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;

    const subject = encodeURIComponent(
      inviteRole === 'vendor'
        ? 'دعوة خاصة لانضمام ورشتكم/متجركم إلى الأناقة (0% عمولة انطلاقة)'
        : 'دعوة للانضمام إلى منصة الأناقة لتنسيق مشتريات الأزياء بأسعار الجملة والتجزئة'
    );

    const body = encodeURIComponent(
      inviteRole === 'vendor'
        ? `السلام عليكم ورحمة الله،\n\nيسرنا دعوتكم للانضمام إلى "الأناقة"، المنصة الرقمية المخصصة للربط المباشر بين بائعي ومشتري الأزياء والملابس (رجال، نساء، أولاد) داخل 58 ولاية جزائرية.\n\nمميزات خاصة لورشتكم/متجركم:\n1. عرض انطلاقة استثنائي: 0% عمولة على أول 5 مبيعات.\n2. بيع بالجملة والتجزئة مباشرة دون وسطاء ميدانيين.\n3. أطر علمية دقيقة (قياسات بالسنتيمتر ومحاضر معاينة ثنائية) تحميكم من النزاعات ومشاكل الرفض.\n4. عمولة ربط شفافة بالدينار الجزائري منصبة قانوناً (1% إلى 1.5% للجملة و 3% للتجزئة مع احتفاظ التاجر بـ 97% إلى 99% صافي).\n\nرابط المنصة للانضمام المباشر:\n${liveOrigin}\n\nمع فائق الاحترام والتقدير،\nإدارة الأناقة\ndirection@souq-alanaqadz.com`
        : `السلام عليكم،\n\nندعوكم لتجربة "الأناقة"، المنصة المتخصصة في ربطكم مباشرة مع أكبر مصانع وورشات وتجار الملابس في الجزائر (العلمة، وهران، العاصمة، سطيف، قسنطينة).\n\n- أسعار حقيقية بالجملة والتجزئة بالدينار الجزائري.\n- مطابقة دقيقة للمقاسات بالسنتيمتر ومعاينة مباشرة قبل القبول.\n\nرابط المنصة:\n${liveOrigin}`
    );

    const inviteText = `إلى: ${inviteEmail}\nالموضوع: ${decodeURIComponent(subject)}\n\n${decodeURIComponent(body)}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteText).catch(() => {});
    }
    setInviteStatus(`تم تجهيز ونسخ نص الدعوة الرسمي بنجاح للبريد: ${inviteEmail}`);
    setInviteEmail('');
    setTimeout(() => setInviteStatus(null), 4000);
  };

  const vendorInviteWhatsapp = `السلام عليكم خاوتنا أصحاب الورشات ومحلات الألبسة في الجزائر 🇩🇿👕👗
ندعوكم للتسجيل في "الأناقة"، منصة الربط المباشر بين البائعين والمشترين عبر 58 ولاية:
✅ عرض انطلاقة: 0% عمولة على أول 5 طلبيات لمتاجرك!
✅ بيع بالجملة (كراتين وسيريات) والتجزئة بالدينار الجزائري (DZD).
✅ حماية كاملة من النزاعات العشوائية بفضل أطر التنسيق العلمي وجدول المقاسات بالسنتيمتر.
✅ عمولة منصبة قانوناً: 1% إلى 1.5% للجملة و 3% للتجزئة (أرباحكم 97% إلى 99% صافية).
✅ المنصة وسيط محايد بدون أي تعقيد.
سجل متجرك الآن مجاناً:
${liveOrigin}`;

  const buyerInviteWhatsapp = `سلام خاوتي! 👋🛍️
إذا راكم تحوسوا على ملابس شابة ومضمونة (رجال، نساء، أطفال) بالكرتون بسعر الجملة أو بالحبة بالتجزئة مباشرة من الورشات والمستوردين في الجزائر:
ادخلوا لـ "الأناقة":
- أسعار واضحة بالدينار (DZD) بدون سماسرة.
- قياسات حقيقية بالسنتيمتر ومحضر معاينة عند الاستلام.
- تغطية لجميع الـ 58 ولاية.
الرابط المباشر للتسوق والطلب:
${liveOrigin}`;

  const facebookGroupPost = `📣 إعلان لأصحاب محلات الألبسة وورشات الخياطة في الجزائر (58 ولاية) 🇩🇿
هل تبحث عن تسويق سلعتك وتصريف حزم الجملة والتجزئة بدون سماسرة وبدون مشاكل القياسات؟
منصة "الأناقة" تفتح أبوابها للبائعين المستقلين:
🔹 عمولة ربط الجملة 1% إلى 1.5% فقط، والتجزئة 3% (والتاجر يحتفظ بـ 97% إلى 99% صافي).
🔹 اعتماد جداول قياس بالسنتيمتر ومحضر معاينة رسمي موحد يحمي حق البائع والمشتري.
🔹 المنصة وسيط تقني منسق بالدينار الجزائري.
🔹 زبائن ومحلات تجارية من كل الولايات يبحثون عن سلعكم الآن.
للإنضمام وعرض منتجاتك مباشرة:
${liveOrigin}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Editorial Header */}
      <div className="border-b border-stone-200 pb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>محرك الاستقطاب الذكي وحساب أرباح وفائدة المنصة</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              مركز تنشيط المنصة وجلب التجار والزبائن بالذكاء الاصطناعي
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-3xl leading-relaxed">
              محرك استراتيجي ذكي يبحث عن ورشات الخياطة ومصانع الألبسة الجزائرية ومحلات التجزئة، ويولد عروضاً مخصصة لجلبهم إلى المنصة، 
              مع <strong className="text-stone-950">حساب حجم المبيعات الصافية للتاجر (98.5%) وتوليد عروض الشراء المباشرة</strong> طبقاً للقانون 18-05:
            </p>

            {/* Confidential Trade Policy Badge */}
            <div className="inline-flex items-center gap-2 bg-stone-100 border border-stone-200 px-3 py-1 rounded-lg text-xs font-mono text-stone-700">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>الامتثال للقانون 18-05:</span>
              <strong className="text-stone-950 font-bold">أرباح وحسابات المنصة محجوبة بسرية تامة عن الزوار والعموم</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRefreshPlatformAndAcquire}
              disabled={isRefreshingPlatform}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl text-xs font-black transition-colors shadow-sm disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshingPlatform ? 'animate-spin' : ''}`} />
              <span>{isRefreshingPlatform ? 'جارٍ التحديث والمطابقة...' : 'تحديث المنصة ومطابقة التجار والمشترين'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOnboardSuccessData(null);
                setOnboardError(null);
                setShowQuickOnboardModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-colors shadow-sm"
            >
              <UserPlus className="w-4 h-4 text-amber-300" />
              <span>تسجيل تاجر أو مشتري</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRfqError(null);
                setShowAddRequestModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors shadow-sm"
            >
              <Megaphone className="w-4 h-4 text-amber-400" />
              <span>نشر طلب شراء (مشتري)</span>
            </button>
          </div>
        </div>

        {/* Live Acquisition KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
          <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-stone-500 block">المتاجر المسجلة الموثقة</span>
            <span className="text-xl font-black text-stone-950 tabular-nums mt-1 block">
              {acquisitionSummary.verifiedStoresCount.toLocaleString('ar-DZ')} متجر
            </span>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-stone-500 block">طلبات الشراء الحية (RFQ)</span>
            <span className="text-xl font-black text-amber-700 tabular-nums mt-1 block">
              {acquisitionSummary.totalActiveRequests.toLocaleString('ar-DZ')} طلب نشط
            </span>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-stone-500 block">قيمة طلب المشترين المباشر</span>
            <span className="text-xl font-black text-emerald-700 tabular-nums mt-1 block">
              {acquisitionSummary.totalDemandDZD.toLocaleString('ar-DZ')} د.ج
            </span>
          </div>
          <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-bold text-stone-500 block">عروض التجار المقدمة</span>
            <span className="text-xl font-black text-stone-900 tabular-nums mt-1 block">
              {acquisitionSummary.totalOffersSubmitted.toLocaleString('ar-DZ')} عرض سعر
            </span>
          </div>
        </div>

        {platformRefreshFeedback && (
          <div className="mt-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{platformRefreshFeedback}</span>
          </div>
        )}

        <div className="mt-6">
          <PlatformLinkAndAcquisitionCard
            compactHeader
            onOpenAutoRegisterMerchant={() => {
              setOnboardSuccessData(null);
              setOnboardError(null);
              setShowQuickOnboardModal(true);
            }}
            onOpenBuyerCatalogWholesale={() => setActiveSubTab('requests')}
          />
        </div>

        {/* Sub-tab navigation */}
        <div className="flex items-center gap-2 mt-8 overflow-x-auto pb-2 scrollbar-none border-b border-stone-200 text-xs font-bold">
          <button
            onClick={() => setActiveSubTab('perpetual-growth')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-all whitespace-nowrap cursor-pointer ${
              activeSubTab === 'perpetual-growth'
                ? 'bg-emerald-800 text-white font-black shadow-sm'
                : 'text-emerald-950 hover:text-stone-950 hover:bg-emerald-50 font-bold'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-amber-300" />
            <span>التنمية الدائمة (تجار · ورشات · حرفيون · شركاء + AI وروبوتات)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('google-scout')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-all whitespace-nowrap ${
              activeSubTab === 'google-scout'
                ? 'bg-blue-600 text-white font-black shadow-sm'
                : 'text-blue-900 hover:text-stone-950 hover:bg-blue-50 font-bold'
            }`}
          >
            <Globe className="w-4 h-4 text-amber-300" />
            <span>محرك شريك ڨوڨل (جلب التجار وقبول أوتوماتيك)</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-400 text-stone-950 font-black">
              Google Partner 🇩🇿
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('direct-optimizer')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-all whitespace-nowrap ${
              activeSubTab === 'direct-optimizer'
                ? 'bg-emerald-700 text-white font-black shadow-sm'
                : 'text-emerald-900 hover:text-stone-950 hover:bg-emerald-50 font-bold'
            }`}
          >
            <GitCompareArrows className="w-4 h-4" />
            <span>محسّن الربط المباشر للمتاجر (DirectConnectionOptimizer)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('ai-scout')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-all whitespace-nowrap ${
              activeSubTab === 'ai-scout'
                ? 'bg-amber-400 text-stone-950 font-black shadow-sm'
                : 'text-amber-900 hover:text-stone-950 hover:bg-amber-50 font-bold'
            }`}
          >
            <Sparkles className="w-4 h-4 text-stone-950" />
            <span>المستكشف الذكي: البحث عن التجار والزبائن وحساب الأرباح</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-stone-950 text-amber-300 font-mono font-bold">
              Gemini 4 Hydrogen
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('vendors')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-colors whitespace-nowrap ${
              activeSubTab === 'vendors'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>استقطاب التجار والورشات (0% عمولة انطلاقة)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('requests')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-colors whitespace-nowrap ${
              activeSubTab === 'requests'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>سبورة طلبات المشترين والمحلات ({requests.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('buyers')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-colors whitespace-nowrap ${
              activeSubTab === 'buyers'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>تنشيط المشترين والشراء التشاركي</span>
          </button>

          <button
            onClick={() => setActiveSubTab('marketing')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl transition-colors whitespace-nowrap ${
              activeSubTab === 'marketing'
                ? 'bg-stone-900 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>حقيبة الترويج لشبكات التواصل (DZ)</span>
          </button>
        </div>
      </div>

      {/* Live Market Activity Ticker */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between gap-4 mb-3 pb-2.5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-bold text-stone-900">نبض التفاعل الحي عبر الـ 58 ولاية (Live Pulse)</span>
          </div>
          <span className="text-[11px] text-stone-500 font-medium">تحديث تلقائي مستمر للنشاط التجاري المباشر</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {livePulses.slice(0, 4).map((pulse, idx) => (
            <div key={pulse.id || idx} className="bg-stone-50 border border-stone-200/80 rounded-lg p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${pulse.tagColor}`}>
                  {pulse.tag}
                </span>
                <span className="text-[10px] text-stone-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-stone-400" />
                  {pulse.time}
                </span>
              </div>
              <p className="text-stone-800 font-medium leading-relaxed text-[11px] line-clamp-2">
                {pulse.text}
              </p>
              <div className="text-[10px] text-stone-600 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-amber-700" />
                <span>{pulse.wilaya}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Merchant Sales vs Platform Average (Recharts) */}
      <GrowthWeeklyMerchantVsPlatformChart
        orders={orders}
        products={products}
        currency={currency}
        onOpenDedicatedStore={onOpenDedicatedStore}
      />

      {/* Toast Notification for Google Sync & Auto-Approval */}
      {googleSyncToast && (
        <div className="fixed bottom-6 left-6 z-50 p-4 bg-stone-900 text-white rounded-2xl shadow-2xl border-2 border-amber-400 text-xs flex items-center gap-3 animate-bounce max-w-md">
          <Zap className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="font-bold leading-relaxed">{googleSyncToast}</span>
        </div>
      )}

      {/* SUB-TAB: PERPETUAL GROWTH & AI/BOT CONTINUOUS ERROR REVIEW */}
      {activeSubTab === 'perpetual-growth' && (
        <GrowthPerpetualAiBotHub
          onQuickRegisterRole={(role) => {
            setOnboardSuccessData(null);
            setOnboardError(null);
            setOnboardRole(role);
            if (role === 'workshop') {
              setOnboardField('ورشة خياطة وتفصيل ملابس بالجملة والتجزئة');
            } else if (role === 'artisan') {
              setOnboardField('أزياء تقليدية جزائرية (كاراكو، قفطان، قندورة)');
            } else if (role === 'buyer') {
              setOnboardField('شراء ملابس جملة وتجزئة للمحلات');
            } else {
              setOnboardField('ألبسة رجالية ونسائية وأطفال بالجملة والتجزئة');
            }
            setShowQuickOnboardModal(true);
          }}
          onQuickAddBuyerRequest={() => {
            setRfqError(null);
            setShowAddRequestModal(true);
          }}
          onOpenDedicatedStore={onOpenDedicatedStore}
          onExternalSync={(payload) => {
            if (payload.summary) setAcquisitionSummary(payload.summary);
            if (Array.isArray(payload.buyerRequests)) setRequests(payload.buyerRequests);
            if (Array.isArray(payload.pulses) && payload.pulses.length > 0) setLivePulses(payload.pulses);
          }}
        />
      )}

      {/* SUB-TAB: DIRECT CONNECTION OPTIMIZER */}
      {activeSubTab === 'direct-optimizer' && (
        <DirectConnectionOptimizer
          orders={orders}
          products={products}
          currency={currency}
          onOpenDedicatedStore={onOpenDedicatedStore}
          onSelectProduct={onSelectProduct}
          onAddToCart={onAddToCart}
        />
      )}

      {/* SUB-TAB: GOOGLE PARTNER GARMENT SCOUT (محرك شريك ڨوڨل لاستقطاب الورشات والتجار وقبولهم أوتوماتيكياً) */}
      {activeSubTab === 'google-scout' && (
        <div className="space-y-8 animate-fade-in text-right">
          
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-950 via-stone-900 to-stone-950 text-white rounded-3xl p-6 sm:p-8 border border-blue-500/30 shadow-xl space-y-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-stone-800">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-black shadow-xs">
                  <Globe className="w-4 h-4 text-amber-300" />
                  <span>محرك شريك ڨوڨل الرسمي (Google Partner Clothing Scout)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  محرك شريك ڨوڨل لجلب تجار وورشات الملابس الجزائرية والقبول الأوتوماتيكي ⚡
                </h2>
                <p className="text-xs text-stone-300 max-w-3xl leading-relaxed">
                  ربط مباشر عبر تقنيات Google Search و Google Maps Places API لمسح أكبر ورشات الخياطة ومصانع الألبسة وتجار الجملة في الـ 58 ولاية، 
                  مع <strong className="text-amber-300">ميزة القبول والتسجيل الأوتوماتيكي الفوري بدون أي تدخل بشري من الإدارة</strong> ودعوة واتساب فورية بالدارجة الجزائرية.
                </p>
              </div>

              <div className="p-4 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 shrink-0 text-center space-y-1">
                <span className="text-[11px] text-stone-400 block">إجمالي الورشات المكتشفة:</span>
                <span className="text-2xl font-black text-amber-400 tabular-nums">1,480+</span>
                <span className="text-[10px] text-emerald-400 block font-bold">جاهزة للقبول الفوري 🇩🇿</span>
              </div>
            </div>

            {/* Search Filters Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
              <div className="sm:col-span-6">
                <label className="block text-stone-300 font-bold mb-1.5 flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-blue-400" />
                  <span>بحث باسم الورشة، المحل، أو نوع الملابس:</span>
                </label>
                <input
                  type="text"
                  value={googleSearchQuery}
                  onChange={(e) => setGoogleSearchQuery(e.target.value)}
                  placeholder="ابحث عن: قمصان رجالي، فساتين، قنادر، جينز، سيريات جملة، كاراكو..."
                  className="w-full px-4 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-xs placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-blue-400"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-stone-300 font-bold mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>الولاية (58 ولاية):</span>
                </label>
                <select
                  value={googleSelectedWilaya}
                  onChange={(e) => setGoogleSelectedWilaya(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
                >
                  <option value="all">كافة الـ 58 ولاية جزائرية</option>
                  <option value="04">04 - أم البواقي (عين فكرون)</option>
                  <option value="19">19 - سطيف (سوق العلمة)</option>
                  <option value="31">31 - وهران (المدينة الجديدة)</option>
                  <option value="16">16 - الجزائر العاصمة (باب الواد)</option>
                  <option value="09">09 - البليدة (بوفاريك وبوعرفة)</option>
                  <option value="25">25 - قسنطينة (سيرتا)</option>
                  <option value="13">13 - تلمسان</option>
                  <option value="34">34 - برج بوعريريج</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-stone-300 font-bold mb-1.5 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-emerald-400" />
                  <span>الفئة المستهدفة:</span>
                </label>
                <select
                  value={googleSelectedCategory}
                  onChange={(e) => setGoogleSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
                >
                  <option value="all">جميع التخصصات</option>
                  <option value="men">ألبسة رجالية وبدلات كلاسيك</option>
                  <option value="women">فساتين وقنادر وعبايات</option>
                  <option value="kids">ألبسة أطفال ومواليد</option>
                  <option value="wholesale">سيريات وكراتين بالجملة</option>
                </select>
              </div>
            </div>

            {/* Quick Filter Buttons by Algerian Textile Hubs */}
            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-stone-800 text-[11px]">
              <span className="text-stone-400 font-bold">أقطاب النسيج الكبرى:</span>
              <button
                type="button"
                onClick={() => { setGoogleSearchQuery('عين فكرون'); setGoogleSelectedWilaya('all'); }}
                className="px-2.5 py-1 rounded-lg bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-700/50 font-semibold"
              >
                عين فكرون (عاصمة الملابس)
              </button>
              <button
                type="button"
                onClick={() => { setGoogleSearchQuery('سوق دبي'); setGoogleSelectedWilaya('all'); }}
                className="px-2.5 py-1 rounded-lg bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-700/50 font-semibold"
              >
                العلمة - سطيف (سوق دبي)
              </button>
              <button
                type="button"
                onClick={() => { setGoogleSearchQuery('المدينة الجديدة'); setGoogleSelectedWilaya('all'); }}
                className="px-2.5 py-1 rounded-lg bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-700/50 font-semibold"
              >
                وهران (المدينة الجديدة)
              </button>
              <button
                type="button"
                onClick={() => { setGoogleSearchQuery('باب الواد'); setGoogleSelectedWilaya('all'); }}
                className="px-2.5 py-1 rounded-lg bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-700/50 font-semibold"
              >
                الجزائر العاصمة (باب الواد)
              </button>
              <button
                type="button"
                onClick={() => { setGoogleSearchQuery('بوفاريك'); setGoogleSelectedWilaya('all'); }}
                className="px-2.5 py-1 rounded-lg bg-blue-900/60 hover:bg-blue-800 text-blue-200 border border-blue-700/50 font-semibold"
              >
                البليدة (بوفاريك)
              </button>
              <button
                type="button"
                onClick={() => { setGoogleSearchQuery(''); setGoogleSelectedWilaya('all'); setGoogleSelectedCategory('all'); }}
                className="px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 font-semibold text-[10px]"
              >
                إعادة ضبط ↺
              </button>
            </div>
          </div>

          {/* Results Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200 text-xs font-bold text-stone-700">
              <div className="flex items-center gap-2">
                <span>نتائج محرك شريك ڨوڨل المباشرة:</span>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 font-mono">
                  {googleMerchants.filter(m => {
                    const matchQ = !googleSearchQuery || m.name.includes(googleSearchQuery) || m.specialty.includes(googleSearchQuery) || m.hubMarket.includes(googleSearchQuery);
                    const matchW = googleSelectedWilaya === 'all' || m.wilaya.startsWith(googleSelectedWilaya);
                    return matchQ && matchW;
                  }).length} ورشة ومتجر
                </span>
              </div>
              <span className="text-[11px] text-emerald-800 font-semibold">
                ⚡ القبول يتم أوتوماتيكياً فوراً بدون أي انتظار
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {googleMerchants
                .filter(m => {
                  const matchQ = !googleSearchQuery || m.name.includes(googleSearchQuery) || m.specialty.includes(googleSearchQuery) || m.hubMarket.includes(googleSearchQuery);
                  const matchW = googleSelectedWilaya === 'all' || m.wilaya.startsWith(googleSelectedWilaya);
                  return matchQ && matchW;
                })
                .map((mer) => {
                  const isAutoApproved = autoApprovedIds[mer.id];
                  const cleanPhone = mer.phone.replace(/\s+/g, '');
                  const waPitch = `السلام عليكم ورحمة الله، ${mer.manager} صاحب "${mer.name}" 🇩🇿
ندعو ورشتكم الموقرة للانضمام الفوري إلى "الأناقة":
- تفعيل أوتوماتيكي فوري لمتجركم في 30 ثانية بدون أي انتظار.
- عرض انطلاقة ترحيبي: 0% عمولة على أول مبيعاتك.
- عمولة 1.5% فقط لصفقات الجملة و 3% للتجزئة (تحتفظ بـ 98.5% من أرباحك).
- المعاينة الحضورية عند الاستلام مكفولة للزبون طبقا للقانون 18-05.
- رابط التسجيل الفوري المباشر:
${liveOrigin}`;

                  return (
                    <div
                      key={mer.id}
                      className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs hover:border-blue-400 hover:shadow-md transition-all space-y-4 text-right flex flex-col justify-between"
                    >
                      {/* Top Header */}
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-extrabold text-stone-950 text-sm">
                                {mer.name}
                              </h3>
                            </div>
                            <div className="text-[11px] text-stone-500 flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-stone-700">{mer.manager}</span>
                              <span>·</span>
                              <span className="flex items-center gap-1 text-stone-600">
                                <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>{mer.wilaya}</span>
                              </span>
                              <span>·</span>
                              <span className="text-stone-500">{mer.hubMarket}</span>
                            </div>
                          </div>

                          <div className="shrink-0 flex flex-col items-end gap-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-blue-50 text-blue-900 border border-blue-200">
                              <Globe className="w-3 h-3 text-blue-600" />
                              <span>Google {mer.googleRating} ★</span>
                            </span>
                            <span className="text-[10px] text-stone-400">
                              ({mer.googleReviews} تقييم)
                            </span>
                          </div>
                        </div>

                        {/* Specialty & Capacity */}
                        <div className="p-3 bg-stone-50 rounded-xl border border-stone-100 text-xs space-y-1.5">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-stone-500 font-medium">تخصص الألبسة:</span>
                            <span className="font-bold text-stone-900">{mer.specialty}</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-stone-500 font-medium">الطاقة الإنتاجية:</span>
                            <span className="font-black text-emerald-700 tabular-nums">{mer.monthlyCapacity}</span>
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-stone-500 font-medium">رقم الهاتف:</span>
                            <span className="font-mono font-bold text-stone-900" dir="ltr">{mer.phone}</span>
                          </div>
                        </div>

                        {/* Sample Commercial Offer */}
                        <p className="text-[11px] text-stone-600 bg-amber-50/60 p-2.5 rounded-lg border border-amber-200/60 leading-relaxed">
                          "{mer.sampleOffer}"
                        </p>
                      </div>

                      {/* Action Buttons: Instant Auto-Approve, WhatsApp Invite, Google Merchant XML */}
                      <div className="pt-3 border-t border-stone-100 space-y-2">
                        {/* Primary Instant Auto-Approval Button (قبول وتسجيل أوتوماتيكي بنقرة واحدة) */}
                        {isAutoApproved ? (
                          <div className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-950">
                            <div className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>تم القبول والتفعيل أوتوماتيكياً (المتجر نشط)</span>
                            </div>
                            {onOpenDedicatedStore && (
                              <button
                                type="button"
                                onClick={() => onOpenDedicatedStore(`v-gp-${mer.id.toLowerCase().replace(/[^a-z0-9]/g, '')}`)}
                                className="px-2.5 py-1 bg-emerald-700 text-white text-[10px] rounded-lg hover:bg-emerald-800 transition-colors"
                              >
                                عرض المتجر 🏬
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAutoApproveGoogleMerchant(mer)}
                            className="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                            title="قبول المتجر فورياً وتفعيله في المنصة بنسبة 100% بدون أي انتظار أو مراجعة يدوية"
                          >
                            <Zap className="w-4 h-4 text-stone-950" />
                            <span>قبول وتسجيل أوتوماتيكي فوري بنقرة واحدة ⚡</span>
                          </button>
                        )}

                        {/* Secondary Actions */}
                        <div className="flex items-center gap-2">
                          <a
                            href={`https://wa.me/${mer.whatsapp}?text=${encodeURIComponent(waPitch)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 py-2 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>دعوة واتساب 💬</span>
                          </a>

                          <a
                            href={`tel:${cleanPhone}`}
                            className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5 text-stone-600" />
                            <span>اتصال</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleCopyGoogleMerchantXml(mer)}
                            className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                            title="توليد خلاصة Google Shopping / Merchant XML Feed"
                          >
                            <Globe className="w-3.5 h-3.5 text-blue-600" />
                            <span>خلاصة ڨوڨل</span>
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
            </div>
          </div>

          {/* Bottom Callout about Platform Non-Liability and Law 18-05 */}
          <div className="p-4 bg-stone-100 rounded-2xl border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-stone-700">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
              <span className="text-[11px] leading-relaxed">
                <strong>ملاحظة قانونية إلزامية:</strong> محرك شريك ڨوڨل يسهل الربط والاستقطاب التجاري. المنصة معفاة قانوناً من أي ضرر بين البائع والمشتري طبقاً لميثاق المنصة الصارم غير القابل للتفاوض والقانون 18-05.
              </span>
            </div>
            {onOpenTermsModal && (
              <button
                type="button"
                onClick={onOpenTermsModal}
                className="px-3 py-1.5 bg-white text-stone-900 border border-stone-300 rounded-xl font-bold text-xs hover:bg-stone-50 whitespace-nowrap shrink-0"
              >
                الاطلاع على الميثاق ⚖️
              </button>
            )}
          </div>

        </div>
      )}

      {/* SUB-TAB 0: AI SCOUT & PLATFORM PROFIT ENGINE (المستكشف الذكي وحساب أرباح وفائدة المنصة) */}
      {activeSubTab === 'ai-scout' && (
        <div className="space-y-8 animate-fade-in">
          
          {/* Scout Launch & Config Card */}
          <div className="bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950 text-white rounded-2xl p-6 sm:p-8 border border-amber-600/30 shadow-xl space-y-6">
            
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-6 border-b border-stone-800">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black">
                  <Zap className="w-4 h-4" />
                  <span>محرك التنقيب التجاري المباشر (AI Commercial Scout)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                  البحث عن كبار التجار والزبائن وعرض المنصة عليهم مع حساب الفائدة المالية
                </h2>
                <p className="text-xs text-stone-300 max-w-2xl leading-relaxed">
                  يقوم الذكاء الاصطناعي بمسح الأقطاب التجارية الكبرى في الجزائر، وتوليد خطابات عرض تجارية مخصصة لكل تاجر، 
                  مع حساب العمولات الصافية بالدينار الجزائري التي ستدخل خزينة المنصة (المادة 6).
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunAiScout}
                disabled={isScouting}
                className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all shrink-0 disabled:bg-stone-700 disabled:text-stone-400"
              >
                {isScouting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-stone-950" />
                    <span>جارٍ التنقيب وحساب الفائدة...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>تشغيل البحث الذكي واستخراج التجار الآن</span>
                  </>
                )}
              </button>
            </div>

            {/* Filter & Target Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-stone-300 font-bold mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>القطب التجاري / الولاية المستهدفة:</span>
                </label>
                <select
                  value={selectedHub}
                  onChange={(e) => setSelectedHub(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-xs"
                >
                  {COMMERCIAL_HUBS.map((hub) => (
                    <option key={hub} value={hub}>{hub}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-stone-300 font-bold mb-1.5 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-amber-400" />
                  <span>تخصص الأزياء:</span>
                </label>
                <select
                  value={selectedScoutCategory}
                  onChange={(e) => setSelectedScoutCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-xs"
                >
                  <option value="all">كافة التخصصات (رجالي، نسائي، أطفال، تقليدي)</option>
                  <option value="men">ملابس رجالية وسيريات قمصان وبدلات كلاسيك</option>
                  <option value="women">فساتين، عبايات، كاراكو وقفطان عصري</option>
                  <option value="kids">ملابس أطفال وأولاد ومواليد بالجملة</option>
                </select>
              </div>

              <div>
                <label className="block text-stone-300 font-bold mb-1.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  <span>الفئة المستهدفة:</span>
                </label>
                <select
                  value={selectedTargetRole}
                  onChange={(e: any) => setSelectedTargetRole(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-xs"
                >
                  <option value="both">تجار ورشات خياطة + محلات مشترين معاً</option>
                  <option value="vendors">أصحاب مصانع وورشات خياطة فقط (Vendors)</option>
                  <option value="buyers">أصحاب محلات تجزئة ومشتري جملة فقط (Buyers)</option>
                </select>
              </div>
            </div>

            {/* Custom Intent Input */}
            <div className="text-xs space-y-1">
              <label className="text-stone-300 font-bold flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-amber-400" />
                <span>الهدف الاستراتيجي للفحص:</span>
              </label>
              <input
                type="text"
                value={customGoal}
                onChange={(e) => setCustomGoal(e.target.value)}
                placeholder="مثال: استقطاب ورشات خياطة البنطلونات والقمصان بالعلمة وسطيف..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-white text-xs placeholder:text-stone-500"
              />
            </div>

            {/* Status progress while scouting */}
            {isScouting && (
              <div className="p-3.5 bg-amber-950/60 border border-amber-500/50 rounded-xl flex items-center gap-3 animate-pulse text-xs">
                <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                <span className="text-amber-200">{scoutStage}</span>
              </div>
            )}
          </div>

          {/* FINANCIAL BENEFIT VAULT (لوحة حساب الأرباح المالية المباشرة للمنصة) */}
          {scoutResult && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-stone-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-emerald-50 rounded-xl text-emerald-700 border border-emerald-200">
                      <DollarSign className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-black text-stone-900">
                        حساب فائدة وأرباح المنصة المتوقعة من هذا الاستقطاب
                      </h3>
                      <p className="text-xs text-stone-500">
                        استناداً للمادة 6 المنصبة قانوناً: عمولة 1% إلى 1.5% لمبيعات الجملة، و 3% لمبيعات التجزئة (صافي دخل التاجر 97% - 99%)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs text-emerald-900 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>تصب مباشرة في خزينة المالك</span>
                </div>
              </div>

              {/* 3 Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Total Turnover */}
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-1">
                  <span className="text-xs text-stone-500 font-medium">رقم المعاملات الشهري المستهدف:</span>
                  <div className="text-2xl font-black text-stone-900 tabular-nums">
                    {scoutResult.totalProjectedTurnoverDZD.toLocaleString()} د.ج
                  </div>
                  <div className="text-[11px] text-stone-500">
                    حجم المبيعات المتداولة عبر الـ {scoutResult.prospectsFound} جهات
                  </div>
                </div>

                {/* Net Platform Profit */}
                <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/70 border border-emerald-300 rounded-xl p-4 space-y-1">
                  <span className="text-xs text-emerald-800 font-extrabold flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-emerald-700" />
                    <span>صافي فائدة وأرباح المنصة (DZD):</span>
                  </span>
                  <div className="text-2xl font-black text-emerald-900 tabular-nums">
                    +{scoutResult.totalProjectedPlatformProfitDZD.toLocaleString()} د.ج
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold">
                    عمولات ربط وتنسيق تقني مضمونة 100%
                  </div>
                </div>

                {/* Commission Breakdown */}
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-1.5 text-xs">
                  <span className="text-stone-500 font-medium block">توزيع عوائد العمولات:</span>
                  <div className="flex justify-between items-center text-stone-800">
                    <span>حصة عمولات الجملة (1.5%):</span>
                    <strong className="font-mono text-emerald-700">
                      {scoutResult.commissionBreakdown.wholesaleEstimatedProfitDZD.toLocaleString()} د.ج
                    </strong>
                  </div>
                  <div className="flex justify-between items-center text-stone-800 pt-1 border-t border-stone-200">
                    <span>حصة عمولات التجزئة (3%):</span>
                    <strong className="font-mono text-emerald-700">
                      {scoutResult.commissionBreakdown.retailEstimatedProfitDZD.toLocaleString()} د.ج
                    </strong>
                  </div>
                </div>

              </div>

              {/* Prospects Cards Grid (التجار والمشترون مع نصوص العرض بالذكاء الاصطناعي) */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-amber-700" />
                    <span>قائمة التجار والزبائن المقترحين مع خطابات العرض المخصصة (AI Pitch):</span>
                  </h4>
                  <span className="text-xs text-stone-500 font-mono">
                    {scoutResult.prospects.length} كيانات مستخرجة
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {scoutResult.prospects.map((prospect) => (
                    <div 
                      key={prospect.id} 
                      className="bg-stone-50 rounded-2xl p-5 border border-stone-200 space-y-4 shadow-xs hover:border-amber-400 transition-all"
                    >
                      {/* Prospect Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-sm text-stone-900">{prospect.businessName}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                              prospect.type === 'merchant_workshop'
                                ? 'bg-amber-50 text-amber-900 border-amber-200'
                                : 'bg-blue-50 text-blue-900 border-blue-200'
                            }`}>
                              {prospect.type === 'merchant_workshop' ? 'ورشة / مصنع خياطة' : 'مشتري / متجر تجزئة'}
                            </span>
                          </div>
                          <div className="text-xs text-stone-500 mt-1 flex items-center gap-2 flex-wrap">
                            <span>المسؤول: <strong className="text-stone-800">{prospect.contactPerson}</strong></span>
                            <span>·</span>
                            <span>{prospect.districtOrMarket}</span>
                            <span>·</span>
                            <span className="text-amber-800 font-bold">{prospect.wilaya}</span>
                          </div>
                        </div>

                        <span className="text-xs font-black text-emerald-800 bg-emerald-100/70 border border-emerald-300 px-2 py-1 rounded-lg shrink-0">
                          تطابق {prospect.matchScore}%
                        </span>
                      </div>

                      {/* Phone & Financial Contribution Strip */}
                      <div className="grid grid-cols-2 gap-2 text-[11px] bg-white p-3 rounded-xl border border-stone-200/80">
                        <div>
                          <span className="text-stone-400 block text-[10px]">الهاتف للتواصل:</span>
                          <span className="font-mono font-bold text-stone-900 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-stone-500" />
                            <span>{prospect.phone}</span>
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-400 block text-[10px]">فائدة المنصة المتوقعة:</span>
                          <span className="font-bold text-emerald-700 tabular-nums block mt-0.5">
                            +{prospect.projectedPlatformProfitDZD.toLocaleString()} د.ج / شهرياً
                          </span>
                        </div>
                      </div>

                      {/* AI Tailored Commercial Pitch */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-stone-700 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            <span>العرض التجاري المخصص (AI Pitch):</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(prospect.aiPersonalizedPitch, prospect.id)}
                            className="text-amber-800 hover:text-amber-900 font-bold flex items-center gap-1 text-[10px]"
                          >
                            {copiedId === prospect.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span className="text-emerald-700">تم النسخ!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>نسخ العرض</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="p-3 bg-white rounded-xl border border-stone-200 text-stone-700 text-xs leading-relaxed font-sans">
                          "{prospect.aiPersonalizedPitch}"
                        </div>
                      </div>

                      {/* Direct Outreach Action Buttons */}
                      <div className="flex items-center gap-2 pt-1 border-t border-stone-200">
                        <a
                          href={`https://wa.me/213${prospect.phone.replace(/[^0-9]/g, '').slice(-9)}?text=${encodeURIComponent(prospect.aiPersonalizedPitch)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>إرسال عبر WhatsApp</span>
                        </a>

                        <a
                          href={`tel:${prospect.phone}`}
                          className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 text-stone-600" />
                          <span>اتصال</span>
                        </a>
                      </div>

                    </div>
                  ))}
                </div>
              </div>

              {/* Strategic AI Growth Recommendations */}
              {scoutResult.aiGrowthStrategy && scoutResult.aiGrowthStrategy.length > 0 && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 sm:p-5 text-xs text-stone-800 space-y-2.5">
                  <h4 className="font-bold text-stone-950 flex items-center gap-2 text-sm">
                    <TrendingUp className="w-4 h-4 text-amber-700" />
                    <span>خطة التوسع التجاري الميداني المقترحة من الذكاء الاصطناعي:</span>
                  </h4>
                  <ul className="space-y-1.5 list-disc list-inside text-stone-700 leading-relaxed pr-1">
                    {scoutResult.aiGrowthStrategy.map((step, idx) => (
                      <li key={idx} className="font-medium">{step}</li>
                    ))}
                  </ul>
                </div>
              )}

            </div>
          )}

        </div>
      )}

      {/* SUB-TAB 1: Vendor Acquisition */}
      {activeSubTab === 'vendors' && (
        <div className="space-y-8 animate-fade-in">
          
          {/* Vendor Launch Offer Banner */}
          <div className="bg-stone-900 text-white rounded-2xl p-6 md:p-8 relative overflow-hidden shadow-lg border border-stone-800">
            <div className="absolute top-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
            
            <div className="relative z-10 max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-extrabold">
                <Gift className="w-3.5 h-3.5" />
                <span>عرض استقطاب التجار والورشات المحدود (0% عمولة)</span>
              </div>

              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                اعفِ التجار الجدد من أي عمولة لأول 5 طلبيات مسجلة!
              </h2>

              <p className="text-stone-300 text-sm leading-relaxed">
                أقوى حافز لجلب أصحاب المصانع، ورشات التفصيل (العاصمة، سطيف، تلمسان)، ومستوردي الجملة (العلمة وباب الزوار). يدخل التاجر ويجرب المنصة ويكتشف سلاسة التنسيق المباشر بدون أن يدفع أي دينار للمنصة، ثم تطبق عليه العمولة العادلة المنصبة قانوناً (1% إلى 1.5% جملة و 3% تجزئة) بعد أن يتحقق من جودة النتائج.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                <div className="bg-stone-800/80 border border-stone-700 rounded-xl p-3.5">
                  <div className="text-amber-400 font-extrabold text-lg">0 د.ج</div>
                  <div className="text-xs text-stone-300 mt-0.5">تكلفة التسجيل وعرض المنتجات</div>
                </div>
                <div className="bg-stone-800/80 border border-stone-700 rounded-xl p-3.5">
                  <div className="text-amber-400 font-extrabold text-lg">1% - 1.5% فقط</div>
                  <div className="text-xs text-stone-300 mt-0.5">عمولة الجملة المنصبة قانوناً (التجزئة 3%)</div>
                </div>
                <div className="bg-stone-800/80 border border-stone-700 rounded-xl p-3.5">
                  <div className="text-amber-400 font-extrabold text-lg">0 د.ج</div>
                  <div className="text-xs text-stone-300 mt-0.5">مسؤولية المنصة عن الأضرار (حياد تام)</div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Invite Sender (Email via connected account) */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2.5 mb-2">
              <Mail className="w-5 h-5 text-stone-800" />
              <h3 className="font-extrabold text-stone-900 text-base">إرسال دعوة انضمام رسمية عبر البريد الإلكتروني المعتمد</h3>
            </div>
            <p className="text-xs text-stone-600 mb-6 leading-relaxed">
              استخدم بريدك المعتمد (<span className="font-mono text-stone-900 font-bold">direction@souq-alanaqadz.com</span>) لمراسلة كبار الموردين والمحلات في الجزائر مباشرة مع نص دعوة احترافي بالدينار الجزائري.
            </p>

            <form onSubmit={handleSendInvite} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-stone-700">بريد التاجر أو المشتري المستهدف</label>
                <input
                  type="email"
                  required
                  placeholder="مثال: contact@atelier-fashion-dz.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700">نوع الدعوة</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full px-3 py-2.5 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
                >
                  <option value="vendor">دعوة بائع مستقل (0% عمولة انطلاقة)</option>
                  <option value="buyer">دعوة مشتري / صاحب محل تجاري</option>
                </select>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                >
                  <Mail className="w-4 h-4 text-amber-400" />
                  <span>توليد وإرسال الدعوة</span>
                </button>
              </div>
            </form>

            {inviteStatus && (
              <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{inviteStatus}</span>
              </div>
            )}
          </div>

          {/* Quick WhatsApp / Viber Message Template for Algerian Sellers */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-stone-900 text-base">رسالة WhatsApp / Viber سريعة لدعوة ورشات وتجار الجزائر</h3>
              </div>
              <button
                onClick={() => handleCopy(vendorInviteWhatsapp, 'whatsapp-vendor')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
              >
                {copiedId === 'whatsapp-vendor' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>تم النسخ!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الرسالة</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              انسخ هذه الرسالة وأرسلها مباشرة في مجموعات تليغرام وفيسبوك وواتساب الخاصة بتجار الألبسة (مثل تجار العلمة، عين فكرون، سطيف، القبة، وهران).
            </p>

            <div className="p-4 bg-stone-50 border border-stone-200 rounded-lg font-mono text-xs text-stone-700 whitespace-pre-wrap leading-relaxed">
              {vendorInviteWhatsapp}
            </div>
          </div>

        </div>
      )}

      {/* SUB-TAB 2: Buyer Requests Board (RFQ) */}
      {activeSubTab === 'requests' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-amber-50/60 border border-amber-200 rounded-xl p-5">
            <div>
              <h3 className="font-extrabold text-stone-900 text-base">سبورة طلبات الشراء المفتوحة (Reverse Marketplace)</h3>
              <p className="text-xs text-stone-600 mt-0.5">
                المشترون والمحلات يطرحون احتياجاتهم، والتجار المستقلون يقدمون عروضهم المباشرة بالسنتيمتر والدينار الجزائري.
              </p>
            </div>
            <button
              onClick={() => setShowAddRequestModal(true)}
              className="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-bold hover:bg-stone-800 transition-colors shrink-0 shadow-sm"
            >
              + إضافة طلب شراء
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests.map((req) => (
              <div key={req.id} className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-stone-900">{maskPersonalOwnerName(req.buyerName)}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        req.saleType === 'wholesale' ? 'bg-amber-100 text-amber-900' : 'bg-stone-100 text-stone-800'
                      }`}>
                        {req.saleType === 'wholesale' ? 'طلب جملة' : 'طلب تجزئة'}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-stone-400" />
                      <span>{req.wilaya}</span>
                      <span>·</span>
                      <span>الفئة: {req.clothingType}</span>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-stone-400">{req.createdAt}</span>
                </div>

                <p className="text-xs text-stone-700 leading-relaxed bg-stone-50 p-3 rounded-lg border border-stone-100">
                  {req.description}
                </p>

                {req.matchedStores && req.matchedStores.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-stone-600">
                    <span className="font-bold text-stone-800">متاجر متطابقة:</span>
                    {req.matchedStores.slice(0, 2).map((ms) => (
                      <button
                        key={ms.vendorId}
                        type="button"
                        onClick={() => onOpenDedicatedStore && onOpenDedicatedStore(ms.vendorId)}
                        className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold hover:bg-emerald-100 transition-colors"
                      >
                        {ms.storeName}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-100">
                  <div className="space-x-3 space-x-reverse">
                    <span className="text-stone-500">الكمية: <strong className="text-stone-800 tabular-nums">{req.quantityNeeded}</strong></span>
                    <span className="text-stone-300">|</span>
                    <span className="text-stone-500">الميزانية: <strong className="text-stone-900 tabular-nums">{req.targetBudgetDZD.toLocaleString()} د.ج</strong></span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-emerald-700 font-bold text-[11px] tabular-nums">
                      <Check className="w-3.5 h-3.5" />
                      <span>{req.offersCount} عروض مقدمة</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setOfferError(null);
                        setOfferPrice(Math.max(1000, Math.round(req.targetBudgetDZD * 0.95)));
                        setSelectedRequestForOffer(req);
                      }}
                      className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold rounded-lg text-[10px] transition-colors shadow-2xs"
                    >
                      تقديم عرض سعر فوري
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* SUB-TAB 3: Buyer Activation & Co-op Purchasing */}
      {activeSubTab === 'buyers' && (
        <div className="space-y-8 animate-fade-in">
          
          <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-amber-700" />
                <h3 className="font-extrabold text-stone-900 text-base">رسالة دعوة للمشترين والزبائن (واتساب وفيسبوك)</h3>
              </div>
              <button
                onClick={() => handleCopy(buyerInviteWhatsapp, 'whatsapp-buyer')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors"
              >
                {copiedId === 'whatsapp-buyer' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>تم النسخ!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ الرسالة</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-4 bg-stone-50 border border-stone-200 rounded-lg font-mono text-xs text-stone-700 whitespace-pre-wrap leading-relaxed">
              {buyerInviteWhatsapp}
            </div>
          </div>

        </div>
      )}

      {/* SUB-TAB 4: Viral Facebook Marketing & Algerian Groups Hub */}
      {activeSubTab === 'marketing' && (
        <div className="space-y-8 animate-fade-in">
          
          {/* Top Banner */}
          <div className="bg-gradient-to-r from-blue-950 via-stone-900 to-blue-900 text-white rounded-2xl p-6 sm:p-8 border border-blue-800 shadow-md">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500 text-white text-xs font-black">
                  <Share2 className="w-4 h-4" />
                  <span>محرك النشر الفيروسي لمجموعات فيسبوك الجزائرية (FB Groups Kit)</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  استقطاب مئات التجار والزبائن يومياً عبر أكبر مجموعات فيسبوك في الـ 58 ولاية
                </h2>
                <p className="text-stone-300 text-xs max-w-2xl leading-relaxed">
                  أكثر من 85% من صفقات الملابس بالجملة والتجزئة في الجزائر تُعقد داخل مجموعات فيسبوك (العلمة، عين فكرون، وهران، العاصمة). ولدنا لك منشورات ترويجية عالية الجاذبية باللهجة المهنية الجزائرية برابط المنصة المباشر.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setShowQuickOnboardModal(true)}
                  className="px-5 py-3.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>تسجيل تاجر أو مشتري جديد فوري (0% عمولة)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Campaign Generator Controls */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 space-y-6 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
              <div>
                <h3 className="font-black text-stone-900 text-base">
                  تخصيص المنشور حسب السوق المستهدف والجمهور
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  اختر السوق والفئة وسيقوم النظام بتحديث نص الإعلان الفيروسي فورياً.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setFbTargetAudience('merchants');
                    handleRegenerateFbPost('merchants', fbHubName);
                  }}
                  className={`px-3.5 py-2 rounded-xl font-bold transition-all ${
                    fbTargetAudience === 'merchants'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  استقطاب تجار وورشات خياطة (0% عمولة)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFbTargetAudience('buyers');
                    handleRegenerateFbPost('buyers', fbHubName);
                  }}
                  className={`px-3.5 py-2 rounded-xl font-bold transition-all ${
                    fbTargetAudience === 'buyers'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  استقطاب محلات تجزئة وعائلات (زبائن)
                </button>
              </div>
            </div>

            {/* Hub selection */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1.5">
                  السوق والقطب التجاري المستهدف:
                </label>
                <select
                  value={fbHubName}
                  onChange={(e) => {
                    const newHub = e.target.value;
                    setFbHubName(newHub);
                    handleRegenerateFbPost(fbTargetAudience, newHub);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-stone-900 font-medium"
                >
                  <option value="العلمة - سطيف (سوق دبي)">العلمة - سطيف (سوق دبي وتجارة الجملة الكبرى)</option>
                  <option value="عين فكرون - أم البواقي">عين فكرون - أم البواقي (عاصمة الألبسة الجاهزة)</option>
                  <option value="وهران - المدينة الجديدة">وهران - المدينة الجديدة وأسواق الغرب</option>
                  <option value="الجزائر العاصمة والبليدة">الجزائر العاصمة والبليدة (أسواق براقي والقبة وبلكور)</option>
                  <option value="قسنطينة وتلمسان">قسنطينة وتلمسان (الأزياء التقليدية والحديثة)</option>
                  <option value="كافة الـ 58 ولاية جزائرية">كافة الـ 58 ولاية جزائرية (حملة وطنية شاملة)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1.5">
                  الميزة الجاذبة الأساسية (Lead Hook):
                </label>
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {fbTargetAudience === 'merchants' 
                      ? '0% عمولة انطلاقة + عمولة 1% إلى 1.5% جملة و 3% تجزئة + فحص المقاسات cm'
                      : 'أسعار الورشات مباشرة + معاينة قبل الدفع + توصيل 58 ولاية'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1.5">
                  رابط الإحالة المدمج في المنشور:
                </label>
                <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-700 font-mono text-[11px] truncate" dir="ltr">
                  {liveOrigin}?source=fb_growth
                </div>
              </div>
            </div>

            {/* Generated Facebook Post Display */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                    f
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-xs">{fbPostTitle}</h4>
                    <span className="text-[11px] text-stone-500">جاهز للنسخ والنشر الفوري في المجموعات</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const fullText = `${fbPostTitle}\n\n${fbPostBody}\n\n${fbHashtags}`;
                      handleCopy(fullText, 'fb-full-post');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-stone-900 hover:bg-stone-800 text-white transition-colors"
                  >
                    {copiedId === 'fb-full-post' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>تم نسخ المنشور بالكامل!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ نص المنشور</span>
                      </>
                    )}
                  </button>

                  <a
                    href="https://www.facebook.com/groups/feed/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      const fullText = `${fbPostTitle}\n\n${fbPostBody}\n\n${fbHashtags}`;
                      handleCopy(fullText, 'fb-full-post');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>نسخ وفتح فيسبوك للنشر بالمجموعات ↗</span>
                  </a>
                </div>
              </div>

              {/* Text content */}
              <div className="p-4 bg-white border border-stone-200 rounded-xl font-sans text-xs text-stone-800 whitespace-pre-wrap leading-relaxed select-all">
                {fbPostBody}
                <div className="mt-3 text-blue-700 font-bold text-[11px]">
                  {fbHashtags}
                </div>
              </div>

              {/* Instant Social Share Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <span className="text-xs font-bold text-stone-600">نشر مباشر بنقرة واحدة:</span>
                
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${fbPostTitle}\n\n${fbPostBody}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>مشاركة على مجموعات واتساب (WhatsApp)</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(liveOrigin)}&text=${encodeURIComponent(fbPostTitle)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>نشر في قنوات تليغرام (Telegram)</span>
                </a>
              </div>
            </div>

            {/* Recommended High-Traffic Algerian Facebook Groups Directory */}
            <div className="space-y-3 pt-2">
              <h4 className="font-bold text-stone-900 text-xs flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-600" />
                <span>أكبر المجموعات الجزائرية المقترحة للنشر الفوري (عالية التفاعل والمبيعات):</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {[
                  { name: 'تجار جملة الملابس - العلمة وسوق دبي', members: '280,000 تاجر', wilaya: 'سطيف والعلمة', url: 'https://www.facebook.com/groups/feed/' },
                  { name: 'سوق عين فكرون لملابس الجملة والتجزئة', members: '195,000 عضو', wilaya: 'أم البواقي والشرق', url: 'https://www.facebook.com/groups/feed/' },
                  { name: 'تجار ومحلات ملابس وهران والمدينة الجديدة', members: '145,000 تاجر', wilaya: 'وهران والغرب', url: 'https://www.facebook.com/groups/feed/' },
                  { name: 'سوق الجملة لملابس الأطفال والنساء - العاصمة', members: '210,000 عضو', wilaya: 'الجزائر العاصمة', url: 'https://www.facebook.com/groups/feed/' },
                  { name: 'بورصة ورشات الخياطة وتجار الأقمشة 58 ولاية', members: '130,000 صانع', wilaya: 'وطني شامل', url: 'https://www.facebook.com/groups/feed/' },
                  { name: 'محلات الملابس والتجهيز الجزائري', members: '175,000 متابع', wilaya: '58 ولاية', url: 'https://www.facebook.com/groups/feed/' }
                ].map((grp, idx) => (
                  <div key={idx} className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-stone-900 block line-clamp-1">{grp.name}</span>
                      <span className="text-[10px] text-stone-500 font-mono">{grp.members} · {grp.wilaya}</span>
                    </div>
                    {(() => {
                      const safeGrpUrl = sanitizeExternalHttpUrl(grp.url);
                      return safeGrpUrl ? (
                        <a
                          href={safeGrpUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            const fullText = `${fbPostTitle}\n\n${fbPostBody}\n\n${fbHashtags}`;
                            handleCopy(fullText, `fb-group-${idx}`);
                          }}
                          className="px-2.5 py-1.5 bg-white border border-stone-300 hover:border-blue-600 text-blue-700 rounded-lg text-[11px] font-bold shrink-0 transition-colors"
                        >
                          نسخ ونشر ↗
                        </a>
                      ) : null;
                    })()}
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Quick Onboarding Gateway Card */}
          <div className="bg-stone-900 text-white rounded-2xl p-6 sm:p-8 border border-stone-800 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-right">
              <span className="text-[11px] font-extrabold text-amber-400 bg-amber-400/20 px-2 py-0.5 rounded-full">
                بوابة الترحيب والتسجيل الفوري
              </span>
              <h3 className="text-lg font-black text-white">
                هل لديك ورشة خياطة أو محل تجزئة وتريد الانضمام الآن؟
              </h3>
              <p className="text-xs text-stone-300 max-w-xl">
                التسجيل مفتوح ومجاني في دقيقة واحدة، مع تفعيل فوري لعرض الانطلاقة (0% عمولة على أول 5 مبيعات) للمتجر الجديد.
              </p>
            </div>
            <button
              onClick={() => setShowQuickOnboardModal(true)}
              className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs shrink-0 transition-all shadow-md"
            >
              افتح استمارة التسجيل السريع 🇩🇿
            </button>
          </div>

        </div>
      )}

      {/* MODAL: Add New Buyer Request */}
      {showAddRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-extrabold text-stone-900 text-base flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-700" />
                <span>إضافة طلب شراء مباشر (RFQ)</span>
              </h3>
              <button
                onClick={() => setShowAddRequestModal(false)}
                className="text-stone-700 hover:text-stone-900 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-stone-700">اسم صاحب الطلب أو المتجر</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: بوتيك الأناقة أو محمد ق."
                  value={newBuyerName}
                  onChange={(e) => setNewBuyerName(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-stone-700">الولاية (من الـ 58 ولاية)</label>
                  <select
                    value={newWilaya}
                    onChange={(e) => setNewWilaya(e.target.value)}
                    className="w-full px-2.5 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
                  >
                    {ALGERIAN_WILAYAS.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-stone-700">الفئة</label>
                  <select
                    value={newClothingType}
                    onChange={(e) => setNewClothingType(e.target.value as any)}
                    className="w-full px-2.5 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
                  >
                    <option value="رجال">رجال</option>
                    <option value="نساء">نساء</option>
                    <option value="أطفال">أطفال</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-stone-700">نوع الشراء</label>
                  <select
                    value={newSaleType}
                    onChange={(e) => setNewSaleType(e.target.value as any)}
                    className="w-full px-2 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
                  >
                    <option value="wholesale">جملة (سيريات)</option>
                    <option value="retail">تجزئة (بالقطعة)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-stone-700">الكمية</label>
                  <input
                    type="number"
                    min={1}
                    value={newQuantity}
                    onChange={(e) => setNewQuantity(Number(e.target.value))}
                    className="w-full px-2.5 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-stone-700">الميزانية (د.ج)</label>
                  <input
                    type="number"
                    step={500}
                    value={newBudget}
                    onChange={(e) => setNewBudget(Number(e.target.value))}
                    className="w-full px-2.5 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-stone-700">تفاصيل السلعة والمواصفات المطلوبة</label>
                <textarea
                  required
                  rows={3}
                  placeholder="حدد النوع، الخامة المطلوبة، الألوان، وأي شروط قياس بالسنتيمتر..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
                ></textarea>
              </div>

              {rfqError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-bold text-xs">
                  {rfqError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddRequestModal(false)}
                  className="px-4 py-2 border border-stone-300 text-stone-700 rounded-lg font-bold hover:bg-stone-100 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRequest}
                  className="px-5 py-2 bg-stone-900 text-white rounded-lg font-bold hover:bg-stone-800 transition-colors shadow-sm disabled:opacity-60"
                >
                  {isSubmittingRequest ? 'جارٍ النشر والمطابقة...' : 'نشر الطلب فوراً'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Submit Merchant Offer to Buyer RFQ */}
      {selectedRequestForOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-5 text-right">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="font-extrabold text-stone-900 text-base flex items-center gap-2">
                <Tag className="w-5 h-5 text-amber-700" />
                <span>تقديم عرض سعر لـ {maskPersonalOwnerName(selectedRequestForOffer.buyerName)}</span>
              </h3>
              <button
                type="button"
                onClick={() => setSelectedRequestForOffer(null)}
                className="text-stone-700 hover:text-stone-900 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs space-y-1">
              <div className="font-bold text-stone-900">{selectedRequestForOffer.wilaya} · {selectedRequestForOffer.clothingType} ({selectedRequestForOffer.quantityNeeded} قطعة)</div>
              <div className="text-stone-600 line-clamp-2">{selectedRequestForOffer.description}</div>
            </div>

            <form onSubmit={handleSubmitOfferToBuyer} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-stone-700">اسم ورشتك أو متجرك المقدم للعرض</label>
                <input
                  type="text"
                  required
                  value={offerMerchantName}
                  onChange={(e) => setOfferMerchantName(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-stone-700">السعر الإجمالي المقترح (د.ج)</label>
                <input
                  type="number"
                  required
                  min={500}
                  step={500}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-stone-700">تفاصيل العرض، مدة التسليم ومقاسات السنتيمتر (cm)</label>
                <textarea
                  required
                  rows={3}
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
                ></textarea>
              </div>

              {offerError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-bold text-xs">
                  {offerError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedRequestForOffer(null)}
                  className="px-4 py-2 border border-stone-300 text-stone-700 rounded-lg font-bold hover:bg-stone-100"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingOffer}
                  className="px-5 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-lg font-black transition-colors shadow-sm disabled:opacity-60"
                >
                  {isSubmittingOffer ? 'جارٍ إرسال العرض...' : 'إرسال العرض الآن بالدينار'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Quick Self-Serve Onboarding Modal (بوابة الترحيب والتسجيل الفوري للتجار والمشترين) */}
      {showQuickOnboardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-5 text-right">
            
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center font-bold">
                  DZ
                </div>
                <div>
                  <h3 className="font-extrabold text-stone-900 text-base">
                    بوابة التسجيل الفوري في الأناقة
                  </h3>
                  <span className="text-[11px] text-stone-500">
                    انضمام تلقائي وسريع للتجار الحقيقيين والمشترين الجادين
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowQuickOnboardModal(false);
                  setOnboardSuccessData(null);
                }}
                className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            {!onboardSuccessData ? (
              <form onSubmit={handleExecuteQuickOnboarding} className="space-y-4 text-xs">
                
                {/* Role selection */}
                <div>
                  <label className="block font-bold text-stone-800 mb-1.5">أنا أسجل بصفتي:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOnboardRole('merchant')}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        onboardRole === 'merchant'
                          ? 'border-amber-500 bg-amber-50 text-amber-950 font-bold shadow-xs'
                          : 'border-stone-200 bg-stone-50 text-stone-600'
                      }`}
                    >
                      <Store className="w-4 h-4 mx-auto mb-1 text-amber-700" />
                      <div>تاجر جملة / تجزئة</div>
                      <div className="text-[10px] text-amber-800 font-bold mt-0.5">0% عمولة انطلاقة</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOnboardRole('workshop')}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        onboardRole === 'workshop'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold shadow-xs'
                          : 'border-stone-200 bg-stone-50 text-stone-600'
                      }`}
                    >
                      <Building2 className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
                      <div>ورشة خياطة / مصنع</div>
                      <div className="text-[10px] text-emerald-800 font-bold mt-0.5">ربط بالـ 58 ولاية</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOnboardRole('artisan')}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        onboardRole === 'artisan'
                          ? 'border-amber-600 bg-amber-50 text-amber-950 font-bold shadow-xs'
                          : 'border-stone-200 bg-stone-50 text-stone-600'
                      }`}
                    >
                      <Award className="w-4 h-4 mx-auto mb-1 text-amber-700" />
                      <div>منتج حرفي تقليدي</div>
                      <div className="text-[10px] text-amber-800 font-bold mt-0.5">بطاقة الحرفي + INAPI</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setOnboardRole('buyer')}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        onboardRole === 'buyer'
                          ? 'border-stone-900 bg-stone-100 text-stone-950 font-bold shadow-xs'
                          : 'border-stone-200 bg-stone-50 text-stone-600'
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4 mx-auto mb-1 text-stone-700" />
                      <div>محل تجزئة / مشتري جاد</div>
                      <div className="text-[10px] text-stone-600 mt-0.5">0 د.ج رسوم (مجاني تماماً)</div>
                    </button>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    {onboardRole === 'workshop'
                      ? 'اسم ورشة الخياطة أو المصنع:'
                      : onboardRole === 'artisan'
                        ? 'اسم المشغل الحرفي أو الحرفي:'
                        : onboardRole === 'merchant'
                          ? 'اسم المتجر أو العلامة التجارية:'
                          : 'الاسم الكامل أو اسم محلك:'}
                  </label>
                  <input
                    type="text"
                    required
                    value={onboardName}
                    onChange={(e) => setOnboardName(e.target.value)}
                    placeholder={
                      onboardRole === 'workshop'
                        ? 'مثال: ورشة الأصالة للخياطة - العلمة'
                        : onboardRole === 'artisan'
                          ? 'مثال: مشغل القصبة للكاراكو والقفطان'
                          : onboardRole === 'merchant'
                            ? 'مثال: مؤسسة الهضاب للملابس الجاهزة'
                            : 'مثال: بوتيك النخبة للألبسة'
                    }
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {/* Phone & Wilaya */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">رقم الهاتف الجزائري:</label>
                    <input
                      type="tel"
                      required
                      placeholder="05/06/07XXXXXXXX"
                      value={onboardPhone}
                      onChange={(e) => setOnboardPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">الولاية:</label>
                    <select
                      value={onboardWilaya}
                      onChange={(e) => setOnboardWilaya(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 text-stone-900 bg-white"
                    >
                      {ALGERIAN_WILAYAS.map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Activity Field */}
                <div>
                  <label className="block font-bold text-stone-700 mb-1">نوع التخصص والنشاط:</label>
                  <input
                    type="text"
                    value={onboardField}
                    onChange={(e) => setOnboardField(e.target.value)}
                    placeholder="مثال: ألبسة أطفال قطنية بالجملة، قفاطين وفساتين مناسبات، بدلات رجالية..."
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 text-stone-900"
                  />
                </div>

                {onboardError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-bold text-xs">
                    {onboardError}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isOnboarding}
                    className="w-full py-3 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md"
                  >
                    {isOnboarding ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جارٍ التحقق وتفعيل الحساب...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تأكيد التسجيل وتفعيل الحساب فورياً 🇩🇿</span>
                      </>
                    )}
                  </button>
                </div>

              </form>
            ) : (
              /* Success Activated State */
              <div className="space-y-4 text-xs animate-fade-in">
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-950 font-black text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>مبارك! تم تفعيل حسابك بنجاح في المنصة</span>
                  </div>
                  <p className="text-emerald-900 leading-relaxed text-[11px]">
                    {onboardSuccessData.explanation || 'أهلاً بك في شبكة الأناقة. حسابك مفعل للدخول الفوري ومباشرة التنسيق التجاري.'}
                  </p>
                </div>

                <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-2 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-stone-500 font-sans">كود الجواز المعتمد:</span>
                    <strong className="text-stone-900">{onboardSuccessData.passportCode || 'DZ-VERIFIED-MERCHANT-2026'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500 font-sans">عرض الانطلاقة الممنوح:</span>
                    <strong className="text-emerald-700 font-sans font-bold">0% عمولة على أول 5 مبيعات</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500 font-sans">نطاق التوزيع:</span>
                    <strong className="text-stone-900 font-sans">58 ولاية جزائرية كاملة</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowQuickOnboardModal(false);
                    setOnboardSuccessData(null);
                  }}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors"
                >
                  الدخول لمباشرة البيع والشراء الآن
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Offer Submission Toast */}
      {offerSuccessToast && (
        <div className="fixed bottom-6 left-6 z-50 p-4 bg-stone-900 text-white rounded-xl shadow-2xl border border-stone-800 text-xs flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{offerSuccessToast}</span>
        </div>
      )}

    </div>
  );
};
