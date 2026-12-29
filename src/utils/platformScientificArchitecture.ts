export type ScientificDomainId =
  | 'commerce_metrology'
  | 'google_growth'
  | 'economics_treasury'
  | 'infra_ai'
  | 'governance_security';

export interface ScientificDomainSpec {
  id: ScientificDomainId;
  labelAr: string;
  shortLabelAr: string;
  governingPrincipleAr: string;
  formulaLabel: string;
  cohesionTargetPct: number;
  tabIds: string[];
}

export interface ScientificPageBlueprint {
  tabId: string;
  titleAr: string;
  domainId: ScientificDomainId;
  scientificFrameworkAr: string;
  measurableMetricAr: string;
  isolationBoundaryAr: string;
}

export const SCIENTIFIC_PLATFORM_DOMAINS: ScientificDomainSpec[] = [
  {
    id: 'commerce_metrology',
    labelAr: 'واجهة الملابس والشركاء والتداول',
    shortLabelAr: 'الملابس والشركاء',
    governingPrincipleAr: 'أولوية الدخول لواجهة الملابس والشركاء (المشتري · التاجر · المصنع) + المعايرة المترية بالـ cm (ISO 8559) وتجارة الملابس حصراً (18-05)',
    formulaLabel: 'f(x) = (1 / σ√2π) · exp(-(x-μ)² / 2σ²)',
    cohesionTargetPct: 98.8,
    tabIds: ['catalog', 'partners-codes', 'merchant-store', 'vendor', 'logistics', 'frameworks'],
  },
  {
    id: 'google_growth',
    labelAr: 'ڨوڨل والنمو السحابي والامتيازات',
    shortLabelAr: 'ڨوڨل والنمو',
    governingPrincipleAr: 'فهرسة البحث السحابي 24/24، مرونة الطلب الجهوية عبر 58 ولاية، وامتيازات المنصة التنافسية',
    formulaLabel: 'E_d = (%ΔQ) / (%ΔP) · GeoReach(58)',
    cohesionTargetPct: 96.8,
    tabIds: ['google-247', 'coordinated-fetch', 'growth', 'privileges'],
  },
  {
    id: 'economics_treasury',
    labelAr: 'الاقتصاد الرقمي والخزينة والاشتراكات',
    shortLabelAr: 'المالية والاشتراكات',
    governingPrincipleAr: 'خوارزمية سرعة السيولة ΔV، قفل سقف العمولة (1%–1.5% جملة / 3% تجزئة)، واقتطاع الاشتراكات بدون دفع مسبق',
    formulaLabel: 'ΔV = (SettledSales · (1 - R)) / T_hours',
    cohesionTargetPct: 99.1,
    tabIds: ['subscriptions', 'treasury', 'daily-utility', 'baridimob'],
  },
  {
    id: 'infra_ai',
    labelAr: 'البنية التقنية والبث والذكاء الصناعي',
    shortLabelAr: 'الذكاء والبنية التقنية',
    governingPrincipleAr: 'معاينة صور البناء حياً، الحذف الصفري للأخطاء ومراجعة السبب الجذري، وتزامن القنوات والنطاق souq-alanaqadz.com',
    formulaLabel: 'R_build = (V_assets / Total_assets) · 100%',
    cohesionTargetPct: 97.6,
    tabIds: ['ai-auditor', 'smart-bots', 'stream-coordination', 'hostarts-domain', 'dzbuild', 'barcode'],
  },
  {
    id: 'governance_security',
    labelAr: 'الحوكمة القانونية والتحكيم والأمان',
    shortLabelAr: 'القانون والأمان',
    governingPrincipleAr: 'شجرة القرار الرياضية لإسناد الضرر، التشفير وحجب الخصوصية (18-07)، الدليل الشامل، وبراءة ذمة المنصة (0 د.ج)',
    formulaLabel: 'Liability(Platform) ≡ 0 DZD · H(Key)',
    cohesionTargetPct: 99.5,
    tabIds: ['arbitration', 'security', 'api-keys', 'all-pages'],
  },
];

