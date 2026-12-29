import React, { useState } from 'react';
import { 
  Store, 
  Sparkles, 
  Palette, 
  Upload, 
  PlusCircle, 
  Link, 
  CheckCircle2, 
  ShieldCheck, 
  Share2, 
  QrCode, 
  Phone, 
  MessageCircle, 
  MapPin, 
  ArrowRight, 
  Layers, 
  SlidersHorizontal,
  X,
  CreditCard,
  Truck,
  FileCheck,
  Zap,
  Tag,
  Copy,
  Check,
  Building2,
  RefreshCw
} from 'lucide-react';
import { Product, MerchantProfile, SaleType, ClothingCategory } from '../types';
import { ALGERIAN_WILAYAS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { maskAlgerianIdentifier } from '../utils/algerianPrivacy';

interface MerchantPersonalStoreStudioProps {
  isOpen: boolean;
  onClose: () => void;
  vendorId: string;
  onUpdateMerchantProfile?: (updated: MerchantProfile) => void;
  onAddNewProduct?: (product: Product) => void;
  currency?: AllowedCurrency;
}

export const MerchantPersonalStoreStudio: React.FC<MerchantPersonalStoreStudioProps> = ({
  isOpen,
  onClose,
  vendorId,
  onUpdateMerchantProfile,
  onAddNewProduct,
  currency = 'DZD'
}) => {

  // Retrieve existing profile or default
  const baseProfile: MerchantProfile = ALGERIAN_MERCHANT_PROFILES[vendorId] || {
    id: vendorId,
    storeName: 'متجر التاجر المعتمد',
    ownerName: 'التاجر المعتمد',
    phone: '0550 12 34 56',
    whatsappPhone: '213550123456',
    wilaya: '16 - الجزائر العاصمة',
    address: 'الجزائر العاصمة',
    legalType: 'commercial_register',
    legalRegistrationNumber: 'RC-16/00-••••••-A',
    taxNif: '0018••••••••4032',
    bio: 'ورشة ألبسة معتمدة داخل الجزائر تلتزم بأعلى معايير الحرفية ومطابقة القانون 18-05.',
    establishedYear: 2020,
    reputationScore: 98,
    averageRating: 4.9,
    totalReviewsCount: 140,
    completedOrdersCount: 380,
    cmComplianceRate: 99.5,
    verifiedAlgerianLaw: true,
    specialties: ['سراويل جينز', 'بدلات رياضية', 'ملابس جاهزة'],
    themeColor: 'titanium',
    customSlogan: 'أناقة وجودة بأيدي وخبرة جزائرية 100%',
    baridiMobRip: '00799999••••••••5566',
    deliveryCompanies: ['Yalidine Express', 'ZR Express']
  };

  const [activeTab, setActiveTab] = useState<'profile' | 'link_item' | 'share' | 'dzbuild'>('profile');
  const [dzbuildDomain, setDzbuildDomain] = useState(`${vendorId}.dzbuild.com`);
  const [dzbuildConnected, setDzbuildConnected] = useState(true);
  const [dzbuildAutoWaybill, setDzbuildAutoWaybill] = useState(true);
  const [dzbuildCodShield, setDzbuildCodShield] = useState(true);
  const [isSyncingDzbuild, setIsSyncingDzbuild] = useState(false);
  const [syncNotice, setSyncNotice] = useState(false);

  // Profile Customization State
  const [storeName, setStoreName] = useState(baseProfile.storeName);
  const [customSlogan, setCustomSlogan] = useState(baseProfile.customSlogan || 'أناقة وجودة بأيدي وخبرة جزائرية 100%');
  const [bio, setBio] = useState(baseProfile.bio);
  const [wilaya, setWilaya] = useState(baseProfile.wilaya);
  const [address, setAddress] = useState(baseProfile.address);
  const [phone, setPhone] = useState(baseProfile.phone);
  const [whatsappPhone, setWhatsappPhone] = useState(baseProfile.whatsappPhone);
  const [themeColor, setThemeColor] = useState<'titanium' | 'emerald' | 'navy' | 'black' | 'amber'>(baseProfile.themeColor || 'titanium');
  const [baridiMobRip, setBaridiMobRip] = useState(baseProfile.baridiMobRip || '00799999••••••••5566');
  const [specialtiesText, setSpecialtiesText] = useState(baseProfile.specialties.join('، '));
  const [isSavedNotice, setIsSavedNotice] = useState(false);

  // New Item Linking State
  const [itemTitle, setItemTitle] = useState('');
  const [itemCategory, setItemCategory] = useState<ClothingCategory>('men');
  const [itemSaleType, setItemSaleType] = useState<SaleType>('retail');
  const [itemRetailPrice, setItemRetailPrice] = useState<number>(3900);
  const [itemWholesalePrice, setItemWholesalePrice] = useState<number>(2400);
  const [itemWholesalePack, setItemWholesalePack] = useState<number>(10);
  const [itemFabric, setItemFabric] = useState('دينيم 98% قطن + 2% سباندكس مطاطي');
  const [itemGsmDensity, setItemGsmDensity] = useState('350 GSM');
  const [itemSizes, setItemSizes] = useState('30, 32, 34, 36, 38, 40');
  const [itemColors, setItemColors] = useState('أزرق كلاسيك، أسود، كحلي');
  const [itemDescription, setItemDescription] = useState('قطعة عصرية مريحة متقنة الخياطة ومطابقة لجدول السنتيمتر cm.');
  const [isItemLinkedSuccess, setIsItemLinkedSuccess] = useState(false);

  // Share link state
  const [copiedLink, setCopiedLink] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: MerchantProfile = {
      ...baseProfile,
      storeName,
      customSlogan,
      bio,
      wilaya,
      address,
      phone,
      whatsappPhone,
      themeColor,
      baridiMobRip,
      specialties: specialtiesText.split('،').map(s => s.trim()).filter(Boolean)
    };

    if (onUpdateMerchantProfile) {
      onUpdateMerchantProfile(updated);
    }
    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 3000);
  };

  const handleLinkProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemTitle.trim()) return;

    const newProd: Product = {
      id: `prod-linked-${Date.now()}`,
      name: itemTitle.trim(),
      category: itemCategory,
      categoryLabel: itemCategory === 'men' ? 'ملابس رجالية' : itemCategory === 'women' ? 'ملابس نسائية' : 'ملابس أطفال',
      saleType: itemSaleType,
      retailPriceDZD: itemRetailPrice,
      wholesalePriceDZD: itemSaleType === 'wholesale' ? itemWholesalePrice * itemWholesalePack : undefined,
      wholesaleMinPack: itemSaleType === 'wholesale' ? itemWholesalePack : undefined,
      packDescription: itemSaleType === 'wholesale' ? `سيريا جملة مغلقة تحتوي ${itemWholesalePack} قطع مقاسات مشكلة` : undefined,
      commissionRate: itemSaleType === 'wholesale' ? 0.015 : 0.03, // 1.5% wholesale or 3% retail
      fabric: `${itemFabric} (${itemGsmDensity})`,
      originWilaya: wilaya,
      originDistrict: address,
      vendorName: storeName,
      vendorId: vendorId,
      vendorPhone: phone,
      vendorWhatsapp: whatsappPhone,
      stock: 40,
      sizes: itemSizes.split(',').map(s => s.trim()).filter(Boolean),
      colors: itemColors.split('،').map(c => c.trim()).filter(Boolean),
      image: itemCategory === 'men' 
        ? '/src/assets/images/fashion_men_collection_1792944779026.jpg' 
        : itemCategory === 'women' 
        ? '/src/assets/images/fashion_women_collection_1792944780234.jpg' 
        : '/src/assets/images/fashion_kids_collection_1792944778976.jpg',
      description: itemDescription,
      isArtisanalLuxury: false,
      cmDimensionsGuide: {
        chestCm: 'مقاسات مضبوطة بالسنتيمتر cm',
        waistCm: 'مطابقة للمعايير الوطنية',
        lengthCm: 'معايرة قياسية'
      },
      law1805Compliant: true
    };

    if (onAddNewProduct) {
      onAddNewProduct(newProd);
    }

    setIsItemLinkedSuccess(true);
    setItemTitle('');
    setTimeout(() => setIsItemLinkedSuccess(false), 4000);
  };

  const shareableUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}?vendor=${vendorId}` 
    : `https://souq-el-anaqa.dz/store/${vendorId}`;

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareableUrl);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fade-in text-right">
      <div className="bg-stone-900 border border-stone-800 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 sm:p-6 bg-linear-to-r from-stone-900 via-stone-800 to-amber-950 border-b border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg font-black text-xl">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white">
                  استوديو إنشاء الصفحة الشخصية ونشر السلع العصرية
                </h2>
                <span className="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-full font-bold">
                  أطر تليق بالعصرنة
                </span>
              </div>
              <p className="text-xs text-stone-300">
                خصص واجهتك التجارية، اربط سلعك مباشرة، وشارك رابط متجرك الموثق لزبائنك في 58 ولاية
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-stone-800 text-stone-300 hover:text-white flex items-center justify-center hover:bg-stone-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Studio Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 sm:px-6 pt-3 bg-stone-900 border-b border-stone-800 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'profile'
                ? 'border-amber-400 text-amber-400 font-black'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>1. تصميم وهوية الصفحة الشخصية</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('link_item')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'link_item'
                ? 'border-amber-400 text-amber-400 font-black'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>2. ربط سلعة جديدة بأطر عصرية</span>
            <span className="text-[9px] bg-amber-400 text-stone-950 px-1.5 py-0.2 rounded-full font-black">
              جديد
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('share')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'share'
                ? 'border-amber-400 text-amber-400 font-black'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>3. رابط المتجر العصري و BaridiMob</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dzbuild')}
            className={`pb-3 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 shrink-0 ${
              activeTab === 'dzbuild'
                ? 'border-amber-400 text-amber-400 font-black'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>4. ربط وتكامل DZBuild المرخص 🇩🇿</span>
            <span className="text-[9px] bg-emerald-400 text-stone-950 px-1.5 py-0.2 rounded-full font-black">
              نشط
            </span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* TAB 1: Profile Customization */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              
              {/* Theme Preset Selector */}
              <div className="bg-stone-800/60 p-4 rounded-2xl border border-stone-700/80 space-y-3">
                <span className="font-extrabold text-white text-xs block flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-amber-400" />
                  <span>السمة اللونية لصفحتك الشخصية (Modern Palette Theme):</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { id: 'titanium', name: 'تيتانيوم أسود فاخر', bg: 'bg-stone-800 border-amber-400' },
                    { id: 'emerald', name: 'زمردي ملكي جزائري', bg: 'bg-emerald-950 border-emerald-500' },
                    { id: 'navy', name: 'كحلي نسيجي عميق', bg: 'bg-slate-900 border-blue-400' },
                    { id: 'amber', name: 'ذهبي كلاسيكي وهران', bg: 'bg-amber-950 border-amber-400' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeColor(t.id as any)}
                      className={`p-2.5 rounded-xl border text-right transition-all flex flex-col justify-between h-18 ${
                        themeColor === t.id
                          ? `${t.bg} border-2 text-white font-black shadow-md`
                          : 'bg-stone-900/60 border-stone-700 text-stone-300 hover:border-stone-500'
                      }`}
                    >
                      <span className="text-[11px]">{t.name}</span>
                      <span className="text-[10px] text-stone-400">
                        {themeColor === t.id ? '✓ مفعّل' : 'اختيار'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Basic Brand Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">اسم المتجر أو الورشة (Store Title):</label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">الشعار اللفظي العصري (Brand Slogan):</label>
                  <input
                    type="text"
                    value={customSlogan}
                    onChange={(e) => setCustomSlogan(e.target.value)}
                    placeholder="مثال: رواد صناعة الدينيم وسراويل الجينز المريحة"
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-stone-300">النبذة التعريفية عن خبرة الورشة والتفصيل (Bio):</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                />
              </div>

              {/* Specialization tags */}
              <div className="space-y-1.5">
                <label className="font-bold text-stone-300">تخصصات الألبسة الدقيقة (افصل بينها بفواصل):</label>
                <input
                  type="text"
                  value={specialtiesText}
                  onChange={(e) => setSpecialtiesText(e.target.value)}
                  placeholder="سراويل جينز كلاسيك، بدلات رياضية، هوديز قطن، تفصيل حسب الطلب..."
                  className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                />
                <span className="text-[10px] text-stone-400 block">
                  تساعد هذه التخصصات نظام "مرشد الأناقة الذكي" على توجيه المشترين إليك مباشرة عند بحثهم عن هذا الصنف.
                </span>
              </div>

              {/* Location & Contacts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">الولاية:</label>
                  <select
                    value={wilaya}
                    onChange={(e) => setWilaya(e.target.value)}
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  >
                    {ALGERIAN_WILAYAS.map(w => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">عنوان مقر الورشة / المستودع:</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">رقم الهاتف للاتصال المباشر:</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">رقم الواتساب للتنسيق مع المشترين:</label>
                  <input
                    type="text"
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>
              </div>

              {/* BaridiMob Details */}
              <div className="bg-stone-800/40 p-4 rounded-2xl border border-stone-700 space-y-2">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span>ربط حساب بريدي موب BaridiMob المباشر:</span>
                </span>
                <input
                  type="text"
                  value={baridiMobRip}
                  onChange={(e) => setBaridiMobRip(e.target.value)}
                  placeholder="0079999900XXXXXXXXXX"
                  className="w-full bg-stone-900 text-emerald-400 font-mono font-bold rounded-xl p-2.5 border border-stone-700 focus:border-emerald-400 text-xs tracking-wider"
                />
                <span className="text-[10px] text-stone-400 block">
                  سيظهر للمشتري رمز الاستجابة السريعة QR code المباشر لنسخ رقم الحساب والدفع دون وسيط.
                </span>
              </div>

              {/* Submit */}
              <div className="flex items-center justify-between pt-3 border-t border-stone-800">
                {isSavedNotice ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تم حفظ وتحديث صفحتك الشخصية بنجاح!</span>
                  </span>
                ) : (
                  <span className="text-stone-400 text-[11px]">
                    التحديث ينعكس مباشرة على صفحة المتجر ورابط المشاركة
                  </span>
                )}

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl shadow-md transition-colors flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>حفظ هوية المتجر العصرية</span>
                </button>
              </div>

            </form>
          )}

          {/* TAB 2: Link New Item in Modern Frameworks */}
          {activeTab === 'link_item' && (
            <form onSubmit={handleLinkProduct} className="space-y-5">
              
              <div className="bg-linear-to-r from-amber-500/10 via-amber-400/5 to-transparent p-4 rounded-2xl border border-amber-400/30">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span className="font-extrabold text-white text-xs">
                    استوديو ربط السلع بالأطر العلمية والعصرية (Modern Apparel Linking):
                  </span>
                </div>
                <p className="text-[11px] text-stone-300 mt-1">
                  اربط سروال جينز، بدلة رياضية، فستان أو أي سلعة ملابس بصفحتك الشخصية. سيتم نشرها فوراً في الكتالوج العام مع إتاحة المعاينة بالسنتيمتر cm وكثافة النسيج GSM.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">اسم السلعة المعروضة:</label>
                  <input
                    type="text"
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    placeholder="مثال: سروال جينز كاجوال سليم فيت دينيم وهران"
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">فئة الألبسة:</label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value as any)}
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  >
                    <option value="men">ألبسة رجالية (سراويل جينز، بدلات رياضية، سترات)</option>
                    <option value="women">ألبسة نسائية (عبايات، فساتين، بدلات)</option>
                    <option value="kids">ألبسة أطفال وأولاد</option>
                  </select>
                </div>
              </div>

              {/* Pricing & Sale Type */}
              <div className="bg-stone-800/50 p-4 rounded-2xl border border-stone-700 space-y-3">
                <div className="flex items-center gap-4">
                  <span className="font-bold text-white">طريقة البيع:</span>
                  <label className="flex items-center gap-1.5 cursor-pointer text-stone-200">
                    <input
                      type="radio"
                      name="saleType"
                      checked={itemSaleType === 'retail'}
                      onChange={() => setItemSaleType('retail')}
                      className="accent-amber-400"
                    />
                    <span>تجزئة بالقطعة (عمولة 3% فقط)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-stone-200">
                    <input
                      type="radio"
                      name="saleType"
                      checked={itemSaleType === 'wholesale'}
                      onChange={() => setItemSaleType('wholesale')}
                      className="accent-amber-400"
                    />
                    <span>جملة بالسيريا والكرتون (أقل عمولة: 1.5% فقط)</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-stone-300 font-medium">سعر البيع بالتجزئة (دج):</label>
                    <input
                      type="number"
                      value={itemRetailPrice}
                      onChange={(e) => setItemRetailPrice(Number(e.target.value))}
                      className="w-full bg-stone-900 text-amber-400 font-bold rounded-xl p-2 border border-stone-700 text-xs"
                    />
                  </div>

                  {itemSaleType === 'wholesale' && (
                    <>
                      <div className="space-y-1">
                        <label className="text-stone-300 font-medium">سعر القطعة جملة (دج):</label>
                        <input
                          type="number"
                          value={itemWholesalePrice}
                          onChange={(e) => setItemWholesalePrice(Number(e.target.value))}
                          className="w-full bg-stone-900 text-emerald-400 font-bold rounded-xl p-2 border border-stone-700 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-stone-300 font-medium">حجم السيريا الأدنى (قطع):</label>
                        <input
                          type="number"
                          value={itemWholesalePack}
                          onChange={(e) => setItemWholesalePack(Number(e.target.value))}
                          className="w-full bg-stone-900 text-white rounded-xl p-2 border border-stone-700 text-xs"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Scientific Fabric & GSM Parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">تركيبة القماش والخامة:</label>
                  <input
                    type="text"
                    value={itemFabric}
                    onChange={(e) => setItemFabric(e.target.value)}
                    placeholder="مثال: قطن مصوف 100%، أو دينيم معالج 98% قطن"
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">كثافة النسيج GSM (جرام/م²):</label>
                  <input
                    type="text"
                    value={itemGsmDensity}
                    onChange={(e) => setItemGsmDensity(e.target.value)}
                    placeholder="مثال: 320 GSM للبدلات، 380 GSM للجينز"
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">المقاسات المتوفرة:</label>
                  <input
                    type="text"
                    value={itemSizes}
                    onChange={(e) => setItemSizes(e.target.value)}
                    placeholder="30, 32, 34, 36 أو S, M, L, XL"
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-300">الألوان المتاحة:</label>
                  <input
                    type="text"
                    value={itemColors}
                    onChange={(e) => setItemColors(e.target.value)}
                    placeholder="أزرق، أسود، رمادي، زيتي"
                    className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-stone-300">الوصف التجاري وضمان القياس بالسنتيمتر cm:</label>
                <textarea
                  rows={2}
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full bg-stone-800 text-white rounded-xl p-2.5 border border-stone-700 focus:border-amber-400 text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-800">
                {isItemLinkedSuccess ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تم ربط السلعة بصفحتك ونشرها فوراً في الكتالوج العام! 🚀</span>
                  </span>
                ) : (
                  <span className="text-stone-400 text-[11px]">
                    السلعة ستظهر في صفحتك الشخصية وفي نتائج "مرشد التخصص"
                  </span>
                )}

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl shadow-md transition-colors flex items-center gap-2"
                >
                  <Link className="w-4 h-4" />
                  <span>ربط السلعة بصفحتي الشخصية 🚀</span>
                </button>
              </div>

            </form>
          )}

          {/* TAB 3: Shareable Modern Link & QR */}
          {activeTab === 'share' && (
            <div className="space-y-5">
              <div className="bg-stone-800/60 p-5 rounded-2xl border border-stone-700 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-amber-400" />
                    <span className="font-black text-white text-sm">
                      رابط صفحتك الشخصية الموثقة للمشاركة:
                    </span>
                  </div>
                  <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-700 px-2 py-0.5 rounded-full font-bold">
                    معتمد رسمياً
                  </span>
                </div>

                <div className="flex items-center gap-2 bg-stone-900 p-2.5 rounded-xl border border-stone-700 font-mono text-xs text-amber-300 truncate">
                  <span className="truncate flex-1 select-all">{shareableUrl}</span>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold rounded-lg text-xs shrink-0 flex items-center gap-1 transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>تم النسخ!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ الرابط</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`تفضل بزيارة صفحتنا الرسمية للألبسة وسراويل الجينز والبدلات الرياضية على الأناقة: ${shareableUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>مشاركة عبر واتساب للمشترين والمحلات</span>
                  </a>

                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareableUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>نشر في مجموعات الفيسبوك</span>
                  </a>
                </div>
              </div>

              {/* BaridiMob QR Code Mockup */}
              <div className="bg-stone-800/40 p-4 rounded-2xl border border-stone-700 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-28 h-28 bg-white p-2 rounded-xl shrink-0 flex items-center justify-center border-2 border-stone-700 shadow-md">
                  <div className="w-full h-full bg-stone-950 p-2 rounded flex flex-col items-center justify-center text-center">
                    <QrCode className="w-12 h-12 text-white" />
                    <span className="text-[8px] font-mono text-amber-400 mt-1 font-bold">BARIDIMOB</span>
                  </div>
                </div>

                <div className="space-y-1 text-right">
                  <h4 className="font-extrabold text-white text-xs">
                    دفع فوري عبر تطبيق بريدي موب BaridiMob:
                  </h4>
                  <p className="text-stone-300 text-[11px] leading-relaxed">
                    يستطيع المشتري مسح الكود أو تحويل عربون الشحن مباشرة إلى حسابك رقم:
                    <strong className="text-emerald-400 font-mono block mt-0.5">{baridiMobRip.includes('•') ? baridiMobRip : maskAlgerianIdentifier(baridiMobRip, 8, 4)}</strong>
                  </p>
                  <span className="inline-block text-[10px] text-stone-400 bg-stone-900 px-2 py-0.5 rounded-md border border-stone-700">
                    صفر عمولات وسيط • حفظ حقوق الطرفين وفق القانون 18-05
                  </span>
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: DZBuild Licensed E-Commerce Integration */}
          {activeTab === 'dzbuild' && (
            <div className="space-y-5">
              <div className="bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-transparent p-4 rounded-2xl border border-amber-400/30 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center shrink-0 shadow-xs font-black">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-white text-xs">
                      الربط مع منصة DZBuild الجزائرية المرخصة (dzbuild.com)
                    </h4>
                    <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-600 px-2 py-0.5 rounded-full font-bold">
                      0% عمولة مبيعات
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-300 leading-relaxed">
                    منصة التجارة الإلكترونية الجزائرية المتخصصة في الدفع عند الاستلام (COD) والربط المباشر مع شركات التوصيل (Yalidine و ZR Express) وبرنامج نقاط البيع بالمحلات (DZBuild POS).
                  </p>
                </div>
              </div>

              {/* Store Domain & Connection */}
              <div className="bg-stone-800/60 p-4 rounded-2xl border border-stone-700 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-stone-300">نطاق متجرك على منصة DZBuild:</label>
                    <input
                      type="text"
                      value={dzbuildDomain}
                      onChange={(e) => setDzbuildDomain(e.target.value)}
                      placeholder="store-name.dzbuild.com"
                      className="w-full bg-stone-900 text-amber-400 font-mono text-xs rounded-xl p-2.5 border border-stone-700"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-stone-300">حالة الربط والترخيص:</label>
                    <div className="p-2.5 bg-stone-900 rounded-xl border border-stone-700 flex items-center justify-between">
                      <span className="text-emerald-400 font-bold flex items-center gap-1.5 text-xs">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span>متصل بنجاح ومفعل تجارياً 🇩🇿</span>
                      </span>
                      <span className="text-[10px] bg-stone-800 text-stone-300 px-2 py-0.5 rounded-md font-mono">
                        v2.4 API
                      </span>
                    </div>
                  </div>
                </div>

                {/* Automation Toggles */}
                <div className="space-y-2.5 pt-2 border-t border-stone-700/80">
                  <label className="flex items-center justify-between p-3 rounded-xl bg-stone-900/80 hover:bg-stone-900 border border-stone-700/80 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="font-bold text-white block">توليد بوليصة الشحن آلياً مع ياليدين / ZR Express</span>
                      <span className="text-[11px] text-stone-400 block">إرسال أرقام التتبع والبيانات فور تأكيد المشتري</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={dzbuildAutoWaybill}
                      onChange={(e) => setDzbuildAutoWaybill(e.target.checked)}
                      className="w-4 h-4 text-amber-400 rounded accent-amber-400"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-stone-900/80 hover:bg-stone-900 border border-stone-700/80 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="font-bold text-white block">نظام كشف الطلبات الوهمية (Anti-Fraud COD Shield)</span>
                      <span className="text-[11px] text-stone-400 block">تصفية أرقام الهواتف غير الجادة لتفادي تكاليف الراجعات</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={dzbuildCodShield}
                      onChange={(e) => setDzbuildCodShield(e.target.checked)}
                      className="w-4 h-4 text-amber-400 rounded accent-amber-400"
                    />
                  </label>
                </div>
              </div>

              {/* Sync Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-stone-800">
                {syncNotice ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تمت المزامنة اللحظية مع متجرك على DZBuild بنجاح! ⚡</span>
                  </span>
                ) : (
                  <span className="text-stone-400 text-[11px]">
                    المزامنة تشمل الأسعار، المقاسات بالسنتيمتر، والكميات المتاحة
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsSyncingDzbuild(true);
                    setTimeout(() => {
                      setIsSyncingDzbuild(false);
                      setSyncNotice(true);
                      setTimeout(() => setSyncNotice(false), 3000);
                    }, 1000);
                  }}
                  disabled={isSyncingDzbuild}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl shadow-xs transition-colors flex items-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncingDzbuild ? 'animate-spin' : ''}`} />
                  <span>مزامنة المخزون مع DZBuild الآن ⚡</span>
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
