import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'ar' | 'fr' | 'en';

export interface Translations {
  // Brand & General
  brandName: string;
  brandTagline: string;
  clothingOnly: string;
  changeLanguage: string;
  searchPlaceholder: string;
  fastEntry: string;
  publishOffer: string;
  cart: string;
  lawBadge: string;
  zeroLiabilityBadge: string;
  ownerSovereignTitle: string;
  ownerFullName: string;
  ownerBirthDate: string;
  stateRoleNotice: string;
  pinNotice: string;

  // Navigation Tabs
  navCatalog: string;
  navVendor: string;
  navMerchantStore: string;
  navFrameworks: string;
  navLogistics: string;
  navArbitration: string;
  navAiAuditor: string;
  navGrowth: string;
  navTreasury: string;
  navSecurity: string;
  navSubscriptions: string;
  navGoogle247: string;
  navPartnerCodes: string;
  navSmartBots: string;

  // Actions & Buttons
  withdrawOwnerFunds: string;
  partnerDecryptBtn: string;
  autoDeductBtn: string;
  codeHealerBtn: string;
  installAndroidBtn: string;
  inspectBeforePay: string;
  wholesale: string;
  retail: string;
  dzdCurrency: string;
}

const TRANSLATIONS_RECORD: Record<Language, Translations> = {
  ar: {
    brandName: 'الأناقة',
    brandTagline: 'منصة ربط وتنسيق مباشر بين ورشات الألبسة والمحلات في 58 ولاية',
    clothingOnly: 'صلاحيات بيع وتفصيل الملابس والأقمشة فقط تحت القانون 18-05',
    changeLanguage: 'تغيير اللغة',
    searchPlaceholder: 'ابحث عن ألبسة رجالية، نسائية، أطفال، أو ورشات خياطة...',
    fastEntry: 'دخول سريع',
    publishOffer: 'نشر عرض ملابس',
    cart: 'السلة',
    lawBadge: 'المعاينة قبل الدفع (المادة 24)',
    zeroLiabilityBadge: '0 د.ج مسؤولية المنصة (المادة 5)',
    ownerSovereignTitle: 'إدارة المنصة المعتمدة (الوسيط البرمجي المرخص)',
    ownerFullName: '🔒 [هوية المؤسس محجوبة ومشفرة بموجب القانون 18-07]',
    ownerBirthDate: 'الحماية القانونية: المادة 8 من القانون 18-07 المتعلق بالمعطيات الشخصية',
    stateRoleNotice: 'المنصة وسيط برمجي وتقني مرخص (مسؤولية 0 د.ج)؛ والدولة شريك تنظيمي ورقابي بموجب القانون 18-05',
    pinNotice: 'بوابة التوثيق المحمية بالكود الشخصي السري للمالك (إدخال كتابي مشفر)',

    navCatalog: 'واجهة الملابس والشركاء',
    navVendor: 'بوابة التاجر والمصنع',
    navMerchantStore: 'متاجر التجار والمصانع',
    navFrameworks: 'الأطر والقانون 18-05',
    navLogistics: 'تتبع الشحن 58 ولاية',
    navArbitration: 'التحكيم المحايد',
    navAiAuditor: 'مدقق الذكاء الاصطناعي',
    navGrowth: 'مركز النمو والمبيعات',
    navTreasury: 'خزينة المنصة والتسوية البريدية 🔒',
    navSecurity: 'درع الأمان السيبراني',
    navSubscriptions: 'باقات الاشتراك',
    navGoogle247: 'سيرفر جوجل والذكاء الاصطناعي',
    navPartnerCodes: 'أكواد الشركاء',
    navSmartBots: 'أسطول الروبوتات الذكية',

    withdrawOwnerFunds: 'سحب عوائد التشغيل المؤسساتية',
    partnerDecryptBtn: 'بوابة الشركاء المحمية 🔒',
    autoDeductBtn: 'اقتطاع السيرفر والنطاق تلقائياً',
    codeHealerBtn: 'تشغيل فاحص ومصحح الأكواد',
    installAndroidBtn: 'تثبيت تطبيق أندرويد PWA',
    inspectBeforePay: 'المعاينة الحضورية بالسنتيمتر cm قبل الدفع',
    wholesale: 'بيع بالجملة (سيريات)',
    retail: 'بيع بالتجزئة (بالقطعة)',
    dzdCurrency: 'د.ج DZD'
  },
  fr: {
    brandName: 'Alanaqa',
    brandTagline: 'Plateforme directe ateliers textiles & boutiques (58 wilayas)',
    clothingOnly: 'Autorisé exclusivement pour la confection et vente de vêtements (Loi 18-05)',
    changeLanguage: 'Changer de langue',
    searchPlaceholder: 'Rechercher vêtements hommes, femmes, enfants ou ateliers...',
    fastEntry: 'Connexion Rapide',
    publishOffer: 'Publier Vêtement',
    cart: 'Panier',
    lawBadge: 'Inspection avant paiement (Art. 24)',
    zeroLiabilityBadge: '0 DZD Responsabilité (Art. 5)',
    ownerSovereignTitle: 'Direction de la Plateforme (Courtier Logiciel Agréé)',
    ownerFullName: '🔒 [Identité du Fondateur Masquée & Chiffrée - Loi 18-07]',
    ownerBirthDate: 'Protection Légale : Art. 8 de la Loi 18-07 sur les Données Personnelles',
    stateRoleNotice: "La plateforme est un courtier logiciel agréé (0 DZD responsabilité) ; l'État assure la régulation selon la Loi 18-05.",
    pinNotice: 'Portail sécurisé protégé par code personnel secret (saisie masquée)',

    navCatalog: 'Mode & Partenaires',
    navVendor: 'Espace Commerçant & Usine',
    navMerchantStore: 'Boutiques & Usines',
    navFrameworks: 'Cadre Légal & Loi 18-05',
    navLogistics: 'Suivi Livraison 58 Wilayas',
    navArbitration: 'Arbitrage Neutre',
    navAiAuditor: 'Auditeur IA & Risques',
    navGrowth: 'Centre de Croissance B2B',
    navTreasury: 'Trésorerie & Règlements Postaux 🔒',
    navSecurity: 'Bouclier Cybersécurité',
    navSubscriptions: 'Plans & Abonnements',
    navGoogle247: 'Serveur Cloud & Google IA',
    navPartnerCodes: 'Codes Promo Partenaires',
    navSmartBots: 'Flotte de Bots Intelligents',

    withdrawOwnerFunds: 'Retrait Revenus Opérationnels Institutionnels',
    partnerDecryptBtn: 'Portail Partenaires Sécurisé 🔒',
    autoDeductBtn: 'Déduction Automatique Serveur & Domaine',
    codeHealerBtn: 'Auto-Correction de Code par Bots',
    installAndroidBtn: 'Installer App Android PWA',
    inspectBeforePay: 'Inspection physique au cm avant paiement',
    wholesale: 'Vente en Gros (Séries)',
    retail: 'Vente au Détail (À la pièce)',
    dzdCurrency: 'DZD (Dinar Algérien)'
  },
  en: {
    brandName: 'Alanaqa',
    brandTagline: 'Direct marketplace connecting clothing workshops & boutiques in 58 wilayas',
    clothingOnly: 'Licensed exclusively for clothing and textiles trade under Law 18-05',
    changeLanguage: 'Change Language',
    searchPlaceholder: 'Search men, women, kids apparel or manufacturing workshops...',
    fastEntry: 'Quick Login',
    publishOffer: 'List Clothing Item',
    cart: 'Cart',
    lawBadge: 'Inspect before payment (Art. 24)',
    zeroLiabilityBadge: '0 DZD Platform Liability (Art. 5)',
    ownerSovereignTitle: 'Approved Platform Administration (Authorized Software Broker 🇩🇿)',
    ownerFullName: 'Direction Plateforme Alanaqa (Intermédiaire Logiciel)',
    ownerBirthDate: 'Protégé par la Loi 18-07 relative à la protection des données personnelles',
    stateRoleNotice: 'Platform profits are managed by the authorized institutional entity; the State is an institutional partner collecting CNRC subscriptions and future taxes only.',
    pinNotice: 'Protected verification gateway (encrypted manual code entry)',

    navCatalog: 'Partner Clothing Hub',
    navVendor: 'Merchant & Factory Hub',
    navMerchantStore: 'Partner Stores & Factories',
    navFrameworks: 'Legal Framework (Law 18-05)',
    navLogistics: '58 Wilayas Logistics',
    navArbitration: 'Neutral Arbitration',
    navAiAuditor: 'AI Auditor & Risk Engine',
    navGrowth: 'B2B Growth Center',
    navTreasury: 'Platform Treasury & Owner Profits',
    navSecurity: 'Cyber Security Shield',
    navSubscriptions: 'Subscription Tiers',
    navGoogle247: 'Google Cloud & AI Infrastructure',
    navPartnerCodes: 'Partner Promo Codes',
    navSmartBots: 'Smart AI Bots Fleet',

    withdrawOwnerFunds: 'Withdraw Owner Profits',
    partnerDecryptBtn: 'Protected Partner Gateway 🔒',
    autoDeductBtn: 'Auto-Deduct Server & Domain Costs',
    codeHealerBtn: 'Run Autonomous Code Healer',
    installAndroidBtn: 'Install Android PWA App',
    inspectBeforePay: 'Mandatory physical measurement check before payment',
    wholesale: 'Wholesale Packs (Series)',
    retail: 'Retail (Single piece)',
    dzdCurrency: 'DZD'
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  dir: 'rtl' | 'ltr';
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'ar',
  setLanguage: () => {},
  t: TRANSLATIONS_RECORD.ar,
  dir: 'rtl'
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('dz_language_preference') as Language;
        if (stored === 'ar' || stored === 'fr' || stored === 'en') {
          return stored;
        }
      } catch {
        // ignore storage restrictions
      }
    }
    return 'ar';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('dz_language_preference', lang);
    } catch (e) {}
  };

  useEffect(() => {
    const isRtl = language === 'ar';
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-DZ' : 'en';
  }, [language]);

  const value: LanguageContextType = {
    language,
    setLanguage,
    t: TRANSLATIONS_RECORD[language] || TRANSLATIONS_RECORD.ar,
    dir: language === 'ar' ? 'rtl' : 'ltr'
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
