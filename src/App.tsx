import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { WorkspaceRoleBar, WorkspaceAudienceRole } from './components/WorkspaceRoleBar';
import { PartnerClothingEntryHub } from './components/PartnerClothingEntryHub';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { safeReadJsonBody } from './utils/safeFetchJson';
import { getInMemoryOwnerSessionToken, getPrivilegedAuthHeaders } from './utils/ownerSecurity';
import { lazyWithRetry } from './utils/lazyWithRetry';
import type { FounderBroadcast } from './components/FounderCommunicationModal';
import type { CartItem } from './components/CartDrawer';

const ProductCatalog = lazyWithRetry(() => import('./components/ProductCatalog').then((m) => ({ default: m.ProductCatalog })), 'ProductCatalog');
const DashboardNetRevenueStrip = lazyWithRetry(() => import('./components/DashboardNetRevenueStrip').then((m) => ({ default: m.DashboardNetRevenueStrip })), 'DashboardNetRevenueStrip');
const PlatformActivationBenefitAiStrip = lazyWithRetry(() => import('./components/PlatformActivationBenefitAiStrip').then((m) => ({ default: m.PlatformActivationBenefitAiStrip })), 'PlatformActivationBenefitAiStrip');
const PlatformTelemetryStats = lazyWithRetry(() => import('./components/PlatformTelemetryStats').then((m) => ({ default: m.PlatformTelemetryStats })), 'PlatformTelemetryStats');
const PlatformLinkAndAcquisitionCard = lazyWithRetry(() =>
  import('./components/PlatformLinkAndAcquisitionCard').then((m) => ({ default: m.PlatformLinkAndAcquisitionCard })), 'PlatformLinkAndAcquisitionCard'
);
const PlatformSolutionsAndRemediationHub = lazyWithRetry(() =>
  import('./components/PlatformSolutionsAndRemediationHub').then((m) => ({
    default: m.PlatformSolutionsAndRemediationHub,
  })), 'PlatformSolutionsAndRemediationHub'
);

const LegalBotAdvisor = lazyWithRetry(() => import('./components/LegalBotAdvisor').then((m) => ({ default: m.LegalBotAdvisor })), 'LegalBotAdvisor');

const VendorPortal = lazyWithRetry(() => import('./components/VendorPortal').then((m) => ({ default: m.VendorPortal })), 'VendorPortal');
const MerchantStorePage = lazyWithRetry(() => import('./components/MerchantStorePage').then((m) => ({ default: m.MerchantStorePage })), 'MerchantStorePage');
const LogisticsTracker = lazyWithRetry(() => import('./components/LogisticsTracker').then((m) => ({ default: m.LogisticsTracker })), 'LogisticsTracker');
const NeutralArbitrationHub = lazyWithRetry(() => import('./components/NeutralArbitrationHub').then((m) => ({ default: m.NeutralArbitrationHub })), 'NeutralArbitrationHub');
const AIAuditorCenter = lazyWithRetry(() => import('./components/AIAuditorCenter').then((m) => ({ default: m.AIAuditorCenter })), 'AIAuditorCenter');
const ScientificFrameworks = lazyWithRetry(() => import('./components/ScientificFrameworks').then((m) => ({ default: m.ScientificFrameworks })), 'ScientificFrameworks');
const GrowthCenter = lazyWithRetry(() => import('./components/GrowthCenter').then((m) => ({ default: m.GrowthCenter })), 'GrowthCenter');
const PlatformTreasuryHub = lazyWithRetry(() => import('./components/PlatformTreasuryHub').then((m) => ({ default: m.PlatformTreasuryHub })), 'PlatformTreasuryHub');
const SecurityShieldHub = lazyWithRetry(() => import('./components/SecurityShieldHub').then((m) => ({ default: m.SecurityShieldHub })), 'SecurityShieldHub');
const SubscriptionPlansHub = lazyWithRetry(() => import('./components/SubscriptionPlansHub').then((m) => ({ default: m.SubscriptionPlansHub })), 'SubscriptionPlansHub');
const GooglePartnershipAndAutonomous247Hub = lazyWithRetry(() => import('./components/GooglePartnershipAndAutonomous247Hub').then((m) => ({ default: m.GooglePartnershipAndAutonomous247Hub })), 'GooglePartnershipAndAutonomous247Hub');
const PartnersAndCodesHub = lazyWithRetry(() => import('./components/PartnersAndCodesHub').then((m) => ({ default: m.PartnersAndCodesHub })), 'PartnersAndCodesHub');
const SmartSearchAndBotFleetHub = lazyWithRetry(() => import('./components/SmartSearchAndBotFleetHub').then((m) => ({ default: m.SmartSearchAndBotFleetHub })), 'SmartSearchAndBotFleetHub');
const BaridiMobIntegrationHub = lazyWithRetry(() => import('./components/BaridiMobIntegrationHub').then((m) => ({ default: m.BaridiMobIntegrationHub })), 'BaridiMobIntegrationHub');
const DZBuildIntegrationHub = lazyWithRetry(() => import('./components/DZBuildIntegrationHub').then((m) => ({ default: m.DZBuildIntegrationHub })), 'DZBuildIntegrationHub');
const BarcodeAuthenticationHub = lazyWithRetry(() => import('./components/BarcodeAuthenticationHub').then((m) => ({ default: m.BarcodeAuthenticationHub })), 'BarcodeAuthenticationHub');
const PlatformPrivilegesHub = lazyWithRetry(() => import('./components/PlatformPrivilegesHub').then((m) => ({ default: m.PlatformPrivilegesHub })), 'PlatformPrivilegesHub');
const DailyUtilityHub = lazyWithRetry(() => import('./components/DailyUtilityHub').then((m) => ({ default: m.DailyUtilityHub })), 'DailyUtilityHub');
const CoordinatedNewFetchHub = lazyWithRetry(() => import('./components/CoordinatedNewFetchHub').then((m) => ({ default: m.CoordinatedNewFetchHub })), 'CoordinatedNewFetchHub');
const StreamCoordinationHub = lazyWithRetry(() => import('./components/StreamCoordinationHub').then((m) => ({ default: m.StreamCoordinationHub })), 'StreamCoordinationHub');
const HostartsDomainHub = lazyWithRetry(() => import('./components/HostartsDomainHub').then((m) => ({ default: m.HostartsDomainHub })), 'HostartsDomainHub');
const PlatformApiKeysHub = lazyWithRetry(() => import('./components/PlatformApiKeysHub').then((m) => ({ default: m.PlatformApiKeysHub })), 'PlatformApiKeysHub');

// Lazy-loaded on-demand modals & drawers for rapid initial load
const ProductDetailModal = lazyWithRetry(() => import('./components/ProductDetailModal').then((m) => ({ default: m.ProductDetailModal })), 'ProductDetailModal');
const MerchantPublishModal = lazyWithRetry(() => import('./components/MerchantPublishModal').then((m) => ({ default: m.MerchantPublishModal })), 'MerchantPublishModal');
const AlgerianLawModal = lazyWithRetry(() => import('./components/AlgerianLawModal').then((m) => ({ default: m.AlgerianLawModal })), 'AlgerianLawModal');
const NonNegotiableTermsModal = lazyWithRetry(() => import('./components/NonNegotiableTermsModal').then((m) => ({ default: m.NonNegotiableTermsModal })), 'NonNegotiableTermsModal');
const AutoMerchantRegistrationModal = lazyWithRetry(() => import('./components/AutoMerchantRegistrationModal').then((m) => ({ default: m.AutoMerchantRegistrationModal })), 'AutoMerchantRegistrationModal');
const IntellectualPropertyModal = lazyWithRetry(() => import('./components/IntellectualPropertyModal').then((m) => ({ default: m.IntellectualPropertyModal })), 'IntellectualPropertyModal');
const MerchantCensusModal = lazyWithRetry(() => import('./components/MerchantCensusModal').then((m) => ({ default: m.MerchantCensusModal })), 'MerchantCensusModal');
const VisitorsCensusModal = lazyWithRetry(() => import('./components/VisitorsCensusModal').then((m) => ({ default: m.VisitorsCensusModal })), 'VisitorsCensusModal');
const PlatformRevenuesAndUtilityCensusModal = lazyWithRetry(() => import('./components/PlatformRevenuesAndUtilityCensusModal').then((m) => ({ default: m.PlatformRevenuesAndUtilityCensusModal })), 'PlatformRevenuesAndUtilityCensusModal');
const CommunitySuggestionsModal = lazyWithRetry(() => import('./components/CommunitySuggestionsModal').then((m) => ({ default: m.CommunitySuggestionsModal })), 'CommunitySuggestionsModal');
const ScientificEconomicModelModal = lazyWithRetry(() => import('./components/ScientificEconomicModelModal').then((m) => ({ default: m.ScientificEconomicModelModal })), 'ScientificEconomicModelModal');
const FastEntryModal = lazyWithRetry(() => import('./components/FastEntryModal').then((m) => ({ default: m.FastEntryModal })), 'FastEntryModal');
const FounderCommunicationModal = lazyWithRetry(() => import('./components/FounderCommunicationModal').then((m) => ({ default: m.FounderCommunicationModal })), 'FounderCommunicationModal');
const DemocraticProfitLawModal = lazyWithRetry(() => import('./components/DemocraticProfitLawModal').then((m) => ({ default: m.DemocraticProfitLawModal })), 'DemocraticProfitLawModal');
const PlatformNeutralityCharterModal = lazyWithRetry(() => import('./components/PlatformNeutralityCharterModal').then((m) => ({ default: m.PlatformNeutralityCharterModal })), 'PlatformNeutralityCharterModal');
const SellerContactAndCallbackModal = lazyWithRetry(() => import('./components/SellerContactAndCallbackModal').then((m) => ({ default: m.SellerContactAndCallbackModal })), 'SellerContactAndCallbackModal');
const AlgerianLegalSanitizationModal = lazyWithRetry(() => import('./components/AlgerianLegalSanitizationModal').then((m) => ({ default: m.AlgerianLegalSanitizationModal })), 'AlgerianLegalSanitizationModal');
const VoiceSearchModal = lazyWithRetry(() => import('./components/VoiceSearchEngine').then((m) => ({ default: m.VoiceSearchModal })), 'VoiceSearchModal');
const CartDrawer = lazyWithRetry(() => import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer })), 'CartDrawer');
const SmartNotificationsHub = lazyWithRetry(() => import('./components/SmartNotificationsHub').then((m) => ({ default: m.SmartNotificationsHub })), 'SmartNotificationsHub');
const PriceWatchBot = lazyWithRetry(() => import('./components/PriceWatchBot').then((m) => ({ default: m.PriceWatchBot })), 'PriceWatchBot');
const SimulatedPushBannerStack = lazyWithRetry(() => import('./components/SimulatedPushBannerStack').then((m) => ({ default: m.SimulatedPushBannerStack })), 'SimulatedPushBannerStack');
const StockAlertHub = lazyWithRetry(() => import('./components/StockAlertHub').then((m) => ({ default: m.StockAlertHub })), 'StockAlertHub');
const GooglePlatformCloneHub = lazyWithRetry(() => import('./components/GooglePlatformCloneHub').then((m) => ({ default: m.GooglePlatformCloneHub })), 'GooglePlatformCloneHub');
const MerchantImageStudioModal = lazyWithRetry(() => import('./components/MerchantImageStudioModal').then((m) => ({ default: m.MerchantImageStudioModal })), 'MerchantImageStudioModal');
const InPlatformOwnerStatutoryGateModal = lazyWithRetry(() => import('./components/InPlatformOwnerStatutoryGateModal').then((m) => ({ default: m.InPlatformOwnerStatutoryGateModal })), 'InPlatformOwnerStatutoryGateModal');
const CraftsmenProtectionAndNodeBotsSuiteModal = lazyWithRetry(() => import('./components/CraftsmenProtectionAndNodeBotsSuiteModal').then((m) => ({ default: m.CraftsmenProtectionAndNodeBotsSuiteModal })), 'CraftsmenProtectionAndNodeBotsSuiteModal');
const SmartOrderDemandPredictor = lazyWithRetry(() => import('./components/SmartOrderDemandPredictor').then((m) => ({ default: m.SmartOrderDemandPredictor })), 'SmartOrderDemandPredictor');
const StatutoryComplianceGate = lazyWithRetry(() => import('./components/StatutoryComplianceGate').then((m) => ({ default: m.StatutoryComplianceGate })), 'StatutoryComplianceGate');
const SovereignStatePartnershipModal = lazyWithRetry(() => import('./components/SovereignStatePartnershipModal').then((m) => ({ default: m.SovereignStatePartnershipModal })), 'SovereignStatePartnershipModal');
const RealWorldBaridiMobAutoEntrepreneurSuite = lazyWithRetry(() => import('./components/RealWorldBaridiMobAutoEntrepreneurSuite').then((m) => ({ default: m.RealWorldBaridiMobAutoEntrepreneurSuite })), 'RealWorldBaridiMobAutoEntrepreneurSuite');
const AIGuidedGradualRolloutDirector = lazyWithRetry(() => import('./components/AIGuidedGradualRolloutDirector').then((m) => ({ default: m.AIGuidedGradualRolloutDirector })), 'AIGuidedGradualRolloutDirector');
const AutoMerchantAcceptanceAndBuyerMagnetHub = lazyWithRetry(() => import('./components/AutoMerchantAcceptanceAndBuyerMagnetHub').then((m) => ({ default: m.AutoMerchantAcceptanceAndBuyerMagnetHub })), 'AutoMerchantAcceptanceAndBuyerMagnetHub');
const MerchantQuickModals = lazyWithRetry(() =>
  import('./components/MerchantQuickModals').then((m) => ({ default: m.MerchantQuickModals })), 'MerchantQuickModals'
);
const PlatformFooter = lazyWithRetry(() =>
  import('./components/PlatformFooter').then((m) => ({ default: m.PlatformFooter })), 'PlatformFooter'
);
const AllPagesDirectoryFileView = lazyWithRetry(() =>
  import('./components/AllPagesDirectoryFileView').then((m) => ({ default: m.AllPagesDirectoryFileView })), 'AllPagesDirectoryFileView'
);
const LegalIntermediaryPagesModal = lazyWithRetry(() =>
  import('./components/LegalIntermediaryPagesModal').then((m) => ({ default: m.LegalIntermediaryPagesModal })), 'LegalIntermediaryPagesModal'
);
import type { LegalPageDocId } from './config/marketplaceConfig';
import { 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_DISPUTES, 
  INITIAL_SCAN_REPORT,
  INITIAL_SMART_NOTIFICATIONS,
  ALGERIAN_MERCHANT_PROFILES,
  VENDOR_REPUTATIONS
} from './data/mockData';
import { Product, Order, DisputeCase, ClothingCategory, SaleType, PeriodicScanReport, MerchantProfile, SmartOrderNotification } from './types';
import { AllowedCurrency } from './utils/currency';
import { linkActivePromoCode } from './utils/promoCodes';
import { useRealTimeNotificationEngine } from './hooks/useRealTimeNotificationEngine';
import { OfflineContinuityBar } from './components/OfflineContinuityBar';
import { runSilentZeroFootprintClientCleanup, enforceUniqueNavTabs, inspectAndDeduplicateUiDom } from './utils/runtimeAutoHealer';
import {
  SCIENTIFIC_PLATFORM_DOMAINS,
  ScientificDomainId,
  getDomainForTab,
} from './utils/platformScientificArchitecture';
import { Store, Zap, Users, TrendingUp, Sparkles, MessageCircle, Megaphone, ArrowUp, Flame, AlertTriangle, Star, Clock } from 'lucide-react';

