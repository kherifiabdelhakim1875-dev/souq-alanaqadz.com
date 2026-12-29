import { ClothingCategory, Product } from '../types';

export type SeasonId = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonalFilter = 'all' | SeasonId;
export type SeasonPhase = 'early' | 'peak' | 'late';
export type SeasonalAutopilotMode = 'auto' | SeasonId;
export type AudienceGroupFilter = 'all' | 'adults' | 'kids';

export interface SeasonalKidsAdultsGuidance {
  kidsAr: string;
  adultsAr: string;
  gsmKidsAr: string;
  gsmAdultsAr: string;
}

export interface SeasonalBlueprint {
  id: SeasonalFilter;
  labelAr: string;
  shortLabelAr: string;
  emoji: string;
  dateRangeAr: string;
  title: string;
  seasonLabel: string;
  badge: string;
  theme: {
    bg: string;
    border: string;
    text: string;
    badgeBg: string;
    accent: string;
    tabActiveBg: string;
    tabIdleText: string;
    cardBadgeClass: string;
  };
  garmentFocus: string;
  recommendedGsm: string;
  textileQualityIndex: string;
  apparelChannels: {
    retail: string;
    wholesale: string;
    workshops: string;
  };
  collectionContext: string;
  aiDiagnostic: string;
  buyerAdvice: string;
  workshopAdvice: string;
  packagingApparelProtocol: string;
  heroSubtitle: string;
  recommendedFabrics: string[];
  kidsVsAdultsGuidance: SeasonalKidsAdultsGuidance;
}

export interface SeasonalCalibrationSnapshot {
  mode: SeasonalAutopilotMode;
  isAutoDetected: boolean;
  referenceDateIso: string;
  currentSeason: SeasonId;
  upcomingSeason: SeasonId;
  phase: SeasonPhase;
  phaseLabelAr: string;
  transitionHeadlineAr: string;
  daysUntilNextSeason: number;
  targetGsmRangeAr: string;
  prioritySeasons: SeasonId[];
  blueprint: SeasonalBlueprint;
  upcomingBlueprint: SeasonalBlueprint;
}

const SEASON_ORDER: SeasonId[] = ['winter', 'spring', 'summer', 'autumn'];

const SEASONAL_STORAGE_KEY = 'dz_seasonal_autopilot_mode_v1';
export const SEASONAL_MODE_EVENT = 'dz_seasonal_autopilot_changed';

