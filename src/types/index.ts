export type ClothingCategory = 'men' | 'women' | 'kids';
export type SaleType = 'retail' | 'wholesale';

export interface CmDimensionsGuide {
  chestCm?: string;
  waistCm?: string;
  lengthCm?: string;
  shoulderCm?: string;
}

export interface FiberComponent {
  name: string;
  percentage: number;
  color?: string;
  type: 'natural' | 'synthetic' | 'elastic';
}

export interface FabricQualitySpecs {
  gsmDensity: number; // غرام لكل متر مربع (GSM)
  cottonGrade?: string; // نوع القطن أو الخامة المعتمدة
  fiberComposition: FiberComponent[]; // نسب الألياف الموثقة
  weaveType: string; // نوع الحياكة والنسج
  breathabilityScore: number; // 1-10 نفاذية الهواء
  durabilityScore: number; // 1-10 متانة الشد
  shrinkageResistance: number; // نسبة مقاومة الانكماش المئوية e.g. 98%
  colorFastnessRating: number; // 1-5 ثبات الصباغة
  yarnCount?: string; // نمرة الخيط e.g. "30s/1 Combed" أو "60s/2 Egyptian"
  touchSoftness: 'ناعم جداً كالحرير' | 'مخملي مريح' | 'متماسك كلاسيكي' | 'خفيف ومنعش صيفي' | 'ثقيل دافئ';
  recommendedSeason: 'صيفي بارد' | 'شتوي دافئ' | 'خريفي حرفي' | 'ربيعي' | 'خريفي / ربيعي' | 'كافة الفصول (4 مواسم)';
  certificationSeal?: string; // اعتماد الجودة e.g. "شهادة مطابقة المعهد الجزائري للتقييس IANOR / OEKO-TEX"
  washingCareGuide: string[]; // تعليمات العناية بالغسيل
}

export interface MerchantSocialLinks {
  facebook?: string; // رابط صفحة الفيسبوك
  instagram?: string; // رابط متجر إنستغرام
  tiktok?: string; // رابط تيك توك / ورشة الخياطة
  telegram?: string; // قناة تيليغرام للسلع
  viber?: string; // رقم الفايبر
  website?: string;
}

export interface StrictClothingAuthorization {
  isAuthorizedClothingOnly: boolean;
  activityCodeCNRC: string; // e.g. "501.101 تجارة الألبسة والأقمشة بالتجزئة والجملة"
  artisanCardBranch?: string; // e.g. "حرفة الخياطة وصناعة الألبسة والنسيج"
  nonClothingProhibitionPledge: boolean; // إقرار حظر بيع أي منتجات غير ألبسة
  statutoryReference: string; // "القانون 18-05 والمرسوم التنفيذي ومدونة النشاطات التجارية"
  authorizationBadge: string; // "صلاحية معتمدة: بيع ملابس وأنسجة فقط"
}

export interface MerchantProfile {
  id: string;
  storeName: string;
  ownerName: string;
  phone: string; // e.g. "0550 12 34 56"
  whatsappPhone: string; // e.g. "213550123456"
  wilaya: string;
  address: string;
  legalType: 'commercial_register' | 'artisan_card' | 'auto_entrepreneur';
  legalRegistrationNumber: string; // رقم السجل التجاري أو بطاقة الحرفي أو بطاقة المقاول الذاتي
  taxNif?: string; // التعريف الجبائي
  bio: string;
  bannerImage?: string;
  avatarImage?: string;
  establishedYear: number;
  reputationScore: number; // 0 to 100
  averageRating: number;
  totalReviewsCount: number;
  completedOrdersCount: number;
  cmComplianceRate: number; // e.g. 99.8%
  verifiedAlgerianLaw: boolean; // القانون 18-05 المتعلق بالتجارة الإلكترونية
  specialties: string[];
  socialLinks?: MerchantSocialLinks; // مواقع التواصل المباشر مع المشترين
  clothingAuthorization?: StrictClothingAuthorization; // صلاحيات بيع الملابس حصراً
  themeColor?: 'titanium' | 'emerald' | 'navy' | 'black' | 'amber';
  customSlogan?: string;
  baridiMobRip?: string;
  deliveryCompanies?: string[]; // شركات التوصيل المعتمدة لدى التاجر
  statutoryCompliance?: StatutoryComplianceData; // توثيق الامتثال القانوني والربط البريدي
}

export interface StatutoryComplianceData {
  ccpNumber: string; // رقم الحساب البريدي الجاري (e.g. "0012345678")
  ccpKey: string; // المفتاح (Clé CCP e.g. "89")
  ripNumber: string; // رقم الهوية البريدية الكامل (e.g. "00799999001234567889")
  accountHolderName: string; // اسم صاحب الحساب المطابق للسجل أو بطاقة الحرفي
  isCcpVerified: boolean;
  aiCharterSigned: boolean; // التوقيع الإلكتروني لميثاق الامتثال بالذكاء الاصطناعي
  signatureHash: string; // بصمة التوقيع الرقمي المشفرة SHA-256
  signatureDataUrl?: string; // صورة التوقيع باليد إن وجدت
  signedTimestamp: string; // الطابع الزمني للتوثيق
  dzbuildProtocolId: string; // معرف بروتوكول DZBuild المعتمد
  dzbuildApiKey: string; // مفتاح الربط البرمجي المشفر
  law1805Agreed: boolean; // الإقرار بالقانون 18-05
  returnPolicyAgreed: boolean; // كفالة حق المعاينة بالـ cm والاسترجاع
  exclusiveClothingAgreed: boolean; // التعهد الحصري بالملابس فقط
  zeroLiabilityAgreed: boolean; // الإقرار بصفة المنصة كوسيط برمجي (مسؤولية 0.00 د.ج)
  complianceCertificateNumber: string; // رقم شهادة الامتثال الرسمية (e.g. "DZ-STAT-2026-8812")
  algeriePosteQueryId?: string; // معرف استعلام محاكي بريد الجزائر
  postalCenterName?: string; // المركز البريدي المرجعي
  ccpAccountStatus?: 'active_commercial' | 'active_artisan' | 'verified_simulator';
  encryptedCertificateToken?: string; // الرمز المشفر AES-256-GCM للشهادة الرقمية
  certificateHmacSignature?: string; // التوقيع التشفيري HMAC-SHA256
  certificateFingerprint?: string; // البصمة الرقمية للشهادة
  encryptionAlgorithm?: string; // خوارزمية التشفير المستخدمة
  certificateIssuedAt?: string; // تاريخ إصدار الشهادة المشفرة
  certificateExpiresAt?: string; // تاريخ انتهاء الصلاحية القانونية
}

export interface SpecialtyMatchItem {
  id: string;
  name: string;
  keywords: string[];
  icon: string;
  primaryVendorId: string;
  supportingVendorIds: string[];
  description: string;
  estimatedPriceRangeDZD: string;
  fabricSpecs: string;
  deliveryEstimate: string;
  sampleItemsQuery: string;
}

