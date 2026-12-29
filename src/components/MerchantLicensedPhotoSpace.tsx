import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Camera,
  Upload,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Image as ImageIcon,
  Layers,
  Trash2,
  Star,
  Store,
  Eye,
  Ruler,
  FileCheck,
  Tag,
  Package,
  ArrowUpLeft,
  Sliders,
  Phone,
  MessageCircle,
  Globe,
  ExternalLink,
} from 'lucide-react';
import {
  Product,
  ClothingCategory,
  SaleType,
  MerchantProfile,
  MarketRequestedGood,
  MerchantSocialLinks,
} from '../types';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import {
  OFFICIAL_ALGERIAN_TEXTILE_CNRC_CODES,
  validateClothingOnlyProduct,
} from '../utils/clothingLegalAuthorization';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { MerchantImageStudioModal } from './MerchantImageStudioModal';
import { VendorProductMediaAndContactModal } from './VendorProductMediaAndContactModal';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';
import {
  maskAlgerianPhonePublic,
  sanitizeTelHref,
  sanitizeWhatsAppDigits,
} from '../utils/algerianPrivacy';
import { runPrePublishVerificationAudit } from '../utils/offlineContinuityEngine';
import { PrePublishAuditCard } from './PrePublishAuditCard';

interface PhotoSlotItem {
  id: string;
  url: string;
  caption: string;
}

const ANGLE_CAPTION_OPTIONS = [
  'واجهة كاملة للمنتج',
  'لقطة قماش قريبة (GSM)',
  'تفصيل الخياطة والتطريز',
  'جدول المقاسات بالسنتيمتر (cm)',
  'تشكيلة الألوان بالسيريا',
  'التغليف والباركود الوطني',
];

const LOCAL_WORKSHOP_PHOTO_PRESETS: Array<{ label: string; url: string; category: ClothingCategory }> = [
  {
    label: 'بدلة وسترة رجالية',
    url: '/src/assets/images/mens_blazer_suit_1794586805012.jpg',
    category: 'men',
  },
  {
    label: 'دينيم وبولو رجالي',
    url: '/src/assets/images/mens_denim_jeans_1794586804577.jpg',
    category: 'men',
  },
  {
    label: 'عباية كريب نسائية',
    url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg',
    category: 'women',
  },
  {
    label: 'كاراكو مطرز أصيل',
    url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg',
    category: 'women',
  },
  {
    label: 'طقم أطفال قطني',
    url: '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg',
    category: 'kids',
  },
  {
    label: 'سيريات وكراتين جملة',
    url: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg',
    category: 'men',
  },
  {
    label: 'قميص كتان وهران',
    url: '/src/assets/images/algerian_linen_shirt_men_1796042803594.jpg',
    category: 'men',
  },
  {
    label: 'قفطان تلمساني مطرز',
    url: '/src/assets/images/womens_caftan_atelier_showcase_1796042804175.jpg',
    category: 'women',
  },
  {
    label: 'طقم أطفال قطني للعيد',
    url: '/src/assets/images/kids_eid_outfit_set_1796042804400.jpg',
    category: 'kids',
  },
  {
    label: 'نسيج ماكرو GSM',
    url: '/src/assets/images/textile_atelier_macro_gsm_1796042805293.jpg',
    category: 'men',
  },
  {
    label: 'حوامل قاعة العرض',
    url: '/src/assets/images/merchant_showroom_rack_dz_1796042806658.jpg',
    category: 'women',
  },
];

const FALLBACK_REQUESTED_GOODS: MarketRequestedGood[] = [
  {
    id: 'REQ-DZ-101',
    title: 'سيريات أقمصة رجالية كلاسيك قطن 100% (مقاسات بالسنتيمتر)',
    buyerOrShop: 'محل الفخامة للأزياء',
    wilaya: '19 - سطيف (سوق العلمة)',
    category: 'men',
    saleType: 'wholesale',
    quantityLabel: '60 قطعة (5 سيريات)',
    targetPriceRangeDZD: '14,500 - 18,500 د.ج / سيري',
    fabricRequirement: 'قطن جزائري أو تركي 100% (180+ GSM)',
    requiredCnrcCode: '301.102',
    urgencyLabel: 'طلب عاجل للموسم',
    offersCount: 3,
    createdAt: 'منذ ساعتين',
  },
  {
    id: 'REQ-DZ-102',
    title: 'عبايات وفساتين كريب نيدا عالية الكثافة للمحجبات',
    buyerOrShop: 'بوتيك ياسمين للأزياء',
    wilaya: '31 - وهران (المدينة الجديدة)',
    category: 'women',
    saleType: 'wholesale',
    quantityLabel: '40 قطعة (سيريات متسلسلة)',
    targetPriceRangeDZD: '22,000 - 28,000 د.ج / حزمة',
    fabricRequirement: 'كريب كوري أو فسكوز > 180 GSM غير شفاف',
    requiredCnrcCode: '501.102',
    urgencyLabel: 'أكثر طلباً بالغرب',
    offersCount: 5,
    createdAt: 'منذ 4 ساعات',
  },
  {
    id: 'REQ-DZ-103',
    title: 'أطقم وبدلات أطفال قطنية مريحة (6 إلى 12 سنة)',
    buyerOrShop: 'أولياء ومشترون بالتجزئة',
    wilaya: '16 - الجزائر العاصمة',
    category: 'kids',
    saleType: 'retail',
    quantityLabel: 'طلب تجزئة متكرر (1-4 قطع)',
    targetPriceRangeDZD: '2,800 - 4,200 د.ج / طقم',
    fabricRequirement: 'قطن بيولوجي ناعم مطابق للمعايرة cm',
    requiredCnrcCode: '501.103',
    urgencyLabel: 'طلب مرتفع يومياً',
    offersCount: 2,
    createdAt: 'منذ 6 ساعات',
  },
  {
    id: 'REQ-DZ-104',
    title: 'كاراكو وقفطان جزائري مطرز بالمجبود (ورشات الأعراس)',
    buyerOrShop: 'مؤسسة النجمة للألبسة التقليدية',
    wilaya: '25 - قسنطينة',
    category: 'women',
    saleType: 'wholesale',
    quantityLabel: '25 قطعة فاخرة',
    targetPriceRangeDZD: '12,500 - 19,000 د.ج / قطعة',
    fabricRequirement: 'مخمل قطيفة حرة أو ساتان حريري مطرز',
    requiredCnrcCode: '601.201',
    urgencyLabel: 'موسم الأعراس',
    offersCount: 4,
    createdAt: 'منذ يوم',
  },
];