export const SEASONAL_BLUEPRINTS: Record<SeasonalFilter, SeasonalBlueprint> = {
  all: {
    id: 'all',
    labelAr: 'كافة الفصول الأربعة',
    shortLabelAr: 'كل الفصول',
    emoji: '🌐',
    dateRangeAr: 'على مدار العام (4 فصول)',
    title: 'كتالوج الأزياء الموسمية المتكامل للأولاد والكبار 🌐',
    seasonLabel: 'شتاء · ربيع · صيف · خريف',
    badge: 'ملابس وأنسجة فقط · 58 ولاية',
    theme: {
      bg: 'from-amber-500/10 via-stone-50 to-sky-500/10',
      border: 'border-stone-200',
      text: 'text-stone-900',
      badgeBg: 'bg-stone-900 text-white',
      accent: 'text-amber-800',
      tabActiveBg: 'bg-stone-900 text-white shadow-xs',
      tabIdleText: 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60',
      cardBadgeClass: 'text-stone-800 bg-stone-50 border-stone-200',
    },
    garmentFocus: 'ألبسة رجال ونساء وأولاد (تجزئة وجملة بالسيريا)',
    recommendedGsm: '120 إلى 450 GSM (تدرج آلي حسب نسيج كل فصل)',
    textileQualityIndex: 'مطابقة قياس cm + شهادة كثافة القماش GSM',
    apparelChannels: {
      retail: 'التجزئة: قطع فردية مفحوصة بالمقاس بالسنتيمتر (cm) مع حق المعاينة.',
      wholesale: 'الجملة: كراتين وسيريات المصانع بعمولة منضبطة 1%–1.5% عبر 58 ولاية.',
      workshops: 'الورشات الجزائرية: قصّ وخياطة بالباركود الوطني GS1 DZ (613).',
    },
    collectionContext:
      'تغطي المنصة حصرياً تجارة الملابس والأنسجة عبر الفصول الأربعة (شتاء، ربيع، صيف، خريف)، وتقوم بتنظيم التشكيلات تلقائياً وفق تقويم الموضة وتوريد الورشات قبل 30 يوماً.',
    aiDiagnostic:
      'ترتفع طلبات الألبسة الموسمية بنسبة تفوق 55% عند انتقال المواسم التجارية؛ لذلك يعيد الذكاء الاصطناعي ترتيب تشكيلات الملابس والأقمشة تلقائياً.',
    buyerAdvice:
      'راجع جدول المقاسات بالسنتيمتر (cm) ونسبة الألياف وكثافة القماش (GSM) قبل تأكيد الطلبية مع ضمان المعاينة الحضورية.',
    workshopAdvice:
      'ابدأ تحضير موديلات وسيريات الفصل القادم قبل 30 إلى 45 يوماً مع توثيق البطاقة التقنية للنسيج والباركود الوطني 613.',
    packagingApparelProtocol:
      'تغليف ملابس مخصص يحفظ القَصّة والكوي والمقاسات المعتمدة عبر ياليدين وزاد آر إكسبريس في 58 ولاية.',
    heroSubtitle: 'أزياء متكيفة آلياً مع الفصول الأربعة للأولاد والكبار بمقاسات السنتيمتر المعتمدة عبر 58 ولاية',
    recommendedFabrics: ['تريكو صوف', 'ميلتون 320+ GSM', 'كريب ملكي 280 GSM', 'دينيم مطاطي 98/2', 'كتان طبيعي', 'قطن مسرّح'],
    kidsVsAdultsGuidance: {
      kidsAr: 'الأولاد والأطفال: ألياف قطنية ناعمة مضادة للحساسية بمقاسات العمر الدقيقة بالسنتيمتر (2–14 سنة).',
      adultsAr: 'الكبار (رجال ونساء): خامات متخصصة من الصوف والكتان والدينيم والكريب بمقاسات S إلى XXXL.',
      gsmKidsAr: '160 – 360 GSM (أمان لبشرة الأطفال)',
      gsmAdultsAr: '140 – 450 GSM (تغطية شاملة لـ 4 مواسم)',
    },
  },
  winter: {
    id: 'winter',
    labelAr: 'ملابس الشتاء ❄️',
    shortLabelAr: 'الشتاء',
    emoji: '❄️',
    dateRangeAr: '21 ديسمبر – 19 مارس',
    title: 'تشكيلة أزياء فصل الشتاء للأولاد والكبار (صوف، ميلتون ومعاطف) ❄️',
    seasonLabel: 'موضة الشتاء: معاطف جوخ، تريكو، وأطقم فليس مبطنة',
    badge: 'نسيج شتوي 320–450+ GSM',
    theme: {
      bg: 'from-sky-500/15 via-blue-50 to-indigo-500/10',
      border: 'border-sky-200',
      text: 'text-slate-900',
      badgeBg: 'bg-sky-700 text-white',
      accent: 'text-sky-800',
      tabActiveBg: 'bg-sky-700 text-white shadow-xs',
      tabIdleText: 'text-sky-800 hover:text-sky-950 hover:bg-sky-100/70',
      cardBadgeClass: 'text-sky-800 bg-sky-50 border-sky-200 hover:bg-sky-100',
    },
    garmentFocus: 'معاطف جوخ صوف، كنزات تريكو، هودي وأطقم فليس شتوية',
    recommendedGsm: '320 إلى 450+ GSM (ألياف صوفية وبطانة فليس)',
    textileQualityIndex: 'ثبات عالٍ للنسيج 9.5/10 ومقاومة التوبر',
    apparelChannels: {
      retail: 'التجزئة: معاطف جوخ للكبار وأطقم فليس مبطنة للأولاد جاهزة للارتداء.',
      wholesale: 'الجملة: سيريات تريكو صوف 8–12 قطعة وكراتين أطقم أطفال للمحلات.',
      workshops: 'الورشات: أقطاب عين فكرون، البليدة، وتلمسان لتفصيل المعاطف والتريكو.',
    },
    collectionContext:
      'تشكيلة فصل الشتاء تركز بالكامل على الملابس السميكة عالية الجودة من الصوف والميلتون 320+ GSM، بتفصيل متقن للأولاد والكبار ومقاسات cm مضبوطة.',
    aiDiagnostic:
      'يرتفع الإقبال التجاري على تريكو الصوف وميلتون 320+ GSM وأطقم الأولاد المبطنة بنسبة +58% خلال موسم الشتاء.',
    buyerAdvice:
      'تحقق من كثافة القماش ≥ 320 GSM ونوع البطانة وجدول السنتيمتر (cm) قبل اعتماد طلبية التجزئة أو الجملة.',
    workshopAdvice:
      'تعزيز الخياطة المزدوجة في المعاطف والسترات وإرفاق بطاقة تكوين الصوف والقطن ومقاسات cm لكل سيريا.',
    packagingApparelProtocol:
      'تغليف ملابس مقوّى يحفظ كراتين المعاطف والتريكو نظيفة ومكوية مع ضمان المعاينة عند الاستلام.',
    heroSubtitle: 'تشكيلة الشتاء الدافئة للأولاد والكبار (صوف، ميلتون 320+ GSM، ومعاطف) بمقاسات السنتيمتر عبر 58 ولاية',
    recommendedFabrics: ['تريكو صوف أكريليك تركي', 'قطن ميلتون مبطن 320+ GSM', 'مخمل قطيفة حرة', 'صوف خروف طبيعي', 'فليس حراري 360 GSM'],
    kidsVsAdultsGuidance: {
      kidsAr: 'أزياء الأولاد الشتوية: أطقم فليس وميلتون مبطن وكنزات ناعمة على البشرة (OEKO-TEX) بتصاميم عصرية ومقاسات 2–14 سنة.',
      adultsAr: 'أزياء الكبار الشتوية (رجال ونساء): معاطف جوخ وصوف 390–420 GSM، تريكو سميك، وكارديغان أنيق بالتجزئة والجملة.',
      gsmKidsAr: '320 – 380 GSM (ميلتون وفليس مبطن آمن للأطفال)',
      gsmAdultsAr: '340 – 450+ GSM (صوف جوخ وتريكو عالي الكثافة)',
    },
  },
  spring: {
    id: 'spring',
    labelAr: 'ملابس الربيع 🌸',
    shortLabelAr: 'الربيع',
    emoji: '🌸',
    dateRangeAr: '20 مارس – 20 جوان',
    title: 'تشكيلة أزياء فصل الربيع الخفيفة والأعياد للأولاد والكبار 🌸',
    seasonLabel: 'موضة الربيع: فساتين كريب بليسيه، بليزرات ربيعية، وأطقم قطنية',
    badge: 'ملابس الربيع في الربيع · 200–270 GSM',
    theme: {
      bg: 'from-emerald-500/15 via-teal-50 to-lime-500/5',
      border: 'border-emerald-200',
      text: 'text-emerald-950',
      badgeBg: 'bg-emerald-700 text-white',
      accent: 'text-emerald-800',
      tabActiveBg: 'bg-emerald-700 text-white shadow-xs',
      tabIdleText: 'text-emerald-800 hover:text-emerald-950 hover:bg-emerald-100/70',
      cardBadgeClass: 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100',
    },
    garmentFocus: 'فساتين كريب ربيعية، بليزرات خفيفة، وأطقم أعياد قطنية للأولاد',
    recommendedGsm: '200 إلى 270 GSM (أقمشة ربيعية انسيابية ومريحة)',
    textileQualityIndex: 'انسيابية قصّة 9.2/10 وتفصيل ربيعي دقيق',
    apparelChannels: {
      retail: 'التجزئة: فساتين كريب ربيعية وأطقم أعياد للأولاد وبليزرات خفيفة.',
      wholesale: 'الجملة: سيريات فساتين الربيع وأطقم الأطفال القطنية لمحلات 58 ولاية.',
      workshops: 'الورشات: خطوط الأزياء الربيعية في وهران والجزائر وسطيف.',
    },
    collectionContext:
      'تُنشر في الربيع ملابس الربيع حصراً: الألبسة المحتشمة الانسيابية، فساتين الكريب والحرير، البليزرات الخفيفة، وأطقم الأطفال القطنية للأعياد والمناسبات.',
    aiDiagnostic:
      'يرصد الذكاء الاصطناعي والروبوتات ارتفاع طلب المشترين في الربيع على الألوان الزاهية وأقمشة الكريب 200–260 GSM ومقاسات الـ cm الدقيقة.',
    buyerAdvice:
      'اختر خامات الكريب الانسيابي والقطن المنسوج 200–260 GSM مع مراجعة محيط الصدر والطول بالسنتيمتر لإرضاء ذوقك في الربيع.',
    workshopAdvice:
      'تجهيز تشكيلات الربيع والأعياد بألوان الباستيل الزاهية وتدقيق مقاسات الخصر والطول بالسنتيمتر لتسريع دوران مبيعات التجار.',
    packagingApparelProtocol:
      'تغليف تعليق وطيّ احترافي يحفظ كوي وانسيابية الفساتين والبدلات حتى استلام المشتري.',
    heroSubtitle: 'ملابس الربيع في الربيع للأولاد والكبار (كريب انسيابي، قطن ناعم، وبليزرات خفيفة) بمقاسات السنتيمتر عبر 58 ولاية',
    recommendedFabrics: ['حرير كريب ناعم', 'قطن بيولوجي 100%', 'كريب بليسيه ربيعي', 'كتان ربيعي معالج'],
    kidsVsAdultsGuidance: {
      kidsAr: 'أزياء الأولاد الربيعية: أطقم قطنية مرنة وألبسة أعياد بمقاسات cm دقيقة وحرية حركة كاملة.',
      adultsAr: 'أزياء الكبار الربيعية: فساتين كريب حريري وبليزرات خفيفة أنيقة لمواسم الربيع والمناسبات.',
      gsmKidsAr: '190 – 250 GSM (قطن ربيعي مرن)',
      gsmAdultsAr: '200 – 270 GSM (كريب وحرير ربيعي)',
    },
  },
  summer: {
    id: 'summer',
    labelAr: 'ملابس الصيف ☀️',
    shortLabelAr: 'الصيف',
    emoji: '☀️',
    dateRangeAr: '21 جوان – 21 سبتمبر',
    title: 'تشكيلة أزياء فصل الصيف والأقمشة القطنية والكتانية الخفيفة ☀️',
    seasonLabel: 'موضة الصيف: قمصان كتان، نيدا خفيف، وبيجامات قطنية',
    badge: 'نسيج صيفي خفيف 120–210 GSM',
    theme: {
      bg: 'from-amber-500/15 via-orange-50 to-yellow-500/5',
      border: 'border-amber-200',
      text: 'text-amber-950',
      badgeBg: 'bg-amber-600 text-white',
      accent: 'text-amber-700',
      tabActiveBg: 'bg-amber-600 text-white shadow-xs',
      tabIdleText: 'text-amber-800 hover:text-amber-950 hover:bg-amber-100/70',
      cardBadgeClass: 'text-amber-800 bg-amber-50 border-amber-200 hover:bg-amber-100',
    },
    garmentFocus: 'قمصان كتان، عبايات نيدا، بولو وتيشيرت، وبيجامات أطفال قطنية',
    recommendedGsm: '120 إلى 210 GSM (قطن مسرّح وكتان خفيف)',
    textileQualityIndex: 'نعومة عالية 9.4/10 ونسيج قطني مسامي',
    apparelChannels: {
      retail: 'التجزئة: قمصان الكتان وعبايات النيدا وبيجامات القطن 100% للأولاد.',
      wholesale: 'الجملة: كراتين قمصان البولو والتيشيرت وبيجامات الأطفال الصيفية.',
      workshops: 'الورشات: خطوط الخياطة الصيفية في سطيف ووهران والجزائر العاصمة.',
    },
    collectionContext:
      'تركز تشكيلة الصيف على القصّات المريحة والأقمشة الطبيعية الخفيفة مثل الكتان النقي، قماش النيدا، والقطن المسرّح دون 210 GSM.',
    aiDiagnostic:
      'أقمشة الكتان الطبيعي والنيدا والقطن المسرّح دون 210 GSM تحقق أسرع معدل دوران في الكتالوج خلال الصيف.',
    buyerAdvice:
      'اختر نسبة ألياف طبيعية تفوق 80% بكثافة أقل من 210 GSM لضمان الراحة القصوى طوال اليوم.',
    workshopAdvice:
      'التركيز على القصّات الصيفية الفضفاضة والألوان الفاتحة وبدء تحضير تشكيلة الدخول المدرسي قبل نهاية الصيف.',
    packagingApparelProtocol:
      'تغليف ملابس نظيف ومرتب بأكياس قطنية وتغليف معتمد لتوزيع الطرود عبر 58 ولاية.',
    heroSubtitle: 'أزياء الصيف المريحة للأولاد والكبار (كتان طبيعي، نيدا، وقطن مسرّح) بمقاسات السنتيمتر المعتمدة عبر 58 ولاية',
    recommendedFabrics: ['كتان طبيعي نقي 100%', 'قطن مصري مسرّح', 'قماش نيدا كوري خفيف', 'قطن تركي صيفي', 'بيكيه بولو خفيف'],
    kidsVsAdultsGuidance: {
      kidsAr: 'أزياء الأولاد الصيفية: بيجامات وأطقم قطن طبيعي 100% ناعمة وخفيفة تضمن الراحة والحركة اليومية.',
      adultsAr: 'أزياء الكبار الصيفية: قمصان كتان صافية وعبايات نيدا مريحة للعمل والمناسبات اليومية.',
      gsmKidsAr: '130 – 185 GSM (قطن صيفي فائق النعومة)',
      gsmAdultsAr: '120 – 210 GSM (كتان ونيدا وقطن خفيف)',
    },
  },
  autumn: {
    id: 'autumn',
    labelAr: 'ملابس الحرفية (الخريف) 🍂',
    shortLabelAr: 'الحرفية · الخريف',
    emoji: '🍂',
    dateRangeAr: '22 سبتمبر – 20 ديسمبر',
    title: 'تشكيلة الملابس الحرفية والورشات في فصل الخريف (كراكو، تطريز يدوي ودينيم حرفي) 🍂🧵',
    seasonLabel: 'موضة الخريف: الملابس الحرفية الأصيلة، التطريز اليدوي، وإنتاج الورشات الخريفي',
    badge: 'ملابس الحرفية في الخريف · 260–380 GSM',
    theme: {
      bg: 'from-orange-500/15 via-amber-50 to-stone-100',
      border: 'border-orange-300',
      text: 'text-orange-950',
      badgeBg: 'bg-orange-700 text-white',
      accent: 'text-orange-800',
      tabActiveBg: 'bg-orange-700 text-white shadow-xs',
      tabIdleText: 'text-orange-800 hover:text-orange-950 hover:bg-orange-100/70',
      cardBadgeClass: 'text-orange-900 bg-orange-50 border-orange-200 hover:bg-orange-100',
    },
    garmentFocus: 'ملابس حرفية مطرزة (كراكو، قفطان، قندورة، عبايات حرفية) + دينيم وبدلات الورشات',
    recommendedGsm: '260 إلى 380 GSM (قطيفة حرفية، كريب مطرز، ودينيم الورشات)',
    textileQualityIndex: 'صنعة يدوية وحرفية متقنة 9.6/10 بتوثيق بطاقة الحرفي',
    apparelChannels: {
      retail: 'التجزئة: قطع حرفية فاخرة مطرزة بالمجبود والشبيكة، عبايات مطرزة وجينز حرفي.',
      wholesale: 'الجملة: سيريات ورشات الحرفيين والدينيم وأطقم الخريف التمهيدية بتثبيت 1%–1.5% عمولة.',
      workshops: 'الورشات وأصحاب الحرف: إبراز إبداعات القصبة وقسنطينة وتلمسان والغرف الحرفية.',
    },
    collectionContext:
      'تُنشر في الخريف الملابس الحرفية الأصيلة وإنتاج أصحاب الورشات والحرفيين (الكاراكو، القفطان، القندورة، التطريز اليدوي بالمجبود والشبيكة، والدينيم الخريفي المتين) مع تمهيد ذكي للشتاء.',
    aiDiagnostic:
      'يفحص الذكاء الاصطناعي والروبوتات وڨوڨل متطلبات السوق في الخريف ويرفعان أولوية الملابس الحرفية ومنتجات الورشات لإرضاء المشترين والحرفيين معاً.',
    buyerAdvice:
      'تصفح إبداعات الحرفيين والورشات الجزائرية المعتمدة مع فحص تفاصيل التطريز والمقاس بالسنتيمتر (cm) وضمان المعاينة الحضورية.',
    workshopAdvice:
      'لأصحاب الورشات والحرفيين: انشر قطعك الحرفية وتشكيلات الدينيم والكريب في موسم الخريف مع باركود GS1 DZ (613) وصور واضحة لتعظيم الطلبات.',
    packagingApparelProtocol:
      'تغليف ألبسة حرفي متين يحمي التطريز اليدوي وجودة الجينز عبر ياليدين وزاد آر إكسبريس مع معاينة حضورية بالسنتيمتر.',
    heroSubtitle: 'ملابس الحرفية في الخريف للأولاد والكبار (إبداعات الورشات، تطريز تقليدي ودينيم حرفي) عبر 58 ولاية',
    recommendedFabrics: ['قطيفة حرة وتطريز مجبود', 'كريب ملكي مطرز حرفي 280 GSM', 'دينيم الورشات 380 GSM', 'غاباردين متماسك', 'قطن الورشات 320 GSM'],
    kidsVsAdultsGuidance: {
      kidsAr: 'أزياء الأولاد الحرفية والخريفية: أطقم الورشات القطنية واللباس التقليدي الحرفي للأطفال بمقاسات cm مضبوطة.',
      adultsAr: 'أزياء الكبار الحرفية في الخريف: الكاراكو والعبايات المطرزة، الدينيم الحرفي 380 GSM، والبدلات الرياضية المتقنة.',
      gsmKidsAr: '250 – 340 GSM (ألبسة ورشات خريفية مريحة)',
      gsmAdultsAr: '260 – 380 GSM (حرفية مطرزة ودينيم متماسك)',
    },
  },
};