export interface DZBuildStoreIntegration {
  storeId: string;
  storeDomain: string; // e.g. "atelier-mitidja.dzbuild.com"
  apiKeyMasked: string;
  webhookSecret: string;
  isConnected: boolean;
  licenseStatus: 'verified_commercial' | 'enterprise_tier' | 'trial_active';
  lastSyncTimestamp: string;
  syncedProductsCount: number;
  syncedOrdersCount: number;
  codProtectionEnabled: boolean; // حماية ذكية من الطلبات الوهمية
  posOfflineSyncEnabled: boolean; // ربط مع DZBuild POS لنقاط البيع في المحلات
  selectedCourierIntegration: 'yalidine' | 'zr_express' | 'ecotrack' | 'maystro';
  autoFulfillmentSync: boolean;
}


export interface Product {
  id: string;
  name: string;
  category: ClothingCategory;
  categoryLabel: string;
  saleType: SaleType;
  retailPriceDZD: number;
  wholesalePriceDZD?: number;
  wholesaleMinPack?: number; // e.g. 6 or 12 pieces
  packDescription?: string; // e.g. "علبة تحتوي 12 قطعة (مقاسات مشكلة S-M-L-XL)"
  commissionRate: number; // competitive rate: 0.03 for 3% retail, 0.01 to 0.015 for 1% to 1.5% wholesale
  fabric: string; // e.g. "قطن جزائري 100%", "كتان طبيعي", "حرير صناعي فاخر"
  originWilaya: string; // e.g. "سطيف", "وهران", "الجزائر العاصمة", "قسنطينة"
  originDistrict?: string; // e.g. "حي الباز" / "القصبة" / "سوق دبي"
  vendorName: string;
  vendorId: string;
  vendorPhone?: string; // رقم الهاتف المباشر (Appel direct)
  vendorWhatsapp?: string; // رقم الواتساب المباشر
  vendorSocialLinks?: MerchantSocialLinks; // قنوات التواصل المباشر مع التاجر
  optionalLinks?: Array<{ label: string; url: string }>; // روابط اختيارية إن وجدت
  freeMerchantPublish?: boolean; // نشر حر للتاجر للملابس بالسعر والروابط إن وجدت
  stock: number;
  sizes: string[];
  colors: string[];
  image: string; // الصورة الرئيسية
  galleryImages?: string[]; // صور متعددة للسلعة من زوايا وتفاصيل مختلفة
  description: string;
  isArtisanalLuxury?: boolean;
  isArtisanalCraft?: boolean;
  publishSeason?: 'winter' | 'spring' | 'summer' | 'autumn';
  seasonalPublishRuleAr?: string;
  vendorReputation?: VendorReputationProfile;
  cmDimensionsGuide?: CmDimensionsGuide;
  fabricSpecs?: FabricQualitySpecs; // بيانات جودة النسيج وكثافة الألياف GSM
  law1805Compliant?: boolean; // ضمان الاسترجاع والمعاينة طبقا للقانون الجزائري 18-05
  clothingOnlyCertified?: boolean; // اعتماد صلاحية بيع الملابس والأنسجة حصراً
  cnrcTextileCode?: string; // رمز النشاط في مدونة الألبسة CNRC (مثل 501.101)
  photoCaptions?: string[]; // تسميات زوايا الصور المنشورة (واجهة، قماش GSM، مقاس cm)
  matchedRequestId?: string; // معرف طلب الشراء المطلوب في السوق
  requestedDemandTitle?: string; // عنوان السلعة المطلوبة التي يغطيها العرض
  licenseRegistryNumber?: string; // رقم السجل التجاري / بطاقة الحرفي / المقاول الذاتي
  licenseVerifiedAt?: string; // الطابع الزمني لتوثيق الترخيص
  publishedAt?: string; // تاريخ نشر الصور والسلعة
}

export interface MarketRequestedGood {
  id: string;
  title: string;
  buyerOrShop: string;
  wilaya: string;
  category: ClothingCategory;
  saleType: SaleType;
  quantityLabel: string;
  targetPriceRangeDZD: string;
  fabricRequirement: string;
  requiredCnrcCode: string;
  urgencyLabel: string;
  offersCount: number;
  createdAt: string;
}


export interface VendorReview {
  id: string;
  buyerName: string;
  wilaya: string;
  rating: number; // 1 to 5
  date: string;
  comment: string;
  purchaseType: 'wholesale' | 'retail';
  cmMatchConfirmed: boolean;
}

export interface VendorReputationProfile {
  vendorId: string;
  vendorName: string;
  reputationScore: number; // 0 to 100 (e.g. 98%)
  averageRating: number; // e.g. 4.9
  totalReviewsCount: number; // e.g. 156
  completedOrdersCount: number; // e.g. 342
  cmComplianceRate: number; // e.g. 99.4% (مطابقة السنتيمتر)
  deliveryOnTimeRate: number; // e.g. 98.1% (الالتزام بالتسليم)
  zeroDisputeBadge: boolean;
  verifiedStatusBadge: string; // "حرفي معتمد" | "مصنع مسجل" | "تاجر جملة موثق"
  establishedYear: number;
  recentReviews: VendorReview[];
}

export interface ScoutedProspect {
  id: string;
  type: 'merchant_workshop' | 'wholesale_buyer' | 'retail_boutique';
  businessName: string;
  contactPerson: string;
  wilaya: string;
  districtOrMarket: string; // e.g. "سوق دبي - العلمة" / "حي الباز" / "المدينة الجديدة"
  phone: string;
  productFocus: string;
  estimatedMonthlyVolumeDZD: number;
  projectedPlatformProfitDZD: number; // 1-1.5% wholesale or 3% retail (law-enacted)
  aiPersonalizedPitch: string;
  matchScore: number; // 0 to 100
  potentialImpact: 'عائد مرتفع جداً' | 'عائد ممتاز' | 'واعد ومستمر';
}

export interface AiScoutResult {
  scanTimestamp: string;
  scoutedHub: string;
  category: string;
  prospectsFound: number;
  totalProjectedTurnoverDZD: number;
  totalProjectedPlatformProfitDZD: number; // صافي فائدة المنصة بالدينار
  commissionBreakdown: {
    wholesaleEstimatedProfitDZD: number;
    retailEstimatedProfitDZD: number;
  };
  prospects: ScoutedProspect[];
  aiGrowthStrategy: string[];
}


export type OrderStatus =
  | 'escrow_held' // المبلغ محجوز في صندوق الضمان المحايد
  | 'preparing' // قيد التجهيز من البائع
  | 'in_transit' // قيد النقل مع شركة الشحن
  | 'out_for_delivery' // مع مندوب التوصيل
  | 'delivered_inspected' // تم الاستلام والمعاينة بنجاح
  | 'disputed' // نزاع مفتوح للمعاينة
  | 'settled'; // تمت التسوية وتحرير الأموال

export interface OrderTrackingStep {
  title: string;
  description: string;
  timestamp: string;
  location: string;
  completed: boolean;
  current: boolean;
}

