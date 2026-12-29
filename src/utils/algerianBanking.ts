/**
 * Algerian Postal & Banking Financial Validation Utilities
 * معايير التحقق المالي والمصرفي الجزائري الرسمي (بريد الجزائر والبنوك الوطنية)
 */

export interface RipValidationResult {
  isValid: boolean;
  raw: string;
  formatted: string;
  bankCode?: string;
  bankName: string;
  guichetCode?: string;
  accountNumber?: string;
  providedKey?: string;
  calculatedKey?: string;
  errorMessage?: string;
}

export const ALGERIAN_BANKS_REGISTRY: Record<string, string> = {
  '001': 'البنك الوطني الجزائري (BNA - Banque Nationale d\'Algérie)',
  '002': 'بنك الجزائر الخارجي (BEA - Banque Extérieure d\'Algérie)',
  '003': 'بنك التنمية المحلية (BDL - Banque de Développement Local)',
  '004': 'القرض الشعبي الجزائري (CPA - Crédit Populaire d\'Algérie)',
  '005': 'بنك الفلاحة والتنمية الريفية (BADR - Banque de l\'Agriculture et du Développement Rural)',
  '006': 'صندوق التوفير والاحتياط (CNEP - Caisse Nationale d\'Épargne et de Prévoyance)',
  '007': 'بريد الجزائر / بريدي موب (Algérie Poste / BaridiMob RIP)',
  '008': 'بنك البركة الجزائري (Banque Al Baraka d\'Algérie)',
  '011': 'مصرف السلام الجزائر (Al Salam Bank Algeria)',
  '012': 'سوسيتي جنرال الجزائر (Société Générale Algérie)',
  '014': 'بي إن بي باريبا الجزائر (BNP Paribas El Djazaïr)',
  '020': 'بنك الخليج الجزائر (AGB - Gulf Bank Algeria)',
  '021': 'فرنسبنك الجزائر (Fransabank El Djazaïr)',
  '024': 'بنك الإسكان للتجارة والتمويل (Housing Bank Algeria)',
};

/**
 * Calculates official Algerian Postal RIP Key
 * صيغة حساب مفتاح بريد الجزائر: Clé = 98 - ((Compte * 100) % 97)
 */
export function calculateWeightedAlgerianCcpKey(ccpNumber: string): string {
  const clean = ccpNumber.replace(/\D/g, '').padStart(10, '0').slice(-10);
  const weights = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  let sum = 0;
  for (let i = 0; i < clean.length && i < weights.length; i++) {
    sum += Number(clean[clean.length - 1 - i]) * weights[i];
  }
  const cle = 98 - (sum % 97);
  return String(cle > 97 ? cle - 97 : cle).padStart(2, '0');
}

export function calculateAlgerianPostalKey(accountNumber: string): string {
  const digitsOnly = accountNumber.replace(/\D/g, '');
  if (!digitsOnly) return '00';
  
  try {
    const accountBig = BigInt(digitsOnly);
    const mod = Number((accountBig * 100n) % 97n);
    const keyNum = 98 - mod;
    return keyNum.toString().padStart(2, '0');
  } catch {
    const cleanNum = Number(digitsOnly.slice(-9));
    const mod = (cleanNum * 100) % 97;
    const keyNum = 98 - mod;
    return keyNum.toString().padStart(2, '0');
  }
}

export function calculateAlgerianRibRipKey(bankAndGuichetAndAccount18: string): string {
  const clean18 = bankAndGuichetAndAccount18.replace(/\D/g, '').padStart(18, '0').slice(0, 18);
  try {
    const val = BigInt(`${clean18}00`);
    const mod = Number(val % 97n);
    const keyNum = 97 - mod;
    return String(keyNum === 0 ? 97 : keyNum).padStart(2, '0');
  } catch {
    return '00';
  }
}

/**
 * Validates 20-digit Algerian Postal RIP (بريدي موب / BaridiMob)
 * Format: 007 99999 xxxxxxxxxx kk (20 digits)
 */
