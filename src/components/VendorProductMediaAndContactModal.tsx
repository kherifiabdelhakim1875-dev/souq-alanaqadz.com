import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  Upload,
  Star,
  Trash2,
  Sliders,
  Phone,
  MessageCircle,
  Globe,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Save,
  ShieldCheck,
  Image as ImageIcon,
} from 'lucide-react';
import { Product, MerchantProfile, MerchantSocialLinks } from '../types';
import { MerchantImageStudioModal } from './MerchantImageStudioModal';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { getPrivilegedAuthHeaders } from '../utils/ownerSecurity';

interface EditablePhotoSlot {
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

const WORKSHOP_CLOTHING_PRESETS: Array<{ label: string; url: string }> = [
  { label: 'بدلة وسترة رجالية', url: '/src/assets/images/mens_blazer_suit_1794586805012.jpg' },
  { label: 'دينيم وبولو رجالي', url: '/src/assets/images/mens_denim_jeans_1794586804577.jpg' },
  { label: 'عباية كريب نسائية', url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg' },
  { label: 'كاراكو مطرز أصيل', url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg' },
  { label: 'طقم أطفال قطني', url: '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg' },
  { label: 'سيريات جملة', url: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg' },
];

async function resizeClothingPhotoToDataUrl(file: File, maxDim = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة المختار.'));
    reader.onload = () => {
      const rawResult = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير صالحة.'));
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
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = rawResult;
    };
    reader.readAsDataURL(file);
  });
}

function sanitizeContactInputUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^javascript:|^data:|^vbscript:/i.test(trimmed)) return undefined;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return undefined;
}

interface VendorProductMediaAndContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  merchant?: MerchantProfile;
  onProductUpdated: (updated: Product) => void;
}

