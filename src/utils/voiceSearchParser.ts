import { ALGERIAN_WILAYAS } from '../data/mockData';
import { ClothingCategory, Product, SaleType } from '../types';

export type VoiceGarmentTypeFilter =
  | 'all'
  | 'suits'
  | 'denim'
  | 'dresses'
  | 'traditional'
  | 'kids_sets'
  | 'sport_knit';

export type VoiceSeasonFilter = 'all' | 'winter' | 'spring' | 'summer' | 'autumn';

export interface ParsedVoiceSearchIntent {
  rawText: string;
  cleanedQuery: string;
  category: 'all' | ClothingCategory;
  wilaya: string; // 'all' or exact value from ALGERIAN_WILAYAS
  saleType: 'all' | SaleType;
  garmentType: VoiceGarmentTypeFilter;
  season: VoiceSeasonFilter;
  matchedLabelsAr: string[];
  prohibitedMatch?: string;
}

const PROHIBITED_QUERY_KEYWORDS = [
  'هاتف', 'تلفون', 'ايفون', 'سامسونج', 'لابتوب', 'كمبيوتر', 'سيارة', 'دراجة',
  'أدوية', 'دواء', 'مكملات', 'عطور', 'أغذية', 'سلاح', 'كحول', 'سجائر', 'تبغ', 'أثاث', 'عقار'
];

export function normalizeArabicText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip harakat
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Famous Algerian textile/wholesale hub aliases mapped to their official ALGERIAN_WILAYAS entry
const WILAYA_HUB_ALIASES: Array<{ keywords: string[]; wilaya: string }> = [
  { keywords: ['العلمه', 'علمه', 'سوق دبي'], wilaya: '19 - سطيف' },
  { keywords: ['عين فكرون', 'فكرون'], wilaya: '04 - أم البواقي' },
  { keywords: ['العاصمه', 'دزاير', 'الجزائر', 'القصبه', 'الحراش', 'باب الزوار', 'الشراقه'], wilaya: '16 - الجزائر العاصمة' },
  { keywords: ['المتيجه', 'بوفاريك', 'اولاد يعيش', 'البليده'], wilaya: '09 - البليدة' },
  { keywords: ['الباهيه', 'المدينه الجديده', 'وهران', 'سانيا'], wilaya: '31 - وهران' },
  { keywords: ['الجسور المعلقه', 'قسنطينه', 'الخروب'], wilaya: '25 - قسنطينة' },
  { keywords: ['تلمسان', 'مغنيه'], wilaya: '13 - تلمسان' },
  { keywords: ['عنابه', 'بونة'], wilaya: '23 - عنابة' },
  { keywords: ['باتنه', 'الاوراس', 'بريكة'], wilaya: '05 - باتنة' },
  { keywords: ['بجايه'], wilaya: '06 - بجاية' },
  { keywords: ['تيزي وزو', 'تيزي'], wilaya: '15 - تيزي وزو' },
  { keywords: ['بسكره', 'الزيبان'], wilaya: '07 - بسكرة' },
  { keywords: ['ورقله', 'حاسي مسعود'], wilaya: '30 - ورقلة' },
  { keywords: ['البرج', 'برج بوعريريج'], wilaya: '34 - برج بوعريريج' },
  { keywords: ['غردايه', 'ميزاب'], wilaya: '47 - غرداية' },
];

const FILLER_TOKENS = new Set([
  'اريد', 'ابحث', 'عن', 'اعرض', 'لي', 'من', 'فضلك', 'لو', 'سمحت', 'ممكن',
  'عندكم', 'كاين', 'حاب', 'نحوس', 'علي', 'على', 'في', 'ب', 'بولايه', 'ولايه', 'ولاد',
  'ملابس', 'البسه', 'سلعه', 'حوايج', 'بضاعه', 'البيع', 'شراء', 'تشكيله', 'قسم', 'فئه',
  'رجال', 'رجالي', 'رجاليه', 'نساء', 'نسائي', 'نسائيه', 'اطفال', 'اولاد', 'بنات', 'طفل', 'صغار',
  'جمله', 'تجزئه', 'بالجمله', 'بالتجزئه', 'قطعه', 'بالحزمه', 'حزمه', 'سيريا', 'سيريات', 'سيري', 'كرتون', 'كراتين',
  'فصل', 'موسم'
]);

