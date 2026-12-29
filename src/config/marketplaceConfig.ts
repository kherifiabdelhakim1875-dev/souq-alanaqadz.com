export interface PlatformCommissionConfig {
  /** نسبة عمولة المنصة البرمجية لمبيعات التجزئة (%) — متغير ثابت قابل للتعديل من إعدادات الأدمن */
  retailCommissionPct: number;
  /** نسبة عمولة المنصة البرمجية لمبيعات الجملة (%) — متغير ثابت قابل للتعديل من إعدادات الأدمن */
  wholesaleCommissionPct: number;
  updatedAtIso: string;
}

export interface PlatformOwnerIdentityFields {
  ownerFullName: string;
  autoEntrepreneurCardNumber: string;
  nifNumber: string;
  phone: string;
  email: string;
  updatedAtIso: string;
}

export type LegalPageDocId = 'terms' | 'returns' | 'privacy';

export const COMMISSION_CONFIG_STORAGE_KEY = 'alanaqa_admin_commission_config_v1';
export const OWNER_IDENTITY_STORAGE_KEY = 'alanaqa_footer_owner_identity_v1';
export const COMMISSION_CONFIG_UPDATED_EVENT = 'dz_commission_config_updated';
export const OWNER_IDENTITY_UPDATED_EVENT = 'dz_owner_identity_updated';

/**
 * المتغير الثابت لنسبة العمولة البرمجية للمنصة (وسيط تقني فقط).
 * يمكن للأدمن تعديله مباشرة من هنا أو عبر لوحة إعدادات العمولة.
 */
export const DEFAULT_PLATFORM_COMMISSION_CONFIG: PlatformCommissionConfig = {
  retailCommissionPct: 3.0,
  wholesaleCommissionPct: 1.5,
  updatedAtIso: '2026-12-27T00:00:00.000Z',
};

/**
 * حقول بيانات صاحب المنصة المعروضة في التذييل السفلي (Footer).
 * تُترك كخانات مخصصة قابلة للتعبئة من طرف المالك دون إدراج أرقام هوية وهمية.
 */
export const DEFAULT_OWNER_IDENTITY_FIELDS: PlatformOwnerIdentityFields = {
  ownerFullName: '[يُستكمل اسم صاحب المنصة]',
  autoEntrepreneurCardNumber: '[رقم بطاقة المقاول الذاتي]',
  nifNumber: '[رقم التعريف الجبائي NIF]',
  phone: '[رقم الهاتف المهني]',
  email: '[البريد الإلكتروني الرسمي]',
  updatedAtIso: '2026-12-27T00:00:00.000Z',
};

function clampCommissionPct(val: unknown, fallback: number, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(max, Math.max(min, num)) * 10) / 10;
}

export function getActiveCommissionConfig(): PlatformCommissionConfig {
  if (typeof window === 'undefined') return DEFAULT_PLATFORM_COMMISSION_CONFIG;
  try {
    const raw = window.localStorage.getItem(COMMISSION_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_PLATFORM_COMMISSION_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PlatformCommissionConfig>;
    return {
      retailCommissionPct: clampCommissionPct(
        parsed.retailCommissionPct,
        DEFAULT_PLATFORM_COMMISSION_CONFIG.retailCommissionPct,
        0.5,
        10
      ),
      wholesaleCommissionPct: clampCommissionPct(
        parsed.wholesaleCommissionPct,
        DEFAULT_PLATFORM_COMMISSION_CONFIG.wholesaleCommissionPct,
        0.5,
        5
      ),
      updatedAtIso:
        typeof parsed.updatedAtIso === 'string'
          ? parsed.updatedAtIso
          : DEFAULT_PLATFORM_COMMISSION_CONFIG.updatedAtIso,
    };
  } catch {
    return DEFAULT_PLATFORM_COMMISSION_CONFIG;
  }
}

export function saveActiveCommissionConfig(
  next: Pick<PlatformCommissionConfig, 'retailCommissionPct' | 'wholesaleCommissionPct'>
): PlatformCommissionConfig {
  const sanitized: PlatformCommissionConfig = {
    retailCommissionPct: clampCommissionPct(
      next.retailCommissionPct,
      DEFAULT_PLATFORM_COMMISSION_CONFIG.retailCommissionPct,
      0.5,
      10
    ),
    wholesaleCommissionPct: clampCommissionPct(
      next.wholesaleCommissionPct,
      DEFAULT_PLATFORM_COMMISSION_CONFIG.wholesaleCommissionPct,
      0.5,
      5
    ),
    updatedAtIso: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COMMISSION_CONFIG_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(COMMISSION_CONFIG_UPDATED_EVENT, { detail: sanitized }));
  }
  return sanitized;
}