export function getStoredSeasonalMode(): SeasonalAutopilotMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = localStorage.getItem(SEASONAL_STORAGE_KEY);
    if (raw === 'winter' || raw === 'spring' || raw === 'summer' || raw === 'autumn' || raw === 'auto') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function setStoredSeasonalMode(mode: SeasonalAutopilotMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SEASONAL_STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent(SEASONAL_MODE_EVENT, { detail: { mode } }));
  } catch {
    // ignore storage errors
  }
}

export function getCurrentAlgerianSeasonalSnapshot(
  overrideMode?: SeasonalAutopilotMode,
  nowDate: Date = new Date()
): SeasonalCalibrationSnapshot {
  const mode = overrideMode ?? getStoredSeasonalMode();
  const isAutoDetected = mode === 'auto';

  const year = nowDate.getFullYear();
  const month = nowDate.getMonth(); // 0..11
  const day = nowDate.getDate(); // 1..31
  const md = (month + 1) * 100 + day; // e.g., Nov 23 => 1123

  let detectedSeason: SeasonId;
  let upcomingSeason: SeasonId;
  let phase: SeasonPhase;
  let nextSeasonStart: Date;

  if (md >= 922 && md <= 1220) {
    detectedSeason = 'autumn';
    upcomingSeason = 'winter';
    nextSeasonStart = new Date(year, 11, 21);
    if (md < 1019) phase = 'early';
    else if (md < 1116) phase = 'peak';
    else phase = 'late';
  } else if (md >= 1221 || md <= 319) {
    detectedSeason = 'winter';
    upcomingSeason = 'spring';
    nextSeasonStart = md >= 1221 ? new Date(year + 1, 2, 20) : new Date(year, 2, 20);
    if (md >= 1221 || md <= 118) phase = 'early';
    else if (md <= 217) phase = 'peak';
    else phase = 'late';
  } else if (md >= 320 && md <= 620) {
    detectedSeason = 'spring';
    upcomingSeason = 'summer';
    nextSeasonStart = new Date(year, 5, 21);
    if (md < 420) phase = 'early';
    else if (md < 520) phase = 'peak';
    else phase = 'late';
  } else {
    detectedSeason = 'summer';
    upcomingSeason = 'autumn';
    nextSeasonStart = new Date(year, 8, 22);
    if (md < 721) phase = 'early';
    else if (md < 821) phase = 'peak';
    else phase = 'late';
  }

  const activeSeason: SeasonId = isAutoDetected ? detectedSeason : mode;
  if (!isAutoDetected) {
    const idx = SEASON_ORDER.indexOf(activeSeason);
    upcomingSeason = SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
    phase = activeSeason === detectedSeason ? phase : 'late';
  }

  const msDiff = nextSeasonStart.getTime() - nowDate.getTime();
  const daysUntilNextSeason = Math.max(0, Math.ceil(msDiff / (1000 * 60 * 60 * 24)));

  const activeBlueprint = SEASONAL_BLUEPRINTS[activeSeason];
  const upcomingBlueprint = SEASONAL_BLUEPRINTS[upcomingSeason];

  const phaseLabels: Record<SeasonPhase, string> = {
    early: `بداية ${activeBlueprint.shortLabelAr}`,
    peak: `ذروة ${activeBlueprint.shortLabelAr}`,
    late: `أواخر ${activeBlueprint.shortLabelAr} · الانتقال التلقائي نحو ${upcomingBlueprint.shortLabelAr}`,
  };

  const transitionHeadlineAr =
    isAutoDetected && phase === 'late'
      ? `نحن في أواخر ${activeBlueprint.shortLabelAr} (${activeBlueprint.emoji}) — الكتالوج مبرمج آلياً لأزياء ${activeBlueprint.shortLabelAr} واستعدادات ملابس ${upcomingBlueprint.shortLabelAr} (${upcomingBlueprint.emoji})`
      : isAutoDetected
        ? `المبرمج الفصلي التلقائي للألبسة نشط: ${phaseLabels[phase]} (${activeBlueprint.emoji})`
        : `وضع العرض الفصلي للألبسة: ${activeBlueprint.labelAr} (${activeBlueprint.recommendedGsm})`;

  const prioritySeasons: SeasonId[] = [activeSeason, upcomingSeason];

  return {
    mode,
    isAutoDetected,
    referenceDateIso: nowDate.toISOString(),
    currentSeason: activeSeason,
    upcomingSeason,
    phase,
    phaseLabelAr: phaseLabels[phase],
    transitionHeadlineAr,
    daysUntilNextSeason: isAutoDetected ? daysUntilNextSeason : 15,
    targetGsmRangeAr:
      phase === 'late' && activeSeason === 'autumn'
        ? '280 إلى 420+ GSM (خريفي دافئ + تجهيز شتوي)'
        : activeBlueprint.recommendedGsm,
    prioritySeasons,
    blueprint: activeBlueprint,
    upcomingBlueprint,
  };
}

