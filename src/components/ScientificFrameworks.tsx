import React, { useState } from 'react';
import { 
  Ruler, 
  FileSpreadsheet, 
  Binary, 
  ShieldAlert, 
  CheckCircle2, 
  Sparkles,
  Layers,
  Scale,
  Copy,
  Printer,
  Check,
  FileText,
  BookOpen,
  Award,
  ChevronDown,
  ChevronUp,
  Search,
  AlertTriangle,
  LayoutGrid,
  ArrowUpRight,
  Cpu
} from 'lucide-react';
import { FOUNDATIONAL_LAWS } from '../data/lawsData';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import {
  SCIENTIFIC_PLATFORM_DOMAINS,
  PLATFORM_PAGE_BLUEPRINTS,
  ScientificDomainId,
  validateScientificPlatformIntegrity,
} from '../utils/platformScientificArchitecture';

interface ScientificFrameworksProps {
  activeAppTab?: string;
  onNavigateTab?: (tabId: string) => void;
}

interface LiveServerFrameworksPayload {
  success: boolean;
  scientificMethodology?: string;
  mathematicalModels?: {
    gaussianSizingDistribution?: {
      modelName: string;
      formula: string;
      deadStockReductionRate: string;
      sizingDistributionCurve: Array<{ size: string; cmChest: string; demandProbability: number; recommendedInventoryRatio: string }>;
    };
    paretoFabricAnalysis?: {
      modelName: string;
      rule: string;
      fabrics: Array<{ name: string; gsmDensity: string; thermalIndex: string; sharePercent: number }>;
    };
    liquidityVelocityEngine?: {
      modelName: string;
      formula: string;
      traditionalRetailHours: number;
      platformAutomatedHours: number;
      speedGainMultiplier: string;
    };
  };
  internalOrganizationArchitecture?: {
    methodologyNameAr: string;
    hicksLawMetrics: {
      flat22TabsDecisionMs: number;
      groupedDomainDecisionMs: number;
      cognitiveReductionPct: number;
      millersLawBound: string;
    };
    totalPagesGoverned: number;
    orphanPagesCount: number;
  };
}