export const QUERY_SYNONYM_MAP: Record<string, string[]> = {
  كاراكو: ['كراكو', 'كاراكو', 'تقليدي'],
  كراكو: ['كاراكو', 'كراكو', 'تقليدي'],
  اطقم: ['طقم', 'اطقم', 'طقما'],
  طقم: ['اطقم', 'طقم', 'طقما'],
  طقما: ['طقم', 'اطقم'],
  قطني: ['قطن', 'قطني', 'قطنيه'],
  قطنيه: ['قطن', 'قطني', 'قطنيه'],
  قطن: ['قطن', 'قطني', 'قطنيه'],
  صوفي: ['صوف', 'صوفي', 'صوفيه'],
  صوفيه: ['صوف', 'صوفي', 'صوفيه'],
  صوف: ['صوف', 'صوفي', 'صوفيه'],
  شتوي: ['شتاء', 'شتوي', 'شتويه'],
  شتويه: ['شتاء', 'شتوي', 'شتويه'],
  شتاء: ['شتاء', 'شتوي', 'شتويه'],
  صيفي: ['صيف', 'صيفي', 'صيفيه'],
  صيفيه: ['صيف', 'صيفي', 'صيفيه'],
  صيف: ['صيف', 'صيفي', 'صيفيه'],
  خريفي: ['خريف', 'خريفي', 'خريفيه'],
  خريفيه: ['خريف', 'خريفي', 'خريفيه'],
  ربيعي: ['ربيع', 'ربيعي', 'ربيعيه'],
  ربيعيه: ['ربيع', 'ربيعي', 'ربيعيه'],
  عبايات: ['عبايه', 'عبايات'],
  عبايه: ['عبايات', 'عبايه'],
  فساتين: ['فستان', 'فساتين'],
  فستان: ['فساتين', 'فستان'],
  بدلات: ['بدله', 'بدلات'],
  بدله: ['بدلات', 'بدله'],
  حجابات: ['حجاب', 'حجابات'],
  حجاب: ['حجاب', 'حجابات'],
  سراويل: ['سروال', 'سراويل'],
  سروال: ['سروال', 'سراويل'],
  معاطف: ['معطف', 'معاطف', 'فيست', 'جاكيت'],
  معطف: ['معطف', 'معاطف', 'فيست', 'جاكيت'],
  كنزات: ['كنزه', 'كنزات', 'تريكو', 'سويتر'],
  كنزه: ['كنزه', 'كنزات', 'تريكو', 'سويتر'],
  تريكو: ['تريكو', 'كنزه', 'كنزات', 'صوف'],
  قمصان: ['قميص', 'قمصان'],
  قميص: ['قميص', 'قمصان'],
  سترات: ['ستره', 'سترات', 'بليزر', 'جاكيت'],
  ستره: ['ستره', 'سترات', 'بليزر', 'جاكيت'],
  جينز: ['جينز', 'دينيم', 'دجين'],
  دينيم: ['جينز', 'دينيم'],
  رياضيه: ['رياضي', 'رياضيه', 'هودي', 'سويتر', 'جوغر'],
  رياضي: ['رياضي', 'رياضيه', 'هودي', 'سويتر', 'جوغر'],
  هودي: ['هودي', 'رياضيه', 'سويتر'],
  فليس: ['فليس', 'ميلتون', 'مبطن'],
  ميلتون: ['ميلتون', 'فليس', 'مبطن'],
  كتان: ['كتان', 'كتاني'],
  كريب: ['كريب', 'حرير'],
  قفطان: ['قفطان', 'تقليدي', 'كراكو'],
};

const WILAYA_NORMALIZED_INDEX = ALGERIAN_WILAYAS.map((w) => {
  const withoutCode = w.replace(/^\d+\s*-\s*/, '');
  const norm = normalizeArabicText(withoutCode);
  const normNoAl = norm.replace(/^ال/, '');
  return {
    wilaya: w,
    code: w.slice(0, 2),
    norm,
    normNoAl,
  };
});

function hasArabicWord(normText: string, words: string[]): boolean {
  const pattern = `(?:^|\\s)(?:${words.join('|')})(?=\\s|$)`;
  return new RegExp(pattern).test(normText);
}

function stripArabicAl(token: string): string {
  return token.replace(/^ال/, '');
}