export function classifyProductSeason(product: Product): SeasonId {
  // 1. Explicit seasonal publish rule from merchant / workshop / catalog seed
  if (
    product.publishSeason === 'summer' ||
    product.publishSeason === 'winter' ||
    product.publishSeason === 'autumn' ||
    product.publishSeason === 'spring'
  ) {
    return product.publishSeason;
  }

  const text = `${product.name} ${product.fabric} ${product.description || ''} ${product.categoryLabel || ''}`.toLowerCase();
  const recSeason = product.fabricSpecs?.recommendedSeason;

  if (recSeason === 'صيفي بارد') return 'summer';
  if (recSeason === 'شتوي دافئ') return 'winter';
  if (recSeason === 'خريفي حرفي') return 'autumn';
  if (recSeason === 'ربيعي') return 'spring';

  const gsmSpec = product.fabricSpecs?.gsmDensity;
  const gsmMatch = text.match(/(\d{3})\s*gsm/i);
  const gsm = gsmSpec || (gsmMatch ? parseInt(gsmMatch[1], 10) : undefined);

  // 2. Artisanal & Craft garments belong strictly to Autumn (ملابس الحرفية في الخريف)
  const hasArtisanalSignal =
    Boolean(product.isArtisanalCraft) ||
    Boolean(product.isArtisanalLuxury && !text.includes('معطف') && !text.includes('شتو')) ||
    text.includes('حرفي') ||
    text.includes('حرفية') ||
    text.includes('تطريز يدوي') ||
    text.includes('مطرز يدوي') ||
    text.includes('مجبود') ||
    text.includes('شبيكة') ||
    text.includes('فتلة') ||
    text.includes('كراكو') ||
    text.includes('كاراكو') ||
    text.includes('قفطان') ||
    text.includes('برنوس') ||
    text.includes('جبادور') ||
    text.includes('قندورة') ||
    text.includes('تقليد');

  if (hasArtisanalSignal && !text.includes('معطف') && !text.includes('شتو')) {
    return 'autumn';
  }

  // 3. Winter clothing strictly in Winter (ملابس الشتاء في الشتاء)
  if (
    (gsm !== undefined && gsm >= 330) ||
    text.includes('شتو') ||
    text.includes('صوف') ||
    text.includes('تريكو') ||
    text.includes('ميلتون') ||
    text.includes('فليس') ||
    text.includes('معطف') ||
    text.includes('كوت') ||
    text.includes('دافئ') ||
    text.includes('مبطن')
  ) {
    return 'winter';
  }

  // 4. Autumn craft & workshop transition fabrics (ملابس الحرفية والورشات الخريفية)
  if (
    (gsm !== undefined && gsm >= 255 && gsm < 330) ||
    text.includes('خريف') ||
    text.includes('جينز') ||
    text.includes('دينيم') ||
    text.includes('غاباردين') ||
    text.includes('رياض') ||
    text.includes('جوغر') ||
    text.includes('هودي') ||
    text.includes('كريب ملكي')
  ) {
    return 'autumn';
  }

  // 5. Summer clothing strictly in Summer (ملابس الصيف في الصيف)
  if (
    (gsm !== undefined && gsm < 210) ||
    text.includes('صيف') ||
    text.includes('نيدا') ||
    text.includes('تيشيرت') ||
    text.includes('شورت') ||
    text.includes('بولو') ||
    text.includes('بيجامات') ||
    text.includes('قطن مسرّح') ||
    (text.includes('كتان') && !text.includes('أطفال') && !text.includes('عباي'))
  ) {
    return 'summer';
  }

  // 6. Spring clothing strictly in Spring (ملابس الربيع في الربيع)
  if (
    (gsm !== undefined && gsm >= 210 && gsm < 255) ||
    recSeason === 'خريفي / ربيعي' ||
    text.includes('ربيع') ||
    text.includes('بليسيه') ||
    text.includes('بليزر') ||
    text.includes('حرير') ||
    text.includes('قطن بيولوجي') ||
    text.includes('عباي')
  ) {
    return 'spring';
  }

  return 'autumn';
}

