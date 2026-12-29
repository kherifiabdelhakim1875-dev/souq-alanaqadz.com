import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Image as ImageIcon,
  Sliders,
  Crop,
  RotateCw,
  FlipHorizontal,
  Stamp,
  ShieldCheck,
  Check,
  Download,
  Save,
  Sparkles,
  Camera,
  RefreshCw,
  Maximize2,
  Tag,
  Barcode,
  Layers,
  CheckCircle2,
  Eye,
  SlidersHorizontal,
  Sun,
  Contrast,
  Palette
} from 'lucide-react';
import { Product, MerchantProfile } from '../types';

interface MerchantImageStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  merchant?: MerchantProfile;
  initialImageUrl?: string;
  onSaveImage?: (editedImageDataUrl: string, targetProductId?: string) => void;
  products?: Product[];
}

// Preset Algerian Fashion Studio Photos for Instant Testing
const SAMPLE_WORKSHOP_PHOTOS = [
  {
    name: 'حجاب ملكي كريب - دار حفصة',
    url: '/src/assets/images/womens_crepe_abaya_1794586805831.jpg',
    category: 'women'
  },
  {
    name: 'بدلة رجالية إيطالية - ورشة المتيجة',
    url: '/src/assets/images/mens_blazer_suit_1794586805012.jpg',
    category: 'men'
  },
  {
    name: 'قفطان مطرز - ورشة الأصالة',
    url: '/src/assets/images/womens_karakou_velvet_1794586805088.jpg',
    category: 'women'
  },
  {
    name: 'قمصان صيفية قطن - مؤسسة الهضاب',
    url: '/src/assets/images/wholesale_garment_packs_1794586806554.jpg',
    category: 'men'
  }
];

