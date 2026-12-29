import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  ShieldCheck,
  Landmark,
  ShieldAlert,
  Share2,
  Check,
  PlusCircle,
  Store,
  Scale,
  Lock,
  Zap,
  Bell,
  Coins,
  ChevronDown,
  CheckCircle2,
  ArrowRight,
  Handshake,
  Bot,
  Globe,
  CreditCard,
  Users,
  Sparkles,
  TrendingUp,
  Megaphone,
  Vote,
  Mic,
  Volume2,
  Building2,
  Barcode,
  Cloud,
  BellRing,
  Smartphone,
  TrendingDown,
  LayoutGrid,
  UserCheck,
  Radio,
  KeyRound,
  Search,
  X,
} from 'lucide-react';
import { AllowedCurrency } from '../utils/currency';
import { ClothingCategory, SmartOrderNotification, BrowserPushPreferences } from '../types';
import { useLanguage } from '../utils/i18n';

type NavbarTabId =
  | 'catalog'
  | 'vendor'
  | 'merchant-store'
  | 'frameworks'
  | 'logistics'
  | 'arbitration'
  | 'ai-auditor'
  | 'growth'
  | 'treasury'
  | 'security'
  | 'subscriptions'
  | 'google-247'
  | 'partners-codes'
  | 'smart-bots'
  | 'baridimob'
  | 'dzbuild'
  | 'barcode'
  | 'privileges'
  | 'daily-utility'
  | 'coordinated-fetch'
  | 'stream-coordination'
  | 'hostarts-domain'
  | 'api-keys'
  | 'all-pages';

interface NavbarProps {
  activeTab: NavbarTabId;
  setActiveTab: (tab: NavbarTabId) => void;
  cartCount: number;
  openCart: () => void;
  onOpenFastEntry?: () => void;
  onOpenPublishModal?: () => void;
  onOpenLawModal?: () => void;
  onOpenAutoRegisterMerchant?: () => void;
  onOpenTermsModal?: () => void;
  onOpenIPModal?: () => void;
  onOpenMerchantCensus?: () => void;
  onOpenVisitorsCensus?: () => void;
  onOpenRevenuesCensus?: () => void;
  onOpenSuggestionsModal?: () => void;
  onOpenEconomicModelModal?: () => void;
  onOpenFounderContact?: () => void;
  onOpenDemocraticProfitLaw?: () => void;
  onOpenNeutralityCharter?: () => void;
  onOpenLegalSanitization?: () => void;
  onOpenVoiceSearch?: () => void;
  onOpenSmartNotificationsHub?: () => void;
  onOpenStockAlertHub?: () => void;
  onOpenPriceWatchBot?: () => void;
  trackedWatchesCount?: number;
  onOpenGoogleCloneHub?: () => void;
  onOpenOwnerStatutoryGate?: () => void;
  onOpenCraftsmenSuite?: () => void;
  onOpenDemandPredictor?: () => void;
  onOpenStatutoryComplianceGate?: () => void;
  onOpenStatePartnership?: () => void;
  onOpenRealWorldSuite?: () => void;
  onOpenAIRolloutDirector?: () => void;
  onOpenAutoMerchantAcceptanceHub?: () => void;
  activeUserSession?: any;
  allowedCurrency?: AllowedCurrency;
  setAllowedCurrency?: (c: AllowedCurrency) => void;
  notifications?: SmartOrderNotification[];
  browserPushPrefs?: BrowserPushPreferences;
  onEnableBrowserPush?: () => Promise<unknown>;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  selectedCategory?: 'all' | ClothingCategory;
  onSelectCategory?: (cat: 'all' | ClothingCategory) => void;
  onOpenLoginRole?: (role: 'buyer' | 'seller') => void;
  isOwnerAuthenticated?: boolean;
}