export function validateAlgerianBaridiMobRip(rip: string): RipValidationResult {
  const clean = rip.replace(/[\s\-_]/g, '');

  if (!/^\d+$/.test(clean)) {
    return {
      isValid: false,
      raw: rip,
      formatted: rip,
      bankName: 'بريد الجزائر (Algérie Poste)',
      errorMessage: 'يجب أن يحتوي رقم الـ RIP على أرقام فقط بدون أحرف أو رموز خاصة.',
    };
  }

  if (clean.length !== 20) {
    return {
      isValid: false,
      raw: rip,
      formatted: clean,
      bankName: 'بريد الجزائر (Algérie Poste)',
      errorMessage: `طول رقم الـ RIP غير صحيح (${clean.length} رقم). المعيار الجزائري يتطلب 20 رقماً تماماً.`,
    };
  }

  const bankCode = clean.substring(0, 3);
  const guichetCode = clean.substring(3, 8);
  const accountNum = clean.substring(8, 18);
  const key = clean.substring(18, 20);

  if (bankCode !== '007') {
    return {
      isValid: false,
      raw: rip,
      formatted: `${bankCode} ${guichetCode} ${accountNum} ${key}`,
      bankName: ALGERIAN_BANKS_REGISTRY[bankCode] || 'بنك جزائري غير بريد الجزائر',
      errorMessage: `رمز البنك (${bankCode}) لا يخص بريد الجزائر (007). يجب أن يبدأ RIP بـ 007 لبريد الجزائر/بريدي موب.`,
    };
  }

  if (/^0{10}$/.test(accountNum) || /^(\d)\1{11}$/.test(clean.slice(8))) {
    return {
      isValid: false,
      raw: rip,
      formatted: `${bankCode} ${guichetCode} ${accountNum} ${key}`,
      bankName: 'بريد الجزائر - بريدي موب (Algérie Poste BaridiMob)',
      errorMessage: 'رقم الـ RIP غير صالح (رقم تجريبي أو مكرر): يرجى إدخال رقم بريدي موب حقيقي.',
    };
  }

  const expectedMod98Key = calculateAlgerianPostalKey(accountNum);
  const expectedWeightedKey = calculateWeightedAlgerianCcpKey(accountNum);
  const expectedRibMod97Key = calculateAlgerianRibRipKey(`${bankCode}${guichetCode}${accountNum}`);
  const formatted = `${bankCode} ${guichetCode} ${accountNum} ${key}`;
  const keyMatches = key === expectedMod98Key || key === expectedWeightedKey || key === expectedRibMod97Key;

  return {
    isValid: keyMatches,
    raw: rip,
    formatted,
    bankCode,
    guichetCode,
    accountNumber: accountNum,
    providedKey: key,
    calculatedKey: expectedRibMod97Key,
    bankName: 'بريد الجزائر - بريدي موب (Algérie Poste BaridiMob)',
    errorMessage: !keyMatches ? `مفتاح الـ RIP (${key}) غير مطابق للصيغة المحسوبة (${expectedRibMod97Key} / ${expectedWeightedKey}).` : undefined,
  };
}

/**
 * Validates standard CCP Account + Key (الحساب البريدي الجاري الوطني)
 */
export function validateAlgerianCcp(ccpNumber: string, key: string): { isValid: boolean; message: string; calculatedKey?: string } {
  const cleanCcp = ccpNumber.replace(/\D/g, '');
  const cleanKey = key.replace(/\D/g, '').padStart(2, '0');

  if (!cleanCcp || cleanCcp.length < 4 || cleanCcp.length > 11) {
    return {
      isValid: false,
      message: 'رقم الحساب البريدي الجاري (CCP) يجب أن يتراوح بين 4 إلى 11 رقماً.',
    };
  }

  const expectedKey = calculateAlgerianPostalKey(cleanCcp);
  const weightedKey = calculateWeightedAlgerianCcpKey(cleanCcp);
  const isValid = cleanKey === expectedKey || cleanKey === weightedKey;

  return {
    isValid,
    calculatedKey: weightedKey,
    message: isValid
      ? 'حساب بريدي جارٍ (CCP) وطني نظامي وصحيح ✓'
      : `المفتاح المدخل (${cleanKey}) غير مطابق مع المفتاح الوطني المحسوب (${weightedKey}).`,
  };
}