export interface Order {
  id: string;
  trackingCode: string;
  productName: string;
  productId: string;
  productImage: string;
  category: ClothingCategory;
  saleType: SaleType;
  quantity: number;
  totalAmountDZD: number;
  commissionPercentage: number; // 1 to 3 (1-1.5% wholesale, 3% retail)
  platformFeeDZD: number;
  vendorPayoutDZD: number;
  buyerName: string;
  buyerPhone: string;
  shippingWilaya: string;
  shippingAddress: string;
  courierCompany: 'Yalidine Fast Logistics' | 'ZR Express' | 'Procolis' | 'Kazitour';
  deliveryMode: 'home' | 'desk'; // توصيل للمنزل أو للمكتب
  status: OrderStatus;
  statusLabel: string;
  createdAt: string;
  trackingSteps: OrderTrackingStep[];
  escrowStatus: 'locked' | 'released_to_seller' | 'refunded_to_buyer' | 'under_neutral_review';
}

export interface DisputeCase {
  id: string;
  orderId: string;
  productName: string;
  productType: SaleType;
  orderAmountDZD: number;
  buyerName: string;
  sellerName: string;
  buyerClaim: string;
  sellerResponse: string;
  filedDate: string;
  status: 'pending_ai_audit' | 'amicable_agreement' | 'arbitrated_settled';
  buyerEvidence?: string;
  sellerEvidence?: string;
  aiAuditReport?: AIAuditReport;
}

export interface AIAuditReport {
  summary: string;
  scientificFrameworkApplied?: string;
  appliedArticles?: string[];
  faultBreakdown: {
    sellerFaultPercentage: number;
    buyerFaultPercentage: number;
    courierFaultPercentage: number;
  };
  scientificEvidenceDetected?: string[];
  detectedDiscrepancies?: string[];
  neutralVerdict: string;
  actionPlan?: string;
  damageSettlement?: {
    platformLiabilityDZD: 0;
    liablePartyForDamage: string;
    compensationDirectBetweenPartiesDZD: number;
    directResolution: string;
  };
  financialResolution?: {
    refundToBuyerDZD: number;
    payoutToSellerDZD: number;
    platformFeeStatus: string;
    returnShippingBearer: string;
  };
  platformNonLiabilityStatement?: string;
  fairnessConfidence: number;
  engineUsed?: string;
}

export interface PeriodicAnomaly {
  severity: 'عالية' | 'متوسطة' | 'منخفضة';
  partyAtFault: 'بائع' | 'مشتري' | 'شركة التوصيل';
  entityName: string;
  orderId: string;
  issueDescription: string;
  correctiveAction: string;
}

export interface PeriodicScanReport {
  scanTimestamp: string;
  totalOrdersAudited: number;
  systemHealthScore: number;
  detectedAnomalies: PeriodicAnomaly[];
  recommendationsForPlatform: string[];
}

export interface PlatformTreasuryLedgerEntry {
  id: string;
  orderId: string;
  trackingCode: string;
  timestamp: string;
  saleType: SaleType;
  productName: string;
  orderTotalDZD: number;
  commissionRatePercent: number; // 1-1.5% wholesale or 3% retail (law-enacted)
  commissionAmountDZD: number;
  entryStatus: 'deposited_in_vault' | 'pending_clearance'; // دخلت في الخزينة أو قيد الانتظار
  clearanceMilestone: string;
  treasuryVaultReference: string;
}

export interface OwnerWithdrawalRecord {
  id: string;
  timestamp: string;
  amountDZD: number;
  amountInWordsArabic?: string;
  withdrawalMethod: 'baridimob' | 'ccp' | 'bank_transfer';
  payoutMode?: 'manual' | 'auto';
  methodLabel: string;
  beneficiaryName: string;
  accountReference: string; // RIP, CCP + Key, or Bank RIB
  bankOrAgencyName?: string;
  status: 'transferred_successfully' | 'processing';
  transactionReference: string;
  officialBordereauNumber: string;
  statutoryArticle: string;
  cryptoSignatureHash?: string;
  cleTested?: boolean;
  legalStatusLabel?: string;
  taxRegimeLabel?: string;
  maskedFiscalReference?: string;
  obligationsSettledBeforePayoutDZD?: number;
  threeMonthFreeExemptionApplied?: boolean;
  ifuTaxDeductedDZD?: number;
  autoEntrepreneurDeductedDZD?: number;
  gradualSubscriptionPolicyLabelAr?: string;
  lawCitations?: string[];
  issuedToEmailMasked?: string;
  smsPhoneMasked?: string;
  smsConfirmationChannel?: string;
  settlementExecutionMode?: 'live_baridimob_api' | 'internal_ledger_pending_external_transfer';
  externalSettlementNoticeAr?: string;
}

export interface TreasuryDistributionBreakdown {
  totalSettledCommissionsDZD: number;
  ownerSharePercentage: 10;
  ownerShareTotalDZD: number;
  ownerAvailableToWithdrawDZD: number;
  publicTreasuryAndOperatingCostsPercentage: 90;
  algerianPublicTreasuryDZD: number; // 55% ضرائب ومساهمات للخزينة الجزائرية
  operatingAndCloudComputeCostsDZD: number; // 35% مصاريف النود السحابي والتشغيل واللوجستيك
  isOwnerIdentityEncryptedForPublic: boolean;
  maskedOwnerName: string;
  maskedEmail: string;
  decryptedOwnerName?: string;
  decryptedEmail?: string;
}


export interface VendorPayoutRecord {
  id: string;
  vendorId: string;
  vendorName: string;
  timestamp: string;
  amountDZD: number;
  amountInWordsArabic: string;
  method: 'baridimob' | 'ccp' | 'bank_transfer';
  accountReference: string;
  cle?: string;
  status: 'transferred_successfully' | 'processing';
  transactionReference: string;
  associatedOrdersCount: number;
}

export interface LiveBuyerInquiry {
  id: string;
  buyerName: string;
  buyerPhone: string;
  wilaya: string;
  clothingCategory: 'رجال' | 'نساء' | 'أطفال';
  saleType: 'wholesale' | 'retail';
  quantityNeeded: number;
  targetBudgetDZD: number;
  title: string;
  description: string;
  postedAt: string;
  offersCount: number;
  status: 'open_for_offers' | 'fulfilled';
}


export interface SuspiciousEntity {
  id: string;
  entityType: 'بائع' | 'مشتري' | 'عنوان IP' | 'روبوت احتيالي';
  name: string;
  identifier: string; // phone, IP, or registration number
  wilaya: string;
  threatLevel: 'حرج (محظور)' | 'عالي' | 'متوسط (مشتبه فيه)';
  threatReason: string;
  detectedAt: string;
  actionTaken: 'تم الحظر فورياً' | 'خاضع للمراقبة المشددة' | 'حجر احترازي';
  riskScore: number; // 0 - 100
}

