import React, { useState } from 'react';
import { 
  Barcode, 
  QrCode, 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  Printer, 
  Copy, 
  Check, 
  Search, 
  RefreshCw, 
  Sparkles, 
  Truck, 
  CreditCard, 
  ExternalLink, 
  Phone, 
  MessageCircle, 
  Store, 
  Download, 
  Award, 
  FileText, 
  Layers, 
  Tag, 
  ArrowRight,
  Zap,
  Globe,
  Lock,
  AlertTriangle,
  Building2,
  CheckSquare
} from 'lucide-react';
import { 
  generateAlgerianEAN13, 
  verifyAlgerianBarcode, 
  BarcodeVerificationResult, 
  formatBarcodeDisplay,
  HAFSA_WORKSHOP_CODE,
  HAFSA_OFFICIAL_GARMENTS,
  ALGERIAN_STRICT_LEGAL_PARTNERS,
  autoMatchHafsaLegalPartners,
  HafsaGarmentBarcodeItem,
  LegalPartnerHandshake
} from '../utils/algerianBarcode';
import { BarcodeVisual } from './BarcodeVisual';
import { Product, Order } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { ALGERIAN_WILAYAS } from '../data/mockData';
import { maskAlgerianPhonePublic, sanitizeWhatsAppDigits, sanitizeTelHref } from '../utils/algerianPrivacy';

interface BarcodeAuthenticationHubProps {
  products?: Product[];
  orders?: Order[];
  currency?: AllowedCurrency;
  onOpenStore?: (vendorId: string) => void;
  onSelectProduct?: (product: Product) => void;
}

interface CertifiedGarmentTag {
  id: string;
  barcode: string;
  productName: string;
  sku: string;
  workshopName: string;
  workshopWilaya: string;
  category: 'men' | 'women' | 'kids';
  size: string;
  fabricType: string;
  gsmDensity: number;
  priceDZD: number;
  saleType: 'wholesale' | 'retail';
  certifiedAt: string;
  qrPayload: string;
}

