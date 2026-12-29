/**
 * ضوابط واشتراطات حصر صلاحيات البيع على الملابس والأنسجة فقط
 * بموجب القانون الجزائري رقم 18-05 المتعلق بالتجارة الإلكترونية
 * والمرسوم التنفيذي المحدد لمدونة النشاطات الاقتصادية الخاضعة للتسجيل في السجل التجاري (CNRC)
 */

import { StrictClothingAuthorization } from '../types';

export const OFFICIAL_ALGERIAN_TEXTILE_CNRC_CODES = [
  { code: '501.101', label: 'تجارة الأقمشة والمنسوجات بالتجزئة' },
  { code: '501.102', label: 'تجارة الملابس الجاهزة والأزياء بالتجزئة' },
  { code: '501.103', label: 'تجارة ملابس وأطقم الأطفال والرضع بالتجزئة' },
  { code: '301.101', label: 'تجارة الأقمشة والألياف النسيجية بالجملة' },
  { code: '301.102', label: 'تجارة الملابس الجاهزة والبدلات بالجملة' },
  { code: '601.201', label: 'حرفة الخياطة التقليدية وتفصيل الأزياء واللباس الجزائري (غرفة الصناعة التقليدية)' },
  { code: 'ANA-TEX-01', label: 'المقاول الذاتي في تصميم وصناعة الألبسة والمنسوجات' }
];

// الكلمات المحظورة منعاً باتاً لمنع بيع أي منتجات خارج دائرة الملابس والأقمشة
export const BANNED_NON_CLOTHING_KEYWORDS = [
  // الإلكترونيات والهواتف
  'هاتف', 'هواتف', 'ايفون', 'آيفون', 'سامسونغ', 'سامسونج', 'شاومي', 'لابتوب', 'كمبيوتر', 
  'شاحن', 'سماعات', 'بلايستيشن', 'تلفاز', 'ايباد', 'تابلت', 'كاميرا', 'كاميرات', 'شاشة', 
  'مودم', 'سيرفر', 'بطارية هاتف',
  // التجميل والمكملات والأدوية
  'مكياج', 'كوزميتيك', 'ميك اب', 'أدوية', 'دواء', 'مرهم', 'مكمل غذائي', 'تنحيف', 
  'تبييض البشرة', 'فيتامينات', 'حقن', 'عقاقير',
  // السيارات وقطع الغيار
  'سيارة', 'سيارات', 'قطع غيار', 'دراجة', 'محرك سيارة', 'محرك سيارات', 'محرك دراجة', 'عجلات', 'بيدون زيت', 'فرامل',
  // العقارات والأثاث
  'شقة', 'شقق', 'فيلا', 'كراء', 'عقار', 'ثلاجة', 'غسالة', 'كويزينيار', 'طاولة صالون', 
  'غرفة نوم خشب', 'خزانة حائط',
  // الأغذية والمطاعم
  'عسل', 'توابل', 'أكل', 'مطعم', 'بيتزا', 'شوكولا', 'حلويات', 'لحم', 'دجاج', 'فواكه'
];

export interface ClothingValidationResult {
  isValid: boolean;
  detectedBannedKeyword?: string;
  reason: string;
  statutoryLawCitation: string;
  cnrcClassification: string;
}

/**
 * فحص صارم ومحكم لمطابقة المنتج لصلاحيات بيع الملابس والأنسجة فقط
 */
export function validateClothingOnlyProduct(
  name: string,
  description: string = '',
  fabric: string = ''
): ClothingValidationResult {
  const combinedText = `${name} ${description} ${fabric}`.toLowerCase();

  for (const banned of BANNED_NON_CLOTHING_KEYWORDS) {
    const kw = banned.toLowerCase().trim();
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isArabic = /[\u0600-\u06FF]/.test(kw);
    const matched =
      kw.includes(' ') || kw.length >= 6
        ? combinedText.includes(kw)
        : new RegExp(
            isArabic
              ? `(?:^|[\\s،.:\\-/"'()«»!؟])(?:ال)?${escaped}(?=$|[\\s،.:\\-/"'()«»!؟])`
              : `(?:^|[^a-z0-9_])${escaped}(?=$|[^a-z0-9_])`,
            'i'
          ).test(combinedText);
    if (matched) {
      return {
        isValid: false,
        detectedBannedKeyword: banned,
        reason: `تم رصد كلمة محظورة (${banned}). صلاحيات البيع على المنصة مخصصة حصرياً لقطاع الملابس والأقمشة الجاهزة.`,
        statutoryLawCitation: 'القانون 18-05 المادة 3 والمادة 5 ومدونة النشاطات التجارية CNRC: يُمنع عرض أي سلع غير مرخص بها في هذا الفضاء النسيجي المتخصص.',
        cnrcClassification: 'نشاط غير مطابق لمدونة الألبسة'
      };
    }
  }

  return {
    isValid: true,
    reason: 'المنتج يندرج حصرياً وبدقة ضمن قطاع الملابس والأنسجة المرخص بها قانوناً.',
    statutoryLawCitation: 'القانون الجزائري رقم 18-05 المتعلق بالتجارة الإلكترونية والقانون 09-03 لقمع الغش (معايرة السنتيمتر cm الإلزامية).',
    cnrcClassification: 'كود CNRC 501.102 / 301.102 (ملابس وأنسجة معتمدة)'
  };
}