export interface SecurityIncidentLog {
  id: string;
  timestamp: string;
  eventType: string;
  sourceIdentifier: string;
  threatLevel: 'حرج' | 'عالي' | 'متوسط' | 'منخفض';
  actionTaken: string;
  details: string;
  wilayaOrOrigin: string;
}

export interface SecurityShieldConfig {
  geofenceAlgeriaOnly: boolean;
  requireOtpSms: boolean;
  autoBlockBlacklist: boolean;
  requireArtisanOrRcForVendors: boolean;
  antiBotShieldActive: boolean;
  blockInternationalVpn: boolean;
  autonomousAiSentinelActive?: boolean;
  autoBanThresholdPercent?: number; // e.g. 70
}

export interface AutoBannedEntity {
  id: string;
  name: string;
  identifier: string;
  entityType: 'بائع' | 'مشتري' | 'عنوان IP' | 'روبوت احتيالي';
  wilaya: string;
  riskScore: number;
  reason: string;
  autoBannedAt: string;
  banAction: 'إيقاف فوري وتجميد شامل' | 'حجب IP فوري' | 'إدراج دائم في القائمة السوداء' | 'تجميد وسيلة الدفع عند الاستلام';
  statutoryGround: string;
  notifiedOwnerEmail: string;
  autoBanStatus: 'frozen_and_blocked' | 'quarantined';
}

export interface AutonomousThreatScanResult {
  scanId: string;
  timestamp: string;
  totalTrafficAudited: number;
  threatsDetectedCount: number;
  autoBannedEntitiesCount: number;
  aiSentinelHealthScore: number;
  aiSummary: string;
  detectedThreats: AutoBannedEntity[];
  ownerAlertNotice: {
    dispatchedTo: string;
    subject: string;
    deliveredAt: string;
    status: string;
  };
  engine: string;
}

export interface VerifiedTraderOnboarding {
  id: string;
  type: 'merchant' | 'buyer';
  businessNameOrFullName: string;
  phone: string;
  wilaya: string;
  activityField: string;
  verificationDocType: 'artisan_card' | 'commercial_register' | 'workshop_permit' | 'phone_sms_verified';
  docNumber: string;
  onboardingStatus: 'approved_welcome' | 'isolated_suspicious';
  trustScore: number; // 0 to 100
  welcomeMessage: string;
  autoApprovedAt: string;
  greenLanePassportCode: string;
}

export interface OnboardingEvaluationResponse {
  success: boolean;
  decision: 'welcome_and_activate' | 'isolate_and_freeze';
  trustScore: number;
  riskScore: number;
  category: 'تاجر حقيقي موثوق' | 'مشتري جاد مرحب به' | 'لص أو محتال' | 'محاولة اختراق أو روبوت' | 'غير منضبط';
  explanation: string;
  accessGranted: boolean;
  passportCode?: string;
  welcomeKit?: {
    commissionTier: string;
    allowedSaleTypes: string[];
    canPublishCatalog: boolean;
    canOrderDirectly: boolean;
  };
}

export interface SubscriptionPlan {
  id: 'bronze' | 'silver' | 'gold' | 'buyer_vip';
  nameAr: string;
  targetRole: 'merchant' | 'buyer';
  monthlyFeeDZD: number;
  badgeText: string;
  isPopular?: boolean;
  autoDeductionPolicy: string;
  features: string[];
  maxProducts: number | 'unlimited';
  commissionDiscountRate: number; // e.g. 0.08 -> 0.06
  marketingBoost: string;
}

export interface UserSubscriptionRecord {
  subscriptionId: string;
  planId: 'bronze' | 'silver' | 'gold' | 'buyer_vip';
  planName: string;
  userNameOrBusiness: string;
  phone: string;
  wilaya: string;
  startDate: string;
  nextRenewalDate: string;
  monthlyFeeDZD: number;
  deductionMethod: 'auto_deducted_from_platform_balance' | 'grace_period_first_payout';
  status: 'active' | 'grace_period' | 'renewed';
  totalDeductedDZD: number;
  lastDeductionReceiptNumber: string;
  ownerBeneficiaryEmail: string; // direction@souq-alanaqadz.com
}

export type SubscriptionGradualPhaseId =
  | 'months_1_to_3_exempt'
  | 'month_4_gradual_1_pct'
  | 'month_5_gradual_2_5_pct'
  | 'month_6_plus_steady_5_pct';

export interface SubscriptionGradualStage {
  id: SubscriptionGradualPhaseId;
  monthRangeAr: string;
  labelAr: string;
  shortLabelAr: string;
  detailAr: string;
  ifuTaxPct: number;
  autoEntrepreneurAnAePct: number;
  totalGradualLevyPct: number;
  threeMonthFreeExemptionActive: boolean;
  infraExemptDeferred: boolean;
}

export interface Autonomous247Stats {
  engineStatus: 'active_24_7' | 'sentinel_monitoring';
  uptimePercentage: number; // e.g. 99.98
  totalAutoMatches247: number;
  totalCmVerificationsDone: number;
  totalThreatsBlocked247: number;
  totalActiveMerchants247: number;
  totalActiveBuyers247: number;
  averageAiResponseTimeSeconds: number;
  supervisedByEmail: string; // direction@souq-alanaqadz.com
}

export interface GooglePartnershipPillar {
  id: string;
  title: string;
  googleProduct: 'Google Cloud & Vertex AI' | 'Google Search & Shopping (Merchant Center)' | 'Google Maps Platform' | 'Google Workspace & Identity';
  status: 'active_ready' | 'proposal_dossier_ready' | 'integrating';
  description: string;
  technicalSynergy: string;
  benefitForAlgeria: string;
  partnershipTrack: string;
}

export interface PeriodicUpgradeSuggestion {
  id: string;
  cycle: string;
  category: 'performance' | 'ai_matching' | 'algerian_logistics' | 'merchant_revenue';
  title: string;
  priority: 'عالية جداً' | 'استراتيجية' | 'تطويرية';
  summary: string;
  expectedTurnoverGrowthPercent: number;
  status: 'implemented' | 'active_rollout' | 'scheduled';
}

export type SmartNotificationType = 
  | 'new_order_received'
  | 'payment_escrow_held'
  | 'payment_settled'
  | 'order_linked' 
  | 'order_processing' 
  | 'order_shipped' 
  | 'order_delivered' 
  | 'currency_updated' 
  | 'merchant_reviewed' 
  | 'founder_broadcast'
  | 'seller_voice_message'
  | 'stock_alert_new_product'
  | 'stock_alert_price_drop'
  | 'stock_alert_replenished'
  | 'stock_alert_low_stock'
  | 'stock_alert_out_of_stock';

export type InventoryStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface TrackedProductWatch {
  subscriberId: string;
  productId: string;
  productName: string;
  productImage?: string;
  vendorId: string;
  vendorName: string;
  trackedPriceDZD: number;
  trackedStock: number;
  inventoryStatus: InventoryStatus;
  notifyOnPriceDrop: boolean;
  notifyOnInventoryChange: boolean;
  targetMaxPriceDZD?: number;
  trackedAt: string;
}