export function getArabicTokenVariants(rawToken: string): string[] {
  const tk = normalizeArabicText(rawToken);
  if (!tk) return [];
  const tkNoAl = stripArabicAl(tk);
  return Array.from(
    new Set([
      tk,
      tkNoAl,
      ...(QUERY_SYNONYM_MAP[tk] || []),
      ...(QUERY_SYNONYM_MAP[tkNoAl] || []),
    ])
  ).filter((v) => v.length >= 2);
}

export function matchesArabicQueryWithSynonyms(haystackRaw: string, queryRaw: string): boolean {
  const normQuery = normalizeArabicText(queryRaw);
  if (!normQuery) return true;
  const queryTokens = normQuery.split(' ').filter((t) => t.length >= 2 && !FILLER_TOKENS.has(t));
  if (queryTokens.length === 0) return true;

  const haystackNorm = normalizeArabicText(haystackRaw);
  return queryTokens.every((tk) => {
    const variants = getArabicTokenVariants(tk);
    return variants.some((v) => haystackNorm.includes(v));
  });
}

export function parseVoiceSearchIntent(rawInput: string): ParsedVoiceSearchIntent {
  const rawText = (rawInput || '').trim();
  const norm = normalizeArabicText(rawText);

  if (!norm) {
    return {
      rawText,
      cleanedQuery: '',
      category: 'all',
      wilaya: 'all',
      saleType: 'all',
      garmentType: 'all',
      season: 'all',
      matchedLabelsAr: [],
    };
  }

  // 1. Law 18-05 clothing-only red-line check
  const prohibited = PROHIBITED_QUERY_KEYWORDS.find((kw) =>
    hasArabicWord(norm, [normalizeArabicText(kw)]) || norm.includes(normalizeArabicText(kw))
  );
  if (prohibited) {
    return {
      rawText,
      cleanedQuery: rawText,
      category: 'all',
      wilaya: 'all',
      saleType: 'all',
      garmentType: 'all',
      season: 'all',
      matchedLabelsAr: [],
      prohibitedMatch: prohibited,
    };
  }

  const matchedLabelsAr: string[] = [];

  // 2. Detect Category (Unicode-safe word boundary matching)
  let category: 'all' | ClothingCategory = 'all';
  if (hasArabicWord(norm, ['اطفال', 'طفل', 'اولاد', 'صغار', 'ولادي', 'بناتي', 'رضيع', 'مواليد', 'للاطفال', 'للاولاد', 'للبنات'])) {
    category = 'kids';
    matchedLabelsAr.push('الفئة: ملابس أطفال وأولاد');
  } else if (
    hasArabicWord(norm, [
      'نساء', 'نسائي', 'نسائيه', 'امراه', 'حريم', 'للمحجبات', 'للنساء',
      'عبايه', 'عبايات', 'عبايه', 'فستان', 'فساتين', 'كاراكو', 'كراكو', 'قفطان', 'جبه', 'حجاب', 'حجابات', 'خمار', 'محجبات', 'كارديغان'
    ])
  ) {
    category = 'women';
    matchedLabelsAr.push('الفئة: ملابس نسائية');
  } else if (hasArabicWord(norm, ['رجال', 'رجالي', 'رجاليه', 'شباب', 'شبابي', 'للرجال', 'كوستيم', 'قشابيه'])) {
    category = 'men';
    matchedLabelsAr.push('الفئة: ملابس رجالية');
  }

  // 3. Detect Garment Type
  let garmentType: VoiceGarmentTypeFilter = 'all';
  if (hasArabicWord(norm, ['كراكو', 'كاراكو', 'قفطان', 'تقليدي', 'تقليديه', 'تراث', 'جبه'])) {
    garmentType = 'traditional';
    matchedLabelsAr.push('الصنف: تقليدي وكاراكو');
  } else if (hasArabicWord(norm, ['جينز', 'دينيم', 'دجين'])) {
    garmentType = 'denim';
    matchedLabelsAr.push('الصنف: جينز ودينيم');
  } else if (hasArabicWord(norm, ['عبايه', 'عبايات', 'فستان', 'فساتين', 'حجاب', 'حجابات'])) {
    garmentType = 'dresses';
    matchedLabelsAr.push('الصنف: عبايات وفساتين');
  } else if (hasArabicWord(norm, ['بدله', 'بدلات', 'قميص', 'قمصان', 'ستره', 'سترات', 'بليزر', 'كوستيم'])) {
    if (!hasArabicWord(norm, ['رياضي', 'رياضيه'])) {
      garmentType = 'suits';
      matchedLabelsAr.push('الصنف: بدلات وقمصان');
    }
  }
  if (garmentType === 'all' && hasArabicWord(norm, ['رياضي', 'رياضيه', 'تريكو', 'هودي', 'سويتر', 'كنزه', 'كنزات', 'جوغر'])) {
    garmentType = 'sport_knit';
    matchedLabelsAr.push('الصنف: تريكو ورياضي');
  } else if (garmentType === 'all' && category === 'kids' && hasArabicWord(norm, ['طقم', 'اطقم'])) {
    garmentType = 'kids_sets';
    matchedLabelsAr.push('الصنف: أطقم أطفال');
  }

  // 4. Detect Season (clothing-only four seasons)
  let season: VoiceSeasonFilter = 'all';
  if (hasArabicWord(norm, ['شتاء', 'شتوي', 'شتويه', 'الشتاء', 'الشتوي', 'الشتويه'])) {
    season = 'winter';
    matchedLabelsAr.push('الموسم: الشتاء ❄️');
  } else if (hasArabicWord(norm, ['صيف', 'صيفي', 'صيفيه', 'الصيف', 'الصيفي', 'الصيفيه'])) {
    season = 'summer';
    matchedLabelsAr.push('الموسم: الصيف ☀️');
  } else if (hasArabicWord(norm, ['ربيع', 'ربيعي', 'ربيعيه', 'الربيع', 'الربيعي', 'الربيعيه'])) {
    season = 'spring';
    matchedLabelsAr.push('الموسم: الربيع 🌸');
  } else if (hasArabicWord(norm, ['خريف', 'خريفي', 'خريفيه', 'الخريف', 'الخريفي', 'الخريفيه'])) {
    season = 'autumn';
    matchedLabelsAr.push('الموسم: الخريف 🍂');
  }

  // 5. Detect Sale Type
  let saleType: 'all' | SaleType = 'all';
  if (hasArabicWord(norm, ['جمله', 'بالجمله', 'سيريا', 'سيريات', 'سيري', 'كرتون', 'كراتين', 'حزمه', 'بالحزمه', 'حزم', 'مصنع', 'ورشه'])) {
    saleType = 'wholesale';
    matchedLabelsAr.push('البيع: جملة (بالحزمة)');
  } else if (hasArabicWord(norm, ['تجزئه', 'بالتجزئه', 'قطعه', 'مفرد', 'شخصي'])) {
    saleType = 'retail';
    matchedLabelsAr.push('البيع: تجزئة');
  }

  // 6. Detect Wilaya (hub aliases first, then all 58 wilayas)
  let detectedWilaya = 'all';
  const matchedWilayaTokens: string[] = [];

  for (const hub of WILAYA_HUB_ALIASES) {
    const matchedKw = hub.keywords.find((kw) => {
      const kwNorm = normalizeArabicText(kw);
      return hasArabicWord(norm, [kwNorm]) || norm.includes(kwNorm);
    });
    if (matchedKw) {
      detectedWilaya = hub.wilaya;
      matchedWilayaTokens.push(...normalizeArabicText(matchedKw).split(' '));
      break;
    }
  }

  if (detectedWilaya === 'all') {
    for (const entry of WILAYA_NORMALIZED_INDEX) {
      if (
        hasArabicWord(norm, [entry.norm]) ||
        norm.includes(entry.norm) ||
        (entry.normNoAl.length >= 3 && hasArabicWord(norm, [entry.normNoAl]))
      ) {
        detectedWilaya = entry.wilaya;
        matchedWilayaTokens.push(...entry.norm.split(' '), entry.normNoAl);
        break;
      }
    }
  }

  if (detectedWilaya !== 'all') {
    matchedLabelsAr.push(`الولاية: ${detectedWilaya}`);
    const officialEntry = WILAYA_NORMALIZED_INDEX.find((w) => w.wilaya === detectedWilaya);
    if (officialEntry) {
      matchedWilayaTokens.push(...officialEntry.norm.split(' '), officialEntry.normNoAl);
    }
  }

  // 7. Extract Residual Product / Fabric Keywords (keeping item/fabric names, stripping category/season/wilaya fillers already mapped to filters)
  const wilayaTokenSet = new Set(matchedWilayaTokens);
  const seasonFilterTokens = new Set([
    'شتاء', 'شتوي', 'شتويه', 'الشتاء', 'الشتوي', 'الشتويه',
    'صيف', 'صيفي', 'صيفيه', 'الصيف', 'الصيفي', 'الصيفيه',
    'ربيع', 'ربيعي', 'ربيعيه', 'الربيع', 'الربيعي', 'الربيعيه',
    'خريف', 'خريفي', 'خريفيه', 'الخريف', 'الخريفي', 'الخريفيه',
  ]);
  const residualTokens = norm
    .split(' ')
    .filter((tok) => {
      if (tok.length < 2) return false;
      const tokNoAl = stripArabicAl(tok);
      if (FILLER_TOKENS.has(tok) || FILLER_TOKENS.has(tokNoAl)) return false;
      if (season !== 'all' && (seasonFilterTokens.has(tok) || seasonFilterTokens.has(tokNoAl))) return false;
      if (wilayaTokenSet.has(tok) || wilayaTokenSet.has(tokNoAl)) return false;
      if (['للاطفال', 'للاولاد', 'للبنات', 'للنساء', 'للرجال', 'ولادي', 'بناتي'].includes(tok)) return false;
      return true;
    });

  return {
    rawText,
    cleanedQuery: residualTokens.join(' '),
    category,
    wilaya: detectedWilaya,
    saleType,
    garmentType,
    season,
    matchedLabelsAr,
  };
}