/**
 * توليد شهادة الصلاحيات القانونية لبيع الملابس
 */
export function getMerchantClothingAuthorization(
  legalType: 'commercial_register' | 'artisan_card' | 'auto_entrepreneur',
  regNumber: string
): StrictClothingAuthorization {
  let cnrcCode = '501.102';
  let branch = 'تجارة وتفصيل الملابس الجاهزة والأقمشة';

  if (legalType === 'artisan_card') {
    cnrcCode = '601.201';
    branch = 'غرفة الصناعة التقليدية والحرف - فرع الخياطة والنسيج التقليدي';
  } else if (legalType === 'auto_entrepreneur') {
    cnrcCode = 'ANA-TEX-01';
    branch = 'الوكالة الوطنية للمقاول الذاتي - نشاط تصميم وتفصيل الألبسة';
  }

  return {
    isAuthorizedClothingOnly: true,
    activityCodeCNRC: `${cnrcCode} - ${branch}`,
    artisanCardBranch: branch,
    nonClothingProhibitionPledge: true,
    statutoryReference: 'القانون الجزائري رقم 18-05 (التجارة الإلكترونية) والمرسوم التنفيذي المنظم للنشاطات التجارية',
    authorizationBadge: 'صلاحيات معتمدة: بيع ملابس وأنسجة فقط 🧵 (0 د.ج مسؤولية على المنصة)'
  };
}

export const CLOTHING_DOMAIN_INDICATORS = [
  'ملابس', 'لباس', 'ألبسة', 'قميص', 'أقمصة', 'بدلة', 'بليزر', 'جينز', 'دينيم',
  'عباية', 'عبايات', 'فستان', 'فساتين', 'كاراكو', 'قفطان', 'كريب', 'قطن', 'صوف',
  'تريكو', 'هودي', 'سيري', 'سيريا', 'سيريات', 'بنطلون', 'سروال', 'حجاب', 'خمار',
  'طقم', 'أطقم', 'بيجامة', 'معطف', 'جاكيت', 'سترة', 'قماش', 'أقمشة', 'نسيج',
  'منسوجات', 'خياطة', 'تفصيل', 'ورشة', 'مقاس', 'مقاسات', 'سم', 'cm', 'gsm',
  'قطيفة', 'مخمل', 'كتان', 'فسكوز', 'حرير', 'بولو', 'تيشيرت', 'جملة', 'تجزئة',
  'أطفال', 'رجالي', 'نسائي'
];

export function validateMerchantClothingPostWriting(
  title: string,
  content: string,
  fabric: string = ''
): ClothingValidationResult {
  const baseCheck = validateClothingOnlyProduct(title, content, fabric);
  if (!baseCheck.isValid) {
    return baseCheck;
  }

  const combined = `${title} ${content} ${fabric}`.trim().toLowerCase();
  if (combined.length >= 12) {
    const hasClothingContext = CLOTHING_DOMAIN_INDICATORS.some((term) =>
      combined.includes(term.toLowerCase())
    );
    if (!hasClothingContext) {
      return {
        isValid: false,
        reason:
          'يُشترط بموجب قانون المنصة (المادة 18-05) أن يخص كل ما يُكتب ويُنشر تجارة الملابس والأنسجة ومواصفات القماش والمقاسات فقط.',
        statutoryLawCitation:
          'قانون المنصة الداخلي والقانون 18-05: فضاء الكتابة والنشر مخصص حصرياً لتجارة الملابس فقط.',
        cnrcClassification: 'محتوى غير محدد ضمن قطاع الملابس والأنسجة',
      };
    }
  }

  return baseCheck;
}

