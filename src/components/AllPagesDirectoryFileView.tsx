import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Barcode,
  BellRing,
  Bot,
  Building2,
  CheckCircle2,
  Cloud,
  Coins,
  CreditCard,
  Download,
  FileJson,
  FileText,
  Globe,
  Handshake,
  KeyRound,
  Landmark,
  Lock,
  Megaphone,
  Mic,
  Package,
  PlusCircle,
  Printer,
  Radio,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Vote,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { Product } from '../types';
import {
  PLATFORM_PAGE_BLUEPRINTS,
  SCIENTIFIC_PLATFORM_DOMAINS,
  ScientificDomainId,
  ScientificPageBlueprint,
  validateScientificPlatformIntegrity,
} from '../utils/platformScientificArchitecture';

export type DirectoryCategory = 'all' | ScientificDomainId;
export type DirectoryAudience = 'all' | 'buyer' | 'seller' | 'admin';
export type DirectoryKind = 'all' | 'page' | 'tool' | 'report' | 'doc' | 'protected';

export interface AllPagesDirectoryFileViewProps {
  products: Product[];
  onBackToCatalog: () => void;
  onNavigateTab: (tab: any) => void;
  onOpenPublishModal: () => void;
  onOpenAutoRegisterMerchant: () => void;
  onOpenAutoMerchantAcceptanceHub: () => void;
  onOpenCraftsmenSuite: () => void;
  onOpenDemandPredictor: () => void;
  onOpenStockAlertHub: () => void;
  onOpenPriceWatchBot: () => void;
  onOpenVoiceSearch: () => void;
  onOpenSmartNotificationsHub: () => void;
  onOpenGoogleCloneHub: () => void;
  onOpenAIRolloutDirector: () => void;
  onOpenImageStudio: () => void;
  onOpenOwnerStatutoryGate: () => void;
  onOpenStatutoryComplianceGate: () => void;
  onOpenStatePartnership: () => void;
  onOpenRealWorldSuite: () => void;
  onOpenFounderContact: () => void;
  onOpenMerchantCensus: () => void;
  onOpenVisitorsCensus: () => void;
  onOpenRevenuesCensus: () => void;
  onOpenSuggestionsModal: () => void;
  onOpenEconomicModel: () => void;
  onOpenDemocraticProfitLaw: () => void;
  onOpenNeutralityCharter: () => void;
  onOpenLegalSanitization: () => void;
  onOpenLawModal: () => void;
  onOpenIPModal: () => void;
  onOpenTermsModal: () => void;
}

interface DirectoryEntry {
  id: string;
  domainId: ScientificDomainId;
  audience: Exclude<DirectoryAudience, 'all'>;
  kind: Exclude<DirectoryKind, 'all'>;
  kindLabel: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  action: () => void;
  isGovernedTab?: boolean;
  isCurrentPage?: boolean;
  blueprint?: ScientificPageBlueprint;
}

const AUDIENCE_LABELS: Record<DirectoryAudience, string> = {
  all: 'الكل',
  buyer: 'المشتري',
  seller: 'التاجر والمصنع',
  admin: 'الإدارة والمالك',
};