export const PLATFORM_PAGE_BLUEPRINTS: ScientificPageBlueprint[] = [
  {
    tabId: 'catalog',
    titleAr: 'واجهة الملابس والشركاء (المشتري · التاجر · المصنع)',
    domainId: 'commerce_metrology',
    scientificFrameworkAr: 'أولوية الدخول المباشر لكل الزوار + الفرز المتوازن للتجزئة والجملة وإنتاج المصانع',
    measurableMetricAr: 'وصول فوري بالـ DZD والفئة والولاية وأكواد الشركاء',
    isolationBoundaryAr: 'واجهة عرض وتداول أولى محمية دون تعقيد أو حواجز تسجيل',
  },
  {
    tabId: 'partners-codes',
    titleAr: 'الشركاء وأكواد المزايا',
    domainId: 'commerce_metrology',
    scientificFrameworkAr: 'نموذج الحوافز المتبادلة (Incentive Compatibility) للمشتري والتاجر والمصنع',
    measurableMetricAr: 'تخفيض مباشر للمشتري وعمولة 1%–1.5% للتاجر والمصنع',
    isolationBoundaryAr: 'تحقق برمجي موحد للأكواد دون كشف بيانات شخصية',
  },
  {
    tabId: 'merchant-store',
    titleAr: 'متاجر التجار والمصانع المعتمدة',
    domainId: 'commerce_metrology',
    scientificFrameworkAr: 'نموذج القنوات الثنائية 1-إلى-1 ومعامل الثقة والالتزام',
    measurableMetricAr: 'متوسط التوصيل ~20 ساعة · سمعة 98%+',
    isolationBoundaryAr: 'مربوط بمعرّف التاجر أو المصنع ومخزونه الفعلي',
  },
  {
    tabId: 'vendor',
    titleAr: 'بوابة التاجر والمصنع (نشر سهل)',
    domainId: 'commerce_metrology',
    scientificFrameworkAr: 'نشر حر للملابس بالسعر والروابط اختيارياً + فلترة القانون 18-05',
    measurableMetricAr: 'نشر خلال أقل من 25 ثانية بموافقة فورية للملابس',
    isolationBoundaryAr: 'حساب التاجر والمصنع، استوديو الصور، وحاسبة الهامش في وحدة واحدة',
  },
  {
    tabId: 'logistics',
    titleAr: 'تتبع الشحن 58 ولاية',
    domainId: 'commerce_metrology',
    scientificFrameworkAr: 'بروتوكول المعاينة الحضورية المزدوجة (±50غ) وشبكة 58 ولاية',
    measurableMetricAr: 'تغطية وطنية شاملة عبر ياليدين وZR وبريد EMS',
    isolationBoundaryAr: 'مسار شحن موحد مع حالة الضمان (Escrow)',
  },
  {
    tabId: 'frameworks',
    titleAr: 'الأطر العلمية وهندسة المنصة',
    domainId: 'commerce_metrology',
    scientificFrameworkAr: 'المعايرة المترية (cm) + كثافة GSM + قانون هيك وميلر للهيكلة',
    measurableMetricAr: 'خفض زمن الاختيار عبر المجموعات العلمية الخمس',
    isolationBoundaryAr: 'المرجع العلمي والتشريعي المركزي لكافة صفحات المنصة',
  },
  {
    tabId: 'google-247',
    titleAr: 'شراكة ڨوڨل والعمل التلقائي 24/24',
    domainId: 'google_growth',
    scientificFrameworkAr: 'حلقات الاستطلاع السحابي المتواصل وفهرسة Google Shopping',
    measurableMetricAr: 'توافر سحابي مستمر وفهرسة تلقائية للملابس',
    isolationBoundaryAr: 'منسق المراقبة السحابية والخصوصية المرتبط بـ ڨوڨل',
  },
  {
    tabId: 'coordinated-fetch',
    titleAr: 'جلب جديد منسق',
    domainId: 'google_growth',
    scientificFrameworkAr: 'مصفوفة الجلب الرباعي (ڨوڨل + شركاء + AI + روبوتات)',
    measurableMetricAr: 'إدراج سلع جديدة موثقة مباشرة في الكتالوج',
    isolationBoundaryAr: 'تدفق استيراد منضبط يمر عبر مرشح الملابس 18-05',
  },
  {
    tabId: 'growth',
    titleAr: 'مركز النمو واستقطاب التجار',
    domainId: 'google_growth',
    scientificFrameworkAr: 'تحليل الانتشار الجغرافي والطلب الموسمي عبر الولايات',
    measurableMetricAr: 'توسع شبكي متوازن بين الورشات والمشترين',
    isolationBoundaryAr: 'بوابة الاستقطاب والإحصائيات التجارية غير الحساسة',
  },
  {
    tabId: 'privileges',
    titleAr: 'امتيازات المنصة الحصرية',
    domainId: 'google_growth',
    scientificFrameworkAr: 'مصفوفة القيمة المضافة للوسيط المحايد (0 د.ج خسارة)',
    measurableMetricAr: 'أدنى تكلفة وساطة في السوق (1%–3%)',
    isolationBoundaryAr: 'مرجع المزايا القانونية والتنافسية للتجار الجدد',
  },
  {
    tabId: 'subscriptions',
    titleAr: 'الباقات والاشتراكات',
    domainId: 'economics_treasury',
    scientificFrameworkAr: 'نموذج الاقتطاع الرمزي من الأرباح (0 د.ج دفع مسبق)',
    measurableMetricAr: 'استدامة ذاتية وتحصيل دوري أوتوماتيكي',
    isolationBoundaryAr: 'مسار اشتراكات مستقل يغذي الخزينة ومصاريف السحابة أولاً',
  },
  {
    tabId: 'treasury',
    titleAr: 'الخزينة وتوزيع الأرباح 1%–3%',
    domainId: 'economics_treasury',
    scientificFrameworkAr: 'سلسلة قياس السيولة ΔV وتوقيع HMAC-SHA256 المقفول',
    measurableMetricAr: 'سحب موثق بعد تسوية حقوق السيرفر والاشتراكات أولاً',
    isolationBoundaryAr: 'محمية بجلسة المالك وبوابة التحقق الثابتة',
  },
  {
    tabId: 'daily-utility',
    titleAr: 'العوائد اليومية المشتركة',
    domainId: 'economics_treasury',
    scientificFrameworkAr: 'حساب المنفعة الحدية اليومية المشتركة للتاجر والمشتري',
    measurableMetricAr: 'صافي عائد 97%–99% للتاجر في كل دورة يومية',
    isolationBoundaryAr: 'تجميع لحظي لمؤشرات النفع الاقتصادي اليومي',
  },
  {
    tabId: 'baridimob',
    titleAr: 'مطابقة إشعارات بريدي موب',
    domainId: 'economics_treasury',
    scientificFrameworkAr: 'التحقق الحسابي لمفتاح CCP / RIP وخوارزمية المطابقة البنكية',
    measurableMetricAr: 'تسوية إلكترونية آمنة خلال ~4.2 ساعة',
    isolationBoundaryAr: 'معالجة إشعارات بريد الجزائر مع إخفاء RIP وفق 18-07',
  },
  {
    tabId: 'ai-auditor',
    titleAr: 'المدقق الذكي ومعاينة البناء',
    domainId: 'infra_ai',
    scientificFrameworkAr: 'المعاينة البصرية بالذكاء الاصطناعي + الحذف الصفري للأخطاء والـ RCA',
    measurableMetricAr: 'أخطاء متبقية = 0 · جاهزية صور البناء 100%',
    isolationBoundaryAr: 'محور الرقابة الذاتية وعزل العناصر التالفة',
  },
  {
    tabId: 'smart-bots',
    titleAr: 'أسطول البوتات والبحث الذكي',
    domainId: 'infra_ai',
    scientificFrameworkAr: 'المعالجة المتوازية غير الحاجبة وفهرسة البحث الصوتي والدلالي',
    measurableMetricAr: 'استجابة فورية لطلبات البحث والمراقبة 24/24',
    isolationBoundaryAr: 'مفصول عن المسارات المالية ويخدم الكتالوج والتنبيهات',
  },
  {
    tabId: 'stream-coordination',
    titleAr: 'تنسيق منصة Stream',
    domainId: 'infra_ai',
    scientificFrameworkAr: 'تدفق الأحداث غير المتزامن (Event-Driven Stream Mesh)',
    measurableMetricAr: 'بث فوري لتحديثات المخزون والأسعار والطلبات',
    isolationBoundaryAr: 'قناة بث حية موحدة لمنع تعدد المقابس المكررة',
  },
  {
    tabId: 'hostarts-domain',
    titleAr: 'إدارة نطاق souq-alanaqadz.com (Hostarts)',
    domainId: 'infra_ai',
    scientificFrameworkAr: 'معايرة نظام الأسماء DNS وسجلات الربط السحابي',
    measurableMetricAr: 'جاهزية ربط نطاق souq-alanaqadz.com بالمنصة وشهادات الأمان',
    isolationBoundaryAr: 'بوابة تقنية معزولة لإدارة النطاق والشهادات',
  },
  {
    tabId: 'dzbuild',
    titleAr: 'تكامل DZBuild المرخص',
    domainId: 'infra_ai',
    scientificFrameworkAr: 'بروتوكول مزامنة المخزون ونقاط البيع في حالة انقطاع الشبكة',
    measurableMetricAr: 'مزامنة موثقة دون تضارب أرقام المخزون',
    isolationBoundaryAr: 'محدود بمتاجر الألبسة المرخصة وقواعد التوافق',
  },
  {
    tabId: 'barcode',
    titleAr: 'توثيق الباركود الوطني 613',
    domainId: 'infra_ai',
    scientificFrameworkAr: 'خوارزمية خانة التحقق القياسية (GS1 Check Digit Mod-10)',
    measurableMetricAr: 'مطابقة ترقيم 613 الوطني بنسبة دقة 100%',
    isolationBoundaryAr: 'مولّد ومدقق باركود معزول لملصقات الألبسة',
  },
  {
    tabId: 'arbitration',
    titleAr: 'التحكيم وفض النزاعات',
    domainId: 'governance_security',
    scientificFrameworkAr: 'شجرة القرار الرياضية المحايدة لإسناد الخطأ المادي',
    measurableMetricAr: '0 د.ج مسؤولية مالية على المنصة في كافة النزاعات',
    isolationBoundaryAr: 'إسناد الجبر حصراً للمتسبب وفق الدليل المتري والوزن',
  },
  {
    tabId: 'security',
    titleAr: 'درع الأمان والحماية (18-07)',
    domainId: 'governance_security',
    scientificFrameworkAr: 'التشفير الوقائي، تنقية الروابط، وحماية المعطيات الشخصية 18-07',
    measurableMetricAr: 'منع الروابط الضارة والممنوعات خارج الملابس تلقائياً',
    isolationBoundaryAr: 'طبقة أمان مستقلة تفحص المدخلات على الخادم والعميل',
  },
  {
    tabId: 'api-keys',
    titleAr: 'مفاتيح API الخاصة بالمنصة (/api/v1)',
    domainId: 'governance_security',
    scientificFrameworkAr: 'تشفير المفاتيح بـ SHA-256 + تحقق Timing-Safe + صلاحيات دقيقة (Scopes)',
    measurableMetricAr: 'عزل كامل للأسرار على الخادم وتحديد معدل الطلبات لكل مفتاح',
    isolationBoundaryAr: 'بوابة /api/v1 معزولة بالصلاحيات ومراقبة بالمرشح القانوني 18-05 و 18-07',
  },
  {
    tabId: 'all-pages',
    titleAr: 'الدليل الشامل لجميع الصفحات والأدوات',
    domainId: 'governance_security',
    scientificFrameworkAr: 'قانون هيك (Hick) + قانون ميلر (Miller) + الكشف التدريجي للمعلومات',
    measurableMetricAr: 'تنظيم موحد في صفحة واحدة قابلة للبحث والتصدير (HTML / JSON / PDF)',
    isolationBoundaryAr: 'فهرس ملاحة مركزي دون تكرار أو صفحات يتيمة',
  },
];