export function getActiveOwnerIdentity(): PlatformOwnerIdentityFields {
  if (typeof window === 'undefined') return DEFAULT_OWNER_IDENTITY_FIELDS;
  try {
    const raw = window.localStorage.getItem(OWNER_IDENTITY_STORAGE_KEY);
    if (!raw) return DEFAULT_OWNER_IDENTITY_FIELDS;
    const parsed = JSON.parse(raw) as Partial<PlatformOwnerIdentityFields>;
    return {
      ownerFullName: String(parsed.ownerFullName || DEFAULT_OWNER_IDENTITY_FIELDS.ownerFullName).slice(0, 100),
      autoEntrepreneurCardNumber: String(
        parsed.autoEntrepreneurCardNumber || DEFAULT_OWNER_IDENTITY_FIELDS.autoEntrepreneurCardNumber
      ).slice(0, 60),
      nifNumber: String(parsed.nifNumber || DEFAULT_OWNER_IDENTITY_FIELDS.nifNumber).slice(0, 60),
      phone: String(parsed.phone || DEFAULT_OWNER_IDENTITY_FIELDS.phone).slice(0, 40),
      email: String(parsed.email || DEFAULT_OWNER_IDENTITY_FIELDS.email).slice(0, 100),
      updatedAtIso:
        typeof parsed.updatedAtIso === 'string'
          ? parsed.updatedAtIso
          : DEFAULT_OWNER_IDENTITY_FIELDS.updatedAtIso,
    };
  } catch {
    return DEFAULT_OWNER_IDENTITY_FIELDS;
  }
}

export function saveActiveOwnerIdentity(
  fields: Omit<PlatformOwnerIdentityFields, 'updatedAtIso'>
): PlatformOwnerIdentityFields {
  const sanitized: PlatformOwnerIdentityFields = {
    ownerFullName: fields.ownerFullName.trim().slice(0, 100) || DEFAULT_OWNER_IDENTITY_FIELDS.ownerFullName,
    autoEntrepreneurCardNumber:
      fields.autoEntrepreneurCardNumber.trim().slice(0, 60) ||
      DEFAULT_OWNER_IDENTITY_FIELDS.autoEntrepreneurCardNumber,
    nifNumber: fields.nifNumber.trim().slice(0, 60) || DEFAULT_OWNER_IDENTITY_FIELDS.nifNumber,
    phone: fields.phone.trim().slice(0, 40) || DEFAULT_OWNER_IDENTITY_FIELDS.phone,
    email: fields.email.trim().slice(0, 100) || DEFAULT_OWNER_IDENTITY_FIELDS.email,
    updatedAtIso: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(OWNER_IDENTITY_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(OWNER_IDENTITY_UPDATED_EVENT, { detail: sanitized }));
  }
  return sanitized;
}

export function calculateCommissionBreakdown(priceDZD: number, commissionPct: number) {
  const cleanPrice = Number.isFinite(priceDZD) && priceDZD > 0 ? Math.round(priceDZD) : 0;
  const cleanPct = Math.max(0, Math.min(100, Number(commissionPct) || 0));
  const commissionAmountDZD = Math.round((cleanPrice * cleanPct) / 100);
  const netSellerPayoutDZD = Math.max(0, cleanPrice - commissionAmountDZD);
  return {
    grossPriceDZD: cleanPrice,
    commissionPct: cleanPct,
    commissionAmountDZD,
    netSellerPayoutDZD,
  };
}

export const PLATFORM_STATUS_DISCLAIMER_FULL =
  'إخلاء المسؤولية وتحديد صفة المنصة: تُقرّ وتوافق بصفتك مستخدماً (بائعاً أو مشترياً) على أن دور هذه المنصة يقتصر حصراً على توفير الفضاء الرقمي والوساطة البرمجية لربط الأطراف ببعضهم البعض مقابل رسوم اشتراك أو عمولة تقنية. المنصة ليست بائعاً، ولا وكيلاً تجارياً، ولا ضامناً لأي معاملة؛ كما لا تتدخل المنصة في تحصيل ثمن المبيعات أو شحن البضائع. وعليه، فإن البائع يتحمل وحده كامل المسؤولية القانونية والتجارية عن صحة المعلومات، جودة المنتجات، التسليم، وخدمات ما بعد البيع والاسترجاع، ولا تتحمل إدارة المنصة أي تبعات عن أي نزاع قد ينشأ بين البائع والمشتري.';