const KIND_LABELS: Record<DirectoryKind, string> = {
  all: 'الكل',
  page: 'صفحة',
  tool: 'أداة',
  report: 'تقرير',
  doc: 'وثيقة',
  protected: 'محمي',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const AllPagesDirectoryFileView: React.FC<AllPagesDirectoryFileViewProps> = ({
  products,
  onBackToCatalog,
  onNavigateTab,
  onOpenPublishModal,
  onOpenAutoRegisterMerchant,
  onOpenAutoMerchantAcceptanceHub,
  onOpenCraftsmenSuite,
  onOpenDemandPredictor,
  onOpenStockAlertHub,
  onOpenPriceWatchBot,
  onOpenVoiceSearch,
  onOpenSmartNotificationsHub,
  onOpenGoogleCloneHub,
  onOpenAIRolloutDirector,
  onOpenImageStudio,
  onOpenOwnerStatutoryGate,
  onOpenStatutoryComplianceGate,
  onOpenStatePartnership,
  onOpenRealWorldSuite,
  onOpenFounderContact,
  onOpenMerchantCensus,
  onOpenVisitorsCensus,
  onOpenRevenuesCensus,
  onOpenSuggestionsModal,
  onOpenEconomicModel,
  onOpenDemocraticProfitLaw,
  onOpenNeutralityCharter,
  onOpenLegalSanitization,
  onOpenLawModal,
  onOpenIPModal,
  onOpenTermsModal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<DirectoryCategory>('all');
  const [selectedAudience, setSelectedAudience] = useState<DirectoryAudience>('all');
  const [selectedKind, setSelectedKind] = useState<DirectoryKind>('all');
  const [downloadNotice, setDownloadNotice] = useState<'html' | 'json' | null>(null);

  const integrity = useMemo(() => validateScientificPlatformIntegrity(), []);

  const blueprintByTabId = useMemo(() => {
    const map = new Map<string, ScientificPageBlueprint>();
    for (const bp of PLATFORM_PAGE_BLUEPRINTS) {
      map.set(bp.tabId, bp);
    }
    return map;
  }, []);

  const entries = useMemo<DirectoryEntry[]>(() => {
    const domainFor = (tabId: string, fallback: ScientificDomainId): ScientificDomainId =>
      blueprintByTabId.get(tabId)?.domainId ?? fallback;

    const rawEntries: DirectoryEntry[] = [
      // Governed Commerce & Metrology Tabs + Buyer/Seller Tools
      {
        id: 'catalog',
        domainId: domainFor('catalog', 'commerce_metrology'),
        audience: 'buyer',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'معرض الملابس والأقمشة',
        description: 'التصفح الكامل مع فلاتر النوع، القماش، الموسم، السعر، والمقاسات بالسنتيمتر.',
        icon: <ShoppingBag className="w-4 h-4 text-stone-800" />,
        action: () => onNavigateTab('catalog'),
        isGovernedTab: true,
      },
      {
        id: 'partners-codes',
        domainId: domainFor('partners-codes', 'commerce_metrology'),
        audience: 'buyer',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'الشركاء وأكواد المزايا',
        description: 'تفعيل أكواد الخصم والشركاء في السلة مباشرة للمشتري والتاجر والمصنع.',
        icon: <Handshake className="w-4 h-4 text-emerald-700" />,
        action: () => onNavigateTab('partners-codes'),
        isGovernedTab: true,
      },
      {
        id: 'merchant-store',
        domainId: domainFor('merchant-store', 'commerce_metrology'),
        audience: 'buyer',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'متاجر التجار والمصانع',
        description: 'صفحات المتاجر والورشات الجزائرية المعتمدة مع تقييماتها ومنتجاتها.',
        icon: <Store className="w-4 h-4 text-emerald-700" />,
        action: () => onNavigateTab('merchant-store'),
        isGovernedTab: true,
      },
      {
        id: 'vendor',
        domainId: domainFor('vendor', 'commerce_metrology'),
        audience: 'seller',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'بوابة التاجر والمصنع',
        description: 'إدارة المنتجات، الطلبات الواردة، ومساحة نشر صور السلع بسهولة.',
        icon: <Building2 className="w-4 h-4 text-amber-700" />,
        action: () => onNavigateTab('vendor'),
        isGovernedTab: true,
      },
      {
        id: 'logistics',
        domainId: domainFor('logistics', 'commerce_metrology'),
        audience: 'buyer',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'تتبع الشحن 58 ولاية',
        description: 'متابعة حالة الطلبات والشحنات وموعد التسليم والمعاينة قبل الدفع.',
        icon: <Truck className="w-4 h-4 text-sky-700" />,
        action: () => onNavigateTab('logistics'),
        isGovernedTab: true,
      },
      {
        id: 'frameworks',
        domainId: domainFor('frameworks', 'commerce_metrology'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'الأطر العلمية وهندسة المنصة',
        description: 'تنظيم معايير المقاسات cm وكثافة النسيج GSM وقانون هيك وميلر للهيكلة.',
        icon: <Scale className="w-4 h-4 text-amber-700" />,
        action: () => onNavigateTab('frameworks'),
        isGovernedTab: true,
      },
      {
        id: 'publish-modal',
        domainId: 'commerce_metrology',
        audience: 'seller',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'نشر عرض ملابس جديد',
        description: 'إضافة قطعة ملابس بالسعر والمقاسات والصور خلال ثوانٍ.',
        icon: <PlusCircle className="w-4 h-4 text-amber-600" />,
        action: onOpenPublishModal,
      },
      {
        id: 'auto-merchant',
        domainId: 'commerce_metrology',
        audience: 'seller',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'تسجيل تاجر أو ورشة فوري',
        description: 'انضمام سريع للتجار والحرفيين ومصانع الألبسة في الجزائر.',
        icon: <Store className="w-4 h-4 text-emerald-700" />,
        action: onOpenAutoRegisterMerchant,
      },
      {
        id: 'auto-merchant-acceptance',
        domainId: 'commerce_metrology',
        audience: 'seller',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'قبول التجار وجلب المشترين',
        description: 'لوحة تنسيق قبول التجار الجدد وتوجيه الطلبات إليهم.',
        icon: <Zap className="w-4 h-4 text-amber-600" />,
        action: onOpenAutoMerchantAcceptanceHub,
      },
      {
        id: 'image-studio',
        domainId: 'commerce_metrology',
        audience: 'seller',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'استوديو صور الملابس',
        description: 'إنشاء وتحسين صور السلع للعرض الاحترافي في الكتالوج.',
        icon: <Sparkles className="w-4 h-4 text-amber-600" />,
        action: onOpenImageStudio,
      },
      {
        id: 'craftsmen-suite',
        domainId: 'commerce_metrology',
        audience: 'seller',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'دعم وحماية الحرفيين والورشات',
        description: 'أدوات مخصصة للحرفيين والورشات العائلية والتقليدية.',
        icon: <ShieldCheck className="w-4 h-4 text-amber-700" />,
        action: onOpenCraftsmenSuite,
      },
      {
        id: 'price-watch-bot',
        domainId: 'commerce_metrology',
        audience: 'buyer',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'مراقبة انخفاض الأسعار',
        description: 'تنبيهات تلقائية عند انخفاض سعر أي قطعة ملابس في المفضلة.',
        icon: <TrendingDown className="w-4 h-4 text-emerald-700" />,
        action: onOpenPriceWatchBot,
      },
      {
        id: 'stock-alerts',
        domainId: 'commerce_metrology',
        audience: 'buyer',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'تنبيهات توفر المخزون والمقاسات',
        description: 'إشعارات فورية عند عودة المقاسات أو إطلاق تخفيضات جديدة.',
        icon: <BellRing className="w-4 h-4 text-amber-700" />,
        action: onOpenStockAlertHub,
      },
      {
        id: 'voice-search',
        domainId: 'commerce_metrology',
        audience: 'buyer',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'البحث الصوتي بالعربية والدارجة',
        description: 'ابحث عن نوع اللباس أو الولاية بصوتك دون كتابة.',
        icon: <Mic className="w-4 h-4 text-rose-600" />,
        action: onOpenVoiceSearch,
      },
      {
        id: 'smart-notifications',
        domainId: 'commerce_metrology',
        audience: 'buyer',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'مركز الإشعارات والرسائل الصوتية',
        description: 'كل تنبيهات الطلبات وردود التجار الصوتية في مكان واحد.',
        icon: <BellRing className="w-4 h-4 text-stone-700" />,
        action: onOpenSmartNotificationsHub,
      },

      // Google, Cloud Growth & Privileges
      {
        id: 'google-247',
        domainId: domainFor('google-247', 'google_growth'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'شراكة ڨوڨل والمراقبة 24/24',
        description: 'فهرسة Google Shopping وخريطة الموقع وفحص الجاهزية الدائم.',
        icon: <Cloud className="w-4 h-4 text-blue-600" />,
        action: () => onNavigateTab('google-247'),
        isGovernedTab: true,
      },
      {
        id: 'coordinated-fetch',
        domainId: domainFor('coordinated-fetch', 'google_growth'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'جلب جديد منسق (ڨوڨل + شركاء + AI + روبوتات)',
        description: 'مزامنة دورية للعروض والتوصيات الجديدة مع كافة الشركاء.',
        icon: <Sparkles className="w-4 h-4 text-amber-600" />,
        action: () => onNavigateTab('coordinated-fetch'),
        isGovernedTab: true,
      },
      {
        id: 'growth',
        domainId: domainFor('growth', 'google_growth'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'مركز النمو واستقطاب التجار',
        description: 'حملات النمو ومؤشرات جذب التجار والمشترين الجدد.',
        icon: <Zap className="w-4 h-4 text-amber-600" />,
        action: () => onNavigateTab('growth'),
        isGovernedTab: true,
      },
      {
        id: 'privileges',
        domainId: domainFor('privileges', 'google_growth'),
        audience: 'seller',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'امتيازات المنصة الحصرية',
        description: 'مزايا الشحن والأولوية والتوثيق للمشتركين النشطين.',
        icon: <Sparkles className="w-4 h-4 text-amber-600" />,
        action: () => onNavigateTab('privileges'),
        isGovernedTab: true,
      },
      {
        id: 'google-clone-hub',
        domainId: 'google_growth',
        audience: 'admin',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'سحابة ڨوڨل والنسخ الاحتياطي',
        description: 'إدارة الجاهزية السحابية وتكامل خدمات ڨوڨل.',
        icon: <Cloud className="w-4 h-4 text-blue-700" />,
        action: onOpenGoogleCloneHub,
      },
      {
        id: 'ai-rollout-director',
        domainId: 'google_growth',
        audience: 'admin',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'الموجه الذكي للإطلاق التدريجي',
        description: 'خطة التوسع التدريجي واستقطاب الولايات تدريجياً.',
        icon: <Bot className="w-4 h-4 text-indigo-700" />,
        action: onOpenAIRolloutDirector,
      },
      {
        id: 'demand-predictor',
        domainId: 'google_growth',
        audience: 'seller',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'مستشرف الطلب الموسمي (12 شهراً)',
        description: 'توقع حركة الطلب على الملابس الموسمية والأعياد والمناسبات.',
        icon: <TrendingUp className="w-4 h-4 text-emerald-700" />,
        action: onOpenDemandPredictor,
      },
      {
        id: 'merchant-census',
        domainId: 'google_growth',
        audience: 'admin',
        kind: 'report',
        kindLabel: KIND_LABELS.report,
        title: 'إحصاء التجار (1,450)',
        description: 'توزيع الورشات والمتاجر المسجلة عبر 58 ولاية.',
        icon: <Store className="w-4 h-4 text-blue-700" />,
        action: onOpenMerchantCensus,
      },
      {
        id: 'visitors-census',
        domainId: 'google_growth',
        audience: 'admin',
        kind: 'report',
        kindLabel: KIND_LABELS.report,
        title: 'إحصاء الزوار (24 ساعة)',
        description: 'ملخص نشاط الزيارات والتصفح عبر الولايات.',
        icon: <Users className="w-4 h-4 text-emerald-700" />,
        action: onOpenVisitorsCensus,
      },
      {
        id: 'suggestions',
        domainId: 'google_growth',
        audience: 'buyer',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'مقترحات المجتمع',
        description: 'إرسال ومراجعة اقتراحات المشترين والتجار لتحسين السوق.',
        icon: <Sparkles className="w-4 h-4 text-amber-600" />,
        action: onOpenSuggestionsModal,
      },

      // Digital Economics, Treasury & Subscriptions
      {
        id: 'subscriptions',
        domainId: domainFor('subscriptions', 'economics_treasury'),
        audience: 'seller',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'الباقات والاشتراكات',
        description: 'خطط الترقية والظهور للتجار والمصانع والشركاء.',
        icon: <Coins className="w-4 h-4 text-emerald-700" />,
        action: () => onNavigateTab('subscriptions'),
        isGovernedTab: true,
      },
      {
        id: 'treasury',
        domainId: domainFor('treasury', 'economics_treasury'),
        audience: 'admin',
        kind: 'protected',
        kindLabel: KIND_LABELS.protected,
        title: 'الخزينة وتوزيع الأرباح',
        description: 'متابعة الرصيد المالي والعمولات والسحوبات البريدية (محمي للمالك).',
        icon: <Lock className="w-4 h-4 text-stone-700" />,
        action: () => onNavigateTab('treasury'),
        isGovernedTab: true,
      },
      {
        id: 'daily-utility',
        domainId: domainFor('daily-utility', 'economics_treasury'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'العوائد اليومية المشتركة',
        description: 'ملخص الأداء والعوائد اليومية للمنصة والشركاء.',
        icon: <TrendingUp className="w-4 h-4 text-amber-600" />,
        action: () => onNavigateTab('daily-utility'),
        isGovernedTab: true,
      },
      {
        id: 'baridimob',
        domainId: domainFor('baridimob', 'economics_treasury'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'بريدي موب وبريد الجزائر',
        description: 'مطابقة إشعارات الدفع والتحويل عبر بريدي موب وCCP.',
        icon: <CreditCard className="w-4 h-4 text-emerald-700" />,
        action: () => onNavigateTab('baridimob'),
        isGovernedTab: true,
      },
      {
        id: 'real-world-suite',
        domainId: 'economics_treasury',
        audience: 'admin',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'دورة الأموال وبريدي موب',
        description: 'مراجعة مسار التحصيل والتسوية البريدية في الجزائر.',
        icon: <Smartphone className="w-4 h-4 text-emerald-700" />,
        action: onOpenRealWorldSuite,
      },
      {
        id: 'revenues-census',
        domainId: 'economics_treasury',
        audience: 'admin',
        kind: 'report',
        kindLabel: KIND_LABELS.report,
        title: 'تقرير المداخيل والعوائد',
        description: 'ملخص العمولات والعوائد المسجلة على المنصة.',
        icon: <Coins className="w-4 h-4 text-amber-600" />,
        action: onOpenRevenuesCensus,
      },
      {
        id: 'economic-model',
        domainId: 'economics_treasury',
        audience: 'seller',
        kind: 'report',
        kindLabel: KIND_LABELS.report,
        title: 'النموذج الرياضي للعمولة',
        description: 'شرح حساب عمولات الجملة والتجزئة والشفافية المالية.',
        icon: <TrendingUp className="w-4 h-4 text-emerald-700" />,
        action: onOpenEconomicModel,
      },
      {
        id: 'profit-law',
        domainId: 'economics_treasury',
        audience: 'seller',
        kind: 'doc',
        kindLabel: KIND_LABELS.doc,
        title: 'قانون الربح (1%–1.5% جملة / 3% تجزئة)',
        description: 'سلم العمولات التنافسي المعتمد على المنصة.',
        icon: <Vote className="w-4 h-4 text-emerald-700" />,
        action: onOpenDemocraticProfitLaw,
      },

      // Technical Infrastructure, Stream & AI
      {
        id: 'ai-auditor',
        domainId: domainFor('ai-auditor', 'infra_ai'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'المدقق الذكي الدوري',
        description: 'فحص تلقائي لأداء المنصة وجودة العروض وكشف الأخطاء.',
        icon: <Bot className="w-4 h-4 text-emerald-700" />,
        action: () => onNavigateTab('ai-auditor'),
        isGovernedTab: true,
      },
      {
        id: 'smart-bots',
        domainId: domainFor('smart-bots', 'infra_ai'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'أسطول البوتات والبحث الذكي',
        description: 'متابعة روبوتات التحديث والفحص ومراقبة الأسعار.',
        icon: <Bot className="w-4 h-4 text-indigo-600" />,
        action: () => onNavigateTab('smart-bots'),
        isGovernedTab: true,
      },
      {
        id: 'stream-coordination',
        domainId: domainFor('stream-coordination', 'infra_ai'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'تنسيق منصة Stream',
        description: 'القنوات الفورية وتدفق الأنشطة الحية داخل المنصة.',
        icon: <Radio className="w-4 h-4 text-sky-600" />,
        action: () => onNavigateTab('stream-coordination'),
        isGovernedTab: true,
      },
      {
        id: 'hostarts-domain',
        domainId: domainFor('hostarts-domain', 'infra_ai'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'إدارة النطاق (souq-alanaqadz.com)',
        description: 'تفاصيل ربط وتفعيل النطاق الرسمي souq-alanaqadz.com وشهادات الأمان.',
        icon: <Globe className="w-4 h-4 text-emerald-700" />,
        action: () => onNavigateTab('hostarts-domain'),
        isGovernedTab: true,
      },
      {
        id: 'dzbuild',
        domainId: domainFor('dzbuild', 'infra_ai'),
        audience: 'seller',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'تكامل DZBuild المرخص',
        description: 'متابعة الربط مع البنية الوطنية المرخصة.',
        icon: <Building2 className="w-4 h-4 text-amber-700" />,
        action: () => onNavigateTab('dzbuild'),
        isGovernedTab: true,
      },
      {
        id: 'barcode',
        domainId: domainFor('barcode', 'infra_ai'),
        audience: 'seller',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'توثيق الباركود الوطني (613)',
        description: 'توليد وفحص رموز EAN-13 الجزائرية للملابس.',
        icon: <Barcode className="w-4 h-4 text-indigo-700" />,
        action: () => onNavigateTab('barcode'),
        isGovernedTab: true,
      },

      // Governance, Legal, Arbitration & Security
      {
        id: 'arbitration',
        domainId: domainFor('arbitration', 'governance_security'),
        audience: 'buyer',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'التحكيم وفض النزاعات',
        description: 'حل الخلافات بين المشتري والبائع بمحاضر معاينة محايدة.',
        icon: <Scale className="w-4 h-4 text-stone-700" />,
        action: () => onNavigateTab('arbitration'),
        isGovernedTab: true,
      },
      {
        id: 'security',
        domainId: domainFor('security', 'governance_security'),
        audience: 'admin',
        kind: 'page',
        kindLabel: KIND_LABELS.page,
        title: 'درع الأمان وحماية الخصوصية (18-07)',
        description: 'إجراءات تشفير البيانات وإخفاء المعلومات الشخصية.',
        icon: <ShieldCheck className="w-4 h-4 text-emerald-700" />,
        action: () => onNavigateTab('security'),
        isGovernedTab: true,
      },
      {
        id: 'api-keys',
        domainId: domainFor('api-keys', 'governance_security'),
        audience: 'admin',
        kind: 'protected',
        kindLabel: KIND_LABELS.protected,
        title: 'مفاتيح API الخاصة بالمنصة',
        description: 'إدارة ربط الواجهات البرمجية والتكاملات الخارجية.',
        icon: <KeyRound className="w-4 h-4 text-amber-600" />,
        action: () => onNavigateTab('api-keys'),
        isGovernedTab: true,
      },
      {
        id: 'all-pages',
        domainId: domainFor('all-pages', 'governance_security'),
        audience: 'admin',
        kind: 'page',
        kindLabel: 'الحالية',
        title: 'الدليل العلمي الشامل (صفحة واحدة)',
        description: 'الفهرس الموحّد لكافة الصفحات والأدوات والمستندات وفق قانوني هيك وميلر.',
        icon: <FileText className="w-4 h-4 text-stone-800" />,
        action: () => {},
        isGovernedTab: true,
        isCurrentPage: true,
      },
      {
        id: 'owner-statutory-gate',
        domainId: 'governance_security',
        audience: 'admin',
        kind: 'protected',
        kindLabel: KIND_LABELS.protected,
        title: 'الملف المحمي للمالك والشركاء',
        description: 'البوابة القانونية المحمية لتوثيق بيانات المالك والتفعيل.',
        icon: <Lock className="w-4 h-4 text-emerald-700" />,
        action: onOpenOwnerStatutoryGate,
      },
      {
        id: 'statutory-compliance',
        domainId: 'governance_security',
        audience: 'seller',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'الامتثال والربط البريدي (CCP)',
        description: 'التحقق من ملف التاجر والربط البريدي الرسمي.',
        icon: <Scale className="w-4 h-4 text-emerald-700" />,
        action: onOpenStatutoryComplianceGate,
      },
      {
        id: 'founder-contact',
        domainId: 'governance_security',
        audience: 'admin',
        kind: 'tool',
        kindLabel: KIND_LABELS.tool,
        title: 'إدارة المنصة والبلاغات الرسمية',
        description: 'إرسال التعاميم الرسمية والرسائل للمستخدمين والتجار.',
        icon: <Megaphone className="w-4 h-4 text-amber-700" />,
        action: onOpenFounderContact,
      },
      {
        id: 'law-18-05',
        domainId: 'governance_security',
        audience: 'buyer',
        kind: 'doc',
        kindLabel: KIND_LABELS.doc,
        title: 'قانون التجارة الإلكترونية 18-05',
        description: 'إطار العمل القانوني للتجارة الإلكترونية في الجزائر.',
        icon: <Scale className="w-4 h-4 text-emerald-700" />,
        action: onOpenLawModal,
      },
      {
        id: 'terms',
        domainId: 'governance_security',
        audience: 'buyer',
        kind: 'doc',
        kindLabel: KIND_LABELS.doc,
        title: 'شروط الاستخدام الإلزامية',
        description: 'حقوق وواجبات المشتري والبائع وقواعد البيع.',
        icon: <ShieldAlert className="w-4 h-4 text-rose-700" />,
        action: onOpenTermsModal,
      },
      {
        id: 'ip-rights',
        domainId: 'governance_security',
        audience: 'seller',
        kind: 'doc',
        kindLabel: KIND_LABELS.doc,
        title: 'الملكية الفكرية (03-05 / 03-07)',
        description: 'حماية حقوق التصميم والعلامة التجارية والابتكار.',
        icon: <ShieldCheck className="w-4 h-4 text-amber-700" />,
        action: onOpenIPModal,
      },
      {
        id: 'neutrality',
        domainId: 'governance_security',
        audience: 'buyer',
        kind: 'doc',
        kindLabel: KIND_LABELS.doc,
        title: 'ميثاق حياد المنصة',
        description: 'الوساطة المحايدة (صفر مخزون) بين التاجر والمشتري.',
        icon: <ShieldCheck className="w-4 h-4 text-blue-700" />,
        action: onOpenNeutralityCharter,
      },
      {
        id: 'legal-sanitization',
        domainId: 'governance_security',
        audience: 'seller',
        kind: 'doc',
        kindLabel: KIND_LABELS.doc,
        title: 'حظر الممنوعات (ملابس فقط)',
        description: 'قواعد تنقية العروض لضمان بيع الألبسة والأنسجة فقط.',
        icon: <ShieldCheck className="w-4 h-4 text-emerald-700" />,
        action: onOpenLegalSanitization,
      },
      {
        id: 'state-partnership',
        domainId: 'governance_security',
        audience: 'seller',
        kind: 'doc',
        kindLabel: KIND_LABELS.doc,
        title: 'تنظيم الدولة والمقاول الذاتي',
        description: 'مواءمة نشاط التجار والحرفيين مع بطاقة المقاول الذاتي.',
        icon: <Landmark className="w-4 h-4 text-amber-700" />,
        action: onOpenStatePartnership,
      },
    ];

    return rawEntries.map((entry) => ({
      ...entry,
      blueprint: blueprintByTabId.get(entry.id),
    }));
  }, [
    blueprintByTabId,
    onNavigateTab,
    onOpenPublishModal,
    onOpenAutoRegisterMerchant,
    onOpenAutoMerchantAcceptanceHub,
    onOpenCraftsmenSuite,
    onOpenDemandPredictor,
    onOpenStockAlertHub,
    onOpenPriceWatchBot,
    onOpenVoiceSearch,
    onOpenSmartNotificationsHub,
    onOpenGoogleCloneHub,
    onOpenAIRolloutDirector,
    onOpenImageStudio,
    onOpenOwnerStatutoryGate,
    onOpenStatutoryComplianceGate,
    onOpenStatePartnership,
    onOpenRealWorldSuite,
    onOpenFounderContact,
    onOpenMerchantCensus,
    onOpenVisitorsCensus,
    onOpenRevenuesCensus,
    onOpenSuggestionsModal,
    onOpenEconomicModel,
    onOpenDemocraticProfitLaw,
    onOpenNeutralityCharter,
    onOpenLegalSanitization,
    onOpenLawModal,
    onOpenIPModal,
    onOpenTermsModal,
  ]);

  const domainCounts = useMemo(() => {
    const counts: Record<ScientificDomainId, number> = {
      commerce_metrology: 0,
      google_growth: 0,
      economics_treasury: 0,
      infra_ai: 0,
      governance_security: 0,
    };
    for (const entry of entries) {
      counts[entry.domainId] += 1;
    }
    return counts;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return entries.filter((item) => {
      if (selectedDomain !== 'all' && item.domainId !== selectedDomain) return false;
      if (selectedAudience !== 'all' && item.audience !== selectedAudience) return false;
      if (selectedKind !== 'all' && item.kind !== selectedKind) return false;
      if (!q) return true;
      const domainSpec = SCIENTIFIC_PLATFORM_DOMAINS.find((d) => d.id === item.domainId);
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.kindLabel.toLowerCase().includes(q) ||
        (item.blueprint?.scientificFrameworkAr.toLowerCase().includes(q) ?? false) ||
        (item.blueprint?.measurableMetricAr.toLowerCase().includes(q) ?? false) ||
        (domainSpec?.labelAr.toLowerCase().includes(q) ?? false)
      );
    });
  }, [entries, selectedDomain, selectedAudience, selectedKind, searchTerm]);

  const groupedSections = useMemo(() => {
    return SCIENTIFIC_PLATFORM_DOMAINS.map((domain) => ({
      domain,
      items: filteredEntries.filter((e) => e.domainId === domain.id),
    })).filter((section) => section.items.length > 0);
  }, [filteredEntries]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedDomain !== 'all' ||
    selectedAudience !== 'all' ||
    selectedKind !== 'all';

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedDomain('all');
    setSelectedAudience('all');
    setSelectedKind('all');
  };

  const triggerNotice = (kind: 'html' | 'json') => {
    setDownloadNotice(kind);
    window.setTimeout(() => setDownloadNotice(null), 2800);
  };

  const handleDownloadSingleHtmlFile = () => {
    const dateStr = new Date().toLocaleDateString('ar-DZ');
    const sectionsHtml = groupedSections
      .map(
        ({ domain, items }) => `
      <section style="margin-bottom:28px;">
        <h2 style="font-size:17px;margin:0 0 4px;color:#1c1917;border-bottom:2px solid #e7e5e4;padding-bottom:6px;">
          ${escapeHtml(domain.labelAr)} (${items.length})
        </h2>
        <p style="font-size:12px;color:#57534e;margin:0 0 4px;">${escapeHtml(domain.governingPrincipleAr)}</p>
        <p style="font-size:11px;color:#78716c;margin:0 0 12px;font-family:ui-monospace,monospace;" dir="ltr">${escapeHtml(domain.formulaLabel)}</p>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="background:#f5f5f4;text-align:right;">
              <th style="padding:8px;border:1px solid #e7e5e4;width:23%;">الصفحة / الأداة</th>
              <th style="padding:8px;border:1px solid #e7e5e4;width:10%;">النوع</th>
              <th style="padding:8px;border:1px solid #e7e5e4;width:30%;">الوصف</th>
              <th style="padding:8px;border:1px solid #e7e5e4;">الإطار العلمي / المؤشر القابل للقياس</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map(
                (item) => `
              <tr>
                <td style="padding:8px;border:1px solid #e7e5e4;font-weight:700;color:#0c0a09;">${escapeHtml(item.title)}</td>
                <td style="padding:8px;border:1px solid #e7e5e4;color:#44403c;">${escapeHtml(item.kindLabel)}</td>
                <td style="padding:8px;border:1px solid #e7e5e4;color:#57534e;">${escapeHtml(item.description)}</td>
                <td style="padding:8px;border:1px solid #e7e5e4;color:#57534e;">${escapeHtml(
                  item.blueprint
                    ? `${item.blueprint.scientificFrameworkAr} — ${item.blueprint.measurableMetricAr}`
                    : AUDIENCE_LABELS[item.audience]
                )}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </section>`
      )
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>الدليل العلمي الشامل — souq-alanaqadz.com</title>
</head>
<body style="font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;max-width:1040px;margin:24px auto;padding:0 16px;color:#1c1917;line-height:1.6;">
  <header style="border-bottom:3px solid #1c1917;padding-bottom:14px;margin-bottom:20px;">
    <h1 style="margin:0 0 6px;font-size:22px;">سوق الأناقة (Alanaqa) — الدليل العلمي الشامل</h1>
    <p style="margin:0;color:#57534e;font-size:12px;">
      النطاق: souq-alanaqadz.com · الصفحات المحكومة: ${integrity.totalPagesCount} · إجمالي العناصر المصدّرة: ${filteredEntries.length} · منتجات الملابس: ${products.length} · خفض زمن القرار (Hick): -${integrity.metrics.cognitiveLatencyReductionPct}% (${integrity.metrics.flatScanLatencyMs}ms → ${integrity.metrics.domainGroupedLatencyMs}ms) · التاريخ: ${escapeHtml(dateStr)}
    </p>
  </header>
  ${sectionsHtml}
  <footer style="margin-top:32px;padding-top:12px;border-top:1px solid #e7e5e4;font-size:11px;color:#78716c;">
    جميع الحقوق محفوظة © 2026 الأناقة (Alanaqa) — souq-alanaqadz.com · القانون 18-05 وحماية الخصوصية 18-07.
  </footer>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'souq-alanaqa-all-pages.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    triggerNotice('html');
  };

  const handleDownloadJsonFile = () => {
    const payload = {
      domain: 'souq-alanaqadz.com',
      generatedAt: new Date().toISOString(),
      catalogProductsCount: products.length,
      integrity,
      domains: SCIENTIFIC_PLATFORM_DOMAINS,
      blueprints: PLATFORM_PAGE_BLUEPRINTS,
      filteredDirectoryCount: filteredEntries.length,
      entries: filteredEntries.map((item) => ({
        id: item.id,
        domainId: item.domainId,
        audience: item.audience,
        kind: item.kind,
        title: item.title,
        description: item.description,
        isGovernedTab: Boolean(item.isGovernedTab),
        scientificFramework: item.blueprint?.scientificFrameworkAr ?? null,
        measurableMetric: item.blueprint?.measurableMetricAr ?? null,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'souq-alanaqa-architecture.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    triggerNotice('json');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" dir="rtl">
      {/* Header */}
      <header className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
              <FileText className="w-4 h-4 text-amber-700" />
              <span>souq-alanaqadz.com</span>
              <span aria-hidden="true">·</span>
              <span>مصدر موحّد وفق قانونَي هيك وميلر</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-stone-950 tracking-tight">
              الدليل العلمي الشامل لجميع الصفحات والأدوات
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              تنظيم كل صفحات المنصة وأدواتها ووثائقها ضمن خمسة محاور علمية متوازنة بلا تكرار أو صفحات يتيمة، مع تصفية فورية حسب الدور والنوع والمحور.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={handleDownloadSingleHtmlFile}
              className="px-3.5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadNotice === 'html' ? 'تم تحميل HTML ✓' : 'تحميل HTML'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJsonFile}
              className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>{downloadNotice === 'json' ? 'تم تصدير JSON ✓' : 'تصدير JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة / PDF</span>
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>معرض الملابس</span>
            </button>
          </div>
        </div>

        {/* Scientific Integrity Summary Strip */}
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-stone-100">
          <div className="space-y-0.5">
            <dt className="text-[11px] font-medium text-stone-500">الصفحات المحكومة</dt>
            <dd className="text-lg font-extrabold text-stone-950 tabular-nums">
              {integrity.totalPagesCount}
              <span className="text-xs font-medium text-stone-500 mr-1.5">
                من إجمالي {entries.length} عنصراً
              </span>
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-[11px] font-medium text-stone-500">المحاور العلمية (ميلر 5±2)</dt>
            <dd className="text-lg font-extrabold text-stone-950 tabular-nums">
              {integrity.domainsCount}
              <span className="text-xs font-medium text-stone-500 mr-1.5">
                بحد أقصى {integrity.maxTabsPerDomain} / محور
              </span>
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-[11px] font-medium text-stone-500">خفض زمن القرار (هيك)</dt>
            <dd className="text-lg font-extrabold text-emerald-700 tabular-nums">
              -{integrity.metrics.cognitiveLatencyReductionPct}%
              <span className="text-[11px] font-medium text-stone-500 mr-1.5" dir="ltr">
                {integrity.metrics.flatScanLatencyMs}ms → {integrity.metrics.domainGroupedLatencyMs}ms
              </span>
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-[11px] font-medium text-stone-500">سلامة الهيكلة</dt>
            <dd className="flex items-center gap-1.5 text-sm font-bold tabular-nums pt-0.5">
              {integrity.zeroOrphans ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-stone-900">0 يتيمة · 0 مكررة</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-amber-800">
                    {integrity.orphanTabIds.length} يتيمة · {integrity.duplicateTabIds.length} مكررة
                  </span>
                </>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {/* Filter Toolbar */}
      <section className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3.5 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث باسم الصفحة، الأداة، القانون، أو المؤشر العلمي..."
              className="w-full pr-9 pl-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-stone-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
              {(['all', 'buyer', 'seller', 'admin'] as DirectoryAudience[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedAudience(role)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedAudience === role
                      ? 'bg-white text-stone-950 shadow-xs'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  {AUDIENCE_LABELS[role]}
                </button>
              ))}
            </div>

            <select
              value={selectedKind}
              onChange={(e) => setSelectedKind(e.target.value as DirectoryKind)}
              aria-label="تصفية حسب النوع"
              className="px-3 py-2 text-[11px] font-bold bg-stone-50 border border-stone-200 rounded-xl text-stone-800 focus:outline-none focus:border-stone-900 cursor-pointer"
            >
              {(['all', 'page', 'tool', 'report', 'doc', 'protected'] as DirectoryKind[]).map(
                (kind) => (
                  <option key={kind} value={kind}>
                    النوع: {KIND_LABELS[kind]}
                  </option>
                )
              )}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-2.5 py-2 text-[11px] font-bold text-stone-600 hover:text-stone-950 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة ضبط</span>
              </button>
            )}
          </div>
        </div>

        {/* Scientific Domain Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-1 border-t border-stone-100">
          <button
            type="button"
            onClick={() => setSelectedDomain('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
              selectedDomain === 'all'
                ? 'bg-stone-900 text-amber-300'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            الكل ({entries.length})
          </button>
          {SCIENTIFIC_PLATFORM_DOMAINS.map((domain) => (
            <button
              key={domain.id}
              type="button"
              onClick={() => setSelectedDomain(domain.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                selectedDomain === domain.id
                  ? 'bg-stone-900 text-amber-300'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {domain.shortLabelAr} ({domainCounts[domain.id]})
            </button>
          ))}
        </div>
      </section>

      {/* Active Result Count */}
      <div className="flex items-center justify-between text-xs text-stone-500 px-1">
        <span className="tabular-nums">
          عرض <strong className="text-stone-900">{filteredEntries.length}</strong> عنصر في{' '}
          <strong className="text-stone-900">{groupedSections.length}</strong> محاور علمية
        </span>
        <span className="tabular-nums">{products.length} قطعة ملابس نشطة</span>
      </div>

      {/* Grouped Scientific Domain Sections */}
      {groupedSections.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 py-14 text-center space-y-2.5">
          <Package className="w-8 h-8 text-stone-300 mx-auto" />
          <p className="text-sm font-bold text-stone-800">لا توجد عناصر مطابقة للتصفية الحالية</p>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
          >
            إعادة ضبط الفلاتر وإظهار الكل
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedSections.map(({ domain, items }) => (
            <section
              key={domain.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4 break-inside-avoid"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 border-b border-stone-100 pb-3.5">
                <div className="space-y-1 max-w-3xl">
                  <h2 className="text-base sm:text-lg font-extrabold text-stone-950">
                    {domain.labelAr}
                  </h2>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {domain.governingPrincipleAr}
                  </p>
                  <p
                    className="text-[11px] font-mono text-stone-400 pt-0.5 truncate"
                    dir="ltr"
                    title={domain.formulaLabel}
                  >
                    {domain.formulaLabel}
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold text-stone-500 shrink-0 tabular-nums">
                  <span>التماسك {domain.cohesionTargetPct}%</span>
                  <span aria-hidden="true">·</span>
                  <span>{items.length} عناصر</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((item) => {
                  const cardContent = (
                    <>
                      <div className="flex items-start gap-3">
                        <span className="w-9 h-9 rounded-lg bg-stone-50 border border-stone-200 flex items-center justify-center shrink-0">
                          {item.icon}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-stone-950 truncate">
                              {item.title}
                            </span>
                            <span
                              className={`text-[10px] font-semibold shrink-0 ${
                                item.isCurrentPage
                                  ? 'text-emerald-700'
                                  : item.kind === 'protected'
                                  ? 'text-amber-800'
                                  : 'text-stone-500'
                              }`}
                            >
                              {item.kindLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-600 leading-snug line-clamp-2">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      {item.blueprint && (
                        <div className="mt-3 pt-2.5 border-t border-stone-100 space-y-0.5 text-[10.5px] leading-snug">
                          <p className="text-stone-500 line-clamp-1">
                            {item.blueprint.scientificFrameworkAr}
                          </p>
                          <p className="text-stone-800 font-semibold line-clamp-1">
                            {item.blueprint.measurableMetricAr}
                          </p>
                        </div>
                      )}
                    </>
                  );

                  if (item.isCurrentPage) {
                    return (
                      <div
                        key={item.id}
                        aria-current="page"
                        className="text-right p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 flex flex-col justify-between"
                      >
                        {cardContent}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.action}
                      className="text-right p-3.5 rounded-xl border border-stone-200 hover:border-stone-400 hover:bg-stone-50/70 transition-colors flex flex-col justify-between cursor-pointer"
                    >
                      {cardContent}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