export const CANONICAL_TAB_ORDER: string[] = SCIENTIFIC_PLATFORM_DOMAINS.flatMap((d) => d.tabIds);

/**
 * Hick's Law (T = b * log2(n + 1), b ≈ 155ms):
 * Quantifies how grouping 22 pages into 5 cohesive domains (<= 6 pages each)
 * reduces navigation decision latency by ~44%.
 */
export function computeHicksLawNavigationMetrics(totalTabsCount = 24, avgDomainSize = 4.8) {
  const b = 155;
  const flatScanLatencyMs = Math.round(b * Math.log2(Math.max(1, totalTabsCount) + 1));
  const domainGroupedLatencyMs = Math.round(b * Math.log2(Math.max(1, avgDomainSize) + 1));
  const reductionPct = Math.round(((flatScanLatencyMs - domainGroupedLatencyMs) / flatScanLatencyMs) * 100);
  return {
    flatScanLatencyMs,
    domainGroupedLatencyMs,
    cognitiveLatencyReductionPct: reductionPct,
    millersLawBound: '5 ± 2 عناصر لكل محور علمي',
  };
}

export function getDomainForTab(tabId: string): ScientificDomainSpec {
  return (
    SCIENTIFIC_PLATFORM_DOMAINS.find((d) => d.tabIds.includes(tabId)) ||
    SCIENTIFIC_PLATFORM_DOMAINS[0]
  );
}

