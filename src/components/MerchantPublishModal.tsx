import React, { useState } from 'react';
import { 
  X, 
  PlusCircle, 
  CheckCircle2, 
  Store, 
  Phone, 
  MessageCircle, 
  FileCheck, 
  ShieldCheck, 
  Image as ImageIcon, 
  Ruler, 
  Sparkles, 
  Tag, 
  Info,
  DollarSign,
  AlertTriangle,
  Scale,
  Upload,
  Camera,
  Trash2,
  ExternalLink,
  Globe
} from 'lucide-react';
import { Product, ClothingCategory, SaleType, MerchantProfile } from '../types';
import { ALGERIAN_WILAYAS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { validateClothingOnlyProduct, OFFICIAL_ALGERIAN_TEXTILE_CNRC_CODES } from '../utils/clothingLegalAuthorization';
import { MerchantImageStudioModal } from './MerchantImageStudioModal';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { sanitizeExternalHttpUrl } from '../utils/safeUrl';
import {
  SeasonId,
  suggestPublishSeasonFromInput,
  getSeasonalPublishRuleLabel,
} from '../utils/seasonalEngine';
import { runPrePublishVerificationAudit } from '../utils/offlineContinuityEngine';
import { PrePublishAuditCard } from './PrePublishAuditCard';

interface MerchantPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublishProduct: (product: Product, merchantProfile?: Partial<MerchantProfile>) => void;
  defaultVendorId?: string;
}