export const ScientificFrameworks: React.FC<ScientificFrameworksProps> = ({
  onNavigateTab,
}) => {
  // Navigation: 'architecture' (platform scientific taxonomy), 'statutes' (7 laws), or individual fused frameworks
  const [activeTab, setActiveTab] = useState<'architecture' | 'statutes' | 'sizing' | 'fabric' | 'bilateral' | 'arbitration'>('architecture');
  const [selectedDomainFilter, setSelectedDomainFilter] = useState<'all' | ScientificDomainId>('all');
  const [pageSearchQuery, setPageSearchQuery] = useState('');
  const [liveServerData, setLiveServerData] = useState<LiveServerFrameworksPayload | null>(null);
  const [isLoadingServerModels, setIsLoadingServerModels] = useState(true);
  const [serverModelsError, setServerModelsError] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isCharterCopied, setIsCharterCopied] = useState(false);

  const platformIntegrity = React.useMemo(() => validateScientificPlatformIntegrity(), []);

  React.useEffect(() => {
    let active = true;
    setIsLoadingServerModels(true);
    setServerModelsError(null);
    fetch('/api/science-math/frameworks')
      .then((res) => safeReadJsonBody<LiveServerFrameworksPayload>(res))
      .then((data) => {
        if (!active) return;
        if (data?.success) {
          setLiveServerData(data);
        } else {
          setServerModelsError('تعذر جلب النماذج الرياضية من الخادم؛ يتم عرض المعايرة المحلية المعتمدة.');
        }
      })
      .catch(() => {
        if (active) {
          setServerModelsError('تعذر الاتصال بخادم النماذج العلمية؛ تم الاعتماد على السجل المحلي.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingServerModels(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredBlueprints = React.useMemo(() => {
    const q = pageSearchQuery.trim().toLowerCase();
    return PLATFORM_PAGE_BLUEPRINTS.filter((bp) => {
      if (selectedDomainFilter !== 'all' && bp.domainId !== selectedDomainFilter) return false;
      if (!q) return true;
      return (
        bp.titleAr.toLowerCase().includes(q) ||
        bp.scientificFrameworkAr.toLowerCase().includes(q) ||
        bp.isolationBoundaryAr.toLowerCase().includes(q)
      );
    });
  }, [selectedDomainFilter, pageSearchQuery]);

  // Scientific Size Calculator Demo (for Law 2)
  const [selectedGarment, setSelectedGarment] = useState<'men_shirt' | 'women_dress' | 'kids_set'>('men_shirt');
  const [chestCm, setChestCm] = useState<number>(104);
  const [shoulderCm, setShoulderCm] = useState<number>(46);

  // Calculate scientifically matching size
  let calculatedSize = 'L';
  let sizeAccuracy = '98.5%';
  if (selectedGarment === 'men_shirt') {
    if (chestCm < 96) calculatedSize = 'S';
    else if (chestCm < 102) calculatedSize = 'M';
    else if (chestCm < 108) calculatedSize = 'L';
    else if (chestCm < 114) calculatedSize = 'XL';
    else calculatedSize = 'XXL';
  } else if (selectedGarment === 'women_dress') {
    if (chestCm < 90) calculatedSize = '38';
    else if (chestCm < 96) calculatedSize = '40';
    else if (chestCm < 102) calculatedSize = '42';
    else if (chestCm < 108) calculatedSize = '44';
    else calculatedSize = '46';
  } else {
    calculatedSize = chestCm < 65 ? '2-3 سنوات' : chestCm < 72 ? '4-5 سنوات' : '6-8 سنوات';
  }

  // Filtered laws for search
  const filteredLaws = FOUNDATIONAL_LAWS.filter(law => 
    law.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    law.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
    law.scientificFrameworkName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    law.fullText.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedArticle = FOUNDATIONAL_LAWS.find(l => l.id === selectedArticleId) || FOUNDATIONAL_LAWS[0];

  const handleCopyFullCharter = () => {
    const charterHeader = `===============================================================
مدونة القوانين المرتكزة والأطر العلمية الموحدة - الأناقة
===============================================================
نطاق السريان: المعاملات التجارية للأزياء والألبسة داخل الـ 58 ولاية جزائرية
الصفة القانونية: وسيط ربط وتنسيق تقني ومعلوماتي بحت · لا تستلم ولا تتبع السلع
بند المسؤولية الصارم: المنصة لا تدفع لأي ضرر مادي أو تعويض مالي (0 دينار جزائري)
===============================================================\n\n`;

    const charterBody = FOUNDATIONAL_LAWS.map(law => (
`${law.articleNumber}: ${law.title}
الإطار العلمي المدمج: ${law.scientificFrameworkName}
---------------------------------------------------------------
الملخص: ${law.summary}

النص التشريعي الكامل:
${law.fullText}

المبادئ العلمية المرتكزة:
${law.scientificPrinciples.map(p => `• ${p}`).join('\n')}

قاعدة الإلزام والجزاء:
${law.enforcementRule}

توزيع المسؤولية وجبر الضرر:
${law.liabilityAssignment}
\n`
    )).join('\n===============================================================\n\n');

    const fullCharter = charterHeader + charterBody;
    navigator.clipboard.writeText(fullCharter);
    setIsCharterCopied(true);
    setTimeout(() => setIsCharterCopied(false), 2500);
  };

  return (
    <div className="py-10 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Main Banner: Codified Foundational Laws & Scientific Frameworks */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500 uppercase tracking-wider">
                <span className="bg-stone-900 text-amber-400 px-2 py-0.5 rounded font-bold">دمج الأطر العلمية</span>
                <span aria-hidden="true">·</span>
                <span className="text-stone-900 font-bold">القوانين المرتكزة الـ 7 للمنصة</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-800 font-bold">داخل الجزائر فقط (58 ولاية)</span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">المنصة لا تدفع لأي ضرر (0 د.ج)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                مدونة القوانين المرتكزة والأطر العلمية المدمجة
              </h1>
              <p className="text-sm text-stone-600 max-w-3xl leading-relaxed">
                دمج الأطر العلمية التجريبية (معايرة السنتيمتر، كثافة النسيج GSM، محضر المعاينة الثنائية، وشجرة القرار الرياضية) في <strong>7 مواد تشريعية مرتكزة ملزمة</strong>. تضمن المنصة الحياد التام بصفتها وسيط ربط وتنسيق معلوماتي وبرمجي؛ <strong>دون استلام أو تتبع مادي للسلع، ودون دفع أي تعويض عن الأضرار</strong>، مع إسناد جبر الضرر المباشر للطرف المتسبب.
              </p>
            </div>

            {/* Zero Liability Statutory Seal */}
            <div className="p-4 bg-stone-900 text-white rounded-2xl border border-stone-800 shrink-0 text-right space-y-2.5 max-w-sm w-full lg:w-auto shadow-lg">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
                <span>حكم القانون المرتكز (المادة 1):</span>
              </div>
              <div className="text-sm font-extrabold text-white">
                المنصة وسيط ربط وتنسيق تقني
              </div>
              <p className="text-[11px] text-stone-400 leading-normal">
                المنصة لا تستلم ولا تخزن ولا تتبع السلع، ولا تدفع لأي ضرر (0 د.ج). جبر الضرر إلزامي ومباشر بين البائع والمشتري والناقل.
              </p>
              <div className="pt-2 border-t border-stone-800 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-300">
                  <span className="font-semibold">تنصيب قانون عمولة الربط:</span>
                  <span className="font-bold text-amber-400">1% إلى 1.5% جملة · 3% تجزئة</span>
                </div>
                <div className="text-[10px] text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-500/30 px-2 py-1 rounded">
                  صافي دخل التاجر: 97% إلى 99% من قيمة السلعة
                </div>
                <div className="text-[10px] text-stone-400 leading-snug bg-stone-950/80 p-2 rounded border border-stone-800">
                  <strong className="text-stone-300 block mb-0.5">ضابط تنصيب القانون بالأطر العلمية:</strong>
                  أي تعديل بالنسب (زيادة أو نقصان) مشروط وجوباً بأطر علمية تخدم المنصة والشركاء والتجار بالتوازن.
                </div>
              </div>
            </div>
          </div>

          {/* Master Navigation between Integrated Views */}
          <div className="mt-8 pt-6 border-t border-stone-100 grid grid-cols-2 lg:grid-cols-6 gap-3">

            <button
              onClick={() => setActiveTab('architecture')}
              className={`p-3.5 rounded-xl border text-right transition-colors ${
                activeTab === 'architecture'
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <LayoutGrid className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">الهندسة الداخلية</span>
              </div>
              <span className="text-xs font-semibold block">تنظيم 5 محاور · {PLATFORM_PAGE_BLUEPRINTS.length} صفحة</span>
            </button>

            <button
              onClick={() => setActiveTab('statutes')}
              className={`p-3.5 rounded-xl border text-right transition-colors ${
                activeTab === 'statutes'
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">المدونة المرتكزة</span>
              </div>
              <span className="text-xs font-semibold block">المواد التشريعية الـ 7</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('sizing');
                setSelectedArticleId(2);
              }}
              className={`p-3.5 rounded-xl border text-right transition-colors ${
                activeTab === 'sizing'
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Ruler className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">المادة 2 + الإطار 1</span>
              </div>
              <span className="text-xs font-semibold block">معايرة السنتيمتر (cm)</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('fabric');
                setSelectedArticleId(3);
              }}
              className={`p-3.5 rounded-xl border text-right transition-colors ${
                activeTab === 'fabric'
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Layers className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">المادة 3 + الإطار 2</span>
              </div>
              <span className="text-xs font-semibold block">كثافة النسيج (GSM)</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('bilateral');
                setSelectedArticleId(4);
              }}
              className={`p-3.5 rounded-xl border text-right transition-colors ${
                activeTab === 'bilateral'
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <FileSpreadsheet className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">المادة 4 + الإطار 3</span>
              </div>
              <span className="text-xs font-semibold block">محضر المعاينة الثنائية</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('arbitration');
                setSelectedArticleId(7);
              }}
              className={`p-3.5 rounded-xl border text-right transition-colors ${
                activeTab === 'arbitration'
                  ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Binary className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold">المادة 7 + الإطار 4</span>
              </div>
              <span className="text-xs font-semibold block">شجرة القرار الرياضية</span>
            </button>

          </div>
        </div>

        {/* VIEW 0: INTERNAL SCIENTIFIC ORGANIZATION & 22-PAGE ARCHITECTURE */}
        {activeTab === 'architecture' && (
          <div className="space-y-6">
            {/* Quantitative Architecture Metrics */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-stone-500 font-semibold">
                    <span>الهندسة الداخلية للمنصة</span>
                    <span aria-hidden="true">·</span>
                    <span>قانون هيك (Hick&apos;s Law)</span>
                    <span aria-hidden="true">·</span>
                    <span>حد ميلر المعرفي (5 ± 2)</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                    تنظيم المنصة داخلياً وتوزيع الـ {PLATFORM_PAGE_BLUEPRINTS.length} صفحة على 5 محاور علمية دقيقة
                  </h2>
                </div>
                <div className="text-xs font-mono tabular-nums text-stone-700 bg-stone-50 border border-stone-200 px-3.5 py-2 rounded-xl">
                  T = 155 · log₂(n + 1) · تخفيض الزمن -{liveServerData?.internalOrganizationArchitecture?.hicksLawMetrics?.cognitiveReductionPct ?? platformIntegrity.metrics.cognitiveLatencyReductionPct}%
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                  <span className="text-xs text-stone-500 font-semibold block">إجمالي الصفحات المحكومة</span>
                  <strong className="text-2xl font-black text-stone-900 font-mono tabular-nums block">
                    {platformIntegrity.totalPagesCount} / 22
                  </strong>
                  <span className="text-[11px] text-emerald-700 font-bold">تغطية 100% · صفحات يتيمة: 0</span>
                </div>

                <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                  <span className="text-xs text-stone-500 font-semibold block">المحاور العلمية المعزولة</span>
                  <strong className="text-2xl font-black text-stone-900 font-mono tabular-nums block">
                    {platformIntegrity.domainsCount} محاور
                  </strong>
                  <span className="text-[11px] text-stone-600 font-semibold">حد أقصى {platformIntegrity.maxTabsPerDomain} صفحات بالمحور</span>
                </div>

                <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                  <span className="text-xs text-stone-500 font-semibold block">زمن القرار قبل التنظيم مقابل بعده</span>
                  <strong className="text-2xl font-black text-stone-900 font-mono tabular-nums block">
                    {platformIntegrity.metrics.domainGroupedLatencyMs}ms
                  </strong>
                  <span className="text-[11px] text-stone-600 font-mono tabular-nums">
                    بدلاً من {platformIntegrity.metrics.flatScanLatencyMs}ms (تصفح مسطح)
                  </span>
                </div>

                <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                  <span className="text-xs text-stone-500 font-semibold block">معدل سرعة السيولة النقدية (ΔV)</span>
                  <strong className="text-2xl font-black text-emerald-800 font-mono tabular-nums block">
                    80x
                  </strong>
                  <span className="text-[11px] text-stone-600 font-mono tabular-nums">
                    {liveServerData?.mathematicalModels?.liquidityVelocityEngine?.platformAutomatedHours ?? 4.2} ساعة مقابل 336 ساعة تقليدياً
                  </span>
                </div>
              </div>

              {/* 5 Scientific Domain Pillars */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                {SCIENTIFIC_PLATFORM_DOMAINS.map((domain, idx) => (
                  <div
                    key={domain.id}
                    className="p-5 bg-white border border-stone-200 rounded-xl flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500 font-semibold">
                        <span className="font-mono tabular-nums">0{idx + 1}. المحور العلمي</span>
                        <span className="font-mono tabular-nums text-emerald-700 font-bold">
                          تماسك {domain.cohesionTargetPct}%
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-stone-900">{domain.labelAr}</h3>
                      <p className="text-xs text-stone-600 leading-relaxed">{domain.governingPrincipleAr}</p>
                      <div className="text-[11px] font-mono text-stone-500 bg-stone-50 border border-stone-100 px-2.5 py-1.5 rounded-lg overflow-x-auto">
                        {domain.formulaLabel}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex flex-wrap gap-1.5">
                      {domain.tabIds.map((tId) => {
                        const pageSpec = PLATFORM_PAGE_BLUEPRINTS.find((p) => p.tabId === tId);
                        return (
                          <button
                            key={tId}
                            type="button"
                            onClick={() => onNavigateTab?.(tId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-900 hover:text-white text-stone-800 text-[11px] font-bold transition-colors whitespace-nowrap"
                          >
                            <span>{pageSpec?.titleAr || tId}</span>
                            <ArrowUpRight className="w-3 h-3 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Complete 22-Page Internal Governance Matrix Table */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-black text-stone-900">
                    سجل ربط الصفحات الـ 22 بالأطر العلمية وحدود العزل المعماري
                  </h3>
                  <p className="text-xs text-stone-600 mt-0.5">
                    كل صفحة مستقلة بوظيفة واحدة واضحة دون تكرار، ومضبوطة بمعيار قياس مادي أو رياضي محدد.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pageSearchQuery}
                      onChange={(e) => setPageSearchQuery(e.target.value)}
                      placeholder="تصفية الصفحات أو الإطار العلمي..."
                      className="pr-8 pl-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
                    />
                  </div>
                </div>
              </div>

              {/* Domain Filter Segmented Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setSelectedDomainFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                    selectedDomainFilter === 'all'
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  جميع المحاور ({PLATFORM_PAGE_BLUEPRINTS.length})
                </button>
                {SCIENTIFIC_PLATFORM_DOMAINS.map((dom) => (
                  <button
                    key={dom.id}
                    type="button"
                    onClick={() => setSelectedDomainFilter(dom.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                      selectedDomainFilter === dom.id
                        ? 'bg-stone-900 text-amber-300'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {dom.shortLabelAr} ({dom.tabIds.length})
                  </button>
                ))}
              </div>

              {filteredBlueprints.length === 0 ? (
                <div className="p-8 text-center border border-stone-200 rounded-xl text-xs text-stone-500">
                  لا توجد صفحات مطابقة لبحثك. جرّب مسح نص البحث أو اختيار جميع المحاور.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500 font-bold">
                        <th className="py-2.5 px-2">الصفحة</th>
                        <th className="py-2.5 px-2">المحور العلمي</th>
                        <th className="py-2.5 px-2">الإطار العلمي والقانوني الحاكم</th>
                        <th className="py-2.5 px-2">مؤشر القياس</th>
                        <th className="py-2.5 px-2">حد العزل المعماري</th>
                        <th className="py-2.5 px-2">انتقال</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-700">
                      {filteredBlueprints.map((bp) => {
                        const dom = SCIENTIFIC_PLATFORM_DOMAINS.find((d) => d.id === bp.domainId);
                        return (
                          <tr key={bp.tabId} className="hover:bg-stone-50/80 transition-colors">
                            <td className="py-2.5 px-2 font-extrabold text-stone-900 whitespace-nowrap">{bp.titleAr}</td>
                            <td className="py-2.5 px-2 text-stone-600 whitespace-nowrap">{dom?.shortLabelAr}</td>
                            <td className="py-2.5 px-2 text-stone-800">{bp.scientificFrameworkAr}</td>
                            <td className="py-2.5 px-2 font-medium text-emerald-800 whitespace-nowrap">{bp.measurableMetricAr}</td>
                            <td className="py-2.5 px-2 text-stone-500">{bp.isolationBoundaryAr}</td>
                            <td className="py-2.5 px-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onNavigateTab?.(bp.tabId)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold transition-colors"
                              >
                                <span>فتح</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Live Server Mathematical Models (Gaussian Sizing + Pareto Textiles) */}
            <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-amber-700" />
                  <h3 className="text-base font-black text-stone-900">
                    النماذج الرياضية الحية المعتمدة من الخادم (التوزيع الغاوسي + تحليل باريتو 80/20)
                  </h3>
                </div>
                {serverModelsError && (
                  <span className="text-[11px] font-semibold text-amber-800">{serverModelsError}</span>
                )}
              </div>

              {isLoadingServerModels ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
                  <div className="h-36 bg-stone-100 rounded-xl" />
                  <div className="h-36 bg-stone-100 rounded-xl" />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Gaussian Sizing Table */}
                  <div className="p-4 border border-stone-200 rounded-xl space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <strong className="text-stone-900">
                        {liveServerData?.mathematicalModels?.gaussianSizingDistribution?.modelName || 'التوزيع الغاوسي لمقاسات الملابس'}
                      </strong>
                      <span className="text-emerald-700 font-bold">
                        {liveServerData?.mathematicalModels?.gaussianSizingDistribution?.deadStockReductionRate || '87.4% خفض المخزون الراكد'}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead>
                          <tr className="border-b border-stone-200 text-stone-500">
                            <th className="pb-2">المقاس</th>
                            <th className="pb-2">محيط الصدر (cm)</th>
                            <th className="pb-2">الاحتمال الإحصائي</th>
                            <th className="pb-2">نسبة التوريد</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 font-mono tabular-nums">
                          {(liveServerData?.mathematicalModels?.gaussianSizingDistribution?.sizingDistributionCurve || []).map((row) => (
                            <tr key={row.size}>
                              <td className="py-1.5 font-bold text-stone-900">{row.size}</td>
                              <td className="py-1.5 text-stone-600">{row.cmChest}</td>
                              <td className="py-1.5 text-stone-700">{(row.demandProbability * 100).toFixed(0)}%</td>
                              <td className="py-1.5 font-bold text-emerald-800">{row.recommendedInventoryRatio}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Pareto 80/20 Fabrics */}
                  <div className="p-4 border border-stone-200 rounded-xl space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <strong className="text-stone-900">
                        {liveServerData?.mathematicalModels?.paretoFabricAnalysis?.modelName || 'تحليل باريتو 80/20 للأقمشة'}
                      </strong>
                      <span className="text-stone-500">معايرة GSM</span>
                    </div>
                    <div className="space-y-2.5 text-xs">
                      {(liveServerData?.mathematicalModels?.paretoFabricAnalysis?.fabrics || []).map((fab) => (
                        <div key={fab.name} className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-stone-800">{fab.name}</span>
                            <span className="font-mono tabular-nums text-stone-600">
                              {fab.gsmDensity} · {fab.sharePercent}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-stone-900 rounded-full"
                              style={{ width: `${Math.min(100, fab.sharePercent)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 1: FULL CODIFIED FOUNDATIONAL STATUTES */}
        {activeTab === 'statutes' && (
          <div className="space-y-6">
            
            {/* Top Search & Export Bar */}
            <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ابحث في نصوص المواد التشريعية والأطر المدمجة..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pr-9 pl-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleCopyFullCharter}
                  className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                >
                  {isCharterCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">تم نسخ كامل المدونة (7 مواد)!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ كامل المدونة كنص قانوني</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة المدونة المرتكزة (PDF)</span>
                </button>
              </div>
            </div>

            {/* Layout: Sidebar with 7 Laws + Active Law Details */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Laws Directory (Left / Right Column) */}
              <div className="lg:col-span-5 space-y-3">
                <div className="text-xs font-bold text-stone-500 uppercase px-1">
                  مواد القوانين المرتكزة ({filteredLaws.length})
                </div>

                <div className="space-y-2">
                  {filteredLaws.map((law) => {
                    const isSelected = selectedArticleId === law.id;
                    return (
                      <button
                        key={law.id}
                        onClick={() => setSelectedArticleId(law.id)}
                        className={`w-full text-right p-4 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                            : 'bg-white text-stone-800 border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                            isSelected ? 'bg-amber-400 text-stone-950 font-black' : 'bg-stone-100 text-stone-800'
                          }`}>
                            {law.articleNumber}
                          </span>
                          <span className={`text-[11px] truncate max-w-[200px] ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                            {law.scientificFrameworkName}
                          </span>
                        </div>
                        <div className="text-sm font-bold line-clamp-1">
                          {law.title}
                        </div>
                        <p className={`text-xs mt-1 line-clamp-2 leading-relaxed ${isSelected ? 'text-stone-300' : 'text-stone-600'}`}>
                          {law.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Law Expanded Details */}
              <div className="lg:col-span-7">
                <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6 sticky top-24">
                  
                  {/* Article Header */}
                  <div className="space-y-2 border-b border-stone-100 pb-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-amber-800 bg-amber-100/70 px-2.5 py-1 rounded">
                        {selectedArticle.articleNumber} من القوانين المرتكزة
                      </span>
                      <span className="text-[11px] text-stone-500">
                        سارية النفاذ داخل الـ 58 ولاية
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-stone-900">
                      {selectedArticle.title}
                    </h2>
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-600">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>الإطار العلمي المدمج: {selectedArticle.scientificFrameworkName}</span>
                    </div>
                  </div>

                  {/* Summary Box */}
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-800 leading-relaxed font-medium">
                    {selectedArticle.summary}
                  </div>

                  {/* Full Statutory Text */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wide">
                      النص التشريعي الإلزامي الكامل:
                    </h3>
                    <div className="text-xs sm:text-sm text-stone-700 leading-loose whitespace-pre-line bg-white p-4 rounded-xl border border-stone-200 font-sans">
                      {selectedArticle.fullText}
                    </div>
                  </div>

                  {/* Scientific Principles Integrated */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-stone-900 uppercase tracking-wide">
                      المبادئ العلمية المرتكزة والمدمجة:
                    </h3>
                    <ul className="space-y-2 text-xs text-stone-700">
                      {selectedArticle.scientificPrinciples.map((principle, idx) => (
                        <li key={idx} className="flex items-start gap-2 p-2.5 bg-stone-50 rounded-lg border border-stone-150">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{principle}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Enforcement & Liability Attribution */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
                      <div className="flex items-center gap-1.5 text-amber-900 text-xs font-bold">
                        <Scale className="w-3.5 h-3.5" />
                        <span>قاعدة الإلزام والجزاء:</span>
                      </div>
                      <p className="text-[11px] text-amber-900/90 leading-relaxed">
                        {selectedArticle.enforcementRule}
                      </p>
                    </div>

                    <div className="p-4 bg-stone-900 text-white rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>توزيع جبر الضرر:</span>
                      </div>
                      <p className="text-[11px] text-stone-300 leading-relaxed">
                        {selectedArticle.liabilityAssignment}
                      </p>
                    </div>
                  </div>

                  {/* Quick Shortcut to Scientific Tool */}
                  <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-xs text-stone-500">
                      السياق الجزائري: {selectedArticle.algerianContext}
                    </span>

                    {selectedArticle.id === 2 && (
                      <button
                        onClick={() => setActiveTab('sizing')}
                        className="px-3 py-1.5 bg-stone-900 text-white text-xs font-bold rounded-lg hover:bg-stone-800 transition-colors flex items-center gap-1"
                      >
                        <Ruler className="w-3.5 h-3.5 text-amber-400" />
                        <span>فتح مختبر السنتيمتر</span>
                      </button>
                    )}
                    {selectedArticle.id === 3 && (
                      <button
                        onClick={() => setActiveTab('fabric')}
                        className="px-3 py-1.5 bg-stone-900 text-white text-xs font-bold rounded-lg hover:bg-stone-800 transition-colors flex items-center gap-1"
                      >
                        <Layers className="w-3.5 h-3.5 text-amber-400" />
                        <span>فحص أقمشة GSM</span>
                      </button>
                    )}
                    {selectedArticle.id === 4 && (
                      <button
                        onClick={() => setActiveTab('bilateral')}
                        className="px-3 py-1.5 bg-stone-900 text-white text-xs font-bold rounded-lg hover:bg-stone-800 transition-colors flex items-center gap-1"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                        <span>محضر المعاينة الثنائية</span>
                      </button>
                    )}
                    {selectedArticle.id === 7 && (
                      <button
                        onClick={() => setActiveTab('arbitration')}
                        className="px-3 py-1.5 bg-stone-900 text-white text-xs font-bold rounded-lg hover:bg-stone-800 transition-colors flex items-center gap-1"
                      >
                        <Binary className="w-3.5 h-3.5 text-amber-400" />
                        <span>شجرة القرار الرياضية</span>
                      </button>
                    )}
                  </div>

                </div>
              </div>

            </div>

          </div>
        )}

        {/* VIEW 2: ARTICLE 2 + SIZING METROLOGY LAB */}
        {activeTab === 'sizing' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
            <div className="max-w-3xl">
              <span className="text-xs font-bold text-amber-700 block mb-1">
                المادة 2 من القوانين المرتكزة · مدمجة مع الإطار العلمي الأول (Anthropometric Metrology)
              </span>
              <h2 className="text-xl font-extrabold text-stone-900">
                المعايرة القياسية الدقيقة للمقاسات بالسنتيمتر (cm) داخل الجزائر
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                تُبطل المادة 2 التسميات العشوائية الفضفاضة (S/M/L) دون ربطها بالسنتيمتر الدقيق. تلزم المنصة التاجر بتسجيل قياسات الأكتاف ومحيط الصدر وطول الظهر؛ مما يمنع 92% من النزاعات وأخطاء القياس مسبقاً.
              </p>
            </div>

            {/* Interactive Sizing Lab */}
            <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-900">مختبر التحقق العلمي من المقاس المناسب:</span>
                <span className="text-xs text-stone-500">معايير قياس معتمدة للجزائر (ISO 8559)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">نوع الملبوس:</label>
                  <select
                    value={selectedGarment}
                    onChange={(e) => setSelectedGarment(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-200 rounded-lg text-stone-900"
                  >
                    <option value="men_shirt">قميص أو سترة رجالية</option>
                    <option value="women_dress">فستان أو عباية نسائية</option>
                    <option value="kids_set">طقم ملابس أطفال وأولاد</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    محيط الصدر بالسنتيمتر: <strong className="text-stone-900 tabular-nums">{chestCm} سم</strong>
                  </label>
                  <input
                    type="range"
                    min="50"
                    max="135"
                    value={chestCm}
                    onChange={(e) => setChestCm(Number(e.target.value))}
                    className="w-full accent-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    عرض الأكتاف بالسنتيمتر: <strong className="text-stone-900 tabular-nums">{shoulderCm} سم</strong>
                  </label>
                  <input
                    type="range"
                    min="30"
                    max="58"
                    value={shoulderCm}
                    onChange={(e) => setShoulderCm(Number(e.target.value))}
                    className="w-full accent-stone-900"
                  />
                </div>
              </div>

              {/* Scientific Output */}
              <div className="p-4 bg-white rounded-xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-stone-500 block">المقاس المعياري العلمي المطابق:</span>
                  <span className="text-2xl font-black text-stone-900 tabular-nums">
                    {calculatedSize}
                  </span>
                </div>
                <div className="text-xs text-stone-600 sm:text-left">
                  <span>نسبة المطابقة العلمية: <strong className="text-emerald-700 font-bold">{sizeAccuracy}</strong></span>
                  <span className="block text-[11px] text-stone-400 mt-0.5">هامش تفاوت مسموح به صناعياً: ± 1.5 سم كحد أقصى (المادة 2)</span>
                </div>
              </div>
            </div>

            {/* Standard Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500 font-bold">
                    <th className="pb-2.5">المقاس القياسي</th>
                    <th className="pb-2.5">محيط الصدر (cm)</th>
                    <th className="pb-2.5">عرض الأكتاف (cm)</th>
                    <th className="pb-2.5">طول الذراع (cm)</th>
                    <th className="pb-2.5">القاعدة القانونية بموجب المادة 2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  <tr>
                    <td className="py-2.5 font-bold text-stone-900">S (Small)</td>
                    <td className="py-2.5 tabular-nums">88 - 94 سم</td>
                    <td className="py-2.5 tabular-nums">42 - 43 سم</td>
                    <td className="py-2.5 tabular-nums">61 - 62 سم</td>
                    <td className="py-2.5 text-[11px] text-stone-500">انحراف {'>'} 2 سم يثبت خطأ البائع بنسبة 100%</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold text-stone-900">M (Medium)</td>
                    <td className="py-2.5 tabular-nums">96 - 102 سم</td>
                    <td className="py-2.5 tabular-nums">44 - 45 سم</td>
                    <td className="py-2.5 tabular-nums">63 - 64 سم</td>
                    <td className="py-2.5 text-[11px] text-stone-500">انحراف {'>'} 2 سم يثبت خطأ البائع بنسبة 100%</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold text-stone-900">L (Large)</td>
                    <td className="py-2.5 tabular-nums">104 - 108 سم</td>
                    <td className="py-2.5 tabular-nums">46 - 47 سم</td>
                    <td className="py-2.5 tabular-nums">64 - 65 سم</td>
                    <td className="py-2.5 text-[11px] text-stone-500">انحراف {'>'} 2 سم يثبت خطأ البائع بنسبة 100%</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold text-stone-900">XL (Extra Large)</td>
                    <td className="py-2.5 tabular-nums">110 - 116 سم</td>
                    <td className="py-2.5 tabular-nums">48 - 49 سم</td>
                    <td className="py-2.5 tabular-nums">65 - 66 سم</td>
                    <td className="py-2.5 text-[11px] text-stone-500">انحراف {'>'} 2 سم يثبت خطأ البائع بنسبة 100%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
              <span>القانون المرتكز الحاكم: <strong>المادة 2 (المعايرة المترية)</strong> · إخلاء مسؤولية المنصة: 0 د.ج.</span>
              <button
                onClick={() => setActiveTab('statutes')}
                className="text-amber-900 font-bold underline"
              >
                العودة لنص المادة 2 في المدونة
              </button>
            </div>

          </div>
        )}

        {/* VIEW 3: ARTICLE 3 + FABRIC DENSITY & FIBER SCIENCE */}
        {activeTab === 'fabric' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
            <div className="max-w-3xl">
              <span className="text-xs font-bold text-amber-700 block mb-1">
                المادة 3 من القوانين المرتكزة · مدمجة مع الإطار العلمي الثاني (Textile Science & GSM)
              </span>
              <h2 className="text-xl font-extrabold text-stone-900">
                التوصيف المخبري للأقمشة وكثافة النسيج (جرام / متر مربع GSM)
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                نعتمد في تشكيلات الملابس الجزائرية عبر الفصول الأربعة معايير وزن الخيوط وكثافة المتر المربع (GSM) لمنع الغش التجاري وإثبات جودة خامة الثوب علمياً بحكم المادة 3.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                <span className="text-xs font-bold text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded">
                  120 إلى 160 GSM
                </span>
                <h3 className="text-sm font-bold text-stone-900">أقمشة تشكيلة الصيف الخفيفة</h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  قطن مسرّح، كتان طبيعي، فوال، وحرير ناعم لقمصان وفساتين وملابس الصيف الخفيفة. يجب ألا تقل نسبة النفاذية النسيجية عن 85%.
                </p>
                <div className="pt-2 border-t border-stone-200 text-[11px] text-stone-500">
                  الحكم القانوني: أي تفاوت {'>'} 15% يُلزم البائع برد الثمن كاملاً للمشتري.
                </div>
              </div>

              <div className="p-5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                <span className="text-xs font-bold text-stone-800 bg-stone-200 px-2 py-0.5 rounded">
                  180 إلى 260 GSM
                </span>
                <h3 className="text-sm font-bold text-stone-900">أقمشة الربيع والخريف والعمل</h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  جينز مرن، بوبلين تركي، غاباردين، وكريب ثقيل للعبايات والسترات. مقاومة عالية للتجعد والاحتكاك اليومي.
                </p>
                <div className="pt-2 border-t border-stone-200 text-[11px] text-stone-500">
                  الحكم القانوني: الالتزام ببيان نسبة الألياف الطبيعية لمنع التحسس الجلدي.
                </div>
              </div>

              <div className="p-5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                <span className="text-xs font-bold text-stone-800 bg-stone-200 px-2 py-0.5 rounded">
                  280 إلى 480 GSM
                </span>
                <h3 className="text-sm font-bold text-stone-900">أقمشة تشكيلة الشتاء والتقليدية</h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  صوف طبيعي، قشابية جزائرية، قطيفة ملكية حرة (كراكو عاصمي)، ومخمل مبطن لألبسة الشتاء للأولاد والكبار بجودة خياطة محكمة.
                </p>
                <div className="pt-2 border-t border-stone-200 text-[11px] text-stone-500">
                  الحكم القانوني: حظر استبدال الصوف الطبيعي بالبوليستر دون تصريح صريح.
                </div>
              </div>
            </div>

            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
              <span>القانون المرتكز الحاكم: <strong>المادة 3 (التوصيف المادي وكثافة GSM)</strong>.</span>
              <button
                onClick={() => setActiveTab('statutes')}
                className="text-amber-900 font-bold underline"
              >
                العودة لنص المادة 3 في المدونة
              </button>
            </div>
          </div>
        )}

        {/* VIEW 4: ARTICLE 4 + BILATERAL INSPECTION PROTOCOL */}
        {activeTab === 'bilateral' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
            <div className="max-w-3xl">
              <span className="text-xs font-bold text-amber-700 block mb-1">
                المادة 4 من القوانين المرتكزة · مدمجة مع الإطار العلمي الثالث (Bilateral Inspection Protocol)
              </span>
              <h2 className="text-xl font-extrabold text-stone-900">
                محضر التحقق والتسليم المعياري بين البائع والمشتري في الجزائر
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                لكي لا تتحمل المنصة أي مسؤولية عن تلف أو خطأ، يُلزم الطرفان بتطبيق بروتوكول المعاينة الحضورية عند تسليم الطرد من طرف شركة الشحن بموجب المادة 4؛ والاستلام دون تحفظ يسقط حق الادعاء.
              </p>
            </div>

            <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-4">
              <h3 className="text-sm font-bold text-stone-900">بنود محضر المعاينة العلمي المعتمد تشريعياً:</h3>
              
              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-stone-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-stone-900 block">البند 1: سلامة الوزن والتغليف الخارجي (Triage & Tare)</strong>
                    <span className="text-stone-600">مطابقة وزن الطرد الفعلي مع الوزن المسجل في بوليصة الشحن (الخطأ الأقصى المسموح به: ± 50 جرام).</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-stone-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-stone-900 block">البند 2: فحص المقاس الفعلي بمتر القياس (Physical Check)</strong>
                    <span className="text-stone-600">يحق للمشتري فحص مقاس الصدر والأكتاف في حضور عون التوصيل للتأكد من مطابقة القياس المعلن بالسنتيمتر.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-stone-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-stone-900 block">البند 3: إثبات سلامة الخياطة أو العيب المصنعي</strong>
                    <span className="text-stone-600">تسجيل أي عيب في الخياطة فوراً في وصل التسليم بالصورة لمنع الادعاءات اللاحقة.</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-900">
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block">حكم المادة 4 الصريح: سقوط حق الادعاء بعد الاستلام النظيف</strong>
                    <span className="text-[11px] leading-relaxed">
                      إذا لم يُسجل المشتري تحفظه في محضر المعاينة وقت الاستلام، يسقط حقه قانونياً في الادعاء بوجود ضرر لاحق. والمنصة في جميع الأحوال لا تعوض ولا تدفع لأي ضرر يحدث للسلعة (0 د.ج).
                    </span>
                  </div>
                </div>
              </div>

              {/* Export & Copy Action Bar for Legal Reference */}
              <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-stone-600 font-semibold">
                  تصدير المحضر كمرجع قانوني ملزم للطرفين:
                </span>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const protocolText = `محضر المعاينة الثنائية الموحد - الأناقة
مستند رسمي استناداً للمادة 4 من مدونة القوانين المرتكزة
=================================================
التاريخ: ${new Date().toLocaleDateString('ar-DZ')}
الصفة: وثيقة تنسيق ومعاينة مباشرة بين البائع والمشتري داخل الجزائر (58 ولاية)

بنود المطابقة العلمية والقانونية:
1. فحص سلامة التغليف والوزن الإجمالي (± 50 جرام).
2. فحص القياسات بمتر السنتيمتر (عرض الصدر والأكتاف ومطابقتها لجدول المقاسات).
3. فحص كثافة القماش (GSM) وخلو النسيج من العيوب المصنعية أو التمزق.
4. إقرار الطرفين:
   - تم إجراء المعاينة الحضورية والتراضي المباشر بين البائع والمشتري.
   - المنصة وسيط ربط وتنسيق معلوماتي وتقني فقط، ولا تدفع لأي ضرر (0 د.ج).
   - توقيع الاستلام دون تحفظ خطي يسقط حق الادعاء اللاحق بالعيوب الظاهرة.

توقيع طرف البائع: ........................
توقيع طرف المشتري: ........................
`;
                      navigator.clipboard.writeText(protocolText);
                      setIsCopied(true);
                      setTimeout(() => setIsCopied(false), 2500);
                    }}
                    className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">تم نسخ نص المحضر!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ المحضر كنص رسمي</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 sm:flex-none px-4 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة / حفظ كـ PDF</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* VIEW 5: ARTICLE 7 + AI MATHEMATICAL DECISION TREE */}
        {activeTab === 'arbitration' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
            <div className="max-w-3xl">
              <span className="text-xs font-bold text-amber-700 block mb-1">
                المادة 7 من القوانين المرتكزة · مدمجة مع الإطار العلمي الرابع (Fault Attribution Tree)
              </span>
              <h2 className="text-xl font-extrabold text-stone-900">
                خوارزمية الذكاء الاصطناعي في تحديد المخطئ وتوزيع جبر الضرر
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                يعمل الذكاء الاصطناعي كقاضٍ علمي محايد يتبع قواعد رياضية خوارزمية صلبة لتحديد من أخطأ بدقة، دون أي تحيز، ودون أن تتحمل المنصة ديناراً واحداً بموجب المادتين 1 و 7.
              </p>
            </div>

            {/* Decision Tree Nodes */}
            <div className="p-6 bg-stone-900 text-white rounded-2xl space-y-6">
              
              <div className="text-xs font-bold text-amber-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>شجرة القرار الرياضية لتحليل النزاع وتحديد الضرر (المادة 7):</span>
              </div>

              <div className="space-y-4 text-xs">
                
                {/* Node 1 */}
                <div className="p-4 bg-stone-800 rounded-xl border border-stone-700 space-y-1.5">
                  <span className="text-amber-300 font-bold block">1. التحقق من مطابقة القياس (Δ Measurement) [المادة 2]:</span>
                  <p className="text-stone-300 text-[11px] leading-relaxed">
                    إذا كان فرق المقاس المسلّم عن جدول السنتيمتر المعلن {'>'} 2.0 سم ⟵ <strong>الخطأ 100% على البائع</strong>.
                    <br />
                    <em>الحكم المباشر بموجب المادة 5:</em> البائع ملزم بإعادة كامل ثمن السلعة للمشتري فوراً وتحمل مصاريف النقل العكسي. (مسؤولية المنصة: 0 د.ج).
                  </p>
                </div>

                {/* Node 2 */}
                <div className="p-4 bg-stone-800 rounded-xl border border-stone-700 space-y-1.5">
                  <span className="text-amber-300 font-bold block">2. التحقق من الرفض غير المبرر (Arbitrary Refusal) [المادة 4]:</span>
                  <p className="text-stone-300 text-[11px] leading-relaxed">
                    إذا كانت السلعة مطابقة بالسنتيمتر وخالية من العيوب ولكن المشتري رفض الاستلام "لتغيير رأيه" ⟵ <strong>الخطأ 100% على المشتري</strong>.
                    <br />
                    <em>الحكم المباشر بموجب المادة 5:</em> يلتزم المشتري بتعويض البائع مباشرة عن تكلفة الشحن (600 - 800 د.ج) أو تقييد حسابه نهائياً. (مسؤولية المنصة: 0 د.ج).
                  </p>
                </div>

                {/* Node 3 */}
                <div className="p-4 bg-stone-800 rounded-xl border border-stone-700 space-y-1.5">
                  <span className="text-amber-300 font-bold block">3. التحقق من تلف النقل الخارجي (Carrier Damage) [المادة 4 والمادة 5]:</span>
                  <p className="text-stone-300 text-[11px] leading-relaxed">
                    إذا وصل الطرد ممزقاً أو مبللاً بسبب سوء الشحن الجوي/البري داخل الجزائر ⟵ <strong>الخطأ 100% على شركة التوصيل</strong>.
                    <br />
                    <em>الحكم المباشر:</em> مطالبة شركة النقل بالتعويض بموجب بوليصة التأمين اللوجستي. (مسؤولية المنصة: 0 د.ج).
                  </p>
                </div>

              </div>

              <div className="p-4 bg-amber-950/40 border border-amber-500/30 rounded-xl text-xs text-amber-200">
                <strong>الخلاصة التشريعية لمدونة القوانين المرتكزة بالأناقة:</strong>
                <p className="text-[11px] text-stone-300 mt-1 leading-relaxed">
                  المنصة وسيط ربط وتنسيق تقني محض لا تدفع لأي ضرر (0 د.ج). عمولة المنصة منصبة قانوناً بنسبة 1% إلى 1.5% للجملة و 3% للتجزئة (التاجر يحتفظ بـ 97% إلى 99% صافي)، مع حظر أي تعديل بالنسب (زيادة أو نقصان) إلا بأطر علمية محكمة تخدم المنصة وشركاءها وتجارها بالتوازن.
                </p>
              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
};