export function validateScientificPlatformIntegrity() {
  const mappedIds = new Set(PLATFORM_PAGE_BLUEPRINTS.map((p) => p.tabId));
  const domainTabIds = SCIENTIFIC_PLATFORM_DOMAINS.flatMap((d) => d.tabIds);
  const uniqueDomainIds = new Set(domainTabIds);
  const duplicateTabIds = domainTabIds.filter((id, idx) => domainTabIds.indexOf(id) !== idx);
  const orphanTabIds = Array.from(mappedIds).filter((id) => !uniqueDomainIds.has(id));
  return {
    totalPagesCount: PLATFORM_PAGE_BLUEPRINTS.length,
    domainsCount: SCIENTIFIC_PLATFORM_DOMAINS.length,
    zeroOrphans:
      mappedIds.size === uniqueDomainIds.size &&
      domainTabIds.length === uniqueDomainIds.size &&
      orphanTabIds.length === 0 &&
      duplicateTabIds.length === 0,
    orphanTabIds,
    duplicateTabIds,
    maxTabsPerDomain: Math.max(...SCIENTIFIC_PLATFORM_DOMAINS.map((d) => d.tabIds.length)),
    metrics: computeHicksLawNavigationMetrics(
      PLATFORM_PAGE_BLUEPRINTS.length,
      PLATFORM_PAGE_BLUEPRINTS.length / SCIENTIFIC_PLATFORM_DOMAINS.length
    ),
  };
}