export function getSeasonalPublishRuleLabel(season: SeasonId): string {
  switch (season) {
    case 'summer':
      return 'يُنشر في الصيف ☀️ (ملابس الصيف)';
    case 'winter':
      return 'يُنشر في الشتاء ❄️ (ملابس الشتاء)';
    case 'autumn':
      return 'يُنشر في الخريف 🍂🧵 (ملابس الحرفية والورشات)';
    case 'spring':
      return 'يُنشر في الربيع 🌸 (ملابس الربيع)';
  }
}

export function suggestPublishSeasonFromInput(input: {
  name?: string;
  fabric?: string;
  description?: string;
  isArtisanalCraft?: boolean;
}): SeasonId {
  const txt = `${input.name || ''} ${input.fabric || ''} ${input.description || ''}`.toLowerCase();
  if (
    input.isArtisanalCraft ||
    txt.includes('حرفي') ||
    txt.includes('حرفية') ||
    txt.includes('كراكو') ||
    txt.includes('كاراكو') ||
    txt.includes('قفطان') ||
    txt.includes('مجبود') ||
    txt.includes('شبيكة') ||
    txt.includes('تطريز يدوي') ||
    txt.includes('قندورة') ||
    txt.includes('جبادور') ||
    txt.includes('برنوس') ||
    txt.includes('خريف') ||
    txt.includes('دينيم') ||
    txt.includes('جينز')
  ) {
    return 'autumn';
  }
  if (
    txt.includes('شتو') ||
    txt.includes('صوف') ||
    txt.includes('معطف') ||
    txt.includes('تريكو') ||
    txt.includes('فليس') ||
    txt.includes('ميلتون') ||
    txt.includes('مبطن')
  ) {
    return 'winter';
  }
  if (
    txt.includes('صيف') ||
    txt.includes('كتان') ||
    txt.includes('نيدا') ||
    txt.includes('بولو') ||
    txt.includes('تيشيرت') ||
    txt.includes('بيجام')
  ) {
    return 'summer';
  }
  if (
    txt.includes('ربيع') ||
    txt.includes('بليسيه') ||
    txt.includes('بليزر') ||
    txt.includes('حرير') ||
    txt.includes('قطن بيولوجي')
  ) {
    return 'spring';
  }
  return getCurrentAlgerianSeasonalSnapshot('auto').currentSeason;
}

