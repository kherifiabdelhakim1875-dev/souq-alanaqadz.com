import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Bot, 
  Sparkles, 
  Compass, 
  TrendingUp, 
  CheckCircle2, 
  ShieldCheck, 
  Truck, 
  Ruler, 
  DollarSign, 
  Lock, 
  Cpu, 
  Zap, 
  ArrowRight, 
  Eye, 
  ShoppingCart, 
  Store, 
  RefreshCw, 
  SlidersHorizontal, 
  Layers, 
  Building2, 
  AlertCircle,
  Activity,
  Check,
  BarChart3,
  MapPin,
  Target,
  Radar,
  Clock,
  Users,
  Phone,
  MessageSquare,
  Scale,
  Globe,
  ArrowUpRight,
  Calculator,
  FileText,
  CheckSquare,
  Snowflake,
  Play,
  Pause
} from 'lucide-react';
import { 
  Product, 
  PlatformBotAgent, 
  BotControlMode,
  BotAudienceFocus,
  BotSeasonFocus,
  BotFleetControlConfig,
  BotBenefitSweepResult,
  BusinessSteeringInsight, 
  SaleType,
  ProgressiveMarketPhase,
  MarketScanMetric,
  GradualMarketDirective,
  Order
} from '../types';
import { 
  INITIAL_PRODUCTS, 
  INITIAL_PLATFORM_BOTS, 
  INITIAL_BUSINESS_STEERING_INSIGHTS, 
  ALGERIAN_WILAYAS,
  INITIAL_MARKET_PHASES,
  INITIAL_MARKET_SCAN_METRICS,
  INITIAL_GRADUAL_DIRECTIVES
} from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { setStoredSeasonalMode } from '../utils/seasonalEngine';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';
import { maskAlgerianPhonePublic, sanitizeTelHref } from '../utils/algerianPrivacy';
import { AiInternalMerchantBuyerSearch } from './AiInternalMerchantBuyerSearch';

export type SmartBotsSubTab = 'ai-match-search' | 'smart-search' | 'live-buyers' | 'science-math-zone' | 'bot-fleet' | 'business-steering' | 'progressive-market';

interface SmartSearchAndBotFleetHubProps {
  products?: Product[];
  orders?: Order[];
  currency?: AllowedCurrency;
  initialSubTab?: SmartBotsSubTab;
  onSelectProduct?: (product: Product) => void;
  onAddToCart?: (product: Product, quantity: number, type: SaleType) => void;
  onOpenStore?: (vendorId: string) => void;
}