const SAMPLE_APPAREL_IMAGES = [
  { label: 'بدلة وسترة رجالية فاخرة', url: '/src/assets/images/mens_blazer_suit_1794586805012.jpg' },
  { label: 'جينز دينيم وبولو رجالي', url: '/src/assets/images/mens_denim_jeans_1794586804577.jpg' },
  { label: 'عباية وفستان كريب ملكي', url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg' },
  { label: 'كاراكو جزائري مطرز بالمجبود', url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg' },
  { label: 'طقم أطفال قطني مريح', url: '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg' },
  { label: 'حزم وسيريات جملة من الورشة', url: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg' }
];

export const APPAREL_COLOR_SWATCHES = [
  { name: 'أسود ملكي', hex: '#111827', border: '#374151' },
  { name: 'كحلي داكن', hex: '#1e3a8a', border: '#1d4ed8' },
  { name: 'بيج صحراوي', hex: '#d4b996', border: '#b8976b' },
  { name: 'أبيض ناصع', hex: '#ffffff', border: '#d1d5db' },
  { name: 'رمادي ترابي', hex: '#6b7280', border: '#4b5563' },
  { name: 'زيتي عسكري', hex: '#3f4f24', border: '#2f3d1b' },
  { name: 'خمري بوردو', hex: '#881337', border: '#9f1239' },
  { name: 'أزرق نيلي', hex: '#2563eb', border: '#1d4ed8' },
  { name: 'خردلي دافئ', hex: '#ca8a04', border: '#a16207' },
  { name: 'وردي بودرة', hex: '#f43f5e', border: '#e11d48' },
  { name: 'أخضر زمردي', hex: '#065f46', border: '#047857' },
  { name: 'بنّي كلاسيكي', hex: '#451a03', border: '#78350f' }
];

export const MerchantPublishModal: React.FC<MerchantPublishModalProps> = ({
  isOpen,
  onClose,
  onPublishProduct,
  defaultVendorId = 'v-01'
}) => {

  const existingMerchant = ALGERIAN_MERCHANT_PROFILES[defaultVendorId];

  // Free Merchant Publish vs Detailed Spec mode
  const [publishMode, setPublishMode] = useState<'free' | 'detailed'>('free');
  const [optionalLinks, setOptionalLinks] = useState<Array<{ label: string; url: string }>>([]);
  const [optionalLinkLabel, setOptionalLinkLabel] = useState('');
  const [optionalLinkUrl, setOptionalLinkUrl] = useState('');
  const [optionalLinkError, setOptionalLinkError] = useState<string | null>(null);

  // Product fields
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('men');
  const [saleType, setSaleType] = useState<SaleType>('wholesale');
  const [priceDZD, setPriceDZD] = useState<number>(18500);
  const [minPack, setMinPack] = useState<number>(12);
  const [packDesc, setPackDesc] = useState('كرتون جملة يضم 12 قطعة مقاسات متسلسلة');
  const [fabric, setFabric] = useState('قطن جزائري 100% ممتاز');
  const [stock, setStock] = useState<number>(40);
  const [sizes, setSizes] = useState('M, L, XL, XXL');
  const [colors, setColors] = useState('أسود, كحلي, رمادي, ترابي');
  const [selectedColorsList, setSelectedColorsList] = useState<string[]>(['أسود ملكي', 'كحلي داكن', 'بيج صحراوي']);
  const [customColorInput, setCustomColorInput] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [publishRoundTheClock24h, setPublishRoundTheClock24h] = useState(true);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(SAMPLE_APPAREL_IMAGES[0].url);
  const [isStudioOpen, setIsStudioOpen] = useState(false);

  // Extra gallery images
  const [selectedGalleryImages, setSelectedGalleryImages] = useState<string[]>([
    SAMPLE_APPAREL_IMAGES[0].url,
    SAMPLE_APPAREL_IMAGES[1].url
  ]);
  const [cnrcTextileCode, setCnrcTextileCode] = useState('501.102');
  const [requestedDemandTitle, setRequestedDemandTitle] = useState('');
  const [isArtisanalCraft, setIsArtisanalCraft] = useState(false);
  const [hasManualSeasonOverride, setHasManualSeasonOverride] = useState(false);
  const [publishSeason, setPublishSeason] = useState<SeasonId>(() =>
    suggestPublishSeasonFromInput({ fabric: 'قطن جزائري 100% ممتاز' })
  );

  const [photoOptFeedback, setPhotoOptFeedback] = useState<string | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/')).slice(0, 4);
    if (files.length === 0) return;
    files.forEach((file, idx) => {
      const origKb = Math.max(1, Math.round(file.size / 1024));
      const reader = new FileReader();
      reader.onload = (ev) => {
        const rawUrl = ev.target?.result as string;
        if (!rawUrl) return;
        const img = new window.Image();
        img.onload = () => {
          const scale = Math.min(1, 900 / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          const optimized = ctx ? (ctx.drawImage(img, 0, 0, canvas.width, canvas.height), canvas.toDataURL('image/jpeg', 0.82)) : rawUrl;
          const outKb = Math.max(1, Math.round((optimized.length * 0.75) / 1024));
          if (idx === 0) {
            setImageUrl(optimized);
            setPhotoOptFeedback(
              `تم تحسين الصورة علمياً: ${canvas.width}×${canvas.height}px · من ${origKb} KB إلى ≈ ${outKb} KB (جاهزة لـ Google والهاتف).`
            );
          }
          setSelectedGalleryImages((prev) => Array.from(new Set([optimized, ...prev])).slice(0, 6));
        };
        img.onerror = () => {
          if (idx === 0) {
            setImageUrl(rawUrl);
            setPhotoOptFeedback('تم إرفاق الصورة — يُنصح بفحصها عبر الإطار العلمي قبل النشر.');
          }
          setSelectedGalleryImages((prev) => Array.from(new Set([rawUrl, ...prev])).slice(0, 6));
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  // cm dimensions (Law 09-03)
  const [chestCm, setChestCm] = useState('108 - 116 سم');
  const [waistCm, setWaistCm] = useState('86 - 98 سم');
  const [lengthCm, setLengthCm] = useState('76 - 82 سم');

  // Merchant contact & store fields (كل تاجر صفحتو ورقم هاتفه)
  const [storeName, setStoreName] = useState(existingMerchant?.storeName || 'ورشة الخياطة الجزائرية العصرية');
  const [ownerName, setOwnerName] = useState(existingMerchant?.ownerName || 'عبد الكريم بن صالح');
  const [phone, setPhone] = useState(existingMerchant?.phone || '0550 88 99 11');
  const [whatsapp, setWhatsapp] = useState(existingMerchant?.whatsappPhone || '213550889911');
  const [wilaya, setWilaya] = useState(existingMerchant?.wilaya || '19 - سطيف');
  const [district, setDistrict] = useState('حي الباز التجاري');
  const [legalReg, setLegalReg] = useState(existingMerchant?.legalRegistrationNumber || 'RC-19/00-••••••-A');
  const [agreedToLaw1805, setAgreedToLaw1805] = useState(true);

  // Social media channels (مواقع تواصل التاجر مع المشترين)
  const [facebook, setFacebook] = useState(existingMerchant?.socialLinks?.facebook || 'https://facebook.com/ateliers.dz');
  const [instagram, setInstagram] = useState(existingMerchant?.socialLinks?.instagram || 'https://instagram.com/fashion.dz');
  const [tiktok, setTikTok] = useState(existingMerchant?.socialLinks?.tiktok || 'https://tiktok.com/@algeria_garments');
  const [telegram, setTelegram] = useState(existingMerchant?.socialLinks?.telegram || 'https://t.me/dz_textile_wholesale');
  const [viber, setViber] = useState(existingMerchant?.socialLinks?.viber || '213550889911');

  // Wholesale Volume Tier: 1.5% for standard, 1.0% for volume/seria
  const [wholesaleTier, setWholesaleTier] = useState<'standard' | 'volume'>('standard');

  // Success & Error state
  const [isSuccess, setIsSuccess] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Scientific Digitization & Partner Error Repair state
  const [isDiagnosingScientific, setIsDiagnosingScientific] = useState(false);
  const [scientificReport, setScientificReport] = useState<{
    canPublish: boolean;
    readinessScorePct: number;
    aiEngineUsed: string;
    aiAdviceAr: string;
    repairedCount: number;
    repairedActions: Array<{ code: string; areaAr: string; issueAr: string; fixAr: string }>;
    scientificChecks: Array<{ id: string; labelAr: string; passed: boolean; detailAr: string }>;
    partnerChecks: Array<{ partnerId: string; partnerNameAr: string; ready: boolean; noteAr: string }>;
  } | null>(null);

  const handleRunScientificFramingAndPartnerFix = async (rawError?: string) => {
    setIsDiagnosingScientific(true);
    try {
      const res = await fetch('/api/merchants/scientific-publish-diagnose-and-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName,
          productName,
          category,
          saleType,
          fabric,
          description,
          wilaya,
          priceDZD,
          chestCm,
          waistCm,
          lengthCm,
          imageUrl: customImageUrl.trim() || imageUrl,
          galleryImages: selectedGalleryImages,
          rawError: rawError || undefined,
          useAi: true,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.repairedFields) {
        setScientificReport(data);
        const rf = data.repairedFields;
        if (rf.storeName) setStoreName(rf.storeName);
        if (rf.productName) setProductName(rf.productName);
        if (rf.fabric) setFabric(rf.fabric);
        if (rf.description) setDescription(rf.description);
        if (rf.chestCm) setChestCm(rf.chestCm);
        if (rf.waistCm) setWaistCm(rf.waistCm);
        if (rf.lengthCm) setLengthCm(rf.lengthCm);
        if (Number.isFinite(Number(rf.priceDZD)) && Number(rf.priceDZD) >= 100) setPriceDZD(Number(rf.priceDZD));
        if (rf.imageUrl) setImageUrl(rf.imageUrl);
        if (Array.isArray(rf.galleryImages) && rf.galleryImages.length > 0) {
          setSelectedGalleryImages(rf.galleryImages);
        }
        if (data.canPublish) setPublishError(null);
      } else {
        setPublishError(data?.error || 'تعذر تنفيذ الفحص العلمي الآن، حاول مجدداً.');
      }
    } catch {
      setPublishError('تعذر الاتصال بمحرك الفحص العلمي — تحقق من الشبكة ثم أعد المحاولة.');
    } finally {
      setIsDiagnosingScientific(false);
    }
  };

  // Strict Clothing Only Verification under Algerian Law 18-05
  const clothingValidation = validateClothingOnlyProduct(productName, description, fabric);

  // Commission logic: 3% for Retail, 1.5% down to 1.0% for Wholesale
  const commissionRate = saleType === 'retail' 
    ? 0.03 
    : wholesaleTier === 'volume' 
      ? 0.01 
      : 0.015;
  const platformFee = Math.round(priceDZD * commissionRate);
  const merchantNetTakeHome = priceDZD - platformFee;

  const prePublishAudit = React.useMemo(
    () =>
      runPrePublishVerificationAudit({
        productName,
        fabric: publishMode === 'free' ? (fabric.trim() || 'نسيج ملابس معتمد') : fabric,
        description,
        packDescription: saleType === 'wholesale' ? packDesc : undefined,
        saleType,
        priceDZD,
        minPack,
        stock,
        commissionRate,
        phone: publishMode === 'free' ? '' : phone,
        whatsapp: publishMode === 'free' ? '' : whatsapp,
        chestCm: publishMode === 'free' ? undefined : chestCm,
        lengthCm: publishMode === 'free' ? undefined : lengthCm,
        sizes,
        cnrcCode: cnrcTextileCode,
        freePublishMode: publishMode === 'free',
      }),
    [productName, fabric, description, packDesc, saleType, priceDZD, minPack, stock, commissionRate, phone, whatsapp, chestCm, lengthCm, sizes, cnrcTextileCode, publishMode]
  );

  const handleAutoFixPrePublish = () => {
    setProductName(prePublishAudit.sanitizedFields.name);
    setFabric(prePublishAudit.sanitizedFields.fabric);
    if (description.trim()) {
      setDescription(prePublishAudit.sanitizedFields.description);
    }
    if (prePublishAudit.sanitizedFields.packDescription) {
      setPackDesc(prePublishAudit.sanitizedFields.packDescription);
    }
    if (prePublishAudit.sanitizedFields.normalizedPhone) {
      setPhone(prePublishAudit.sanitizedFields.normalizedPhone);
    }
    if (prePublishAudit.sanitizedFields.normalizedWhatsapp) {
      setWhatsapp(prePublishAudit.sanitizedFields.normalizedWhatsapp);
    }
  };

  const handleAddOptionalLink = () => {
    setOptionalLinkError(null);
    const raw = optionalLinkUrl.trim();
    if (!raw) return;
    const safe = sanitizeExternalHttpUrl(raw);
    if (!safe) {
      setOptionalLinkError('يرجى إدخال رابط موقع صالح يبدأ بـ https:// أو اسم نطاق صحيح.');
      return;
    }
    const cleanLabel = optionalLinkLabel.trim() || 'رابط عرض التاجر';
    setOptionalLinks((prev) =>
      prev.some((x) => x.url === safe) ? prev : [...prev, { label: cleanLabel, url: safe }].slice(0, 6)
    );
    setOptionalLinkLabel('');
    setOptionalLinkUrl('');
  };

  const toggleGalleryImage = (url: string) => {
    setSelectedGalleryImages(prev => 
      prev.includes(url) ? prev.filter(u => u !== url) : [...prev, url]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() || (publishMode !== 'free' && !phone.trim())) return;
    setPublishError(null);

    // Reject non-clothing or invalid numbers pre-publish
    if (!clothingValidation.isValid || !prePublishAudit.canPublish) {
      setPublishError(
        prePublishAudit.hardErrors[0]?.messageAr ||
          clothingValidation.reason ||
          'يرجى تصحيح الأرقام أو بيانات السلعة قبل النشر.'
      );
      return;
    }

    // Merge optional links + any pending typed link in optionalLinkUrl
    const mergedOptionalLinks = [...optionalLinks];
    if (optionalLinkUrl.trim()) {
      const pendingSafe = sanitizeExternalHttpUrl(optionalLinkUrl.trim());
      if (!pendingSafe) {
        setPublishError('الرابط الإضافي غير صالح — يرجى إدخال رابط يبدأ بـ https:// أو تركه فارغاً.');
        return;
      }
      if (!mergedOptionalLinks.some((x) => x.url === pendingSafe)) {
        mergedOptionalLinks.push({
          label: optionalLinkLabel.trim() || 'رابط عرض التاجر',
          url: pendingSafe,
        });
      }
    }

    const vendorId = defaultVendorId || `vendor-dz-${Date.now()}`;
    const vendorSocials =
      publishMode === 'free'
        ? mergedOptionalLinks.length > 0
          ? {
              website: mergedOptionalLinks[0].url,
              facebook: mergedOptionalLinks.find((l) => /facebook\.com|fb\.com/i.test(l.url))?.url,
              instagram: mergedOptionalLinks.find((l) => /instagram\.com/i.test(l.url))?.url,
              tiktok: mergedOptionalLinks.find((l) => /tiktok\.com/i.test(l.url))?.url,
              telegram: mergedOptionalLinks.find((l) => /t\.me|telegram/i.test(l.url))?.url,
            }
          : undefined
        : {
            facebook: sanitizeExternalHttpUrl(facebook) || undefined,
            instagram: sanitizeExternalHttpUrl(instagram) || undefined,
            tiktok: sanitizeExternalHttpUrl(tiktok) || undefined,
            telegram: sanitizeExternalHttpUrl(telegram) || undefined,
            viber: viber.trim() || undefined,
          };

    const categoryDefaultImg =
      category === 'women'
        ? '/src/assets/images/womens_crepe_abaya_1794586805831.jpg'
        : category === 'kids'
          ? '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg'
          : '/src/assets/images/mens_blazer_suit_1794586805012.jpg';

    const effectiveImage = customImageUrl.trim()
      ? customImageUrl.trim()
      : publishMode === 'free' && imageUrl === SAMPLE_APPAREL_IMAGES[0].url
        ? categoryDefaultImg
        : imageUrl;
    const finalGallery = Array.from(new Set([effectiveImage, ...selectedGalleryImages]));

    // Build rich merged color swatches
    const customColors = customColorInput.split(',').map(c => c.trim()).filter(Boolean);
    const fallbackColors = colors.split(',').map(c => c.trim()).filter(Boolean);
    const finalColors = Array.from(new Set([
      ...selectedColorsList,
      ...customColors,
      ...fallbackColors
    ]));

    const newProduct: Product = {
      id: `prod-dz-${Date.now()}`,
      name: prePublishAudit.sanitizedFields.name || productName.trim(),
      category,
      categoryLabel: category === 'men' ? 'ملابس رجالية' : category === 'women' ? 'ملابس نسائية' : 'ملابس أطفال وأولاد',
      saleType,
      retailPriceDZD: saleType === 'retail' ? priceDZD : Math.round(priceDZD / (minPack || 12) * 1.35),
      wholesalePriceDZD: saleType === 'wholesale' ? priceDZD : undefined,
      wholesaleMinPack: saleType === 'wholesale' ? minPack : undefined,
      packDescription: saleType === 'wholesale' ? (prePublishAudit.sanitizedFields.packDescription || packDesc) : undefined,
      commissionRate,
      fabric: prePublishAudit.sanitizedFields.fabric || fabric.trim() || 'نسيج ملابس معتمد',
      originWilaya: wilaya,
      originDistrict: district,
      vendorName: storeName,
      vendorId,
      vendorPhone: publishMode === 'free' ? undefined : (prePublishAudit.sanitizedFields.normalizedPhone || phone),
      vendorWhatsapp: publishMode === 'free' ? undefined : (prePublishAudit.sanitizedFields.normalizedWhatsapp || whatsapp),
      vendorSocialLinks: vendorSocials,
      optionalLinks: mergedOptionalLinks.length > 0 ? mergedOptionalLinks : undefined,
      freeMerchantPublish: publishMode === 'free',
      stock: prePublishAudit.numbersSummary.stock,
      sizes: sizes.split(',').map(s => s.trim()),
      colors: finalColors.length > 0 ? finalColors : ['ألوان متعددة حسب رغبة الزبون'],
      image: effectiveImage,
      galleryImages: finalGallery,
      description: prePublishAudit.sanitizedFields.description || `عرض مباشر من ${storeName} بالـ ${wilaya}. تخضع جميع القطع للمعاينة وفحص المقاس بالسنتيمتر طبقاً للقانون 18-05. تم النشر الفوري 24/24.`,
      isArtisanalLuxury: isArtisanalCraft,
      isArtisanalCraft: isArtisanalCraft || publishSeason === 'autumn',
      publishSeason,
      seasonalPublishRuleAr: getSeasonalPublishRuleLabel(publishSeason),
      cmDimensionsGuide: {
        chestCm,
        waistCm,
        lengthCm
      },
      law1805Compliant: true,
      clothingOnlyCertified: true,
      cnrcTextileCode,
      licenseRegistryNumber: legalReg,
      requestedDemandTitle: requestedDemandTitle.trim() || undefined,
      vendorReputation: {
        vendorId,
        vendorName: storeName,
        reputationScore: 99,
        averageRating: 5.0,
        totalReviewsCount: 1,
        completedOrdersCount: 1,
        cmComplianceRate: 100,
        deliveryOnTimeRate: 100,
        zeroDisputeBadge: true,
        verifiedStatusBadge: 'تاجر ملابس وأنسجة معتمد مطابق للقانون 18-05',
        establishedYear: 2024,
        recentReviews: []
      }
    };


    const merchantProfileUpdate: Partial<MerchantProfile> = {
      id: vendorId,
      storeName,
      ownerName,
      phone,
      whatsappPhone: whatsapp,
      wilaya,
      legalRegistrationNumber: legalReg,
      socialLinks: vendorSocials,
    };

    setIsPublishing(true);
    try {
      const pubRes = await fetch('/api/products/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product: newProduct }),
      });
      const pubData = await safeReadJsonBody<any>(pubRes);
      if (!pubRes.ok || !pubData?.success) {
        setPublishError(pubData?.error || 'تعذر نشر السلعة. يرجى التحقق من البيانات والامتثال للقانون 18-05.');
        setIsPublishing(false);
        return;
      }

      const savedProduct = pubData.product ? { ...newProduct, ...pubData.product } : newProduct;
      onPublishProduct(savedProduct, merchantProfileUpdate);

      // Broadcast to live merchant arrivals and Google Maps stream
      fetch('/api/merchants/news-broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantName: storeName,
          wilaya,
          productTitle: productName,
          priceDZD,
          clothingTypeLabel: category === 'men' ? 'ملابس رجالية' : category === 'women' ? 'ملابس نسائية' : 'ملابس أطفال',
          phone,
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(wilaya + ' ' + (district || ''))}`
        })
      }).catch(() => {});

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 1500);
    } catch (err: any) {
      const msg =
        err?.message && typeof err.message === 'string'
          ? `تعذر إرسال السلعة للخادم (${err.message}). اضغط «إصلاح تلقائي مع الشركاء» لمعالجة البيانات وإعادة المحاولة بأمان.`
          : 'تعذر الاتصال بالخادم أثناء النشر — لم تُحفظ السلعة بعد. اضغط «إصلاح تلقائي مع الشركاء» للتحقق وإعادة المحاولة.';
      setPublishError(msg);
      setIsSuccess(false);
    } finally {
      setIsPublishing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-black">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  تسجيل سلعة جديدة ونشرها في المنصة
                </h2>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-bold">
                  صلاحيات بيع الملابس فقط 🧵 (القانون 18-05)
                </span>
              </div>
              <p className="text-xs text-stone-300">
                بوابة التجار والورشات الجزائرية · حصر قانوني حصري للملابس والمنسوجات بموجب القانون 18-05
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-stone-800 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>


        {/* Modal Form Body */}
        <div className="overflow-y-auto p-5 sm:p-6 flex-1 space-y-6 text-xs">
          
          {isSuccess ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-stone-900">تم تسجيل ونشر سلعتك بنجاح!</h3>
              <p className="text-stone-600 max-w-md mx-auto">
                أصبحت سلعتك معروضة فوراً في الكتالوج العام وفي صفحة متجرك الشخصية مع رقم هاتفك المباشر وزر الواتساب.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Publishing Mode Switcher: Free Clothing Publish vs Detailed Spec Mode */}
              <div className="p-2 bg-stone-100 rounded-2xl border border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPublishMode('free')}
                  className={`p-3 rounded-xl text-right transition-colors border ${
                    publishMode === 'free'
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-800 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="font-black text-xs">حرية التاجر (نشر سريع للملابس فقط)</div>
                  <div className={`text-[10.5px] mt-0.5 ${publishMode === 'free' ? 'text-amber-300' : 'text-stone-500'}`}>
                    ملابس فقط + السعر بالدينار + الروابط إن وجدت (بلا تعقيد)
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPublishMode('detailed')}
                  className={`p-3 rounded-xl text-right transition-colors border ${
                    publishMode === 'detailed'
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-800 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="font-black text-xs">النشر التفصيلي الكامل</div>
                  <div className={`text-[10.5px] mt-0.5 ${publishMode === 'detailed' ? 'text-amber-300' : 'text-stone-500'}`}>
                    إضافة جدول السنتيمتر، السجل التجاري، الألوان، وكافة المواصفات
                  </div>
                </button>
              </div>

              {publishMode === 'free' ? (
                <div className="space-y-5">
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-sm text-stone-900">
                        نشر علمي سريع — اسم المتجر، قطعة الملابس، السعر، والصور
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleRunScientificFramingAndPartnerFix()}
                        disabled={isDiagnosingScientific}
                        className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Sparkles className={`w-3.5 h-3.5 text-emerald-200 ${isDiagnosingScientific ? 'animate-spin' : ''}`} />
                        <span>{isDiagnosingScientific ? 'جارٍ التأطير العلمي...' : 'ضبط علمي تلقائي + فحص الشركاء'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block font-bold text-stone-800 flex items-center gap-1">
                          <Store className="w-3.5 h-3.5 text-emerald-700" />
                          <span>اسم المتجر أو الورشة (يظهر للمشتري): *</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          placeholder="مثال: ورشة الأناقة للألبسة — سطيف"
                          className="w-full p-2.5 rounded-xl font-bold text-stone-900 border border-stone-300 bg-white"
                        />
                        <div className="text-[10px] text-stone-500 font-mono truncate">
                          رابط المتجر الرقمي: souq-alanaqadz.com/?store={encodeURIComponent((storeName || 'store').trim().replace(/\s+/g, '-').slice(0, 32))}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="block font-bold text-stone-800">الولاية (لنقطة الشحن والمعاينة):</label>
                        <select
                          value={wilaya}
                          onChange={(e) => setWilaya(e.target.value)}
                          className="w-full p-2.5 rounded-xl font-semibold text-stone-900 border border-stone-300 bg-white"
                        >
                          {ALGERIAN_WILAYAS.map((w) => (
                            <option key={w} value={w}>{w}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-bold text-stone-800">
                        1. اسم قطعة الملابس أو السيريا (ملابس وأنسجة حصراً): *
                      </label>
                      <input
                        type="text"
                        required
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="مثال: قميص كتان صيفي رجالي / فستان كريب / سيري جينز أطفال 12 قطعة"
                        className={`w-full p-3 rounded-xl font-bold text-stone-900 border bg-white ${
                          !clothingValidation.isValid || prePublishAudit.hardErrors.some((er) => er.field === 'productName')
                            ? 'border-rose-400 bg-rose-50'
                            : 'border-stone-300'
                        }`}
                      />
                      {(!clothingValidation.isValid || prePublishAudit.hardErrors.some((er) => er.field === 'productName')) && productName.trim().length > 1 ? (
                        <div className="p-2.5 bg-rose-100 border border-rose-300 rounded-xl text-rose-950 text-[11px] font-bold flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>
                            {prePublishAudit.hardErrors.find((er) => er.field === 'productName')?.messageAr || clothingValidation.reason}
                          </span>
                        </div>
                      ) : productName.trim().length >= 2 ? (
                        <div className="text-[11px] font-bold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>متوافق 100% مع متطلبات الملابس فقط.</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">نوع الملابس:</label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value as ClothingCategory)}
                          className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-semibold"
                        >
                          <option value="men">ملابس رجالية</option>
                          <option value="women">ملابس نسائية وعبايات</option>
                          <option value="kids">ملابس أطفال</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-stone-700 mb-1">طبيعة البيع:</label>
                        <select
                          value={saleType}
                          onChange={(e) => setSaleType(e.target.value as SaleType)}
                          className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-semibold"
                        >
                          <option value="retail">تجزئة (عمولة 3%)</option>
                          <option value="wholesale">جملة / سيريا (عمولة 1.5%)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-stone-700 mb-1">
                          2. السعر (د.ج DZD): *
                        </label>
                        <input
                          type="number"
                          min={100}
                          step={50}
                          required
                          value={priceDZD}
                          onChange={(e) => setPriceDZD(Number(e.target.value))}
                          className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-black text-base text-stone-950 font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-stone-200 flex items-center justify-between text-xs">
                      <span className="text-stone-600 font-semibold">
                        صافي التاجر المضمون ({saleType === 'wholesale' ? '98.5% – 99%' : '97%'}):
                      </span>
                      <span className="font-black text-emerald-800 font-mono tabular-nums text-sm">
                        {merchantNetTakeHome.toLocaleString()} د.ج
                      </span>
                    </div>
                  </div>

                  {/* 3. Optional Links (إن وجدت) */}
                  <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-stone-900 flex items-center gap-1.5">
                        <Globe className="w-4 h-4 text-stone-700" />
                        <span>3. روابط التاجر أو عرض الملابس (إن وجدت — اختياري تماماً):</span>
                      </span>
                      <span className="text-[10px] text-stone-500 font-semibold">
                        متجر، فيسبوك، إنستغرام، تيك توك، أو رابط كتالوج
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={optionalLinkLabel}
                        onChange={(e) => setOptionalLinkLabel(e.target.value)}
                        placeholder="وصف الرابط (اختياري، مثلاً: صفحة المتجر)"
                        className="sm:col-span-4 p-2.5 bg-white border border-stone-300 rounded-xl text-xs"
                      />
                      <input
                        type="text"
                        value={optionalLinkUrl}
                        onChange={(e) => setOptionalLinkUrl(e.target.value)}
                        placeholder="https://... (اتركه فارغاً إن لم يوجد رابط)"
                        className="sm:col-span-6 p-2.5 bg-white border border-stone-300 rounded-xl text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleAddOptionalLink}
                        className="sm:col-span-2 py-2.5 px-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-bold text-xs transition-colors"
                      >
                        + إضافة رابط
                      </button>
                    </div>

                    {optionalLinkError && (
                      <p className="text-[11px] font-bold text-rose-700">{optionalLinkError}</p>
                    )}

                    {optionalLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {optionalLinks.map((lnk) => (
                          <div
                            key={lnk.url}
                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-[11px]"
                          >
                            <ExternalLink className="w-3 h-3 text-amber-700 shrink-0" />
                            <span className="font-bold text-stone-900">{lnk.label}</span>
                            <span className="text-stone-400 font-mono truncate max-w-[140px]">{lnk.url}</span>
                            <button
                              type="button"
                              onClick={() => setOptionalLinks((prev) => prev.filter((x) => x.url !== lnk.url))}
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

                  {/* Scientific Photo Upload, Compression Feedback & Thumbnails */}
                  <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold text-stone-800 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-stone-700" />
                        <span>صور قطعة الملابس ({selectedGalleryImages.length}/6 — تُضغط تلقائياً لتسريع التصفح):</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsStudioOpen(true)}
                          className="px-3 py-1.5 rounded-xl bg-white border border-stone-300 hover:border-stone-500 text-stone-800 text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5 text-emerald-700" />
                          <span>استوديو التأطير</span>
                        </button>
                        <label className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5" />
                          <span>رفع صورة</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handlePhotoUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {photoOptFeedback && (
                      <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>{photoOptFeedback}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {selectedGalleryImages.map((imgSrc, idx) => (
                        <div
                          key={`${idx}-${imgSrc.slice(0, 24)}`}
                          className={`relative w-16 h-16 rounded-xl overflow-hidden border shrink-0 cursor-pointer ${
                            imageUrl === imgSrc ? 'border-emerald-600 ring-2 ring-emerald-200' : 'border-stone-200'
                          }`}
                          onClick={() => setImageUrl(imgSrc)}
                          title={idx === 0 ? 'الصورة الرئيسية' : 'تعيين كصورة رئيسية'}
                        >
                          <img src={imgSrc} alt={`معاينة ${idx + 1}`} className="w-full h-full object-cover" />
                          {selectedGalleryImages.length > 1 && (
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setSelectedGalleryImages((prev) => {
                                  const next = prev.filter((u) => u !== imgSrc);
                                  if (imageUrl === imgSrc && next[0]) setImageUrl(next[0]);
                                  return next;
                                });
                              }}
                              className="absolute top-0.5 left-0.5 p-0.5 bg-stone-900/75 text-white rounded-full hover:bg-rose-600"
                              title="حذف الصورة"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
              
              {/* Section 1: Merchant Contact Details (كل تاجر ورقم هاتفه) */}
              <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 space-y-3">
                <div className="flex items-center justify-between font-bold text-stone-900 pb-2 border-b border-amber-200">
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-amber-800" />
                    <span className="text-sm">بيانات متجر التاجر وأرقام التواصل المباشرة:</span>
                  </div>
                  <span className="text-[10px] bg-amber-400 text-stone-950 font-black px-2 py-0.5 rounded">
                    تظهر للمشترين 🇩🇿
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">اسم المتجر أو الورشة:</label>
                    <input
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="مثلاً: ورشة الأناقة لخياطة الجملة"
                      className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">اسم صاحب المتجر أو المسؤول:</label>
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="مثلاً: الحاج كمال السطايفي"
                      className="w-full p-2.5 bg-white border border-stone-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-stone-600" />
                      <span>رقم الهاتف المباشر للاتصال (05 / 06 / 07):</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="مثلاً: 0661 12 34 56"
                      className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1 flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>رقم الواتساب (WhatsApp):</span>
                    </label>
                    <input
                      type="text"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="مثلاً: 213661123456"
                      className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">ولاية الورشة / المستودع:</label>
                    <select
                      value={wilaya}
                      onChange={(e) => setWilaya(e.target.value)}
                      className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-semibold"
                    >
                      {ALGERIAN_WILAYAS.map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">السجل التجاري أو بطاقة الحرفي/المقاول الذاتي:</label>
                    <input
                      type="text"
                      value={legalReg}
                      onChange={(e) => setLegalReg(e.target.value)}
                      placeholder="مثلاً: RC-19/00-441290 أو بطاقة حرفي 0982"
                      className="w-full p-2.5 bg-white border border-stone-300 rounded-xl font-mono text-[11px]"
                    />
                  </div>
                </div>

                {/* Direct Social Media Accounts Inputs */}
                <div className="pt-3 border-t border-amber-200/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-extrabold text-stone-900 text-xs">
                      🌐 مواقع وحسابات تواصل التاجر مع المشترين (تظهر مباشرة في صفحة سلعتك ومتجرك):
                    </label>
                    <span className="text-[10px] text-amber-900 bg-amber-100 px-2 py-0.5 rounded font-bold">
                      زيادة مبيعات وثقة الزبائن
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    <div>
                      <span className="block text-[10px] text-stone-500 mb-0.5 font-bold">رابط صفحة فيسبوك (Facebook):</span>
                      <input
                        type="url"
                        value={facebook}
                        onChange={(e) => setFacebook(e.target.value)}
                        placeholder="https://facebook.com/yourpage"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <span className="block text-[10px] text-stone-500 mb-0.5 font-bold">حساب إنستغرام (Instagram):</span>
                      <input
                        type="url"
                        value={instagram}
                        onChange={(e) => setInstagram(e.target.value)}
                        placeholder="https://instagram.com/yourboutique"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <span className="block text-[10px] text-stone-500 mb-0.5 font-bold">حساب تيك توك (TikTok):</span>
                      <input
                        type="url"
                        value={tiktok}
                        onChange={(e) => setTikTok(e.target.value)}
                        placeholder="https://tiktok.com/@yourworkshop"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <span className="block text-[10px] text-stone-500 mb-0.5 font-bold">قناة تيليغرام (Telegram):</span>
                      <input
                        type="url"
                        value={telegram}
                        onChange={(e) => setTelegram(e.target.value)}
                        placeholder="https://t.me/yourchannel"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <span className="block text-[10px] text-stone-500 mb-0.5 font-bold">رقم فايبر (Viber):</span>
                      <input
                        type="text"
                        value={viber}
                        onChange={(e) => setViber(e.target.value)}
                        placeholder="0550 12 34 56"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Product Specs & Pricing */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 font-bold text-stone-900 border-b border-stone-200 pb-2">
                  <Tag className="w-4 h-4 text-stone-700" />
                  <span className="text-sm">تفاصيل السلعة والمواصفات:</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block font-bold text-stone-700">اسم السلعة / الموديل (ملابس وأنسجة حصراً):</label>
                      <span className="text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded font-bold">
                        صلاحيات بيع الملابس فقط 🇩🇿
                      </span>
                    </div>

                    <input
                      type="text"
                      required
                      value={productName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setProductName(val);
                        if (!hasManualSeasonOverride) {
                          setPublishSeason(
                            suggestPublishSeasonFromInput({
                              name: val,
                              fabric,
                              description,
                              isArtisanalCraft,
                            })
                          );
                        }
                      }}
                      placeholder="مثلاً: حزمة عبايات خليجية نيدا درجة أولى (10 قطع) أو قميص كتان صيفي"
                      className={`w-full p-2.5 rounded-xl font-bold text-stone-900 border transition-all ${
                        !clothingValidation.isValid
                          ? 'bg-rose-50 border-rose-400 text-rose-950 focus:ring-rose-500'
                          : 'bg-stone-50 border-stone-300 focus:ring-stone-900'
                      }`}
                    />

                    {/* Live Validation Alert / Badge */}
                    {!clothingValidation.isValid ? (
                      <div className="p-3 bg-rose-100/90 border border-rose-300 rounded-xl text-rose-900 space-y-1 animate-fade-in text-xs">
                        <div className="flex items-center gap-1.5 font-black text-rose-950">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>حظر نظامي بموجب القانون الجزائري 18-05:</span>
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          {clothingValidation.reason}
                        </p>
                        <div className="text-[10px] text-rose-800 font-mono">
                          {clothingValidation.statutoryLawCitation}
                        </div>
                      </div>
                    ) : productName.trim().length > 2 ? (
                      <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 flex items-center justify-between text-[11px] animate-fade-in">
                        <span className="font-bold flex items-center gap-1.5 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          مطابق لصلاحيات بيع الملابس والأنسجة تحت القانون 18-05
                        </span>
                        <span className="font-mono text-[10px] bg-emerald-100 px-2 py-0.5 rounded font-bold text-emerald-800">
                          كود CNRC: 501.102 / 301.102
                        </span>
                      </div>
                    ) : null}
                  </div>


                  <div>
                    <label className="block font-bold text-stone-700 mb-1">كود النشاط المرخص (CNRC / حرفي):</label>
                    <select
                      value={cnrcTextileCode}
                      onChange={(e) => setCnrcTextileCode(e.target.value)}
                      className="w-full p-2.5 bg-emerald-50/70 border border-emerald-300 rounded-xl font-bold text-stone-900"
                    >
                      {OFFICIAL_ALGERIAN_TEXTILE_CNRC_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} — {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">فئة الملابس:</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ClothingCategory)}
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl font-semibold"
                    >
                      <option value="men">ملابس رجالية</option>
                      <option value="women">ملابس نسائية وعبايات</option>
                      <option value="kids">ملابس أطفال وأولاد</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 bg-orange-50/70 p-3.5 rounded-2xl border border-orange-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="font-black text-stone-950 text-xs">
                        📅 موسم النشر المعتمد في المنصة (نشر كل فصل حسب نوع الملابس):
                      </label>
                      <span className="text-[10px] font-black bg-stone-900 text-amber-300 px-2.5 py-0.5 rounded-full">
                        {getSeasonalPublishRuleLabel(publishSeason)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'summer' as SeasonId, label: 'الصيف ☀️', sub: 'ملابس الصيف' },
                        { id: 'winter' as SeasonId, label: 'الشتاء ❄️', sub: 'ملابس الشتاء' },
                        { id: 'autumn' as SeasonId, label: 'الخريف 🍂🧵', sub: 'الملابس الحرفية والورشات' },
                        { id: 'spring' as SeasonId, label: 'الربيع 🌸', sub: 'ملابس الربيع' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setPublishSeason(opt.id);
                            setHasManualSeasonOverride(true);
                            if (opt.id === 'autumn') setIsArtisanalCraft(true);
                          }}
                          className={`p-2 rounded-xl border text-right transition-all ${
                            publishSeason === opt.id
                              ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                              : 'bg-white text-stone-800 border-stone-200 hover:border-stone-400'
                          }`}
                        >
                          <div className="font-black text-xs">{opt.label}</div>
                          <div className={`text-[10px] ${publishSeason === opt.id ? 'text-amber-300' : 'text-stone-500'}`}>
                            {opt.sub}
                          </div>
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-2 text-[11px] font-bold text-orange-950 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={isArtisanalCraft}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setIsArtisanalCraft(checked);
                          if (checked) {
                            setPublishSeason('autumn');
                            setHasManualSeasonOverride(true);
                          }
                        }}
                        className="rounded border-orange-400"
                      />
                      <span>ملابس حرفية / إنتاج ورشة جزائرية (تُنشر آلياً في موسم الخريف 🍂🧵)</span>
                    </label>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-stone-700 mb-1">ربط بطلب سوقي مطلوب (اختياري):</label>
                    <input
                      type="text"
                      value={requestedDemandTitle}
                      onChange={(e) => setRequestedDemandTitle(e.target.value)}
                      placeholder="مثلاً: سيريات أقمصة رجالية قطن 100% مطلوبة لولاية سطيف"
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">طبيعة البيع:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSaleType('wholesale')}
                        className={`p-2.5 rounded-xl font-bold transition-colors ${
                          saleType === 'wholesale'
                            ? 'bg-stone-900 text-white shadow-xs'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        بيع بالجملة (سيريا)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaleType('retail')}
                        className={`p-2.5 rounded-xl font-bold transition-colors ${
                          saleType === 'retail'
                            ? 'bg-stone-900 text-white shadow-xs'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        بيع بالتجزئة (قطعة)
                      </button>
                    </div>
                  </div>

                  {saleType === 'wholesale' && (
                    <>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">عدد القطع في السيريا / الكرتون:</label>
                        <input
                          type="number"
                          min={2}
                          value={minPack}
                          onChange={(e) => setMinPack(Number(e.target.value))}
                          className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl font-bold tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-stone-700 mb-1">وصف الحزمة:</label>
                        <input
                          type="text"
                          value={packDesc}
                          onChange={(e) => setPackDesc(e.target.value)}
                          placeholder="مثلاً: كرتون 12 قطعة مقاسات مشكلة (S إلى XXL)"
                          className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      {saleType === 'wholesale' ? 'السعر الإجمالي للحزمة (د.ج TTC):' : 'سعر القطعة النهائي (د.ج TTC):'}
                    </label>
                    <input
                      type="number"
                      step={100}
                      min={500}
                      required
                      value={priceDZD}
                      onChange={(e) => setPriceDZD(Number(e.target.value))}
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl font-black text-base text-stone-950 tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">نوع القماش والخامة:</label>
                    <input
                      type="text"
                      value={fabric}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFabric(val);
                        if (!hasManualSeasonOverride) {
                          setPublishSeason(
                            suggestPublishSeasonFromInput({
                              name: productName,
                              fabric: val,
                              description,
                              isArtisanalCraft,
                            })
                          );
                        }
                      }}
                      placeholder="مثلاً: قطن 100%، كريب نيدا، كتان..."
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">الكمية المتوفرة بالمخزن:</label>
                    <input
                      type="number"
                      min={1}
                      value={stock}
                      onChange={(e) => setStock(Number(e.target.value))}
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl font-bold tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">المقاسات المتوفرة:</label>
                    <input
                      type="text"
                      value={sizes}
                      onChange={(e) => setSizes(e.target.value)}
                      placeholder="S, M, L, XL"
                      className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xl"
                    />
                  </div>

                  {/* Interactive Visual Color Palette (لوحة الألوان المرئية المتوفرة) */}
                  <div className="sm:col-span-2 bg-stone-50/90 p-4 rounded-2xl border border-stone-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block font-black text-xs text-stone-900 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span>ألوان السلعة المرئية المتوفرة (انقر لاختيار درجات الألوان):</span>
                      </label>
                      <span className="text-[10px] bg-stone-200 text-stone-800 px-2.5 py-0.5 rounded-full font-bold">
                        {selectedColorsList.length} ألوان محددة
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {APPAREL_COLOR_SWATCHES.map((swatch) => {
                        const isSelected = selectedColorsList.includes(swatch.name);
                        return (
                          <button
                            type="button"
                            key={swatch.name}
                            onClick={() => {
                              setSelectedColorsList(prev => 
                                isSelected ? prev.filter(c => c !== swatch.name) : [...prev, swatch.name]
                              );
                            }}
                            className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-bold transition-all text-right ${
                              isSelected 
                                ? 'bg-white border-stone-900 shadow-xs ring-2 ring-stone-900/10' 
                                : 'bg-white/80 border-stone-200 hover:border-stone-400'
                            }`}
                          >
                            <span 
                              className="w-4 h-4 rounded-full border shrink-0 flex items-center justify-center shadow-xs"
                              style={{ backgroundColor: swatch.hex, borderColor: swatch.border }}
                            >
                              {isSelected && (
                                <CheckCircle2 className={`w-3.5 h-3.5 ${swatch.hex === '#ffffff' ? 'text-stone-900' : 'text-white'}`} />
                              )}
                            </span>
                            <span className="text-[11px] truncate text-stone-900 font-extrabold">{swatch.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-1 flex flex-col sm:flex-row gap-2">
                      <div className="flex-1">
                        <input
                          type="text"
                          value={customColorInput}
                          onChange={(e) => setCustomColorInput(e.target.value)}
                          placeholder="ألوان إضافية أو مميزة (مثلاً: أزرق فيروزي، خمري مع تطريز ذهبي...)"
                          className="w-full p-2 bg-white border border-stone-300 rounded-xl text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {selectedColorsList.map((c) => (
                          <span key={c} className="text-[10px] bg-stone-900 text-amber-300 px-2 py-0.5 rounded-lg font-bold">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Competitive Commission Advantage (حاسبة ربح التاجر الصافي: 3% تجزئة و 1% - 1.5% جملة) */}
                <div className="bg-emerald-50/90 p-4 rounded-2xl border border-emerald-200 space-y-3">
                  <div className="flex items-center justify-between font-bold text-emerald-950 flex-wrap gap-2">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-700" />
                      <span>قانون ربح المنصة والعمولة التنافسية (الأعلى ربحاً للتاجر في الجزائر):</span>
                    </span>
                    <span className="text-xs font-black bg-emerald-200 text-emerald-900 px-2.5 py-1 rounded-lg">
                      {saleType === 'retail' ? 'عمولة التجزئة: 3% فقط' : wholesaleTier === 'volume' ? 'عمولة الجملة الضخمة: 1.0% فقط' : 'عمولة الجملة العادية: 1.5%'}
                    </span>
                  </div>

                  {/* Wholesale Tier Selector (if saleType is wholesale) */}
                  {saleType === 'wholesale' && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setWholesaleTier('standard')}
                        className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-right ${
                          wholesaleTier === 'standard'
                            ? 'bg-emerald-900 text-white border-emerald-900 shadow-xs'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                        }`}
                      >
                        <div className="font-extrabold">جملة عادية (1.5% عمولة)</div>
                        <div className="text-[10px] opacity-80 mt-0.5">للطلبيات المعتادة وسيريات المحلات (يصلك 98.5% صافي)</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWholesaleTier('volume')}
                        className={`p-2.5 rounded-xl border text-xs font-bold transition-all text-right ${
                          wholesaleTier === 'volume'
                            ? 'bg-emerald-900 text-white border-emerald-900 shadow-xs'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                        }`}
                      >
                        <div className="font-extrabold flex items-center justify-between">
                          <span>سيريا ضخمة (1.0% عمولة) ⚡</span>
                          <span className="text-[10px] bg-amber-400 text-stone-950 px-1.5 py-0.2 rounded font-black">1% كبار التجار</span>
                        </div>
                        <div className="text-[10px] opacity-80 mt-0.5">للكميات الكبرى والمصانع (يصلك 99.0% صافي أرباحك!)</div>
                      </button>
                    </div>
                  )}

                  <div className="flex items-baseline justify-between pt-1 text-xs bg-white/80 p-2.5 rounded-xl border border-emerald-200/80">
                    <span className="text-stone-700 font-semibold">صافي استحقاقك المالي المحول لحسابك (CCP / بريدي موب):</span>
                    <span className="font-black text-emerald-900 text-sm tabular-nums">
                      {merchantNetTakeHome.toLocaleString()} د.ج (تحتفظ بـ {saleType === 'wholesale' ? (wholesaleTier === 'volume' ? '99.0%' : '98.5%') : '97.0%'} صافي)
                    </span>
                  </div>
                  <p className="text-[10.5px] text-emerald-800 leading-normal">
                    * قانون المنصة ثابت: <strong>3% للتجزئة</strong> و <strong>1.5% إلى 1.0% للجملة</strong>. لا نتقاضى أي مصاريف خفية، وأرباح المنصة محجوبة تماماً عن المنافسين حفاظاً على خصوصية المالك.
                  </p>
                </div>

                {/* Section 4: Metrology cm dimensions (المطابقة المترية) */}
                <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-stone-900">
                    <Ruler className="w-4 h-4 text-stone-700" />
                    <span>المعايرة المترية بالسنتيمتر (cm) الإلزامية طبقا للقانون 09-03:</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-0.5">محيط الصدر (cm):</label>
                      <input
                        type="text"
                        value={chestCm}
                        onChange={(e) => setChestCm(e.target.value)}
                        placeholder="105 - 115 سم"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-0.5">محيط الخصر (cm):</label>
                      <input
                        type="text"
                        value={waistCm}
                        onChange={(e) => setWaistCm(e.target.value)}
                        placeholder="85 - 95 سم"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-500 mb-0.5">الطول الإجمالي (cm):</label>
                      <input
                        type="text"
                        value={lengthCm}
                        onChange={(e) => setLengthCm(e.target.value)}
                        placeholder="75 - 80 سم"
                        className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 5: Multi-Image Gallery Selection (صور السلع المتعددة) */}
                <div className="space-y-3 bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200">
                  <div className="flex items-center justify-between">
                    <label className="font-extrabold text-stone-900 text-xs flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-stone-700" />
                      <span>صور السلعة المتعددة (معرض صور حقيقية من الورشة):</span>
                    </label>
                    <span className="text-[10px] text-stone-500 font-bold">
                      انقر لتحديد الصورة الرئيسية والصور الإضافية
                    </span>
                  </div>

                  {/* Direct In-App Upload & Image Studio Controls */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="flex-1 py-2 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer">
                      <Upload className="w-4 h-4 text-amber-400" />
                      <span>رفع صور حقيقية من جهازك / ورشتك (حتى 4 صور)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setIsStudioOpen(true)}
                      className="py-2 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black transition-colors flex items-center gap-1.5 shadow-xs"
                    >
                      <Camera className="w-4 h-4 text-stone-950" />
                      <span>استوديو تعديل الصورة والقص والباركود 📸✂️</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {SAMPLE_APPAREL_IMAGES.map((img, i) => {
                      const isMain = imageUrl === img.url;
                      const isExtra = selectedGalleryImages.includes(img.url);

                      return (
                        <div
                          key={i}
                          onClick={() => {
                            if (!isMain) {
                              setImageUrl(img.url);
                            }
                            toggleGalleryImage(img.url);
                          }}
                          className={`cursor-pointer rounded-xl overflow-hidden border-2 transition-all p-1.5 relative ${
                            isMain 
                              ? 'border-amber-500 bg-amber-50 shadow-xs' 
                              : isExtra 
                                ? 'border-emerald-500 bg-emerald-50' 
                                : 'border-stone-200 bg-white'
                          }`}
                        >
                          <img src={img.url} alt={img.label} className="w-full aspect-4/3 object-cover rounded-lg" />
                          <div className="mt-1 flex items-center justify-between text-[10px]">
                            <span className="font-bold text-stone-800 truncate">{img.label}</span>
                            {isMain ? (
                              <span className="text-[9px] bg-amber-400 text-stone-950 px-1 py-0.2 rounded font-black">رئيسية</span>
                            ) : isExtra ? (
                              <span className="text-[9px] bg-emerald-600 text-white px-1 py-0.2 rounded font-bold">معرض</span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Custom Image URL option */}
                  <div className="pt-2 border-t border-stone-200/80">
                    <label className="block text-[11px] font-bold text-stone-700 mb-1">
                      أو أدخل رابط صورة مخصصة من ورشتك / هاتفك:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={customImageUrl}
                        onChange={(e) => setCustomImageUrl(e.target.value)}
                        placeholder="https://example.com/my-garment-photo.jpg"
                        className="flex-1 p-2 bg-white border border-stone-300 rounded-lg text-xs"
                      />
                      {customImageUrl && (
                        <button
                          type="button"
                          onClick={() => setImageUrl(customImageUrl)}
                          className="px-3 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-bold"
                        >
                          تثبيت كصورة رئيسية
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Live Visual Card Preview (معاينة حية لمظهر السلعة 24/24) */}
                  <div className="mt-3 p-3.5 bg-white rounded-2xl border border-stone-200 shadow-xs">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-100">
                      <span className="text-[11px] font-extrabold text-stone-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>معاينة حية لشكل السلعة المرئي كما يراها المشتري:</span>
                      </span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-black">
                        ظهور فوري 24/24 ⚡
                      </span>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                        <img 
                          src={customImageUrl.trim() || imageUrl.trim() || SAMPLE_APPAREL_IMAGES[0].url} 
                          alt="preview" 
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as any).src = SAMPLE_APPAREL_IMAGES[0].url; }}
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <h4 className="text-xs font-black text-stone-900 truncate">
                          {productName || 'اسم موديل الألبسة هنا...'}
                        </h4>
                        <div className="flex items-center gap-2 text-[10.5px] text-stone-600">
                          <span className="font-bold text-emerald-800 font-mono">{priceDZD.toLocaleString()} د.ج</span>
                          <span>•</span>
                          <span>{fabric}</span>
                          <span>•</span>
                          <span>{wilaya}</span>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap pt-0.5">
                          {selectedColorsList.slice(0, 4).map(c => (
                            <span key={c} className="text-[9px] bg-stone-100 text-stone-700 px-1.5 py-0.2 rounded border border-stone-200">
                              {c}
                            </span>
                          ))}
                          {selectedColorsList.length > 4 && (
                            <span className="text-[9px] text-stone-400">+{selectedColorsList.length - 4}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10.5px] text-stone-500">
                    * تدعم المنصة تصفح صور متعددة (زوايا، قماش، وتطريز) لتسهيل فحص المقاسات بالـ cm للزبائن في الـ 58 ولاية.
                  </p>
                </div>

                {/* Pre-Publish Number, Info & Privacy Audit Card */}
                <PrePublishAuditCard audit={prePublishAudit} onAutoFix={handleAutoFixPrePublish} />

                {/* Section 6: 24/24 Round The Clock Activation & Algerian Law 18-05 Confirmation */}
                <div className="p-3.5 bg-stone-100 rounded-xl border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-stone-200">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      <span className="text-xs font-black text-stone-900">
                        تفعيل النشر الفوري 24/24 بسوق الأزياء الجزائري:
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={publishRoundTheClock24h}
                        onChange={(e) => setPublishRoundTheClock24h(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-stone-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedToLaw1805}
                      onChange={(e) => setAgreedToLaw1805(e.target.checked)}
                      className="mt-0.5 rounded text-amber-500 focus:ring-amber-400 w-4 h-4 shrink-0"
                    />
                    <span className="text-[11px] text-stone-700 leading-relaxed">
                      <strong className="text-stone-950 font-bold block">إقرار الامتثال للقانون الجزائري 18-05 وحصر صلاحيات بيع الملابس فقط:</strong>
                      أصرح وأتعهد بأن السلعة المعروضة تخص <strong>حصراً قطاع الملابس والأنسجة الجاهزة والتفصيل</strong> دون غيرها، مع الامتثال الصارم لجدول المقاسات بالسنتيمتر cm (المادة 2 والمادة 3) وضمان حق المعاينة الحضورية قبل الدفع للمشتري (المادة 24)، مع تحمل المسؤولية المدنية الكاملة كبائع مستقل وإبراء ذمة المنصة تماماً (0 د.ج).
                    </span>
                  </label>
                </div>

              </div>
                </>
              )}

              {publishMode === 'free' && (
                <label className="flex items-start gap-2.5 cursor-pointer p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <input
                    type="checkbox"
                    checked={agreedToLaw1805}
                    onChange={(e) => setAgreedToLaw1805(e.target.checked)}
                    className="mt-0.5 rounded text-amber-500 focus:ring-amber-400 w-4 h-4 shrink-0"
                  />
                  <span className="text-[11px] text-stone-700 leading-relaxed">
                    إقرار حصري بمتطلبات الملابس فقط: هذه السلعة تخص <strong>الملابس والأنسجة حصراً</strong> (القانون 18-05)، مع كفالة المعاينة للمشتري وإبراء مسؤولية المنصة (0 د.ج).
                  </span>
                </label>
              )}

              {/* Scientific Digitization & Partner Verification Report */}
              {scientificReport && (
                <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-stone-900">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>نتيجة التأطير العلمي وجاهزية الشركاء</span>
                    </div>
                    <span className="font-mono font-black text-emerald-800 tabular-nums">
                      الجاهزية {scientificReport.readinessScorePct}% · {scientificReport.repairedCount} إصلاح تلقائي
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-700 leading-relaxed bg-white p-2.5 rounded-xl border border-stone-200">
                    {scientificReport.aiAdviceAr}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {scientificReport.scientificChecks.map((chk) => (
                      <div key={chk.id} className="p-2 bg-white rounded-xl border border-stone-200 flex items-start gap-2">
                        {chk.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-stone-900 text-[11px]">{chk.labelAr}</div>
                          <div className="text-[10px] text-stone-500 truncate">{chk.detailAr}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {scientificReport.partnerChecks.map((p) => (
                      <div key={p.partnerId} className="p-2 bg-emerald-50/60 border border-emerald-200 rounded-xl">
                        <div className="font-bold text-emerald-950 text-[10.5px]">{p.partnerNameAr}</div>
                        <div className="text-[10px] text-emerald-800 leading-snug mt-0.5">{p.noteAr}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {publishError && (
                <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 rounded-xl text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span>{publishError}</span>
                  <button
                    type="button"
                    onClick={() => void handleRunScientificFramingAndPartnerFix(publishError)}
                    disabled={isDiagnosingScientific}
                    className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {isDiagnosingScientific ? 'جارٍ الإصلاح...' : 'إصلاح تلقائي مع الشركاء'}
                  </button>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-xl transition-colors"
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  disabled={isPublishing || !agreedToLaw1805 || !clothingValidation.isValid || !prePublishAudit.canPublish || !productName.trim()}
                  className="px-6 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-extrabold rounded-xl shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4 text-amber-400" />
                  <span>{isPublishing ? 'جاري النشر الفوري بالخادم...' : 'تأكيد ونشر قطعة الملابس في المنصة'}</span>
                </button>
              </div>


            </form>
          )}

        </div>

      </div>

      {/* In-App Merchant Image Studio & Watermarking */}
      <MerchantImageStudioModal
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
        initialImageUrl={imageUrl}
        merchant={existingMerchant}
        onSaveImage={(editedDataUrl) => {
          setImageUrl(editedDataUrl);
          setSelectedGalleryImages(prev => [editedDataUrl, ...prev]);
        }}
      />
    </div>
  );
};