export function matchesWilayaSelection(product: Product, selectedWilaya: string): boolean {
  if (!selectedWilaya || selectedWilaya === 'all') return true;
  const selNorm = normalizeArabicText(selectedWilaya.replace(/^\d+\s*-\s*/, ''));
  const selNoAl = selNorm.replace(/^ال/, '');
  const selCode = selectedWilaya.slice(0, 2);

  const originNorm = normalizeArabicText(`${product.originWilaya} ${product.originDistrict || ''}`);
  if (
    originNorm.includes(selNorm) ||
    (selNoAl.length >= 3 && originNorm.includes(selNoAl)) ||
    (/^\d{2}$/.test(selCode) && product.originWilaya.startsWith(selCode))
  ) {
    return true;
  }

  // Handle Algiers shorthand ("الجزائر") vs "16 - الجزائر العاصمة"
  if (selNorm.includes('الجزائر') && originNorm.includes('الجزائر')) {
    return true;
  }

  return false;
}

export function searchCatalogWithVoiceFilters(
  products: Product[],
  filters: {
    query: string;
    category: 'all' | ClothingCategory;
    wilaya: string;
    saleType: 'all' | SaleType;
  }
): Product[] {
  const normQuery = normalizeArabicText(filters.query);
  const queryTokens = normQuery
    .split(' ')
    .filter((t) => t.length >= 2 && !FILLER_TOKENS.has(t));

  return products
    .map((p) => {
      if (filters.category !== 'all' && p.category !== filters.category) return null;
      if (filters.saleType !== 'all' && p.saleType !== filters.saleType) return null;
      if (!matchesWilayaSelection(p, filters.wilaya)) return null;

      let score = 1;
      const nameNorm = normalizeArabicText(p.name);
      const haystack = normalizeArabicText(
        `${p.name} ${p.categoryLabel} ${p.fabric} ${p.vendorName} ${p.originWilaya} ${p.originDistrict || ''} ${p.description}`
      );

      if (queryTokens.length > 0) {
        let tokenMatches = 0;
        for (const tk of queryTokens) {
          const variants = getArabicTokenVariants(tk);

          const matchedInHaystack = variants.some((v) => haystack.includes(v));
          if (matchedInHaystack) {
            tokenMatches += 1;
            const matchedInName = variants.some((v) => nameNorm.includes(v));
            score += matchedInName ? 4 : 2;
          }
        }
        if (tokenMatches === 0) return null;
      }

      // Prioritize originWilaya exact match
      if (filters.wilaya !== 'all') {
        const originNorm = normalizeArabicText(p.originWilaya);
        const selNorm = normalizeArabicText(filters.wilaya.replace(/^\d+\s*-\s*/, ''));
        if (originNorm.includes(selNorm) || originNorm.includes(selNorm.replace(/^ال/, ''))) {
          score += 5;
        }
      }

      return { product: p, score };
    })
    .filter((item): item is { product: Product; score: number } => item !== null)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.product);
}
