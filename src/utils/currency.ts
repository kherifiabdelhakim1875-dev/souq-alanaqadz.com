// Central Currency Utility strictly conforming to Algerian Monetary Ordinance 03-11 and Law 18-05 (Article 10)

export type AllowedCurrency = 'DZD';

export interface CurrencyConfig {
  code: AllowedCurrency;
  symbol: string;
  nameArabic: string;
  exchangeRateToDZD: number;
  legalStatusInAlgeria: string;
  badge: string;
}

export const ALLOWED_CURRENCIES: Record<AllowedCurrency, CurrencyConfig> = {
  DZD: {
    code: 'DZD',
    symbol: 'د.ج',
    nameArabic: 'الدينار الجزائري',
    exchangeRateToDZD: 1,
    legalStatusInAlgeria: 'العملة الوطنية الرسمية والسيادية الوحيدة الإلزامية للفوترة والمعاملات التجارية داخل التراب الجزائري بموجب الأمر 03-11 والقانون 18-05 (شامل الرسوم TTC)',
    badge: 'العملة الوطنية والسيادية الوحيدة 🇩🇿'
  }
};

/**
 * Format a DZD price strictly according to Algerian currency regulations
 */
export function formatCurrencyPrice(amountDZD: number, _currency: AllowedCurrency = 'DZD') {
  const safeAmount = typeof amountDZD === 'number' && !isNaN(amountDZD) ? amountDZD : 0;
  return {
    formatted: `${safeAmount.toLocaleString('ar-DZ')} د.ج`,
    rawAmount: safeAmount,
    symbol: 'د.ج',
    dzdReference: null,
    fullLabel: `${safeAmount.toLocaleString('ar-DZ')} د.ج (TTC)`
  };
}
