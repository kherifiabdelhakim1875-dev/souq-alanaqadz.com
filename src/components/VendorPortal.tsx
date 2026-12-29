import React, { useState } from 'react';
import { 
  Building2, 
  Calculator, 
  PlusCircle, 
  CheckCircle2, 
  Package, 
  DollarSign, 
  ShieldAlert, 
  FileText,
  Percent,
  Wallet,
  Scale,
  ArrowDownToLine,
  Printer,
  Landmark,
  RefreshCw,
  BellRing,
  Store,
  Copy,
  Check,
  ExternalLink,
  Camera,
  Sliders,
  Phone,
  MessageCircle,
  Globe,
  Upload,
  Image as ImageIcon,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { Product, Order, ClothingCategory, SaleType, VendorPayoutRecord, MerchantSocialLinks } from '../types';
import { ALGERIAN_WILAYAS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { 
  validateAlgerianBaridiMobRip, 
  validateAlgerianCcp, 
  validateAlgerianBankRib,
  calculateWeightedAlgerianCcpKey,
  calculateAlgerianRibRipKey,
  numberToArabicWordsDZD 
} from '../utils/algerianBanking';
import { validateClothingOnlyProduct } from '../utils/clothingLegalAuthorization';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';
import {
  getPrivilegedAuthHeaders,
  getInMemoryMerchantSessionToken,
  getInMemoryOwnerSessionToken,
  setInMemoryMerchantSessionToken,
  clearInMemoryMerchantSessionToken,
} from '../utils/ownerSecurity';
import { MerchantLicensedPhotoSpace } from './MerchantLicensedPhotoSpace';
import { MerchantImageStudioModal } from './MerchantImageStudioModal';
import { VendorProductMediaAndContactModal } from './VendorProductMediaAndContactModal';
import { MerchantStoreScoreBars } from './MerchantComplianceProgressBar';
import { LoadingSkeleton } from './LoadingSkeleton';
import { runPrePublishVerificationAudit } from '../utils/offlineContinuityEngine';
import { PrePublishAuditCard } from './PrePublishAuditCard';
import {
  COMMISSION_CONFIG_UPDATED_EVENT,
  DEFAULT_PLATFORM_COMMISSION_CONFIG,
  calculateCommissionBreakdown,
  getActiveCommissionConfig,
  saveActiveCommissionConfig,
} from '../config/marketplaceConfig';
import { VendorEditOrReplaceProductModal } from './VendorEditOrReplaceProductModal';
const MerchantClothingJournalAndBuyerPreviewHub = React.lazy(() =>
  import('./MerchantClothingJournalAndBuyerPreviewHub').then((m) => ({
    default: m.MerchantClothingJournalAndBuyerPreviewHub,
  }))
);

type VendorPortalTab = 'photo-space' | 'clothing-journal' | 'calculator' | 'add-product' | 'inventory' | 'payouts' | 'charter';

interface VendorPortalProps {
  products: Product[];
  orders?: Order[];
  activeUserSession?: {
    role?: string;
    name?: string;
    phone?: string;
    wilaya?: string;
    storeVendorId?: string;
  } | null;
  isOwnerAuthenticated?: boolean;
  onOpenLoginModal?: (role?: 'merchant' | 'buyer') => void;
  onAddProduct: (product: Product) => void;
  onUpdateProduct?: (product: Product) => void;
  onOpenPublishModal?: () => void;
  onOpenDedicatedStore?: (vendorId: string) => void;
  onSelectProduct?: (product: Product) => void;
  onOpenSmartNotificationsHub?: () => void;
  unreadNotificationsCount?: number;
  requestedSubTab?: VendorPortalTab;
  requestedSubTabNonce?: number;
}

export const VendorPortal: React.FC<VendorPortalProps> = ({ 
  products,
  orders = [],
  activeUserSession,
  isOwnerAuthenticated = false,
  onOpenLoginModal,
  onAddProduct,
  onUpdateProduct,
  onOpenPublishModal,
  onOpenDedicatedStore,
  onSelectProduct,
  onOpenSmartNotificationsHub,
  unreadNotificationsCount = 0,
  requestedSubTab,
  requestedSubTabNonce = 0
}) => {
  const [activeTab, setActiveTab] = useState<VendorPortalTab>(requestedSubTab || 'inventory');
  React.useEffect(() => {
    if (requestedSubTab) {
      setActiveTab(requestedSubTab);
    }
  }, [requestedSubTab, requestedSubTabNonce]);
  const [copiedStoreId, setCopiedStoreId] = useState<string | null>(null);
  const [editingOrReplacingProduct, setEditingOrReplacingProduct] = useState<Product | null>(null);
  const [stockSavedId, setStockSavedId] = useState<string | null>(null);

  const isMerchantSignedIn =
    isOwnerAuthenticated ||
    activeUserSession?.role === 'merchant' ||
    Boolean(getInMemoryMerchantSessionToken());
  const activeVendorId = isOwnerAuthenticated
    ? null
    : activeUserSession?.storeVendorId || (isMerchantSignedIn ? 'v-01' : null);

  // Strictly isolate inventory & orders to the authenticated merchant only (Owner sees all)
  const visibleProducts = React.useMemo(() => {
    if (isOwnerAuthenticated) return products;
    if (!activeVendorId) return [];
    return products.filter((p) => p.vendorId === activeVendorId);
  }, [products, isOwnerAuthenticated, activeVendorId]);

  const merchantProductIds = React.useMemo(
    () => new Set(visibleProducts.map((p) => p.id)),
    [visibleProducts]
  );

  const merchantOrders = React.useMemo(() => {
    if (isOwnerAuthenticated) return orders;
    if (!activeVendorId) return [];
    return orders.filter((o) => merchantProductIds.has(o.productId));
  }, [orders, isOwnerAuthenticated, activeVendorId, merchantProductIds]);

  // Delivered & Paid orders eligible for withdrawal ONLY after auto commission deduction
  const confirmedDeliveredOrders = React.useMemo(
    () =>
      merchantOrders.filter(
        (o) => o.status === 'delivered_inspected' || o.status === 'settled'
      ),
    [merchantOrders]
  );

  const pendingOrdersCount = React.useMemo(
    () =>
      merchantOrders.filter(
        (o) =>
          o.status !== 'delivered_inspected' &&
          o.status !== 'settled' &&
          o.status !== 'disputed'
      ).length,
    [merchantOrders]
  );

  // Vendor Real Payouts State (Persisted across tab switches & reloads)
  const DEFAULT_VENDOR_AVAILABLE_BALANCE = 104200;
  const DEFAULT_VENDOR_WITHDRAWN_TOTAL = 80000;
  const DEFAULT_VENDOR_PAYOUT_HISTORY: VendorPayoutRecord[] = [
    {
      id: 'PAY-DZ-8812',
      vendorId: 'v-01',
      vendorName: 'أتيليه المتيجة للأزياء الرجالية',
      timestamp: '2026-10-21 14:20',
      amountDZD: 80000,
      amountInWordsArabic: 'فقط ثمانون ألف دينار جزائري تماماً لا غير',
      method: 'baridimob',
      accountReference: 'RIP: 00799999••••••••4455 (محجوب بالقانون 18-07)',
      status: 'transferred_successfully',
      transactionReference: 'BARIDI-DZ-TX-77192',
      associatedOrdersCount: 6
    }
  ];

  const [vendorAvailableBalance, setVendorAvailableBalance] = useState<number>(() => {
    if (typeof window === 'undefined') return DEFAULT_VENDOR_AVAILABLE_BALANCE;
    try {
      const saved = localStorage.getItem('dz_vendor_available_balance_v1');
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // non-fatal storage access error
    }
    return DEFAULT_VENDOR_AVAILABLE_BALANCE;
  });
  const [vendorWithdrawnTotal, setVendorWithdrawnTotal] = useState<number>(() => {
    if (typeof window === 'undefined') return DEFAULT_VENDOR_WITHDRAWN_TOTAL;
    try {
      const saved = localStorage.getItem('dz_vendor_withdrawn_total_v1');
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // non-fatal storage access error
    }
    return DEFAULT_VENDOR_WITHDRAWN_TOTAL;
  });
  const vendorTotalEarned = Math.max(
    DEFAULT_VENDOR_AVAILABLE_BALANCE + DEFAULT_VENDOR_WITHDRAWN_TOTAL,
    vendorAvailableBalance + vendorWithdrawnTotal
  );

  const [payoutMethod, setPayoutMethod] = useState<'baridimob' | 'ccp' | 'bank_transfer'>('baridimob');
  const [payoutAccount, setPayoutAccount] = useState<string>('');
  const [payoutCcpKey, setPayoutCcpKey] = useState<string>('');
  const [payoutAmount, setPayoutAmount] = useState<number>(() =>
    Math.min(40000, vendorAvailableBalance > 0 ? vendorAvailableBalance : 0)
  );
  const [vendorAuthPhone, setVendorAuthPhone] = useState<string>('');
  const [hasPrivilegedPayoutSession, setHasPrivilegedPayoutSession] = useState<boolean>(() =>
    Boolean(getInMemoryMerchantSessionToken() || getInMemoryOwnerSessionToken())
  );
  const [isSubmittingPayout, setIsSubmittingPayout] = useState<boolean>(false);
  const [payoutValidationError, setPayoutValidationError] = useState<string | null>(null);
  const [payoutSuccessBanner, setPayoutSuccessBanner] = useState<VendorPayoutRecord | null>(null);
  const [payoutReceipt, setPayoutReceipt] = useState<VendorPayoutRecord | null>(null);
  const [vendorPayoutHistory, setVendorPayoutHistory] = useState<VendorPayoutRecord[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_VENDOR_PAYOUT_HISTORY;
    try {
      const saved = localStorage.getItem('dz_vendor_payout_history_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // non-fatal storage parse error
    }
    return DEFAULT_VENDOR_PAYOUT_HISTORY;
  });
  const payoutInFlightRef = React.useRef<boolean>(false);

  React.useEffect(() => {
    const syncAuth = () => {
      setHasPrivilegedPayoutSession(
        Boolean(getInMemoryMerchantSessionToken() || getInMemoryOwnerSessionToken())
      );
    };
    window.addEventListener('dz_owner_security_state_changed', syncAuth);
    window.addEventListener('dz_merchant_security_state_changed', syncAuth);
    return () => {
      window.removeEventListener('dz_owner_security_state_changed', syncAuth);
      window.removeEventListener('dz_merchant_security_state_changed', syncAuth);
    };
  }, []);

  // Live Configurable Platform Commission Rate (إعدادات الأدمن لنسبة العمولة البرمجية الثابتة)
  const [commissionConfig, setCommissionConfig] = useState(() => getActiveCommissionConfig());
  const [showAdminCommissionSettings, setShowAdminCommissionSettings] = useState(false);
  const [adminRetailPctInput, setAdminRetailPctInput] = useState<string>(() =>
    String(getActiveCommissionConfig().retailCommissionPct)
  );
  const [adminWholesalePctInput, setAdminWholesalePctInput] = useState<string>(() =>
    String(getActiveCommissionConfig().wholesaleCommissionPct)
  );
  const [adminCommissionSavedMsg, setAdminCommissionSavedMsg] = useState(false);

  React.useEffect(() => {
    const syncCommCfg = () => {
      const latest = getActiveCommissionConfig();
      setCommissionConfig(latest);
      setAdminRetailPctInput(String(latest.retailCommissionPct));
      setAdminWholesalePctInput(String(latest.wholesaleCommissionPct));
    };
    window.addEventListener(COMMISSION_CONFIG_UPDATED_EVENT, syncCommCfg);
    return () => window.removeEventListener(COMMISSION_CONFIG_UPDATED_EVENT, syncCommCfg);
  }, []);

  const handleSaveAdminCommissionConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = saveActiveCommissionConfig({
      retailCommissionPct: Number(adminRetailPctInput),
      wholesaleCommissionPct: Number(adminWholesalePctInput),
    });
    setCommissionConfig(saved);
    setAdminRetailPctInput(String(saved.retailCommissionPct));
    setAdminWholesalePctInput(String(saved.wholesaleCommissionPct));
    setAdminCommissionSavedMsg(true);
    window.setTimeout(() => setAdminCommissionSavedMsg(false), 2500);
  };

  // Calculator State synced with Admin Variable
  const [calcPrice, setCalcPrice] = useState<number>(35000);
  const [calcType, setCalcType] = useState<SaleType>('wholesale');
  const [calcCategory, setCalcCategory] = useState<ClothingCategory>('men');
  const [isTraditionalLuxury, setIsTraditionalLuxury] = useState<boolean>(false);

  let commissionPct =
    calcType === 'wholesale'
      ? commissionConfig.wholesaleCommissionPct
      : commissionConfig.retailCommissionPct;
  if (calcType === 'retail' && isTraditionalLuxury) {
    commissionPct = Math.max(0.5, Math.round((commissionPct - 0.5) * 10) / 10);
  }
  const commissionRate = commissionPct / 100;

  const safeCalcPrice = Number.isFinite(calcPrice) && calcPrice > 0 ? calcPrice : 0;
  const commissionBreakdown = calculateCommissionBreakdown(safeCalcPrice, commissionPct);
  const commissionAmountDZD = commissionBreakdown.commissionAmountDZD;
  const netVendorPayoutDZD = commissionBreakdown.netSellerPayoutDZD;

  // Competitor comparison calculations
  const competitorFeeDZD = Math.round(safeCalcPrice * 0.12); // Jumia / Other 12%
  const merchantSavingsDZD = competitorFeeDZD - commissionAmountDZD;

  // New Product Form State
  const [formFreePublishMode, setFormFreePublishMode] = useState(true);
  const [formOptionalLinks, setFormOptionalLinks] = useState<Array<{ label: string; url: string }>>([]);
  const [formOptLinkLabel, setFormOptLinkLabel] = useState('');
  const [formOptLinkUrl, setFormOptLinkUrl] = useState('');
  const [formOptLinkError, setFormOptLinkError] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<ClothingCategory>('men');
  const [formSaleType, setFormSaleType] = useState<SaleType>('retail');
  const [formPrice, setFormPrice] = useState<number>(3500);
  const [formMinPack, setFormMinPack] = useState<number>(12);
  const [formPackDesc, setFormPackDesc] = useState('كرتون جملة يضم 12 قطعة مقاسات متسلسلة');
  const [formFabric, setFormFabric] = useState('قطن جزائري 100%');
  const [formWilaya, setFormWilaya] = useState('19 - سطيف');
  const [formVendorName, setFormVendorName] = useState('مؤسسة النور للألبسة');
  const [formStock, setFormStock] = useState<number>(20);
  const [formSizes, setFormSizes] = useState('S, M, L, XL');
  const [formColors, setFormColors] = useState('أسود, كحلي, رمادي');
  const [formDesc, setFormDesc] = useState('');
  const [formPhone, setFormPhone] = useState('0550 88 99 11');
  const [formWhatsapp, setFormWhatsapp] = useState('213550889911');
  const [formFacebook, setFormFacebook] = useState('');
  const [formInstagram, setFormInstagram] = useState('');
  const [formTiktok, setFormTiktok] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formImages, setFormImages] = useState<string[]>([
    '/src/assets/images/mens_blazer_suit_1794586805012.jpg',
    '/src/assets/images/mens_denim_jeans_1794586804577.jpg',
  ]);
  const [formStudioIdx, setFormStudioIdx] = useState<number | null>(null);
  const [isCompressingFormImages, setIsCompressingFormImages] = useState(false);
  const [isPublishingForm, setIsPublishingForm] = useState(false);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [formSuccessMessage, setFormSuccessMessage] = useState(false);
  const [editingProductMedia, setEditingProductMedia] = useState<Product | null>(null);
  const formPhotoInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleUploadFormPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, 6 - formImages.length));
    if (files.length === 0) return;

    setIsCompressingFormImages(true);
    setFormErrorMessage(null);
    try {
      const converted = await Promise.all(
        files.map(
          (file) =>
            new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
              reader.onload = () => {
                const img = new window.Image();
                img.onerror = () => reject(new Error('صيغة الصورة غير صالحة'));
                img.onload = () => {
                  const scale = Math.min(1, 900 / Math.max(img.width, img.height));
                  const w = Math.max(1, Math.round(img.width * scale));
                  const h = Math.max(1, Math.round(img.height * scale));
                  const canvas = document.createElement('canvas');
                  canvas.width = w;
                  canvas.height = h;
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return resolve(String(reader.result || ''));
                  ctx.drawImage(img, 0, 0, w, h);
                  resolve(canvas.toDataURL('image/jpeg', 0.84));
                };
                img.src = String(reader.result || '');
              };
              reader.readAsDataURL(file);
            })
        )
      );
      setFormImages((prev) => [...prev, ...converted].slice(0, 6));
    } catch (err: any) {
      setFormErrorMessage(err?.message || 'تعذر معالجة الصور المرفوعة.');
    } finally {
      setIsCompressingFormImages(false);
    }
  };

  const formPrePublishAudit = React.useMemo(
    () =>
      runPrePublishVerificationAudit({
        productName: formName,
        fabric: formFreePublishMode ? (formFabric.trim() || 'نسيج ملابس معتمد') : formFabric,
        description: formDesc,
        packDescription: formSaleType === 'wholesale' ? formPackDesc : undefined,
        saleType: formSaleType,
        priceDZD: formPrice,
        minPack: formMinPack,
        stock: formStock,
        commissionRate:
          (formSaleType === 'wholesale'
            ? commissionConfig.wholesaleCommissionPct
            : commissionConfig.retailCommissionPct) / 100,
        phone: formFreePublishMode ? '' : formPhone,
        whatsapp: formFreePublishMode ? '' : formWhatsapp,
        sizes: formSizes,
        freePublishMode: formFreePublishMode,
      }),
    [formName, formFabric, formDesc, formPackDesc, formSaleType, formPrice, formMinPack, formStock, formPhone, formWhatsapp, formSizes, formFreePublishMode, commissionConfig]
  );

  const handleAutoFixFormAudit = () => {
    setFormName(formPrePublishAudit.sanitizedFields.name);
    setFormFabric(formPrePublishAudit.sanitizedFields.fabric);
    if (formDesc.trim()) {
      setFormDesc(formPrePublishAudit.sanitizedFields.description);
    }
    if (formPrePublishAudit.sanitizedFields.packDescription) {
      setFormPackDesc(formPrePublishAudit.sanitizedFields.packDescription);
    }
    if (formPrePublishAudit.sanitizedFields.normalizedPhone) {
      setFormPhone(formPrePublishAudit.sanitizedFields.normalizedPhone);
    }
    if (formPrePublishAudit.sanitizedFields.normalizedWhatsapp) {
      setFormWhatsapp(formPrePublishAudit.sanitizedFields.normalizedWhatsapp);
    }
  };

  const handleAddFormOptionalLink = () => {
    setFormOptLinkError(null);
    const raw = formOptLinkUrl.trim();
    if (!raw) return;
    const safe = sanitizeExternalHttpUrl(raw);
    if (!safe) {
      setFormOptLinkError('يرجى إدخال رابط موقع صالح يبدأ بـ https:// أو اسم نطاق صحيح.');
      return;
    }
    const cleanLabel = formOptLinkLabel.trim() || 'رابط عرض التاجر';
    setFormOptionalLinks((prev) =>
      prev.some((x) => x.url === safe) ? prev : [...prev, { label: cleanLabel, url: safe }].slice(0, 6)
    );
    setFormOptLinkLabel('');
    setFormOptLinkUrl('');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrorMessage(null);
    setFormSuccessMessage(false);
    if (!formName.trim()) return;

    const effectiveFabric = formFreePublishMode
      ? (formFabric.trim() || 'نسيج ملابس معتمد')
      : formFabric.trim();

    const clothingCheck = validateClothingOnlyProduct(formName, formDesc, effectiveFabric);
    if (!clothingCheck.isValid || !formPrePublishAudit.canPublish) {
      setFormErrorMessage(formPrePublishAudit.hardErrors[0]?.messageAr || clothingCheck.reason);
      return;
    }
    if (!formFreePublishMode && formImages.length === 0) {
      setFormErrorMessage('يرجى إرفاق صورة ملابس واحدة على الأقل.');
      return;
    }

    const mergedOptionalLinks = [...formOptionalLinks];
    if (formOptLinkUrl.trim()) {
      const safePending = sanitizeExternalHttpUrl(formOptLinkUrl.trim());
      if (!safePending) {
        setFormErrorMessage('الرابط الإضافي غير صالح — يرجى إدخال رابط يبدأ بـ https:// أو تركه فارغاً.');
        return;
      }
      if (!mergedOptionalLinks.some((x) => x.url === safePending)) {
        mergedOptionalLinks.push({
          label: formOptLinkLabel.trim() || 'رابط عرض التاجر',
          url: safePending,
        });
      }
    }

    const normalizeSocial = (raw: string) => sanitizeExternalHttpUrl(raw) || undefined;

    const vendorSocialLinks: MerchantSocialLinks = {};
    if (formFreePublishMode) {
      if (mergedOptionalLinks.length > 0) {
        vendorSocialLinks.website = mergedOptionalLinks[0].url;
        const fbLink = mergedOptionalLinks.find((l) => /facebook\.com|fb\.com/i.test(l.url))?.url;
        const igLink = mergedOptionalLinks.find((l) => /instagram\.com/i.test(l.url))?.url;
        const ttLink = mergedOptionalLinks.find((l) => /tiktok\.com/i.test(l.url))?.url;
        if (fbLink) vendorSocialLinks.facebook = fbLink;
        if (igLink) vendorSocialLinks.instagram = igLink;
        if (ttLink) vendorSocialLinks.tiktok = ttLink;
      }
    } else {
      const fb = normalizeSocial(formFacebook);
      const ig = normalizeSocial(formInstagram);
      const tt = normalizeSocial(formTiktok);
      const web = normalizeSocial(formWebsite);
      if (fb) vendorSocialLinks.facebook = fb;
      if (ig) vendorSocialLinks.instagram = ig;
      if (tt) vendorSocialLinks.tiktok = tt;
      if (web) vendorSocialLinks.website = web;
    }

    const categoryDefaultImg =
      formCategory === 'women'
        ? '/src/assets/images/womens_crepe_abaya_1794586805831.jpg'
        : formCategory === 'kids'
          ? '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg'
          : '/src/assets/images/mens_blazer_suit_1794586805012.jpg';

    const effectiveGallery =
      formImages.length > 0
        ? formFreePublishMode && formImages[0] === '/src/assets/images/mens_blazer_suit_1794586805012.jpg'
          ? [categoryDefaultImg, ...formImages.slice(1)]
          : formImages
        : [categoryDefaultImg];

    const formCommission =
      (formSaleType === 'wholesale'
        ? commissionConfig.wholesaleCommissionPct
        : commissionConfig.retailCommissionPct) / 100;

    const newProd: Product = {
      id: `prod-vendor-${Date.now()}`,
      name: formPrePublishAudit.sanitizedFields.name || formName.trim(),
      category: formCategory,
      categoryLabel: formCategory === 'men' ? 'ملابس رجالية' : formCategory === 'women' ? 'ملابس نسائية' : 'ملابس أطفال وأولاد',
      saleType: formSaleType,
      retailPriceDZD: formSaleType === 'retail' ? formPrice : Math.round(formPrice / (formMinPack || 12) * 1.3),
      wholesalePriceDZD: formSaleType === 'wholesale' ? formPrice : undefined,
      wholesaleMinPack: formSaleType === 'wholesale' ? formMinPack : undefined,
      packDescription: formSaleType === 'wholesale' ? (formPrePublishAudit.sanitizedFields.packDescription || formPackDesc) : undefined,
      commissionRate: formCommission,
      fabric: formPrePublishAudit.sanitizedFields.fabric || effectiveFabric,
      originWilaya: formWilaya,
      vendorName: formVendorName.trim() || activeUserSession?.name || 'متجر ملابس مستقل',
      vendorId: activeVendorId || 'v-01',
      vendorPhone: formFreePublishMode ? undefined : (formPrePublishAudit.sanitizedFields.normalizedPhone || formPhone.trim()),
      vendorWhatsapp: formFreePublishMode ? undefined : (formPrePublishAudit.sanitizedFields.normalizedWhatsapp || formWhatsapp.replace(/\D/g, '') || formPhone.replace(/\D/g, '')),
      vendorSocialLinks: Object.keys(vendorSocialLinks).length > 0 ? vendorSocialLinks : undefined,
      optionalLinks: mergedOptionalLinks.length > 0 ? mergedOptionalLinks : undefined,
      freeMerchantPublish: formFreePublishMode,
      stock: formPrePublishAudit.numbersSummary.stock,
      sizes: formSizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors: formColors.split(/[،,]/).map((c) => c.trim()).filter(Boolean),
      image: effectiveGallery[0],
      galleryImages: effectiveGallery,
      description: formDesc.trim() || `ملبوسات عالية الجودة مصنوعة من خامة ${effectiveFabric} متوفرة للتسليم الفوري مع إمكانية المعاينة قبل الدفع.`,
      isArtisanalLuxury: false,
      clothingOnlyCertified: true,
      law1805Compliant: true,
      cnrcTextileCode: '501.102',
    };

    setIsPublishingForm(true);
    try {
      const res = await fetch('/api/products/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: newProd }),
      });
      const data = await safeReadJsonBody<{ success?: boolean; product?: Product; error?: string }>(res);
      if (!res.ok || !data?.success) {
        setFormErrorMessage(data?.error || 'تعذر نشر السلعة؛ يرجى التأكد من الامتثال للقانون 18-05.');
        return;
      }
      const saved = data.product ? { ...newProd, ...data.product } : newProd;
      onAddProduct(saved);
      setFormSuccessMessage(true);
      setFormName('');
      setFormDesc('');
      setFormOptionalLinks([]);
      setFormOptLinkLabel('');
      setFormOptLinkUrl('');
      setTimeout(() => setFormSuccessMessage(false), 3500);
    } catch {
      setFormErrorMessage('تعذر الاتصال بالخادم حالياً.');
    } finally {
      setIsPublishingForm(false);
    }
  };

  return (
    <div className="py-10 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Banner: Vendor Independence & Ultra-Competitive Commission */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 uppercase tracking-wider">
                <span>بوابة البائعين والورشات الجزائرية</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700 font-extrabold">أقل عمولة في الجزائر (1.5% - 3%)</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-bold">نشر ملابس + تعديل صور + روابط اتصال</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                بوابة البائعين: مساحة نشر سلع الملابس، تعديل الصور وروابط الاتصال المباشر 🇩🇿
              </h1>
              <p className="text-sm text-stone-600 max-w-3xl leading-relaxed">
                مساحة خاصة للبائعين وورشات الخياطة لنشر سلع الملابس بالصور المتعددة، وتعديل الصور في الاستوديو (القص والإضاءة وختم المتجر)، وربط كل سلعة بروابط الاتصال المباشر بالبائع (الهاتف، واتساب، فيسبوك، إنستغرام، تيك توك وصفحة المتجر) مع عمولة رمزية 1.5% للجملة و3% للتجزئة.
              </p>
            </div>

            {/* Quick Action Buttons + Stats */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {onOpenDedicatedStore && (
                <button
                  onClick={() => onOpenDedicatedStore('v-01')}
                  className="px-4 py-3 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
                >
                  <Building2 className="w-4 h-4 text-amber-400" />
                  <span>معاينة صفحة متجري ورقم هاتفي</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('photo-space')}
                className="px-4 py-3 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4 text-amber-300" />
                <span>مساحة نشر صور السلع المطلوبة والمرخصة</span>
              </button>

              {onOpenPublishModal && (
                <button
                  onClick={onOpenPublishModal}
                  className="px-4 py-3 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4 text-stone-950" />
                  <span>نشر سريع بنافذة منبثقة</span>
                </button>
              )}

              {onOpenSmartNotificationsHub && (
                <button
                  type="button"
                  onClick={onOpenSmartNotificationsHub}
                  className="px-4 py-3 bg-stone-900 hover:bg-stone-800 text-white text-xs font-black rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 border border-stone-800"
                >
                  <BellRing className="w-4 h-4 text-amber-400" />
                  <span>لوحة الإشعارات والتصفية الذكية</span>
                  {unreadNotificationsCount > 0 && (
                    <span className="bg-emerald-500 text-stone-950 text-[10px] font-mono tabular-nums font-black px-1.5 py-0.5 rounded-full">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>
              )}

              {/* Competitive Stats Pill */}
              <div className="flex items-center gap-3 bg-emerald-50/80 p-3 rounded-xl border border-emerald-200">
                <div className="text-right">
                  <span className="text-[11px] text-emerald-800 block">عمولة الجملة</span>
                  <span className="text-xl font-black text-emerald-950 tabular-nums">1% - 1.5%</span>
                </div>
                <div className="h-7 w-px bg-emerald-200" />
                <div className="text-right">
                  <span className="text-[11px] text-emerald-800 block">عمولة التجزئة</span>
                  <span className="text-xl font-black text-emerald-950 tabular-nums">3%</span>
                </div>
                <div className="h-7 w-px bg-emerald-200" />
                <div className="text-right">
                  <span className="text-[11px] text-amber-800 block">ربح التاجر</span>
                  <span className="text-xl font-black text-amber-950 tabular-nums">97% - 99%</span>
                </div>
              </div>
            </div>

          </div>

          {/* Direct Verified Store Entry Links Bar — Owner Only (prevents cross-merchant visibility) */}
          {isOwnerAuthenticated && onOpenDedicatedStore && (
            <div className="mt-6 pt-5 border-t border-stone-100">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-stone-900">
                  <Store className="w-4 h-4 text-amber-600" />
                  <span>روابط الدخول المباشر للمتاجر المعتمدة (خاص بالأدمن فقط)</span>
                </div>
                <span className="text-[11px] text-stone-500 font-semibold">
                  اضغط للدخول الفوري إلى صفحة أي متجر أو انسخ رابطه المباشر
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {Object.values(ALGERIAN_MERCHANT_PROFILES).slice(0, 8).map((store) => {
                  const storeUrl =
                    typeof window !== 'undefined' && window.location.origin
                      ? `${window.location.origin}?store=${store.id}`
                      : `?store=${store.id}`;
                  const isCopied = copiedStoreId === store.id;
                  return (
                    <div
                      key={store.id}
                      className="flex flex-col justify-between gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 hover:border-amber-400 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenDedicatedStore(store.id)}
                          className="text-right min-w-0 flex-1 group"
                        >
                          <div className="text-xs font-extrabold text-stone-900 group-hover:text-amber-700 truncate flex items-center gap-1">
                            <span className="truncate">{store.storeName}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 text-stone-400 group-hover:text-amber-600" />
                          </div>
                          <div className="text-[10px] text-stone-500 font-mono truncate">
                            ?store={store.id} · {store.wilaya}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(storeUrl).catch(() => {});
                            }
                            setCopiedStoreId(store.id);
                            setTimeout(() => setCopiedStoreId(null), 2000);
                          }}
                          className="p-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 shrink-0"
                          title={`نسخ رابط دخول ${store.storeName}`}
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <MerchantStoreScoreBars
                        compact
                        layout="stack"
                        reputationScore={store.reputationScore}
                        cmComplianceRate={store.cmComplianceRate}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navigation Sub-Tabs */}
          <div className="mt-8 pt-6 border-t border-stone-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('photo-space')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'photo-space'
                  ? 'bg-stone-900 text-amber-300 font-black shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>مساحة نشر صور السلع المطلوبة والمرخصة</span>
            </button>

            <button
              onClick={() => setActiveTab('clothing-journal')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'clothing-journal'
                  ? 'bg-emerald-700 text-white font-black shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>كتابة التاجر ونشر صور الملابس</span>
            </button>

            <button
              onClick={() => setActiveTab('calculator')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'calculator'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>حاسبة أرباح التاجر وعمولة المنصة</span>
            </button>

            <button
              onClick={() => setActiveTab('add-product')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'add-product'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>إدراج سلعة ملابس جديدة</span>
            </button>

            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'inventory'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>المخزون المعروض وسجل المبيعات</span>
            </button>

            <button
              onClick={() => setActiveTab('payouts')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'payouts'
                  ? 'bg-amber-400 text-stone-950 font-black shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>رصيد التاجر وسحب الأرباح المؤكدة</span>
            </button>

            <button
              onClick={() => setActiveTab('charter')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'charter'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>ميثاق استقلالية البائع والحياد</span>
            </button>
          </div>
        </div>

        {/* Strict Merchant Isolation Gate: Seller must sign in to view only their own store & data */}
        {!isMerchantSignedIn && activeTab !== 'calculator' && activeTab !== 'charter' && (
          <div className="mt-8 bg-white rounded-2xl border border-stone-200 p-8 sm:p-10 text-center max-w-2xl mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center mx-auto">
              <Store className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-stone-950">
              تسجيل الدخول للوحة التاجر أو الحرفي الخاصة بك
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              حمايةً للخصوصية وسرية بيانات كل بائع (الحسابات، الأرباح، والمخزون)، يجب تسجيل الدخول أو إنشاء حساب تاجر أو حرفي للوصول إلى لوحتك الخاصة فقط دون رؤية بيانات باقي التجار.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenLoginModal?.('merchant')}
                className="px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-black transition-colors cursor-pointer"
              >
                تسجيل الدخول / إنشاء حساب تاجر أو حرفي
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('calculator')}
                className="px-5 py-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors cursor-pointer"
              >
                معاينة حاسبة العمولة
              </button>
            </div>
          </div>
        )}

        {/* TAB 0: MERCHANT LICENSED & REQUESTED PHOTO SPACE */}
        {activeTab === 'photo-space' && isMerchantSignedIn && (
          <div className="mt-8">
            <MerchantLicensedPhotoSpace
              products={products}
              onProductPublished={onAddProduct}
              onProductUpdated={onUpdateProduct}
              onSelectProduct={onSelectProduct}
              onOpenStore={onOpenDedicatedStore}
            />
          </div>
        )}

        {/* TAB 0B: MERCHANT-ONLY CLOTHING WRITING & PHOTO JOURNAL */}
        {activeTab === 'clothing-journal' && isMerchantSignedIn && (
          <div className="mt-8">
            <React.Suspense
              fallback={<LoadingSkeleton variant="compact" label="جارٍ فتح فضاء الكتابة ونشر صور الملابس..." />}
            >
              <MerchantClothingJournalAndBuyerPreviewHub
                products={products}
                initialMode="merchant_writer"
                onProductPublished={onAddProduct}
                onSelectProduct={onSelectProduct}
                onOpenMerchantStore={onOpenDedicatedStore}
              />
            </React.Suspense>
          </div>
        )}

        {/* TAB 1: COMMISSION CALCULATOR */}
        {activeTab === 'calculator' && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Input Controls */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  احسب صافي أرباحك وعمولة المنصة مسبقاً بكل شفافية
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  حدد سعر بيع السلعة ونوعها لمعرفة المبلغ الدقيق الذي سيحول إلى حسابك بالدينار الجزائري (DZD).
                </p>
              </div>

              {/* Price input & presets */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">
                  سعر البيع المقترح بالدينار الجزائري (DZD):
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="500"
                    step="100"
                    value={calcPrice}
                    onChange={(e) => setCalcPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full pl-16 pr-4 py-3 text-lg font-extrabold bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900 tabular-nums"
                  />
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500">
                    د.ج DZD
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-2 mt-2.5">
                  <span className="text-[11px] text-stone-500 self-center">أمثلة شائعة:</span>
                  {[2500, 4800, 9500, 22800, 38000].map((pr) => (
                    <button
                      key={pr}
                      onClick={() => setCalcPrice(pr)}
                      className="px-2.5 py-1 text-xs bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md font-medium tabular-nums"
                    >
                      {pr.toLocaleString()} د.ج
                    </button>
                  ))}
                </div>
              </div>

              {/* Sale Type */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">
                  نوع البيع والتسويق:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { setCalcType('retail'); setIsTraditionalLuxury(false); }}
                    className={`p-3.5 rounded-xl border text-right transition-colors ${
                      calcType === 'retail'
                        ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                        : 'border-stone-200 bg-white text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    <span className="font-bold text-sm block">بيع بالتجزئة (قطعة)</span>
                    <span className={`text-[11px] block mt-0.5 ${calcType === 'retail' ? 'text-stone-300' : 'text-stone-500'}`}>
                      عمولة 3% فقط - توصيل فردي للمستهلك (تحتفظ بـ 97%)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setCalcType('wholesale'); setIsTraditionalLuxury(false); }}
                    className={`p-3.5 rounded-xl border text-right transition-colors ${
                      calcType === 'wholesale'
                        ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                        : 'border-stone-200 bg-white text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    <span className="font-bold text-sm block">بيع بالجملة (كرتون / سيري)</span>
                    <span className={`text-[11px] block mt-0.5 ${calcType === 'wholesale' ? 'text-stone-300' : 'text-stone-500'}`}>
                      أقل عمولة في الجزائر: 1.5% فقط (تحتفظ بـ 98.5% من مبيعاتك)
                    </span>
                  </button>
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">
                  فئة الملابس:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => { setCalcCategory('men'); setIsTraditionalLuxury(false); }}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border transition-colors ${
                      calcCategory === 'men' && !isTraditionalLuxury
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    ملابس رجالية
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCalcCategory('women'); setIsTraditionalLuxury(false); }}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border transition-colors ${
                      calcCategory === 'women' && !isTraditionalLuxury
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    ملابس نسائية
                  </button>
                  <button
                    type="button"
                    onClick={() => { setCalcCategory('kids'); setIsTraditionalLuxury(false); }}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border transition-colors ${
                      calcCategory === 'kids' && !isTraditionalLuxury
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    ملابس أولاد وأطفال
                  </button>
                </div>
              </div>

              {/* Luxury checkbox */}
              {calcType === 'retail' && (
                <div className="pt-2 border-t border-stone-100">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isTraditionalLuxury}
                      onChange={(e) => setIsTraditionalLuxury(e.target.checked)}
                      className="w-4 h-4 rounded text-stone-900 border-stone-300 focus:ring-stone-900"
                    />
                    <span className="text-xs font-semibold text-stone-800">
                      هذه القطعة زي تقليدي فاخر أو شغل يدوي حرفي (تخفيض تشجيعي 2.5% تحت سقف 3%)
                    </span>
                  </label>
                </div>
              )}

            </div>

            {/* Results & Financial Breakdown Card */}
            <div className="lg:col-span-5 bg-stone-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-lg">
              <div className="space-y-6">
                
                <div className="flex items-center justify-between border-b border-stone-800 pb-4">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-amber-400" />
                    <span className="text-sm font-bold text-stone-200">البيان المالي والمقارنة التنافسية</span>
                  </div>
                  <span className="text-xs bg-emerald-900 text-emerald-300 border border-emerald-700 font-bold px-2 py-0.5 rounded">
                    عمولتنا: {(commissionRate * 100).toFixed(1)}% فقط
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="text-xs text-stone-400 block mb-1">سعر بيع السلعة للزبون (TTC):</span>
                    <span className="text-2xl font-black text-white tabular-nums">
                      {calcPrice.toLocaleString()} <span className="text-sm font-normal text-stone-400">د.ج</span>
                    </span>
                  </div>

                  <div className="p-3.5 bg-stone-800/80 rounded-xl space-y-2 border border-stone-700/60 text-xs">
                    <div className="flex justify-between items-center text-stone-300">
                      <span>عمولة المنصة الرمزية ({(commissionRate * 100).toFixed(1)}%):</span>
                      <span className="font-bold text-amber-400 tabular-nums text-sm">
                        - {commissionAmountDZD.toLocaleString()} د.ج
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 leading-relaxed">
                      * تغطي: الربط المباشر، الفحص الدوري بالسنتيمتر، وإشعار الزبائن عبر الـ 58 ولاية.
                    </div>
                  </div>

                  {/* Competitor Comparison Callout */}
                  <div className="p-3 bg-emerald-950/60 rounded-xl border border-emerald-800/80 space-y-1.5 text-xs">
                    <div className="flex justify-between items-center text-emerald-300 font-bold">
                      <span>اقتطاع المنصات المنافسة (جوميا/أخرى 12%):</span>
                      <span className="line-through text-red-400 font-mono tabular-nums">
                        {competitorFeeDZD.toLocaleString()} د.ج
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-amber-300 font-black text-sm">
                      <span>توفيرك المباشر مع الأناقة:</span>
                      <span className="tabular-nums">+{merchantSavingsDZD.toLocaleString()} د.ج صافية</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-stone-800">
                    <span className="text-xs text-emerald-400 font-bold block mb-1">
                      صافي مدخولك المحول لحسابك (CCP / بريدي موب):
                    </span>
                    <span className="text-3xl font-black text-emerald-400 tabular-nums">
                      {netVendorPayoutDZD.toLocaleString()} <span className="text-base font-normal text-stone-300">د.ج</span>
                    </span>
                    <span className="text-[11px] text-stone-400 block mt-1">
                      تحتفظ بـ <strong className="text-white font-bold">{(100 - commissionPct).toFixed(1)}%</strong> من إجمالي مبيعاتك.
                    </span>
                  </div>
                </div>

              </div>

              {/* Guarantee Footer */}
              <div className="mt-8 pt-4 border-t border-stone-800 text-[11px] text-stone-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>المنصة لا تخصم أي دينار مسبقاً؛ لا عمولة إلا إذا تمت المعاملة بنجاح ورضا.</span>
              </div>

            </div>

            {/* Admin Variable Control: Fixed Software Commission Percentage */}
            <div className="lg:col-span-12 bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-black text-stone-900 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>إعدادات الأدمن: المتغير الثابت لنسبة العمولة البرمجية</span>
                  </h4>
                  <p className="text-xs text-stone-500">
                    النسبة الحالية المعتمدة في جميع الحاسبات وصفحات المنتجات والسلة: تجزئة{' '}
                    <strong className="text-stone-900 font-mono">{commissionConfig.retailCommissionPct}%</strong> · جملة{' '}
                    <strong className="text-stone-900 font-mono">{commissionConfig.wholesaleCommissionPct}%</strong>.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {adminCommissionSavedMsg && (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>تم تحديث النسبة</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAdminCommissionSettings((v) => !v)}
                    className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {showAdminCommissionSettings ? 'إغلاق الإعدادات' : 'تعديل نسبة العمولة'}
                  </button>
                </div>
              </div>

              {showAdminCommissionSettings && (
                <form
                  onSubmit={handleSaveAdminCommissionConfig}
                  className="pt-3 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <label className="sm:col-span-4 space-y-1">
                    <span className="text-xs font-bold text-stone-700 block">
                      نسبة عمولة التجزئة (%)
                    </span>
                    <input
                      type="number"
                      min="0.5"
                      max="10"
                      step="0.1"
                      value={adminRetailPctInput}
                      onChange={(e) => setAdminRetailPctInput(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono font-bold bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                    />
                  </label>
                  <label className="sm:col-span-4 space-y-1">
                    <span className="text-xs font-bold text-stone-700 block">
                      نسبة عمولة الجملة (%)
                    </span>
                    <input
                      type="number"
                      min="0.5"
                      max="5"
                      step="0.1"
                      value={adminWholesalePctInput}
                      onChange={(e) => setAdminWholesalePctInput(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono font-bold bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                    />
                  </label>
                  <div className="sm:col-span-4 flex items-center gap-2">
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black transition-colors cursor-pointer"
                    >
                      حفظ وتطبيق فوراً
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const reset = saveActiveCommissionConfig({
                          retailCommissionPct: DEFAULT_PLATFORM_COMMISSION_CONFIG.retailCommissionPct,
                          wholesaleCommissionPct: DEFAULT_PLATFORM_COMMISSION_CONFIG.wholesaleCommissionPct,
                        });
                        setCommissionConfig(reset);
                        setAdminRetailPctInput(String(reset.retailCommissionPct));
                        setAdminWholesalePctInput(String(reset.wholesaleCommissionPct));
                        setAdminCommissionSavedMsg(true);
                        window.setTimeout(() => setAdminCommissionSavedMsg(false), 2500);
                      }}
                      className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      الافتراضي
                    </button>
                  </div>
                </form>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: ADD PRODUCT FORM */}
        {activeTab === 'add-product' && isMerchantSignedIn && (
          <div className="mt-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8">
            <div className="max-w-3xl">
              <h3 className="text-lg font-bold text-stone-900">
                إدراج ملابس جديدة في الأناقة
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                املأ البيانات بدقة ومصداقية. الذكاء الاصطناعي يقوم بالتحقق الدوري من مواصفات القماش والمقاسات المعلنة لمنع أي نزاع لاحق.
              </p>

              {formErrorMessage && (
                <div className="mt-4 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-900 text-xs font-bold">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>{formErrorMessage}</span>
                </div>
              )}

              {formSuccessMessage && (
                <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-900 text-xs font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>تم إدراج سلعتك بنجاح في الكتالوج! أصبحت متاحة الآن مع صورها وروابط الاتصال لطلبات الزبائن عبر 58 ولاية.</span>
                </div>
              )}

              <form onSubmit={handleCreateProduct} className="mt-6 space-y-6">

                {/* Free Publish vs Detailed Mode Selector */}
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-stone-900">
                      حرية التاجر في النشر (متطلبات الملابس فقط: الاسم + السعر + الروابط إن وجدت)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFormFreePublishMode(true)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                          formFreePublishMode
                            ? 'bg-stone-900 text-amber-300'
                            : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        نشر حر سريع (سعر + روابط إن وجدت)
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormFreePublishMode(false)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                          !formFreePublishMode
                            ? 'bg-stone-900 text-white'
                            : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        النشر التفصيلي الكامل
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    {formFreePublishMode
                      ? 'أدخل اسم قطعة الملابس وسعرها بالدينار وأي روابط عرض لديك إن وجدت؛ جميع القيود الشكلية غير اللازمة معفاة، مع اشتراط الملابس فقط حصراً (القانون 18-05).'
                      : 'الوضع التفصيلي لإضافة كامل خصائص النسيج والمقاسات وبيانات الاتصال المباشر.'}
                  </p>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    1. اسم قطعة الملابس / الموديل (حصراً ملابس وأنسجة): *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: قميص أولاد قطني صيفي مطرز أو كرتون جلابيب جملة 12 قطعة"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 text-stone-900"
                  />
                </div>

                {/* 2-Col: Category & Sale Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      فئة الملابس: *
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as ClothingCategory)}
                      className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 text-stone-900"
                    >
                      <option value="men">ملابس رجالية</option>
                      <option value="women">ملابس نسائية</option>
                      <option value="kids">ملابس أطفال وأولاد</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      طبيعة العرض: *
                    </label>
                    <select
                      value={formSaleType}
                      onChange={(e) => setFormSaleType(e.target.value as SaleType)}
                      className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 text-stone-900"
                    >
                      <option value="retail">بيع بالتجزئة (قطعة واحدة - عمولة {commissionConfig.retailCommissionPct}%)</option>
                      <option value="wholesale">بيع بالجملة (حزم وكراتين - عمولة {commissionConfig.wholesaleCommissionPct}%)</option>
                    </select>
                  </div>
                </div>

                {/* Pricing & Commission Preview */}
                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1.5">
                        {formSaleType === 'wholesale' ? '2. سعر كرتون الجملة الإجمالي (DZD):' : '2. سعر قطعة الملابس (DZD):'} *
                      </label>
                      <input
                        type="number"
                        min="100"
                        step="50"
                        required
                        value={formPrice}
                        onChange={(e) => setFormPrice(Number(e.target.value))}
                        className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 tabular-nums font-bold"
                      />
                    </div>

                    {!formFreePublishMode && (
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1.5">
                          الكمية المتوفرة في المستودع:
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={formStock}
                          onChange={(e) => setFormStock(Number(e.target.value))}
                          className="w-full px-4 py-2.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 tabular-nums"
                        />
                      </div>
                    )}
                  </div>

                  {/* Automatic Live Commission Calculator */}
                  {(() => {
                    const activeFormCommPct =
                      formSaleType === 'wholesale'
                        ? commissionConfig.wholesaleCommissionPct
                        : commissionConfig.retailCommissionPct;
                    const breakdown = calculateCommissionBreakdown(formPrice, activeFormCommPct);
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-stone-200/80 text-xs">
                        <div className="p-2.5 rounded-lg bg-white border border-stone-200">
                          <span className="text-[11px] text-stone-500 block">نسبة عمولة المنصة البرمجية</span>
                          <strong className="text-stone-950 font-mono text-sm tabular-nums">
                            {breakdown.commissionPct}%
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-stone-200">
                          <span className="text-[11px] text-stone-500 block">قيمة العمولة البرمجية</span>
                          <strong className="text-amber-800 font-mono text-sm tabular-nums">
                            {breakdown.commissionAmountDZD.toLocaleString()} د.ج
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                          <span className="text-[11px] text-emerald-800 font-bold block">صافي ربح البائع</span>
                          <strong className="text-emerald-900 font-mono text-sm font-black tabular-nums">
                            {breakdown.netSellerPayoutDZD.toLocaleString()} د.ج
                          </strong>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Optional Links (إن وجدت) */}
                <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-stone-700" />
                      <span>3. روابط التاجر أو عرض الملابس (إن وجدت — اختياري تماماً):</span>
                    </span>
                    <span className="text-[11px] text-stone-500">فيسبوك، إنستغرام، تيك توك، أو موقعك</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={formOptLinkLabel}
                      onChange={(e) => setFormOptLinkLabel(e.target.value)}
                      placeholder="تسمية الرابط (اختياري)"
                      className="sm:col-span-4 px-3 py-2 text-xs bg-white border border-stone-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={formOptLinkUrl}
                      onChange={(e) => setFormOptLinkUrl(e.target.value)}
                      placeholder="https://... (اتركه فارغاً إن لم يوجد)"
                      className="sm:col-span-6 px-3 py-2 text-xs bg-white border border-stone-200 rounded-lg font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddFormOptionalLink}
                      className="sm:col-span-2 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-lg transition-colors"
                    >
                      + إضافة رابط
                    </button>
                  </div>

                  {formOptLinkError && (
                    <p className="text-[11px] font-bold text-rose-700">{formOptLinkError}</p>
                  )}

                  {formOptionalLinks.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {formOptionalLinks.map((lnk) => (
                        <div
                          key={lnk.url}
                          className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs"
                        >
                          <ExternalLink className="w-3 h-3 text-amber-700 shrink-0" />
                          <span className="font-bold text-stone-900">{lnk.label}</span>
                          <span className="text-stone-400 font-mono truncate max-w-[140px]">{lnk.url}</span>
                          <button
                            type="button"
                            onClick={() => setFormOptionalLinks((prev) => prev.filter((x) => x.url !== lnk.url))}
                            className="text-rose-600 hover:text-rose-800"
                            title="حذف الرابط"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {!formFreePublishMode && (
                  <>
                {/* Wholesale Specific fields */}
                {formSaleType === 'wholesale' && (
                  <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-amber-950 mb-1.5">
                          عدد القطع في كل حزمة / كرتون:
                        </label>
                        <input
                          type="number"
                          min="4"
                          value={formMinPack}
                          onChange={(e) => setFormMinPack(Number(e.target.value))}
                          className="w-full px-4 py-2 text-sm bg-white border border-amber-200 rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-amber-950 mb-1.5">
                          توزيع المقاسات في الكرتون:
                        </label>
                        <input
                          type="text"
                          value={formPackDesc}
                          onChange={(e) => setFormPackDesc(e.target.value)}
                          placeholder="مثال: 3 M, 3 L, 3 XL, 3 XXL"
                          className="w-full px-4 py-2 text-sm bg-white border border-amber-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Fabric & Wilaya */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      خامة القماش ونوع النسيج: *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: قطن بيولوجي 100%، كتان تركي، صوف، كريب حريري"
                      value={formFabric}
                      onChange={(e) => setFormFabric(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      ولاية المستودع / الورشة: *
                    </label>
                    <select
                      value={formWilaya}
                      onChange={(e) => setFormWilaya(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900 text-stone-900"
                    >
                      {ALGERIAN_WILAYAS.map((w) => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Vendor Identity */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      اسم ورشتك / علامة متجرك المستقل: *
                    </label>
                    <input
                      type="text"
                      required
                      value={formVendorName}
                      onChange={(e) => setFormVendorName(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      المقاسات المتوفرة (مفصولة بفاصلة):
                    </label>
                    <input
                      type="text"
                      value={formSizes}
                      onChange={(e) => setFormSizes(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    وصف الملبوس وتفاصيل الخياطة:
                  </label>
                  <textarea
                    rows={3}
                    placeholder="اكتب وصفاً صادقاً ودقيقاً لضمان عدم وجود أي سوء فهم مع الزبون عند المعاينة..."
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-900"
                  />
                </div>
                  </>
                )}

                {/* Clothing Photos & Studio Editor */}
                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-amber-700" />
                      <span>
                        {formFreePublishMode
                          ? `صور قطعة الملابس (اختياري — ${formImages.length}/6):`
                          : `صور قطعة الملابس وتعديلها (${formImages.length}/6): *`}
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        ref={formPhotoInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          void handleUploadFormPhotos(e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isCompressingFormImages || formImages.length >= 6}
                        onClick={() => formPhotoInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isCompressingFormImages ? 'جارٍ الضغط...' : 'رفع صور ملابس'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {formImages.map((imgUrl, idx) => (
                      <div key={`form-img-${idx}`} className="bg-white border border-stone-200 rounded-xl p-2 space-y-2">
                        <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-stone-100">
                          <img src={imgUrl} alt={`صورة ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          {idx === 0 && (
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-stone-950/90 text-amber-300 text-[10px] font-black">
                              رئيسية
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => setFormStudioIdx(idx)}
                            className="px-2 py-1 rounded bg-amber-400 hover:bg-amber-300 text-stone-950 text-[11px] font-black flex items-center gap-1"
                          >
                            <Sliders className="w-3 h-3" />
                            <span>تعديل الصورة</span>
                          </button>
                          {formImages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setFormImages((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                              title="حذف الصورة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {!formFreePublishMode && (
                  <>
                {/* Seller Direct Contact & Social Links */}
                <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-3 text-xs">
                  <div className="font-black text-emerald-950 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-emerald-700" />
                    <span>روابط الاتصال المباشر بالبائع (تظهر للمشترين مع السلعة):</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-stone-800 mb-1">رقم الهاتف المباشر: *</label>
                      <input
                        type="tel"
                        required
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-800 mb-1">رقم واتساب (مثال: 213550889911):</label>
                      <input
                        type="text"
                        value={formWhatsapp}
                        onChange={(e) => setFormWhatsapp(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg font-mono font-bold"
                      />
                    </div>
                    <input
                      type="text"
                      value={formFacebook}
                      onChange={(e) => setFormFacebook(e.target.value)}
                      placeholder="رابط صفحة فيسبوك للمتجر"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg font-mono"
                    />
                    <input
                      type="text"
                      value={formInstagram}
                      onChange={(e) => setFormInstagram(e.target.value)}
                      placeholder="رابط حساب إنستغرام"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg font-mono"
                    />
                    <input
                      type="text"
                      value={formTiktok}
                      onChange={(e) => setFormTiktok(e.target.value)}
                      placeholder="رابط تيك توك"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg font-mono"
                    />
                    <input
                      type="text"
                      value={formWebsite}
                      onChange={(e) => setFormWebsite(e.target.value)}
                      placeholder="رابط الموقع أو قناة تيليغرام"
                      className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
                  </>
                )}

                {/* Pre-Publish Number, Info & Privacy Verification Card */}
                <PrePublishAuditCard audit={formPrePublishAudit} onAutoFix={handleAutoFixFormAudit} />

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isPublishingForm || !formPrePublishAudit.canPublish || !formName.trim()}
                  className="px-6 py-3 text-sm font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors shadow-xs disabled:opacity-50"
                >
                  {isPublishingForm
                    ? 'جارٍ التوثيق والنشر...'
                    : formFreePublishMode
                      ? 'نشر قطعة الملابس بالسعر والروابط فوراً'
                      : 'نشر سلعة الملابس والصور وروابط الاتصال'}
                </button>

              </form>
            </div>
          </div>
        )}

        {/* TAB 3: INVENTORY & STOCK CONTROL (Isolated per merchant) */}
        {activeTab === 'inventory' && isMerchantSignedIn && (
          <div className="mt-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-100">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  إدارة المخزون ومنتجات متجرك ({activeUserSession?.name || (isOwnerAuthenticated ? 'عرض الأدمن الشامل' : 'متجرك')})
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  عدّل خانة «الكمية المتوفرة» مباشرةً؛ عند وصولها إلى (0) يظهر شريط «نفذت الكمية» تلقائياً ويتعطل زر الشراء، أو اضغط «تعديل / استبدال المنتج» لتحديث الصور أو استبدال القطعة.
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-medium">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/70 text-right">
                  <span className="text-stone-500 block">إجمالي منتجاتك:</span>
                  <span className="font-bold text-stone-900 tabular-nums text-sm">{visibleProducts.length} موديل</span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200/70 text-right">
                  <span className="text-emerald-700 block">نسبة العمولة البرمجية:</span>
                  <span className="font-bold text-emerald-900 tabular-nums text-sm">
                    {commissionConfig.wholesaleCommissionPct}% جملة / {commissionConfig.retailCommissionPct}% تجزئة
                  </span>
                </div>
              </div>
            </div>

            {visibleProducts.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <Package className="w-10 h-10 text-stone-300 mx-auto" />
                <p className="text-sm font-bold text-stone-700">لا توجد منتجات مدرجة في حساب متجرك بعد.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('add-product')}
                  className="px-5 py-2.5 rounded-xl bg-stone-900 text-amber-300 text-xs font-black cursor-pointer"
                >
                  + إضافة أول قطعة ملابس
                </button>
              </div>
            ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500 font-bold">
                    <th className="pb-3 pr-2">السلعة</th>
                    <th className="pb-3">السعر (DZD)</th>
                    <th className="pb-3">صافي ربحك</th>
                    <th className="pb-3">الكمية المتوفرة</th>
                    <th className="pb-3">الحالة</th>
                    <th className="pb-3 pl-2">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {visibleProducts.map((p) => {
                    const isWholesale = p.saleType === 'wholesale';
                    const price = isWholesale ? (p.wholesalePriceDZD || 0) : p.retailPriceDZD;
                    const activePct = isWholesale
                      ? commissionConfig.wholesaleCommissionPct
                      : commissionConfig.retailCommissionPct;
                    const breakdown = calculateCommissionBreakdown(price, activePct);
                    const isOutOfStock = Number(p.stock ?? 0) <= 0;

                    return (
                      <tr key={p.id} className={`transition-colors ${isOutOfStock ? 'bg-rose-50/40' : 'hover:bg-stone-50/70'}`}>
                        <td className="py-3.5 pr-2">
                          <div className="flex items-center gap-3">
                            {p.image?.trim() && (
                              <img
                                src={p.image.trim()}
                                alt=""
                                className="w-11 h-11 rounded-lg object-cover bg-stone-100 shrink-0"
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <div>
                              <span className="font-bold text-stone-900 block line-clamp-1">{p.name}</span>
                              <span className="text-[11px] text-stone-500">
                                {p.categoryLabel} · {isWholesale ? 'جملة' : 'تجزئة'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 font-bold text-stone-900 tabular-nums whitespace-nowrap">
                          {price.toLocaleString()} د.ج
                        </td>
                        <td className="py-3.5 font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                          {breakdown.netSellerPayoutDZD.toLocaleString()} د.ج
                          <span className="block text-[10px] font-normal text-stone-500">
                            (بعد خصم {breakdown.commissionPct}%)
                          </span>
                        </td>
                        <td className="py-3.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={p.stock}
                              aria-label={`الكمية المتوفرة لـ ${p.name}`}
                              onChange={(e) => {
                                const nextStock = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                onUpdateProduct?.({ ...p, stock: nextStock });
                                setStockSavedId(p.id);
                                window.setTimeout(() => setStockSavedId((cur) => (cur === p.id ? null : cur)), 1500);
                              }}
                              className={`w-20 px-2.5 py-1.5 rounded-lg border text-center font-bold tabular-nums focus:outline-none ${
                                isOutOfStock
                                  ? 'bg-rose-50 border-rose-300 text-rose-800'
                                  : 'bg-white border-stone-300 text-stone-900 focus:border-stone-900'
                              }`}
                            />
                            {stockSavedId === p.id && (
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 whitespace-nowrap">
                          {isOutOfStock ? (
                            <span className="text-rose-800 font-black bg-rose-100 border border-rose-200 px-2 py-0.5 rounded text-[11px]">
                              نفذت الكمية
                            </span>
                          ) : (
                            <span className="text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-[11px]">
                              متوفر ({p.stock})
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pl-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingOrReplacingProduct(p)}
                              className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              <Sliders className="w-3 h-3 shrink-0" />
                              <span>تعديل / استبدال المنتج</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProductMedia(p)}
                              className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-[11px] whitespace-nowrap cursor-pointer"
                            >
                              الوسائط والاتصال
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}

          </div>
        )}

        {/* TAB: VENDOR PAYOUTS — Strictly Gated on Confirmed Delivered & Paid Orders */}
        {activeTab === 'payouts' && isMerchantSignedIn && (() => {
          const deliveredGrossDZD = confirmedDeliveredOrders.reduce(
            (sum, o) => sum + (Number(o.totalAmountDZD) || 0),
            0
          );
          const autoCommissionDZD = confirmedDeliveredOrders.reduce((sum, o) => {
            if (typeof o.platformFeeDZD === 'number' && o.platformFeeDZD > 0) {
              return sum + o.platformFeeDZD;
            }
            const pct =
              o.saleType === 'wholesale'
                ? commissionConfig.wholesaleCommissionPct
                : commissionConfig.retailCommissionPct;
            return sum + calculateCommissionBreakdown(o.totalAmountDZD, pct).commissionAmountDZD;
          }, 0);
          const vendorScopedHistory = vendorPayoutHistory.filter((p) =>
            isOwnerAuthenticated ? true : !activeVendorId || p.vendorId === activeVendorId
          );
          const alreadyWithdrawnDZD = vendorScopedHistory.reduce(
            (sum, p) => sum + (Number(p.amountDZD) || 0),
            0
          );
          const eligibleNetAfterCommissionDZD = Math.max(0, deliveredGrossDZD - autoCommissionDZD);
          const withdrawableBalanceDZD = Math.max(0, eligibleNetAfterCommissionDZD - alreadyWithdrawnDZD);
          const canRequestWithdrawal =
            confirmedDeliveredOrders.length > 0 && withdrawableBalanceDZD > 0;

          const handleRequestMerchantWithdrawal = (e: React.FormEvent) => {
            e.preventDefault();
            setPayoutValidationError(null);
            if (!canRequestWithdrawal) {
              setPayoutValidationError(
                'لا يمكن طلب سحب الأرباح إلا للطلبات التي تم تأكيد استلامها ودفعها بعد خصم عمولة المنصة.'
              );
              return;
            }
            const cleanAccount = payoutAccount.trim();
            if (payoutMethod === 'baridimob') {
              const check = validateAlgerianBaridiMobRip(cleanAccount);
              if (!check.isValid) {
                setPayoutValidationError(check.errorMessage || 'رقم RIP (بريدي موب) غير صحيح.');
                return;
              }
            } else if (payoutMethod === 'ccp') {
              const check = validateAlgerianCcp(cleanAccount, payoutCcpKey.trim());
              if (!check.isValid) {
                setPayoutValidationError(check.message || 'رقم الحساب البريدي CCP أو المفتاح غير صحيح.');
                return;
              }
            } else {
              const check = validateAlgerianBankRib(cleanAccount);
              if (!check.isValid) {
                setPayoutValidationError(check.errorMessage || 'رقم الحساب البنكي RIB غير صحيح.');
                return;
              }
            }

            const newRecord: VendorPayoutRecord = {
              id: `PAY-REQ-${Date.now()}`,
              vendorId: activeVendorId || 'v-01',
              vendorName: activeUserSession?.name || 'متجر ملابس معتمد',
              timestamp: new Date().toLocaleString('ar-DZ'),
              amountDZD: withdrawableBalanceDZD,
              amountInWordsArabic: numberToArabicWordsDZD(withdrawableBalanceDZD),
              method: payoutMethod,
              accountReference:
                cleanAccount.length > 6
                  ? `${payoutMethod.toUpperCase()}: ••••••${cleanAccount.slice(-4)} (محجوب بالقانون 18-07)`
                  : 'محجوب بالقانون 18-07',
              status: 'processing',
              transactionReference: `DZ-PAY-${Math.floor(100000 + Math.random() * 900000)}`,
              associatedOrdersCount: confirmedDeliveredOrders.length,
            };

            const nextHistory = [newRecord, ...vendorPayoutHistory];
            setVendorPayoutHistory(nextHistory);
            try {
              localStorage.setItem('dz_vendor_payout_history_v1', JSON.stringify(nextHistory));
            } catch {
              // ignore quota errors
            }
            setPayoutSuccessBanner(newRecord);
            setPayoutAccount('');
            setPayoutCcpKey('');
          };

          return (
          <div className="mt-8 space-y-8 animate-fade-in">
            <div className="bg-stone-900 text-white rounded-2xl p-6 sm:p-8 border border-stone-800 space-y-6">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="text-xs font-bold text-amber-400">
                    نظام ضمان سحب العمولات والأرباح
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    سحب الأرباح الصافية للطلبات المؤكدة التسليم والدفع فقط
                  </h2>
                  <p className="text-stone-300 text-xs max-w-2xl leading-relaxed">
                    يرتبط فتح زر «طلب سحب الأرباح» بتأكيد استلام ودفع الطلبات فعلياً، وتُخصم نسبة عمولة المنصة البرمجية تلقائياً قبل إظهار الصافي المتاح للسحب.
                  </p>
                </div>

                <div className="bg-stone-800/90 border border-stone-700 p-5 rounded-2xl text-right shrink-0 min-w-[260px]">
                  <span className="text-xs text-stone-400 block font-medium">الصافي المتاح للسحب الآن:</span>
                  <div className="text-3xl font-black text-amber-400 tabular-nums my-1">
                    {withdrawableBalanceDZD.toLocaleString('ar-DZ')}{' '}
                    <span className="text-sm font-bold text-stone-300">د.ج</span>
                  </div>
                  <div className="text-[11px] font-semibold text-stone-300">
                    {canRequestWithdrawal
                      ? `مقابل ${confirmedDeliveredOrders.length} طلبات مؤكد تسليمها ودفعها`
                      : 'لا توجد طلبات مستلمة ومدفوعة جاهزة للسحب حالياً'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-6 border-t border-stone-800 text-xs">
                <div className="bg-stone-800/60 p-3 rounded-xl border border-stone-700/50">
                  <span className="text-stone-400 block">إجمالي الطلبات المسلمة والمدفوعة:</span>
                  <span className="text-base font-bold text-white tabular-nums">
                    {deliveredGrossDZD.toLocaleString('ar-DZ')} د.ج ({confirmedDeliveredOrders.length})
                  </span>
                </div>
                <div className="bg-stone-800/60 p-3 rounded-xl border border-stone-700/50">
                  <span className="text-stone-400 block">عمولة المنصة المخصومة تلقائياً:</span>
                  <span className="text-base font-bold text-amber-300 tabular-nums">
                    - {autoCommissionDZD.toLocaleString('ar-DZ')} د.ج
                  </span>
                </div>
                <div className="bg-stone-800/60 p-3 rounded-xl border border-stone-700/50">
                  <span className="text-stone-400 block">إجمالي المسحوب سابقاً:</span>
                  <span className="text-base font-bold text-emerald-400 tabular-nums">
                    {alreadyWithdrawnDZD.toLocaleString('ar-DZ')} د.ج
                  </span>
                </div>
                <div className="bg-stone-800/60 p-3 rounded-xl border border-stone-700/50">
                  <span className="text-stone-400 block">طلبات بانتظار تأكيد التسليم:</span>
                  <span className="text-base font-bold text-stone-200 tabular-nums">
                    {pendingOrdersCount} طلب (غير متاحة للسحب)
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleRequestMerchantWithdrawal}
                className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 sm:p-7 space-y-4 text-xs"
              >
                <h3 className="text-base font-black text-stone-950">
                  طلب سحب الأرباح الصافية (بعد تأكيد التسليم واقتطاع العمولة)
                </h3>

                {payoutSuccessBanner && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex items-center justify-between gap-2">
                    <span>تم تسجيل طلب سحب {payoutSuccessBanner.amountDZD.toLocaleString()} د.ج بنجاح.</span>
                    <button
                      type="button"
                      onClick={() => setPayoutReceipt(payoutSuccessBanner)}
                      className="underline cursor-pointer"
                    >
                      عرض الوصل
                    </button>
                  </div>
                )}

                {payoutValidationError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 font-bold">
                    {payoutValidationError}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'baridimob', label: 'بريدي موب (RIP)' },
                      { id: 'ccp', label: 'بريد الجزائر (CCP)' },
                      { id: 'bank_transfer', label: 'حساب بنكي (RIB)' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPayoutMethod(m.id)}
                      className={`py-2 px-3 rounded-lg border font-bold cursor-pointer ${
                        payoutMethod === m.id
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-stone-50 text-stone-700 border-stone-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <label className={payoutMethod === 'ccp' ? 'sm:col-span-8 space-y-1' : 'sm:col-span-12 space-y-1'}>
                    <span className="font-bold text-stone-700 block">
                      {payoutMethod === 'baridimob'
                        ? 'رقم RIP (محجوب عن العامة دائماً):'
                        : payoutMethod === 'ccp'
                        ? 'رقم الحساب البريدي CCP (محجوب عن العامة):'
                        : 'رقم RIB البنكي (محجوب عن العامة):'}
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      disabled={!canRequestWithdrawal}
                      value={payoutAccount}
                      onChange={(e) => setPayoutAccount(e.target.value)}
                      placeholder={payoutMethod === 'baridimob' ? '00799999...' : 'أدخل رقم الحساب'}
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-lg font-mono disabled:opacity-50"
                    />
                  </label>
                  {payoutMethod === 'ccp' && (
                    <label className="sm:col-span-4 space-y-1">
                      <span className="font-bold text-stone-700 block">المفتاح (Clé)</span>
                      <input
                        type="text"
                        dir="ltr"
                        disabled={!canRequestWithdrawal}
                        value={payoutCcpKey}
                        onChange={(e) => setPayoutCcpKey(e.target.value)}
                        placeholder="مثال: 42"
                        className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-lg font-mono disabled:opacity-50"
                      />
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!canRequestWithdrawal}
                  className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:text-stone-600 text-white text-xs font-black transition-colors disabled:cursor-not-allowed cursor-pointer"
                >
                  {canRequestWithdrawal
                    ? `طلب سحب الأرباح (${withdrawableBalanceDZD.toLocaleString('ar-DZ')} د.ج)`
                    : 'طلب سحب الأرباح (مقفل حتى تأكيد تسليم ودفع طلب واحد على الأقل)'}
                </button>
              </form>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                  <h4 className="font-black text-sm text-stone-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-stone-700" />
                    <span>سجل طلبات السحب الخاصة بمتجرك</span>
                  </h4>
                  <span className="text-[11px] text-stone-500 font-mono">
                    {vendorScopedHistory.length} عمليات
                  </span>
                </div>

                <div className="space-y-3">
                  {vendorScopedHistory.map((payout) => (
                    <div key={payout.id} className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-stone-900">{payout.amountDZD.toLocaleString()} د.ج</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          payout.status === 'transferred_successfully'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}>
                          {payout.status === 'transferred_successfully' ? 'تم التحويل بنجاح' : 'قيد المراجعة والصرف'}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500 font-mono flex items-center justify-between">
                        <span>{payout.accountReference}</span>
                      </div>
                      <div className="pt-1.5 border-t border-stone-200/60 flex items-center justify-between text-[10px]">
                        <span className="text-stone-400 font-mono">المرجع: {payout.transactionReference}</span>
                        <button
                          type="button"
                          onClick={() => setPayoutReceipt(payout)}
                          className="text-amber-800 font-bold hover:underline cursor-pointer"
                        >
                          عرض الوصل
                        </button>
                      </div>
                    </div>
                  ))}
                  {vendorScopedHistory.length === 0 && (
                    <p className="text-xs text-stone-500 py-4 text-center">لا توجد عمليات سحب مسجلة لهذا المتجر بعد.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
          );
        })()}

            {/* Vendor Printable Receipt Modal */}
            {payoutReceipt && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-5 text-right">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                        ✓
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-stone-900">
                          وصل سحب مستحقات التاجر المعتمد
                        </h4>
                        <span className="text-[11px] text-stone-500">
                          منصة الأناقة · المادة 4 و 5
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => setPayoutReceipt(null)}
                      className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center font-bold text-xs"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="bg-stone-50 rounded-xl p-4 border border-stone-200 space-y-2.5 text-xs">
                    <div className="flex justify-between border-b border-stone-200 pb-2">
                      <span className="text-stone-500">المتجر / البائع:</span>
                      <span className="font-bold text-stone-900">{payoutReceipt.vendorName}</span>
                    </div>
                    <div className="flex justify-between border-b border-stone-200 pb-2">
                      <span className="text-stone-500">رقم المعاملة:</span>
                      <span className="font-mono font-bold text-stone-900">{payoutReceipt.transactionReference}</span>
                    </div>
                    <div className="flex justify-between border-b border-stone-200 pb-2">
                      <span className="text-stone-500">المبلغ الصافي المحول:</span>
                      <span className="text-base font-black text-emerald-800">{payoutReceipt.amountDZD.toLocaleString()} د.ج</span>
                    </div>
                    <div className="bg-amber-50 p-2 rounded text-[11px] text-amber-950 font-medium">
                      <span>التفقيط: </span>
                      <strong>{payoutReceipt.amountInWordsArabic}</strong>
                    </div>
                    <div className="flex justify-between border-b border-stone-200 pb-2">
                      <span className="text-stone-500">الحساب المستلم:</span>
                      <span className="font-mono font-bold text-stone-900">{payoutReceipt.accountReference}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">تاريخ وساعة الصرف:</span>
                      <span className="font-medium text-stone-800">{payoutReceipt.timestamp}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => window.print()}
                      className="flex-1 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                      <span>طباعة وصل مستحقات البائع</span>
                    </button>
                    <button
                      onClick={() => setPayoutReceipt(null)}
                      className="px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition-colors"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              </div>
            )}

        {/* TAB 4: INDEPENDENCE CHARTER & FOUNDATIONAL LAWS PLEDGE */}
        {activeTab === 'charter' && (
          <div className="mt-8 bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-amber-800 bg-amber-100/70 px-2.5 py-1 rounded">
                  الميثاق التشريعي للتجار · المواد الـ 7 المرتكزة
                </span>
                <h3 className="text-xl font-bold text-stone-900 mt-2">
                  ميثاق الالتزام بالقوانين المرتكزة والأطر العلمية المدمجة
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  توضح هذه الوثيقة العلاقة التعاقدية الملزمة والالتزام بالمعايير العلمية الخاضعة للمدونة المرتكزة.
                </p>
              </div>

              <div className="p-3 bg-stone-900 text-white rounded-xl text-xs space-y-0.5 text-right shrink-0">
                <span className="text-amber-400 font-bold block">مرجعية التحكيم:</span>
                <span className="text-stone-300">المدونة المرتكزة (المواد 1 إلى 7)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
              
              <div className="p-5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="p-2 bg-stone-200/60 rounded-lg w-fit text-stone-800">
                  <Building2 className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-stone-900">المادة 1: تاجر مستقل وحياد تام</h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  أنت تاجر حر ومستقل تدير أسعارك وسلعك. المنصة وسيط ربط معلوماتي وتقني بحت لا تستلم ولا تتبع السلع في المستودعات.
                </p>
              </div>

              <div className="p-5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="p-2 bg-stone-200/60 rounded-lg w-fit text-stone-800">
                  <Percent className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-stone-900">المادة 6: عمولة ربط منصبة قانوناً (1% إلى 1.5% جملة / 3% تجزئة)</h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  عمولة تقنية بالدينار الجزائري (1% إلى 1.5% جملة، 3% تجزئة)؛ التاجر يحتفظ بـ 97% إلى 99% من أمواله، مع حظر أي تعديل بالنسب (زيادة أو نقصان) إلا بأطر علمية محكمة.
                </p>
              </div>

              <div className="p-5 bg-stone-50 rounded-xl border border-stone-200/80 space-y-2">
                <div className="p-2 bg-stone-200/60 rounded-lg w-fit text-stone-800">
                  <Scale className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-stone-900">المادتان 2 و 3: السنتيمتر و GSM</h4>
                <p className="text-xs text-stone-600 leading-relaxed">
                  التزام تام بجدول المقاسات بالسنتيمتر (cm) وكثافة القماش (GSM). أي انحراف {'>'} 2 سم يضع خطأ الإرجاع والشحن كاملاً على البائع.
                </p>
              </div>

              <div className="p-5 bg-rose-50/70 rounded-xl border border-rose-200 space-y-2">
                <div className="p-2 bg-rose-100 rounded-lg w-fit text-rose-800">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-rose-950">المادتان 4 و 5: المنصة لا تدفع لأي ضرر</h4>
                <p className="text-xs text-rose-900/80 leading-relaxed">
                  إخلاء مسؤولية قطعي: المنصة لا تعوض ولا تدفع لأي ضرر (0 د.ج). جبر الضرر مباشر بين البائع والمشتري والناقل وفق محضر المعاينة.
                </p>
              </div>

              <div className="p-5 bg-emerald-50/80 rounded-xl border border-emerald-200 space-y-2 sm:col-span-2 lg:col-span-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-100 rounded-lg text-emerald-900 font-bold">
                    🧵
                  </div>
                  <h4 className="text-sm font-bold text-emerald-950">
                    المادة 7 / الحصر النوعي: صلاحيات بيع الملابس والأنسجة فقط بموجب القانون الجزائري 18-05
                  </h4>
                </div>
                <p className="text-xs text-emerald-900/90 leading-relaxed">
                  تمنح المنصة صلاحيات البيع حصرياً لتجار ومصنعي وحرفيي الألبسة الجاهزة والأقمشة (مدونة CNRC كود 501.102 و 301.102 وبطاقات الحرفيين). يُحظر حظراً باتاً عرض أي منتجات أو سلع خارج قطاع الملابس (كالإلكترونيات، الكوزميتيك، المواد الغذائية، الهواتف، قطع الغيار، إلخ)، ويتم حظر أي مخالفة فورياً لحماية تخصص المنصة وسريان الحصانة القانونية (0 د.ج مسؤولية على المنصة).
                </p>
              </div>

            </div>

          </div>
        )}


      </div>

      {/* Studio Modal for New Product Photo Editing */}
      {formStudioIdx !== null && formImages[formStudioIdx] && (
        <MerchantImageStudioModal
          isOpen={formStudioIdx !== null}
          onClose={() => setFormStudioIdx(null)}
          initialImageUrl={formImages[formStudioIdx]}
          onSaveImage={(editedDataUrl) => {
            setFormImages((prev) => prev.map((img, i) => (i === formStudioIdx ? editedDataUrl : img)));
            setFormStudioIdx(null);
          }}
        />
      )}

      {/* Modal for Editing Published Garment Photos & Seller Direct Contact Links */}
      <VendorProductMediaAndContactModal
        isOpen={Boolean(editingProductMedia)}
        onClose={() => setEditingProductMedia(null)}
        product={editingProductMedia}
        onProductUpdated={(updated) => {
          onUpdateProduct?.(updated);
        }}
      />

      {/* Modal for Editing Stock/Details or Replacing an Out-of-Stock Product */}
      <VendorEditOrReplaceProductModal
        isOpen={Boolean(editingOrReplacingProduct)}
        product={editingOrReplacingProduct}
        onClose={() => setEditingOrReplacingProduct(null)}
        onSave={(updated) => {
          onUpdateProduct?.(updated);
          setStockSavedId(updated.id);
          window.setTimeout(() => setStockSavedId((cur) => (cur === updated.id ? null : cur)), 2000);
        }}
      />
    </div>
  );
};