type AppTabId =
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

const VALID_APP_TABS = new Set<AppTabId>([
  'catalog',
  'vendor',
  'merchant-store',
  'frameworks',
  'logistics',
  'arbitration',
  'ai-auditor',
  'growth',
  'treasury',
  'security',
  'subscriptions',
  'google-247',
  'partners-codes',
  'smart-bots',
  'baridimob',
  'dzbuild',
  'barcode',
  'privileges',
  'daily-utility',
  'coordinated-fetch',
  'stream-coordination',
  'hostarts-domain',
  'api-keys',
  'all-pages',
]);

const APP_TAB_TITLES: Record<AppTabId, string> = {
  catalog: 'واجهة الملابس والشركاء · المشتري والتاجر والمصنع',
  'partners-codes': 'الشركاء وأكواد المزايا',
  'merchant-store': 'متاجر التجار والمصانع المعتمدة',
  vendor: 'بوابة التاجر والمصنع',
  logistics: 'تتبع الشحن 58 ولاية',
  'google-247': 'شراكة ڨوڨل والعمل التلقائي',
  subscriptions: 'الباقات والاشتراكات',
  frameworks: 'الأطر العلمية وهندسة المنصة',
  treasury: 'الخزينة وتوزيع الأرباح',
  'daily-utility': 'العوائد اليومية المشتركة',
  baridimob: 'مطابقة إشعارات بريدي موب',
  'coordinated-fetch': 'جلب جديد منسق (ڨوڨل + شركاء + AI + روبوتات)',
  growth: 'مركز النمو واستقطاب التجار',
  privileges: 'امتيازات المنصة الحصرية',
  'ai-auditor': 'المدقق الذكي الدوري',
  'smart-bots': 'أسطول البوتات والبحث الذكي',
  'stream-coordination': 'تنسيق منصة Stream (القنوات الفورية وتدفق الأنشطة)',
  'hostarts-domain': 'إدارة نطاق souq-alanaqadz.com (Hostarts)',
  dzbuild: 'تكامل DZBuild المرخص',
  barcode: 'توثيق الباركود الوطني 613',
  arbitration: 'التحكيم وفض النزاعات',
  security: 'درع الأمان والحماية',
  'api-keys': 'مفاتيح API الخاصة بالمنصة (/api/v1)',
  'all-pages': 'باقي الصفحات والأدوات (ملف في صفحة واحدة)',
};

const PRIMARY_NAV_TABS = [
  { id: 'catalog', label: 'واجهة الملابس والشركاء', icon: '👕', badge: 'أولوية الدخول', highlight: true },
  { id: 'partners-codes', label: 'الشركاء وأكواد المزايا', icon: '🤝', badge: 'مشتري · تاجر · مصنع', highlight: true },
  { id: 'merchant-store', label: 'متاجر التجار والمصانع', icon: '🏬', badge: null },
  { id: 'vendor', label: 'بوابة التاجر والمصنع', icon: '🏭', badge: 'نشر سهل' },
  { id: 'logistics', label: 'تتبع الشحن 58 ولاية', icon: '🚚', badge: 'سريع' },
  { id: 'google-247', label: 'شراكة ڨوڨل 24/24', icon: '🌐', badge: 'ركيزة أساسية', highlight: true },
  { id: 'subscriptions', label: 'الباقات والاشتراكات', icon: '💎', badge: 'ركيزة أساسية', highlight: true },
  { id: 'frameworks', label: 'الأطر العلمية وهندسة المنصة', icon: '📐', badge: 'تنظيم علمي' },
  { id: 'treasury', label: 'الخزينة وتوزيع الأرباح 1%–3%', icon: '💰', badge: 'موحد' },
  { id: 'daily-utility', label: 'العوائد اليومية', icon: '📈', badge: 'تحديث يومي' },
  { id: 'baridimob', label: 'مطابقة إشعارات بريدي موب', icon: '💳', badge: 'تحقق الدفع' },
  { id: 'coordinated-fetch', label: 'جلب جديد منسق', icon: '✨', badge: 'ڨوڨل + شركاء + AI' },
  { id: 'growth', label: 'مركز النمو', icon: '📈', badge: null },
  { id: 'privileges', label: 'امتيازات المنصة الحصرية', icon: '🌟', badge: 'امتياز قانوني' },
  { id: 'ai-auditor', label: 'تدقيق ومؤشرات الذكاء الاصطناعي', icon: '🤖', badge: 'معاينة البناء' },
  { id: 'smart-bots', label: 'أسطول البوتات والبحث', icon: '⚡', badge: '24/24' },
  { id: 'stream-coordination', label: 'تنسيق Stream', icon: '📡', badge: 'بث فوري' },
  { id: 'hostarts-domain', label: 'نطاق souq-alanaqadz.com', icon: '🌐', badge: 'Hostarts' },
  { id: 'dzbuild', label: 'تكامل DZBuild', icon: '🏢', badge: 'مرخص' },
  { id: 'barcode', label: 'توثيق الباركود الوطني 613', icon: '🏷️', badge: 'GS1 DZ' },
  { id: 'arbitration', label: 'التحكيم وفض النزاعات', icon: '⚖️', badge: 'ودّي' },
  { id: 'security', label: 'درع الأمان', icon: '🛡️', badge: null },
  { id: 'api-keys', label: 'مفاتيح API الخاصة بالمنصة', icon: '🔑', badge: '/api/v1', highlight: true },
  { id: 'all-pages', label: 'الدليل الشامل (صفحة واحدة)', icon: '📑', badge: 'هيكلة علمية' },
];

function hydrateStoredMerchantsIntoRegistry(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('dz_registered_merchants');
    if (!raw) return;
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      list.forEach((m: MerchantProfile) => {
        if (m?.id) {
          ALGERIAN_MERCHANT_PROFILES[m.id] = m;
        }
      });
    }
  } catch {
    // sanitized automatically by runtimeAutoHealer
  }
}

hydrateStoredMerchantsIntoRegistry();

interface InitialRouteState {
  initialTab: AppTabId;
  initialMerchantId: string;
  initialOpenFastLogin: boolean;
  initialJoinRole: 'seller' | 'buyer' | 'factory' | null;
  initialCategory: 'all' | ClothingCategory;
  initialSaleType: 'all' | SaleType;
  initialSearchQuery: string;
  initialSource: string;
}

function resolveInitialRouteState(): InitialRouteState {
  if (typeof window === 'undefined') {
    return {
      initialTab: 'catalog',
      initialMerchantId: 'v-01',
      initialOpenFastLogin: false,
      initialJoinRole: null,
      initialCategory: 'all',
      initialSaleType: 'all',
      initialSearchQuery: '',
      initialSource: '',
    };
  }
  const params = new URLSearchParams(window.location.search);
  const storeParam = (params.get('store') || params.get('vendor') || '').trim();
  const rawTabParam = (params.get('tab') || '').trim();
  const tabParam = (
    rawTabParam === 'partners-clothing'
      ? 'catalog'
      : rawTabParam === 'api' || rawTabParam === 'api-gateway'
      ? 'api-keys'
      : rawTabParam
  ) as AppTabId;
  const codeParam = (params.get('code') || '').trim();
  const loginParam = (params.get('login') || '').trim();
  const joinParam = (params.get('join') || params.get('role') || '').trim().toLowerCase();
  const catParam = (params.get('cat') || '').trim().toLowerCase();
  const saleParam = (params.get('sale') || '').trim().toLowerCase();
  const qParam = (params.get('q') || '').trim();
  const sourceParam = (params.get('source') || params.get('ref') || '').trim();

  if (codeParam) {
    linkActivePromoCode(codeParam);
  }

  const initialJoinRole: 'seller' | 'buyer' | 'factory' | null =
    joinParam === 'factory' || joinParam === 'workshop'
      ? 'factory'
      : joinParam === 'seller' || joinParam === 'merchant'
      ? 'seller'
      : joinParam === 'buyer'
      ? 'buyer'
      : null;
  const initialCategory: 'all' | ClothingCategory =
    catParam === 'men' || catParam === 'women' || catParam === 'kids' ? catParam : 'all';
  const initialSaleType: 'all' | SaleType =
    saleParam === 'wholesale' || saleParam === 'retail' ? saleParam : 'all';

  if (storeParam) {
    return {
      initialTab: 'merchant-store',
      initialMerchantId: storeParam,
      initialOpenFastLogin: loginParam === 'store',
      initialJoinRole,
      initialCategory,
      initialSaleType,
      initialSearchQuery: qParam,
      initialSource: sourceParam,
    };
  }

  if (tabParam && VALID_APP_TABS.has(tabParam)) {
    return {
      initialTab: tabParam,
      initialMerchantId: 'v-01',
      initialOpenFastLogin: loginParam === 'store',
      initialJoinRole,
      initialCategory,
      initialSaleType,
      initialSearchQuery: qParam,
      initialSource: sourceParam,
    };
  }

  return {
    initialTab: 'catalog',
    initialMerchantId: 'v-01',
    initialOpenFastLogin: loginParam === 'store',
    initialJoinRole,
    initialCategory,
    initialSaleType,
    initialSearchQuery: qParam,
    initialSource: sourceParam,
  };
}