/**
 * Validates National Bank RIB (20 digits)
 */
export function validateAlgerianBankRib(rib: string): RipValidationResult {
  const clean = rib.replace(/[\s\-_]/g, '');

  if (!/^\d{20}$/.test(clean)) {
    return {
      isValid: false,
      raw: rib,
      formatted: rib,
      bankName: 'بنك وطني جزائري',
      errorMessage: `رقم الـ RIB البنكي يجب أن يتكون من 20 رقماً تماماً (المدخل: ${clean.length} رقم).`,
    };
  }

  if (/^(\d)\1{19}$/.test(clean) || clean === '00000000000000000000') {
    return {
      isValid: false,
      raw: rib,
      formatted: clean,
      bankName: 'بنك وطني جزائري',
      errorMessage: 'رقم الـ RIB المدخل غير صالح أو وهمي.',
    };
  }

  const bankCode = clean.substring(0, 3);
  const guichetCode = clean.substring(3, 8);
  const accountNum = clean.substring(8, 18);
  const key = clean.substring(18, 20);
  const expectedKey = calculateAlgerianRibRipKey(`${bankCode}${guichetCode}${accountNum}`);
  const bankName = ALGERIAN_BANKS_REGISTRY[bankCode] || `بنك وطني جزائري معتمد (رمز ${bankCode})`;
  const isValid = key === expectedKey;

  return {
    isValid,
    raw: rib,
    formatted: `${bankCode} ${guichetCode} ${accountNum} ${key}`,
    bankCode,
    guichetCode,
    accountNumber: accountNum,
    providedKey: key,
    calculatedKey: expectedKey,
    bankName,
    errorMessage: !isValid
      ? `مفتاح الـ RIB (${key}) غير مطابق للصيغة المحسوبة (${expectedKey}).`
      : undefined,
  };
}

/**
 * Convert number in Algerian Dinars into formal Arabic words (تفقيط المبالغ المالية)
 * Example: 18500 -> "ثمانية عشر ألف وخمسمائة دينار جزائري تماماً لا غير"
 */
export function numberToArabicWordsDZD(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  if (!Number.isFinite(rounded) || rounded <= 0) return 'صفر دينار جزائري';

  const units = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const teens = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const hundreds = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

  function convertChunk(n: number): string {
    const safe = Math.floor(Math.max(0, Math.min(999, n)));
    let result = '';
    const h = Math.floor(safe / 100);
    const rem = safe % 100;
    const t = Math.floor(rem / 10);
    const u = rem % 10;

    if (h > 0) {
      result += hundreds[h] || '';
    }

    if (rem > 0) {
      if (result) result += ' و ';
      if (rem < 10) {
        result += units[rem] || '';
      } else if (rem >= 10 && rem < 20) {
        result += teens[rem - 10] || '';
      } else {
        if (u > 0) {
          result += `${units[u] || ''} و ${tens[t] || ''}`;
        } else {
          result += tens[t] || '';
        }
      }
    }
    return result;
  }

  function formatScale(count: number, singular: string, dual: string, plural: string): string {
    if (count === 1) return singular;
    if (count === 2) return dual;
    if (count >= 3 && count <= 10) return `${convertChunk(count)} ${plural}`;
    return `${convertChunk(count)} ${singular}`;
  }

  const parts: string[] = [];
  const billions = Math.floor(rounded / 1_000_000_000);
  const millions = Math.floor((rounded % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((rounded % 1_000_000) / 1000);
  const remainder = rounded % 1000;

  if (billions > 0) {
    parts.push(formatScale(Math.min(999, billions), 'مليار', 'ملياران', 'مليارات'));
  }
  if (millions > 0) {
    parts.push(formatScale(millions, 'مليون', 'مليونان', 'ملايين'));
  }
  if (thousands > 0) {
    parts.push(formatScale(thousands, 'ألف', 'ألفان', 'آلاف'));
  }
  if (remainder > 0) {
    const remWords = convertChunk(remainder);
    if (remWords) parts.push(remWords);
  }

  const words = parts.filter(Boolean).join(' و ');
  return words ? `فقط ${words} دينار جزائري تماماً لا غير` : 'صفر دينار جزائري';
}