export interface LiveProductState {
  productId: string;
  name: string;
  image?: string;
  vendorId: string;
  vendorName: string;
  currentPriceDZD: number;
  previousPriceDZD: number;
  stock: number;
  inventoryStatus: InventoryStatus;
  updatedAt: string;
}

export interface SmartOrderNotification {
  id: string;
  orderId: string;
  type: SmartNotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  statusIcon: 'link' | 'package' | 'truck' | 'check' | 'star' | 'dollar' | 'mic' | 'bell' | 'tag' | 'sparkles';
  courierName?: string;
  trackingCode?: string;
  productName?: string;
  // Voice Mail & Legal Documentation
  voiceAudioUrl?: string;
  voiceDurationSeconds?: number;
  voiceTranscript?: string;
  senderMerchantName?: string;
  senderMerchantWilaya?: string;
  senderMerchantPhone?: string;
  documentedTimestamp?: string;
  legalAuditHash?: string;
  isLegalCertified?: boolean;
  buyerReplyStatus?: 'listened' | 'pending' | 'replied';
  buyerReplyAudioText?: string;
  // StockAlertHub & Real-Time Engine Integration
  vendorId?: string;
  productId?: string;
  productImage?: string;
  oldPriceDZD?: number;
  newPriceDZD?: number;
  discountPercent?: number;
  discountSavingsDZD?: number;
  alertKind?: 'new_product' | 'price_drop' | 'stock_replenished' | 'low_stock' | 'out_of_stock';
  previousStock?: number;
  currentStock?: number;
  inventoryStatus?: InventoryStatus;
  isRealTimeWs?: boolean;
  clientWatchersNotified?: number;
  // Merchant Smart Filter Metadata
  smartCategory?: 'new_orders' | 'payment_status' | 'inventory_alerts';
  paymentStatus?: 'escrow_held' | 'settled_to_merchant' | 'pending_cod' | 'refunded';
  amountDZD?: number;
  merchantPayoutDZD?: number;
  wilaya?: string;
}

export interface StoreFollowSubscription {
  vendorId: string;
  vendorName: string;
  vendorWilaya: string;
  followedAt: string;
  notifyOnNewProduct: boolean;
  notifyOnPriceDrop: boolean;
  minDiscountPercent: number; // e.g. 5, 10, or 20
  channel: 'app_inbox' | 'sms_instant' | 'whatsapp';
  active: boolean;
}

export interface StockAlertEvent {
  id: string;
  type: 'new_product' | 'price_drop' | 'stock_replenished';
  vendorId: string;
  vendorName: string;
  vendorWilaya: string;
  productId: string;
  productName: string;
  productImage: string;
  category: ClothingCategory;
  saleType: SaleType;
  oldPriceDZD?: number;
  newPriceDZD: number;
  discountPercent?: number;
  discountSavingsDZD?: number;
  timestamp: string;
  notifiedFollowersCount: number;
  statutoryProof: string; // e.g. "المادة 18 من القانون 18-05: حظر التخفيضات الصورية والأسعار الوهمية"
  sizes?: string[];
  fabric?: string;
}

export type CodeDiscountType = 'fixed_dzd' | 'percentage' | 'free_shipping' | 'wholesale_commission_waiver';

export interface PartnerPromoCode {
  code: string;
  title: string;
  partnerName: string;
  discountType: CodeDiscountType;
  discountValue: number;
  description: string;
  legalFramework: string;
  benefitSummary: string;
  badge: string;
  active: boolean;
  category: 'logistics' | 'finance' | 'fabric' | 'general' | 'merchant';
  usageCount?: number;
}

export interface PartnerCoBuildingSuggestion {
  id: string;
  partnerName: string;
  partnerType: string;
  wilaya: string;
  title: string;
  description: string;
  expectedBenefit: string;
  status: 'implemented' | 'under_development' | 'scheduled';
  date: string;
  upvotesCount: number;
}

export interface SmartComputeNode {
  nodeId: string;
  name: string;
  role: 'edge_serverless' | 'ai_matching_engine' | 'github_sync_worker' | 'open_webhooks_relay' | 'liquidity_deduction_ledger';
  provider: 'Google Cloud Run (Free Tier)' | 'Serverless Node Edge' | 'Cloudflare Workers (0 DZD)' | 'GitHub Actions Automated Runner';
  status: 'active_free_tier' | 'dormant_standby' | 'auto_scaling_liquidity';
  fixedCostDZD: 0; // Strictly 0 DZD until liquidity
  liquidityDeductionRate: string; // e.g. '0.2% فقط من التدفقات المالية المحصلة'
  uptimePercent: number;
  openInternetServices: {
    serviceName: string;
    endpoint: string;
    latencyMs: number;
    health: 'healthy' | 'degraded' | 'syncing';
  }[];
  processedRequests: number;
  lastPulseAt: string;
}

export interface LiquidityAutoDeductionRecord {
  id: string;
  orderId: string;
  grossLiquidityDZD: number;
  computeNodeMicroDeductionDZD: number; // e.g. 0.2% - strictly deducted only after real order payment
  timestamp: string;
  proofHash: string;
  status: 'zero_cost_grace' | 'automatically_settled';
  platformOwnerProtectionGuarantee: string;
}

export interface GitHubSyncMetric {
  repository: string;
  branch: string;
  latestCommitHash: string;
  latestCommitMessage: string;
  ciCdPipelineStatus: 'passing' | 'running' | 'deployed';
  codeQualityRating: string;
  automatedTestsPassed: number;
  openInternetRegistrations: {
    officialRegistryName: string;
    authority: string;
    registrationStatus: 'معتمد رسمياً' | 'ربط تقني نشط 24/24' | 'مزامنة مستمرة';
    lawReference: string;
  }[];
}

export interface SmartSearchResult {
  productId: string;
  relevanceScore: number; // e.g. 96%
  matchReason: string;
  matchedCriteria: {
    categoryMatch: boolean;
    fabricMatch: boolean;
    sizeMatch: boolean;
    saleTypeMatch: boolean;
    wilayaMatch: boolean;
  };
  highlightedCmGuide?: string;
}

export type BotControlMode = 'autonomous_247' | 'turbo_benefit' | 'paused';
export type BotAudienceFocus = 'kids_and_adults' | 'kids' | 'adults' | 'all';
export type BotSeasonFocus = 'auto' | 'winter' | 'spring' | 'summer' | 'autumn';

export interface PlatformBotAgent {
  botId: string;
  name: string;
  arabicRole: string;
  iconType: 'commercial' | 'metrology' | 'logistics' | 'liquidity' | 'sentinel' | 'law_enforcer';
  status: 'active_247' | 'executing_task' | 'standby';
  controlMode?: BotControlMode;
  targetAudience?: BotAudienceFocus;
  seasonFocus?: BotSeasonFocus;
  benefitGeneratedDZD?: number;
  winterMatchesCount?: number;
  tasksCompletedToday: number;
  uptimePercent: number;
  currentObjective: string;
  lastActionSummary: string;
  lastActionTime: string;
  decisionLogicRule: string; // The statutory / scientific rule enforced
}