export const VendorProductMediaAndContactModal: React.FC<VendorProductMediaAndContactModalProps> = ({
  isOpen,
  onClose,
  product,
  merchant,
  onProductUpdated,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoSlots, setPhotoSlots] = useState<EditablePhotoSlot[]>([]);
  const [studioSlotId, setStudioSlotId] = useState<string | null>(null);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);

  const [vendorPhone, setVendorPhone] = useState('');
  const [vendorWhatsapp, setVendorWhatsapp] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [telegramUrl, setTelegramUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !product) return;
    const rawGallery =
      product.galleryImages && product.galleryImages.length > 0
        ? product.galleryImages
        : product.image
        ? [product.image]
        : [WORKSHOP_CLOTHING_PRESETS[0].url];

    const uniqueGallery = Array.from(new Set(rawGallery.filter(Boolean))).slice(0, 6);
    setPhotoSlots(
      uniqueGallery.map((url, idx) => ({
        id: `edit-slot-${product.id}-${idx}-${Date.now()}`,
        url,
        caption: product.photoCaptions?.[idx] || ANGLE_CAPTION_OPTIONS[idx % ANGLE_CAPTION_OPTIONS.length],
      }))
    );

    const socials: MerchantSocialLinks = product.vendorSocialLinks || merchant?.socialLinks || {};
    setVendorPhone(product.vendorPhone || merchant?.phone || '0550 88 99 11');
    setVendorWhatsapp(
      product.vendorWhatsapp ||
        merchant?.whatsappPhone ||
        (product.vendorPhone || merchant?.phone || '213550889911').replace(/\D/g, '')
    );
    setFacebookUrl(socials.facebook || '');
    setInstagramUrl(socials.instagram || '');
    setTiktokUrl(socials.tiktok || '');
    setTelegramUrl(socials.telegram || '');
    setWebsiteUrl(socials.website || '');
    setSaveError(null);
    setSaveSuccessMsg(null);
    setStudioSlotId(null);
  }, [isOpen, product?.id]);

  if (!isOpen || !product) return null;

  const activeStudioSlot = photoSlots.find((s) => s.id === studioSlotId) || null;

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, 6 - photoSlots.length));
    if (files.length === 0) return;

    setIsProcessingFiles(true);
    setSaveError(null);
    try {
      const converted = await Promise.all(files.map((f) => resizeClothingPhotoToDataUrl(f, 900)));
      setPhotoSlots((prev) => {
        const next = [...prev];
        converted.forEach((url, idx) => {
          if (next.length < 6) {
            next.push({
              id: `edit-upload-${Date.now()}-${idx}`,
              url,
              caption: ANGLE_CAPTION_OPTIONS[next.length % ANGLE_CAPTION_OPTIONS.length],
            });
          }
        });
        return next;
      });
    } catch (err: any) {
      setSaveError(err?.message || 'تعذر معالجة الصورة المرفوعة.');
    } finally {
      setIsProcessingFiles(false);
    }
  };

  const handleAddPreset = (url: string, label: string) => {
    setPhotoSlots((prev) => {
      if (prev.some((s) => s.url === url) || prev.length >= 6) return prev;
      return [
        ...prev,
        {
          id: `edit-preset-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          url,
          caption: label,
        },
      ];
    });
  };

  const handleMoveSlot = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= photoSlots.length) return;
    setPhotoSlots((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleSetCover = (slotId: string) => {
    setPhotoSlots((prev) => {
      const target = prev.find((s) => s.id === slotId);
      if (!target) return prev;
      return [target, ...prev.filter((s) => s.id !== slotId)];
    });
  };

  const handleRemoveSlot = (slotId: string) => {
    if (photoSlots.length <= 1) return;
    setPhotoSlots((prev) => prev.filter((s) => s.id !== slotId));
  };

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccessMsg(null);

    if (photoSlots.length === 0) {
      setSaveError('يجب إرفاق صورة ملابس واحدة على الأقل.');
      return;
    }

    const joinedContacts = `${vendorPhone} ${vendorWhatsapp} ${facebookUrl} ${instagramUrl} ${tiktokUrl} ${telegramUrl} ${websiteUrl}`;
    if (/\b00799999\d{12}\b/.test(joinedContacts)) {
      setSaveError('رفض تلقائي (القانون 18-07): يُمنع وضع رقم الهوية البريدية RIP علناً داخل روابط الاتصال.');
      return;
    }

    const nextSocials: MerchantSocialLinks = {};
    const fb = sanitizeContactInputUrl(facebookUrl);
    const ig = sanitizeContactInputUrl(instagramUrl);
    const tt = sanitizeContactInputUrl(tiktokUrl);
    const tg = sanitizeContactInputUrl(telegramUrl);
    const web = sanitizeContactInputUrl(websiteUrl);
    if (fb) nextSocials.facebook = fb;
    if (ig) nextSocials.instagram = ig;
    if (tt) nextSocials.tiktok = tt;
    if (tg) nextSocials.telegram = tg;
    if (web) nextSocials.website = web;

    const cleanPhone = vendorPhone.trim();
    const cleanWa = vendorWhatsapp.replace(/\D/g, '') || cleanPhone.replace(/\D/g, '');
    const coverImage = photoSlots[0].url;
    const galleryImages = photoSlots.map((s) => s.url);
    const photoCaptions = photoSlots.map((s) => s.caption);

    setIsSaving(true);
    try {
      const res = await fetch('/api/products/update-media-and-contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          productId: product.id,
          image: coverImage,
          galleryImages,
          photoCaptions,
          vendorPhone: cleanPhone,
          vendorWhatsapp: cleanWa,
          vendorSocialLinks: nextSocials,
          productSnapshot: {
            id: product.id,
            name: product.name,
            category: product.category,
            categoryLabel: product.categoryLabel,
            saleType: product.saleType,
            retailPriceDZD: product.retailPriceDZD,
            wholesalePriceDZD: product.wholesalePriceDZD,
            wholesaleMinPack: product.wholesaleMinPack,
            commissionRate: product.commissionRate,
            fabric: product.fabric,
            originWilaya: product.originWilaya,
            vendorName: product.vendorName,
            vendorId: product.vendorId,
            stock: product.stock,
            sizes: product.sizes,
            colors: product.colors,
            description: product.description,
            cnrcTextileCode: product.cnrcTextileCode,
          },
        }),
      });

      const data = await safeReadJsonBody<{ success?: boolean; product?: Product; message?: string; error?: string }>(res);
      if (!res.ok || !data?.success) {
        setSaveError(data?.error || 'تعذر حفظ تعديلات الصور وروابط الاتصال.');
        return;
      }

      const mergedProduct: Product = {
        ...product,
        ...(data.product || {}),
        image: coverImage,
        galleryImages,
        photoCaptions,
        vendorPhone: cleanPhone || product.vendorPhone,
        vendorWhatsapp: cleanWa || product.vendorWhatsapp,
        vendorSocialLinks: Object.keys(nextSocials).length > 0 ? nextSocials : undefined,
      };

      onProductUpdated(mergedProduct);
      setSaveSuccessMsg(data.message || 'تم حفظ صور الملابس وروابط الاتصال بنجاح وتحديث الكتالوج فوراً.');
    } catch {
      setSaveError('تعذر الاتصال بالخادم لحفظ التعديلات.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      dir="rtl"
    >
      <div className="relative bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-hidden border border-stone-200 shadow-2xl flex flex-col">
        {/* Top Modal Bar */}
        <div className="bg-stone-900 text-white px-5 py-4 flex items-center justify-between gap-4 border-b border-stone-800 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <Camera className="w-4 h-4 shrink-0" />
              <span>بوابة البائعين · تعديل صور الملابس وروابط الاتصال المباشر</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white truncate mt-0.5">
              {product.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white transition-colors shrink-0"
            aria-label="إغلاق نافذة التعديل"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveChanges} className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Column 1: Garment Photos & Image Studio Editing */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200">
                <div className="flex items-center gap-2 text-sm font-black text-stone-950">
                  <ImageIcon className="w-4 h-4 text-amber-700" />
                  <span>صور قطعة الملابس ({photoSlots.length}/6)</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      void handleUploadFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isProcessingFiles || photoSlots.length >= 6}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isProcessingFiles ? 'جارٍ الضغط...' : 'إضافة صور جديدة'}</span>
                  </button>
                </div>
              </div>

              {/* Photo Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {photoSlots.map((slot, index) => {
                  const isCover = index === 0;
                  return (
                    <div
                      key={slot.id}
                      className={`rounded-xl border p-2.5 bg-stone-50 space-y-2 ${
                        isCover ? 'border-amber-500 ring-1 ring-amber-300' : 'border-stone-200'
                      }`}
                    >
                      <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-white border border-stone-200">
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
                        onChange={(e) =>
                          setPhotoSlots((prev) =>
                            prev.map((item) => (item.id === slot.id ? { ...item, caption: e.target.value } : item))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px] font-bold text-stone-800"
                      >
                        {ANGLE_CAPTION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setStudioSlotId(slot.id)}
                            className="px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-stone-950 font-black flex items-center gap-1"
                            title="قص، تدوير، إضاءة، وختم المتجر ومقاس السنتيمتر"
                          >
                            <Sliders className="w-3 h-3" />
                            <span>تعديل الصورة</span>
                          </button>

                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetCover(slot.id)}
                              className="px-2 py-1 rounded-md bg-white border border-stone-200 hover:bg-stone-100 text-stone-800 font-bold flex items-center gap-1"
                            >
                              <Star className="w-3 h-3 text-amber-600" />
                              <span>غلاف</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveSlot(index, -1)}
                            className="p-1 rounded bg-white border border-stone-200 text-stone-600 disabled:opacity-35"
                            title="تقديم الصورة"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={index === photoSlots.length - 1}
                            onClick={() => handleMoveSlot(index, 1)}
                            className="p-1 rounded bg-white border border-stone-200 text-stone-600 disabled:opacity-35"
                            title="تأخير الصورة"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          {photoSlots.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSlot(slot.id)}
                              className="p-1 rounded bg-white border border-rose-200 text-rose-600 hover:bg-rose-50"
                              title="حذف الصورة"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add from Workshop Clothing Presets */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <span className="text-[11px] font-bold text-stone-700 block">
                  أضف زاوية ملابس جاهزة من استوديو المنصة (عند الحاجة):
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {WORKSHOP_CLOTHING_PRESETS.map((preset) => {
                    const alreadyAdded = photoSlots.some((s) => s.url === preset.url);
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        disabled={alreadyAdded || photoSlots.length >= 6}
                        onClick={() => handleAddPreset(preset.url, preset.label)}
                        className={`rounded-lg border p-1 bg-white text-center transition-colors ${
                          alreadyAdded
                            ? 'border-emerald-500 opacity-60'
                            : 'border-stone-200 hover:border-amber-400'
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

            {/* Column 2: Seller Direct Contact & Social Links */}
            <div className="lg:col-span-5 space-y-4 text-xs">
              <div className="pb-2 border-b border-stone-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-black text-stone-950">
                  <Phone className="w-4 h-4 text-emerald-700" />
                  <span>روابط الاتصال المباشر بالبائع</span>
                </div>
                <span className="text-[11px] font-bold text-emerald-700">تظهر للمشتري فوراً</span>
              </div>

              <div className="space-y-3 bg-stone-50 border border-stone-200 rounded-xl p-4">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">رقم الهاتف المباشر (اتصال): *</label>
                  <input
                    type="tel"
                    required
                    value={vendorPhone}
                    onChange={(e) => setVendorPhone(e.target.value)}
                    placeholder="0550 12 34 56"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono font-bold text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1 flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>رقم واتساب البائع (دولي بدون + مثل 213550123456):</span>
                  </label>
                  <input
                    type="text"
                    value={vendorWhatsapp}
                    onChange={(e) => setVendorWhatsapp(e.target.value)}
                    placeholder="213550123456"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono font-bold text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">رابط صفحة فيسبوك للمتجر:</label>
                  <input
                    type="text"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    placeholder="https://facebook.com/your-clothing-atelier"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">رابط حساب إنستغرام:</label>
                  <input
                    type="text"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="https://instagram.com/your-atelier"
                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono text-stone-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">رابط تيك توك:</label>
                    <input
                      type="text"
                      value={tiktokUrl}
                      onChange={(e) => setTiktokUrl(e.target.value)}
                      placeholder="https://tiktok.com/@atelier"
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">رابط تيليغرام / موقع:</label>
                    <input
                      type="text"
                      value={telegramUrl || websiteUrl}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v.includes('t.me') || v.includes('telegram')) {
                          setTelegramUrl(v);
                          setWebsiteUrl('');
                        } else {
                          setWebsiteUrl(v);
                          setTelegramUrl('');
                        }
                      }}
                      placeholder="https://t.me/atelier أو موقعك"
                      className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono text-stone-900"
                    />
                  </div>
                </div>
              </div>

              {/* Live Contact Link Preview */}
              <div className="p-3.5 rounded-xl bg-white border border-stone-200 space-y-2">
                <div className="text-[11px] font-bold text-stone-700 flex items-center justify-between">
                  <span>معاينة أزرار التواصل كما يراها المشتري:</span>
                  <Globe className="w-3.5 h-3.5 text-stone-400" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {vendorPhone.trim() && (
                    <a
                      href={`tel:${vendorPhone.replace(/\s+/g, '')}`}
                      className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-[11px] font-bold flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3 text-amber-400" />
                      <span className="font-mono tabular-nums">{vendorPhone.trim()}</span>
                    </a>
                  )}
                  {(vendorWhatsapp.replace(/\D/g, '') || vendorPhone.replace(/\D/g, '')) && (
                    <a
                      href={`https://wa.me/${vendorWhatsapp.replace(/\D/g, '') || vendorPhone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>واتساب</span>
                    </a>
                  )}
                  {sanitizeContactInputUrl(facebookUrl) && (
                    <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 text-[11px] font-bold flex items-center gap-1">
                      <span>فيسبوك</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  )}
                  {sanitizeContactInputUrl(instagramUrl) && (
                    <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 text-[11px] font-bold flex items-center gap-1">
                      <span>إنستغرام</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-[11px] text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  جميع الصور وروابط الاتصال تخضع تلقائياً لرقابة القانون 18-05 (ملابس وأنسجة حصراً) والقانون 18-07 (منع كشف RIP علناً).
                </span>
              </div>

              {saveError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 font-bold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {saveSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-bold flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{saveSuccessMsg}</span>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Action Footer */}
          <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={isSaving || photoSlots.length === 0}
              className="px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs sm:text-sm font-black flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'جارٍ الحفظ والتوثيق...' : 'حفظ تعديلات الصور وروابط الاتصال'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Nested Studio Image Editor Modal for Cropping / Lighting / Watermarks */}
      {activeStudioSlot && (
        <MerchantImageStudioModal
          isOpen={Boolean(activeStudioSlot)}
          onClose={() => setStudioSlotId(null)}
          initialImageUrl={activeStudioSlot.url}
          merchant={merchant}
          onSaveImage={(editedDataUrl) => {
            setPhotoSlots((prev) =>
              prev.map((slot) => (slot.id === activeStudioSlot.id ? { ...slot, url: editedDataUrl } : slot))
            );
            setStudioSlotId(null);
          }}
        />
      )}
    </div>
  );
};