async function optimizePhotoFileToDataUrl(file: File, maxDim = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const rawResult = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير صالحة'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawResult);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = rawResult;
    };
    reader.readAsDataURL(file);
  });
}

interface MerchantLicensedPhotoSpaceProps {
  products: Product[];
  merchant?: MerchantProfile;
  currency?: AllowedCurrency;
  onProductPublished: (product: Product) => void;
  onProductUpdated?: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
  onOpenStore?: (vendorId: string) => void;
}

export const MerchantLicensedPhotoSpace: React.FC<MerchantLicensedPhotoSpaceProps> = ({
  products,
  merchant,
  currency = 'DZD',
  onProductPublished,
  onProductUpdated,
  onSelectProduct,
  onOpenStore,
}) => {
  const studioRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Market requested items state
  const [requestedGoods, setRequestedGoods] = useState<MarketRequestedGood[]>(FALLBACK_REQUESTED_GOODS);
  const [demandCategoryFilter, setDemandCategoryFilter] = useState<'all' | ClothingCategory>('all');
  const [selectedRequest, setSelectedRequest] = useState<MarketRequestedGood | null>(null);

  // Photo slots state (up to 6 photos)
  const [photoSlots, setPhotoSlots] = useState<PhotoSlotItem[]>([
    {
      id: 'slot-initial-1',
      url: LOCAL_WORKSHOP_PHOTO_PRESETS[0].url,
      caption: ANGLE_CAPTION_OPTIONS[0],
    },
  ]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isCompressingPhotos, setIsCompressingPhotos] = useState(false);

  // Image Studio modal state for active photo editing
  const [studioTargetSlotId, setStudioTargetSlotId] = useState<string | null>(null);

  // Form fields (Pre-bound cleanly to merchant profile if inside store)
  const [storeName, setStoreName] = useState(merchant?.storeName || 'ورشة الأناقة للألبسة الموثقة');
  const [wilaya, setWilaya] = useState(merchant?.wilaya || '19 - سطيف');
  const [phone, setPhone] = useState(merchant?.phone || '0550 88 99 11');
  const [whatsappPhone, setWhatsappPhone] = useState(merchant?.whatsappPhone || '213550889911');
  const [facebookUrl, setFacebookUrl] = useState(merchant?.socialLinks?.facebook || '');
  const [instagramUrl, setInstagramUrl] = useState(merchant?.socialLinks?.instagram || '');
  const [tiktokUrl, setTiktokUrl] = useState(merchant?.socialLinks?.tiktok || '');
  const [websiteUrl, setWebsiteUrl] = useState(merchant?.socialLinks?.website || '');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [licenseRegistryNumber, setLicenseRegistryNumber] = useState(
    merchant?.legalRegistrationNumber || 'RC-19/00-981240-A'
  );
  const [cnrcCode, setCnrcCode] = useState<string>('501.102');

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('men');
  const [saleType, setSaleType] = useState<SaleType>('wholesale');
  const [priceDZD, setPriceDZD] = useState<number>(18500);
  const [minPack, setMinPack] = useState<number>(12);
  const [stock, setStock] = useState<number>(36);
  const [fabric, setFabric] = useState('قطن جزائري 100% ممتاز');
  const [sizes, setSizes] = useState('M, L, XL, XXL');
  const [colors, setColors] = useState('أسود، كحلي، بيج');
  const [chestCm, setChestCm] = useState('104 - 114 سم');
  const [lengthCm, setLengthCm] = useState('74 - 80 سم');
  const [description, setDescription] = useState('');
  const [certifiedClothingOnly, setCertifiedClothingOnly] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [publishedSuccess, setPublishedSuccess] = useState<Product | null>(null);

  // Per-card active thumbnail preview index in the live gallery
  const [activeCardPhotoIdx, setActiveCardPhotoIdx] = useState<Record<string, number>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [campaignPhotosTotal, setCampaignPhotosTotal] = useState<number>(54);
  const [isAiCaptionLoading, setIsAiCaptionLoading] = useState(false);
  const [aiCaptionNote, setAiCaptionNote] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/merchants/photo-publishing-campaign')
      .then((res) => safeReadJsonBody<{ success?: boolean; campaign?: { totalPublishedClothingPhotos?: number } }>(res))
      .then((data) => {
        if (data?.success && typeof data.campaign?.totalPublishedClothingPhotos === 'number') {
          setCampaignPhotosTotal(data.campaign.totalPublishedClothingPhotos);
        }
      })
      .catch(() => {});
  }, []);

  const handleAiCaptionAssist = async () => {
    setIsAiCaptionLoading(true);
    setAiCaptionNote(null);
    setSubmitError(null);
    try {
      const res = await fetch('/api/ai/merchant-photo-caption-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          saleType,
          fabricHint: fabric,
          wilaya,
          photoCount: photoSlots.length,
          modelHint: productName,
        }),
      });
      const data = await safeReadJsonBody<{
        success?: boolean;
        modelUsed?: string;
        suggestedTitle?: string;
        suggestedDescription?: string;
        suggestedCmGuide?: string;
        suggestedAngleCaptions?: string[];
      }>(res);

      if (res.ok && data?.success) {
        if (!productName.trim() && data.suggestedTitle) {
          setProductName(data.suggestedTitle);
        }
        if (data.suggestedDescription) {
          setDescription(data.suggestedDescription);
        }
        if (data.suggestedCmGuide && !chestCm.includes('104')) {
          setChestCm(data.suggestedCmGuide.split('·')[0]?.trim() || chestCm);
        }
        if (Array.isArray(data.suggestedAngleCaptions) && data.suggestedAngleCaptions.length > 0) {
          setPhotoSlots((prev) =>
            prev.map((slot, idx) => ({
              ...slot,
              caption: data.suggestedAngleCaptions![idx] || slot.caption,
            }))
          );
        }
        setAiCaptionNote(
          `تم تنسيق الوصف وعناوين ${photoSlots.length} صور (${data.modelUsed === 'gemini-4-hydrogen' ? 'Gemini 4 Hydrogen' : 'المساعد النصي الموثق'}).`
        );
      }
    } catch {
      setSubmitError('تعذر تنسيق الوصف بالذكاء الاصطناعي حالياً.');
    } finally {
      setIsAiCaptionLoading(false);
    }
  };

  // Sync merchant context when switching stores
  useEffect(() => {
    if (merchant) {
      setStoreName(merchant.storeName);
      setWilaya(merchant.wilaya);
      setPhone(merchant.phone);
      setWhatsappPhone(merchant.whatsappPhone || merchant.phone.replace(/\D/g, ''));
      setFacebookUrl(merchant.socialLinks?.facebook || '');
      setInstagramUrl(merchant.socialLinks?.instagram || '');
      setTiktokUrl(merchant.socialLinks?.tiktok || '');
      setWebsiteUrl(merchant.socialLinks?.website || '');
      setLicenseRegistryNumber(merchant.legalRegistrationNumber);
    }
  }, [merchant]);

  // Fetch live requested buyer goods from server
  useEffect(() => {
    fetch('/api/products/requested-demands')
      .then((res) => (res.ok ? safeReadJsonBody<any>(res) : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.requestedGoods) && data.requestedGoods.length > 0) {
          setRequestedGoods(data.requestedGoods);
        }
      })
      .catch(() => {});
  }, []);

  // Legal clothing-only check
  const clothingValidation = useMemo(
    () =>
      validateClothingOnlyProduct(
        productName,
        `${description} ${selectedRequest?.title || ''}`,
        fabric
      ),
    [productName, description, fabric, selectedRequest]
  );

  const prePublishAudit = useMemo(
    () =>
      runPrePublishVerificationAudit({
        productName,
        fabric,
        description,
        packDescription: saleType === 'wholesale' ? `حزمة جملة (${minPack} قطعة مقاسات متسلسلة)` : undefined,
        saleType,
        priceDZD,
        minPack,
        stock,
        commissionRate: saleType === 'wholesale' ? 0.015 : 0.03,
        phone,
        whatsapp: whatsappPhone,
        chestCm,
        lengthCm,
        sizes,
        cnrcCode,
      }),
    [productName, fabric, description, saleType, minPack, priceDZD, stock, phone, whatsappPhone, chestCm, lengthCm, sizes, cnrcCode]
  );

  const handleAutoFixPrePublish = () => {
    setProductName(prePublishAudit.sanitizedFields.name);
    setFabric(prePublishAudit.sanitizedFields.fabric);
    if (description.trim()) {
      setDescription(prePublishAudit.sanitizedFields.description);
    }
    if (prePublishAudit.sanitizedFields.normalizedPhone) {
      setPhone(prePublishAudit.sanitizedFields.normalizedPhone);
    }
    if (prePublishAudit.sanitizedFields.normalizedWhatsapp) {
      setWhatsappPhone(prePublishAudit.sanitizedFields.normalizedWhatsapp);
    }
  };

  const filteredRequestedGoods = useMemo(() => {
    if (demandCategoryFilter === 'all') return requestedGoods;
    return requestedGoods.filter((item) => item.category === demandCategoryFilter);
  }, [requestedGoods, demandCategoryFilter]);

  // Gallery of recently published / multi-angle licensed products
  const licensedGalleryProducts = useMemo(() => {
    const scoped = merchant
      ? products.filter((p) => p.vendorId === merchant.id || p.vendorName === merchant.storeName)
      : products;
    const prioritized = [...scoped].sort((a, b) => {
      const aHasBadge = a.matchedRequestId || a.publishedAt ? 1 : 0;
      const bHasBadge = b.matchedRequestId || b.publishedAt ? 1 : 0;
      if (aHasBadge !== bHasBadge) return bHasBadge - aHasBadge;
      return (b.galleryImages?.length || 1) - (a.galleryImages?.length || 1);
    });
    return prioritized.slice(0, 6);
  }, [products, merchant]);

  const handleSelectRequestedDemand = (demand: MarketRequestedGood) => {
    setSelectedRequest(demand);
    setCategory(demand.category);
    setSaleType(demand.saleType);
    setFabric(demand.fabricRequirement);
    setCnrcCode(demand.requiredCnrcCode);
    if (!productName.trim()) {
      setProductName(`عرض ورشة معتمد: ${demand.title.split('(')[0].trim()}`);
    }
    if (demand.saleType === 'retail') {
      setPriceDZD(3400);
    } else {
      setPriceDZD(18500);
    }
    // Select matching sample photo angle automatically so merchant sees relevant garment framing immediately
    const matchingSample = LOCAL_WORKSHOP_PHOTO_PRESETS.find((s) => s.category === demand.category);
    if (matchingSample && photoSlots.length === 1 && photoSlots[0].id.startsWith('slot-initial')) {
      setPhotoSlots([
        { id: `slot-${Date.now()}`, url: matchingSample.url, caption: ANGLE_CAPTION_OPTIONS[0] },
      ]);
    }
    studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const ingestPhotoFiles = async (fileList: FileList | File[]) => {
    const imageFiles = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, 6 - photoSlots.length));
    if (imageFiles.length === 0) return;

    setIsCompressingPhotos(true);
    setSubmitError(null);
    try {
      const compressedUrls = await Promise.all(imageFiles.map((f) => optimizePhotoFileToDataUrl(f, 900)));
      setPhotoSlots((prev) => {
        const nextSlots = [...prev];
        compressedUrls.forEach((url, idx) => {
          if (nextSlots.length < 6) {
            nextSlots.push({
              id: `slot-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              url,
              caption: ANGLE_CAPTION_OPTIONS[nextSlots.length % ANGLE_CAPTION_OPTIONS.length],
            });
          }
        });
        return nextSlots;
      });
    } catch (err: any) {
      setSubmitError(err?.message || 'تعذر معالجة إحدى الصور المرفوعة.');
    } finally {
      setIsCompressingPhotos(false);
    }
  };

  const handleTogglePresetPhoto = (presetUrl: string, label: string) => {
    setPhotoSlots((prev) => {
      const exists = prev.some((s) => s.url === presetUrl);
      if (exists && prev.length > 1) {
        return prev.filter((s) => s.url !== presetUrl);
      }
      if (exists || prev.length >= 6) return prev;
      return [
        ...prev,
        {
          id: `slot-preset-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          url: presetUrl,
          caption: label,
        },
      ];
    });
  };

  const handleSetPrimaryCover = (slotId: string) => {
    setPhotoSlots((prev) => {
      const target = prev.find((s) => s.id === slotId);
      if (!target) return prev;
      return [target, ...prev.filter((s) => s.id !== slotId)];
    });
  };

  const handleRemoveSlot = (slotId: string) => {
    setPhotoSlots((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((s) => s.id !== slotId);
    });
  };

  const handleUpdateSlotCaption = (slotId: string, caption: string) => {
    setPhotoSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, caption } : s)));
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setPublishedSuccess(null);

    if (!productName.trim()) {
      setSubmitError('يرجى كتابة اسم السلعة أو الموديل بدقة.');
      return;
    }
    if (!clothingValidation.isValid || !prePublishAudit.canPublish) {
      setSubmitError(prePublishAudit.hardErrors[0]?.messageAr || clothingValidation.reason);
      return;
    }
    if (photoSlots.length === 0) {
      setSubmitError('يجب إرفاق صورة حقيقية واحدة على الأقل للسلعة المرخصة.');
      return;
    }

    const commissionRate = saleType === 'wholesale' ? 0.015 : 0.03;
    const vendorId = merchant?.id || `vendor-dz-${Date.now()}`;
    const coverImage = photoSlots[0].url;
    const galleryImages = photoSlots.map((s) => s.url);
    const photoCaptions = photoSlots.map((s) => s.caption);

    const normalizeLink = (val: string) => {
      const t = val.trim();
      if (!t || /^javascript:|^data:/i.test(t)) return undefined;
      return /^https?:\/\//i.test(t) ? t.replace(/^http:\/\//i, 'https://') : `https://${t}`;
    };

    const vendorSocialLinks: MerchantSocialLinks = {};
    const fb = normalizeLink(facebookUrl);
    const ig = normalizeLink(instagramUrl);
    const tt = normalizeLink(tiktokUrl);
    const web = normalizeLink(websiteUrl);
    if (fb) vendorSocialLinks.facebook = fb;
    if (ig) vendorSocialLinks.instagram = ig;
    if (tt) vendorSocialLinks.tiktok = tt;
    if (web) vendorSocialLinks.website = web;

    const cleanWhatsapp =
      prePublishAudit.sanitizedFields.normalizedWhatsapp ||
      whatsappPhone.replace(/\D/g, '') ||
      phone.replace(/\D/g, '');

    const payloadProduct: Product = {
      id: `prod-licensed-${Date.now()}`,
      name: prePublishAudit.sanitizedFields.name || productName.trim(),
      category,
      categoryLabel:
        category === 'women' ? 'ملابس نسائية' : category === 'kids' ? 'ملابس أطفال وأولاد' : 'ملابس رجالية',
      saleType,
      retailPriceDZD:
        saleType === 'retail' ? priceDZD : Math.round((priceDZD / Math.max(1, minPack)) * 1.3),
      wholesalePriceDZD: saleType === 'wholesale' ? priceDZD : undefined,
      wholesaleMinPack: saleType === 'wholesale' ? minPack : undefined,
      packDescription:
        saleType === 'wholesale' ? `حزمة جملة (${minPack} قطعة مقاسات متسلسلة)` : undefined,
      commissionRate,
      fabric: prePublishAudit.sanitizedFields.fabric || fabric.trim(),
      originWilaya: wilaya,
      vendorName: storeName.trim(),
      vendorId,
      vendorPhone: prePublishAudit.sanitizedFields.normalizedPhone || phone,
      vendorWhatsapp: cleanWhatsapp,
      vendorSocialLinks: Object.keys(vendorSocialLinks).length > 0 ? vendorSocialLinks : undefined,
      stock: prePublishAudit.numbersSummary.stock,
      sizes: sizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors: colors
        .split(/[،,]/)
        .map((c) => c.trim())
        .filter(Boolean),
      image: coverImage,
      galleryImages,
      photoCaptions,
      description:
        prePublishAudit.sanitizedFields.description ||
        `سلعة ألبسة مرخصة من ${storeName.trim()} (${wilaya}) مطابقة لمدونة CNRC رمز ${cnrcCode} ومعايرة السنتيمتر تحت القانون 18-05.`,
      cmDimensionsGuide: {
        chestCm,
        lengthCm,
      },
      law1805Compliant: true,
      clothingOnlyCertified: true,
      cnrcTextileCode: cnrcCode,
      licenseRegistryNumber: licenseRegistryNumber.trim(),
      matchedRequestId: selectedRequest?.id,
      requestedDemandTitle: selectedRequest?.title,
    };

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/products/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: payloadProduct }),
      });
      const data = await safeReadJsonBody<any>(res);

      if (!res.ok || !data?.success) {
        setSubmitError(data?.error || 'تعذر نشر الصور؛ يرجى التأكد من الامتثال للقانون 18-05.');
        return;
      }

      const savedProduct: Product = data.product ? { ...payloadProduct, ...data.product } : payloadProduct;
      onProductPublished(savedProduct);
      setPublishedSuccess(savedProduct);

      if (selectedRequest) {
        setRequestedGoods((prev) =>
          prev.map((reqItem) =>
            reqItem.id === selectedRequest.id
              ? { ...reqItem, offersCount: reqItem.offersCount + 1 }
              : reqItem
          )
        );
      }

      setProductName('');
      setDescription('');
      setSelectedRequest(null);
    } catch {
      setSubmitError('تعذر الاتصال بالخادم حالياً. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStudioSlot = photoSlots.find((s) => s.id === studioTargetSlotId) || null;

  return (
    <div className="space-y-8" dir="rtl">
      {/* Workspace Header Strip */}
      <div className="bg-stone-900 text-white rounded-2xl border border-stone-800 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <Camera className="w-4 h-4" />
              <span>فضاء التجار والورشات لنشر صور السلع المطلوبة والمرخصة</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400">القانون 18-05 و CNRC</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              انشر صور سلعك المرخصة ولبِّ طلبات السوق المباشرة بالصور الحقيقية
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              مساحة مخصصة للتجار وحرفيي الخياطة المعتمدين لرفع حتى 6 صور حقيقية (الواجهة، نسيج القماش، تفاصيل الخياطة وجدول السنتيمتر)، مع ربط العرض مباشرة بالسلع المطلوبة في الـ 58 ولاية وتوثيق رمز النشاط النسيجي.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0 bg-stone-800/80 border border-stone-700 rounded-xl p-4 text-center">
            <div>
              <span className="text-[11px] text-stone-400 block">صور منشورة</span>
              <span className="text-lg font-black text-amber-400 tabular-nums">
                {campaignPhotosTotal + photoSlots.length}
              </span>
            </div>
            <div className="border-r border-stone-700 pr-3">
              <span className="text-[11px] text-stone-400 block">طلبات نشطة</span>
              <span className="text-lg font-black text-white tabular-nums">
                {requestedGoods.length}
              </span>
            </div>
            <div className="border-r border-stone-700 pr-3">
              <span className="text-[11px] text-stone-400 block">التصريح القانوني</span>
              <span className="text-sm font-black text-emerald-400">ملابس فقط</span>
            </div>
          </div>
        </div>
      </div>

      {/* PANEL 1: Requested Market Goods Feed (السلع المطلوبة حالياً) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
              <Layers className="w-4 h-4 text-amber-700" />
              <span>بورصة السلع المطلوبة حالياً في السوق الجزائري</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-stone-950 mt-0.5">
              اختر طلباً لتلبية حاجة المشترين بنشر صور سلعتك المرخصة
            </h3>
          </div>

          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200 self-start sm:self-center text-xs">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'men', label: 'رجال' },
                { id: 'women', label: 'نساء' },
                { id: 'kids', label: 'أطفال' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setDemandCategoryFilter(cat.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
                  demandCategoryFilter === cat.id
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'text-stone-600 hover:text-stone-950'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRequestedGoods.map((demand) => {
            const isSelected = selectedRequest?.id === demand.id;
            return (
              <div
                key={demand.id}
                className={`rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-400/30'
                    : 'border-stone-200 bg-stone-50/70 hover:border-stone-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold text-stone-500">{demand.id} · {demand.createdAt}</span>
                    <span className="px-2 py-0.5 rounded bg-stone-900 text-amber-300 font-bold">
                      كود CNRC: {demand.requiredCnrcCode}
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-950 leading-snug">{demand.title}</h4>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-700 pt-1">
                    <div>
                      <span className="text-stone-500">المشتري / الولاية:</span>
                      <p className="font-bold text-stone-900 truncate">{demand.wilaya}</p>
                    </div>
                    <div>
                      <span className="text-stone-500">الكمية / النوع:</span>
                      <p className="font-bold text-stone-900">
                        {demand.quantityLabel} ({demand.saleType === 'wholesale' ? 'جملة' : 'تجزئة'})
                      </p>
                    </div>
                    <div>
                      <span className="text-stone-500">القماش المطلوب:</span>
                      <p className="font-semibold text-stone-800 truncate">{demand.fabricRequirement}</p>
                    </div>
                    <div>
                      <span className="text-stone-500">الميزانية المستهدفة:</span>
                      <p className="font-bold text-emerald-800 tabular-nums">{demand.targetPriceRangeDZD}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-200/80 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-stone-500 tabular-nums">
                    عروض الصور المنشورة: <strong className="text-stone-900">{demand.offersCount}</strong>
                  </span>

                  <button
                    type="button"
                    onClick={() => handleSelectRequestedDemand(demand)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black transition-colors flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-900 hover:bg-stone-800 text-amber-300'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{isSelected ? '✓ محدد للنشر الآن' : 'نشر صور لهذا الطلب'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* PANEL 2: Licensed Product Photo Upload & Verification Studio */}
      <section
        ref={studioRef}
        className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-7 space-y-6 shadow-2xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>استوديو نشر صور السلع المرخصة للتاجر</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-stone-950 mt-0.5">
              رفع وتوثيق معرض الصور الحقيقية والتحقق من الترخيص التجاري
            </h3>
          </div>

          {selectedRequest && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-300 px-3 py-1.5 rounded-xl text-xs">
              <span className="font-bold text-amber-950 truncate max-w-[260px]">
                تلبية طلب: {selectedRequest.title}
              </span>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="text-amber-800 hover:text-rose-700 font-black"
                title="إلغاء ربط الطلب"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handlePublishSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left/Top 6 cols: Photo Dropzone & Multi-Angle Manager */}
          <div className="lg:col-span-6 space-y-4">
            {/* Drag & Drop Photo Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                if (e.dataTransfer.files?.length) {
                  ingestPhotoFiles(e.dataTransfer.files);
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors space-y-3 ${
                isDraggingOver
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-stone-300 bg-stone-50/70 hover:border-stone-400'
              }`}
            >
              <div className="w-11 h-11 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center mx-auto shadow-xs">
                <Upload className="w-5 h-5" />
              </div>

              <div className="space-y-1">
                <p className="text-sm font-black text-stone-900">
                  اسحب وأفلت صور السلعة الحقيقية هنا أو اختر من جهازك
                </p>
                <p className="text-[11px] text-stone-500">
                  يُقبل حتى 6 صور بضغط ذكي تلقائي (الواجهة، نسيج القماش، الخياطة وجدول السنتيمتر cm)
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 flex-wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) {
                      ingestPhotoFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isCompressingPhotos || photoSlots.length >= 6}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {isCompressingPhotos
                      ? 'جاري تحسين وضغط الصور...'
                      : `رفع صور من الجهاز (${photoSlots.length}/6)`}
                  </span>
                </button>

                {photoSlots[0] && (
                  <button
                    type="button"
                    onClick={() => setStudioTargetSlotId(photoSlots[0].id)}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black transition-colors flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>تعديل وختم في الاستوديو</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Photo Slots Strip (Cover + Angles) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-stone-900 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-amber-700" />
                  <span>صور السلعة المرفقة ({photoSlots.length}/6):</span>
                </span>
                <span className="text-[11px] text-stone-500">الصورة الأولى هي الغلاف الرئيسي بالكتالوج</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {photoSlots.map((slot, index) => {
                  const isCover = index === 0;
                  return (
                    <div
                      key={slot.id}
                      className={`rounded-xl border p-2.5 bg-white space-y-2 ${
                        isCover ? 'border-amber-500 ring-1 ring-amber-300' : 'border-stone-200'
                      }`}
                    >
                      <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-stone-100">
                        <img
                          src={slot.url}
                          alt={slot.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {isCover && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-stone-950/90 text-amber-300 text-[10px] font-black">
                            الغلاف الرئيسي
                          </span>
                        )}
                      </div>

                      <select
                        value={slot.caption}
                        onChange={(e) => handleUpdateSlotCaption(slot.id, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-[11px] font-bold text-stone-800"
                      >
                        {ANGLE_CAPTION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <div className="flex items-center gap-1">
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryCover(slot.id)}
                              className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold flex items-center gap-1"
                            >
                              <Star className="w-3 h-3" />
                              <span>تعيين غلاف</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setStudioTargetSlotId(slot.id)}
                            className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold"
                          >
                            تحسين
                          </button>
                        </div>

                        {photoSlots.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(slot.id)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                            title="حذف الصورة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Local Workshop Presets */}
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
              <span className="text-[11px] font-bold text-stone-700 block">
                نماذج صور سريعة من ورشات الخياطة المعتمدة لإضافتها للمعرض:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {LOCAL_WORKSHOP_PHOTO_PRESETS.map((preset) => {
                  const isUsed = photoSlots.some((s) => s.url === preset.url);
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => handleTogglePresetPhoto(preset.url, preset.label)}
                      className={`rounded-lg overflow-hidden border transition-all text-center p-1 bg-white ${
                        isUsed ? 'border-emerald-600 ring-1 ring-emerald-400' : 'border-stone-200 hover:border-amber-400'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-4/3 object-cover rounded"
                      />
                      <span className="block text-[9.5px] font-bold text-stone-700 truncate mt-1">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right/Bottom 6 cols: Licensed Product & CNRC Authorization Details */}
          <div className="lg:col-span-6 space-y-4 text-xs">
            {/* License & Legal Authorization Box */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-emerald-950 flex items-center gap-1.5 text-xs">
                  <FileCheck className="w-4 h-4 text-emerald-700" />
                  <span>التحقق من الترخيص التجاري (CNRC / حرفي / مقاول ذاتي)</span>
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-bold">
                  إلزامي 18-05
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-800 mb-1">
                    كود النشاط المرخص في مدونة الألبسة (CNRC): *
                  </label>
                  <select
                    value={cnrcCode}
                    onChange={(e) => setCnrcCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white font-bold text-stone-900"
                  >
                    {OFFICIAL_ALGERIAN_TEXTILE_CNRC_CODES.map((entry) => (
                      <option key={entry.code} value={entry.code}>
                        {entry.code} — {entry.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">اسم المتجر / الورشة: *</label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white font-bold text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">رقم السجل / بطاقة الحرفي: *</label>
                  <input
                    type="text"
                    required
                    value={licenseRegistryNumber}
                    onChange={(e) => setLicenseRegistryNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white font-mono font-bold text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">ولاية المستودع (58 ولاية):</label>
                  <select
                    value={wilaya}
                    onChange={(e) => setWilaya(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white font-bold text-stone-900"
                  >
                    {ALGERIAN_WILAYAS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">هاتف البائع المباشر:</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white font-mono font-bold text-stone-900"
                  />
                </div>
              </div>

              {/* Seller Direct Contact & Social Links */}
              <div className="pt-2 border-t border-emerald-200/80 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-black text-emerald-950">
                  <span className="flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-700" />
                    <span>روابط الاتصال المباشر بالبائع (واتساب ووسائل التواصل):</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    placeholder="رقم واتساب (مثال: 213550889911)"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-[11px]"
                  />
                  <input
                    type="text"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    placeholder="رابط صفحة فيسبوك للمتجر"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-[11px]"
                  />
                  <input
                    type="text"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="رابط إنستغرام للورشة"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-[11px]"
                  />
                  <input
                    type="text"
                    value={tiktokUrl || websiteUrl}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v.includes('tiktok')) {
                        setTiktokUrl(v);
                      } else {
                        setWebsiteUrl(v);
                      }
                    }}
                    placeholder="رابط تيك توك أو موقع المتجر"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>

            {/* Product Specs & Live Clothing Guard */}
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  اسم سلعة الملابس أو الأنسجة: *
                </label>
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="مثال: طقم قمصان قطن جزائري صيفي (سيريا 12 قطعة)"
                  className={`w-full px-3 py-2.5 rounded-xl border font-bold text-stone-900 ${
                    !clothingValidation.isValid
                      ? 'bg-rose-50 border-rose-400 text-rose-950'
                      : 'bg-stone-50 border-stone-300'
                  }`}
                />
                {!clothingValidation.isValid && (
                  <div className="mt-2 p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-950 flex items-start gap-2 text-[11px]">
                    <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block">مرفوض تلقائياً بموجب القانون 18-05:</strong>
                      <span>{clothingValidation.reason}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الفئة:</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ClothingCategory)}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold"
                  >
                    <option value="men">رجالي</option>
                    <option value="women">نسائي</option>
                    <option value="kids">أطفال</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">نوع البيع:</label>
                  <select
                    value={saleType}
                    onChange={(e) => setSaleType(e.target.value as SaleType)}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold"
                  >
                    <option value="wholesale">جملة (1.5%)</option>
                    <option value="retail">تجزئة (3%)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">السعر (د.ج):</label>
                  <input
                    type="number"
                    min={400}
                    step={100}
                    required
                    value={priceDZD}
                    onChange={(e) => setPriceDZD(Math.max(0, Number(e.target.value)))}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 bg-stone-50 font-black tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">المخزون:</label>
                  <input
                    type="number"
                    min={1}
                    value={stock}
                    onChange={(e) => setStock(Math.max(1, Number(e.target.value)))}
                    className="w-full px-2.5 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">خامة القماش وكثافة النسيج: *</label>
                  <input
                    type="text"
                    required
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 font-semibold"
                  />
                </div>
                {saleType === 'wholesale' ? (
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">عدد القطع بالسيريا:</label>
                    <input
                      type="number"
                      min={2}
                      value={minPack}
                      onChange={(e) => setMinPack(Math.max(2, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold tabular-nums"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">المقاسات المتاحة:</label>
                    <input
                      type="text"
                      value={sizes}
                      onChange={(e) => setSizes(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
                    />
                  </div>
                )}
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-0.5 flex items-center gap-1">
                    <Ruler className="w-3 h-3" />
                    <span>محيط الصدر (cm):</span>
                  </label>
                  <input
                    type="text"
                    value={chestCm}
                    onChange={(e) => setChestCm(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-0.5">الطول (cm):</label>
                  <input
                    type="text"
                    value={lengthCm}
                    onChange={(e) => setLengthCm(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-0.5">الألوان المتوفرة:</label>
                  <input
                    type="text"
                    value={colors}
                    onChange={(e) => setColors(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="block font-bold text-stone-700">وصف التفاصيل الملتقطة بالصور:</label>
                  <button
                    type="button"
                    disabled={isAiCaptionLoading}
                    onClick={handleAiCaptionAssist}
                    className="px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{isAiCaptionLoading ? 'جارٍ التنسيق...' : 'تنسيق العنوان والوصف وزوايا الصور بالذكاء الاصطناعي'}</span>
                  </button>
                </div>
                {aiCaptionNote && (
                  <p className="text-[11px] font-bold text-emerald-800 mb-1.5">{aiCaptionNote}</p>
                )}
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="اشرح جودة الخياطة، ثبات الصباغة، وإمكانية المعاينة بالسنتيمتر قبل الدفع..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50"
                />
              </div>

              <label className="flex items-start gap-2 p-3 rounded-xl bg-stone-100 border border-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={certifiedClothingOnly}
                  onChange={(e) => setCertifiedClothingOnly(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-700"
                />
                <span className="text-[11px] text-stone-700 leading-relaxed">
                  أتعهد بأن جميع الصور المرفوعة حقيقية ومن ورشتي، وأن السلعة تخص قطاع <strong>الملابس والأنسجة المرخصة حصراً</strong> طبقاً للقانون 18-05 ومعايرة السنتيمتر (0 د.ج مسؤولية على المنصة).
                </span>
              </label>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 font-bold text-xs">
                  {submitError}
                </div>
              )}

              {publishedSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-xs flex items-center gap-1.5 text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>تم توثيق ونشر {publishedSuccess.galleryImages?.length || 1} صور لـ «{publishedSuccess.name}» بنجاح!</span>
                    </span>
                    <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-emerald-200">
                      CNRC: {publishedSuccess.cnrcTextileCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {onSelectProduct && (
                      <button
                        type="button"
                        onClick={() => onSelectProduct(publishedSuccess)}
                        className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-[11px] font-bold"
                      >
                        معاينة البطاقة المنشورة
                      </button>
                    )}
                    {onOpenStore && (
                      <button
                        type="button"
                        onClick={() => onOpenStore(publishedSuccess.vendorId)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Store className="w-3 h-3" />
                        <span>فتح صفحة المتجر</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <PrePublishAuditCard audit={prePublishAudit} onAutoFix={handleAutoFixPrePublish} />

              <button
                type="submit"
                disabled={isSubmitting || !certifiedClothingOnly || !clothingValidation.isValid || !prePublishAudit.canPublish || !productName.trim()}
                className="w-full py-3.5 px-5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 font-black text-sm shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'جارٍ التوثيق والنشر في الكتالوج والمتجر...'
                    : `توثيق ونشر صور السلعة المرخصة (${photoSlots.length} صور)`}
                </span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* PANEL 3: Live Showcase Gallery of Licensed & Requested Photos */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-stone-500">
              <Tag className="w-4 h-4 text-amber-700" />
              <span>معرض الصور المرخصة المنشورة من التجار</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-stone-950 mt-0.5">
              أحدث ألبومات السلع الموثقة بالصور المتعددة ({licensedGalleryProducts.length})
            </h3>
          </div>
          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
            جميع الصور خاضعة لمعايرة cm والقانون 18-05
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {licensedGalleryProducts.map((item) => {
            const gallery =
              item.galleryImages && item.galleryImages.length > 0 ? item.galleryImages : [item.image];
            const activeIdx = Math.min(activeCardPhotoIdx[item.id] || 0, gallery.length - 1);
            const activeSrc = gallery[activeIdx] || item.image;
            const isBroken = brokenImages[activeSrc];
            const displayPriceDZD =
              item.saleType === 'wholesale' ? item.wholesalePriceDZD || item.retailPriceDZD : item.retailPriceDZD;
            const formattedPrice = formatCurrencyPrice(displayPriceDZD, currency).formatted;

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="relative aspect-4/3 bg-stone-100 overflow-hidden">
                    {!isBroken && activeSrc ? (
                      <img
                        src={activeSrc}
                        alt={item.name}
                        onError={() => setBrokenImages((prev) => ({ ...prev, [activeSrc]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-stone-100 text-stone-400 p-4 text-center">
                        <Package className="w-8 h-8 mb-1.5 text-stone-300" />
                        <span className="text-xs font-bold text-stone-500">{item.name}</span>
                      </div>
                    )}

                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-stone-950/90 text-amber-300 text-[10.5px] font-black">
                      CNRC {item.cnrcTextileCode || '501.102'}
                    </span>
                  </div>

                  {/* Mini Multi-Angle Thumbnail Strip */}
                  {gallery.length > 1 && (
                    <div className="px-3 pt-2.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                      {gallery.slice(0, 5).map((imgUrl, idx) => (
                        <button
                          key={`${item.id}-thumb-${idx}`}
                          type="button"
                          onClick={() =>
                            setActiveCardPhotoIdx((prev) => ({ ...prev, [item.id]: idx }))
                          }
                          className={`w-11 h-8 rounded-md overflow-hidden border shrink-0 transition-all ${
                            activeIdx === idx
                              ? 'border-stone-900 ring-1 ring-stone-900'
                              : 'border-stone-200 opacity-75 hover:opacity-100'
                          }`}
                          title={item.photoCaptions?.[idx] || `زاوية ${idx + 1}`}
                        >
                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="p-4 space-y-2">
                    <div className="text-[11px] font-bold text-stone-500 truncate">
                      {item.vendorName} · {item.originWilaya}
                    </div>
                    <h4 className="text-sm font-black text-stone-950 line-clamp-2 leading-snug">
                      {item.name}
                    </h4>
                    {item.requestedDemandTitle && (
                      <p className="text-[11px] text-emerald-800 font-bold truncate">
                        استجابة لطلب: {item.requestedDemandTitle}
                      </p>
                    )}
                    <p className="text-[11px] text-stone-600 truncate">
                      {item.fabric} · {item.saleType === 'wholesale' ? 'جملة (سيريا)' : 'تجزئة'}
                    </p>

                    {/* Direct Seller Contact Links on Card */}
                    <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                      {item.vendorPhone && (
                        <a
                          href={sanitizeTelHref(item.vendorPhone)}
                          className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-amber-700" />
                          <span className="font-mono tabular-nums">{maskAlgerianPhonePublic(item.vendorPhone)}</span>
                        </a>
                      )}
                      {(item.vendorWhatsapp || item.vendorPhone) && (
                        <a
                          href={`https://wa.me/${sanitizeWhatsAppDigits(item.vendorWhatsapp || item.vendorPhone)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>واتساب</span>
                        </a>
                      )}
                      {(() => {
                        const fbUrl = sanitizeExternalHttpUrl(item.vendorSocialLinks?.facebook);
                        return fbUrl ? (
                          <a
                            href={fbUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold flex items-center gap-1"
                          >
                            <span>فيسبوك</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ) : null;
                      })()}
                      {(() => {
                        const igUrl = sanitizeExternalHttpUrl(item.vendorSocialLinks?.instagram);
                        return igUrl ? (
                          <a
                            href={igUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded bg-pink-50 hover:bg-pink-100 text-pink-900 font-bold flex items-center gap-1"
                          >
                            <span>إنستغرام</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ) : null;
                      })()}
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 bg-stone-50 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-stone-500 block">
                      {item.saleType === 'wholesale' ? 'سعر الجملة' : 'سعر القطعة'}
                    </span>
                    <span className="text-sm font-black text-stone-950 tabular-nums">
                      {formattedPrice}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black flex items-center gap-1"
                      title="تعديل صور السلعة وروابط الاتصال بالبائع"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>تعديل الصور والاتصال</span>
                    </button>
                    {onSelectProduct && (
                      <button
                        type="button"
                        onClick={() => onSelectProduct(item)}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>معاينة</span>
                      </button>
                    )}
                    {onOpenStore && (
                      <button
                        type="button"
                        onClick={() => onOpenStore(item.vendorId)}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-bold flex items-center gap-1"
                      >
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                        <span>المتجر</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Optional In-App Image Studio Modal for Polishing Uploaded Angles */}
      {activeStudioSlot && (
        <MerchantImageStudioModal
          isOpen={Boolean(activeStudioSlot)}
          onClose={() => setStudioTargetSlotId(null)}
          initialImageUrl={activeStudioSlot.url}
          merchant={merchant}
          onSaveImage={(editedDataUrl) => {
            setPhotoSlots((prev) =>
              prev.map((s) => (s.id === activeStudioSlot.id ? { ...s, url: editedDataUrl } : s))
            );
          }}
        />
      )}

      {/* Modal for Editing Published Garment Photos & Seller Contact Links */}
      <VendorProductMediaAndContactModal
        isOpen={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        product={editingProduct}
        merchant={merchant}
        onProductUpdated={(updated) => {
          onProductUpdated?.(updated);
          onProductPublished(updated);
        }}
      />
    </div>
  );
};