export default function App() {
  const initialRoute = useMemo(() => resolveInitialRouteState(), []);

  // Navigation & Tab State (Single Canonical Page per Function — zero cloned tabs)
  const [activeTab, setActiveTab] = useState<AppTabId>(initialRoute.initialTab);
  const [treasurySubTabRequest, setTreasurySubTabRequest] = useState<{
    tab: 'ledger' | 'statutory_distribution' | 'profit_distribution' | 'cashflow_simulator' | 'cloud_domain_healer' | 'withdrawal_module';
    nonce: number;
  }>({ tab: 'statutory_distribution', nonce: 0 });
  const [smartBotsInitialSubTab, setSmartBotsInitialSubTab] = useState<'ai-match-search' | 'smart-search' | 'bot-fleet'>('ai-match-search');
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>(initialRoute.initialMerchantId);
  const [merchantBotOnline, setMerchantBotOnline] = useState<boolean>(true);
  const [merchantActiveBotsCount, setMerchantActiveBotsCount] = useState<number>(6);
  const [merchantLastBotActivityTime, setMerchantLastBotActivityTime] = useState<string>('الآن (مباشر)');
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isLawModalOpen, setIsLawModalOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isAutoMerchantModalOpen, setIsAutoMerchantModalOpen] = useState(false);
  const [isIPModalOpen, setIsIPModalOpen] = useState(false);
  const [isMerchantCensusOpen, setIsMerchantCensusOpen] = useState(false);
  const [isVisitorsCensusOpen, setIsVisitorsCensusOpen] = useState(false);
  const [isRevenuesCensusOpen, setIsRevenuesCensusOpen] = useState(false);
  const [isSuggestionsModalOpen, setIsSuggestionsModalOpen] = useState(false);
  const [isEconomicModelOpen, setIsEconomicModelOpen] = useState(false);
  const [isFounderModalOpen, setIsFounderModalOpen] = useState(false);
  const [isProfitLawModalOpen, setIsProfitLawModalOpen] = useState(false);
  const [isNeutralityModalOpen, setIsNeutralityModalOpen] = useState(false);
  const [isLegalSanitizationOpen, setIsLegalSanitizationOpen] = useState(false);
  const [isVoiceSearchOpen, setIsVoiceSearchOpen] = useState(false);
  const [isSmartNotificationsHubOpen, setIsSmartNotificationsHubOpen] = useState(false);
  const [isPriceWatchBotOpen, setIsPriceWatchBotOpen] = useState(false);
  const [isStockAlertHubOpen, setIsStockAlertHubOpen] = useState(false);
  const [isGoogleCloneHubOpen, setIsGoogleCloneHubOpen] = useState(false);
  const [isImageStudioOpen, setIsImageStudioOpen] = useState(false);
  const [isOwnerStatutoryGateOpen, setIsOwnerStatutoryGateOpen] = useState(false);
  const [isCraftsmenSuiteOpen, setIsCraftsmenSuiteOpen] = useState(false);
  const [isDemandPredictorModalOpen, setIsDemandPredictorModalOpen] = useState(false);
  const [isStatutoryComplianceGateOpen, setIsStatutoryComplianceGateOpen] = useState(false);
  const [complianceTargetMerchant, setComplianceTargetMerchant] = useState<MerchantProfile | null>(null);
  const [isStatePartnershipOpen, setIsStatePartnershipOpen] = useState(false);
  const [isRealWorldSuiteOpen, setIsRealWorldSuiteOpen] = useState(false);
  const [isAIRolloutDirectorOpen, setIsAIRolloutDirectorOpen] = useState(false);
  const [isAutoMerchantAcceptanceHubOpen, setIsAutoMerchantAcceptanceHubOpen] = useState(false);
  const [callbackProduct, setCallbackProduct] = useState<Product | null>(null);
  const [isMerchantQuickChatOpen, setIsMerchantQuickChatOpen] = useState(false);
  const [isMerchantTopProductsOpen, setIsMerchantTopProductsOpen] = useState(false);
  const [isMerchantQuickStockOpen, setIsMerchantQuickStockOpen] = useState(false);
  const [showLegalBotAdvisor, setShowLegalBotAdvisor] = useState(false);

  // Fast 1-Click User Session
  const [activeUserSession, setActiveUserSession] = useState<any>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('dz_fast_user_session');
        return stored ? JSON.parse(stored) : null;
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [isFastEntryOpen, setIsFastEntryOpen] = useState(initialRoute.initialOpenFastLogin);
  const [fastEntryInitialRole, setFastEntryInitialRole] = useState<'merchant' | 'buyer'>(
    initialRoute.initialJoinRole === 'buyer' ? 'buyer' : 'merchant'
  );
  const [isOwnerAuthenticated, setIsOwnerAuthenticated] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );

  useEffect(() => {
    const syncOwnerAuth = () => setIsOwnerAuthenticated(Boolean(getInMemoryOwnerSessionToken()));
    window.addEventListener('dz_owner_security_state_changed', syncOwnerAuth);
    return () => window.removeEventListener('dz_owner_security_state_changed', syncOwnerAuth);
  }, []);

  const [legalDocModal, setLegalDocModal] = useState<{ open: boolean; doc: LegalPageDocId }>({
    open: false,
    doc: 'terms',
  });

  const [workspaceRole, setWorkspaceRole] = useState<WorkspaceAudienceRole>(() => {
    if (initialRoute.initialJoinRole === 'factory') return 'factory';
    if (initialRoute.initialJoinRole === 'seller') return 'merchant';
    if (initialRoute.initialJoinRole === 'buyer') return 'buyer';
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('dz_workspace_role_v1');
        if (saved === 'buyer' || saved === 'merchant' || saved === 'factory' || saved === 'visitor') {
          return saved;
        }
      } catch {
        // ignore storage restriction
      }
    }
    return 'buyer';
  });

  const handleWorkspaceRoleChange = useCallback((nextRole: WorkspaceAudienceRole) => {
    setWorkspaceRole(nextRole);
    try {
      localStorage.setItem('dz_workspace_role_v1', nextRole);
    } catch {
      // ignore storage restriction
    }
  }, []);

  // Filter State
  const [selectedCategory, setSelectedCategory] = useState<'all' | ClothingCategory>('all');
  const [selectedSaleType, setSelectedSaleType] = useState<'all' | SaleType>('all');
  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');
  const [selectedWilaya, setSelectedWilaya] = useState<string>('all');

  // Data Store
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [inspectionStats, setInspectionStats] = useState<Record<string, { views: number; photoInspections: number }>>({});
  const [orders, setOrders] = useState<Order[]>(() => {
    if (typeof window === 'undefined') return INITIAL_ORDERS;
    try {
      const saved = localStorage.getItem('dz_platform_orders_v1');
      if (!saved) return INITIAL_ORDERS;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter((o) => o && typeof o.id === 'string' && typeof o.productName === 'string');
        return valid.length > 0 ? valid : INITIAL_ORDERS;
      }
    } catch {
      // ignore storage corruption
    }
    return INITIAL_ORDERS;
  });
  const [disputes, setDisputes] = useState<DisputeCase[]>(() => {
    if (typeof window === 'undefined') return INITIAL_DISPUTES;
    try {
      const saved = localStorage.getItem('dz_platform_disputes_v1');
      if (!saved) return INITIAL_DISPUTES;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter((d) => d && typeof d.id === 'string' && typeof d.orderId === 'string');
        return valid.length > 0 ? valid : INITIAL_DISPUTES;
      }
    } catch {
      // ignore storage corruption
    }
    return INITIAL_DISPUTES;
  });
  const [scanReport, setScanReport] = useState<PeriodicScanReport>(INITIAL_SCAN_REPORT);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('dz_platform_orders_v1', JSON.stringify(orders));
      } catch {
        // ignore storage quota errors
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [orders]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('dz_platform_disputes_v1', JSON.stringify(disputes));
      } catch {
        // ignore storage quota errors
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [disputes]);

  // Sync merchant-published real goods & inspection telemetry from backend
  useEffect(() => {
    fetch('/api/products/published')
      .then((res) => (res.ok ? safeReadJsonBody<any>(res) : null))
      .then((data) => {
        if (data?.success) {
          if (Array.isArray(data.products) && data.products.length > 0) {
            setProducts((prev) => {
              const updatedById = new Map<string, Product>(
                data.products.map((p: Product) => [p.id, p])
              );
              const mergedExisting = prev.map((p) =>
                updatedById.has(p.id) ? { ...p, ...updatedById.get(p.id)! } : p
              );
              const existingIds = new Set(prev.map((p) => p.id));
              const newlyLoaded = data.products.filter((p: Product) => !existingIds.has(p.id));
              return [...newlyLoaded, ...mergedExisting];
            });
          }
          if (data.inspectionStats) {
            setInspectionStats(data.inspectionStats);
          }
        }
      })
      .catch(() => {});
  }, []);

  // Automatically verify single-path UI & remove any duplicated components on tab transitions (idle-deferred)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const runDedup = () => {
      try {
        inspectAndDeduplicateUiDom();
      } catch {
        // non-blocking cleanup
      }
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(runDedup, { timeout: 600 });
      return () => {
        if (typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(idleId);
        }
      };
    }
    const timer = window.setTimeout(runDedup, 350);
    return () => window.clearTimeout(timer);
  }, [activeTab]);

  // Idle-defer mounting the floating LegalBotAdvisor so its chunk does not contend with initial URL load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => setShowLegalBotAdvisor(true), { timeout: 1400 });
      return () => {
        if (typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(idleId);
        }
      };
    }
    const timer = window.setTimeout(() => setShowLegalBotAdvisor(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  // Currency & Smart Notification System (WebSocket Real-Time Engine)
  const [currentCurrency, setCurrentCurrency] = useState<AllowedCurrency>('DZD');
  const [notifications, setNotifications] = useState<SmartOrderNotification[]>(INITIAL_SMART_NOTIFICATIONS);
  const [smartHubDefaultTab, setSmartHubDefaultTab] = useState<'all' | 'live_alerts' | 'voice_mail' | 'logistics' | 'broadcasts'>('all');
  const [vendorSubTabRequest, setVendorSubTabRequest] = useState<{
    tab: 'photo-space' | 'clothing-journal' | 'calculator';
    nonce: number;
  }>({ tab: 'photo-space', nonce: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleLivePhotoPublished = (event: Event) => {
      const detail = (event as CustomEvent)?.detail;
      const incoming = detail?.product as Product | undefined;
      if (!incoming?.id) return;
      setProducts((prev) => (prev.some((p) => p.id === incoming.id) ? prev : [incoming, ...prev]));
    };
    window.addEventListener('dz_licensed_product_published', handleLivePhotoPublished);
    return () => window.removeEventListener('dz_licensed_product_published', handleLivePhotoPublished);
  }, []);

  const handleAddNotification = useCallback((newNotif: SmartOrderNotification) => {
    setNotifications((prev) => {
      if (prev.some((existing) => existing.id === newNotif.id)) {
        return prev;
      }
      return [newNotif, ...prev];
    });
  }, []);

  const handleIncomingRealTimeAlert = useCallback((incoming: SmartOrderNotification) => {
    setNotifications((prev) => {
      if (prev.some((existing) => existing.id === incoming.id)) {
        return prev;
      }
      return [incoming, ...prev];
    });
  }, []);

  const {
    subscriberId,
    wsStatus,
    connectedClientsCount,
    trackedWatches,
    liveProductOverrides,
    liveOrderStates,
    browserPushPrefs,
    simulatedPushQueue,
    simulatedPushHistory,
    isProductTracked,
    toggleTrackProduct,
    updateTrackPrefs,
    triggerProductMutation,
    updateOrderLiveProgress,
    syncOrderCheckpoint,
    enableBrowserPushNotifications,
    updateBrowserPushPrefs,
    testBrowserPushNotification,
    dismissSimulatedPush,
    clearAllSimulatedPushes,
    ingestTriggeredAlerts,
    triggerSimulatedTestPush,
  } = useRealTimeNotificationEngine({
    onAlertReceived: handleIncomingRealTimeAlert,
    onBrowserPushClicked: (notif) => {
      setSmartHubDefaultTab(notif.type.startsWith('stock_alert_') ? 'live_alerts' : 'all');
      setIsSmartNotificationsHubOpen(true);
    },
  });

  useEffect(() => {
    const syncStoreToLocalRegistry = (s: any) => {
      const id = String(s?.vendorId || s?.id || '').trim();
      if (!id || ALGERIAN_MERCHANT_PROFILES[id]) return;
      ALGERIAN_MERCHANT_PROFILES[id] = {
        id,
        storeName: String(s.storeName || 'متجر ملابس معتمد'),
        ownerName: String(s.ownerName || 'التاجر المعتمد'),
        phone: String(s.phone || '0550 00 00 00'),
        whatsappPhone: `213${String(s.phone || '0550000000').replace(/\D/g, '').slice(-9)}`,
        wilaya: String(s.wilaya || '16 - الجزائر العاصمة'),
        address: String(s.wilaya || 'الجزائر'),
        legalType: 'commercial_register',
        legalRegistrationNumber: `RC-SYNC-${id.toUpperCase()}`,
        taxNif: `NIF-SYNC-${id}`,
        bio: `${s.specialty || 'ألبسة جاهزة معتمدة'}. موثق عبر شبكة التجار بالمنصة.`,
        establishedYear: 2024,
        reputationScore: 98,
        averageRating: 4.9,
        totalReviewsCount: 1,
        completedOrdersCount: 0,
        cmComplianceRate: 100,
        verifiedAlgerianLaw: Boolean(s.verifiedAlgerianLaw ?? true),
        specialties: [String(s.specialty || 'ألبسة جاهزة')],
      };
    };

    fetch('/api/merchants/stores')
      .then((res) => safeReadJsonBody<{ success?: boolean; stores?: any[] }>(res))
      .then((data) => {
        if (data?.success && Array.isArray(data.stores)) {
          data.stores.forEach(syncStoreToLocalRegistry);
        }
      })
      .catch(() => {});

    const handleStoreSyncEvent = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (detail?.store) syncStoreToLocalRegistry(detail.store);
      if (Array.isArray(detail?.stores)) {
        detail.stores.forEach(syncStoreToLocalRegistry);
      }
    };
    window.addEventListener('dz_merchant_store_registered', handleStoreSyncEvent);
    window.addEventListener('dz_platform_updated_acquired', handleStoreSyncEvent);
    return () => {
      window.removeEventListener('dz_merchant_store_registered', handleStoreSyncEvent);
      window.removeEventListener('dz_platform_updated_acquired', handleStoreSyncEvent);
    };
  }, []);

  // Zero-footprint silent startup & runtime audit: verify build photos, prune zero-utility items, rank utility pages & delete resolved errors automatically
  const [autoPrunedProductIds, setAutoPrunedProductIds] = useState<string[]>([]);
  const [essentialUtilityTabIds, setEssentialUtilityTabIds] = useState<string[] | null>(null);
  useEffect(() => {
    let active = true;
    const executeSilentAudit = () => {
      void runSilentZeroFootprintClientCleanup({
        catalogItems: INITIAL_PRODUCTS.slice(0, 24).map((p) => ({
          id: p.id,
          name: p.name,
          image: p.image,
          stock: p.stock,
          retailPriceDZD: p.retailPriceDZD,
          fabric: p.fabric,
        })),
        onPrunedIds: (ids) => {
          if (active && ids.length > 0) {
            setAutoPrunedProductIds((prev) => Array.from(new Set([...prev, ...ids])));
          }
        },
        onEssentialTabIds: (tabIds) => {
          if (active && tabIds.length > 0) {
            setEssentialUtilityTabIds(tabIds);
          }
        },
      });
    };

    const timer = window.setTimeout(executeSilentAudit, 900);
    const onErrorHealed = () => {
      window.setTimeout(executeSilentAudit, 1200);
    };
    window.addEventListener('dz_runtime_error_healed', onErrorHealed);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener('dz_runtime_error_healed', onErrorHealed);
    };
  }, []);

  // Sync Merchant Online Indicator based on live Server Bot Fleet Activity
  useEffect(() => {
    let cancelled = false;
    const fetchMerchantBotPresence = async () => {
      try {
        const res = await fetch(
          `/api/bots/merchant-presence?vendorId=${encodeURIComponent(selectedMerchantId || 'v-01')}`
        );
        const data = await safeReadJsonBody<{
          success?: boolean;
          isOnline?: boolean;
          activeBotsCount?: number;
          lastBotActionTime?: string;
          updatedAt?: string;
        }>(res);
        if (!cancelled && data?.success) {
          setMerchantBotOnline(Boolean(data.isOnline));
          if (typeof data.activeBotsCount === 'number') {
            setMerchantActiveBotsCount(data.activeBotsCount);
          }
          if (typeof data.lastBotActionTime === 'string' && data.lastBotActionTime.trim()) {
            setMerchantLastBotActivityTime(data.lastBotActionTime.trim());
          } else if (typeof data.updatedAt === 'string' && data.updatedAt.trim()) {
            const parsedDate = new Date(data.updatedAt);
            if (!Number.isNaN(parsedDate.getTime())) {
              setMerchantLastBotActivityTime(
                parsedDate.toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })
              );
            }
          }
        }
      } catch {
        // Keep current status on transient network error
      }
    };

    void fetchMerchantBotPresence();

    const handleBotFleetWsUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.merchantPresence && detail.merchantPresence.vendorId === selectedMerchantId) {
        setMerchantBotOnline(Boolean(detail.merchantPresence.isOnline));
        if (typeof detail.merchantPresence.activeBotsCount === 'number') {
          setMerchantActiveBotsCount(detail.merchantPresence.activeBotsCount);
        }
        if (
          typeof detail.merchantPresence.lastBotActionTime === 'string' &&
          detail.merchantPresence.lastBotActionTime.trim()
        ) {
          setMerchantLastBotActivityTime(detail.merchantPresence.lastBotActionTime.trim());
        }
        return;
      }
      if (Array.isArray(detail?.bots)) {
        const activeCount = detail.bots.filter((b: any) => b.controlMode !== 'paused').length;
        const commercialBot = detail.bots.find((b: any) => b.botId === 'BOT-COMMERCIAL-01');
        const fleetActive =
          detail?.botControlConfig?.globalControlMode !== 'paused' &&
          commercialBot?.controlMode !== 'paused' &&
          activeCount > 0;
        setMerchantActiveBotsCount(activeCount);
        setMerchantBotOnline(fleetActive);
        const lastTime =
          commercialBot?.lastActionTime ||
          detail.bots.find((b: any) => typeof b?.lastActionTime === 'string' && b.lastActionTime.trim())
            ?.lastActionTime;
        if (typeof lastTime === 'string' && lastTime.trim()) {
          setMerchantLastBotActivityTime(lastTime.trim());
        }
        return;
      }
      void fetchMerchantBotPresence();
    };

    window.addEventListener('dz_bots_fleet_updated', handleBotFleetWsUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener('dz_bots_fleet_updated', handleBotFleetWsUpdate);
    };
  }, [selectedMerchantId]);

  // Merge live WebSocket order progress & financial escrow states into orders state
  const effectiveOrders = useMemo(() => {
    return orders.map((ord) => {
      const live = liveOrderStates[ord.id];
      if (!live) return ord;
      const mappedStatus: Order['status'] =
        live.deliveryStage === 'delivered'
          ? 'delivered_inspected'
          : live.deliveryStage === 'shipped'
          ? 'in_transit'
          : live.deliveryStage === 'processing'
          ? 'preparing'
          : ord.status;
      return {
        ...ord,
        escrowStatus: live.escrowStatus,
        status: mappedStatus,
        statusLabel: `${live.deliveryLabel} · ${live.escrowLabel}`,
      };
    });
  }, [orders, liveOrderStates]);

  // Zero-Intervention Autonomous Platform Rights Auto-Sync:
  // Credits any newly settled or delivered order automatically without manual action
  const autoSyncedRightsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const syncSettledOrdersIfUnlocked = () => {
      if (!getInMemoryOwnerSessionToken()) return;
      const settledOrders = effectiveOrders.filter(
        (ord) =>
          (ord.status === 'settled' ||
            ord.status === 'delivered_inspected' ||
            ord.escrowStatus === 'released_to_seller') &&
          ord.totalAmountDZD >= 100 &&
          !autoSyncedRightsRef.current.has(ord.id)
      );
      if (settledOrders.length === 0) return;

      settledOrders.forEach((ord) => {
        autoSyncedRightsRef.current.add(ord.id);
        fetch('/api/treasury/auto-rights/credit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getPrivilegedAuthHeaders(),
          },
          body: JSON.stringify({
            orderId: ord.id,
            trackingCode: ord.trackingCode,
            productName: ord.productName,
            saleType: ord.saleType,
            totalAmountDZD: ord.totalAmountDZD,
            commissionPercentage: ord.commissionPercentage,
            source: 'app_auto_settlement_sync',
          }),
        }).catch(() => {
          autoSyncedRightsRef.current.delete(ord.id);
        });
      });
    };

    syncSettledOrdersIfUnlocked();
    window.addEventListener('dz_owner_security_state_changed', syncSettledOrdersIfUnlocked);
    return () => {
      window.removeEventListener('dz_owner_security_state_changed', syncSettledOrdersIfUnlocked);
    };
  }, [effectiveOrders]);

  const handleMarkNotificationRead = useCallback((notifId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
  }, []);

  const handleMarkMultipleNotificationsRead = useCallback((notifIds: string[]) => {
    const idSet = new Set(notifIds);
    setNotifications((prev) =>
      prev.map((n) => (idSet.has(n.id) ? { ...n, read: true } : n))
    );
  }, []);

  // Merge live WebSocket product price & inventory overrides and auto-prune broken/zero-utility entries
  const effectiveProducts = useMemo(() => {
    const prunedSet = new Set(autoPrunedProductIds);
    return products
      .filter((prod) => !prunedSet.has(prod.id))
      .map((prod) => {
        const live = liveProductOverrides[prod.id];
        if (!live) return prod;
        return {
          ...prod,
          retailPriceDZD:
            prod.saleType === 'retail' ? live.currentPriceDZD : prod.retailPriceDZD,
          wholesalePriceDZD:
            prod.saleType === 'wholesale' ? live.currentPriceDZD : prod.wholesalePriceDZD,
          stock: live.stock,
        };
      });
  }, [products, liveProductOverrides, autoPrunedProductIds]);

  const [activeScientificDomain, setActiveScientificDomain] = useState<'all' | ScientificDomainId>('all');

  const activeTabDomainSpec = useMemo(() => getDomainForTab(activeTab), [activeTab]);

  const allAvailableUtilityTabs = useMemo(() => {
    const unique = enforceUniqueNavTabs(PRIMARY_NAV_TABS);
    if (!essentialUtilityTabIds || essentialUtilityTabIds.length === 0) return unique;
    const essentialSet = new Set<string>(essentialUtilityTabIds);
    essentialSet.add('catalog');
    essentialSet.add('partners-codes');
    essentialSet.add('merchant-store');
    essentialSet.add('vendor');
    essentialSet.add('logistics');
    essentialSet.add('google-247');
    essentialSet.add('subscriptions');
    essentialSet.add('frameworks');
    essentialSet.add('api-keys');
    essentialSet.add(activeTab);
    return unique.filter((t) => essentialSet.has(t.id));
  }, [essentialUtilityTabIds, activeTab]);

  const visibleUtilityNavTabs = useMemo(() => {
    if (activeScientificDomain !== 'all') {
      const unique = enforceUniqueNavTabs(PRIMARY_NAV_TABS);
      const domainSpec = SCIENTIFIC_PLATFORM_DOMAINS.find((d) => d.id === activeScientificDomain);
      if (domainSpec) {
        const domainSet = new Set<string>(domainSpec.tabIds);
        return unique.filter((t) => domainSet.has(t.id));
      }
    }
    return allAvailableUtilityTabs;
  }, [allAvailableUtilityTabs, activeScientificDomain]);

  const selectedMerchantLowStockProducts = useMemo(
    () =>
      effectiveProducts.filter(
        (p) => p.vendorId === selectedMerchantId && Number(p.stock ?? 0) < 5
      ),
    [effectiveProducts, selectedMerchantId]
  );

  const handleQuickStockUpdate = useCallback(
    async (prod: Product, nextStockRaw: number) => {
      const nextStock = Math.max(0, Math.round(Number.isFinite(nextStockRaw) ? nextStockRaw : 0));
      setProducts((prev) =>
        prev.map((item) => (item.id === prod.id ? { ...item, stock: nextStock } : item))
      );
      await triggerProductMutation({
        product: prod,
        newStock: nextStock,
        source: 'merchant_quick_stock_update',
      });
    },
    [triggerProductMutation]
  );

  // Modals & Drawers
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const resolvedSelectedProduct = useMemo(() => {
    if (!selectedProduct) return null;
    return effectiveProducts.find((p) => p.id === selectedProduct.id) || selectedProduct;
  }, [selectedProduct, effectiveProducts]);
  const [selectedDisputeForAudit, setSelectedDisputeForAudit] = useState<DisputeCase | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('dz_shopping_cart_v1');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((item) => item?.product?.id && item.quantity > 0) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem('dz_shopping_cart_v1', JSON.stringify(cartItems));
      } catch {
        // ignore storage quota errors
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [cartItems]);

  const [isScanning, setIsScanning] = useState(false);

  // Cart operations (memoized to prevent unnecessary child re-renders)
  const handleAddToCart = useCallback((
    product: Product,
    quantity: number,
    saleType: SaleType,
    selectedSize?: string,
    selectedColor?: string,
    unitPriceOverrideDZD?: number
  ) => {
    const targetSize = selectedSize || product.sizes[0] || 'M';
    const targetColor = selectedColor || product.colors[0] || 'عادي';
    const normalizedOverride =
      typeof unitPriceOverrideDZD === 'number' && Number.isFinite(unitPriceOverrideDZD) && unitPriceOverrideDZD > 0
        ? Math.round(unitPriceOverrideDZD)
        : undefined;

    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.saleType === saleType &&
          item.selectedSize === targetSize &&
          item.selectedColor === targetColor &&
          (item.unitPriceOverrideDZD ?? undefined) === normalizedOverride
      );
      if (existingIdx > -1) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          product,
          quantity,
          saleType,
          selectedSize: targetSize,
          selectedColor: targetColor,
          ...(normalizedOverride ? { unitPriceOverrideDZD: normalizedOverride } : {}),
        },
      ];
    });
  }, []);

  const handleUpdateQuantity = useCallback((index: number, newQty: number) => {
    setCartItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, quantity: Math.max(1, newQty) } : item))
    );
  }, []);

  const handleRemoveItem = useCallback((index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Vendor operations
  const handleAddProduct = useCallback((newProduct: Product) => {
    setProducts((prev) =>
      prev.some((p) => p.id === newProduct.id)
        ? prev.map((p) => (p.id === newProduct.id ? { ...p, ...newProduct } : p))
        : [newProduct, ...prev]
    );
  }, []);

  const handleUpdateProduct = useCallback((updatedProduct: Product) => {
    setProducts((prev) =>
      prev.some((p) => p.id === updatedProduct.id)
        ? prev.map((p) => (p.id === updatedProduct.id ? { ...p, ...updatedProduct } : p))
        : [updatedProduct, ...prev]
    );
  }, []);

  useEffect(() => {
    const onCoordinatedFetch = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.newProduct?.id) {
        handleAddProduct(detail.newProduct as Product);
      }
    };
    window.addEventListener('dz_coordinated_new_fetch', onCoordinatedFetch);
    return () => {
      window.removeEventListener('dz_coordinated_new_fetch', onCoordinatedFetch);
    };
  }, [handleAddProduct]);

  // Open Dedicated Merchant Storefront and sync browser URL (?store= / ?tab=)
  const syncBrowserUrlParams = useCallback(
    (nextTab: AppTabId, storeId?: string, options?: { push?: boolean }) => {
      if (typeof window === 'undefined') return;
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('vendor');
        if (nextTab === 'merchant-store' && storeId) {
          url.searchParams.set('store', storeId);
          url.searchParams.delete('tab');
        } else {
          url.searchParams.delete('store');
          if (nextTab === 'catalog') {
            url.searchParams.delete('tab');
          } else {
            url.searchParams.set('tab', nextTab);
          }
        }
        const targetHref = url.pathname + url.search;
        if (options?.push && targetHref !== window.location.pathname + window.location.search) {
          window.history.pushState({ tab: nextTab, storeId }, '', targetHref);
        } else {
          window.history.replaceState({ tab: nextTab, storeId }, '', targetHref);
        }
      } catch {
        // ignore URL manipulation edge errors
      }
    },
    []
  );

  const handleOpenMerchantStore = useCallback(
    (vendorId: string) => {
      setSelectedMerchantId(vendorId);
      setActiveTab('merchant-store');
      syncBrowserUrlParams('merchant-store', vendorId, { push: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncBrowserUrlParams]
  );

  useEffect(() => {
    syncBrowserUrlParams(
      activeTab,
      activeTab === 'merchant-store' ? selectedMerchantId : undefined
    );
    if (typeof document !== 'undefined') {
      document.title = `${APP_TAB_TITLES[activeTab] || 'المنصة'} · الأناقة (Alanaqa)`;
      const liveCanonical = `${window.location.origin}${window.location.pathname}`;
      const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (canonicalLink) canonicalLink.href = liveCanonical;
      const ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
      if (ogUrlMeta) ogUrlMeta.content = liveCanonical;
    }
  }, [activeTab, selectedMerchantId, syncBrowserUrlParams]);

  // Deep-link onboarding (?join=seller | ?join=buyer | ?cat= | ?sale= | ?q=) + referral visit tracking
  const didHandleInitialDeepLinkRef = useRef(false);
  useEffect(() => {
    if (didHandleInitialDeepLinkRef.current) return;
    didHandleInitialDeepLinkRef.current = true;

    if (initialRoute.initialCategory !== 'all') {
      setSelectedCategory(initialRoute.initialCategory);
    }
    if (initialRoute.initialSaleType !== 'all') {
      setSelectedSaleType(initialRoute.initialSaleType);
    }
    if (initialRoute.initialSearchQuery) {
      setCatalogSearchQuery(initialRoute.initialSearchQuery);
    }

    if (initialRoute.initialJoinRole === 'seller') {
      setIsAutoMerchantModalOpen(true);
    } else if (initialRoute.initialJoinRole === 'buyer' || initialRoute.initialSearchQuery || initialRoute.initialSaleType !== 'all') {
      setTimeout(() => {
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 280);
    }

    if (initialRoute.initialJoinRole || initialRoute.initialSource) {
      fetch('/api/growth/track-link-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          join: initialRoute.initialJoinRole || 'visitor',
          source: initialRoute.initialSource || 'direct_link',
          category: initialRoute.initialCategory,
          saleType: initialRoute.initialSaleType,
        }),
      }).catch(() => {});
    }
  }, [initialRoute]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const next = resolveInitialRouteState();
      setSelectedMerchantId(next.initialMerchantId);
      setActiveTab(next.initialTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleOpenHostarts = () => {
      setActiveTab('hostarts-domain');
      syncBrowserUrlParams('hostarts-domain', undefined, { push: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('dz_open_hostarts_domain', handleOpenHostarts);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('dz_open_hostarts_domain', handleOpenHostarts);
    };
  }, []);

  const [showBackToTop, setShowBackToTop] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setShowBackToTop(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Merchant Product Publishing
  const handlePublishProduct = useCallback((newProduct: Product, merchantProfile?: Partial<MerchantProfile>) => {
    setProducts((prev) => (prev.some((p) => p.id === newProduct.id) ? prev : [newProduct, ...prev]));
    if (merchantProfile?.id) {
      if (ALGERIAN_MERCHANT_PROFILES[merchantProfile.id]) {
        ALGERIAN_MERCHANT_PROFILES[merchantProfile.id] = {
          ...ALGERIAN_MERCHANT_PROFILES[merchantProfile.id],
          ...merchantProfile
        } as MerchantProfile;
      }
      setSelectedMerchantId(merchantProfile.id);
      setActiveTab('merchant-store');
    } else {
      setActiveTab('catalog');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Checkout Success: emit merchant new-order & payment-escrow notifications + decrement inventory
  const handleCheckoutSuccess = useCallback((newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);

    const nowLabel = 'الآن';
    const orderNotif: SmartOrderNotification = {
      id: `NOTIF-ORD-${newOrder.id}-${Date.now().toString().slice(-4)}`,
      orderId: newOrder.id,
      type: 'new_order_received',
      smartCategory: 'new_orders',
      title: `طلب جديد وارد (${newOrder.saleType === 'wholesale' ? 'جملة' : 'تجزئة'} · ${newOrder.quantity} قطعة)`,
      message: `طلبية جديدة لمنتج "${newOrder.productName}" متجهة إلى ${newOrder.shippingWilaya} عبر ${newOrder.courierCompany}.`,
      timestamp: nowLabel,
      read: false,
      statusIcon: 'package',
      courierName: newOrder.courierCompany,
      trackingCode: newOrder.trackingCode,
      productId: newOrder.productId,
      productName: newOrder.productName,
      wilaya: newOrder.shippingWilaya,
      amountDZD: newOrder.totalAmountDZD,
      merchantPayoutDZD: newOrder.vendorPayoutDZD,
      paymentStatus: 'escrow_held',
      isLegalCertified: true,
    };

    const paymentNotif: SmartOrderNotification = {
      id: `NOTIF-PAY-${newOrder.id}-${Date.now().toString().slice(-4)}`,
      orderId: newOrder.id,
      type: 'payment_escrow_held',
      smartCategory: 'payment_status',
      title: `حجز ضمان مالي للطلبية (${newOrder.totalAmountDZD.toLocaleString('ar-DZ')} د.ج)`,
      message: `تم تأمين مبلغ الطلبية في الضمان المحايد وسيُحرر صافي التاجر (${newOrder.vendorPayoutDZD.toLocaleString('ar-DZ')} د.ج) فور المعاينة بالـ cm.`,
      timestamp: nowLabel,
      read: false,
      statusIcon: 'dollar',
      courierName: newOrder.courierCompany,
      trackingCode: newOrder.trackingCode,
      productId: newOrder.productId,
      productName: newOrder.productName,
      wilaya: newOrder.shippingWilaya,
      amountDZD: newOrder.totalAmountDZD,
      merchantPayoutDZD: newOrder.vendorPayoutDZD,
      paymentStatus: 'escrow_held',
      isLegalCertified: true,
    };

    setNotifications((prev) => [orderNotif, paymentNotif, ...prev]);

    const matchingProduct = effectiveProducts.find((p) => p.id === newOrder.productId || p.name === newOrder.productName);
    if (matchingProduct) {
      const nextStock = Math.max(0, (matchingProduct.stock || 0) - Math.max(1, newOrder.quantity || 1));
      triggerProductMutation({
        product: matchingProduct,
        newStock: nextStock,
        source: 'checkout_order',
      });
    }
    updateOrderLiveProgress({
      orderId: newOrder.id,
      trackingCode: newOrder.trackingCode,
      deliveryStage: 'linked',
      escrowStatus: newOrder.escrowStatus,
      courierCompany: newOrder.courierCompany,
      source: 'checkout_order',
      orderSummary: {
        totalAmountDZD: newOrder.totalAmountDZD,
        saleType: newOrder.saleType,
        commissionPercentage: newOrder.commissionPercentage,
        productName: newOrder.productName,
      },
    });
    setCartItems([]);
  }, [effectiveProducts, triggerProductMutation, updateOrderLiveProgress]);

  // Open Dispute in AI Auditor
  const handleOpenAIAuditor = useCallback((dispute: DisputeCase) => {
    setSelectedDisputeForAudit(dispute);
    setActiveTab('ai-auditor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Settle Amicably
  const handleSettleAmicably = useCallback((disputeId: string, solutionText: string) => {
    setDisputes((prev) =>
      prev.map((d) =>
        d.id === disputeId
          ? {
              ...d,
              status: 'amicable_agreement',
              sellerResponse: `${d.sellerResponse} [تم الاتفاق ودياً: ${solutionText}]`,
            }
          : d
      )
    );
  }, []);

  // Create New Dispute linked to orders
  const handleCreateDispute = useCallback((newDispute: DisputeCase) => {
    setDisputes((prev) => [newDispute, ...prev]);
    const disputeNotif: SmartOrderNotification = {
      id: `NOTIF-DSP-${newDispute.id}-${Date.now().toString().slice(-4)}`,
      orderId: newDispute.orderId,
      type: 'payment_escrow_held',
      smartCategory: 'payment_status',
      title: `⚖️ فتح ملف نزاع محايد (${newDispute.id})`,
      message: `تم تسجيل طلب معاينة ونزاع للطلب ${newDispute.orderId} (${newDispute.productName}) وتجميد التحرير المالي لحين التراضي أو التحكيم.`,
      timestamp: 'الآن',
      read: false,
      statusIcon: 'bell',
      productName: newDispute.productName,
      amountDZD: newDispute.orderAmountDZD,
      paymentStatus: 'escrow_held',
      isLegalCertified: true,
    };
    setNotifications((prev) => [disputeNotif, ...prev]);
  }, []);

  // Trigger Periodic Scan via Server (with safe JSON parsing + deterministic fallback)
  const handleRunPeriodicScan = useCallback(async () => {
    setIsScanning(true);
    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 18000);
    try {
      const compactOrders = orders.map((o) => ({
        id: o.id,
        status: o.status,
        escrowStatus: o.escrowStatus,
        totalAmountDZD: o.totalAmountDZD,
        shippingWilaya: o.shippingWilaya,
      }));
      const res = await fetch('/api/periodic-audit-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders: compactOrders }),
        signal: controller.signal,
      });
      const data = await safeReadJsonBody<{ success?: boolean; scanReport?: PeriodicScanReport }>(res);
      if (data?.success && data.scanReport) {
        setScanReport(data.scanReport);
      } else {
        setScanReport({
          ...INITIAL_SCAN_REPORT,
          scanTimestamp: new Date().toISOString(),
          totalOrdersAudited: orders.length || INITIAL_SCAN_REPORT.totalOrdersAudited,
        });
      }
    } catch {
      setScanReport({
        ...INITIAL_SCAN_REPORT,
        scanTimestamp: new Date().toISOString(),
        totalOrdersAudited: orders.length || INITIAL_SCAN_REPORT.totalOrdersAudited,
      });
    } finally {
      window.clearTimeout(abortTimer);
      setIsScanning(false);
    }
  }, [orders]);

  const cartTotalCount = useMemo(
    () => cartItems.reduce((acc, curr) => acc + curr.quantity, 0),
    [cartItems]
  );
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col justify-between selection:bg-amber-100 selection:text-amber-900">
      
      {/* Top Bar Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        cartCount={cartTotalCount}
        openCart={() => setIsCartOpen(true)}
        searchQuery={catalogSearchQuery}
        onSearchChange={setCatalogSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onOpenLoginRole={(role) => {
          handleWorkspaceRoleChange(role === 'seller' ? 'merchant' : 'buyer');
          setFastEntryInitialRole(role === 'seller' ? 'merchant' : 'buyer');
          setIsFastEntryOpen(true);
        }}
        onOpenFastEntry={() => {
          setFastEntryInitialRole('merchant');
          setIsFastEntryOpen(true);
        }}
        isOwnerAuthenticated={isOwnerAuthenticated}
        onOpenPublishModal={() => setIsPublishModalOpen(true)}
        onOpenLawModal={() => setIsLawModalOpen(true)}
        onOpenAutoRegisterMerchant={() => setIsAutoMerchantModalOpen(true)}
        onOpenTermsModal={() => setIsTermsModalOpen(true)}
        onOpenIPModal={() => setIsIPModalOpen(true)}
        onOpenMerchantCensus={() => setIsMerchantCensusOpen(true)}
        onOpenVisitorsCensus={() => setIsVisitorsCensusOpen(true)}
        onOpenRevenuesCensus={() => setIsRevenuesCensusOpen(true)}
        onOpenSuggestionsModal={() => setIsSuggestionsModalOpen(true)}
        onOpenEconomicModelModal={() => setIsEconomicModelOpen(true)}
        onOpenFounderContact={() => setIsFounderModalOpen(true)}
        onOpenDemocraticProfitLaw={() => setIsProfitLawModalOpen(true)}
        onOpenNeutralityCharter={() => setIsNeutralityModalOpen(true)}
        onOpenLegalSanitization={() => setIsLegalSanitizationOpen(true)}
        onOpenVoiceSearch={() => setIsVoiceSearchOpen(true)}
        onOpenSmartNotificationsHub={() => {
          setSmartHubDefaultTab('all');
          setIsSmartNotificationsHubOpen(true);
        }}
        browserPushPrefs={browserPushPrefs}
        onEnableBrowserPush={enableBrowserPushNotifications}
        onOpenPriceWatchBot={() => setIsPriceWatchBotOpen(true)}
        trackedWatchesCount={trackedWatches.length}
        onOpenStockAlertHub={() => setIsStockAlertHubOpen(true)}
        onOpenGoogleCloneHub={() => setIsGoogleCloneHubOpen(true)}
        onOpenOwnerStatutoryGate={() => setIsOwnerStatutoryGateOpen(true)}
        onOpenCraftsmenSuite={() => setIsCraftsmenSuiteOpen(true)}
        onOpenDemandPredictor={() => setIsDemandPredictorModalOpen(true)}
        onOpenStatutoryComplianceGate={() => {
          setComplianceTargetMerchant(ALGERIAN_MERCHANT_PROFILES[selectedMerchantId]);
          setIsStatutoryComplianceGateOpen(true);
        }}
        onOpenStatePartnership={() => setIsStatePartnershipOpen(true)}
        onOpenRealWorldSuite={() => setIsRealWorldSuiteOpen(true)}
        onOpenAIRolloutDirector={() => setIsAIRolloutDirectorOpen(true)}
        onOpenAutoMerchantAcceptanceHub={() => setIsAutoMerchantAcceptanceHubOpen(true)}
        activeUserSession={activeUserSession}
        allowedCurrency={currentCurrency}
        setAllowedCurrency={setCurrentCurrency}
        notifications={notifications}
      />

      {/* Slim Contextual Bar shown only when browsing internal / owner / technical pages */}
      {!['catalog', 'merchant-store', 'vendor', 'logistics', 'partners-codes'].includes(activeTab) && (
        <div
          data-canonical-nav="primary-tabs"
          className="bg-stone-900 text-white border-b border-stone-800 px-4 sm:px-6 py-2"
          dir="rtl"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('catalog');
                  syncBrowserUrlParams('catalog', undefined, { push: true });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-black whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                ← العودة إلى معرض الملابس
              </button>
              <span className="text-stone-400 hidden sm:inline">·</span>
              <span className="font-bold text-stone-100 truncate">
                {allAvailableUtilityTabs.find((t) => t.id === activeTab)?.label || activeTabDomainSpec.shortLabelAr}
              </span>
            </div>
            <span className="hidden md:inline text-[11px] text-stone-400 whitespace-nowrap shrink-0">
              {activeTabDomainSpec.shortLabelAr}
            </span>
          </div>
        </div>
      )}

      {/* Zero-Coverage Offline Continuity & Outbox Sync Bar */}
      <OfflineContinuityBar
        onOpenAiAuditor={() => {
          setActiveTab('ai-auditor');
          syncBrowserUrlParams('ai-auditor', undefined, { push: true });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Main Content Area based on Active Tab */}
      <main className="flex-1 overflow-x-clip" data-canonical-service={`page:${activeTab}`}>
        <Suspense fallback={<LoadingSkeleton variant="page" />}>
        <div key={activeTab} className="animate-tab-slide">
        {activeTab === 'catalog' && (
          <>
            {/* 1. Buyer-First Clothing Showcase & Role Entry (Buyer · Merchant · Factory) */}
            <PartnerClothingEntryHub
              products={effectiveProducts}
              activeRole={workspaceRole}
              onChangeRole={handleWorkspaceRoleChange}
              currency={currentCurrency}
              onSelectProduct={(p) => setSelectedProduct(p)}
              onAddToCart={(p, qty, type, size, color) => handleAddToCart(p, qty, type, size, color)}
              onOpenMerchantStore={handleOpenMerchantStore}
              onOpenPublishModal={() => setIsPublishModalOpen(true)}
              onOpenVendorPortal={() => {
                setActiveTab('vendor');
                syncBrowserUrlParams('vendor', undefined, { push: true });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenPartnersAndCodes={() => {
                setActiveTab('partners-codes');
                syncBrowserUrlParams('partners-codes', undefined, { push: true });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onExploreFullCatalog={(saleFilter) => {
                if (saleFilter) setSelectedSaleType(saleFilter);
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenSmartMatchSearch={() => {
                setSmartBotsInitialSubTab('ai-match-search');
                setActiveTab('smart-bots');
                syncBrowserUrlParams('smart-bots', undefined, { push: true });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenDzdWallet={() => {
                setActiveTab('google-247');
                syncBrowserUrlParams('google-247', undefined, { push: true });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenLegalReview={() => {
                setIsLegalSanitizationOpen(true);
              }}
            />

            {/* 2. Full National Clothing Catalog with Rich Types, Fabrics, Sizes & Filters */}
            <Suspense fallback={<LoadingSkeleton variant="page" />}>
              <ProductCatalog
                products={effectiveProducts}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                selectedSaleType={selectedSaleType}
                setSelectedSaleType={setSelectedSaleType}
                searchQuery={catalogSearchQuery}
                setSearchQuery={setCatalogSearchQuery}
                selectedWilaya={selectedWilaya}
                setSelectedWilaya={setSelectedWilaya}
                onSelectProduct={(p) => setSelectedProduct(p)}
                onAddToCart={(p, qty, type) => handleAddToCart(p, qty, type)}
                onOpenMerchantStore={handleOpenMerchantStore}
                onOpenCallbackModal={(p) => setCallbackProduct(p)}
                onOpenLegalSanitization={() => setIsLegalSanitizationOpen(true)}
                onOpenBarcodeHub={() => {
                  setActiveTab('barcode');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenPublishModal={() => setIsPublishModalOpen(true)}
                onOpenVendorPhotoSpace={() => {
                  setVendorSubTabRequest((prev) => ({ tab: 'photo-space', nonce: prev.nonce + 1 }));
                  setActiveTab('vendor');
                  syncBrowserUrlParams('vendor');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                inspectionStats={inspectionStats}
                isProductTracked={isProductTracked}
                onToggleTrackProduct={(p) => toggleTrackProduct(p)}
                onOpenPriceWatchBot={() => setIsPriceWatchBotOpen(true)}
                onProductPublished={handleAddProduct}
                currency={currentCurrency}
              />
            </Suspense>

            {/* 3. Concise Buyer Trust & Seller Onboarding Strip (replaces cluttered telemetry panels) */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12" dir="rtl">
              <div className="bg-stone-900 text-white rounded-2xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-stone-800">
                <div className="space-y-2.5 max-w-2xl">
                  <p className="text-xs font-bold text-amber-400">
                    راحة المشتري · وضوح التاجر والمصنع
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    مقاسات موثقة بالسنتيمتر، معاينة قبل الدفع، وتوصيل عبر 58 ولاية
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-300 pt-1">
                    <span>تجزئة وجملة مباشرة من الورشات</span>
                    <span aria-hidden="true" className="text-stone-600">·</span>
                    <span>عمولة 1%–1.5% جملة و3% تجزئة</span>
                    <span aria-hidden="true" className="text-stone-600">·</span>
                    <span>متابعة ذكية مستمرة لتحسين العروض والأسعار</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPublishModalOpen(true)}
                    className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black transition-colors cursor-pointer"
                  >
                    أضف منتجك الآن
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAutoMerchantModalOpen(true)}
                    className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold transition-colors cursor-pointer"
                  >
                    انضم كتاجر أو مصنع
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'merchant-store' && (
          <MerchantStorePage
            vendorId={selectedMerchantId}
            products={effectiveProducts}
            orders={effectiveOrders}
            liveOrderStates={liveOrderStates}
            onBack={() => {
              setActiveTab('catalog');
              syncBrowserUrlParams('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSwitchStore={handleOpenMerchantStore}
            onOpenLogistics={() => {
              setActiveTab('logistics');
              syncBrowserUrlParams('logistics');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToCart={(p, qty, type, size, color) => handleAddToCart(p, qty, type, size, color)}
            onOpenPublishModal={() => setIsPublishModalOpen(true)}
            onAddNewProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onOpenStockAlertHub={() => setIsStockAlertHubOpen(true)}
            currency={currentCurrency}
          />
        )}

        {activeTab === 'growth' && (
          <GrowthCenter
            orders={effectiveOrders}
            products={effectiveProducts}
            currency={currentCurrency}
            onAutoRegisterMerchant={(merchant) => {
              if (merchant?.id) {
                handleOpenMerchantStore(merchant.id);
              }
            }}
            onOpenDedicatedStore={handleOpenMerchantStore}
            onOpenTermsModal={() => setIsTermsModalOpen(true)}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToCart={handleAddToCart}
          />
        )}

        {activeTab === 'subscriptions' && (
          <SubscriptionPlansHub />
        )}

        {activeTab === 'baridimob' && (
          <BaridiMobIntegrationHub
            orders={effectiveOrders}
            currency={currentCurrency}
            onOrderVerified={(orderId, noticeId) => {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === orderId
                    ? {
                        ...o,
                        status: 'escrow_held',
                        statusLabel: `تم التحقق بنجاح عبر بريدي موب (إشعار: ${noticeId}) - محجوز بالضمان المحايد`,
                        trackingSteps: [
                          ...o.trackingSteps,
                          {
                            title: 'تأكيد الحوالة والربط المالي بالبريدي موب',
                            description: `تمت مطابقة رقم إشعار الحوالة (${noticeId}) وإيداع المبلغ في الحساب الجاري المعتمد.`,
                            timestamp: 'الآن',
                            location: 'مركز المقبوضات بريد الجزائر',
                            completed: true,
                            current: true,
                          },
                        ],
                      }
                    : o
                )
              );
              const verifiedOrd = effectiveOrders.find((o) => o.id === orderId);
              updateOrderLiveProgress({
                orderId,
                trackingCode: verifiedOrd?.trackingCode,
                deliveryStage: 'processing',
                escrowStatus: 'locked',
                courierCompany: verifiedOrd?.courierCompany,
                source: 'baridimob_verify',
                orderSummary: verifiedOrd
                  ? {
                      totalAmountDZD: verifiedOrd.totalAmountDZD,
                      saleType: verifiedOrd.saleType,
                      commissionPercentage: verifiedOrd.commissionPercentage,
                      productName: verifiedOrd.productName,
                    }
                  : undefined,
              });
            }}
          />
        )}

        {activeTab === 'dzbuild' && (
          <DZBuildIntegrationHub
            products={effectiveProducts}
            currency={currentCurrency}
          />
        )}

        {activeTab === 'barcode' && (
          <BarcodeAuthenticationHub
            products={effectiveProducts}
            orders={effectiveOrders}
            currency={currentCurrency}
            onOpenStore={handleOpenMerchantStore}
            onSelectProduct={(p) => setSelectedProduct(p)}
          />
        )}

        {activeTab === 'privileges' && (
          <PlatformPrivilegesHub
            currency={currentCurrency}
            onNavigateToTab={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAutoRegisterMerchant={() => setIsAutoMerchantModalOpen(true)}
            onOpenTermsModal={() => setIsTermsModalOpen(true)}
          />
        )}

        {activeTab === 'daily-utility' && (
          <DailyUtilityHub
            currency={currentCurrency}
            onNavigateToTab={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'partners-codes' && (
          <PartnersAndCodesHub
            currency={currentCurrency}
            onOpenStore={handleOpenMerchantStore}
            onNavigateToCatalog={() => {
              setActiveTab('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenDZBuild={() => {
              setActiveTab('dzbuild');
              syncBrowserUrlParams('dzbuild', undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateTab={(tab) => {
              const target = tab as AppTabId;
              setActiveTab(target);
              syncBrowserUrlParams(target, undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'smart-bots' && (
          <SmartSearchAndBotFleetHub
            products={effectiveProducts}
            orders={effectiveOrders}
            currency={currentCurrency}
            initialSubTab={smartBotsInitialSubTab}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToCart={(p, qty, type) => handleAddToCart(p, qty, type)}
            onOpenStore={handleOpenMerchantStore}
          />
        )}

        {activeTab === 'google-247' && (
          <GooglePartnershipAndAutonomous247Hub />
        )}

        {activeTab === 'coordinated-fetch' && (
          <CoordinatedNewFetchHub
            onAddProduct={handleAddProduct}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToCart={(p, qty, type) => handleAddToCart(p, qty, type)}
            onOpenCatalog={() => {
              setActiveTab('catalog');
              syncBrowserUrlParams('catalog', undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'stream-coordination' && (
          <StreamCoordinationHub
            products={effectiveProducts}
            activeUserName={activeUserSession?.name}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onOpenCoordinatedFetch={() => {
              setActiveTab('coordinated-fetch');
              syncBrowserUrlParams('coordinated-fetch', undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenCatalog={() => {
              setActiveTab('catalog');
              syncBrowserUrlParams('catalog', undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'hostarts-domain' && (
          <HostartsDomainHub />
        )}

        {activeTab === 'frameworks' && (
          <ScientificFrameworks
            activeAppTab={activeTab}
            onNavigateTab={(tabId) => {
              const target = tabId as AppTabId;
              setActiveTab(target);
              syncBrowserUrlParams(target, undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'vendor' && (
          <VendorPortal
            products={effectiveProducts}
            orders={effectiveOrders}
            activeUserSession={activeUserSession}
            isOwnerAuthenticated={isOwnerAuthenticated}
            onOpenLoginModal={(role) => {
              setFastEntryInitialRole(role || 'merchant');
              setIsFastEntryOpen(true);
            }}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onOpenPublishModal={() => setIsPublishModalOpen(true)}
            onOpenDedicatedStore={handleOpenMerchantStore}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onOpenSmartNotificationsHub={() => {
              setSmartHubDefaultTab('all');
              setIsSmartNotificationsHubOpen(true);
            }}
            unreadNotificationsCount={unreadNotificationsCount}
            requestedSubTab={vendorSubTabRequest.tab}
            requestedSubTabNonce={vendorSubTabRequest.nonce}
          />
        )}

        {activeTab === 'logistics' && (
          <LogisticsTracker 
            orders={effectiveOrders} 
            currency={currentCurrency}
            notifications={notifications}
            onAddNotification={handleAddNotification}
            wsStatus={wsStatus}
            connectedClientsCount={connectedClientsCount}
            liveOrderStates={liveOrderStates}
            onUpdateOrderProgress={updateOrderLiveProgress}
            onSyncOrderCheckpoint={syncOrderCheckpoint}
          />
        )}

        {activeTab === 'arbitration' && (
          <NeutralArbitrationHub
            disputes={disputes}
            orders={effectiveOrders}
            onOpenAIAuditor={handleOpenAIAuditor}
            onSettleAmicably={handleSettleAmicably}
            onCreateDispute={handleCreateDispute}
          />
        )}

        {activeTab === 'ai-auditor' && (
          <AIAuditorCenter
            disputes={disputes}
            orders={effectiveOrders}
            scanReport={scanReport}
            onRunPeriodicScan={handleRunPeriodicScan}
            isScanning={isScanning}
            selectedDisputeForAudit={selectedDisputeForAudit}
          />
        )}

        {activeTab === 'treasury' && (
          <PlatformTreasuryHub 
            orders={effectiveOrders} 
            requestedSubTab={treasurySubTabRequest.tab}
            requestedSubTabNonce={treasurySubTabRequest.nonce}
            onOpenRealWorldSuite={() => setIsRealWorldSuiteOpen(true)}
            onOpenAIRolloutDirector={() => setIsAIRolloutDirectorOpen(true)}
            onOpenAutoMerchantAcceptanceHub={() => setIsAutoMerchantAcceptanceHubOpen(true)}
            onOpenOwnerStatutoryGate={() => setIsOwnerStatutoryGateOpen(true)}
          />
        )}

        {activeTab === 'security' && (
          <SecurityShieldHub
            onOpenApiKeysPortal={() => {
              setActiveTab('api-keys');
              syncBrowserUrlParams('api-keys', undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'api-keys' && (
          <PlatformApiKeysHub />
        )}

        {activeTab === 'all-pages' && (
          <AllPagesDirectoryFileView
            products={effectiveProducts}
            onBackToCatalog={() => {
              setActiveTab('catalog');
              syncBrowserUrlParams('catalog', undefined, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateTab={(tabId) => {
              const target = tabId as AppTabId;
              setActiveTab(target);
              syncBrowserUrlParams(
                target,
                target === 'merchant-store' ? selectedMerchantId : undefined,
                { push: true }
              );
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPublishModal={() => setIsPublishModalOpen(true)}
            onOpenAutoRegisterMerchant={() => setIsAutoMerchantModalOpen(true)}
            onOpenAutoMerchantAcceptanceHub={() => setIsAutoMerchantAcceptanceHubOpen(true)}
            onOpenCraftsmenSuite={() => setIsCraftsmenSuiteOpen(true)}
            onOpenDemandPredictor={() => setIsDemandPredictorModalOpen(true)}
            onOpenStockAlertHub={() => setIsStockAlertHubOpen(true)}
            onOpenPriceWatchBot={() => setIsPriceWatchBotOpen(true)}
            onOpenVoiceSearch={() => setIsVoiceSearchOpen(true)}
            onOpenSmartNotificationsHub={() => {
              setSmartHubDefaultTab('all');
              setIsSmartNotificationsHubOpen(true);
            }}
            onOpenGoogleCloneHub={() => setIsGoogleCloneHubOpen(true)}
            onOpenAIRolloutDirector={() => setIsAIRolloutDirectorOpen(true)}
            onOpenImageStudio={() => setIsImageStudioOpen(true)}
            onOpenOwnerStatutoryGate={() => setIsOwnerStatutoryGateOpen(true)}
            onOpenStatutoryComplianceGate={() => {
              setComplianceTargetMerchant(ALGERIAN_MERCHANT_PROFILES[selectedMerchantId]);
              setIsStatutoryComplianceGateOpen(true);
            }}
            onOpenStatePartnership={() => setIsStatePartnershipOpen(true)}
            onOpenRealWorldSuite={() => setIsRealWorldSuiteOpen(true)}
            onOpenFounderContact={() => setIsFounderModalOpen(true)}
            onOpenMerchantCensus={() => setIsMerchantCensusOpen(true)}
            onOpenVisitorsCensus={() => setIsVisitorsCensusOpen(true)}
            onOpenRevenuesCensus={() => setIsRevenuesCensusOpen(true)}
            onOpenSuggestionsModal={() => setIsSuggestionsModalOpen(true)}
            onOpenEconomicModel={() => setIsEconomicModelOpen(true)}
            onOpenDemocraticProfitLaw={() => setIsProfitLawModalOpen(true)}
            onOpenNeutralityCharter={() => setIsNeutralityModalOpen(true)}
            onOpenLegalSanitization={() => setIsLegalSanitizationOpen(true)}
            onOpenLawModal={() => setIsLawModalOpen(true)}
            onOpenIPModal={() => setIsIPModalOpen(true)}
            onOpenTermsModal={() => setIsTermsModalOpen(true)}
          />
        )}
        </div>
        </Suspense>
      </main>

      {/* Lazy-Loaded Modals & Drawers — mounted on demand only when active */}
      <Suspense fallback={<LoadingSkeleton variant="modal" />}>
        {isFastEntryOpen && (
          <FastEntryModal
            isOpen={isFastEntryOpen}
            initialRole={fastEntryInitialRole}
            onClose={() => setIsFastEntryOpen(false)}
            onSuccessLogin={(user) => {
              setActiveUserSession(user);
            }}
            onOpenMerchantStore={handleOpenMerchantStore}
          />
        )}

        {resolvedSelectedProduct && (
          <ProductDetailModal
            product={resolvedSelectedProduct}
            onClose={() => setSelectedProduct(null)}
            onAddToCart={(p, qty, type, sz, clr, overridePrice) =>
              handleAddToCart(p, qty, type, sz, clr, overridePrice)
            }
            onOpenMerchantStore={handleOpenMerchantStore}
            onOpenCallbackModal={(p) => setCallbackProduct(p)}
            isTracked={isProductTracked(resolvedSelectedProduct.id)}
            onToggleTrackProduct={(p) => toggleTrackProduct(p)}
            currency={currentCurrency}
            onOpenLegalDoc={(doc) => setLegalDocModal({ open: true, doc })}
          />
        )}

        {isSmartNotificationsHubOpen && (
          <SmartNotificationsHub
            isOpen={isSmartNotificationsHubOpen}
            onClose={() => setIsSmartNotificationsHubOpen(false)}
            notifications={notifications}
            onMarkAsRead={handleMarkNotificationRead}
            onMarkAllAsRead={handleMarkMultipleNotificationsRead}
            onOpenStore={handleOpenMerchantStore}
            products={effectiveProducts}
            trackedWatches={trackedWatches}
            wsStatus={wsStatus}
            connectedClientsCount={connectedClientsCount}
            onToggleTrackProduct={toggleTrackProduct}
            onUpdateTrackPrefs={updateTrackPrefs}
            onTriggerProductMutation={triggerProductMutation}
            onSelectProduct={(prod) => setSelectedProduct(prod)}
            defaultTab={smartHubDefaultTab}
            browserPushPrefs={browserPushPrefs}
            onEnableBrowserPush={enableBrowserPushNotifications}
            onUpdateBrowserPushPrefs={updateBrowserPushPrefs}
            onTestBrowserPush={testBrowserPushNotification}
          />
        )}

        {isPriceWatchBotOpen && (
          <PriceWatchBot
            isOpen={isPriceWatchBotOpen}
            onClose={() => setIsPriceWatchBotOpen(false)}
            subscriberId={subscriberId}
            products={effectiveProducts}
            trackedWatches={trackedWatches}
            notifications={notifications}
            wsStatus={wsStatus}
            currency={currentCurrency}
            browserPushPrefs={browserPushPrefs}
            simulatedPushHistory={simulatedPushHistory}
            onToggleTrackProduct={toggleTrackProduct}
            onUpdateTrackPrefs={updateTrackPrefs}
            onAddToCart={handleAddToCart}
            onSelectProduct={(prod) => setSelectedProduct(prod)}
            onMarkAsRead={handleMarkNotificationRead}
            onUpdateBrowserPushPrefs={updateBrowserPushPrefs}
            onEnableBrowserPush={enableBrowserPushNotifications}
            onTestSimulatedPush={triggerSimulatedTestPush}
            onTriggeredAlerts={ingestTriggeredAlerts}
          />
        )}

        {isPublishModalOpen && (
          <MerchantPublishModal
            isOpen={isPublishModalOpen}
            onClose={() => setIsPublishModalOpen(false)}
            onPublishProduct={handlePublishProduct}
            defaultVendorId={selectedMerchantId}
          />
        )}

        {isLawModalOpen && (
          <AlgerianLawModal
            isOpen={isLawModalOpen}
            onClose={() => setIsLawModalOpen(false)}
          />
        )}

        {isTermsModalOpen && (
          <NonNegotiableTermsModal
            isOpen={isTermsModalOpen}
            onClose={() => setIsTermsModalOpen(false)}
            onAcceptAndRegister={() => {
              setIsTermsModalOpen(false);
              setIsAutoMerchantModalOpen(true);
            }}
          />
        )}

        {isIPModalOpen && (
          <IntellectualPropertyModal
            isOpen={isIPModalOpen}
            onClose={() => setIsIPModalOpen(false)}
          />
        )}

        {isAutoMerchantModalOpen && (
          <AutoMerchantRegistrationModal
            isOpen={isAutoMerchantModalOpen}
            onClose={() => setIsAutoMerchantModalOpen(false)}
            onSuccessRegister={(newMerchant) => {
              setSelectedMerchantId(newMerchant.id);
              setActiveTab('merchant-store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPublishModal={() => setIsPublishModalOpen(true)}
            onOpenTermsModal={() => setIsTermsModalOpen(true)}
            onOpenStatutoryComplianceGate={(merchant) => {
              setComplianceTargetMerchant(merchant);
              setIsStatutoryComplianceGateOpen(true);
            }}
          />
        )}

        {isStatutoryComplianceGateOpen && (
          <StatutoryComplianceGate
            isOpen={isStatutoryComplianceGateOpen}
            onClose={() => setIsStatutoryComplianceGateOpen(false)}
            merchant={complianceTargetMerchant || ALGERIAN_MERCHANT_PROFILES[selectedMerchantId]}
            onComplianceComplete={(complianceData) => {
              const targetId = complianceTargetMerchant?.id || selectedMerchantId;
              if (targetId && ALGERIAN_MERCHANT_PROFILES[targetId]) {
                ALGERIAN_MERCHANT_PROFILES[targetId] = {
                  ...ALGERIAN_MERCHANT_PROFILES[targetId],
                  verifiedAlgerianLaw: true,
                  baridiMobRip: complianceData.ripNumber,
                  statutoryCompliance: complianceData,
                };
              }
              if (complianceTargetMerchant) {
                setComplianceTargetMerchant({
                  ...complianceTargetMerchant,
                  verifiedAlgerianLaw: true,
                  baridiMobRip: complianceData.ripNumber,
                  statutoryCompliance: complianceData,
                });
              }
              handleAddNotification({
                id: `notif-compliance-${Date.now()}`,
                orderId: complianceData.complianceCertificateNumber,
                type: 'founder_broadcast',
                title: 'إصدار شهادة الامتثال الرقمية المشفرة واعتماد CCP',
                message: `تمت مصادقة الحساب البريدي (${complianceData.ccpNumber}) عبر محاكي بريد الجزائر وإصدار الشهادة المشفرة ${complianceData.complianceCertificateNumber}.`,
                timestamp: 'الآن',
                read: false,
                statusIcon: 'check',
                isLegalCertified: true,
              });
            }}
          />
        )}

        {isStatePartnershipOpen && (
          <SovereignStatePartnershipModal
            isOpen={isStatePartnershipOpen}
            onClose={() => setIsStatePartnershipOpen(false)}
            onOpenAutoRegisterMerchant={() => setIsAutoMerchantModalOpen(true)}
            onOpenStatutoryGate={() => {
              setComplianceTargetMerchant(ALGERIAN_MERCHANT_PROFILES[selectedMerchantId]);
              setIsStatutoryComplianceGateOpen(true);
            }}
          />
        )}

        {isRealWorldSuiteOpen && (
          <RealWorldBaridiMobAutoEntrepreneurSuite
            isOpen={isRealWorldSuiteOpen}
            onClose={() => setIsRealWorldSuiteOpen(false)}
            onAddNotification={handleAddNotification}
          />
        )}

        {isAIRolloutDirectorOpen && (
          <AIGuidedGradualRolloutDirector
            isOpen={isAIRolloutDirectorOpen}
            onClose={() => setIsAIRolloutDirectorOpen(false)}
            onOpenTreasury={() => {
              setIsAIRolloutDirectorOpen(false);
              setActiveTab('treasury');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenStatePartnership={() => {
              setIsAIRolloutDirectorOpen(false);
              setIsStatePartnershipOpen(true);
            }}
            onOpenRealWorldSuite={() => {
              setIsAIRolloutDirectorOpen(false);
              setIsRealWorldSuiteOpen(true);
            }}
            onOpenAutoMerchantAcceptanceHub={() => {
              setIsAIRolloutDirectorOpen(false);
              setIsAutoMerchantAcceptanceHubOpen(true);
            }}
          />
        )}

        {isAutoMerchantAcceptanceHubOpen && (
          <AutoMerchantAcceptanceAndBuyerMagnetHub
            isOpen={isAutoMerchantAcceptanceHubOpen}
            onClose={() => setIsAutoMerchantAcceptanceHubOpen(false)}
            onOpenStore={(vendorId) => {
              setSelectedMerchantId(vendorId);
              setActiveTab('merchant-store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPublishModal={() => setIsPublishModalOpen(true)}
            onOpenStatutoryComplianceGate={(merchant) => {
              setComplianceTargetMerchant(merchant);
              setIsStatutoryComplianceGateOpen(true);
            }}
            onOpenTreasury={() => {
              setIsAutoMerchantAcceptanceHubOpen(false);
              setActiveTab('treasury');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddNotification={handleAddNotification}
            currency={currentCurrency}
          />
        )}

        {isMerchantCensusOpen && (
          <MerchantCensusModal
            isOpen={isMerchantCensusOpen}
            onClose={() => setIsMerchantCensusOpen(false)}
            onOpenStore={(vendorId) => {
              setSelectedMerchantId(vendorId);
              setActiveTab('merchant-store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {isVisitorsCensusOpen && (
          <VisitorsCensusModal
            isOpen={isVisitorsCensusOpen}
            onClose={() => setIsVisitorsCensusOpen(false)}
            onOpenMerchantCensus={() => {
              setIsVisitorsCensusOpen(false);
              setIsMerchantCensusOpen(true);
            }}
            onOpenSuggestions={() => {
              setIsVisitorsCensusOpen(false);
              setIsSuggestionsModalOpen(true);
            }}
          />
        )}

        {isRevenuesCensusOpen && (
          <PlatformRevenuesAndUtilityCensusModal
            isOpen={isRevenuesCensusOpen}
            onClose={() => setIsRevenuesCensusOpen(false)}
            onOpenTreasury={() => {
              setActiveTab('treasury');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenEconomicModel={() => setIsEconomicModelOpen(true)}
            currency={currentCurrency}
          />
        )}

        {isStockAlertHubOpen && (
          <StockAlertHub
            isOpen={isStockAlertHubOpen}
            onClose={() => setIsStockAlertHubOpen(false)}
            products={effectiveProducts}
            onOpenProductDetail={(prod) => setSelectedProduct(prod)}
            onOpenMerchantStore={(vendorId) => {
              setSelectedMerchantId(vendorId);
              setActiveTab('merchant-store');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddNotification={handleAddNotification}
            currency={currentCurrency}
          />
        )}

        {isGoogleCloneHubOpen && (
          <GooglePlatformCloneHub
            isOpen={isGoogleCloneHubOpen}
            onClose={() => setIsGoogleCloneHubOpen(false)}
            products={effectiveProducts}
            onRestoreData={() => {
              setProducts(INITIAL_PRODUCTS);
              setOrders(INITIAL_ORDERS);
            }}
          />
        )}

        {isImageStudioOpen && (
          <MerchantImageStudioModal
            isOpen={isImageStudioOpen}
            onClose={() => setIsImageStudioOpen(false)}
            merchant={ALGERIAN_MERCHANT_PROFILES[selectedMerchantId]}
            products={effectiveProducts.filter(p => p.vendorId === selectedMerchantId)}
            onSaveImage={(dataUrl, prodId) => {
              if (prodId) {
                setProducts(prev => prev.map(p => p.id === prodId ? { ...p, image: dataUrl } : p));
              }
            }}
          />
        )}

        {isOwnerStatutoryGateOpen && (
          <InPlatformOwnerStatutoryGateModal
            isOpen={isOwnerStatutoryGateOpen}
            onClose={() => setIsOwnerStatutoryGateOpen(false)}
            onOpenTreasury={() => {
              setActiveTab('treasury');
              syncBrowserUrlParams('treasury');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPartnersHub={() => {
              setActiveTab('partners-codes');
              syncBrowserUrlParams('partners-codes');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onTriggerSelfAdaptiveAudit={() => {
              handleAddNotification({
                id: `notif-law-sync-${Date.now()}`,
                orderId: 'ALGERIAN-LAW-SYNC',
                type: 'founder_broadcast',
                title: '⚖️ اكتمال المراجعة الشاملة للمنصة والتكيف التشريعي',
                message: 'تم فحص كافة مسارات المنصة وإصلاح الأخطاء عبر الملف الشخصي المحمي للمالك والشركاء وفق القوانين 18-05 و 18-07 و 09-03.',
                timestamp: 'الآن',
                read: false,
                statusIcon: 'check',
                isLegalCertified: true,
              });
            }}
          />
        )}

        {isCraftsmenSuiteOpen && (
          <CraftsmenProtectionAndNodeBotsSuiteModal
            isOpen={isCraftsmenSuiteOpen}
            onClose={() => setIsCraftsmenSuiteOpen(false)}
            products={effectiveProducts}
            onOpenStore={handleOpenMerchantStore}
          />
        )}

        {isDemandPredictorModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
            <div className="max-w-4xl w-full my-auto">
              <SmartOrderDemandPredictor
                isModal={true}
                onClose={() => setIsDemandPredictorModalOpen(false)}
                products={effectiveProducts}
                currency={currentCurrency}
                onFilterCategory={(cat) => {
                  setSelectedCategory(cat);
                  setIsDemandPredictorModalOpen(false);
                  const el = document.getElementById('catalog-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            </div>
          </div>
        )}

        {isSuggestionsModalOpen && (
          <CommunitySuggestionsModal
            isOpen={isSuggestionsModalOpen}
            onClose={() => setIsSuggestionsModalOpen(false)}
          />
        )}

        {isEconomicModelOpen && (
          <ScientificEconomicModelModal
            isOpen={isEconomicModelOpen}
            onClose={() => setIsEconomicModelOpen(false)}
            onOpenTerms={() => setIsTermsModalOpen(true)}
          />
        )}

        {isFounderModalOpen && (
          <FounderCommunicationModal
            isOpen={isFounderModalOpen}
            onClose={() => setIsFounderModalOpen(false)}
            onBroadcastAdded={(newBc: FounderBroadcast) => {
              handleAddNotification({
                id: `notif-bc-${Date.now()}`,
                orderId: 'الكل',
                type: 'founder_broadcast',
                title: `تعميم من إدارة المنصة: ${newBc.title.slice(0, 35)}...`,
                message: newBc.content.slice(0, 80) + '...',
                timestamp: 'الآن',
                read: false,
                statusIcon: 'link',
                productName: 'إدارة المنصة المعتمدة'
              });
            }}
          />
        )}

        {isProfitLawModalOpen && (
          <DemocraticProfitLawModal
            isOpen={isProfitLawModalOpen}
            onClose={() => setIsProfitLawModalOpen(false)}
            onOpenBaridiMob={() => {
              setIsProfitLawModalOpen(false);
              setActiveTab('baridimob');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {isNeutralityModalOpen && (
          <PlatformNeutralityCharterModal
            isOpen={isNeutralityModalOpen}
            onClose={() => setIsNeutralityModalOpen(false)}
            onOpenLawModal={() => {
              setIsNeutralityModalOpen(false);
              setIsLawModalOpen(true);
            }}
            onOpenMerchantCensus={() => {
              setIsNeutralityModalOpen(false);
              setIsMerchantCensusOpen(true);
            }}
          />
        )}

        {callbackProduct && (
          <SellerContactAndCallbackModal
            isOpen={true}
            onClose={() => setCallbackProduct(null)}
            product={callbackProduct}
            onOpenStore={handleOpenMerchantStore}
          />
        )}

        {isLegalSanitizationOpen && (
          <AlgerianLegalSanitizationModal
            isOpen={isLegalSanitizationOpen}
            onClose={() => setIsLegalSanitizationOpen(false)}
            products={effectiveProducts}
            onDeleteProduct={(productId) => {
              setProducts((prev) => prev.filter((p) => p.id !== productId));
              setSelectedProduct((prev) => (prev && prev.id === productId ? null : prev));
            }}
            onOpenNeutralityCharter={() => {
              setIsLegalSanitizationOpen(false);
              setIsNeutralityModalOpen(true);
            }}
          />
        )}

        {isVoiceSearchOpen && (
          <VoiceSearchModal
            isOpen={isVoiceSearchOpen}
            onClose={() => setIsVoiceSearchOpen(false)}
            products={effectiveProducts}
            currency={currentCurrency}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToCart={handleAddToCart}
            onApplyFilters={({ query, category, wilaya, saleType }) => {
              setCatalogSearchQuery(query);
              setSelectedCategory(category);
              setSelectedWilaya(wilaya);
              setSelectedSaleType(saleType);
              setActiveTab('catalog');
              setTimeout(() => {
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }, 50);
            }}
            onTranscript={(query) => {
              setCatalogSearchQuery(query);
              setActiveTab('catalog');
              const el = document.getElementById('catalog-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        )}

        {isCartOpen && (
          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            items={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onCheckoutSuccess={handleCheckoutSuccess}
            onOpenLogistics={() => {
              setActiveTab('logistics');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            activeUserSession={activeUserSession}
            currency={currentCurrency}
            onAddNotification={handleAddNotification}
            onOpenLegalDoc={(doc) => setLegalDocModal({ open: true, doc })}
          />
        )}

        {legalDocModal.open && (
          <LegalIntermediaryPagesModal
            isOpen={legalDocModal.open}
            activeDoc={legalDocModal.doc}
            onChangeDoc={(doc) => setLegalDocModal({ open: true, doc })}
            onClose={() => setLegalDocModal((prev) => ({ ...prev, open: false }))}
          />
        )}
      </Suspense>

      {(isMerchantQuickChatOpen || isMerchantTopProductsOpen || isMerchantQuickStockOpen) && (
        <Suspense fallback={<LoadingSkeleton variant="modal" />}>
          <MerchantQuickModals
            selectedMerchantId={selectedMerchantId}
            effectiveProducts={effectiveProducts}
            effectiveOrders={effectiveOrders}
            currency={currentCurrency}
            isMerchantQuickChatOpen={isMerchantQuickChatOpen}
            onCloseQuickChat={() => setIsMerchantQuickChatOpen(false)}
            isMerchantTopProductsOpen={isMerchantTopProductsOpen}
            onCloseTopProducts={() => setIsMerchantTopProductsOpen(false)}
            isMerchantQuickStockOpen={isMerchantQuickStockOpen}
            onCloseQuickStock={() => setIsMerchantQuickStockOpen(false)}
            onAddToCart={handleAddToCart}
            onOpenFullStore={(merchantId) => {
              setActiveTab('merchant-store');
              syncBrowserUrlParams('merchant-store', merchantId, { push: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onQuickStockUpdate={handleQuickStockUpdate}
          />
        </Suspense>
      )}

      {/* Editorial Footer (lazy-split out of initial entry JS) */}
      <Suspense fallback={null}>
        <PlatformFooter
          onOpenFounderModal={() => setIsFounderModalOpen(true)}
          onOpenNeutralityModal={() => setIsNeutralityModalOpen(true)}
          onOpenProfitLawModal={() => setIsProfitLawModalOpen(true)}
          onOpenMerchantCensus={() => setIsMerchantCensusOpen(true)}
          onOpenVisitorsCensus={() => setIsVisitorsCensusOpen(true)}
          onOpenRevenuesCensus={() => setIsRevenuesCensusOpen(true)}
          onOpenStockAlertHub={() => setIsStockAlertHubOpen(true)}
          onOpenPriceWatchBot={() => setIsPriceWatchBotOpen(true)}
          onOpenGoogleCloneHub={() => setIsGoogleCloneHubOpen(true)}
          onOpenImageStudio={() => setIsImageStudioOpen(true)}
          onOpenOwnerStatutoryGate={() => setIsOwnerStatutoryGateOpen(true)}
          onOpenCraftsmenSuite={() => setIsCraftsmenSuiteOpen(true)}
          onOpenDemandPredictor={() => setIsDemandPredictorModalOpen(true)}
          onOpenSuggestionsModal={() => setIsSuggestionsModalOpen(true)}
          onOpenEconomicModel={() => setIsEconomicModelOpen(true)}
          onOpenTermsModal={() => setIsTermsModalOpen(true)}
          onOpenIPModal={() => setIsIPModalOpen(true)}
          onOpenAutoMerchantModal={() => setIsAutoMerchantModalOpen(true)}
          onOpenStatutoryComplianceGate={() => {
            setComplianceTargetMerchant(ALGERIAN_MERCHANT_PROFILES[selectedMerchantId]);
            setIsStatutoryComplianceGateOpen(true);
          }}
          onOpenStatePartnership={() => setIsStatePartnershipOpen(true)}
          onOpenRealWorldSuite={() => setIsRealWorldSuiteOpen(true)}
          onOpenLawModal={() => setIsLawModalOpen(true)}
          onNavigateTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenLegalDoc={(doc) => setLegalDocModal({ open: true, doc })}
          isOwnerAuthenticated={isOwnerAuthenticated}
        />
      </Suspense>

      {/* Floating Quick Actions: Contact Administration + Back to Top */}
      <div className="fixed bottom-5 left-5 z-40 hidden sm:flex items-center gap-2">
        {showBackToTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="العودة إلى أعلى الصفحة"
            title="العودة إلى أعلى الصفحة"
            className="p-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-2xl shadow-lg border border-stone-700 transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setIsFounderModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs rounded-2xl shadow-lg transition-colors border border-amber-300"
          title="تواصل مباشر مع إدارة المنصة المعتمدة وبث الرسائل للكل"
        >
          <Megaphone className="w-4 h-4 text-stone-950 shrink-0" />
          <span>إدارة المنصة والتعاميم</span>
        </button>
      </div>

      {/* Simulated Push Notifications Stack (PriceWatchBot & Real-Time Alerts) */}
      <Suspense fallback={null}>
        <SimulatedPushBannerStack
          items={simulatedPushQueue}
          products={effectiveProducts}
          currency={currentCurrency}
          soundEnabled={browserPushPrefs.soundEnabled !== false}
          onToggleSound={() =>
            void updateBrowserPushPrefs({
              soundEnabled: !(browserPushPrefs.soundEnabled !== false),
            })
          }
          onDismiss={dismissSimulatedPush}
          onClearAll={clearAllSimulatedPushes}
          onAddToCartFromPush={(notif, targetProd) => {
            handleAddToCart(targetProd, 1, targetProd.saleType);
            fetch('/api/price-watch-bot/conversion', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'add_to_cart',
                productId: targetProd.id,
                alertId: notif.id,
              }),
            }).catch(() => {});
            handleMarkNotificationRead(notif.id);
            setIsCartOpen(true);
          }}
          onInspectProductFromPush={(notif, targetProd) => {
            fetch('/api/price-watch-bot/conversion', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'view',
                productId: targetProd.id,
                alertId: notif.id,
              }),
            }).catch(() => {});
            handleMarkNotificationRead(notif.id);
            setSelectedProduct(targetProd);
          }}
          onOpenNotificationsHub={(notif) => {
            handleMarkNotificationRead(notif.id);
            setSmartHubDefaultTab('live_alerts');
            setIsSmartNotificationsHubOpen(true);
          }}
        />
      </Suspense>

      {/* Persistent Floating Legal Bot & Compliance Certificate Generator (idle-deferred) */}
      {showLegalBotAdvisor && (
        <Suspense fallback={null}>
          <LegalBotAdvisor
            currency={currentCurrency}
            onOpenLawModal={() => setIsLawModalOpen(true)}
            onOpenNeutralityCharter={() => setIsNeutralityModalOpen(true)}
            onOpenStatutoryGate={() => setIsOwnerStatutoryGateOpen(true)}
          />
        </Suspense>
      )}

    </div>
  );
}