export const Navbar: React.FC<NavbarProps> = React.memo(({
  activeTab,
  setActiveTab,
  cartCount,
  openCart,
  onOpenFastEntry,
  onOpenPublishModal,
  onOpenLawModal,
  onOpenAutoRegisterMerchant,
  onOpenTermsModal,
  onOpenIPModal,
  onOpenMerchantCensus,
  onOpenVisitorsCensus,
  onOpenRevenuesCensus,
  onOpenSuggestionsModal,
  onOpenEconomicModelModal,
  onOpenFounderContact,
  onOpenDemocraticProfitLaw,
  onOpenNeutralityCharter,
  onOpenLegalSanitization,
  onOpenVoiceSearch,
  onOpenSmartNotificationsHub,
  onOpenStockAlertHub,
  onOpenPriceWatchBot,
  trackedWatchesCount = 0,
  onOpenGoogleCloneHub,
  onOpenOwnerStatutoryGate,
  onOpenCraftsmenSuite,
  onOpenDemandPredictor,
  onOpenStatutoryComplianceGate,
  onOpenStatePartnership,
  onOpenRealWorldSuite,
  onOpenAIRolloutDirector,
  onOpenAutoMerchantAcceptanceHub,
  activeUserSession,
  notifications = [],
  browserPushPrefs,
  onEnableBrowserPush,
  searchQuery = '',
  onSearchChange,
  selectedCategory = 'all',
  onSelectCategory,
  onOpenLoginRole,
  isOwnerAuthenticated = false,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [isCurrencyMenuOpen, setIsCurrencyMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [isLoginMenuOpen, setIsLoginMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const { language, setLanguage, t, dir } = useLanguage();

  const unreadNotifCount = notifications.filter((n) => !n.read).length || notifications.length;

  const closeAllMenus = () => {
    setIsCurrencyMenuOpen(false);
    setIsNotifMenuOpen(false);
    setIsLangMenuOpen(false);
    setIsToolsMenuOpen(false);
    setIsLoginMenuOpen(false);
  };

  const handleSelectClothingCategory = (cat: 'all' | ClothingCategory) => {
    onSelectCategory?.(cat);
    setActiveTab('catalog');
    closeAllMenus();
    const el = document.getElementById('catalog-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        closeAllMenus();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAllMenus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleCopyLink = () => {
    const sharedCanonicalUrl = 'https://souq-alanaqadz.com';
    const rawOrigin =
      typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null'
        ? window.location.origin
        : sharedCanonicalUrl;
    const liveUrl =
      rawOrigin.includes('ais-dev-') || rawOrigin.includes('localhost') || rawOrigin.startsWith('http://127.')
        ? sharedCanonicalUrl
        : rawOrigin;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(liveUrl).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const navigateTab = (tab: NavbarTabId) => {
    setActiveTab(tab);
    closeAllMenus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runToolAction = (fn?: () => void) => {
    closeAllMenus();
    fn?.();
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200"
      dir={dir}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clean 3-Zone Top Bar */}
        <div className="flex items-center justify-between gap-4 lg:gap-8 h-16 sm:h-18">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTab('catalog')}
            className="flex items-center gap-2.5 text-start group rounded-lg shrink-0 whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded-lg bg-stone-900 text-amber-400 flex items-center justify-center font-black text-xs tracking-tight shrink-0">
              DZ
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-stone-900 group-hover:text-amber-800 transition-colors whitespace-nowrap">
                {t.brandName}
              </span>
              {language === 'ar' && (
                <span className="text-[10px] font-semibold tracking-wider text-stone-500 mt-0.5 whitespace-nowrap">
                  Alanaqa
                </span>
              )}
            </span>
          </button>

          {/* Zone 2: Clothing Categories + Primary Links + Discreet Admin Menu */}
          <nav className="hidden lg:flex items-center gap-4 text-xs font-bold text-stone-600" aria-label="التنقل الرئيسي">
            <button
              type="button"
              onClick={() => handleSelectClothingCategory('men')}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 cursor-pointer ${
                activeTab === 'catalog' && selectedCategory === 'men'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-700'
              }`}
            >
              رجالي
            </button>
            <button
              type="button"
              onClick={() => handleSelectClothingCategory('women')}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 cursor-pointer ${
                activeTab === 'catalog' && selectedCategory === 'women'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-700'
              }`}
            >
              نسائي
            </button>
            <button
              type="button"
              onClick={() => handleSelectClothingCategory('kids')}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 cursor-pointer ${
                activeTab === 'catalog' && selectedCategory === 'kids'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-700'
              }`}
            >
              أطفال
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-stone-200 shrink-0" />
            <button
              type="button"
              onClick={() => {
                onSelectCategory?.('all');
                navigateTab('catalog');
              }}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 cursor-pointer ${
                activeTab === 'catalog' && selectedCategory === 'all'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-700'
              }`}
            >
              {t.navCatalog}
            </button>

            <button
              type="button"
              onClick={() => navigateTab('partners-codes')}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                activeTab === 'partners-codes'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-700'
              }`}
            >
              {t.navPartnerCodes}
            </button>

            <button
              type="button"
              onClick={() => navigateTab('merchant-store')}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                activeTab === 'merchant-store'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-700'
              }`}
            >
              {t.navMerchantStore}
            </button>

            <button
              type="button"
              onClick={() => navigateTab('vendor')}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                activeTab === 'vendor'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-600'
              }`}
            >
              {t.navVendor}
            </button>

            <button
              type="button"
              onClick={() => navigateTab('logistics')}
              className={`hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                activeTab === 'logistics'
                  ? 'border-stone-900 text-stone-950 font-black'
                  : 'border-transparent text-stone-600'
              }`}
            >
              {t.navLogistics}
            </button>

            {/* Discreet Management & Advanced Tools Dropdown (keeps all owner/technical pages accessible without cluttering buyers) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !isToolsMenuOpen;
                  closeAllMenus();
                  setIsToolsMenuOpen(next);
                }}
                aria-expanded={isToolsMenuOpen}
                title="إدارة المنصة والأدوات التقنية والشركاء"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isToolsMenuOpen
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>المزيد</span>
                <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${isToolsMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isToolsMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-[540px] max-w-[92vw] bg-white rounded-2xl shadow-2xl border border-stone-200 p-4 z-50 animate-fade-in text-start space-y-3.5">
                  <button
                    type="button"
                    onClick={() => navigateTab('all-pages')}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-black flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <LayoutGrid className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>الدليل العلمي الشامل (كل الصفحات والأدوات في صفحة واحدة)</span>
                    </span>
                    <ArrowRight className="w-4 h-4 rotate-180 shrink-0" />
                  </button>

                  {/* 4 Balanced Groups — Canonical Order & Miller's Law (5 items each, all 18 remaining pages, zero duplicates) */}
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    {/* Group 1: Google, Growth & AI */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-black text-stone-500 px-2 pb-1 border-b border-stone-100">
                        ڨوڨل والنمو والذكاء
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTab('google-247')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-900 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Cloud className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>{t.navGoogle247}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('coordinated-fetch')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>جلب جديد منسق</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('growth')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>{t.navGrowth}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('ai-auditor')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Bot className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>{t.navAiAuditor}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('smart-bots')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Bot className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span>{t.navSmartBots}</span>
                      </button>
                    </div>

                    {/* Group 2: Finance, Treasury & Privileges */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-black text-stone-500 px-2 pb-1 border-b border-stone-100">
                        المالية والاشتراكات والامتيازات
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTab('subscriptions')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-900 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{t.navSubscriptions}</span>
                      </button>
                      {isOwnerAuthenticated ? (
                        <>
                          <button
                            type="button"
                            onClick={() => navigateTab('treasury')}
                            className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>{t.navTreasury}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTab('daily-utility')}
                            className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <TrendingUp className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>العوائد اليومية</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigateTab('treasury')}
                          className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-500 font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span>لوحة الأدمن (محمية برمز)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigateTab('baridimob')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>بريدي موب والبريد</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('privileges')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>امتيازات المنصة</span>
                      </button>
                    </div>

                    {/* Group 3: Tech Partners & Security */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-black text-stone-500 px-2 pb-1 border-b border-stone-100">
                        الشركاء التقنيون والأمان
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTab('stream-coordination')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-900 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Radio className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>تنسيق Stream</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('hostarts-domain')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>نطاق souq-alanaqadz.com</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('dzbuild')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>تكامل DZBuild</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('barcode')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Barcode className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                        <span>الباركود الوطني 613</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('security')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>درع الأمان (18-07)</span>
                      </button>
                    </div>

                    {/* Group 4: Engineering, Governance & Owner */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-black text-stone-500 px-2 pb-1 border-b border-stone-100">
                        الهندسة والقانون والمالك
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTab('frameworks')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-900 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Scale className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>الأطر العلمية وهندسة المنصة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('arbitration')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Scale className="w-3.5 h-3.5 text-stone-700 shrink-0" />
                        <span>التحكيم وفض النزاعات</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('api-keys')}
                        className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-900 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>مفاتيح API الخاصة بالمنصة</span>
                      </button>
                      {onOpenOwnerStatutoryGate && (
                        <button
                          type="button"
                          onClick={() => runToolAction(onOpenOwnerStatutoryGate)}
                          className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-900 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>الملف المحمي للمالك</span>
                        </button>
                      )}
                      {onOpenLawModal && (
                        <button
                          type="button"
                          onClick={() => runToolAction(onOpenLawModal)}
                          className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Scale className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>قانون التجارة 18-05</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Disciplined Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Trilingual Language Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !isLangMenuOpen;
                  closeAllMenus();
                  setIsLangMenuOpen(next);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 transition-colors whitespace-nowrap shrink-0"
                title={t.changeLanguage}
                aria-expanded={isLangMenuOpen}
              >
                <Globe className="w-3.5 h-3.5 text-stone-700" />
                <span className="font-extrabold uppercase">
                  {language === 'ar' ? 'AR' : language === 'fr' ? 'FR' : 'EN'}
                </span>
                <ChevronDown className="w-3 h-3 text-stone-400" />
              </button>

              {isLangMenuOpen && (
                <div className="absolute left-0 sm:right-0 sm:left-auto top-full mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-stone-200 p-2 z-50 animate-fade-in text-start">
                  <div className="text-[10px] font-extrabold text-stone-400 px-2 py-1 uppercase tracking-wider">
                    {t.changeLanguage}
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setLanguage('ar');
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full text-start px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                        language === 'ar' ? 'bg-amber-50 text-amber-950 font-black' : 'hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <span>العربية (Algérie)</span>
                      {language === 'ar' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLanguage('fr');
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full text-start px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                        language === 'fr' ? 'bg-amber-50 text-amber-950 font-black' : 'hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <span>Français</span>
                      {language === 'fr' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLanguage('en');
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full text-start px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                        language === 'en' ? 'bg-amber-50 text-amber-950 font-black' : 'hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <span>English</span>
                      {language === 'en' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Currency context kept unobtrusively inside prices & footer (removed heavy badge from top bar) */}
            {isCurrencyMenuOpen && null}

            {/* Quick Voice Search Trigger */}
            {onOpenVoiceSearch && (
              <button
                type="button"
                onClick={() => runToolAction(onOpenVoiceSearch)}
                className="inline-flex items-center justify-center p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors shrink-0"
                title="بحث صوتي بالدارجة الجزائرية والعربية"
                aria-label="بحث صوتي ذكي"
              >
                <Mic className="w-4 h-4 text-rose-600" />
              </button>
            )}

            {/* Smart Order Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const next = !isNotifMenuOpen;
                  closeAllMenus();
                  setIsNotifMenuOpen(next);
                }}
                className="relative inline-flex items-center justify-center p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-900 transition-colors shrink-0"
                title="إشعارات حالة الطلبات الذكية"
                aria-label="الإشعارات الذكية"
                aria-expanded={isNotifMenuOpen}
              >
                <Bell className="w-4 h-4 text-stone-800" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black min-w-4 h-4 px-1 rounded-full flex items-center justify-center tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {isNotifMenuOpen && (
                <div className="absolute left-0 sm:right-0 sm:left-auto top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-stone-200 p-4 z-50 animate-fade-in text-right">
                  <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-600" />
                      <span className="font-extrabold text-xs text-stone-900">الإشعارات الذكية وحالة الطلب</span>
                    </div>
                    <span className="text-[10px] text-stone-500 font-bold tabular-nums">
                      {notifications.length} تنبيهات
                    </span>
                  </div>

                  {onOpenSmartNotificationsHub && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotifMenuOpen(false);
                        onOpenSmartNotificationsHub();
                      }}
                      className="w-full my-2 p-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl text-xs font-black transition-colors flex items-center justify-between"
                    >
                      <span className="flex items-center gap-1.5">
                        <Bell className="w-4 h-4 text-stone-950" />
                        <span>فتح مركز الإشعارات والبريد الصوتي</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {browserPushPrefs && browserPushPrefs.permission !== 'unsupported' && (
                    <div className="mb-2 p-2 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-stone-700 flex items-center gap-1.5">
                        <BellRing
                          className={`w-3.5 h-3.5 ${
                            browserPushPrefs.enabled && browserPushPrefs.permission === 'granted'
                              ? 'text-emerald-600'
                              : 'text-amber-600'
                          }`}
                        />
                        <span>
                          {browserPushPrefs.enabled && browserPushPrefs.permission === 'granted'
                            ? 'إشعارات المتصفح مفعّلة ✓'
                            : browserPushPrefs.permission === 'denied'
                            ? 'إشعارات المتصفح محظورة'
                            : 'تنبيهات المتصفح (الطلب والسعر)'}
                        </span>
                      </span>
                      {!(browserPushPrefs.enabled && browserPushPrefs.permission === 'granted') &&
                        onEnableBrowserPush && (
                          <button
                            type="button"
                            onClick={() => void onEnableBrowserPush()}
                            className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] font-black shrink-0"
                          >
                            تفعيل الآن
                          </button>
                        )}
                    </div>
                  )}

                  <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto my-2 space-y-1">
                    {notifications.map((notif) => {
                      const isVoice = notif.type === 'seller_voice_message';
                      const isLiveStockOrPrice = notif.type.startsWith('stock_alert_');
                      const iconBadge =
                        isVoice || notif.statusIcon === 'mic'
                          ? '🎙️'
                          : notif.type === 'stock_alert_price_drop' || notif.statusIcon === 'tag'
                          ? '🏷️'
                          : notif.type === 'stock_alert_out_of_stock' || notif.type === 'stock_alert_low_stock'
                          ? '⏳'
                          : notif.statusIcon === 'dollar'
                          ? '💳'
                          : notif.statusIcon === 'link'
                          ? '🔗'
                          : notif.statusIcon === 'package'
                          ? '📦'
                          : notif.statusIcon === 'truck'
                          ? '🚚'
                          : '🔔';

                      return (
                        <div
                          key={notif.id}
                          onClick={() => {
                            if (onOpenSmartNotificationsHub) {
                              setIsNotifMenuOpen(false);
                              onOpenSmartNotificationsHub();
                            }
                          }}
                          className={`py-2.5 px-2 rounded-xl transition-colors flex items-start gap-2.5 cursor-pointer ${
                            isVoice || isLiveStockOrPrice
                              ? 'bg-amber-50/80 hover:bg-amber-100/80'
                              : 'hover:bg-stone-50'
                          }`}
                        >
                          <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 bg-stone-100">
                            {iconBadge}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-extrabold text-xs text-stone-900 truncate">{notif.title}</span>
                              <span className="text-[10px] text-stone-400 shrink-0">{notif.timestamp}</span>
                            </div>
                            <p className="text-[11px] text-stone-600 leading-snug mt-0.5">{notif.message}</p>
                            {isVoice && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 mt-1">
                                <Volume2 className="w-3 h-3 text-amber-800" />
                                <span>انقر للاستماع للرد الصوتي</span>
                              </span>
                            )}
                            {notif.trackingCode && !isVoice && (
                              <span className="inline-block text-[10px] font-mono font-bold text-stone-500 mt-1">
                                {notif.trackingCode}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => navigateTab('logistics')}
                      className="w-full py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>عرض سجل الطلبات والمتابعة الكاملة</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Compact Desktop Search Input */}
            {onSearchChange && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setActiveTab('catalog');
                  const el = document.getElementById('catalog-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="hidden xl:flex items-center relative w-48 shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    if (activeTab !== 'catalog' && e.target.value.trim().length > 0) {
                      setActiveTab('catalog');
                    }
                  }}
                  placeholder="ابحث عن ملابس أو متجر..."
                  aria-label="البحث عن ملابس أو متجر"
                  className="w-full pr-8 pl-6 py-1.5 text-xs bg-stone-100 focus:bg-white border border-stone-200 focus:border-stone-900 rounded-xl text-stone-900 placeholder:text-stone-500 focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="مسح البحث"
                    className="absolute left-2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </form>
            )}

            {/* Login Dropdown: Buyer / Seller */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  if (onOpenLoginRole) {
                    const next = !isLoginMenuOpen;
                    closeAllMenus();
                    setIsLoginMenuOpen(next);
                  } else {
                    onOpenFastEntry?.();
                  }
                }}
                aria-expanded={isLoginMenuOpen}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeUserSession
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-stone-100 hover:bg-stone-200 text-stone-900'
                }`}
                title="تسجيل الدخول كمشتري أو بائع"
              >
                <UserCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                {activeUserSession ? (
                  <span className="truncate max-w-[100px]">{activeUserSession.name || 'حساب مفعل'}</span>
                ) : (
                  <span>دخول: مشتري / بائع</span>
                )}
                {onOpenLoginRole && <ChevronDown className="w-3 h-3 text-stone-500 shrink-0" />}
              </button>

              {isLoginMenuOpen && onOpenLoginRole && (
                <div className="absolute left-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-2xl border border-stone-200 p-2 z-50 text-start space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      closeAllMenus();
                      onOpenLoginRole('buyer');
                    }}
                    className="w-full text-start px-3 py-2 rounded-xl text-xs font-bold text-stone-900 hover:bg-stone-100 flex items-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>تسجيل الدخول كمشتري</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeAllMenus();
                      onOpenLoginRole('seller');
                    }}
                    className="w-full text-start px-3 py-2 rounded-xl text-xs font-bold text-stone-900 hover:bg-amber-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Store className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>تسجيل الدخول / إنشاء حساب تاجر أو حرفي</span>
                  </button>
                </div>
              )}
            </div>

            {/* Share Platform Link */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 text-xs font-bold rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors whitespace-nowrap shrink-0"
              title="نسخ الرابط لمشاركته"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{language === 'ar' ? 'تم النسخ' : language === 'fr' ? 'Copié' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">مشاركة</span>
                </>
              )}
            </button>

            {/* Direct Merchant Product Publishing Button */}
            {onOpenPublishModal && (
              <button
                type="button"
                onClick={onOpenPublishModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-black rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 transition-colors whitespace-nowrap shrink-0"
                title="نشر سلعة ملابس جديدة في المنصة (صلاحيات بيع الملابس فقط)"
              >
                <PlusCircle className="w-4 h-4 text-stone-950" />
                <span className="hidden sm:inline">{t.publishOffer}</span>
              </button>
            )}

            {/* Primary Cart Button */}
            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
              aria-label="عرض سلة التسوق"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{t.cart}</span>
              {cartCount > 0 && (
                <span className="bg-amber-400 text-stone-950 text-[10px] font-black px-1.5 py-0.2 rounded-full tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {onSearchChange && (
          <div className="xl:hidden pb-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveTab('catalog');
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="relative flex items-center"
            >
              <Search className="w-3.5 h-3.5 text-stone-400 absolute right-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeTab !== 'catalog' && e.target.value.trim().length > 0) {
                    setActiveTab('catalog');
                  }
                }}
                placeholder="ابحث عن ملابس، مقاس أو اسم المتجر..."
                aria-label="البحث في الكتالوج"
                className="w-full pr-9 pl-7 py-2 text-xs bg-stone-100 focus:bg-white border border-stone-200 focus:border-stone-900 rounded-xl text-stone-900 placeholder:text-stone-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
          </div>
        )}

        {/* Compact Mobile Buyer & Seller Navigation Bar */}
        <div className="flex lg:hidden items-center gap-2 overflow-x-auto py-2 border-t border-stone-100 text-xs font-bold scrollbar-none">
          <button
            type="button"
            onClick={() => handleSelectClothingCategory('men')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'catalog' && selectedCategory === 'men'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            رجالي
          </button>
          <button
            type="button"
            onClick={() => handleSelectClothingCategory('women')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'catalog' && selectedCategory === 'women'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            نسائي
          </button>
          <button
            type="button"
            onClick={() => handleSelectClothingCategory('kids')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'catalog' && selectedCategory === 'kids'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            أطفال
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCategory?.('all');
              navigateTab('catalog');
            }}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'catalog' && selectedCategory === 'all'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            {t.navCatalog}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('partners-codes')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'partners-codes'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            {t.navPartnerCodes}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('merchant-store')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'merchant-store'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            {t.navMerchantStore}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('vendor')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'vendor'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            {t.navVendor}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('logistics')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 ${
              activeTab === 'logistics'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-800'
            }`}
          >
            {t.navLogistics}
          </button>
          <button
            type="button"
            onClick={() => (onOpenLoginRole ? onOpenLoginRole('seller') : onOpenFastEntry?.())}
            className="whitespace-nowrap px-3 py-1.5 rounded-lg bg-amber-100 text-amber-950 shrink-0"
          >
            {activeUserSession ? activeUserSession.name || 'لوحتي' : 'دخول / حساب تاجر أو حرفي'}
          </button>
          <button
            type="button"
            onClick={() => navigateTab('all-pages')}
            className={`whitespace-nowrap px-3 py-1.5 rounded-lg shrink-0 inline-flex items-center gap-1 ${
              activeTab === 'all-pages'
                ? 'bg-stone-900 text-amber-300 font-black'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>المزيد</span>
          </button>
        </div>
      </div>
    </header>
  );
});