export interface BotFleetControlConfig {
  globalControlMode: BotControlMode;
  seasonFocus: BotSeasonFocus;
  audienceFocus: BotAudienceFocus;
  tradeChannel: 'all' | 'wholesale' | 'retail';
  syncWithFourSeasonsAi: boolean;
  totalBotBenefitDZD: number;
  winterKidsMatchesTotal: number;
  winterAdultsMatchesTotal: number;
  lastUpdatedIso: string;
}

export interface BotBenefitSweepResult {
  sweepId: string;
  timestampAr: string;
  seasonApplied: 'winter' | 'spring' | 'summer' | 'autumn';
  seasonLabelAr: string;
  audienceFocus: BotAudienceFocus;
  tradeChannel: 'all' | 'wholesale' | 'retail';
  activeBotsUsed: number;
  grossMatchedVolumeDZD: number;
  buyerSavingsDZD: number;
  merchantProtectedNetDZD: number;
  totalMutualBenefitDZD: number;
  zeroLiabilityDZD: 0;
  aiEngineUsed: string;
  summaryAr: string;
  kidsRecommendationAr: string;
  adultsRecommendationAr: string;
}

export interface BusinessSteeringInsight {
  id: string;
  category: 'supply_demand' | 'pricing_margin' | 'wilaya_expansion' | 'inventory_steering';
  title: string;
  urgency: 'حرجة ومربحة' | 'استراتيجية' | 'توجيه موسمي';
  rationale: string;
  recommendedAction: string;
  targetEntities: string; // e.g. "ورشات الخياطة في العلمة وعين فكرون"
  projectedRevenueImpact: string;
  status: 'active_directive' | 'under_execution' | 'achieved';
}

export interface ProgressiveMarketPhase {
  phaseNumber: 1 | 2 | 3 | 4;
  id: string;
  name: string;
  codename: string;
  description: string;
  targetWilayas: string[];
  focusSector: 'wholesale_ateliers' | 'retail_corridors' | 'south_highlands' | 'national_scale';
  completionRate: number; // 0 to 100
  status: 'completed' | 'active_rollout' | 'initiating' | 'scheduled';
  keyMilestones: {
    title: string;
    targetMetric: string;
    status: 'completed' | 'in_progress' | 'pending';
  }[];
  statutorySafeguard: string; // e.g. "المادة 24 من القانون 18-05: فحص حضوري قبل الدفع"
  economicYieldDZD: string; // e.g. "تدفق سيولة مرصود: 14.8 مليون د.ج"
  activeEntitiesCount: number;
}

export interface MarketScanMetric {
  id: string;
  metricLabel: string;
  currentValue: string;
  targetBenchmark: string;
  varianceStatus: 'optimal' | 'improving' | 'warning';
  algorithmicInsight: string;
}

export interface GradualMarketDirective {
  id: string;
  phaseId: string;
  wilaya: string;
  merchantCategory: string;
  actionTaken: string;
  complianceState: 'معتمد رسمياً' | 'قيد الفحص الدوري' | 'تم التوجيه بنجاح';
  inspectedAt: string;
}

export interface PayoutRequest {
  id: number;
  user_id: number;
  userName?: string;
  amount: number;
  ccp_number: string;
  ccp_key: string;
  status: 'pending' | 'completed' | 'rejected';
  created_at: string;
  processed_at?: string;
  note?: string;
}

export interface BaridiMobTransactionRecord {
  id: string;
  orderId?: string;
  transactionNoticeId: string;
  amountDZD: number;
  senderName: string;
  senderPhone?: string;
  senderRip?: string;
  recipientAccount: string;
  timestamp: string;
  status: 'verified_accepted' | 'pending_verification' | 'rejected';
  rejectionReason?: string;
  linkedStatus: 'linked_to_current_account' | 'pending_binding';
  verificationHash: string;
}

export interface TrustScoreData {
  overallScore: number;
  trustLevel: 'بلاتيني فائق الموثوقية' | 'ذهبي موثوق' | 'فضي نظامي' | 'قيد التدقيق';
  baridiMobVerified: boolean;
  algerianLaw1805Compliant: boolean;
  legalClothingCertified: boolean;
  cmAccurateRate: number;
  completedTransactionsCount: number;
  zeroFraudBadge: boolean;
  lastAuditedAt: string;
}

export interface MerchantArrivalPost {
  id: string;
  merchantId: string;
  merchantName: string;
  wilaya: string;
  googleMapsUrl?: string;
  coordinates?: { lat: number; lng: number };
  productTitle: string;
  category: ClothingCategory;
  clothingTypeLabel: string;
  priceDZD: number;
  wholesaleAvailable: boolean;
  wholesaleMinPack?: number;
  wholesalePriceDZD?: number;
  description: string;
  image: string;
  phone: string;
  publishedAt: string;
  inStock: boolean;
}

export type DeliveryStage = 'linked' | 'processing' | 'shipped' | 'delivered';

export interface TransitCheckpoint {
  checkpointId: string;
  index: number;
  wilayaCode: string;
  wilayaName: string;
  hubName: string;
  deliveryStage: DeliveryStage;
  status: 'completed' | 'current' | 'upcoming';
  passedAt?: string;
  syncSource?: string;
}

export interface LiveOrderProgressState {
  orderId: string;
  trackingCode: string;
  escrowStatus: 'locked' | 'released_to_seller' | 'refunded_to_buyer' | 'under_neutral_review';
  deliveryStage: DeliveryStage;
  escrowProgressPct: number;
  deliveryProgressPct: number;
  overallProgressPct: number;
  escrowLabel: string;
  deliveryLabel: string;
  courierCompany?: string;
  originWilayaCode?: string;
  destinationWilayaCode?: string;
  currentCheckpointIndex?: number;
  currentCheckpointWilaya?: string;
  routeCheckpoints?: TransitCheckpoint[];
  updatedAt: string;
  eventSource: string;
}

export interface AutoPlatformRightEntry {
  receiptId: string;
  orderId: string;
  trackingCode: string;
  productName: string;
  saleType: SaleType;
  grossAmountDZD: number;
  commissionRatePct: number;
  grossCommissionDZD: number;
  ifuTaxDZD: number;
  law1805AuditDZD: number;
  sovereignInfraDZD: number;
  law1807ShieldDZD: number;
  complianceAllocatedDZD: number;
  netOwnerRightsDZD: number;
  merchantProtectedShareDZD: number;
  reconciliationDeltaDZD: number;
  settlementRail: string;
  destinationMasked: string;
  settledAtIso: string;
  settledAtDisplay: string;
  sha256Digest: string;
  source: string;
  status: 'auto_settled_no_intervention';
}