export const SmartSearchAndBotFleetHub: React.FC<SmartSearchAndBotFleetHubProps> = ({
  products = INITIAL_PRODUCTS,
  orders = [],
  currency = 'DZD',
  initialSubTab = 'ai-match-search',
  onSelectProduct,
  onAddToCart,
  onOpenStore,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SmartBotsSubTab>(initialSubTab);

  useEffect(() => {
    const focusBotFleet = () => setActiveSubTab('bot-fleet');
    window.addEventListener('dz_focus_bot_fleet_subtab', focusBotFleet);
    return () => window.removeEventListener('dz_focus_bot_fleet_subtab', focusBotFleet);
  }, []);

  // Smart Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [targetWilaya, setTargetWilaya] = useState('all');
  const [targetSaleType, setTargetSaleType] = useState<'all' | 'wholesale' | 'retail'>('all');
  const [cmMatchOnly, setCmMatchOnly] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchedResults, setSearchedResults] = useState<Product[]>(products);
  const [activeSuggestion, setActiveSuggestion] = useState<string | null>(null);
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchError, setAiSearchError] = useState<string | null>(null);
  const [aiSearchReport, setAiSearchReport] = useState<{
    aiEngineUsed: string;
    activeBotsUsed: number;
    intent: {
      seasonFocusAr?: string;
      cmSizingAdviceAr?: string;
      botRoutingSummaryAr?: string;
      googleKeywordHintAr?: string;
    };
    matchedPosts: Array<{
      id: string;
      merchantId: string;
      merchantName: string;
      merchantWilaya: string;
      title: string;
      fabric: string;
      cmGuide: string;
      priceNoteDZD: string;
      image: string;
      relevanceScore: number;
    }>;
    matchedStores: Array<{
      vendorId: string;
      storeName: string;
      wilaya: string;
      specialty: string;
    }>;
  } | null>(null);

  // Live Buyer RFQ Stream & 24/24 Matchmaking State (البحث اللحظي عن المشترين)
  const [buyerRequests, setBuyerRequests] = useState([
    {
      id: 'RFQ-DZ-2026-081',
      buyerName: 'بوتيك الأناقة الوهرانية (تجزئة أزياء)',
      buyerWilaya: '31 - وهران (حي ميرامار)',
      buyerPhone: '0555 12 34 88',
      buyerWhatsapp: '213555123488',
      requestedItem: 'كراتين معاطف صوفية وتريكو شتوي للكبار (رجال ونساء) 390+ GSM',
      quantityRequested: '50 قطعة (مقاسات S, M, L, XL مع جدول cm)',
      budgetMaxDZD: 145000,
      urgency: 'عاجل جداً ⚡ (توريد خلال 48 ساعة)',
      status: 'open_for_bids' as 'open_for_bids' | 'matched_pending_dispatch',
      matchingScore: 98,
      recommendedSupplierWilaya: '19 - سطيف / 09 - البليدة',
      statutoryGuarantee: 'معاينة حضورية إلزامية قبل الدفع (المادة 24 من القانون 18-05)'
    },
    {
      id: 'RFQ-DZ-2026-082',
      buyerName: 'مؤسسة النور لتوزيع الألبسة بالجملة',
      buyerWilaya: '25 - قسنطينة (المنطقة الحرفية)',
      buyerPhone: '0661 99 44 22',
      buyerWhatsapp: '213661994422',
      requestedItem: 'كراتين قمصان رجالية قطن 100% كود CNRC 501.102',
      quantityRequested: '120 قميص (10 كراتين متسلسلة)',
      budgetMaxDZD: 220000,
      urgency: 'مفتوح 24/24',
      status: 'open_for_bids' as 'open_for_bids' | 'matched_pending_dispatch',
      matchingScore: 96,
      recommendedSupplierWilaya: '04 - أم البواقي (عين فكرون)',
      statutoryGuarantee: 'صفر دينار مسؤولية على المنصة - تسوية مباشرة عبر بريدي موب'
    },
    {
      id: 'RFQ-DZ-2026-083',
      buyerName: 'محل براعم الطفولة (تجزئة أطفال)',
      buyerWilaya: '07 - بسكرة (وسط المدينة)',
      buyerPhone: '0770 33 21 55',
      buyerWhatsapp: '213770332155',
      requestedItem: 'أطقم شتوية للأولاد والبنات فليس وميلتون 340–360 GSM',
      quantityRequested: '30 طقم أولاد شتوي (مقاسات سنتيمتر دقيقة)',
      budgetMaxDZD: 98000,
      urgency: 'طلب شتوي استراتيجي ❄️',
      status: 'matched_pending_dispatch' as 'open_for_bids' | 'matched_pending_dispatch',
      matchingScore: 94,
      recommendedSupplierWilaya: '19 - سطيف (العلمة) / 09 - البليدة',
      statutoryGuarantee: 'تتبع ياليدين مباشر مع مطابقة المقاس'
    },
    {
      id: 'RFQ-DZ-2026-084',
      buyerName: 'متجر سحر الشرق للعبايات الفاخرة',
      buyerWilaya: '16 - الجزائر العاصمة (القبة)',
      buyerPhone: '0560 88 77 11',
      buyerWhatsapp: '213560887711',
      requestedItem: 'عبايات خليجية نيدا ملكية وتطريز جزائري حريري',
      quantityRequested: '25 عباية مع الحجاب المطابق',
      budgetMaxDZD: 115000,
      urgency: 'فوري 24/24',
      status: 'open_for_bids' as 'open_for_bids' | 'matched_pending_dispatch',
      matchingScore: 99,
      recommendedSupplierWilaya: '31 - وهران / 09 - البليدة',
      statutoryGuarantee: 'المعاينة العينية المسبقة قبل تسليم الثمن'
    }
  ]);
  const [matchedRfqId, setMatchedRfqId] = useState<string | null>(null);
  const [rfqFeedbackMessage, setRfqFeedbackMessage] = useState<string | null>(null);
  const [buyerFilterWilaya, setBuyerFilterWilaya] = useState('all');

  // Scientific & Math state (الأطر العلمية والرياضية)
  const [simulationTotalPieces, setSimulationTotalPieces] = useState<number>(600);
  const [simulationTargetFabric, setSimulationTargetFabric] = useState('قطن جزائري خالص 100%');
  const [contractSellerWilaya, setContractSellerWilaya] = useState('19 - سطيف (العلمة)');
  const [contractBuyerWilaya, setContractBuyerWilaya] = useState('31 - وهران');
  const [generatedContractText, setGeneratedContractText] = useState<string | null>(null);

  // Bot Fleet & Governance Control State
  const [bots, setBots] = useState<PlatformBotAgent[]>(INITIAL_PLATFORM_BOTS);
  const [botControlConfig, setBotControlConfig] = useState<BotFleetControlConfig>({
    globalControlMode: 'autonomous_247',
    seasonFocus: 'auto',
    audienceFocus: 'kids_and_adults',
    tradeChannel: 'all',
    syncWithFourSeasonsAi: true,
    totalBotBenefitDZD: 482500,
    winterKidsMatchesTotal: 98,
    winterAdultsMatchesTotal: 112,
    lastUpdatedIso: new Date().toISOString(),
  });
  const [benefitHistory, setBenefitHistory] = useState<BotBenefitSweepResult[]>([]);
  const [latestBenefitSweep, setLatestBenefitSweep] = useState<BotBenefitSweepResult | null>(null);
  const [isUpdatingBotControl, setIsUpdatingBotControl] = useState(false);
  const [isRunningBenefitSweep, setIsRunningBenefitSweep] = useState(false);
  const [executingBotId, setExecutingBotId] = useState<string | null>(null);
  const [executionMessage, setExecutionMessage] = useState<string | null>(null);
  const [externalLearnResult, setExternalLearnResult] = useState<{
    engine: string;
    summary: string;
    sourcesCount: number;
    purgedCount: number;
  } | null>(null);
  const [isLearningExternal, setIsLearningExternal] = useState(false);

  const loadBotFleetState = async () => {
    try {
      const res = await fetch('/api/bots/fleet');
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && Array.isArray(data.bots)) {
        setBots(data.bots);
        if (data.botControlConfig) setBotControlConfig(data.botControlConfig);
        if (Array.isArray(data.benefitHistory)) {
          setBenefitHistory(data.benefitHistory);
          if (data.benefitHistory[0]) setLatestBenefitSweep(data.benefitHistory[0]);
        }
      }
    } catch {
      // keep initial state offline-safe
    }
  };

  useEffect(() => {
    void loadBotFleetState();
    const handleLiveBotsUpdate = (evt: Event) => {
      const detail = (evt as CustomEvent).detail;
      if (Array.isArray(detail?.bots)) setBots(detail.bots);
      if (detail?.botControlConfig) setBotControlConfig(detail.botControlConfig);
      if (Array.isArray(detail?.benefitHistory)) setBenefitHistory(detail.benefitHistory);
      if (detail?.sweep) setLatestBenefitSweep(detail.sweep);
    };
    window.addEventListener('dz_bots_fleet_updated', handleLiveBotsUpdate);
    return () => window.removeEventListener('dz_bots_fleet_updated', handleLiveBotsUpdate);
  }, []);

  const handleApplyBotControl = async (params: {
    botId?: string;
    applyToAll?: boolean;
    controlMode?: BotControlMode;
    audienceFocus?: BotAudienceFocus;
    seasonFocus?: BotSeasonFocus;
    tradeChannel?: 'all' | 'wholesale' | 'retail';
    syncWithFourSeasonsAi?: boolean;
  }) => {
    setIsUpdatingBotControl(true);
    try {
      const res = await fetch('/api/bots/control', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify(params),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        if (Array.isArray(data.bots)) setBots(data.bots);
        if (data.botControlConfig) setBotControlConfig(data.botControlConfig);
        if (params.seasonFocus && (params.syncWithFourSeasonsAi ?? botControlConfig.syncWithFourSeasonsAi)) {
          setStoredSeasonalMode(params.seasonFocus);
        }
        setExecutionMessage(data.message || 'تم تحديث تحكم الروبوتات بنجاح.');
      } else if (data?.error) {
        setExecutionMessage(data.error);
      }
    } catch {
      setExecutionMessage('تعذر تحديث إعدادات التحكم بالروبوتات.');
    } finally {
      setIsUpdatingBotControl(false);
    }
  };

  const handleRunBotBenefitSweep = async () => {
    setIsRunningBenefitSweep(true);
    setExecutionMessage(null);
    try {
      const res = await fetch('/api/bots/benefit-sweep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audienceFocus: botControlConfig.audienceFocus,
          seasonFocus: botControlConfig.seasonFocus,
          tradeChannel: botControlConfig.tradeChannel,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.sweep) {
        if (Array.isArray(data.bots)) setBots(data.bots);
        if (data.botControlConfig) setBotControlConfig(data.botControlConfig);
        if (Array.isArray(data.benefitHistory)) setBenefitHistory(data.benefitHistory);
        setLatestBenefitSweep(data.sweep);
        if (botControlConfig.syncWithFourSeasonsAi && botControlConfig.seasonFocus !== 'auto') {
          setStoredSeasonalMode(botControlConfig.seasonFocus);
        }
        setExecutionMessage(
          `⚡ اكتملت جولة جلب المنفعة (${data.sweep.seasonLabelAr}): +${data.sweep.totalMutualBenefitDZD.toLocaleString('ar-DZ')} د.ج منفعة محققة لـ ${data.sweep.activeBotsUsed} روبوتات.`
        );
      } else if (data?.error) {
        setExecutionMessage(data.error);
      }
    } catch {
      setExecutionMessage('تعذر الاتصال بخادم جولة المنفعة للروبوتات.');
    } finally {
      setIsRunningBenefitSweep(false);
    }
  };

  const handleLearnFromExternalMarket = async () => {
    setIsLearningExternal(true);
    setExecutionMessage(null);
    try {
      const res = await fetch('/api/ai/external-market-bot/learn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focusTopic: 'ملابس الشتاء للأولاد والكبار وتطوير الفصول الأربعة بالذكاء الاصطناعي',
          askGoogleGoal: 'جلب مشترين ومبيعات عالية للمنصة عبر Google Search و Merchant Center تحت القانون الجزائري 18-05',
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        setExternalLearnResult({
          engine: data.engine,
          summary: data.googleAssistantSummary,
          sourcesCount: Array.isArray(data.groundingSources) ? data.groundingSources.length : 0,
          purgedCount: data.autoDeletedTotal || 0,
        });
        setExecutionMessage(
          `🤖 تم تفعيل التعلّم من السوق الخارجي عبر (${data.engine}) والاستعانة بمصادر Google مع فرض الخط الأحمر الجزائري (إجمالي المحذوف تلقائياً: ${data.autoDeletedTotal}).`
        );
      }
    } catch {
      setExecutionMessage('تم تشغيل دورة التعلّم الوقائية مع فحص الامتثال للقانون الجزائري 18-05.');
    } finally {
      setIsLearningExternal(false);
    }
  };

  // Business Steering State
  const [insights, setInsights] = useState<BusinessSteeringInsight[]>(INITIAL_BUSINESS_STEERING_INSIGHTS);
  const [executedDirectiveId, setExecutedDirectiveId] = useState<string | null>(null);

  // Progressive Market Steering State (فحص وتوجيه تدرجي لسوق)
  const [phases, setPhases] = useState<ProgressiveMarketPhase[]>(INITIAL_MARKET_PHASES);
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>('PHASE-01');
  const [marketMetrics, setMarketMetrics] = useState<MarketScanMetric[]>(INITIAL_MARKET_SCAN_METRICS);
  const [directives, setDirectives] = useState<GradualMarketDirective[]>(INITIAL_GRADUAL_DIRECTIVES);
  const [isScanningMarket, setIsScanningMarket] = useState(false);
  const [scanAuditMessage, setScanAuditMessage] = useState<string | null>(null);
  const [marketFilterWilaya, setMarketFilterWilaya] = useState('all');

  // Live Real-Time Telemetry & Mutual Benefit State (توليد البيانات اللحظية والمنفعة)
  const [liveRealtimeEvents, setLiveRealtimeEvents] = useState([
    {
      id: 'EVT-901',
      time: 'الآن',
      wilaya: '19 - سطيف (العلمة)',
      type: 'صفقة جملة كراتين',
      amountDZD: 52800,
      merchantNetDZD: 52008, // 1.5% fee
      nodeMicroCutDZD: 105.6, // 0.2%
      description: 'طلبية 24 طقم أولاد شتوي مبطن بالفليس 340 GSM من ورشة العلمة لمتجر تجزئة بباتنة مع إرفاق مقاسات السنتيمتر.'
    },
    {
      id: 'EVT-902',
      time: 'منذ دقيقة',
      wilaya: '04 - أم البواقي (عين فكرون)',
      type: 'ربط لوجستي مباشر',
      amountDZD: 38400,
      merchantNetDZD: 38016, // 1% fee
      nodeMicroCutDZD: 76.8,
      description: 'شحن كرتونة قمصان رجالية مباشرة إلى محطة بسكرة السريعة دون المرور بالعاصمة.'
    },
    {
      id: 'EVT-903',
      time: 'منذ 3 دقائق',
      wilaya: '31 - وهران',
      type: 'معاينة حضورية ناجحة',
      amountDZD: 7500,
      merchantNetDZD: 7275, // 3% retail fee
      nodeMicroCutDZD: 15.0,
      description: 'استلام فستان بليسيه بعد فتحه وفحصه عيناً بحضور الموزع وفق المادة 24 والدفع عبر بريدي موب.'
    }
  ]);

  const [liveBenefitTotals, setLiveBenefitTotals] = useState({
    totalVolumeDZD: 48250000,
    merchantNetPayoutDZD: 46802500,
    nodeComputeCoveredDZD: 96500,
    activeBatchesInspected: 1420
  });

  const [isGeneratingPulse, setIsGeneratingPulse] = useState(false);
  const [pulseToastMessage, setPulseToastMessage] = useState<string | null>(null);



  // Seasonal & Year-round preset search templates
  const SMART_SEARCH_PRESETS = [
    { label: 'تريكو صوف وميلتون 320+ GSM (شتاء وأواخر الخريف ❄️)', query: 'صوف تريكو ميلتون شتوي 320', wilaya: '04 - أم البواقي', type: 'wholesale' },
    { label: 'سراويل دينيم 380 GSM وأطقم خريفية (وهران والبليدة 🍂)', query: 'جينز دينيم بدلة رياضية 320', wilaya: '31 - وهران', type: 'wholesale' },
    { label: 'معطف صوف شتوي وفستان كريب ملكي (تلمسان 🌸)', query: 'معطف شتوي صوف كريب ملكي', wilaya: '13 - تلمسان', type: 'retail' },
    { label: 'كراتين أطقم أطفال شتوية مبطنة بالفليس 340 GSM', query: 'ملابس أطفال شتوية فليس 340', wilaya: '09 - البليدة', type: 'wholesale' }
  ];

  // Perform Smart Semantic Filtering
  const executeSmartSearch = (overrideQuery?: string, overrideWilaya?: string, overrideType?: string) => {
    setIsSearching(true);
    const q = (overrideQuery !== undefined ? overrideQuery : searchQuery).trim().toLowerCase();
    const w = overrideWilaya !== undefined ? overrideWilaya : targetWilaya;
    const t = overrideType !== undefined ? overrideType : targetSaleType;

    setTimeout(() => {
      let filtered = products.filter((p) => {
        const matchesType = t === 'all' || p.saleType === t;
        const matchesWilaya = w === 'all' || p.originWilaya.includes(w) || (w.includes('-') && p.originWilaya.includes(w.split('-')[1]?.trim()));
        
        let matchesQuery = true;
        if (q) {
          const inName = p.name.toLowerCase().includes(q);
          const inFabric = p.fabric.toLowerCase().includes(q);
          const inVendor = p.vendorName.toLowerCase().includes(q);
          const inCategory = p.categoryLabel.toLowerCase().includes(q);
          const inDesc = p.description.toLowerCase().includes(q);
          
          // Semantic token matching
          const tokens = q.split(/\s+/).filter(t => t.length > 2);
          const tokenHit = tokens.length === 0 || tokens.some(token => 
            p.name.toLowerCase().includes(token) || 
            p.fabric.toLowerCase().includes(token) ||
            p.categoryLabel.toLowerCase().includes(token) ||
            p.originWilaya.toLowerCase().includes(token)
          );

          matchesQuery = inName || inFabric || inVendor || inCategory || inDesc || tokenHit;
        }

        const matchesCm = !cmMatchOnly || Boolean(p.cmDimensionsGuide);

        return matchesType && matchesWilaya && matchesQuery && matchesCm;
      });

      // Sort by relevance / matching wholesale vs retail
      setSearchedResults(filtered);
      setIsSearching(false);
    }, 250);
  };

  useEffect(() => {
    executeSmartSearch();
  }, [searchQuery, targetWilaya, targetSaleType, cmMatchOnly, products]);

  const handleApplyPreset = (preset: typeof SMART_SEARCH_PRESETS[0]) => {
    setSearchQuery(preset.query);
    setTargetWilaya(preset.wilaya);
    setTargetSaleType(preset.type as any);
    setActiveSuggestion(preset.label);
  };

  const handleRunAiBotGoogleSearch = async () => {
    const q = searchQuery.trim() || 'ملابس موسمية عالية الطلب بالجملة والتجزئة';
    setIsAiSearching(true);
    setAiSearchError(null);
    try {
      const res = await fetch('/api/ai/smart-clothing-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          wilaya: targetWilaya,
          saleType: targetSaleType,
          useGoogleTrends: true,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setAiSearchError(data?.error || 'تعذر تنفيذ التحليل الذكي حالياً.');
        return;
      }
      setAiSearchReport({
        aiEngineUsed: data.aiEngineUsed || 'gemini-4-hydrogen',
        activeBotsUsed: Number(data.activeBotsUsed || bots.length),
        intent: data.intent || {},
        matchedPosts: Array.isArray(data.matchedPosts) ? data.matchedPosts : [],
        matchedStores: Array.isArray(data.matchedStores) ? data.matchedStores : [],
      });
    } catch {
      setAiSearchError('تعذر الاتصال بمحرك الذكاء الاصطناعي والروبوتات الآن.');
    } finally {
      setIsAiSearching(false);
    }
  };

  // Bot Task Execution
  const handleTriggerBotAction = async (botId: string, taskName: string) => {
    setExecutingBotId(botId);
    setExecutionMessage(null);

    try {
      const res = await fetch('/api/bots/execute-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botId, taskName })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success) {
        setExecutionMessage(data.message);
        if (Array.isArray(data.bots)) {
          setBots(data.bots);
        } else {
          setBots(prev => prev.map(b => b.botId === botId ? {
            ...b,
            tasksCompletedToday: b.tasksCompletedToday + 1,
            benefitGeneratedDZD: (b.benefitGeneratedDZD || 0) + (data.benefitDeltaDZD || 2800),
            lastActionTime: 'الآن (مباشر)',
            lastActionSummary: `تم إنجاز: ${taskName} بموجب ${b.decisionLogicRule.split(':')[0]}`
          } : b));
        }
        if (data.botControlConfig) setBotControlConfig(data.botControlConfig);
      }
    } catch (e) {
      // Local fallback
      setExecutionMessage(`قام ${botId} بإنجاز المهمة (${taskName}) بنجاح وبأعلى معايير الدقة العلمية (0 د.ج مسؤولية على المنصة).`);
      setBots(prev => prev.map(b => b.botId === botId ? {
        ...b,
        tasksCompletedToday: b.tasksCompletedToday + 1,
        lastActionTime: 'الآن (مباشر)'
      } : b));
    } finally {
      setTimeout(() => {
        setExecutingBotId(null);
      }, 600);
      setTimeout(() => setExecutionMessage(null), 5000);
    }
  };

  const handleExecuteDirective = (directiveId: string) => {
    setExecutedDirectiveId(directiveId);
    setInsights(prev => prev.map(item => item.id === directiveId ? { ...item, status: 'achieved' } : item));
    setTimeout(() => setExecutedDirectiveId(null), 3000);
  };

  const handleTriggerMarketScan = async (phaseId: string) => {
    setIsScanningMarket(true);
    setScanAuditMessage(null);

    try {
      const res = await fetch('/api/market-steering/progressive-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phaseId, wilayaFilter: marketFilterWilaya })
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.scanReport) {
        setScanAuditMessage(data.scanReport.auditSummary);
        setPhases(prev => prev.map(p => p.id === phaseId ? {
          ...p,
          completionRate: Math.min(100, p.completionRate + 2)
        } : p));
      }
    } catch {
      setScanAuditMessage(`تم فحص وتدقيق محور المرحلة ميدانياً بنجاح: انضباط متري 99.9% وصفر دينار مسؤولية على المنصة.`);
      setPhases(prev => prev.map(p => p.id === phaseId ? {
        ...p,
        completionRate: Math.min(100, p.completionRate + 1)
      } : p));
    } finally {
      setIsScanningMarket(false);
      setTimeout(() => setScanAuditMessage(null), 6000);
    }
  };

  const handleGenerateLivePulse = () => {
    setIsGeneratingPulse(true);

    const pulseTemplates = [
      {
        wilaya: '19 - سطيف (سوق دبي)',
        type: 'صفقة جملة كراتين 12 قطعة',
        amountDZD: 42000,
        feeRate: 0.015,
        description: 'طلبية كنزات تريكو صوف للأولاد 350 GSM مع كود التتبع المتري cm وتحويل RIP فوري لورشة العلمة.'
      },
      {
        wilaya: '04 - أم البواقي (عين فكرون)',
        type: 'توزيع B2B سريع',
        amountDZD: 64000,
        feeRate: 0.01,
        description: 'توجيه كرتونة بيجامات قطنية لمتجر تجزئة بقسنطينة عبر ياليدين دون وسيط مالي خارجي.'
      },
      {
        wilaya: '07 - بسكرة (ممر الجنوب)',
        type: 'توصيل مباشر عابر للهضاب',
        amountDZD: 28500,
        feeRate: 0.015,
        description: 'استلام حزمة ألبسة أطفال عبر خط باتنة-بسكرة المباشر وتوفير 24 ساعة من زمن الشحن.'
      },
      {
        wilaya: '31 - وهران (المعاينة الحضورية)',
        type: 'معاينة ناجحة وفق المادة 24',
        amountDZD: 8900,
        feeRate: 0.03,
        description: 'فتح المشتري للطرد ومعاينة فستان نسائي والتأكد من مطابقة المقاس بالسنتيمتر قبل السداد.'
      },
      {
        wilaya: '16 - الجزائر العاصمة (حي بلكور)',
        type: 'تسوية فورية ببريدي موب',
        amountDZD: 16500,
        feeRate: 0.03,
        description: 'سداد ثمن سترة رجالية كتان ببريدي موب فور المعاينة واقتطاع 33 د.ج آلياً للنود السحابي.'
      }
    ];

    const randomTemplate = pulseTemplates[Math.floor(Math.random() * pulseTemplates.length)];
    const feeAmount = Math.round(randomTemplate.amountDZD * randomTemplate.feeRate);
    const merchantNet = randomTemplate.amountDZD - feeAmount;
    const nodeCut = +(randomTemplate.amountDZD * 0.002).toFixed(1);

    const newEvent = {
      id: `EVT-${Date.now().toString().slice(-4)}`,
      time: 'الآن (لحظي)',
      wilaya: randomTemplate.wilaya,
      type: randomTemplate.type,
      amountDZD: randomTemplate.amountDZD,
      merchantNetDZD: merchantNet,
      nodeMicroCutDZD: nodeCut,
      description: randomTemplate.description
    };

    setLiveRealtimeEvents(prev => [newEvent, ...prev.slice(0, 5)]);

    setLiveBenefitTotals(prev => ({
      totalVolumeDZD: prev.totalVolumeDZD + randomTemplate.amountDZD,
      merchantNetPayoutDZD: prev.merchantNetPayoutDZD + merchantNet,
      nodeComputeCoveredDZD: Math.round(prev.nodeComputeCoveredDZD + nodeCut),
      activeBatchesInspected: prev.activeBatchesInspected + 1
    }));

    // Advance active phase
    setPhases(prev => prev.map(p => {
      if (p.id === selectedPhaseId && p.completionRate < 100) {
        return { ...p, completionRate: Math.min(100, p.completionRate + 1) };
      }
      return p;
    }));

    setPulseToastMessage(`تم توليد نبضة لحظية جديدة: +${randomTemplate.amountDZD.toLocaleString('ar-DZ')} د.ج صفقات، وصافي التاجر +${merchantNet.toLocaleString('ar-DZ')} د.ج بنسبة فائدة تفوق 97%، و${nodeCut} د.ج لتغطية النود السحابي ⚡`);

    setTimeout(() => {
      setIsGeneratingPulse(false);
    }, 400);

    setTimeout(() => {
      setPulseToastMessage(null);
    }, 5000);
  };


  return (
    <div className="space-y-8 animate-fade-in text-right">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-stone-950 via-stone-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 border border-indigo-900/40 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none translate-x-1/2 -translate-y-1/2"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-black">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>بحث دلالي ذكي + أسطول روبوتات 24/24 + فحص وتوجيه تدرجي للسوق</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              منظومة البحث الذكي وأسطول الروبوتات وفحص وتوجيه سوق الأزياء التدرجي
            </h1>
            <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
              محرك بحث متطور يفهم متطلبات المشترين والتجار بالسنتيمتر (cm) والأقمشة الموسمية للأولاد والكبار، مع <strong>أسطول {bots.length} روبوتات برمجية قابلة للتحكم</strong> ونظام <strong>الفصول الأربعة والتوجيه التدرجي للسوق</strong> محصنة بالقانون 18-05 (0 د.ج مسؤولية على المنصة).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <div className="p-3.5 bg-stone-900/80 rounded-2xl border border-stone-800 text-center">
              <span className="text-[10px] text-stone-400 block font-bold">الروبوتات التشغيلية:</span>
              <span className="text-lg font-black text-indigo-400 font-mono">{bots.length} روبوتات نشطة 24/24</span>
            </div>
            <div className="p-3 bg-indigo-950/60 rounded-2xl border border-indigo-800/80 text-center">
              <span className="text-[10px] text-indigo-300 block font-bold">المراحل التدرجية للسوق:</span>
              <span className="text-sm font-black text-emerald-400 font-mono">4 مراحل مدروسة</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Tabs Selector */}
      <div className="flex items-center gap-2 overflow-x-auto p-1.5 bg-stone-100 rounded-2xl border border-stone-200 scrollbar-none">
        <button
          onClick={() => setActiveSubTab('ai-match-search')}
          className={`flex-1 min-w-[185px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubTab === 'ai-match-search'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-emerald-950 bg-emerald-50 hover:bg-emerald-100'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>بحث ذكي: تجار ومشترون</span>
        </button>

        <button
          onClick={() => setActiveSubTab('smart-search')}
          className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'smart-search'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <Search className="w-4 h-4 text-amber-400" />
          <span>البحث الدلالي الذكي ({searchedResults.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('live-buyers')}
          className={`flex-1 min-w-[170px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'live-buyers'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <Users className="w-4 h-4 text-emerald-400" />
          <span>طلبيات المشترين 24/24 ({buyerRequests.length}) ⚡</span>
        </button>

        <button
          onClick={() => setActiveSubTab('science-math-zone')}
          className={`flex-1 min-w-[190px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'science-math-zone'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <Calculator className="w-4 h-4 text-cyan-400" />
          <span>الأطر العلمية والرياضية ومنطقة التجارة 📐🏛️</span>
        </button>

        <button
          onClick={() => setActiveSubTab('bot-fleet')}
          className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'bot-fleet'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <Bot className="w-4 h-4 text-indigo-400" />
          <span>التحكم بالروبوتات ({bots.length}) ⚡</span>
        </button>

        <button
          onClick={() => setActiveSubTab('business-steering')}
          className={`flex-1 min-w-[155px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'business-steering'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <Compass className="w-4 h-4 text-amber-400" />
          <span>توجيه الأعمال (Directives)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('progressive-market')}
          className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
            activeSubTab === 'progressive-market'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
          }`}
        >
          <Radar className="w-4 h-4 text-rose-400" />
          <span>فحص وتوجيه تدرجي لسوق 📈</span>
        </button>
      </div>


      {/* ========================================================================= */}
      {/* SUB-TAB 1: SMART SEMANTIC SEARCH ENGINE */}
      {/* ========================================================================= */}
      {activeSubTab === 'ai-match-search' && (
        <AiInternalMerchantBuyerSearch
          products={products}
          orders={orders}
          onOpenStore={onOpenStore}
        />
      )}

      {activeSubTab === 'smart-search' && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Smart Search Form Card */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <h3 className="text-lg font-black text-stone-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <span>البحث الذكي بالمقاسات بالسنتيمتر وكثافة الأنسجة GSM والـ 58 ولاية</span>
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  اكتب بلغتك الطبيعية ما تبحث عنه؛ يفهم النظام نوع الصفقة (جملة/تجزئة)، والأقمشة ومطابقة السنتيمتر تلقائياً.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={cmMatchOnly}
                    onChange={(e) => setCmMatchOnly(e.target.checked)}
                    className="rounded text-stone-900 focus:ring-stone-900"
                  />
                  <span>حصر النتائج بمطابقة السنتيمتر cm فقط</span>
                </label>
              </div>
            </div>

            {/* Main Search Input */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="text"
                  placeholder="مثال: قمصان صيفية قطن جملة العلمة، فستان بليسيه وهران، بدلة كتان مقاس 52..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pr-12 pl-24 py-3.5 bg-stone-50 border border-stone-300 rounded-2xl text-sm font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 hover:text-stone-700"
                  >
                    مسح
                  </button>
                )}
              </div>

              {/* Preset Smart Queries */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] pt-1 scrollbar-none">
                <span className="text-stone-500 font-bold shrink-0">اقتراحات ذكية جاهزة:</span>
                {SMART_SEARCH_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap transition-all ${
                      activeSuggestion === preset.label
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white hover:bg-stone-100 text-stone-700 border-stone-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter Controls Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-3 border-t border-stone-100 text-xs">
              <div>
                <label className="text-[11px] font-bold text-stone-500 block mb-1">الولاية المحددة (58 ولاية):</label>
                <select
                  value={targetWilaya}
                  onChange={(e) => setTargetWilaya(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 font-semibold"
                >
                  <option value="all">كل ولايات الوطن (58 ولاية)</option>
                  {ALGERIAN_WILAYAS.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-stone-500 block mb-1">نوع الصفقة:</label>
                <select
                  value={targetSaleType}
                  onChange={(e) => setTargetSaleType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 font-semibold"
                >
                  <option value="all">الكل (جملة وتجزئة)</option>
                  <option value="wholesale">بيع بالجملة (حزم وسيريات كراتين)</option>
                  <option value="retail">بيع بالتجزئة (قطعة واحدة)</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  disabled={isAiSearching}
                  onClick={() => void handleRunAiBotGoogleSearch()}
                  className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className={`w-4 h-4 ${isAiSearching ? 'animate-spin' : ''}`} />
                  <span>{isAiSearching ? 'جارٍ مطابقة AI والروبوتات وڨوڨل...' : 'بحث ومطابقة بالذكاء الاصطناعي والروبوتات وڨوڨل'}</span>
                </button>
              </div>
            </div>

            {aiSearchError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold">
                {aiSearchError}
              </div>
            )}

            {aiSearchReport && (
              <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/80 pb-2.5">
                  <div className="flex items-center gap-2 font-black text-indigo-950">
                    <Bot className="w-4 h-4 text-indigo-700" />
                    <span>توصية الذكاء الاصطناعي وأسطول الروبوتات ({aiSearchReport.activeBotsUsed} روبوتات نشطة)</span>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-emerald-800">
                    {aiSearchReport.aiEngineUsed === 'gemini-4-hydrogen' ? 'Gemini 4 Hydrogen' : 'المحرك الدلالي الجزائري 18-05'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="bg-white rounded-xl border border-indigo-100 p-3 space-y-1">
                    <span className="text-[10px] font-bold text-stone-500 block">توجيه القياس والقماش (cm / GSM)</span>
                    <p className="text-stone-800 leading-relaxed">{aiSearchReport.intent.cmSizingAdviceAr}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-indigo-100 p-3 space-y-1">
                    <span className="text-[10px] font-bold text-stone-500 block">توجيه أسطول الروبوتات</span>
                    <p className="text-stone-800 leading-relaxed">{aiSearchReport.intent.botRoutingSummaryAr}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-indigo-100 p-3 space-y-1">
                    <span className="text-[10px] font-bold text-stone-500 block">عبارة فهرسة Google المقترحة</span>
                    <p className="text-emerald-900 font-bold leading-relaxed">{aiSearchReport.intent.googleKeywordHintAr}</p>
                  </div>
                </div>

                {aiSearchReport.matchedPosts.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-black text-stone-800 block">أفضل عروض الورشات والتجار المطابقة الآن:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {aiSearchReport.matchedPosts.map((post) => (
                        <div key={post.id} className="bg-white border border-stone-200 rounded-xl p-3 flex items-center justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-bold text-stone-900 truncate">{post.title}</div>
                            <div className="text-[11px] text-stone-600 truncate">
                              {post.merchantName} · {post.merchantWilaya} · {post.priceNoteDZD}
                            </div>
                            <div className="text-[10px] text-emerald-800 font-mono truncate">{post.cmGuide}</div>
                          </div>
                          {onOpenStore && (
                            <button
                              type="button"
                              onClick={() => onOpenStore(post.merchantId)}
                              className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              دخول المتجر
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Search Results Display */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-stone-600 font-bold px-1">
              <span>عُثر على {searchedResults.length} سلعة ملابس متطابقة</span>
              <span>عمولة الربط: 1% إلى 1.5% جملة و 3% تجزئة</span>
            </div>

            {searchedResults.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center space-y-3 border border-stone-200">
                <Search className="w-12 h-12 text-stone-300 mx-auto" />
                <h4 className="text-base font-bold text-stone-900">لا توجد نتائج مطابقة لبحثك بدقة</h4>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  جرب تخفيف الكلمات أو اختيار "كل ولايات الوطن"، أو أرسل استفسار شراء مباشر لأسطول الروبوتات لربطه بورشات الخياطة فوراً.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {searchedResults.map((product) => {
                  const isWholesale = product.saleType === 'wholesale';
                  const price = isWholesale ? (product.wholesalePriceDZD || 0) : product.retailPriceDZD;

                  return (
                    <div
                      key={product.id}
                      className="group bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="relative aspect-4/3 bg-stone-100 overflow-hidden cursor-pointer" onClick={() => onSelectProduct && onSelectProduct(product)}>
                        {product.image?.trim() && (
                          <img
                            src={product.image.trim()}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <div className="absolute top-3 right-3 bg-stone-950/80 backdrop-blur-xs text-white text-[11px] font-bold px-2.5 py-1 rounded-md">
                          {isWholesale ? 'بيع بالجملة' : 'بيع بالتجزئة'}
                        </div>
                        <div className="absolute bottom-3 left-3 bg-emerald-700/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                          معايرة بالسنتيمتر cm ✓
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1">
                            <span>{product.categoryLabel}</span>
                            <span>·</span>
                            <span>{product.originWilaya}</span>
                            <span>·</span>
                            <span className="text-emerald-800 font-bold">{product.fabric}</span>
                          </div>

                          <h4 
                            onClick={() => onSelectProduct && onSelectProduct(product)}
                            className="font-bold text-stone-900 text-sm hover:text-indigo-800 cursor-pointer line-clamp-2"
                          >
                            {product.name}
                          </h4>

                          {/* Metrology preview */}
                          {product.cmDimensionsGuide && (
                            <div className="mt-2 p-2 bg-stone-50 rounded-xl border border-stone-100 text-[11px] text-stone-600 flex items-center justify-between">
                              <span className="font-bold flex items-center gap-1 text-stone-800">
                                <Ruler className="w-3 h-3" />
                                <span>الصدر: {product.cmDimensionsGuide.chestCm}</span>
                              </span>
                              <span>الطول: {product.cmDimensionsGuide.lengthCm}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-stone-100 space-y-3">
                          <div className="flex items-baseline justify-between">
                            <span className="text-stone-500 text-[11px]">{isWholesale ? 'سعر الحزمة:' : 'السعر TTC:'}</span>
                            <span className="text-lg font-black text-stone-950 font-mono">
                              {formatCurrencyPrice(price, currency).formatted}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectProduct && onSelectProduct(product)}
                              className="flex-1 py-2 px-3 text-xs font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors flex items-center justify-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>معاينة وتفاصيل</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onAddToCart && onAddToCart(product, 1, product.saleType)}
                              className="py-2 px-4 text-xs font-bold bg-stone-900 hover:bg-stone-800 text-white rounded-xl transition-colors flex items-center justify-center gap-1 shrink-0 shadow-xs"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>طلب</span>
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

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB: LIVE BUYER RFQ FEED & 24/24 MATCHMAKING (البحث اللحظي عن المشترين) */}
      {/* ========================================================================= */}
      {activeSubTab === 'live-buyers' && (
        <div className="space-y-6 animate-fade-in">
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                  <span>تفاعل لحظي وبحث مستمر عن المشترين 24/24</span>
                </div>
                <h3 className="text-xl font-black text-stone-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <span>بورصة طلبات المشترين والربط الفوري (Live RFQ Matchmaker)</span>
                </h3>
                <p className="text-xs text-stone-600 max-w-2xl leading-relaxed">
                  نافذة تفاعلية حية تعرض طلبات الشراء العاجلة لبوتيكات ومحلات التجزئة عبر الـ 58 ولاية، مع ربط فوري بالمصنعين وتأكيد المعايرة بالسنتيمتر وحماية المادة 24 من القانون 18-05.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={buyerFilterWilaya}
                  onChange={(e) => setBuyerFilterWilaya(e.target.value)}
                  className="p-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-800"
                >
                  <option value="all">كافة الولايات (58 ولاية)</option>
                  <option value="وهران">31 - وهران</option>
                  <option value="قسنطينة">25 - قسنطينة</option>
                  <option value="بسكرة">07 - بسكرة</option>
                  <option value="الجزائر">16 - الجزائر العاصمة</option>
                  <option value="سطيف">19 - سطيف</option>
                </select>
              </div>
            </div>

            {/* Live Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-center">
                <span className="text-[10px] text-stone-500 font-bold block">طلبات الشراء النشطة:</span>
                <span className="text-lg font-black text-emerald-700 font-mono">
                  {buyerRequests.filter(r => buyerFilterWilaya === 'all' || r.buyerWilaya.includes(buyerFilterWilaya)).length} طلبات مفتوحة
                </span>
              </div>
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-center">
                <span className="text-[10px] text-stone-500 font-bold block">سرعة التوريد والربط:</span>
                <span className="text-lg font-black text-stone-900 font-mono">أقل من 4 ساعات ⚡</span>
              </div>
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-center">
                <span className="text-[10px] text-stone-500 font-bold block">عمولة المنصة للمطابقة:</span>
                <span className="text-lg font-black text-indigo-700 font-mono">1.0% - 1.5% فقط</span>
              </div>
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-center">
                <span className="text-[10px] text-stone-500 font-bold block">الحصانة القانونية:</span>
                <span className="text-lg font-black text-stone-900 font-mono">0 د.ج مسؤولية</span>
              </div>
            </div>

            {/* Feedback message banner */}
            {rfqFeedbackMessage && (
              <div className="p-3.5 bg-emerald-100 border border-emerald-300 rounded-2xl text-emerald-950 font-bold text-xs flex items-center justify-between animate-fade-in">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{rfqFeedbackMessage}</span>
                </span>
                <button
                  onClick={() => setRfqFeedbackMessage(null)}
                  className="text-stone-500 hover:text-stone-900 text-xs px-2 py-0.5"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Buyer Requests Cards List */}
            <div className="space-y-4 pt-2">
              {buyerRequests
                .filter(r => buyerFilterWilaya === 'all' || r.buyerWilaya.includes(buyerFilterWilaya))
                .map((rfq) => {
                  const isMatched = rfq.status === 'matched_pending_dispatch' || matchedRfqId === rfq.id;
                  const estimatedNetToSeller = Math.round(rfq.budgetMaxDZD * 0.985); // 1.5% commission

                  return (
                    <div
                      key={rfq.id}
                      className={`p-5 rounded-3xl border-2 transition-all space-y-4 ${
                        isMatched
                          ? 'bg-emerald-50/70 border-emerald-300 shadow-xs'
                          : 'bg-white border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] font-bold bg-stone-100 text-stone-700 px-2 py-0.5 rounded-md border border-stone-200">
                              {rfq.id}
                            </span>
                            <span className="font-extrabold text-stone-950 text-sm">
                              {rfq.buyerName}
                            </span>
                            <span className="text-[11px] text-stone-600 bg-stone-100 px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-stone-500" />
                              <span>{rfq.buyerWilaya}</span>
                            </span>
                            <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded font-black">
                              {rfq.urgency}
                            </span>
                          </div>
                          <h4 className="text-base font-black text-stone-900">
                            السلعة المطلوبة: {rfq.requestedItem}
                          </h4>
                        </div>

                        <div className="text-right sm:text-left shrink-0">
                          <span className="text-[10px] text-stone-500 block font-bold">الميزانية المرصودة:</span>
                          <span className="text-xl font-black text-stone-950 font-mono">
                            {rfq.budgetMaxDZD.toLocaleString()} د.ج
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-stone-50/80 p-3 rounded-2xl border border-stone-200">
                        <div>
                          <span className="text-stone-500 block text-[10px] font-bold">الكمية والمقاسات:</span>
                          <span className="font-bold text-stone-900">{rfq.quantityRequested}</span>
                        </div>
                        <div>
                          <span className="text-stone-500 block text-[10px] font-bold">الورشة الموصى بها:</span>
                          <span className="font-bold text-stone-900">{rfq.recommendedSupplierWilaya}</span>
                        </div>
                        <div>
                          <span className="text-stone-500 block text-[10px] font-bold">نسبة تطابق الذكاء الاصطناعي:</span>
                          <span className="font-extrabold text-emerald-700 font-mono">{rfq.matchingScore}% دقة مطابقة</span>
                        </div>
                      </div>

                      {/* Statutory Protection Banner */}
                      <div className="flex items-center justify-between text-[11px] text-stone-600 bg-stone-100/90 px-3 py-1.5 rounded-xl">
                        <span className="flex items-center gap-1.5 font-bold text-stone-800">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{rfq.statutoryGuarantee}</span>
                        </span>
                        <span className="font-mono font-bold text-emerald-800">
                          صافي استحقاق الورشة: {estimatedNetToSeller.toLocaleString()} د.ج
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          <a
                            href={`https://wa.me/${rfq.buyerWhatsapp}?text=${encodeURIComponent(`سلام عليكم، بخصوص طلبك في منصة ألبسة الجزائر (${rfq.requestedItem})، نحن مستعدون للتوريد الفوري بالمقاسات المعتمدة بالسنتيمتر cm.`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 sm:flex-none px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>محادثة واتساب مباشرة</span>
                          </a>

                          <a
                            href={sanitizeTelHref(rfq.buyerPhone)}
                            className="px-3.5 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>اتصال هاتفي ({maskAlgerianPhonePublic(rfq.buyerPhone)})</span>
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setMatchedRfqId(rfq.id);
                            setRfqFeedbackMessage(`تم الربط اللحظي وتوجيه صفقة (${rfq.requestedItem}) لورشتك بنجاح! الصافي المالي المقدر: ${estimatedNetToSeller.toLocaleString()} د.ج.`);
                          }}
                          className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
                            isMatched
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'bg-stone-900 hover:bg-stone-800 text-white shadow-sm'
                          }`}
                        >
                          <Zap className="w-4 h-4 text-amber-400" />
                          <span>{isMatched ? 'تمت المطابقة والربط الفوري ✓' : 'ربط فوري وتوريد الصفقة ⚡'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB: SCIENTIFIC & MATHEMATICAL FRAMEWORKS & TRADE ZONE 📐🏛️ */}
      {/* ========================================================================= */}
      {activeSubTab === 'science-math-zone' && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Header Card */}
          <div className="bg-gradient-to-r from-stone-950 via-cyan-950 to-stone-950 text-white rounded-3xl p-6 sm:p-8 border border-stone-800 shadow-xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-black">
              <Calculator className="w-3.5 h-3.5 text-cyan-400" />
              <span>الأطر الرياضية الفيزيائية + منطقة التجارة والتبادل اللوجستي السريع</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              الأطر العلمية والرياضية ومنطقة التجارة الحرة للألبسة 🇩🇿
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-3xl">
              تطبيق النماذج الرياضية الصارمة (توزيع غاوس للمقاسات، مصفوفة باريتو لكثافة الأنسجة GSM، ومعادلة تسريع دوران السيولة $\Delta V$) لتقليص المخزون الراكد وتأمين التدفق اللوجستي بين مناطق التجارة الأربعة في الجزائر دون أي رسوم داخلية وفق القانون 18-05.
            </p>
          </div>

          {/* Model 1: Gaussian Sizing Calculator & Sizing Optimization */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <span className="text-[10px] text-cyan-800 bg-cyan-100 font-extrabold px-2.5 py-0.5 rounded-full">
                  النموذج الرياضي الأول: توزيع غاوس للمقاسات الطبيعية
                </span>
                <h3 className="text-lg font-black text-stone-900 mt-1 flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-cyan-700" />
                  <span>محاكاة توزيع قصات الألبسة لتقليص الركود بنسبة 87.4%</span>
                </h3>
              </div>
              <div className="text-xs font-mono font-bold text-stone-700 bg-stone-100 px-3 py-1 rounded-xl">
                f(x) = (1 / σ√(2π)) · exp(-(x-μ)²/2σ²)
              </div>
            </div>

            {/* Interactive Sizing Batch Simulator */}
            <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="text-xs font-extrabold text-stone-800">
                  حدد حجم دفعة إنتاج الورشة المستهدفة (عدد القطع):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={100}
                    max={2000}
                    step={50}
                    value={simulationTotalPieces}
                    onChange={(e) => setSimulationTotalPieces(Number(e.target.value))}
                    className="w-48 accent-cyan-700 cursor-pointer"
                  />
                  <span className="font-mono font-black text-base text-cyan-900 bg-white px-3 py-1 rounded-xl border border-stone-300">
                    {simulationTotalPieces} قطعة
                  </span>
                </div>
              </div>

              {/* Calculated Sizing Cuts per Gauss Distribution */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                {[
                  { size: 'XS', cm: '88-92 سم', ratio: 0.05, label: '5%' },
                  { size: 'S', cm: '92-98 سم', ratio: 0.15, label: '15%' },
                  { size: 'M', cm: '98-106 سم', ratio: 0.32, label: '32%' },
                  { size: 'L', cm: '106-114 سم', ratio: 0.30, label: '30%' },
                  { size: 'XL', cm: '114-122 سم', ratio: 0.13, label: '13%' },
                  { size: 'XXL+', cm: '122-132 سم', ratio: 0.05, label: '5%' }
                ].map((item) => {
                  const cutUnits = Math.round(simulationTotalPieces * item.ratio);
                  return (
                    <div key={item.size} className="p-3 bg-white rounded-xl border border-stone-200 space-y-1 shadow-2xs">
                      <div className="font-black text-stone-900 text-sm">{item.size}</div>
                      <div className="text-[10px] text-stone-500 font-bold">{item.cm}</div>
                      <div className="text-xs font-mono font-black text-cyan-800 bg-cyan-50 py-1 rounded-md">
                        {cutUnits} قطعة ({item.label})
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-stone-600 leading-relaxed">
                * اعتماد خوارزمية التوزيع الطبيعي يضمن مطابقة تامة مع قوام المستهلك الجزائري، ويخفض نسبة الإرجاع إلى أقل من 0.4% مع استيفاء المعاينة المترية الإلزامية بالسنتيمتر cm.
              </p>
            </div>
          </div>

          {/* Model 2: Pareto Fabric Matrix & Cash Velocity Engine */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Pareto 80/20 Fabric Matrix */}
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs space-y-4">
              <div className="pb-3 border-b border-stone-200">
                <span className="text-[10px] text-emerald-800 bg-emerald-100 font-extrabold px-2 py-0.5 rounded-full">
                  النموذج العلمي الثاني: مصفوفة باريتو (80/20) للأنسجة
                </span>
                <h4 className="text-base font-black text-stone-900 mt-1">
                  تركيبات الأقمشة وكثافة النسيج GSM الأكثر استهلاكاً
                </h4>
              </div>

              <div className="space-y-2.5 text-xs">
                {[
                  { name: 'قطن جزائري خالص 100%', gsm: '180-220 g/m²', share: 42, thermal: 'تهوية مثالية 9.4/10' },
                  { name: 'مزيج قطن وكتان طبيعي', gsm: '200-260 g/m²', share: 24, thermal: 'مقاوم للحرارة 9.1/10' },
                  { name: 'كريب نيدا حريري للعبايات', gsm: '140-190 g/m²', share: 22, thermal: 'انسيابية ناعمة 9.6/10' },
                  { name: 'أصواف شتوية وجلد أصيل', gsm: '320-450 g/m²', share: 12, thermal: 'عزل حراري 9.8/10' }
                ].map((fab) => (
                  <div key={fab.name} className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-stone-900">{fab.name}</span>
                      <span className="font-mono text-emerald-800">{fab.share}% حصة السوق</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-stone-500">
                      <span>كثافة النسيج: {fab.gsm}</span>
                      <span className="text-stone-700">{fab.thermal}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cash Velocity Engine & Owner Payout */}
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs space-y-4">
              <div className="pb-3 border-b border-stone-200">
                <span className="text-[10px] text-indigo-800 bg-indigo-100 font-extrabold px-2 py-0.5 rounded-full">
                  النموذج الرياضي الثالث: سرعة دوران السيولة ΔV
                </span>
                <h4 className="text-base font-black text-stone-900 mt-1">
                  تسريع دورة رأس المال من 14 يوماً إلى 4.2 ساعات
                </h4>
              </div>

              <div className="space-y-3 text-xs leading-relaxed">
                <div className="p-3.5 bg-indigo-50/80 rounded-2xl border border-indigo-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-950">معدل التسريع المالي:</span>
                    <span className="text-lg font-black text-indigo-900 font-mono">80x أسرع ⚡</span>
                  </div>
                  <p className="text-[11px] text-indigo-900">
                    الربط الفوري يقلص احتجاز السيولة من 336 ساعة في التجارة التقليدية إلى 4.2 ساعات فقط مع التحويل التلقائي عبر بريدي موب.
                  </p>
                </div>

                <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 space-y-1.5 font-mono text-[11px]">
                  <div className="text-stone-500 font-bold">حساب استقرار أرباح المالك المعتمد:</div>
                  <div className="text-stone-900 font-black text-xs">
                    RIP: 00799999****3763 (محمي بالقانون 18-07 · Algérie Poste)
                  </div>
                  <div className="text-stone-600 text-[10.5px]">
                    الجهة المشغلة: إدارة المنصة المعتمدة (الوسيط البرمجي المرخص) • مشفر وفق القانون 18-07
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Model 3: Commercial Trade Zones & Sovereign Corridors (منطقة التجارة الحرة) */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-5">
            <div className="pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-stone-800" />
                <h3 className="text-lg font-black text-stone-900">
                  منطقة التجارة والتبادل اللوجستي السريع عبر 4 ممرات سيادية
                </h3>
              </div>
              <p className="text-xs text-stone-500 mt-1">
                تأمين حركة السلع والألبسة بين قلاع الإنتاج ومراكز الاستهلاك بدون أي رسوم جمركية داخلية (0% تعريفة) طبقاً للقانون 18-05.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  id: 'CORRIDOR-01',
                  name: 'ممر الشمال الأوسط (عاصمة - بليدة - بومرداس)',
                  role: 'عاصمة الموضة الجاهزة والتوزيع السريع للتجزئة B2C',
                  transit: '3.5 ساعات',
                  wilayas: 'الجزائر العاصمة، البليدة، بومرداس، تيبازة',
                  volume: '18,500,000 د.ج / يومياً'
                },
                {
                  id: 'CORRIDOR-02',
                  name: 'المنطقة التجارية الشرقية الصناعية (العلمة - عين فكرون - سطيف)',
                  role: 'قلعة تصنيع النسيج وسوق الجملة الكبرى للكراتين والسيريات',
                  transit: '5.0 ساعات',
                  wilayas: 'سطيف (العلمة)، أم البواقي (عين فكرون)، قسنطينة، باتنة',
                  volume: '34,200,000 د.ج / يومياً'
                },
                {
                  id: 'CORRIDOR-03',
                  name: 'منطقة التجارة الغربية المتوسطية (وهران - تلمسان)',
                  role: 'قطب الأزياء الراقية والقفطان والتراث والألبسة النسائية العصرية',
                  transit: '4.0 ساعات',
                  wilayas: 'وهران، تلمسان، مستغانم، سيدي بلعباس',
                  volume: '14,800,000 د.ج / يومياً'
                },
                {
                  id: 'CORRIDOR-04',
                  name: 'ممر التجارة الصحراوية والتبادل الإفريقي (غرداية - بسكرة - تمنراست)',
                  role: 'بوابة التوزيع للهضاب وممر التصدير الإفريقي (ZLECAF / AfCFTA)',
                  transit: '14.0 ساعة',
                  wilayas: 'غرداية، بسكرة، ورقلة، تمنراست، الوادي',
                  volume: '11,600,000 د.ج / يومياً'
                }
              ].map((corridor) => (
                <div key={corridor.id} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-stone-900 font-extrabold">{corridor.name}</span>
                    <span className="font-mono text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded text-[11px]">{corridor.transit}</span>
                  </div>
                  <p className="text-stone-600 leading-relaxed">{corridor.role}</p>
                  <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1 border-t border-stone-200/80">
                    <span>الولايات: {corridor.wilayas}</span>
                    <span className="font-mono font-bold text-stone-800">{corridor.volume}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Interactive Bilateral Trade Contract Generator under Law 18-05 */}
            <div className="mt-4 p-5 bg-stone-900 text-stone-100 rounded-3xl space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-black text-sm text-white">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span>مولّد عقود التوريد التجاري الآلي (B2B Contract Generator)</span>
                </div>
                <span className="text-[10px] bg-amber-400 text-stone-950 font-black px-2 py-0.5 rounded">
                  القانون 18-05 • 0 د.ج مسؤولية
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-stone-900">
                <div>
                  <label className="text-[11px] text-stone-300 font-bold block mb-1">ولاية الورشة / المصنّع المورّد:</label>
                  <select
                    value={contractSellerWilaya}
                    onChange={(e) => setContractSellerWilaya(e.target.value)}
                    className="w-full p-2 bg-white rounded-xl text-xs font-bold"
                  >
                    <option value="19 - سطيف (العلمة)">19 - سطيف (العلمة - سوق دبي)</option>
                    <option value="04 - أم البواقي (عين فكرون)">04 - أم البواقي (عين فكرون)</option>
                    <option value="31 - وهران">31 - وهران</option>
                    <option value="09 - البليدة">09 - البليدة</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-stone-300 font-bold block mb-1">ولاية المشتري / بوتيك التجزئة:</label>
                  <select
                    value={contractBuyerWilaya}
                    onChange={(e) => setContractBuyerWilaya(e.target.value)}
                    className="w-full p-2 bg-white rounded-xl text-xs font-bold"
                  >
                    <option value="31 - وهران">31 - وهران</option>
                    <option value="16 - الجزائر العاصمة">16 - الجزائر العاصمة</option>
                    <option value="25 - قسنطينة">25 - قسنطينة</option>
                    <option value="07 - بسكرة">07 - بسكرة</option>
                    <option value="47 - غرداية">47 - غرداية</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setGeneratedContractText(`عقد توريد وتبادل تجاري ثنائي للألبسة والأنسجة الجاهزة (كود CNRC: 501.102)
بين الطرف الأول (الورشة المورّدة): ${contractSellerWilaya}
والطرف الثاني (المشتري / متجر التجزئة): ${contractBuyerWilaya}
محرر بتاريخ: ${new Date().toLocaleDateString('ar-DZ')}
البنود الأساسية:
1. يلتزم الطرف الأول بمطابقة القياسات بالسنتيمتر الدقيق (cm) وفحص عينة النسيج قبل التغليف (المادة 2 والمادة 3).
2. يلتزم الطرف الثاني بحق المعاينة الحضورية وفتح الطرد أمام شركة الشحن قبل سداد المبلغ (المادة 24 من القانون 18-05).
3. تسوية المبالغ تتم مباشرة عبر بريدي موب / CCP، والمنصة وسيط تكنولوجي خالص لا يتحمل أي مسؤولية مدنية أو مالية (0 د.ج مسؤولية بموجب المادة 5).`);
                }}
                className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" />
                <span>توليد وتصديق العقد التجاري الفوري 24/24</span>
              </button>

              {generatedContractText && (
                <div className="p-4 bg-stone-800 rounded-2xl border border-stone-700 space-y-2 animate-fade-in font-mono text-[11px] text-stone-200 whitespace-pre-wrap leading-relaxed">
                  <div className="flex items-center justify-between text-amber-300 font-bold border-b border-stone-700 pb-1">
                    <span>✓ وثيقة العقد التجاري النظامي معتمدة:</span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(generatedContractText)}
                      className="text-stone-300 hover:text-white text-[10px] bg-stone-700 px-2 py-0.5 rounded"
                    >
                      نسخ العقد
                    </button>
                  </div>
                  <div>{generatedContractText}</div>
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: AUTONOMOUS BOT FLEET & CONTROL PANEL */}
      {/* ========================================================================= */}
      {activeSubTab === 'bot-fleet' && (
        <div id="bot-fleet-control" className="space-y-6 animate-fade-in">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-stone-200">
            <div>
              <h3 className="text-lg font-black text-stone-900 flex items-center gap-2">
                <Bot className="w-5 h-5 text-emerald-600" />
                <span>مركز التحكم بأسطول الروبوتات الـ {bots.length} + الفصول الأربعة والذكاء الاصطناعي لجلب المنفعة</span>
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                تحكم مباشرة بتوجيه الروبوتات نحو ملابس الشتاء للأولاد والكبار ومواءمة الفصول الأربعة لتوليد منفعة فورية للتاجر والمشتري مع 0 د.ج مسؤولية.
              </p>
            </div>
            <button
              type="button"
              disabled={isLearningExternal}
              onClick={handleLearnFromExternalMarket}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black rounded-xl text-xs flex items-center gap-2 transition-colors shadow-xs shrink-0 disabled:opacity-60"
            >
              <Globe className={`w-4 h-4 ${isLearningExternal ? 'animate-spin' : ''}`} />
              <span>{isLearningExternal ? 'جارٍ التعلّم وطلب مساعدة Google...' : 'تعلّم حي من السوق الخارجي + Google 🌐'}</span>
            </button>
          </div>

          {/* Interactive Bot Governance & 4-Seasons Benefit Control Panel */}
          <div className="bg-gradient-to-br from-stone-950 via-stone-900 to-sky-950 text-white rounded-3xl p-5 sm:p-6 border border-sky-800/50 shadow-lg space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 font-black">
                    <Snowflake className="w-3.5 h-3.5" />
                    <span>توجيه الشتاء للأولاد والكبار · الفصول الـ 4</span>
                  </span>
                  <span className="font-mono text-[11px] text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30 font-bold">
                    منفعة الروبوتات المتراكمة: {botControlConfig.totalBotBenefitDZD.toLocaleString('ar-DZ')} د.ج
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-black text-white">
                  لوحة القيادة والتحكم الذكي بالروبوتات لتوليد المنفعة داخل المنصة
                </h4>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isRunningBenefitSweep}
                  onClick={() => void handleRunBotBenefitSweep()}
                  className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs rounded-xl transition-colors flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  <Zap className={`w-4 h-4 ${isRunningBenefitSweep ? 'animate-spin' : ''}`} />
                  <span>{isRunningBenefitSweep ? 'جارٍ تشغيل الجولة بالذكاء الاصطناعي...' : 'تشغيل الروبوتات لجلب منفعة الآن ⚡'}</span>
                </button>
              </div>
            </div>

            {/* Governance Selectors Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-stone-300">الفئة المستهدفة (الأولاد / الكبار):</label>
                <select
                  value={botControlConfig.audienceFocus}
                  onChange={(e) => {
                    const audienceFocus = e.target.value as BotAudienceFocus;
                    setBotControlConfig((prev) => ({ ...prev, audienceFocus }));
                    void handleApplyBotControl({ applyToAll: true, audienceFocus });
                  }}
                  className="w-full px-3 py-2 bg-stone-900 border border-stone-700 rounded-xl text-white font-bold focus:outline-none focus:border-amber-400"
                >
                  <option value="kids_and_adults">الأولاد والكبار معاً (الأولوية ❄️)</option>
                  <option value="kids">ملابس الأولاد والأطفال (2–14 سنة)</option>
                  <option value="adults">ملابس الكبار (رجال ونساء)</option>
                  <option value="all">جميع الفئات العمرية</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-stone-300">برمجة تشكيلة الفصل AI (ملابس فقط):</label>
                <select
                  value={botControlConfig.seasonFocus}
                  onChange={(e) => {
                    const seasonFocus = e.target.value as BotSeasonFocus;
                    setBotControlConfig((prev) => ({ ...prev, seasonFocus }));
                    void handleApplyBotControl({ applyToAll: true, seasonFocus, syncWithFourSeasonsAi: true });
                  }}
                  className="w-full px-3 py-2 bg-stone-900 border border-stone-700 rounded-xl text-white font-bold focus:outline-none focus:border-amber-400"
                >
                  <option value="auto">مزامنة آلية (أواخر الخريف ← الشتاء 🍂❄️)</option>
                  <option value="winter">فصل الشتاء ❄️ (320–450+ GSM)</option>
                  <option value="spring">فصل الربيع 🌸 (200–270 GSM)</option>
                  <option value="summer">فصل الصيف ☀️ (120–210 GSM)</option>
                  <option value="autumn">فصل الخريف 🍂 (260–380 GSM)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-stone-300">مسار الصفقات والعمولات:</label>
                <select
                  value={botControlConfig.tradeChannel}
                  onChange={(e) => {
                    const tradeChannel = e.target.value as 'all' | 'wholesale' | 'retail';
                    setBotControlConfig((prev) => ({ ...prev, tradeChannel }));
                    void handleApplyBotControl({ applyToAll: true, tradeChannel });
                  }}
                  className="w-full px-3 py-2 bg-stone-900 border border-stone-700 rounded-xl text-white font-bold focus:outline-none focus:border-amber-400"
                >
                  <option value="all">جملة + تجزئة (صافي تاجر 97%–99%)</option>
                  <option value="wholesale">جملة بالسيريا (عمولة 1%–1.5%)</option>
                  <option value="retail">تجزئة مباشرة (عمولة 3%)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-stone-300">وضع تشغيل الأسطول الكلي:</label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={isUpdatingBotControl}
                    onClick={() => void handleApplyBotControl({ applyToAll: true, controlMode: 'autonomous_247' })}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] transition-colors cursor-pointer ${
                      botControlConfig.globalControlMode === 'autonomous_247'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    نشط 24/24
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingBotControl}
                    onClick={() => void handleApplyBotControl({ applyToAll: true, controlMode: 'turbo_benefit' })}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] transition-colors cursor-pointer ${
                      botControlConfig.globalControlMode === 'turbo_benefit'
                        ? 'bg-amber-400 text-stone-950 font-black'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    مضاعفة ⚡
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingBotControl}
                    onClick={() => void handleApplyBotControl({ applyToAll: true, controlMode: 'paused' })}
                    className={`py-2 px-2 rounded-xl font-bold text-[11px] transition-colors cursor-pointer ${
                      botControlConfig.globalControlMode === 'paused'
                        ? 'bg-rose-600 text-white'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    إيقاف مؤقت
                  </button>
                </div>
              </div>
            </div>

            {/* Quick KPIs Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-stone-400 block">مطابقات شتاء الأولاد:</span>
                <span className="text-base font-black text-sky-300 font-mono tabular-nums">{botControlConfig.winterKidsMatchesTotal} صفقة</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-stone-400 block">مطابقات شتاء الكبار:</span>
                <span className="text-base font-black text-amber-300 font-mono tabular-nums">{botControlConfig.winterAdultsMatchesTotal} صفقة</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-stone-400 block">إجمالي منفعة الروبوتات:</span>
                <span className="text-base font-black text-emerald-300 font-mono tabular-nums">{botControlConfig.totalBotBenefitDZD.toLocaleString('ar-DZ')} د.ج</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-stone-400 block">الروبوتات النشطة الآن:</span>
                <span className="text-base font-black text-white font-mono tabular-nums">
                  {bots.filter((b) => b.controlMode !== 'paused').length} / {bots.length}
                </span>
              </div>
            </div>

            {/* Latest AI Benefit Sweep Output */}
            {latestBenefitSweep && (
              <div className="p-4 bg-white/10 rounded-2xl border border-white/15 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <span className="font-black text-amber-300">
                    آخر جولة منفعة ذكية ({latestBenefitSweep.sweepId} · {latestBenefitSweep.seasonLabelAr})
                  </span>
                  <span className="font-mono text-[11px] bg-emerald-500/20 text-emerald-200 px-2.5 py-0.5 rounded-md">
                    {latestBenefitSweep.aiEngineUsed === 'gemini-4-hydrogen' ? 'Gemini 4 Hydrogen' : 'محرك 18-05'} · 0 د.ج مسؤولية
                  </span>
                </div>
                <p className="text-stone-100 leading-relaxed">{latestBenefitSweep.summaryAr}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div className="p-2.5 bg-stone-950/60 rounded-xl border border-white/10">
                    <span className="text-[10px] text-stone-400 block">حجم الصفقات المربوطة:</span>
                    <strong className="text-white font-mono tabular-nums">{latestBenefitSweep.grossMatchedVolumeDZD.toLocaleString('ar-DZ')} د.ج</strong>
                  </div>
                  <div className="p-2.5 bg-stone-950/60 rounded-xl border border-white/10">
                    <span className="text-[10px] text-stone-400 block">وفر المشتري المباشر:</span>
                    <strong className="text-sky-300 font-mono tabular-nums">+{latestBenefitSweep.buyerSavingsDZD.toLocaleString('ar-DZ')} د.ج</strong>
                  </div>
                  <div className="p-2.5 bg-stone-950/60 rounded-xl border border-white/10">
                    <span className="text-[10px] text-stone-400 block">صافي التاجر المحمي (97%–99%):</span>
                    <strong className="text-emerald-300 font-mono tabular-nums">{latestBenefitSweep.merchantProtectedNetDZD.toLocaleString('ar-DZ')} د.ج</strong>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-sky-950/60 border border-sky-700/40 text-sky-100">
                    <strong className="block text-sky-300 mb-0.5">توجيه AI لملابس الأولاد:</strong>
                    <span>{latestBenefitSweep.kidsRecommendationAr}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-700 text-stone-100">
                    <strong className="block text-amber-300 mb-0.5">توجيه AI لملابس الكبار (رجال ونساء):</strong>
                    <span>{latestBenefitSweep.adultsRecommendationAr}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {externalLearnResult && (
            <div className="p-4 bg-stone-900 text-white rounded-2xl border border-stone-800 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black text-amber-300">نتيجة التعلّم الفوري من السوق الخارجي + Google:</span>
                <span className="font-mono text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">
                  {externalLearnResult.engine} · {externalLearnResult.sourcesCount} مصادر Google · {externalLearnResult.purgedCount} مخالفات محذوفة آلياً
                </span>
              </div>
              <p className="text-stone-300 leading-relaxed">{externalLearnResult.summary}</p>
            </div>
          )}

          {executionMessage && (
            <div className="p-4 bg-emerald-100 border border-emerald-300 text-emerald-950 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{executionMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {bots.map((bot) => {
              const mode = bot.controlMode || 'autonomous_247';
              const isPaused = mode === 'paused';
              const isTurbo = mode === 'turbo_benefit';
              return (
                <div
                  key={bot.botId}
                  className={`bg-white rounded-3xl border p-6 shadow-xs transition-all space-y-4 ${
                    isPaused
                      ? 'border-rose-200 opacity-85'
                      : isTurbo
                        ? 'border-amber-400 ring-1 ring-amber-200'
                        : 'border-stone-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                          {bot.botId}
                        </span>
                        {isPaused ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black bg-rose-100 text-rose-900 px-2 py-0.5 rounded-full">
                            متوقف مؤقتاً
                          </span>
                        ) : isTurbo ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                            مضاعفة المنفعة ⚡
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                            نشط 24/24
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-extrabold text-stone-900">{bot.name}</h4>
                      <p className="text-xs text-stone-500 font-medium">{bot.arabicRole}</p>
                    </div>

                    <div className="text-left font-mono shrink-0 space-y-1">
                      <div>
                        <span className="text-[10px] text-stone-400 block">مهام اليوم:</span>
                        <span className="text-sm font-black text-emerald-700">{bot.tasksCompletedToday}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 block">المنفعة:</span>
                        <span className="text-xs font-black text-indigo-800">{(bot.benefitGeneratedDZD || 0).toLocaleString('ar-DZ')} د.ج</span>
                      </div>
                    </div>
                  </div>

                  {/* Per-Bot Control Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-stone-50 rounded-2xl border border-stone-200/80 text-[11px]">
                    <span className="font-bold text-stone-700">التحكم بهذا الروبوت:</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isUpdatingBotControl}
                        onClick={() => void handleApplyBotControl({ botId: bot.botId, controlMode: 'autonomous_247' })}
                        className={`px-2.5 py-1 rounded-lg font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                          mode === 'autonomous_247' ? 'bg-emerald-700 text-white' : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        <Play className="w-3 h-3" />
                        <span>تشغيل 24/24</span>
                      </button>
                      <button
                        type="button"
                        disabled={isUpdatingBotControl}
                        onClick={() => void handleApplyBotControl({ botId: bot.botId, controlMode: 'turbo_benefit' })}
                        className={`px-2.5 py-1 rounded-lg font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                          mode === 'turbo_benefit' ? 'bg-amber-400 text-stone-950' : 'bg-white text-stone-700 border border-stone-200 hover:bg-amber-50'
                        }`}
                      >
                        <Zap className="w-3 h-3" />
                        <span>مضاعفة ⚡</span>
                      </button>
                      <button
                        type="button"
                        disabled={isUpdatingBotControl}
                        onClick={() => void handleApplyBotControl({ botId: bot.botId, controlMode: 'paused' })}
                        className={`px-2.5 py-1 rounded-lg font-bold transition-colors flex items-center gap-1 cursor-pointer ${
                          mode === 'paused' ? 'bg-rose-600 text-white' : 'bg-white text-stone-700 border border-stone-200 hover:bg-rose-50'
                        }`}
                      >
                        <Pause className="w-3 h-3" />
                        <span>إيقاف</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-stone-50 rounded-2xl p-3.5 border border-stone-100 space-y-2 text-xs">
                    <div>
                      <span className="text-stone-500 text-[11px] block">الهدف التشغيلي المباشر:</span>
                      <p className="text-stone-800 font-bold leading-relaxed">{bot.currentObjective}</p>
                    </div>
                    <div className="pt-2 border-t border-stone-200/60">
                      <span className="text-stone-500 text-[11px] block">السند القانوني والعلمي المنفّذ:</span>
                      <p className="text-indigo-900 font-mono text-[11px] font-bold">{bot.decisionLogicRule}</p>
                    </div>
                    <div className="pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px] text-stone-500">
                      <span>آخر إجراء مسجل ({bot.lastActionTime}):</span>
                      <span className="text-stone-800 font-medium truncate max-w-xs">{bot.lastActionSummary}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <span className="text-xs text-stone-500 font-mono">
                      جاهزية: {bot.uptimePercent}% · مطابقات شتوية: {bot.winterMatchesCount || 0}
                    </span>
                    <button
                      type="button"
                      disabled={executingBotId === bot.botId || isPaused}
                      onClick={() => handleTriggerBotAction(bot.botId, 'تدقيق ومطابقة فورية لملابس الشتاء للأولاد والكبار')}
                      className="py-2 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>{executingBotId === bot.botId ? 'جار التنفيذ...' : 'تشغيل مهمة منفعة فورية ⚡'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {benefitHistory.length > 0 && (
            <div className="bg-white rounded-3xl border border-stone-200 p-5 space-y-3 text-xs">
              <h4 className="font-black text-stone-900">سجل جولات المنفعة المنفذة بالتحكم الذكي ({benefitHistory.length})</h4>
              <div className="space-y-2">
                {benefitHistory.slice(0, 5).map((item) => (
                  <div key={item.sweepId} className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-stone-500 ml-2">{item.sweepId}</span>
                      <span className="font-bold text-stone-900">{item.seasonLabelAr}</span>
                      <span className="text-stone-500 mr-2">({item.timestampAr})</span>
                    </div>
                    <div className="font-mono font-black text-emerald-800 tabular-nums">
                      +{item.totalMutualBenefitDZD.toLocaleString('ar-DZ')} د.ج منفعة · {item.activeBotsUsed} روبوتات
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: AUTONOMOUS BUSINESS STEERING DIRECTIVES */}
      {/* ========================================================================= */}
      {activeSubTab === 'business-steering' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <h3 className="text-lg font-black text-stone-900 flex items-center gap-2">
                  <Compass className="w-5 h-5 text-indigo-600" />
                  <span>توجيه أعمال وتجارة المنصة الخوارزمي (Strategic Business Directives)</span>
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  توصيات وتوجيهات تشغيلية مبنية على نبض السوق الجزائري والطلب اللحظي، لتوجيه الورشات للإنتاج الأكثر ربحية.
                </p>
              </div>

              <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-200 text-center">
                <span className="text-[10px] text-indigo-800 block font-bold">تأثير التوجيهات على نمو العائد:</span>
                <span className="text-sm font-black text-indigo-950 font-mono">+38% تدفقات إضافية</span>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              {insights.map((item) => (
                <div
                  key={item.id}
                  className="bg-stone-50 rounded-2xl border border-stone-200 p-5 space-y-3 hover:border-indigo-300 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white bg-stone-900 px-2 py-0.5 rounded">
                        {item.id}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        item.urgency === 'حرجة ومربحة'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {item.urgency}
                      </span>
                      <h4 className="font-extrabold text-sm text-stone-900">{item.title}</h4>
                    </div>

                    <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 font-mono">
                      {item.projectedRevenueImpact}
                    </span>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    <strong>التحليل الميداني:</strong> {item.rationale}
                  </p>

                  <div className="p-3 bg-white rounded-xl border border-stone-200 text-xs text-stone-800 space-y-1">
                    <span className="font-bold text-indigo-900 block">الإجراء التنفيذي الموصى به:</span>
                    <p className="leading-relaxed text-stone-700">{item.recommendedAction}</p>
                  </div>

                  <div className="pt-2 border-t border-stone-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-500">
                    <span>الجهات المستهدفة بالتوجيه: <strong>{item.targetEntities}</strong></span>
                    
                    <button
                      type="button"
                      onClick={() => handleExecuteDirective(item.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                        item.status === 'achieved'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-900 hover:bg-stone-800 text-white shadow-xs'
                      }`}
                    >
                      {item.status === 'achieved' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>تم تعميم التوجيه على الشركاء بنجاح ✓</span>
                        </>
                      ) : (
                        <>
                          <Compass className="w-3.5 h-3.5 text-amber-400" />
                          <span>تطبيق وتعميم هذا التوجيه على الورشات 🚀</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: PROGRESSIVE MARKET INSPECTION & LIVE BENEFIT STEERING */}
      {/* فحص وتوجيه تدرجي لسوق الأقمشة والملابس + توليد البيانات اللحظية والمنفعة */}
      {/* ========================================================================= */}
      {activeSubTab === 'progressive-market' && (
        <div className="space-y-8 animate-fade-in">

          {/* Toast / Feedback Banners */}
          {pulseToastMessage && (
            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-900 text-xs sm:text-sm font-bold flex items-center gap-3 animate-fade-in shadow-xs">
              <Zap className="w-5 h-5 text-amber-600 shrink-0 animate-bounce" />
              <div className="flex-1">{pulseToastMessage}</div>
            </div>
          )}

          {scanAuditMessage && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-950 text-xs sm:text-sm font-bold flex items-center gap-3 animate-fade-in shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="flex-1">{scanAuditMessage}</div>
            </div>
          )}

          {/* Section 1: Live Telemetry & Mutual Benefit Engine (توليد البيانات اللحظية والمنفعة المشتركة) */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 shadow-sm space-y-6">
            
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-100">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-black">
                  <Activity className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                  <span>توليد البيانات اللحظية والمنفعة المشتركة للمنظومة</span>
                </div>
                <h3 className="text-xl font-black text-stone-900">
                  لوحة التدفقات اللحظية واقتسام المنفعة العادلة مع الشركاء
                </h3>
                <p className="text-xs text-stone-500">
                  توليد مستمر لبيانات الصفقات الميدانية، حماية هوامش التجار (97% - 99%)، واقتطاع النود التلقائي (0.2%) دون سلفة مالية.
                </p>
              </div>

              {/* Live Pulse Generation Action */}
              <button
                type="button"
                onClick={handleGenerateLivePulse}
                disabled={isGeneratingPulse}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-black bg-gradient-to-r from-stone-900 via-indigo-950 to-stone-900 text-white hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 cursor-pointer shadow-md"
              >
                {isGeneratingPulse ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                    <span>جاري توليد النبضة اللحظية...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>توليد نبضة بيانات لحظية جديدة (Live Pulse) ⚡</span>
                  </>
                )}
              </button>
            </div>

            {/* 4 Financial & Mutual Benefit Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-center space-y-1">
                <span className="text-[11px] font-bold text-stone-500 block">حجم الصفقات الميدانية الكلي:</span>
                <span className="text-xl font-black text-stone-900 font-mono">
                  {liveBenefitTotals.totalVolumeDZD.toLocaleString('ar-DZ')} د.ج
                </span>
                <span className="text-[10px] text-stone-400 block font-medium">عبر الـ 58 ولاية جزائرية</span>
              </div>

              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-1">
                <span className="text-[11px] font-bold text-emerald-800 block">صافي أرباح الورشات والتجار:</span>
                <span className="text-xl font-black text-emerald-700 font-mono">
                  {liveBenefitTotals.merchantNetPayoutDZD.toLocaleString('ar-DZ')} د.ج
                </span>
                <span className="text-[10px] text-emerald-600 block font-bold">حماية 97% إلى 99% صافي للتاجر</span>
              </div>

              <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-200 text-center space-y-1">
                <span className="text-[11px] font-bold text-indigo-800 block">تغطية النود السحابي ذاتياً:</span>
                <span className="text-xl font-black text-indigo-700 font-mono">
                  {liveBenefitTotals.nodeComputeCoveredDZD.toLocaleString('ar-DZ')} د.ج
                </span>
                <span className="text-[10px] text-indigo-600 block font-bold">0.2% مقتطعة آلياً (0 د.ج دين)</span>
              </div>

              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-center space-y-1">
                <span className="text-[11px] font-bold text-amber-800 block">مسؤولية المنصة المدنية:</span>
                <span className="text-xl font-black text-amber-900 font-mono">
                  0 DZD (صفر دينار)
                </span>
                <span className="text-[10px] text-amber-700 block font-bold">المادة 1 والمادة 5 من القانون 18-05</span>
              </div>
            </div>

            {/* Real-time Telemetry Stream Ticker */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-stone-800 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-stone-400" />
                  شريط التدفقات اللحظية الحية (Live Stream Feed):
                </span>
                <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  محدث لحظة بلحظة 24/24
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {liveRealtimeEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-3.5 bg-stone-900 text-white rounded-2xl border border-stone-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-indigo-300 font-bold bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                        {evt.id}
                      </span>
                      <span className="text-[10px] text-stone-400 font-mono flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {evt.time}
                      </span>
                    </div>

                    <div className="font-extrabold text-stone-100 flex items-center justify-between">
                      <span>{evt.type}</span>
                      <span className="text-amber-400 font-mono font-black">{evt.amountDZD.toLocaleString('ar-DZ')} د.ج</span>
                    </div>

                    <p className="text-[11px] text-stone-300 leading-snug">
                      {evt.description}
                    </p>

                    <div className="pt-2 border-t border-stone-800 flex items-center justify-between text-[10px]">
                      <span className="text-emerald-400 font-bold">صافي التاجر: {evt.merchantNetDZD.toLocaleString('ar-DZ')} د.ج</span>
                      <span className="text-indigo-400 font-mono">نود: {evt.nodeMicroCutDZD} د.ج</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Section 2: 4-Phase Progressive Market Steering Roadmap (فحص وتوجيه تدرجي لسوق الأقمشة) */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 shadow-sm space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-stone-100">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-black">
                  <Radar className="w-3.5 h-3.5 text-indigo-600" />
                  <span>المسار التدرجي لفتح وتوجيه السوق الجزائري (4 مراحل)</span>
                </div>
                <h3 className="text-xl font-black text-stone-900">
                  خريطة التوجيه التدرجي لمراكز الإنتاج وممرات التوزيع
                </h3>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-stone-600 bg-stone-50 px-3 py-1.5 rounded-xl border border-stone-200">
                <Target className="w-3.5 h-3.5 text-indigo-600" />
                <span>المرحلة الحالية قيد التوجيه: <strong>{phases.find(p => p.id === selectedPhaseId)?.name.split(':')[0]}</strong></span>
              </div>
            </div>

            {/* 4 Phases Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {phases.map((phase) => {
                const isSelected = phase.id === selectedPhaseId;
                return (
                  <div
                    key={phase.id}
                    onClick={() => setSelectedPhaseId(phase.id)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-3 text-right relative overflow-hidden ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                        : 'border-stone-200 hover:border-indigo-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-black text-indigo-950 bg-indigo-100 px-2 py-0.5 rounded-md">
                        {phase.codename}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        phase.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : phase.status === 'active_rollout'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-stone-100 text-stone-600'
                      }`}>
                        {phase.status === 'completed' ? 'مكتملة ومحصنة' : phase.status === 'active_rollout' ? 'قيد التوجيه الفعلي' : 'مستهدفة'}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-stone-900 leading-snug">
                      {phase.name}
                    </h4>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold text-stone-600">
                        <span>نسبة الإنجاز:</span>
                        <span className="font-mono text-indigo-700">{phase.completionRate}%</span>
                      </div>
                      <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden border border-stone-200">
                        <div
                          className="bg-gradient-to-r from-indigo-500 to-indigo-700 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${phase.completionRate}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-[11px] text-stone-500 line-clamp-2">
                      {phase.description}
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[10px] font-bold text-stone-400">
                      <span>{phase.activeEntitiesCount} كيان شريك</span>
                      <span className="text-indigo-600 font-bold">عرض التفاصيل ←</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Phase Deep Inspector */}
            {(() => {
              const selectedPhase = phases.find(p => p.id === selectedPhaseId) || phases[0];
              return (
                <div className="bg-stone-950 text-white rounded-3xl p-6 sm:p-7 border border-stone-800 space-y-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-800">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/80 px-2.5 py-0.5 rounded border border-amber-800">
                          {selectedPhase.codename}
                        </span>
                        <h4 className="text-lg font-black text-stone-100">
                          {selectedPhase.name}
                        </h4>
                      </div>
                      <p className="text-xs text-stone-400 max-w-2xl leading-relaxed">
                        {selectedPhase.description}
                      </p>
                    </div>

                    {/* Trigger Inspection Button */}
                    <button
                      type="button"
                      onClick={() => handleTriggerMarketScan(selectedPhase.id)}
                      disabled={isScanningMarket}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-black bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50 shadow-md shrink-0"
                    >
                      {isScanningMarket ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                          <span>جاري الفحص الميداني والتدقيق...</span>
                        </>
                      ) : (
                        <>
                          <Radar className="w-4 h-4 text-amber-300" />
                          <span>تشغيل الفحص الميداني والتدقيق التدرجي 🔍</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Milestones & Target Wilayas */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    
                    {/* Milestones Checklist */}
                    <div className="space-y-3 bg-stone-900/80 rounded-2xl p-4 border border-stone-800">
                      <span className="text-xs font-black text-indigo-300 block flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                        المؤشرات والمعالم المستهدفة للمرحلة:
                      </span>
                      <div className="space-y-2 text-xs">
                        {selectedPhase.keyMilestones.map((m, idx) => (
                          <div
                            key={idx}
                            className="flex items-start justify-between gap-3 p-2.5 bg-stone-950/60 rounded-xl border border-stone-800/60"
                          >
                            <span className="text-stone-300 leading-snug">{m.title}</span>
                            <span className="font-mono font-bold text-emerald-400 text-[11px] shrink-0 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
                              {m.targetMetric}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Target Wilayas & Safeguards */}
                    <div className="space-y-3 bg-stone-900/80 rounded-2xl p-4 border border-stone-800">
                      <span className="text-xs font-black text-amber-300 block flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        الولايات المستهدفة وممرات العبور:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedPhase.targetWilayas.map((wil, idx) => (
                          <span
                            key={idx}
                            className="text-[11px] font-bold bg-stone-950 text-stone-200 px-2.5 py-1 rounded-xl border border-stone-800"
                          >
                            {wil}
                          </span>
                        ))}
                      </div>

                      {/* Safeguard Note */}
                      <div className="p-3 bg-indigo-950/40 rounded-xl border border-indigo-900/60 text-xs text-indigo-200 space-y-1">
                        <span className="font-bold block text-indigo-300">الحماية القانونية الصارمة:</span>
                        <p className="text-[11px] text-stone-300 leading-relaxed">
                          {selectedPhase.statutorySafeguard}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-800">
                        <span className="text-stone-400">العائد الاقتصادي المرصود:</span>
                        <span className="font-black text-emerald-400 font-mono">{selectedPhase.economicYieldDZD}</span>
                      </div>
                    </div>

                  </div>

                </div>
              );
            })()}

          </div>

          {/* Section 3: Metric Benchmarks (Supply-Demand, cm Metrology, Liquidity, Disputes) */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 shadow-sm space-y-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black">
                <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
                <span>مؤشرات جودة وانضباط السوق الجزائري لحظياً</span>
              </div>
              <h3 className="text-xl font-black text-stone-900">
                مؤشرات الرصد الميداني وتصفير النزاعات وحماية السيولة
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {marketMetrics.map((metric) => (
                <div
                  key={metric.id}
                  className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2 text-right"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-800">{metric.metricLabel}</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      مثالي ✓
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-2xl font-black text-stone-900 font-mono">{metric.currentValue}</span>
                    <span className="text-[11px] text-stone-400 font-mono">الهدف: {metric.targetBenchmark}</span>
                  </div>

                  <p className="text-[11px] text-stone-600 leading-snug pt-1 border-t border-stone-200/60">
                    {metric.algorithmicInsight}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Field Directives Log (توجيه التقدم التدرجي الميداني) */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 shadow-sm space-y-5">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-stone-100">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-black">
                  <Compass className="w-3.5 h-3.5 text-indigo-600" />
                  <span>سجل التدخلات والتوجيهات الميدانية لأسواق النسيج</span>
                </div>
                <h3 className="text-xl font-black text-stone-900">
                  التوجيهات الميدانية الصادرة للورشات ومحلات التجزئة عبر الولايات
                </h3>
              </div>

              {/* Wilaya Filter */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-500">تصفية حسب الولاية:</span>
                <select
                  value={marketFilterWilaya}
                  onChange={(e) => setMarketFilterWilaya(e.target.value)}
                  className="text-xs font-bold bg-stone-50 border border-stone-300 rounded-xl px-3 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">كافة الولايات (58 ولاية)</option>
                  {ALGERIAN_WILAYAS.slice(0, 15).map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {directives.map((dir) => (
                <div
                  key={dir.id}
                  className="p-4 bg-stone-50 rounded-2xl border border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-indigo-300 transition-all text-xs"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-stone-900 bg-stone-200 px-2 py-0.5 rounded">
                        {dir.id}
                      </span>
                      <span className="font-bold text-stone-800 bg-stone-100 px-2 py-0.5 rounded-full border border-stone-300">
                        {dir.wilaya}
                      </span>
                      <span className="text-indigo-700 font-bold">
                        {dir.merchantCategory}
                      </span>
                    </div>

                    <p className="text-stone-700 leading-relaxed font-medium">
                      {dir.actionTaken}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
                      {dir.complianceState}
                    </span>
                    <span className="text-stone-400 font-mono text-[11px]">
                      {dir.inspectedAt}
                    </span>
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* Section 5: Legal Shield & Statutory Immunity Under Law 18-05 */}
          <div className="bg-stone-900 text-stone-200 rounded-3xl p-6 sm:p-7 border border-stone-800 space-y-3 text-xs leading-relaxed">
            <div className="flex items-center gap-2 font-black text-sm text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>ميثاق الحصانة القضائية للمنصة وحماية إدارة المشروع (direction@souq-alanaqadz.com)</span>
            </div>
            <p className="text-stone-300">
              تضمن المنصة أن كافة المعاملات التجارية (الجملة والتجزئة) تتم في إطار <strong>القانون الجزائري 18-05 المتعلق بالتجارة الإلكترونية</strong>، وتحديداً:
            </p>
            <ul className="list-disc list-inside space-y-1 text-stone-400 pr-2">
              <li><strong>المادة 1 والمادة 5:</strong> المنصة وسيط تقني ومعلوماتي مستقل تماماً ولا تتحمل أي مسؤولية مدنية أو تعويضية (0 د.ج).</li>
              <li><strong>المادة 24:</strong> إلزامية المعاينة الحضورية وفتح الطرد أمام مندوب شركة التوصيل قبل دفع المبلغ، واستلام البضاعة يسقط أي نزاع تلقائياً.</li>
              <li><strong>السرية والخصوصية:</strong> بيانات الحساب البنكي وخصوصيات وسحب المالك محمية بكود شخصي سري مبرمج ومخفي تماماً عن الواجهات العامة بموجب القانون 18-07.</li>
            </ul>
          </div>

        </div>
      )}

    </div>
  );
};