export function isProductRecommendedForSeason(
  product: Product,
  snapshot: SeasonalCalibrationSnapshot
): boolean {
  const s = classifyProductSeason(product);
  if (s === snapshot.currentSeason) return true;
  if (snapshot.phase === 'late' && s === snapshot.upcomingSeason) return true;
  return false;
}

export function scoreProductForSeason(
  product: Product,
  snapshot: SeasonalCalibrationSnapshot
): number {
  const s = classifyProductSeason(product);
  if (snapshot.phase === 'late') {
    if (s === snapshot.upcomingSeason) return 100;
    if (s === snapshot.currentSeason) return 95;
  } else {
    if (s === snapshot.currentSeason) return 100;
    if (s === snapshot.upcomingSeason) return 65;
  }

  if (snapshot.currentSeason === 'autumn' || snapshot.currentSeason === 'winter') {
    if (s === 'spring') return 35;
    return 10;
  }
  if (snapshot.currentSeason === 'spring' || snapshot.currentSeason === 'summer') {
    if (s === 'autumn') return 35;
    return 10;
  }
  return 20;
}

export function matchesAudienceGroup(
  category: ClothingCategory,
  audience: AudienceGroupFilter
): boolean {
  if (audience === 'all') return true;
  if (audience === 'kids') return category === 'kids';
  return category === 'men' || category === 'women';
}