export interface AutoPlatformRightsSummary {
  entriesCount: number;
  totalGrossVolumeDZD: number;
  totalGrossCommissionDZD: number;
  totalIfuTaxDZD: number;
  totalLaw1805AuditDZD: number;
  totalSovereignInfraDZD: number;
  totalLaw1807ShieldDZD: number;
  totalComplianceAllocatedDZD: number;
  totalNetOwnerRightsDZD: number;
  totalMerchantProtectedDZD: number;
  portfolioBalanced: boolean;
  lastSettledAtIso: string;
}

export interface AutoPlatformRightsConfig {
  autoDepositEnabled: boolean;
  zeroInterventionMode: boolean;
  autoBaridiMobWeeklyEnabled?: boolean;
  hasVerifiedBoundRip?: boolean;
  subscriptionsFirstPriority?: boolean;
  autoSettlementRail: string;
  destinationMethod: 'baridimob' | 'ccp';
  maskedDestinationRip: string;
  payoutSchedule?: 'daily' | 'weekly';
  payoutScheduleLabel?: string;
  minimumPayoutDZD?: number;
  nextWeeklySweepAtIso?: string;
  lastWeeklySweepAtIso?: string | null;
  writtenEntryRequired?: boolean;
  statutoryFramework: string;
  updatedAtIso: string;
}

export type MerchantClothingPostTopic =
  | 'new_arrival'
  | 'wholesale_offer'
  | 'fabric_note'
  | 'workshop_production'
  | 'season_guide';

export interface MerchantClothingPostPhoto {
  url: string;
  caption: string;
}

export interface MerchantClothingPost {
  id: string;
  merchantId: string;
  merchantName: string;
  merchantWilaya: string;
  merchantPhone: string;
  merchantWhatsapp?: string;
  cnrcTextileCode: string;
  licenseRegistryNumber: string;
  postTopic: MerchantClothingPostTopic;
  title: string;
  content: string;
  category: ClothingCategory;
  saleType: SaleType;
  fabric: string;
  sizes: string[];
  cmGuide: string;
  priceNoteDZD: string;
  images: MerchantClothingPostPhoto[];
  law1805Compliant: boolean;
  clothingOnlyCertified: boolean;
  createdAt: string;
  linkedProductId?: string;
}

export interface BuyerClothingNeed {
  id: string;
  buyerName: string;
  wilaya: string;
  category: ClothingCategory;
  saleType: SaleType;
  fabricRequirement: string;
  cmTarget: string;
  quantityLabel: string;
  targetPriceRangeDZD: string;
  title: string;
  createdAt: string;
  offersCount: number;
}

export interface AiSeasonalTrendingItemInsight {
  productId: string;
  trendScore: number;
  trendBadgeAr: string;
  whyTrendingAr: string;
  matchedSeasonFitAr: string;
}

export interface AiSeasonalTrendingFilterResult {
  success: boolean;
  aiEngineUsed: string;
  detectedSeason: 'winter' | 'spring' | 'summer' | 'autumn';
  upcomingSeason: 'winter' | 'spring' | 'summer' | 'autumn';
  seasonLabelAr: string;
  deviceDateIso: string;
  deviceDateDisplayAr: string;
  trendHeadlineAr: string;
  trendRationaleAr: string;
  recommendedGsmAr: string;
  hotFabrics: string[];
  trendingItems: AiSeasonalTrendingItemInsight[];
  law1805NoticeAr: string;
}

export interface SeasonalMarketSeasonReadiness {
  seasonId: 'winter' | 'spring' | 'summer' | 'autumn';
  seasonLabelAr: string;
  garmentRuleAr: string;
  publishedCatalogCount: number;
  openBuyersDemandCount: number;
  satisfactionMatchPct: number;
}

export interface SeasonalTriSatisfactionReport {
  success: boolean;
  scanId: string;
  scannedAtAr: string;
  aiEngineUsed: string;
  activeSeason: 'winter' | 'spring' | 'summer' | 'autumn';
  activeSeasonLabelAr: string;
  robotsActivatedCount: number;
  robotsTasksAdded: number;
  buyerSatisfactionPct: number;
  merchantSatisfactionPct: number;
  workshopSatisfactionPct: number;
  overallMarketHarmonyPct: number;
  seasonalMatrix: SeasonalMarketSeasonReadiness[];
  marketPulseSummaryAr: string;
  buyerSatisfactionActionAr: string;
  merchantSatisfactionActionAr: string;
  workshopSatisfactionActionAr: string;
  googleTrendsHighlightAr: string;
  googleGroundingSources: Array<{ title: string; uri: string }>;
  law1805NoticeAr: string;
}

export type BrowserPushPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

export interface BrowserPushPreferences {
  enabled: boolean;
  simulatedPushEnabled?: boolean;
  soundEnabled?: boolean;
  autoWatchDropMonitorEnabled?: boolean;
  notifyOnOrderStatus: boolean;
  notifyOnPriceUpdates: boolean;
  notifyOnLowStock: boolean;
  permission: BrowserPushPermissionState;
  updatedAt?: string;
}

export interface SimulatedPushNotificationItem {
  id: string;
  notification: SmartOrderNotification;
  receivedAtIso: string;
  channel: 'simulated_push_banner' | 'simulated_push_and_browser';
  soundPlayed: boolean;
  dismissed: boolean;
  targetPriceReached?: boolean;
}

export type DomainGoogleScheduleCadence =
  | 'before_expiry_window'
  | 'monthly_auto'
  | 'on_expiry_date'
  | 'manual_only';

export type DomainGoogleFundingSource =
  | 'collected_balance_and_reserve'
  | 'reserve_only';

export type DomainGoogleSmartStatus =
  | 'due_and_payable'
  | 'scheduled_soon_payable'
  | 'healthy_not_due'
  | 'insufficient_balance_blocked';

export interface DomainGoogleObligationSchedule {
  id: string;
  category: string;
  serviceType: 'domain_dz' | 'domain_com' | 'google_cloud' | 'google_gemini';
  title: string;
  domainName?: string;
  partner: string;
  costDZD: number;
  billingCycleDays: number;
  cycleLabel: string;
  status: 'waiting_liquidity' | 'due_pending_liquidity' | 'active_auto_renewed';
  lastPaidAtIso: string | null;
  nextDueAtIso: string;
  nextDueDateDisplay: string;
  daysRemaining: number;
  isDueOrExpired: boolean;
  withinLeadWindow: boolean;
  autoScheduleEnabled: boolean;
  scheduleCadence: DomainGoogleScheduleCadence;
  leadDaysBeforeExpiry: number;
  autoRenewCount: number;
  lastReceiptId: string | null;
  mandatoryLegalLaw: string;
}

export interface DomainGoogleSmartVerificationItem {
  obligationId: string;
  title: string;
  serviceType: 'domain_dz' | 'domain_com' | 'google_cloud' | 'google_gemini';
  partner: string;
  costDZD: number;
  nextDueDateDisplay: string;
  daysRemaining: number;
  isDueOrExpired: boolean;
  withinLeadWindow: boolean;
  coverageFromReserveDZD: number;
  coverageFromCollectedBalanceDZD: number;
  shortfallDZD: number;
  smartStatus: DomainGoogleSmartStatus;
  smartStatusLabelAr: string;
  actionRecommendationAr: string;
}