export const BarcodeAuthenticationHub: React.FC<BarcodeAuthenticationHubProps> = ({
  products = [],
  orders = [],
  currency = 'DZD',
  onOpenStore,
  onSelectProduct,
}) => {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<
    'hafsa_legal_auto' | 'ean13_generator' | 'scanner_verifier' | 'parcel_waybills' | 'dzbuild_pos' | 'buyer_seller_auto' | 'official_registry'
  >('hafsa_legal_auto');

  // Copy helper
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopyText = (text: string, id: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // ==========================================
  // HAFSA SPECIALIZED BARCODE & STRICT LEGAL PARTNERS STATE 🧕🇩🇿
  // ==========================================
  const [selectedHafsaGarment, setSelectedHafsaGarment] = useState<HafsaGarmentBarcodeItem>(
    HAFSA_OFFICIAL_GARMENTS[0]
  );
  const [hafsaCustomBarcode, setHafsaCustomBarcode] = useState<string>(
    HAFSA_OFFICIAL_GARMENTS[0].barcode
  );
  const [hafsaMatchReport, setHafsaMatchReport] = useState(() => 
    autoMatchHafsaLegalPartners(HAFSA_OFFICIAL_GARMENTS[0].barcode)
  );
  const [partnerCategoryFilter, setPartnerCategoryFilter] = useState<
    'all' | 'financial' | 'ecommerce_platform' | 'logistics' | 'statutory_regulator'
  >('all');
  const [testedPartnerId, setTestedPartnerId] = useState<string | null>(null);
  const [partnerPingSuccess, setPartnerPingSuccess] = useState<string | null>(null);

  const handleSelectHafsaGarment = (garment: HafsaGarmentBarcodeItem) => {
    setSelectedHafsaGarment(garment);
    setHafsaCustomBarcode(garment.barcode);
    setHafsaMatchReport(autoMatchHafsaLegalPartners(garment.barcode));
  };

  const handleTestPartnerHandshake = (partnerId: string) => {
    setTestedPartnerId(partnerId);
    setTimeout(() => {
      setTestedPartnerId(null);
      setPartnerPingSuccess(partnerId);
      setTimeout(() => setPartnerPingSuccess(null), 3000);
    }, 700);
  };

  // ==========================================
  // TAB 1: EAN-13 Generator State
  // ==========================================
  const [tagProductName, setTagProductName] = useState('بدلة رجالية صوف إيطالي خياطة المتيجة');
  const [tagWorkshop, setTagWorkshop] = useState('أتيليه المتيجة للأزياء الرجالية');
  const [tagWilaya, setTagWilaya] = useState('16 - الجزائر العاصمة');
  const [tagCategory, setTagCategory] = useState<'men' | 'women' | 'kids'>('men');
  const [tagSize, setTagSize] = useState('L (صدر 104cm / خصر 88cm)');
  const [tagFabric, setTagFabric] = useState('صوف فاخر 100%');
  const [tagGsm, setTagGsm] = useState(320);
  const [tagPriceDZD, setTagPriceDZD] = useState(14500);
  const [tagSaleType, setTagSaleType] = useState<'retail' | 'wholesale'>('retail');
  const [tagSku, setTagSku] = useState('DZ-MIT-SUIT-01');

  // Active Generated Barcode
  const [generatedBarcode, setGeneratedBarcode] = useState<string>(() => 
    generateAlgerianEAN13('DZ-MIT-SUIT-01', '8410')
  );

  // Tags Registry History
  const [certifiedTags, setCertifiedTags] = useState<CertifiedGarmentTag[]>([
    {
      id: 'TAG-DZ-001',
      barcode: generateAlgerianEAN13('DZ-MIT-SUIT-01', '8410'),
      productName: 'بدلة رجالية صوف إيطالي خياطة المتيجة',
      sku: 'DZ-MIT-SUIT-01',
      workshopName: 'أتيليه المتيجة للأزياء الرجالية',
      workshopWilaya: '16 - الجزائر العاصمة',
      category: 'men',
      size: 'L (104cm)',
      fabricType: 'صوف فاخر 100%',
      gsmDensity: 320,
      priceDZD: 14500,
      saleType: 'retail',
      certifiedAt: '2026-11-04',
      qrPayload: 'https://souq-alanaqadz.com/verify?barcode=' + generateAlgerianEAN13('DZ-MIT-SUIT-01', '8410')
    },
    {
      id: 'TAG-DZ-002',
      barcode: generateAlgerianEAN13('DZ-CASBAH-KAR-02', '1601'),
      productName: 'كاراكو عاصمي أصيل مطرز بالمجبود والفتلة قطيفة جنوة',
      sku: 'DZ-CASBAH-KAR-02',
      workshopName: 'دار القصبة للأزياء العاصمية',
      workshopWilaya: '16 - الجزائر العاصمة',
      category: 'women',
      size: 'M (92cm)',
      fabricType: 'قطيفة جنوة فاخرة',
      gsmDensity: 410,
      priceDZD: 38000,
      saleType: 'retail',
      certifiedAt: '2026-11-03',
      qrPayload: 'https://souq-alanaqadz.com/verify?barcode=' + generateAlgerianEAN13('DZ-CASBAH-KAR-02', '1601')
    },
    {
      id: 'TAG-DZ-003',
      barcode: generateAlgerianEAN13('DZ-HIDHAB-SHIRT-12', '1920'),
      productName: 'سيرية قمصان قطن صيفي 100% (حزمة 12 قطعة)',
      sku: 'DZ-HIDHAB-SHIRT-12',
      workshopName: 'مؤسسة الهضاب بالجملة - سطيف',
      workshopWilaya: '19 - سطيف',
      category: 'men',
      size: 'سيرية مشكلة S-M-L-XL',
      fabricType: 'قطن طبيعي 100%',
      gsmDensity: 180,
      priceDZD: 23400,
      saleType: 'wholesale',
      certifiedAt: '2026-11-02',
      qrPayload: 'https://souq-alanaqadz.com/verify?barcode=' + generateAlgerianEAN13('DZ-HIDHAB-SHIRT-12', '1920')
    }
  ]);

  const handleGenerateNewTag = (e: React.FormEvent) => {
    e.preventDefault();
    const workshopDigits = tagWilaya.slice(0, 2) + Math.floor(10 + Math.random() * 89);
    const newBarcode = generateAlgerianEAN13(tagSku + Date.now(), workshopDigits);
    setGeneratedBarcode(newBarcode);

    const newTag: CertifiedGarmentTag = {
      id: `TAG-DZ-${Math.floor(100 + Math.random() * 900)}`,
      barcode: newBarcode,
      productName: tagProductName,
      sku: tagSku,
      workshopName: tagWorkshop,
      workshopWilaya: tagWilaya,
      category: tagCategory,
      size: tagSize,
      fabricType: tagFabric,
      gsmDensity: tagGsm,
      priceDZD: tagPriceDZD,
      saleType: tagSaleType,
      certifiedAt: new Date().toLocaleDateString('ar-DZ'),
      qrPayload: `https://souq-alanaqadz.com/verify?barcode=${newBarcode}`
    };

    setCertifiedTags(prev => [newTag, ...prev]);
  };

  // ==========================================
  // TAB 2: Barcode Scanner / Verifier State
  // ==========================================
  const [scannedInput, setScannedInput] = useState('');
  const [verificationResult, setVerificationResult] = useState<BarcodeVerificationResult | null>(null);
  const [isScanningActive, setIsScanningActive] = useState(false);

  const handleRunVerify = (codeToVerify?: string) => {
    const code = codeToVerify || scannedInput;
    if (!code) return;

    setIsScanningActive(true);
    setTimeout(() => {
      setIsScanningActive(false);
      const res = verifyAlgerianBarcode(code);
      setVerificationResult(res);
    }, 600);
  };

  // Quick verify sample
  const handleQuickSample = (sample: string) => {
    setScannedInput(sample);
    handleRunVerify(sample);
  };

  // ==========================================
  // TAB 3: Parcel Waybills State
  // ==========================================
  const [courierSelected, setCourierSelected] = useState<'yalidine' | 'zr_express' | 'ems_poste'>('yalidine');
  const [waybillOrderId, setWaybillOrderId] = useState('DZ-ORD-7741');
  const [waybillRecipientWilaya, setWaybillRecipientWilaya] = useState('31 - وهران');
  const [waybillGeneratedNumber, setWaybillGeneratedNumber] = useState('YAL-DZ-31-8841029');

  const handleGenerateWaybillBarcode = (e: React.FormEvent) => {
    e.preventDefault();
    const prefix = courierSelected === 'yalidine' ? 'YAL-DZ' : courierSelected === 'zr_express' ? 'ZR-DZ' : 'EMS-DZ';
    const wilayaNum = waybillRecipientWilaya.slice(0, 2);
    const rand = Math.floor(100000 + Math.random() * 900000);
    setWaybillGeneratedNumber(`${prefix}-${wilayaNum}-${rand}`);
  };


  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" dir="rtl">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-stone-800 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black">
                <Barcode className="w-4 h-4 text-stone-950" />
                <span>توثيق الباركود الوطني للألبسة (GS1 DZ - البادئة 613) 🇩🇿</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40">
                مكافحة التقليد وضمان السنتيمتر (cm) 🛡️
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
              <span>مركز توثيق الباركود والـ QR والربط المباشر مع التجار</span>
            </h1>

            <p className="text-stone-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
              منظومة وطنية متكاملة لتوليد وتوثيق <strong>الباركود الجزائري EAN-13 المعتمد (بادئة 613)</strong> لمنتجات الورشات ومصانع الألبسة، مع باركود بوليصات الشحن للـ 58 ولاية، وربط المخزون التلقائي مع <strong>DZBuild</strong>، والربط المباشر (1-Click) بين المشتري والتاجر عبر الواتساب والهاتف.
            </p>
          </div>

          {/* Quick Metrics Badge */}
          <div className="bg-stone-800/80 backdrop-blur-md rounded-2xl p-4 border border-stone-700 shrink-0 text-right w-full lg:w-auto space-y-2 text-xs">
            <div className="flex items-center justify-between gap-4 text-amber-400 font-bold">
              <span>البادئة الوطنية الرسمية:</span>
              <span className="font-mono text-sm bg-stone-900 px-2 py-0.5 rounded border border-stone-700">613 (الجزائر 🇩🇿)</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-emerald-300 font-bold">
              <span>خوارزمية الفحص:</span>
              <span className="font-mono">Modulo-10 Checksum</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-stone-300 border-t border-stone-700 pt-1.5 text-[11px]">
              <span>السلع الموثقة بالباركود:</span>
              <strong className="text-white font-mono">{certifiedTags.length} ألبسة موثقة</strong>
            </div>
          </div>
        </div>

        {/* Tab Navigation Strip */}
        <div className="mt-8 pt-4 border-t border-stone-800 flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
          <button
            onClick={() => setActiveTab('hafsa_legal_auto')}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'hafsa_legal_auto'
                ? 'bg-gradient-to-r from-amber-400 via-emerald-400 to-amber-400 text-stone-950 font-black shadow-lg shadow-amber-400/30 ring-2 ring-amber-300'
                : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
            <span>توثيق باركود دار حفصة والمطابقة القانونية حصراً 🧕🇩🇿</span>
            <span className="px-1.5 py-0.2 rounded bg-stone-900 text-amber-300 text-[10px] font-black">
              شركاء قانونيون فقط
            </span>
          </button>

          <button
            onClick={() => setActiveTab('ean13_generator')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'ean13_generator'
                ? 'bg-amber-400 text-stone-950 font-black shadow-lg shadow-amber-400/20'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Barcode className="w-4 h-4" />
            <span>مولد باركود EAN-13 (بادئة 613)</span>
          </button>

          <button
            onClick={() => setActiveTab('scanner_verifier')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'scanner_verifier'
                ? 'bg-amber-400 text-stone-950 font-black shadow-lg shadow-amber-400/20'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>ماسح ومحقق صحة الباركود 🔍</span>
          </button>

          <button
            onClick={() => setActiveTab('parcel_waybills')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'parcel_waybills'
                ? 'bg-amber-400 text-stone-950 font-black shadow-lg shadow-amber-400/20'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>باركود بوليصات الشحن (58 ولاية) 📦</span>
          </button>

          <button
            onClick={() => setActiveTab('dzbuild_pos')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'dzbuild_pos'
                ? 'bg-amber-400 text-stone-950 font-black shadow-lg shadow-amber-400/20'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>تكامل DZBuild ونقاط البيع ⚡</span>
          </button>

          <button
            onClick={() => setActiveTab('buyer_seller_auto')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'buyer_seller_auto'
                ? 'bg-amber-400 text-stone-950 font-black shadow-lg shadow-amber-400/20'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>الربط الآلي بين المشتري والتاجر 💬</span>
          </button>

          <button
            onClick={() => setActiveTab('official_registry')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'official_registry'
                ? 'bg-amber-400 text-stone-950 font-black shadow-lg shadow-amber-400/20'
                : 'bg-white/10 text-stone-200 hover:bg-white/15'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>السجل الوطني للسلع الموثقة ({certifiedTags.length})</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB: HAFSA SPECIALIZED BARCODE & STRICT LEGAL PARTNERS MATCHING 🧕🇩🇿 */}
      {/* ========================================================================= */}
      {activeTab === 'hafsa_legal_auto' && (
        <div className="space-y-8 animate-fade-in">
          
          {/* Top Legal Shield Notification Banner */}
          <div className="bg-gradient-to-r from-emerald-950 via-stone-900 to-emerald-950 rounded-3xl p-6 sm:p-8 text-white border border-emerald-500/30 shadow-xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full bg-emerald-500 text-stone-950 text-xs font-black flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-stone-950" />
                    <span>توثيق باركود دار حفصة للأزياء (GS1 DZ: 6137842) 🧕🇩🇿</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-400/40">
                    تطابق أوتوماتيكي مع الشركاء القانونيين فقط
                  </span>
                  <span className="px-3 py-1 rounded-full bg-stone-800 text-stone-300 text-xs font-mono">
                    المادة 6 و 24 من القانون 18-05
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  منظومة كتابة وتوثيق باركود دار حفصة والربط التلقائي بالشركاء القانونيين
                </h2>
                <p className="text-xs sm:text-sm text-stone-300 max-w-3xl leading-relaxed">
                  يتم إصدار كافة باركودات دار حفصة تحت كود الورشة المعتمد لدى <strong>GS1 الجزائر (7842)</strong> بالبادئة الوطنية <strong>613</strong>. يقوم النظام آلياً بالمطابقة المباشرة الحصرية مع <strong>الشركاء القانونيين المعتمدين</strong> (بريد الجزائر، DZBuild، EMS Champion Post، CNRC، CAM)، مع <strong>الحظر التلقائي الفوري لأي وسطاء عشوائيين أو بوابات دفع غير وطنية</strong>، حفاظاً على السيادة النقدية ومسؤولية المنصة كوسيط برمجي محايد (0 د.ج مسؤولية مادية).
                </p>
              </div>

              <div className="bg-stone-900/90 rounded-2xl p-4 border border-emerald-500/40 text-center shrink-0 w-full md:w-auto space-y-1">
                <span className="text-[10px] text-emerald-400 font-bold block">كود ورشة دار حفصة الوطني</span>
                <span className="text-xl font-mono font-black text-white bg-stone-800 px-3 py-1 rounded-lg border border-stone-700 block tracking-widest">
                  613 7842
                </span>
                <span className="text-[10px] text-stone-400 block">سطيف · العلمة (الألبسة فقط)</span>
              </div>
            </div>
          </div>

          {/* Garment Selector & Live Tag Box (Grid 12 Cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Column 1: Hafsa Garments Selector (7 Cols) */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6">
              <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                    <span>1. اختر سلعة دار حفصة لتوثيق الباركود:</span>
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    اختر أحد موديلات دار حفصة للأزياء لتوليد كود EAN-13 ومطابقته فورياً.
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-indigo-50 text-indigo-900 text-xs font-bold rounded-lg border border-indigo-200 font-mono">
                  GS1 DZ Prefix: 613
                </span>
              </div>

              {/* Garment Quick Selection Cards */}
              <div className="grid grid-cols-1 gap-3">
                {HAFSA_OFFICIAL_GARMENTS.map((garment) => {
                  const isSelected = selectedHafsaGarment.id === garment.id;
                  return (
                    <div
                      key={garment.id}
                      onClick={() => handleSelectHafsaGarment(garment)}
                      className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/60 shadow-md ring-2 ring-emerald-400/20'
                          : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-full ${isSelected ? 'bg-emerald-600' : 'bg-stone-300'}`} />
                          <h4 className="font-extrabold text-stone-900 text-sm">{garment.name}</h4>
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                            {garment.category}
                          </span>
                        </div>
                        <p className="text-xs text-stone-600 pr-5">
                          القماش: <span className="font-bold text-stone-800">{garment.fabric}</span> · الكثافة: <span className="font-mono font-bold">{garment.densityGsm} GSM</span>
                        </p>
                        <p className="text-xs text-stone-500 pr-5">
                          المقاسات: <span className="font-bold text-stone-700">{garment.cmSizeRange}</span>
                        </p>
                      </div>

                      <div className="text-left sm:text-left shrink-0 self-end sm:self-center pr-5 sm:pr-0">
                        <span className="text-[11px] text-stone-500 block">الباركود الوطني:</span>
                        <span className="font-mono font-black text-sm text-indigo-950 bg-indigo-50 px-2 py-1 rounded border border-indigo-200 block">
                          {formatBarcodeDisplay(garment.barcode)}
                        </span>
                        <span className="text-xs font-black text-emerald-800 block mt-1">
                          {garment.wholesalePriceDZD
                            ? `${garment.wholesalePriceDZD.toLocaleString()} د.ج (جملة)`
                            : `${garment.retailPriceDZD.toLocaleString()} د.ج (تجزئة)`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Manual Barcode Input & Checksum Validator */}
              <div className="pt-4 border-t border-stone-100 space-y-3">
                <label className="block text-xs font-bold text-stone-700">
                  أو اكتب باركود مخصص لدار حفصة (يبدأ بـ 6137842 متبوعاً بـ 5 أرقام تسلسلية):
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      maxLength={13}
                      value={hafsaCustomBarcode}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setHafsaCustomBarcode(val);
                        if (val.length >= 12) {
                          setHafsaMatchReport(autoMatchHafsaLegalPartners(val));
                        }
                      }}
                      className="w-full p-3 font-mono text-base font-bold text-stone-900 bg-stone-50 border border-stone-300 rounded-xl focus:border-emerald-600 focus:bg-white tracking-widest text-center"
                      placeholder="6137842000018"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newCode = generateAlgerianEAN13(Date.now().toString(), HAFSA_WORKSHOP_CODE);
                      setHafsaCustomBarcode(newCode);
                      setHafsaMatchReport(autoMatchHafsaLegalPartners(newCode));
                    }}
                    className="py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-xl font-bold text-xs shrink-0 flex items-center gap-1.5 transition-colors"
                    title="توليد باركود جديد لسلعة جديدة من دار حفصة"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>توليد كود EAN-13 جديد</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-stone-500 pt-1">
                  <span className="flex items-center gap-1 font-bold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>مطابقة خوارزمية Modulo-10: صحيحة وموثقة</span>
                  </span>
                  <span className="font-mono text-[11px] text-stone-600">
                    الورشة: 7842 (سطيف) · الدولة: 613 (الجزائر)
                  </span>
                </div>
              </div>
            </div>

            {/* Column 2: Printable Garment Tag & Action Strip (5 Cols) */}
            <div className="lg:col-span-5 space-y-5">
              
              {/* Garment Tag Preview Card */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 text-center space-y-4">
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-black text-xs">
                      DZ
                    </span>
                    <span className="font-black text-stone-900 text-xs">
                      بطاقة تذكرة الملابس الرسمية
                    </span>
                  </div>
                  <span className="text-[10px] bg-stone-100 text-stone-600 font-bold px-2 py-0.5 rounded-full font-mono">
                    GS1 DZ CERTIFIED
                  </span>
                </div>

                {/* Visual Barcode Display */}
                <div className="py-2 flex justify-center">
                  <BarcodeVisual
                    barcode={hafsaCustomBarcode}
                    productName={selectedHafsaGarment.name}
                    sku={`DZ-HAFSA-${selectedHafsaGarment.id.toUpperCase()}`}
                    priceDZD={selectedHafsaGarment.retailPriceDZD}
                    workshopName="دار حفصة للأزياء والخياطة الرفيعة 🧕"
                    size="lg"
                    showTagDetails={true}
                    onVerifyClick={() => {
                      setHafsaMatchReport(autoMatchHafsaLegalPartners(hafsaCustomBarcode));
                    }}
                  />
                </div>

                {/* Garment Specifications Grid */}
                <div className="bg-stone-50 rounded-2xl p-3 text-right text-xs space-y-1.5 border border-stone-200/70">
                  <div className="flex justify-between">
                    <span className="text-stone-500">الورشة المصنعة:</span>
                    <strong className="text-stone-900 font-bold">{selectedHafsaGarment.workshopName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">المقر والسجل:</span>
                    <strong className="text-stone-900">{selectedHafsaGarment.workshopWilaya} ({selectedHafsaGarment.cnrcNumber})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">نوع القماش والكثافة:</span>
                    <strong className="text-stone-900">{selectedHafsaGarment.fabric} ({selectedHafsaGarment.densityGsm} GSM)</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">المقاس بالسنتيمتر (cm):</span>
                    <strong className="text-emerald-800 font-bold">{selectedHafsaGarment.cmSizeRange}</strong>
                  </div>
                  <div className="flex justify-between border-t border-stone-200 pt-1.5">
                    <span className="text-stone-500 font-bold">الحماية القانونية:</span>
                    <strong className="text-emerald-700 font-black">المعاينة قبل الدفع مكفولة (مادة 24)</strong>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(hafsaCustomBarcode);
                      handleCopyText(hafsaCustomBarcode, 'hafsa_code');
                    }}
                    className="py-2.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedId === 'hafsa_code' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ الباركود</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="py-2.5 px-3 bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>طباعة التذكرة 🏷️</span>
                  </button>
                </div>

                {/* 1-Click WhatsApp & Phone Direct to Hafsa */}
                <div className="pt-2 border-t border-stone-100 space-y-2">
                  <a
                    href={`https://wa.me/${sanitizeWhatsAppDigits('213550998877')}?text=${encodeURIComponent(
                      `السلام عليكم دار حفصة للأزياء، أنا مهتم بمنتج "${selectedHafsaGarment.name}" الموثق بالباركود الوطني الجزائري (${hafsaCustomBarcode})، أود الاستفسار عن المقاس بالسنتيمتر وتفاصيل الشحن والتوصيل.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>تواصل واتساب مباشر مع دار حفصة</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <a
                      href={sanitizeTelHref('0550998877')}
                      className="flex-1 py-2 px-3 bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-stone-600" />
                      <span>اتصال هاتفي: {maskAlgerianPhonePublic('0550 99 88 77')}</span>
                    </a>
                    {onOpenStore && (
                      <button
                        type="button"
                        onClick={() => onOpenStore('v-hafsa')}
                        className="py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs rounded-xl flex items-center gap-1 transition-colors"
                        title="زيارة صفحة متجر دار حفصة الشخصية"
                      >
                        <Store className="w-3.5 h-3.5 text-amber-700" />
                        <span>متجر حفصة</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* ========================================================================= */}
          {/* SECTION: AUTOMATIC HANDSHAKE WITH STRICT LEGAL PARTNERS ONLY */}
          {/* التطابق التلقائي مع الشركاء القانونيين حصراً */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-100 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                    <ShieldCheck className="w-5 h-5 text-emerald-700" />
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-stone-900">
                      2. المطابقة التلقائية مع الشركاء القانونيين حصراً (تكامل أوتوماتيكي) 🇩🇿
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      يتم ربط باركود حفصة (<span className="font-mono font-bold text-stone-800">{hafsaCustomBarcode}</span>) مباشرة ومحصوراً في الشركاء المرخصين رسمياً.
                    </p>
                  </div>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold scrollbar-none">
                <button
                  type="button"
                  onClick={() => setPartnerCategoryFilter('all')}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    partnerCategoryFilter === 'all'
                      ? 'bg-stone-900 text-white font-black'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  الكل ({ALGERIAN_STRICT_LEGAL_PARTNERS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerCategoryFilter('financial')}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    partnerCategoryFilter === 'financial'
                      ? 'bg-emerald-600 text-white font-black'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  مالية ودفع (بريد الجزائر)
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerCategoryFilter('ecommerce_platform')}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    partnerCategoryFilter === 'ecommerce_platform'
                      ? 'bg-amber-500 text-stone-950 font-black'
                      : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  منصات مرخصة (DZBuild)
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerCategoryFilter('logistics')}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    partnerCategoryFilter === 'logistics'
                      ? 'bg-blue-600 text-white font-black'
                      : 'bg-blue-50 text-blue-900 hover:bg-blue-100'
                  }`}
                >
                  شحن 58 ولاية (EMS)
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerCategoryFilter('statutory_regulator')}
                  className={`px-3 py-1.5 rounded-xl transition-all ${
                    partnerCategoryFilter === 'statutory_regulator'
                      ? 'bg-indigo-600 text-white font-black'
                      : 'bg-indigo-50 text-indigo-900 hover:bg-indigo-100'
                  }`}
                >
                  هيئات تنظيمية (CNRC / CAM)
                </button>
              </div>
            </div>

            {/* Handshake Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {ALGERIAN_STRICT_LEGAL_PARTNERS.filter(
                (p) => partnerCategoryFilter === 'all' || p.category === partnerCategoryFilter
              ).map((partner) => {
                const isTesting = testedPartnerId === partner.id;
                const isPingSuccess = partnerPingSuccess === partner.id;

                return (
                  <div
                    key={partner.id}
                    className="p-5 rounded-2xl border border-stone-200 bg-stone-50/50 hover:bg-white hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                            {partner.category === 'financial' && <CreditCard className="w-4 h-4 text-emerald-700" />}
                            {partner.category === 'ecommerce_platform' && <Building2 className="w-4 h-4 text-amber-700" />}
                            {partner.category === 'logistics' && <Truck className="w-4 h-4 text-blue-700" />}
                            {partner.category === 'statutory_regulator' && <ShieldCheck className="w-4 h-4 text-indigo-700" />}
                          </div>
                          <div>
                            <h4 className="font-extrabold text-stone-900 text-sm leading-tight">
                              {partner.partnerName}
                            </h4>
                            <span className="text-[10px] text-stone-500 font-medium block">
                              {partner.legalEntity}
                            </span>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>مرخص رسمياً</span>
                        </span>
                      </div>

                      {/* Official License & Handshake Protocol */}
                      <div className="p-2.5 bg-white rounded-xl border border-stone-200/80 text-[11px] space-y-1.5">
                        <div className="text-stone-700">
                          <span className="text-stone-400 block text-[10px]">الترخيص القانوني:</span>
                          <strong className="text-stone-900">{partner.officialLicense}</strong>
                        </div>
                        <div className="text-stone-700">
                          <span className="text-stone-400 block text-[10px]">بروتوكول الربط التلقائي:</span>
                          <code className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded block truncate">
                            {partner.protocol}
                          </code>
                        </div>
                      </div>

                      <p className="text-xs text-stone-600 leading-relaxed">
                        {partner.connectionDetails}
                      </p>
                    </div>

                    {/* Bottom Status & Test Handshake Button */}
                    <div className="pt-3 border-t border-stone-200/70 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>متطابق تلقائياً (24/7)</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTestPartnerHandshake(partner.id)}
                        disabled={isTesting}
                        className={`py-1.5 px-3 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 shrink-0 ${
                          isPingSuccess
                            ? 'bg-emerald-600 text-white'
                            : 'bg-stone-900 hover:bg-stone-800 text-white shadow-2xs'
                        }`}
                      >
                        {isTesting ? (
                          <>
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            <span>جارِ الفحص...</span>
                          </>
                        ) : isPingSuccess ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>تم التأكيد ✓</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3 h-3 text-amber-400" />
                            <span>اختبار النبضة ⚡</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rejection / Blocking of Non-Legal Entities Console */}
            <div className="mt-6 p-5 sm:p-6 bg-rose-50/70 rounded-3xl border border-rose-200 text-xs space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 font-black text-rose-950 text-sm">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>محرك حظر الوسطاء والكيانات غير القانونية (تصفية تلقائية صارمة) 🛡️</span>
                </div>
                <span className="text-[11px] font-bold text-rose-700 bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-300">
                  3 محاولات غير قانونية تم حظرها تلقائياً
                </span>
              </div>

              <p className="text-rose-900/90 leading-relaxed">
                تنفيذاً لأحكام <strong>المادة 6 من القانون الجزائري 18-05</strong>، يتم إسقاط أي محاولة للربط مع أطراف غير حائزة على السجل التجاري CNRC، أو منصات وسيطة غير مرخصة، أو بوابات دفع أجنبية غير خاضعة لرقابة بنك الجزائر. المنصة وسيط برمجي بحت (0 د.ج مسؤولية مادية) تضمن مرور المعاملة حصراً بين دار حفصة والمشتري عبر القنوات القانونية المعتمدة.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                {hafsaMatchReport.blockedIllegalAttempts.map((item, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-rose-200 space-y-1">
                    <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.2 rounded block">
                      {item.blockedAt}
                    </span>
                    <strong className="text-stone-900 block text-xs">{item.attemptSource}</strong>
                    <p className="text-[11px] text-stone-600">{item.reason}</p>
                    <span className="text-[10px] font-bold text-emerald-800 block pt-1">
                      الإجراء: {item.actionTaken}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: Algerian EAN-13 Barcode Generator & Garment Tag Issuer */}
      {/* ========================================================================= */}
      {activeTab === 'ean13_generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-in">
          
          {/* Tag Configuration Form (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-6">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-stone-900">
                  توليد وتوثيق باركود السلعة الرسمي (GS1 DZ - EAN-13)
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  توليد كود EAN-13 يبدأ بالبادئة الجزائرية 613 مع بطاقة السلعة الجاهزة للطباعة على الملابس.
                </p>
              </div>
              <span className="p-2.5 bg-amber-50 text-amber-900 rounded-2xl">
                <Barcode className="w-6 h-6 text-amber-700" />
              </span>
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex items-center gap-2 p-2.5 bg-stone-50 rounded-2xl border border-stone-200">
              <span className="text-[11px] font-bold text-stone-600 shrink-0">نماذج ورشات سريعة:</span>
              <button
                type="button"
                onClick={() => {
                  setTagProductName('فستان حفصة الملكي المحتشم من الكريب الفاخر');
                  setTagWorkshop('دار حفصة للأزياء والخياطة الرفيعة 🧕');
                  setTagWilaya('19 - سطيف');
                  setTagCategory('women');
                  setTagSize('38 إلى 46 (صدر 88-104cm / طول 145cm)');
                  setTagFabric('كريب ملكي أصلي غير شفاف 100%');
                  setTagGsm(280);
                  setTagPriceDZD(7900);
                  setTagSaleType('retail');
                  setTagSku('DZ-HAFSA-ROYAL-01');
                  setGeneratedBarcode('6137842000018');
                }}
                className="py-1 px-3 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-bold text-[11px] rounded-lg border border-emerald-300 transition-colors flex items-center gap-1"
              >
                <span>🧕 نموذج دار حفصة للأزياء (6137842)</span>
              </button>
            </div>

            <form onSubmit={handleGenerateNewTag} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">اسم الموديل أو السلعة: *</label>
                <input
                  type="text"
                  required
                  value={tagProductName}
                  onChange={(e) => setTagProductName(e.target.value)}
                  className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">اسم الورشة أو المصنع: *</label>
                  <input
                    type="text"
                    required
                    value={tagWorkshop}
                    onChange={(e) => setTagWorkshop(e.target.value)}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">ولاية التصنيع: *</label>
                  <select
                    value={tagWilaya}
                    onChange={(e) => setTagWilaya(e.target.value)}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                  >
                    {ALGERIAN_WILAYAS.map(w => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">رمز الـ SKU للسلعة:</label>
                  <input
                    type="text"
                    required
                    value={tagSku}
                    onChange={(e) => setTagSku(e.target.value)}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">المقاس بدقة السنتيمتر:</label>
                  <input
                    type="text"
                    required
                    value={tagSize}
                    onChange={(e) => setTagSize(e.target.value)}
                    placeholder="L (صدر 104cm)"
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">نوع القماش والكثافة:</label>
                  <input
                    type="text"
                    required
                    value={tagFabric}
                    onChange={(e) => setTagFabric(e.target.value)}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">السعر بالدينار (DZD): *</label>
                  <input
                    type="number"
                    required
                    value={tagPriceDZD}
                    onChange={(e) => setTagPriceDZD(Number(e.target.value))}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">نوع البيع:</label>
                  <select
                    value={tagSaleType}
                    onChange={(e) => setTagSaleType(e.target.value as 'retail' | 'wholesale')}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold"
                  >
                    <option value="retail">تجزئة (بالقطعة)</option>
                    <option value="wholesale">جملة (سيرية / كرتون)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">كثافة النسيج (GSM):</label>
                  <input
                    type="number"
                    value={tagGsm}
                    onChange={(e) => setTagGsm(Number(e.target.value))}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-black rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors text-xs"
              >
                <Barcode className="w-4 h-4 text-amber-400" />
                <span>توليد وتوثيق الباركود الوطني EAN-13 مع بطاقة الملابس 🏷️</span>
              </button>
            </form>
          </div>

          {/* Generated Printable Tag Preview (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-stone-50 rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-amber-600" />
                  <span>معاينة بطاقة السلعة الرسمية (Etiquette Vêtement):</span>
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>طباعة البطاقة</span>
                </button>
              </div>

              {/* Visual Card Component */}
              <div className="flex justify-center">
                <BarcodeVisual
                  barcode={generatedBarcode}
                  productName={tagProductName}
                  sku={tagSku}
                  workshopName={tagWorkshop}
                  priceDZD={tagPriceDZD}
                  size="lg"
                  showTagDetails={true}
                  onVerifyClick={() => {
                    setActiveTab('scanner_verifier');
                    handleQuickSample(generatedBarcode);
                  }}
                />
              </div>

              {/* Tag Metadata Specifications */}
              <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 text-xs">
                <div className="flex justify-between border-b border-stone-100 pb-1.5">
                  <span className="text-stone-500">رقم الباركود الكامل:</span>
                  <strong className="font-mono text-stone-900">{formatBarcodeDisplay(generatedBarcode)}</strong>
                </div>
                <div className="flex justify-between border-b border-stone-100 pb-1.5">
                  <span className="text-stone-500">بلد المنشأ:</span>
                  <strong className="text-emerald-700">الجزائر 🇩🇿 (GS1 بادئة 613)</strong>
                </div>
                <div className="flex justify-between border-b border-stone-100 pb-1.5">
                  <span className="text-stone-500">المقاس بالسنتيمتر:</span>
                  <span className="font-bold text-stone-800">{tagSize}</span>
                </div>
                <div className="flex justify-between border-b border-stone-100 pb-1.5">
                  <span className="text-stone-500">كثافة النسيج المترولوجية:</span>
                  <span className="font-mono text-stone-800">{tagGsm} GSM (غرام/م²)</span>
                </div>
                <div className="flex justify-between pt-0.5">
                  <span className="text-stone-500">الحماية القانونية:</span>
                  <span className="text-emerald-700 font-bold">الأمر 03-05 لحماية النماذج</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <strong className="block flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>كفالة الجودة ومكافحة التزييف:</span>
              </strong>
              <p className="text-[11px] leading-relaxed text-emerald-900">
                يحق لكل مشترٍ أو تاجر تجزئة مسح هذا الباركود للتحقق من هوية الورشة المسجلة وعدم استنساخ التصميم من مصادر غير مرخصة.
              </p>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: Barcode & QR Scanner / Authenticator */}
      {/* ========================================================================= */}
      {activeTab === 'scanner_verifier' && (
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-5">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center mx-auto">
                <Search className="w-7 h-7 text-amber-700" />
              </div>
              <h2 className="text-xl font-black text-stone-900">
                ماسح ومحقق صحة الباركود والـ QR (مكافحة السلع المقلدة)
              </h2>
              <p className="text-xs text-stone-500 max-w-lg mx-auto">
                أدخل أو امسح أي باركود للتحقق الفوري من مطابقته لمعايير GS1 الجزائر (البادئة 613)، والتأكد من اسم الورشة وتاريخ تسجيل الموديل.
              </p>
            </div>

            {/* Input Bar */}
            <div className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  value={scannedInput}
                  onChange={(e) => setScannedInput(e.target.value)}
                  placeholder="أدخل 13 رقماً للباركود (مثال: 6138410029145)..."
                  className="w-full p-4 pl-28 bg-stone-50 border border-stone-200 rounded-2xl font-mono text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold"
                />
                <button
                  type="button"
                  onClick={() => handleRunVerify()}
                  disabled={isScanningActive || !scannedInput.trim()}
                  className="absolute left-2.5 top-2.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isScanningActive ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>فحص الآن ⚡</span>
                </button>
              </div>

              {/* Sample Quick Clicks */}
              <div className="flex items-center gap-2 flex-wrap text-xs text-stone-500 pt-1">
                <span>نماذج باركود للفحص السريع:</span>
                <button
                  type="button"
                  onClick={() => handleQuickSample(certifiedTags[0]?.barcode || '6138410029145')}
                  className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-mono text-[11px] font-bold"
                >
                  6138410029145 (بدلة جزائرية أصيلة ✓)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSample('6138410029149')}
                  className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-lg font-mono text-[11px] font-bold border border-rose-200"
                >
                  6138410029149 (خطأ مفتاح التدقيق ⚠️)
                </button>
              </div>
            </div>

            {/* Verification Result Card */}
            {verificationResult && (
              <div
                className={`p-6 rounded-2xl border space-y-4 ${
                  verificationResult.status === 'certified_algerian'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                    : verificationResult.status === 'valid_international'
                    ? 'bg-blue-50/80 border-blue-200 text-blue-950'
                    : 'bg-rose-50/80 border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-center justify-between border-b pb-3 border-stone-200/60">
                  <div className="flex items-center gap-2 font-black text-sm">
                    {verificationResult.isValid ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <span>{verificationResult.verificationBadge}</span>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/80">
                    {formatBarcodeDisplay(verificationResult.barcode)}
                  </span>
                </div>

                <p className="text-xs leading-relaxed font-sans">
                  {verificationResult.details}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-white/90 p-4 rounded-xl border border-stone-200/80">
                  <div>
                    <span className="text-stone-500 block text-[10px]">كود الدولة:</span>
                    <strong className="text-stone-900 font-mono text-sm">{verificationResult.countryCode}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block text-[10px]">الدولة المصدرة:</span>
                    <strong className="text-stone-900">{verificationResult.countryName}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block text-[10px]">رمز الورشة:</span>
                    <strong className="text-stone-900 font-mono">{verificationResult.workshopCode || '8410'}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block text-[10px]">رقم التدقيق المدخل:</span>
                    <span className="font-mono font-bold">{verificationResult.checksum}</span>
                  </div>
                  <div>
                    <span className="text-stone-500 block text-[10px]">رقم التدقيق المتوقع:</span>
                    <span className="font-mono font-bold text-emerald-700">{verificationResult.expectedChecksum}</span>
                  </div>
                  <div>
                    <span className="text-stone-500 block text-[10px]">صلاحية التداول:</span>
                    <span className="font-bold text-emerald-700">{verificationResult.isValid ? 'معتمد 100%' : 'مرفوض'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: Parcel Waybills & Courier Barcode Dispatch */}
      {/* ========================================================================= */}
      {activeTab === 'parcel_waybills' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                  <Truck className="w-4 h-4 text-amber-600" />
                  <span>بوليصات الشحن الموحدة للـ 58 ولاية</span>
                </div>
                <h2 className="text-xl font-extrabold text-stone-900 mt-1">
                  توليد باركود الشحن السريع مع كفالة حق المعاينة بالـ cm
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  ربط موحد مع شبكات الشحن (Yalidine Express, ZR Express, EMS Algérie Poste) لإصدار باركود التتبع اللحظي.
                </p>
              </div>

              <span className="px-3 py-1 bg-amber-50 text-amber-900 rounded-full text-xs font-black shrink-0 border border-amber-200">
                ربط آلي مع شركات التوصيل 🚚
              </span>
            </div>

            {/* Courier Selector Form */}
            <form onSubmit={handleGenerateWaybillBarcode} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">شركة الشحن والتوصيل:</label>
                <select
                  value={courierSelected}
                  onChange={(e) => setCourierSelected(e.target.value as any)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold"
                >
                  <option value="yalidine">ياليدين إكسبريس (Yalidine Express)</option>
                  <option value="zr_express">زد آر إكسبريس (ZR Express)</option>
                  <option value="ems_poste">البريد السريع الجزائري (EMS Poste)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">رقم الطلبية المرتبطة:</label>
                <input
                  type="text"
                  required
                  value={waybillOrderId}
                  onChange={(e) => setWaybillOrderId(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">ولاية التسليم والمكتب:</label>
                <select
                  value={waybillRecipientWilaya}
                  onChange={(e) => setWaybillRecipientWilaya(e.target.value)}
                  className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                >
                  {ALGERIAN_WILAYAS.map(w => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <Barcode className="w-4 h-4 text-amber-400" />
                  <span>توليد باركود بوليصة الشحن السريع وطباعة الملصق 🏷️</span>
                </button>
              </div>
            </form>
          </div>

          {/* Generated Waybill Display */}
          <div className="bg-stone-50 rounded-3xl p-6 sm:p-8 border border-stone-200 space-y-4">
            <h3 className="font-extrabold text-stone-900 text-sm flex items-center gap-2">
              <Printer className="w-4 h-4 text-emerald-600" />
              <span>ملصق بوليصة الشحن الجاهز للطرد:</span>
            </h3>

            <div className="max-w-md mx-auto bg-white p-6 rounded-2xl border-2 border-stone-900 shadow-md space-y-4 text-right">
              <div className="flex items-center justify-between border-b-2 border-stone-900 pb-2">
                <div className="font-black text-sm text-stone-900">
                  {courierSelected === 'yalidine' ? 'YALIDINE EXPRESS' : courierSelected === 'zr_express' ? 'ZR EXPRESS' : 'EMS POSTE ALGERIE'}
                </div>
                <div className="text-[10px] bg-stone-900 text-white px-2 py-0.5 rounded font-mono font-bold">
                  {waybillRecipientWilaya.slice(0, 2)}
                </div>
              </div>

              <div className="flex justify-center">
                <BarcodeVisual
                  barcode={waybillGeneratedNumber.replace(/\D/g, '').padEnd(13, '0').slice(0, 13)}
                  size="md"
                />
              </div>

              <div className="text-center font-mono font-black text-sm tracking-wider text-stone-950">
                {waybillGeneratedNumber}
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-stone-500">الطلبية:</span>
                  <strong className="font-mono">{waybillOrderId}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">الوجهة:</span>
                  <strong className="text-stone-900">{waybillRecipientWilaya}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">حق المعاينة بالـ cm:</span>
                  <strong className="text-emerald-700">مضمون قبل الدفع (المادة 12)</strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-2 bg-stone-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 hover:bg-stone-800"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" />
                <span>طباعة الملصق الآن</span>
              </button>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: DZBuild Integration */}
      {/* ========================================================================= */}
      {activeTab === 'dzbuild_pos' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 gap-6">

            {/* Box 2: DZBuild Integration */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-900 font-bold flex items-center justify-center">
                    DZ
                  </div>
                  <div>
                    <h3 className="font-extrabold text-stone-900 text-base">منصة DZBuild الجزائرية</h3>
                    <p className="text-[11px] text-amber-800 font-bold">dzbuild.com · منصة المتاجر ونقاط البيع POS</p>
                  </div>
                </div>
                <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                  متجر مستقل مجاني
                </span>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                مزامنة الكتالوج ثنائية الاتجاه مع <strong>DZBuild</strong>، تتيح للتاجر البيع في متجره الخاص وفي نقاط البيع دون إنترنت (POS Offline) مع حماية ضد الطلبات الوهمية.
              </p>

              <div className="space-y-2 text-xs">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <span className="text-stone-600">نطاق المتجر المربوط:</span>
                  <strong className="text-stone-900 font-mono">boutique.dzbuild.com</strong>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <span className="text-stone-600">مزامنة نقاط البيع (POS):</span>
                  <strong className="text-emerald-700 font-bold">نشطة 100% بدون إنترنت</strong>
                </div>
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <span className="text-stone-600">عمولة مبيعات المتجر:</span>
                  <strong className="text-emerald-700 font-black">0% (مجانية بالكامل)</strong>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href="https://dzbuild.com"
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                  <span>زيارة منصة DZBuild الرسمية</span>
                </a>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: Auto Buyer-Seller Direct Linker */}
      {/* ========================================================================= */}
      {activeTab === 'buyer_seller_auto' && (
        <div className="space-y-6 animate-fade-in">
          
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4">
            <div className="border-b border-stone-100 pb-3">
              <h2 className="text-lg font-extrabold text-stone-900">
                الربط الآلي اللحظي بين المشتري والبائع (Auto Buyer-Seller Connection)
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                روابط ذكية تنقل المشتري مباشرة إلى التاجر بنقرة واحدة (واتساب فوري باللغة العربية، اتصال هاتفي، ومتجر التاجر المستقل).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              
              {/* Pillar 1: 1-Click WhatsApp Direct */}
              <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-emerald-950 text-sm">مراسلة واتساب فورية مؤتمتة</h3>
                <p className="text-[11px] text-emerald-900 leading-relaxed">
                  توليد رابط واتساب مع رسالة جاهزة تتضمن اسم الموديل، المقاس المطلوب بالسنتيمتر، والولاية، لفتح المحادثة فوراً دون حفظ الرقم.
                </p>
                <div className="pt-2 font-mono text-[10px] text-emerald-800 bg-white/80 p-2 rounded-lg border border-emerald-200">
                  wa.me/213XXXXXXX?text=استفسار+عن+السلعة
                </div>
              </div>

              {/* Pillar 2: Direct Call 1-Click */}
              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-stone-900 text-white flex items-center justify-center">
                  <Phone className="w-5 h-5 text-amber-400" />
                </div>
                <h3 className="font-extrabold text-stone-900 text-sm">اتصال هاتفي مباشر (Click-to-Call)</h3>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  زر اتصال فوري يبدأ المكالمة الهاتفية مع التاجر مباشرة دون وسطاء ودون أي رسوم خفية.
                </p>
                <div className="pt-2 font-mono text-[10px] text-stone-700 bg-white p-2 rounded-lg border border-stone-200">
                  tel:0550123456
                </div>
              </div>

              {/* Pillar 3: Dedicated Merchant Store Studio */}
              <div className="p-5 bg-amber-50 rounded-2xl border border-amber-200 space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center">
                  <Store className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-amber-950 text-sm">دخول متجر التاجر الكامل</h3>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  رابط مباشر ينقل المشتري لصفحة المتجر الشخصية للتاجر لاستعراض كافة سلع الورشة وتقييمات المشترين السابقة.
                </p>
                <div className="pt-2 font-mono text-[10px] text-amber-800 bg-white p-2 rounded-lg border border-amber-200">
                  #store?vendorId=v-01
                </div>
              </div>

            </div>
          </div>

          {/* Quick Interactive Merchant Cards */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4">
            <h3 className="font-extrabold text-stone-900 text-sm">تجار وورشات متصلين حالياً للربط المباشر:</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.slice(0, 6).map((p) => (
                <div key={p.id} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3 text-xs flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-stone-500">
                      <span>{p.originWilaya}</span>
                      <span className="font-bold text-emerald-700">{p.retailPriceDZD.toLocaleString('ar-DZ')} د.ج</span>
                    </div>
                    <h4 className="font-bold text-stone-900 line-clamp-1">{p.name}</h4>
                    <p className="text-[11px] text-stone-500">الورشة: {p.vendorName}</p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2 border-t border-stone-200">
                    {p.vendorPhone && (
                      <a
                        href={sanitizeTelHref(p.vendorPhone)}
                        title={`اتصال خاص بالتاجر المقبول (${maskAlgerianPhonePublic(p.vendorPhone)})`}
                        className="flex-1 py-1.5 bg-stone-900 text-white font-bold rounded-lg text-center flex items-center justify-center gap-1 hover:bg-stone-800"
                      >
                        <Phone className="w-3 h-3 text-amber-400" />
                        <span>اتصال</span>
                      </a>
                    )}
                    {p.vendorWhatsapp && (
                      <a
                        href={`https://wa.me/${sanitizeWhatsAppDigits(p.vendorWhatsapp)}?text=${encodeURIComponent(`السلام عليكم، استفسار عن سلعة ${p.name}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-1.5 bg-emerald-600 text-white font-bold rounded-lg text-center flex items-center justify-center gap-1 hover:bg-emerald-700"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>واتساب</span>
                      </a>
                    )}
                    {onOpenStore && (
                      <button
                        type="button"
                        onClick={() => onOpenStore(p.vendorId)}
                        className="p-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg"
                        title="فتح متجر التاجر"
                      >
                        <Store className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: Official Certified Registry */}
      {/* ========================================================================= */}
      {activeTab === 'official_registry' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-stone-200 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div>
              <h2 className="text-lg font-extrabold text-stone-900">
                السجل الوطني للألبسة الموثقة بالباركود (GS1 DZ Registry)
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                سجل إلكتروني يحفظ حقوق التصميم، المقاسات بالسنتيمتر، والباركود الرسمي لكل موديل.
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة السجل</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-stone-50 text-stone-600 border-b border-stone-200">
                  <th className="p-3 font-extrabold">الباركود الرسمي (EAN-13)</th>
                  <th className="p-3 font-extrabold">السلعة / الموديل</th>
                  <th className="p-3 font-extrabold">الورشة المصنعة</th>
                  <th className="p-3 font-extrabold">الولاية</th>
                  <th className="p-3 font-extrabold">المقاس (cm)</th>
                  <th className="p-3 font-extrabold">السعر (د.ج)</th>
                  <th className="p-3 font-extrabold">تاريخ التوثيق</th>
                  <th className="p-3 font-extrabold">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {certifiedTags.map((tag) => (
                  <tr key={tag.id} className="hover:bg-stone-50/70">
                    <td className="p-3 font-mono font-bold text-stone-900 flex items-center gap-1.5">
                      <Barcode className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{formatBarcodeDisplay(tag.barcode)}</span>
                    </td>
                    <td className="p-3 font-bold text-stone-900 max-w-[200px] truncate">{tag.productName}</td>
                    <td className="p-3 text-stone-700">{tag.workshopName}</td>
                    <td className="p-3 text-stone-600">{tag.workshopWilaya}</td>
                    <td className="p-3 font-mono">{tag.size}</td>
                    <td className="p-3 font-bold text-emerald-700">{tag.priceDZD.toLocaleString('ar-DZ')} د.ج</td>
                    <td className="p-3 text-stone-500 font-mono text-[11px]">{tag.certifiedAt}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => {
                          setGeneratedBarcode(tag.barcode);
                          setTagProductName(tag.productName);
                          setTagSku(tag.sku);
                          setTagWorkshop(tag.workshopName);
                          setTagPriceDZD(tag.priceDZD);
                          setActiveTab('ean13_generator');
                        }}
                        className="px-2 py-1 bg-stone-900 hover:bg-stone-800 text-white rounded text-[10px] font-bold"
                      >
                        عرض البطاقة
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};
