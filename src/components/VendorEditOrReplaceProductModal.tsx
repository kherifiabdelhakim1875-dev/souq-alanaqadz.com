import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Save,
  Upload,
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Package,
} from 'lucide-react';
import { ClothingCategory, Product, SaleType } from '../types';
import {
  calculateCommissionBreakdown,
  getActiveCommissionConfig,
} from '../config/marketplaceConfig';
import { validateClothingOnlyProduct } from '../utils/clothingLegalAuthorization';

interface VendorEditOrReplaceProductModalProps {
  isOpen: boolean;
  product: Product | null;
  onClose: () => void;
  onSave: (updated: Product) => void;
}

const CLOTHING_CATEGORY_LABELS: Record<ClothingCategory, string> = {
  men: 'ملابس رجالية',
  women: 'ملابس نسائية',
  kids: 'ملابس أطفال وأولاد',
};

const QUICK_CLOTHING_IMAGES: Array<{ label: string; url: string }> = [
  { label: 'بدلة رجالية', url: '/src/assets/images/mens_blazer_suit_1794586805012.jpg' },
  { label: 'دينيم رجالي', url: '/src/assets/images/mens_denim_jeans_1794586804577.jpg' },
  { label: 'عباية نسائية', url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg' },
  { label: 'كاراكو تقليدي', url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg' },
  { label: 'طقم أطفال', url: '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg' },
  { label: 'سيريات جملة', url: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg' },
];

async function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const raw = String(reader.result || '');
      const img = new window.Image();
      img.onerror = () => resolve(raw);
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}

export const VendorEditOrReplaceProductModal: React.FC<VendorEditOrReplaceProductModalProps> = ({
  isOpen,
  product,
  onClose,
  onSave,
}) => {
  const [mode, setMode] = useState<'edit' | 'replace'>('edit');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>('men');
  const [saleType, setSaleType] = useState<SaleType>('retail');
  const [priceDZD, setPriceDZD] = useState<number>(3500);
  const [stock, setStock] = useState<number>(0);
  const [sizesText, setSizesText] = useState('S, M, L, XL');
  const [colorsText, setColorsText] = useState('أسود');
  const [fabric, setFabric] = useState('قطن 100%');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isReadingImages, setIsReadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen || !product) return;
    setMode('edit');
    setName(product.name);
    setCategory(product.category);
    setSaleType(product.saleType);
    setPriceDZD(
      product.saleType === 'wholesale'
        ? product.wholesalePriceDZD || product.retailPriceDZD || 0
        : product.retailPriceDZD || 0
    );
    setStock(Math.max(0, Number(product.stock ?? 0)));
    setSizesText((product.sizes || []).join(', '));
    setColorsText((product.colors || []).join(', '));
    setFabric(product.fabric || 'قطن جزائري 100%');
    setDescription(product.description || '');
    const initialImgs = Array.from(
      new Set([product.image, ...(product.galleryImages || [])].map((s) => (s || '').trim()).filter(Boolean))
    );
    setImages(initialImgs);
    setErrorMsg(null);
  }, [isOpen, product]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const commCfg = getActiveCommissionConfig();
  const activeCommPct =
    saleType === 'wholesale' ? commCfg.wholesaleCommissionPct : commCfg.retailCommissionPct;
  const breakdown = calculateCommissionBreakdown(priceDZD, activeCommPct);

  const handleSwitchMode = (nextMode: 'edit' | 'replace') => {
    setMode(nextMode);
    setErrorMsg(null);
    if (nextMode === 'replace') {
      setName('');
      setDescription('');
      setStock(10);
      setImages([]);
    } else {
      setName(product.name);
      setCategory(product.category);
      setSaleType(product.saleType);
      setPriceDZD(
        product.saleType === 'wholesale'
          ? product.wholesalePriceDZD || product.retailPriceDZD || 0
          : product.retailPriceDZD || 0
      );
      setStock(Math.max(0, Number(product.stock ?? 0)));
      setDescription(product.description || '');
      const initialImgs = Array.from(
        new Set([product.image, ...(product.galleryImages || [])].map((s) => (s || '').trim()).filter(Boolean))
      );
      setImages(initialImgs);
    }
  };

  const handleUploadPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const validFiles = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, 6 - images.length));
    if (validFiles.length === 0) return;

    setIsReadingImages(true);
    setErrorMsg(null);
    try {
      const urls = await Promise.all(validFiles.map((f) => readImageFileAsDataUrl(f)));
      setImages((prev) => [...prev, ...urls].slice(0, 6));
    } catch {
      setErrorMsg('تعذر تحميل بعض الصور. يرجى المحاولة بصور JPG أو PNG.');
    } finally {
      setIsReadingImages(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = name.trim();
    if (cleanName.length < 3) {
      setErrorMsg('يرجى إدخال اسم قطعة الملابس (3 أحرف على الأقل).');
      return;
    }

    const cleanPrice = Math.max(0, Math.round(Number(priceDZD) || 0));
    if (cleanPrice < 100) {
      setErrorMsg('يرجى إدخال سعر صحيح بالدينار الجزائري (100 د.ج على الأقل).');
      return;
    }

    const legalCheck = validateClothingOnlyProduct(
      cleanName,
      description.trim() || cleanName,
      fabric.trim() || 'قماش ملابس'
    );
    if (!legalCheck.isValid) {
      setErrorMsg(
        legalCheck.reason || 'يُسمح فقط بعرض الملابس والأنسجة بموجب القانون الجزائري 18-05.'
      );
      return;
    }

    const parsedSizes = sizesText
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedColors = colorsText
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const fallbackImg =
      category === 'women'
        ? '/src/assets/images/womens_crepe_abaya_1794586805831.jpg'
        : category === 'kids'
        ? '/src/assets/images/kids_cotton_tracksuit_1794586807060.jpg'
        : '/src/assets/images/mens_blazer_suit_1794586805012.jpg';

    const finalImages = images.length > 0 ? images : [fallbackImg];
    const cleanStock = Math.max(0, Math.floor(Number(stock) || 0));

    const updated: Product = {
      ...product,
      name: cleanName,
      category,
      categoryLabel: CLOTHING_CATEGORY_LABELS[category],
      saleType,
      retailPriceDZD:
        saleType === 'retail'
          ? cleanPrice
          : Math.round((cleanPrice / Math.max(1, product.wholesaleMinPack || 12)) * 1.3),
      wholesalePriceDZD: saleType === 'wholesale' ? cleanPrice : undefined,
      commissionRate: activeCommPct / 100,
      stock: cleanStock,
      sizes: parsedSizes.length > 0 ? parsedSizes : ['M', 'L', 'XL'],
      colors: parsedColors.length > 0 ? parsedColors : ['أسود'],
      fabric: fabric.trim() || 'قطن جزائري 100%',
      description:
        description.trim() ||
        (mode === 'replace'
          ? 'موديل ملابس جديد مُدرج كاستبدال مباشر لقطعة نفذت كميتها.'
          : product.description),
      image: finalImages[0],
      galleryImages: finalImages,
    };

    onSave(updated);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تعديل أو استبدال المنتج"
      onClick={onClose}
      dir="rtl"
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-stone-200 max-w-2xl w-full overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="p-5 border-b border-stone-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-stone-950 flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>تعديل / استبدال المنتج</span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5 line-clamp-1">
              المنتج الحالي: <strong className="text-stone-800">{product.name}</strong>
              {product.stock <= 0 && (
                <span className="mr-2 text-rose-700 font-bold">· نفذت الكمية</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="px-5 pt-4 flex gap-2 border-b border-stone-100 pb-3 bg-stone-50">
          <button
            type="button"
            onClick={() => handleSwitchMode('edit')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'edit'
                ? 'bg-stone-900 text-white'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            تحديث المخزون والصور والبيانات
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('replace')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'replace'
                ? 'bg-emerald-700 text-white'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>استبدال القطعة بملابس جديدة</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="sm:col-span-2 space-y-1">
              <span className="font-bold text-stone-700 block">
                {mode === 'replace' ? 'اسم قطعة الملابس الجديدة *' : 'اسم المنتج *'}
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: قميص كتان رجالي صيفي"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">القسم</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ClothingCategory)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="men">ملابس رجالية</option>
                <option value="women">ملابس نسائية</option>
                <option value="kids">ملابس أطفال</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">نوع البيع</span>
              <select
                value={saleType}
                onChange={(e) => setSaleType(e.target.value as SaleType)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-stone-900"
              >
                <option value="retail">تجزئة (قطعة)</option>
                <option value="wholesale">جملة (حزمة)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">السعر (د.ج DZD) *</span>
              <input
                type="number"
                min={100}
                step={50}
                required
                value={priceDZD}
                onChange={(e) => setPriceDZD(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-900 font-bold tabular-nums focus:outline-none focus:border-stone-900"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">الكمية المتوفرة (0 = نفذت الكمية) *</span>
              <input
                type="number"
                min={0}
                step={1}
                required
                value={stock}
                onChange={(e) => setStock(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                className={`w-full px-3 py-2 border rounded-lg font-bold tabular-nums focus:outline-none ${
                  stock <= 0
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-stone-900'
                }`}
              />
            </label>
          </div>

          {/* Live Commission Breakdown */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200">
            <div>
              <span className="text-[11px] text-stone-500 block">عمولة المنصة</span>
              <strong className="font-mono text-stone-900">{breakdown.commissionPct}%</strong>
            </div>
            <div>
              <span className="text-[11px] text-stone-500 block">قيمة الاقتطاع</span>
              <strong className="font-mono text-amber-800">{breakdown.commissionAmountDZD.toLocaleString()} د.ج</strong>
            </div>
            <div>
              <span className="text-[11px] text-emerald-800 block font-bold">صافي ربحك</span>
              <strong className="font-mono text-emerald-900">{breakdown.netSellerPayoutDZD.toLocaleString()} د.ج</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">المقاسات (مفصولة بفاصلة)</span>
              <input
                type="text"
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                placeholder="S, M, L, XL"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">الألوان</span>
              <input
                type="text"
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                placeholder="أسود, أبيض"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">نوع القماش</span>
              <input
                type="text"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                placeholder="قطن 100%"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg"
              />
            </label>
          </div>

          {/* Photos Management */}
          <div className="space-y-2.5 p-3.5 rounded-xl bg-stone-50 border border-stone-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-stone-800 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-emerald-700" />
                <span>صور المنتج ({images.length}/6)</span>
              </span>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleUploadPhotos(e.target.files)}
                />
                <button
                  type="button"
                  disabled={isReadingImages || images.length >= 6}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isReadingImages ? 'جارٍ التحميل...' : 'رفع صور جديدة'}</span>
                </button>
              </div>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {images.map((url, idx) => (
                  <div
                    key={`${idx}-${url.slice(0, 18)}`}
                    className="relative aspect-square rounded-lg overflow-hidden border border-stone-200 bg-white group"
                  >
                    <img
                      src={url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="حذف الصورة"
                      className="absolute top-1 left-1 w-5 h-5 rounded-md bg-rose-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    {idx === 0 && (
                      <span className="absolute bottom-0 inset-x-0 bg-stone-950/75 text-white text-[9px] font-bold text-center py-0.5">
                        الرئيسية
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-stone-500 font-semibold">صور ملابس سريعة:</span>
              {QUICK_CLOTHING_IMAGES.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() =>
                    setImages((prev) =>
                      prev.includes(preset.url) ? prev : [...prev, preset.url].slice(0, 6)
                    )
                  }
                  className="px-2 py-1 rounded-md bg-white hover:bg-stone-200 border border-stone-200 text-[10px] font-bold text-stone-700 cursor-pointer"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          <label className="space-y-1 block">
            <span className="font-bold text-stone-700 block">وصف قصير (اختياري)</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مواصفات القماش، المقاس، وشروط الاستبدال الخاصة بمتجرك..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-700 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              {mode === 'replace' ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>اعتماد الاستبدال والنشر</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>حفظ التعديلات والمخزون</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