export interface DomainGoogleSmartVerificationReport {
  verificationId: string;
  verifiedAtIso: string;
  aiEngineUsed: 'gemini-4-hydrogen' | 'deterministic-smart-balance-expiry-engine';
  overallVerdict: 'ready_to_execute' | 'scheduled_healthy' | 'insufficient_balance';
  selectedIds: string[];
  fundingSource: DomainGoogleFundingSource;
  preserveMinThreshold: boolean;
  allowEarlyRenewal: boolean;
  totalSelectedCostDZD: number;
  payableCount: number;
  payableTotalCostDZD: number;
  reserveAvailableDZD: number;
  collectedBalanceAvailableDZD: number;
  combinedSpendableDZD: number;
  fundedFromReserveDZD: number;
  fundedFromCollectedBalanceDZD: number;
  postPaymentCollectedBalanceDZD: number;
  coveragePercent: number;
  meetsMinBaridiMobThresholdAfterPayment: boolean;
  minWithdrawalReserveDZD: number;
  threeMonthFreeExemptionActive: boolean;
  smartHeadlineAr: string;
  smartExplanationAr: string;
  smartWarningsAr: string[];
  smartRecommendationsAr: string[];
  items: DomainGoogleSmartVerificationItem[];
}

export interface DomainGoogleDirectPaymentReceipt {
  receiptId: string;
  executedAtIso: string;
  executedAtDisplay: string;
  obligationId: string;
  title: string;
  partner: string;
  domainName?: string;
  amountDZD: number;
  fundedFromReserveDZD: number;
  fundedFromCollectedBalanceDZD: number;
  remainingCollectedBalanceDZD: number;
  nextDueAtIso: string;
  nextDueDateDisplay: string;
  trigger: string;
  sha256Digest: string;
}

export interface DomainGoogleSchedulerConfig {
  globalAutoScheduleEnabled: boolean;
  defaultCadence: DomainGoogleScheduleCadence;
  defaultLeadDaysBeforeExpiry: number;
  fundingSource: DomainGoogleFundingSource;
  preserveMinBaridiMobThreshold: boolean;
  allowEarlyRenewal: boolean;
  lastScheduledSweepAtIso: string | null;
  updatedAtIso: string;
}

export interface DomainGoogleConsoleSnapshot {
  schedulerConfig: DomainGoogleSchedulerConfig;
  items: DomainGoogleObligationSchedule[];
  smartVerification: DomainGoogleSmartVerificationReport;
  directPaymentReceipts: DomainGoogleDirectPaymentReceipt[];
  balances: {
    collectedBalanceAvailableDZD: number;
    reserveAvailableDZD: number;
    combinedSpendableDZD: number;
    ownerRightsTransferredTotalDZD: number;
    threeMonthFreeExemptionActive: boolean;
  };
}

export type OffPlatformPaymentCategory =
  | 'off_platform_owner_payout'
  | 'real_domain_purchase'
  | 'gemini_4_hydrogen_ai_rights'
  | 'google_cloud_and_rights';

export type OffPlatformPaymentChannel =
  | 'baridimob_external'
  | 'ccp_external'
  | 'bank_rib_external'
  | 'visa_mastercard_google'
  | 'cash_hand_to_owner'
  | 'platform_treasury_reserve';

export interface OffPlatformOwnerConfirmedRecord {
  id: string;
  category: OffPlatformPaymentCategory;
  categoryLabelAr: string;
  title: string;
  providerOrRecipient: string;
  domainName?: string;
  amountDZD: number;
  paymentChannel: OffPlatformPaymentChannel;
  paymentChannelLabelAr: string;
  externalReferenceMasked: string;
  externalReceiptCode: string;
  agreementNotes: string;
  ownerAgreed: boolean;
  status: 'pending_owner_confirmation' | 'confirmed_permanent_locked';
  confirmedAtIso: string | null;
  confirmedAtDisplay: string | null;
  confirmationCode: string | null;
  lockedPermanent: boolean;
  geminiAiAuditSummaryAr: string;
  aiEngineUsed: 'gemini-4-hydrogen' | 'deterministic-owner-ledger-verifier';
  sha256Digest: string;
  createdAtIso: string;
  createdAtDisplay: string;
}

export interface OffPlatformOwnerLedgerSummary {
  totalCount: number;
  confirmedLockedCount: number;
  pendingConfirmationCount: number;
  confirmedTotalDZD: number;
  pendingTotalDZD: number;
  byCategory: Record<OffPlatformPaymentCategory, { count: number; confirmedDZD: number }>;
  vaultPersistedOnDisk: boolean;
  vaultLastSavedAtIso: string | null;
}

export interface LinkedPostalAccountRecord {
  id: string;
  method: 'baridimob' | 'ccp';
  methodLabelAr: string;
  maskedAccountReference: string;
  cle: string;
  holderName: string;
  wilaya: string;
  postalCenterName: string;
  verificationMode: 'baridimob_live_api' | 'algerie_poste_verified';
  gatewayReferenceId: string;
  legalComplianceVerified: boolean;
  legalStatusType: 'auto_entrepreneur' | 'eurl_sarl_cnrc' | 'etablissement_personne_physique';
  isDefault: boolean;
  linkedAtIso: string;
}

export interface BaridiMobGatewayStatus {
  liveGatewayConfigured: boolean;
  modeLabelAr: string;
  supportedChannels: Array<'baridimob' | 'ccp'>;
  ownerAuthVerified: boolean;
  legalActivationReady: boolean;
  minimumPayoutDZD: number;
  smsGatewayConfigured?: boolean;
  authorizedPhoneMasked?: string;
  lastSmsDeliveryMode?: string;
  manualWithdrawalAllowed?: boolean;
  autoWithdrawalAllowed?: boolean;
}

export interface AnaeAutoEntrepreneurCardSummary {
  bound: boolean;
  autoBoundByAi: boolean;
  aiEngineUsed: 'gemini-4-hydrogen' | 'algerian-anae-rule-engine';
  aiConfidenceScore: number;
  maskedCardNumber: string;
  hasCardHash: boolean;
  holderNameMasked: string;
  wilaya: string;
  anaeActivityCode: string;
  anaeActivityLabelAr: string;
  annualTurnoverCeilingDZD: number;
  currentAnnualTurnoverDZD: number;
  remainingCeilingDZD: number;
  ceilingUsedPct: number;
  ifuTaxRatePct: number;
  estimatedAnnualIfuTaxDZD: number;
  threeMonthFreeExemptionActive: boolean;
  casnosSocialSecurityLabelAr: string;
  hasNinBound: boolean;
  maskedNin: string;
  hasTaxIdBound: boolean;
  maskedTaxIdNif: string;
  expiryDate: string;
  aiExtractionSummaryAr: string;
  aiComplianceVerdictAr: string;
  aiRecommendationsAr: string[];
  boundAtIso: string | null;
}