export const INTERMEDIARY_DISCLAIMER_TEXT =
  'إخلاء المسؤولية وتحديد صفة المنصة: دور هذه المنصة يقتصر حصراً على توفير الفضاء الرقمي والوساطة البرمجية لربط البائع والمشتري مقابل رسوم اشتراك أو عمولة تقنية. المنصة ليست بائعاً ولا وكيلاً تجارياً ولا ضامناً لأي معاملة، ولا تتدخل في تحصيل ثمن المبيعات أو شحن البضائع؛ ويتحمل البائع وحده كامل المسؤولية القانونية والتجارية عن صحة المعلومات، جودة المنتجات، التسليم، وخدمات ما بعد البيع والاسترجاع، دون أي تبعات على إدارة المنصة عن أي نزاع.';

export const MANDATORY_TERMS_CHECKBOX_LABEL = 'أوافق على شروط الاستخدام وسياسة الخصوصية';

export interface LegalPageSection {
  headingAr: string;
  bodyAr: string;
}

export interface LegalPageDocument {
  id: LegalPageDocId;
  titleAr: string;
  subtitleAr: string;
  legalRefAr: string;
  sections: LegalPageSection[];
}

export const LEGAL_PAGE_DOCUMENTS: Record<LegalPageDocId, LegalPageDocument> = {
  terms: {
    id: 'terms',
    titleAr: 'شروط الاستخدام',
    subtitleAr: 'الإطار القانوني والتقني لاستخدام منصة الأناقة كوسيط برمجي للربط بين بائعي الملابس والمشترين في الجزائر.',
    legalRefAr: 'القانون الجزائري 18-05 المتعلق بالتجارة الإلكترونية',
    sections: [
      {
        headingAr: '1. إخلاء المسؤولية وتحديد صفة المنصة',
        bodyAr:
          'تُقرّ وتوافق بصفتك مستخدماً (بائعاً أو مشترياً) على أن دور هذه المنصة يقتصر حصراً على توفير الفضاء الرقمي والوساطة البرمجية لربط الأطراف ببعضهم البعض مقابل رسوم اشتراك أو عمولة تقنية. المنصة ليست بائعاً، ولا وكيلاً تجارياً، ولا ضامناً لأي معاملة؛ كما لا تتدخل المنصة في تحصيل ثمن المبيعات أو شحن البضائع.',
      },
      {
        headingAr: '2. حدود المسؤولية القانونية والتجارية',
        bodyAr:
          'يتحمل البائع وحده كامل المسؤولية القانونية والتجارية عن صحة المعلومات، جودة المنتجات، مطابقة المقاسات بالسنتيمتر (cm)، صحة الأسعار بالدينار الجزائري (DZD)، التسليم، وخدمات ما بعد البيع والاسترجاع. ولا تتحمل إدارة المنصة أي تبعات عن أي نزاع قد ينشأ بين البائع والمشتري.',
      },
      {
        headingAr: '3. نطاق التداول المسموح به',
        bodyAr:
          'يُحصر النشر والتداول داخل المنصة في قطاع الملابس والأنسجة الجاهزة والتفصيل (رجالي، نسائي، أطفال) بالتجزئة أو الجملة، ويُمنع عرض أي سلع غير مشروعة أو مخالفة للقانون الجزائري 18-05.',
      },
      {
        headingAr: '4. آلية احتساب رسوم الاشتراك والعمولة التقنية',
        bodyAr:
          'تتقاضى المنصة رسوم اشتراك أو عمولة تقنية مقابل توفير الفضاء الرقمي والوساطة البرمجية وفق النسبة المعلنة والمحددة في إعدادات المنصة (افتراضياً: 3% لمبيعات التجزئة و1.5% لمبيعات الجملة). يُعرض صافي ربح البائع وقيمة العمولة تلقائياً عند إضافة كل منتج قبل نشره، ولا تتدخل المنصة في تحصيل ثمن المبيعات أو شحن البضائع.',
      },
      {
        headingAr: '5. التزامات المستخدم والموافقة المسبقة',
        bodyAr:
          'يُشترط قبل تأكيد أي طلب أو إدراج أي سلعة تأشير خانة الموافقة الصريحة على شروط الاستخدام وسياسة الخصوصية وإخلاء المسؤولية، مع إدخال بيانات صحيحة (الاسم، رقم الهاتف الجزائري، والولاية) لتسهيل الربط والتنسيق المباشر بين البائع والمشتري.',
      },
    ],
  },
  returns: {
    id: 'returns',
    titleAr: 'سياسة الاستبدال والاسترجاع',
    subtitleAr: 'توضيح المسؤوليات المباشرة بين المشتري والبائع في عمليات المعاينة والاستبدال وإرجاع الملابس.',
    legalRefAr: 'المادة 24 من القانون 18-05 وحقوق المستهلك (القانون 09-03)',
    sections: [
      {
        headingAr: '1. البائع وحده هو المسؤول المباشر عن خدمات ما بعد البيع والاسترجاع',
        bodyAr:
          'نظراً لكون المنصة ليست بائعاً ولا وكيلاً تجارياً ولا ضامناً لأي معاملة ولا تتدخل في تحصيل ثمن المبيعات أو شحن البضائع، فإن البائع يتحمل وحده كامل المسؤولية القانونية والتجارية عن صحة المعلومات، جودة المنتجات، التسليم، وخدمات ما بعد البيع والاستبدال والاسترجاع، ولا تتحمل إدارة المنصة أي تبعات عن أي نزاع قد ينشأ بين البائع والمشتري.',
      },
      {
        headingAr: '2. حق المعاينة عند الاستلام',
        bodyAr:
          'يُشجع المشتري على معاينة قطعة الملابس ومقاسها ولونها وحالة القماش حضورياً أمام عون التوصيل قبل استلام الطرد ودفع ثمنه. في حال وجود فرق واضح أو عيب ظاهر، يحق للمشتري رفض الاستلام والتنسيق مباشرة مع البائع.',
      },
      {
        headingAr: '3. شروط قبول طلب الاستبدال أو الاسترجاع',
        bodyAr:
          'تخضع طلبات الاستبدال أو الإرجاع بعد الاستلام لسياسة كل تاجر، وتشترط عادةً: أن تكون القطعة بحالتها الأصلية وغير مستعملة أو مغسولة، محتفظة ببطاقة التعريف والتغليف الأصلي، مع تقديم إثبات الطلب أو التواصل المباشر مع البائع عبر رقم الهاتف أو الواتساب الظاهر في صفحة المنتج والمتجر.',
      },
      {
        headingAr: '4. مصاريف إعادة الشحن',
        bodyAr:
          'يتحمل البائع مصاريف إعادة الشحن إذا كان سبب الإرجاع خطأ في المقاس أو اللون المرسل أو عيباً في التصنيع. أما إذا كان التغيير بناءً على رغبة المشتري الشخصية بعد مطابقة المواصفات، فتُحدد تكاليف التوصيل بالتنسيق المباشر بين المشتري والبائع.',
      },
    ],
  },
  privacy: {
    id: 'privacy',
    titleAr: 'سياسة الخصوصية',
    subtitleAr: 'التزام المنصة بحماية المعطيات الشخصية للمشترين والتجار وفق التشريع الجزائري.',
    legalRefAr: 'القانون الجزائري 18-07 المتعلق بحماية الأشخاص الطبيعيين في مجال معالجة المعطيات ذات الطابع الشخصي',
    sections: [
      {
        headingAr: '1. المعطيات التي تجمعها المنصة',
        bodyAr:
          'تجمع المنصة الحد الأدنى من البيانات اللازمة لتقديم خدمة الربط التقني، وتشمل بالنسبة للمشتري: الاسم، رقم الهاتف الجزائري، الولاية، وعنوان التسليم؛ وبالنسبة للبائع: اسم المتجر، الولاية، بيانات التواصل التجاري، ومواصفات منتجات الملابس المنشورة.',
      },
      {
        headingAr: '2. غرض استخدام البيانات',
        bodyAr:
          'تُستخدم البيانات حصراً لتمرير طلبات الشراء من المشتري إلى البائع المعني، تسهيل تنسيق التوصيل، تحسين جودة البحث داخل المنصة، وضمان الامتثال للقوانين الجزائرية السارية. لا تقوم المنصة ببيع بيانات الزبائن أو تأجيرها لأي جهة خارجية.',
      },
      {
        headingAr: '3. مشاركة البيانات عند الضرورة التقنية فقط',
        bodyAr:
          'تُشارك بيانات توصيل الطلب فقط مع البائع المباشر للسلعة التي اختارها المشتري ومع شركة الشحن المتكفلة بتوصيل الطرد، وذلك بقدر ما تقتضيه عملية التسليم والتواصل.',
      },
      {
        headingAr: '4. حماية المعطيات وحقوق المستخدم',
        bodyAr:
          'تعتمد المنصة إجراءات تقنية وتنظيمية لحجب البيانات الحساسة وحماية السجلات من الوصول غير المصرح به. يحق لكل مستخدم (مشتري أو بائع) طلب الاطلاع على بياناته الشخصية أو تصحيحها أو حذفها عبر التواصل المباشر مع صاحب المنصة باستخدام بيانات الاتصال الموضحة في التذييل السفلي.',
      },
    ],
  },
};