export function getAudienceBadgeLabel(category: ClothingCategory): string {
  return category === 'kids' ? 'الأولاد والأطفال' : 'الكبار (رجال/نساء)';
}

export interface DeviceSystemSeasonContext {
  deviceDateIso: string;
  deviceDateFormattedAr: string;
  deviceTimeFormatted: string;
  timezone: string;
  monthDayCode: string;
  detectedSeason: SeasonId;
  upcomingSeason: SeasonId;
  phase: SeasonPhase;
  daysUntilNextSeason: number;
  blueprint: SeasonalBlueprint;
  upcomingBlueprint: SeasonalBlueprint;
}

export function detectSeasonFromDeviceDate(nowDate: Date = new Date()): DeviceSystemSeasonContext {
  const snapshot = getCurrentAlgerianSeasonalSnapshot('auto', nowDate);
  let deviceDateFormattedAr = '';
  let deviceTimeFormatted = '';
  let timezone = 'UTC';
  try {
    deviceDateFormattedAr = new Intl.DateTimeFormat('ar-DZ', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(nowDate);
    deviceTimeFormatted = new Intl.DateTimeFormat('ar-DZ', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(nowDate);
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Algiers';
  } catch {
    deviceDateFormattedAr = nowDate.toISOString().slice(0, 10);
    deviceTimeFormatted = nowDate.toISOString().slice(11, 16);
  }
  const monthStr = String(nowDate.getMonth() + 1).padStart(2, '0');
  const dayStr = String(nowDate.getDate()).padStart(2, '0');

  return {
    deviceDateIso: nowDate.toISOString(),
    deviceDateFormattedAr,
    deviceTimeFormatted,
    timezone,
    monthDayCode: `${monthStr}-${dayStr}`,
    detectedSeason: snapshot.currentSeason,
    upcomingSeason: snapshot.upcomingSeason,
    phase: snapshot.phase,
    daysUntilNextSeason: snapshot.daysUntilNextSeason,
    blueprint: snapshot.blueprint,
    upcomingBlueprint: snapshot.upcomingBlueprint,
  };
}