export const MerchantImageStudioModal: React.FC<MerchantImageStudioModalProps> = ({
  isOpen,
  onClose,
  merchant,
  initialImageUrl,
  onSaveImage,
  products = [],
}) => {

  // Active Image State
  const [currentImageSrc, setCurrentImageSrc] = useState<string>(
    initialImageUrl || SAMPLE_WORKSHOP_PHOTOS[0].url
  );

  // Editor Adjustments
  const [brightness, setBrightness] = useState<number>(100); // 50 to 150 %
  const [contrast, setContrast] = useState<number>(100); // 50 to 150 %
  const [saturation, setSaturation] = useState<number>(100); // 0 to 200 %
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [isFlippedH, setIsFlippedH] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '3:4' | '4:5' | '16:9' | 'free'>('3:4');

  // Watermarks & Badges
  const [enableStoreWatermark, setEnableStoreWatermark] = useState<boolean>(true);
  const [enableBarcodeWatermark, setEnableBarcodeWatermark] = useState<boolean>(true);
  const [enableLaw1805Badge, setEnableLaw1805Badge] = useState<boolean>(true);
  const [enableCmBadge, setEnableCmBadge] = useState<boolean>(true);
  const [customCmText, setCustomCmText] = useState<string>('الصدر 104cm · الطول 74cm');
  const [watermarkPosition, setWatermarkPosition] = useState<'bottom_right' | 'bottom_left' | 'top_right' | 'top_left'>('bottom_right');

  // Selected Target Product
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Redraw canvas whenever adjustments change
  useEffect(() => {
    renderCanvas();
  }, [
    currentImageSrc,
    brightness,
    contrast,
    saturation,
    rotation,
    isFlippedH,
    aspectRatio,
    enableStoreWatermark,
    enableBarcodeWatermark,
    enableLaw1805Badge,
    enableCmBadge,
    customCmText,
    watermarkPosition
  ]);

  const renderCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Determine canvas dimensions based on chosen aspect ratio
      let targetWidth = 1000;
      let targetHeight = 1000;

      if (aspectRatio === '1:1') {
        targetWidth = 900;
        targetHeight = 900;
      } else if (aspectRatio === '3:4') {
        targetWidth = 750;
        targetHeight = 1000;
      } else if (aspectRatio === '4:5') {
        targetWidth = 800;
        targetHeight = 1000;
      } else if (aspectRatio === '16:9') {
        targetWidth = 1200;
        targetHeight = 675;
      } else {
        targetWidth = img.width || 800;
        targetHeight = img.height || 1000;
      }

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      ctx.save();

      // Clear
      ctx.clearRect(0, 0, targetWidth, targetHeight);

      // Filters
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;

      // Handle Rotation & Flip
      ctx.translate(targetWidth / 2, targetHeight / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      if (isFlippedH) {
        ctx.scale(-1, 1);
      }

      // Draw image centered and scaled to cover
      const srcRatio = img.width / img.height;
      const targetRatio = targetWidth / targetHeight;
      let drawW = targetWidth;
      let drawH = targetHeight;

      if (srcRatio > targetRatio) {
        drawH = targetHeight;
        drawW = drawH * srcRatio;
      } else {
        drawW = targetWidth;
        drawH = drawW / srcRatio;
      }

      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Reset filter for vector badges & stamps
      ctx.filter = 'none';

      // 1. Watermark: Store Name & Legal Protection Stamp
      if (enableStoreWatermark) {
        const storeLabel = merchant?.storeName || 'متجر ورشة معتمد بالجزائر 🇩🇿';
        ctx.save();
        ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
        const textWidth = ctx.measureText(storeLabel).width;
        
        let wx = 30;
        let wy = targetHeight - 40;
        if (watermarkPosition === 'bottom_right') {
          wx = targetWidth - textWidth - 50;
          wy = targetHeight - 40;
        } else if (watermarkPosition === 'top_right') {
          wx = targetWidth - textWidth - 50;
          wy = 50;
        } else if (watermarkPosition === 'top_left') {
          wx = 30;
          wy = 50;
        }

        // Background pill
        ctx.fillStyle = 'rgba(28, 25, 23, 0.85)'; // stone-900 with alpha
        ctx.beginPath();
        ctx.roundRect(wx - 16, wy - 26, textWidth + 32, 40, 12);
        ctx.fill();

        ctx.strokeStyle = '#f59e0b'; // amber-500
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(storeLabel, wx, wy);
        ctx.restore();
      }

      // 2. Barcode Watermark: GS1 DZ Prefix (613)
      if (enableBarcodeWatermark) {
        ctx.save();
        const codeText = 'GS1 DZ · 613784210 · موثق';
        ctx.font = 'bold 15px monospace';
        const codeW = ctx.measureText(codeText).width;

        const bx = 30;
        const by = targetHeight - 40;

        ctx.fillStyle = 'rgba(28, 25, 23, 0.85)';
        ctx.beginPath();
        ctx.roundRect(bx - 12, by - 22, codeW + 24, 32, 8);
        ctx.fill();

        ctx.strokeStyle = '#10b981'; // emerald-500
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.fillText(codeText, bx, by);
        ctx.restore();
      }

      // 3. Law 18-05 Compliance Badge
      if (enableLaw1805Badge) {
        ctx.save();
        const lawText = '🇩🇿 القانون 18-05: فحص قبل الدفع';
        ctx.font = 'bold 15px system-ui, sans-serif';
        const lawW = ctx.measureText(lawText).width;

        const lx = targetWidth - lawW - 40;
        const ly = 45;

        ctx.fillStyle = 'rgba(5, 150, 105, 0.9)'; // emerald-600
        ctx.beginPath();
        ctx.roundRect(lx - 12, ly - 22, lawW + 24, 32, 8);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.fillText(lawText, lx, ly);
        ctx.restore();
      }

      // 4. Centimeter Measurement Overlay Badge (cm Guide)
      if (enableCmBadge && customCmText.trim()) {
        ctx.save();
        const cmLabel = `📐 ${customCmText}`;
        ctx.font = 'bold 16px system-ui, sans-serif';
        const cmW = ctx.measureText(cmLabel).width;

        const cx = 30;
        const cy = 45;

        ctx.fillStyle = 'rgba(245, 158, 11, 0.95)'; // amber-500
        ctx.beginPath();
        ctx.roundRect(cx - 12, cy - 22, cmW + 24, 32, 8);
        ctx.fill();

        ctx.fillStyle = '#1c1917'; // dark text
        ctx.fillText(cmLabel, cx, cy);
        ctx.restore();
      }
    };
    img.onerror = () => {
      canvas.width = 750;
      canvas.height = 1000;
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('استوديو توضيح صور الملابس الجزائري', canvas.width / 2, canvas.height / 2 - 16);
      ctx.fillStyle = '#d6d3d1';
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText('يرجى اختيار صورة من النماذج الجاهزة أو رفع صورة محلية', canvas.width / 2, canvas.height / 2 + 20);
    };
    img.src = currentImageSrc;
  };

  // Handle local file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        if (loadEvent.target?.result) {
          setCurrentImageSrc(loadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Preset Filters
  const applyPreset = (type: 'natural' | 'studio' | 'fabric' | 'bright') => {
    if (type === 'natural') {
      setBrightness(100);
      setContrast(100);
      setSaturation(100);
    } else if (type === 'studio') {
      setBrightness(108);
      setContrast(115);
      setSaturation(110);
    } else if (type === 'fabric') {
      setBrightness(102);
      setContrast(125);
      setSaturation(105);
    } else if (type === 'bright') {
      setBrightness(115);
      setContrast(110);
      setSaturation(120);
    }
  };

  // Rotate 90
  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  // Flip Horizontal
  const handleFlipH = () => {
    setIsFlippedH((prev) => !prev);
  };

  // Download high-res edited image
  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `product-photo-edited-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  // Save to Product / Store
  const handleSaveToStore = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    if (onSaveImage) {
      onSaveImage(dataUrl, selectedProductId);
    }
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="relative bg-white w-full max-w-6xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 border-b border-stone-800 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="p-2 rounded-xl bg-amber-400 text-stone-950 shadow-md">
                  <ImageIcon className="w-5 h-5" />
                </span>
                <h2 className="text-xl font-black text-amber-400 tracking-tight">
                  استوديو صور السلع للتاجر 📸✂️ (Merchant Image Studio)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40">
                  تعديل وتوثيق داخل التطبيق 🇩🇿
                </span>
              </div>
              <p className="text-xs text-stone-300">
                قص الصور وتعديل الألوان وإضافة العلامات المائية للورشة ورمز الباركود الجزائري GS1 DZ وجدول السنتيمتر لحماية الصور من السرقة والامتثال للقانون 18-05.
              </p>
            </div>

            <button
              onClick={onClose}
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
              title="إغلاق النافذة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Studio Content Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50 grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Canvas Preview (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center space-y-4">
            
            {/* Canvas Frame */}
            <div className="relative w-full bg-stone-900 rounded-3xl border-4 border-stone-800 p-2 sm:p-4 flex items-center justify-center overflow-hidden shadow-2xl min-h-[380px] max-h-[500px]">
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[460px] object-contain rounded-2xl shadow-md border border-stone-700/50"
              />

              {/* Watermark badge overlay helper */}
              <div className="absolute top-4 right-4 bg-stone-950/80 backdrop-blur-md px-3 py-1 rounded-full text-[11px] text-amber-400 font-mono border border-white/10">
                معاينة حية بجودة عالية
              </div>
            </div>

            {/* Quick Presets Gallery for Testing */}
            <div className="w-full bg-white rounded-2xl p-3 border border-stone-200 space-y-2 text-right">
              <div className="text-[11px] font-bold text-stone-600 flex items-center justify-between">
                <span>صور جاهزة من ورشات خياطة جزائرية للتجربة السريعة:</span>
                <span className="text-amber-600 font-bold">1-Click Test</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {SAMPLE_WORKSHOP_PHOTOS.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentImageSrc(sample.url)}
                    className="relative rounded-xl overflow-hidden border-2 border-stone-200 hover:border-amber-400 aspect-square group transition-all"
                  >
                    <img src={sample.url} alt={sample.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span className="absolute inset-x-0 bottom-0 bg-stone-950/80 text-[9px] text-white p-1 line-clamp-1 font-bold text-center">
                      {sample.name.split('-')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Toolbox & Controls (5 cols) */}
          <div className="lg:col-span-5 space-y-5 text-right">
            
            {/* Ingestion: Upload / Camera */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-3 shadow-xs">
              <h3 className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-amber-500" />
                <span>رفع صورة جديدة من الهاتف أو الجهاز:</span>
              </h3>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  <Upload className="w-4 h-4" />
                  <span>اختيار صورة من الجهاز 📁</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Crop & Aspect Ratio */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-3 shadow-xs">
              <h3 className="text-xs font-black text-stone-900 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Crop className="w-4 h-4 text-blue-600" />
                  <span>أبعاد وقص الصورة (Aspect Ratio):</span>
                </span>
                <span className="text-[11px] text-stone-500">{aspectRatio}</span>
              </h3>

              <div className="grid grid-cols-5 gap-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAspectRatio('3:4')}
                  className={`py-2 rounded-xl transition-colors text-center ${
                    aspectRatio === '3:4'
                      ? 'bg-stone-900 text-amber-400 font-black'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  3:4 (أزياء)
                </button>

                <button
                  type="button"
                  onClick={() => setAspectRatio('1:1')}
                  className={`py-2 rounded-xl transition-colors text-center ${
                    aspectRatio === '1:1'
                      ? 'bg-stone-900 text-amber-400 font-black'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  1:1 (مربع)
                </button>

                <button
                  type="button"
                  onClick={() => setAspectRatio('4:5')}
                  className={`py-2 rounded-xl transition-colors text-center ${
                    aspectRatio === '4:5'
                      ? 'bg-stone-900 text-amber-400 font-black'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  4:5 (انستا)
                </button>

                <button
                  type="button"
                  onClick={() => setAspectRatio('16:9')}
                  className={`py-2 rounded-xl transition-colors text-center ${
                    aspectRatio === '16:9'
                      ? 'bg-stone-900 text-amber-400 font-black'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  16:9 (غلاف)
                </button>

                <button
                  type="button"
                  onClick={() => setAspectRatio('free')}
                  className={`py-2 rounded-xl transition-colors text-center ${
                    aspectRatio === 'free'
                      ? 'bg-stone-900 text-amber-400 font-black'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                  }`}
                >
                  حر
                </button>
              </div>

              {/* Rotate & Flip Buttons */}
              <div className="flex items-center gap-2 pt-1 border-t border-stone-100">
                <button
                  type="button"
                  onClick={handleRotate}
                  className="flex-1 py-1.5 px-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>تدوير 90° ({rotation}°)</span>
                </button>

                <button
                  type="button"
                  onClick={handleFlipH}
                  className="flex-1 py-1.5 px-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>قلب أفقي</span>
                </button>
              </div>
            </div>

            {/* Filters & Adjustments */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-3 shadow-xs">
              <h3 className="text-xs font-black text-stone-900 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-emerald-600" />
                  <span>إضاءة وألوان القماش (Fabric Filters):</span>
                </span>
                <span className="text-[10px] text-emerald-700 font-bold">مطابقة 100% للواقع</span>
              </h3>

              {/* Quick Presets */}
              <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => applyPreset('natural')}
                  className="py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-center"
                >
                  أصلي طبيعي
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('studio')}
                  className="py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-center"
                >
                  إضاءة استوديو
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('fabric')}
                  className="py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 text-center"
                >
                  إبراز النسيج
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('bright')}
                  className="py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-center"
                >
                  صيفي ساطع
                </button>
              </div>

              {/* Sliders */}
              <div className="space-y-2 pt-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-600 flex items-center gap-1">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    <span>السطوع:</span>
                  </span>
                  <span className="font-mono text-stone-800">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="140"
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-stone-600 flex items-center gap-1">
                    <Contrast className="w-3.5 h-3.5 text-stone-700" />
                    <span>التباين (الخياطة):</span>
                  </span>
                  <span className="font-mono text-stone-800">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="140"
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-stone-800"
                />
              </div>
            </div>

            {/* Watermark & Security Badges (Law 18-05 & GS1 DZ) */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-3 shadow-xs">
              <h3 className="text-xs font-black text-stone-900 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Stamp className="w-4 h-4 text-rose-600" />
                  <span>أختام الحماية والموثوقية الوطنية 🇩🇿:</span>
                </span>
                <span className="text-[10px] text-stone-500">حماية من سرقة الصور</span>
              </h3>

              <div className="space-y-2 text-xs text-stone-800">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableStoreWatermark}
                    onChange={(e) => setEnableStoreWatermark(e.target.checked)}
                    className="rounded text-amber-500 focus:ring-amber-400"
                  />
                  <span>ختم اسم المتجر والورشة (Store Watermark)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableBarcodeWatermark}
                    onChange={(e) => setEnableBarcodeWatermark(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>ختم الباركود الوطني الجزائري GS1 DZ (613)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableLaw1805Badge}
                    onChange={(e) => setEnableLaw1805Badge(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>شارة الامتثال للقانون 18-05 (حق المعاينة)</span>
                </label>

                <div className="pt-2 border-t border-stone-100 space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableCmBadge}
                      onChange={(e) => setEnableCmBadge(e.target.checked)}
                      className="rounded text-amber-500 focus:ring-amber-400"
                    />
                    <span className="font-bold text-amber-950">ملصق المقاس بالسنتيمتر على الصورة (cm Guide):</span>
                  </label>
                  {enableCmBadge && (
                    <input
                      type="text"
                      value={customCmText}
                      onChange={(e) => setCustomCmText(e.target.value)}
                      placeholder="مثال: الصدر 104cm · الطول 74cm"
                      className="w-full p-2 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold text-stone-900"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Export & Save Buttons */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleSaveToStore}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-stone-950 font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4 text-stone-950" />
                <span>حفظ الصورة وتعيينها لسلع المتجر 💾</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>{downloadSuccess ? 'تم تنزيل الصورة لجهازك بنجاح! ✅' : 'تنزيل الصورة المعدلة لجهازك (Download HD) 📥'}</span>
              </button>
            </div>

          </div>

        </div>

        {/* Footer info */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between flex-wrap gap-2 text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>استوديو معتمد للتاجر الجزائري · صور موثقة لحماية حقوق الملكية والامتثال للمقاسات</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-black transition-colors"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
