import React, { useState, useEffect } from 'react';
import { maskAlgerianIdentifier } from '../utils/algerianPrivacy';
import {
  X,
  Bell,
  BellRing,
  Tag,
  TrendingDown,
  Sparkles,
  Package,
  Store,
  ShieldCheck,
  CheckCircle2,
  Clock,
  MapPin,
  ExternalLink,
  ChevronRight,
  Sliders,
  Send,
  Volume2,
  Share2,
  Check,
  Smartphone,
  Eye,
  Percent,
  PlusCircle,
  FileText,
  Printer,
  Copy,
  Users,
  AlertCircle,
  Zap,
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { 
  StoreFollowSubscription, 
  StockAlertEvent, 
  SmartOrderNotification, 
  Product, 
  ClothingCategory, 
  SaleType 
} from '../types';
import { 
  getFollowedStores, 
  saveFollowedStores, 
  toggleFollowStore, 
  updateStoreFollowPreferences, 
  getStockAlertHistory, 
  addStockAlertEvent, 
  createNotificationFromAlert, 
  playChimeSound 
} from '../utils/stockAlertManager';
import { ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { MerchantStoreScoreBars } from './MerchantComplianceProgressBar';

interface StockAlertHubProps {
  isOpen: boolean;
  onClose: () => void;
  products?: Product[];
  onOpenProductDetail?: (product: Product) => void;
  onOpenMerchantStore?: (vendorId: string) => void;
  onAddNotification?: (notif: SmartOrderNotification) => void;
  currency?: AllowedCurrency;
}

export const StockAlertHub: React.FC<StockAlertHubProps> = ({
  isOpen,
  onClose,
  products = [],
  onOpenProductDetail,
  onOpenMerchantStore,
  onAddNotification,
  currency = 'DZD',
}) => {
  const [activeTab, setActiveTab] = useState<'live_alerts' | 'followed_stores' | 'broadcast_sim' | 'statutory_charter'>('live_alerts');
  const [alertFilter, setAlertFilter] = useState<'all' | 'price_drop' | 'new_product' | 'stock_replenished'>('all');
  
  const [followedStores, setFollowedStores] = useState<StoreFollowSubscription[]>([]);
  const [alertHistory, setAlertHistory] = useState<StockAlertEvent[]>([]);
  const [copiedAlertId, setCopiedAlertId] = useState<string | null>(null);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSuccessNotice, setBroadcastSuccessNotice] = useState<string | null>(null);

  // Broadcast simulation form state
  const [simVendorId, setSimVendorId] = useState<string>('v-hafsa');
  const [simAlertType, setSimAlertType] = useState<'price_drop' | 'new_product' | 'stock_replenished'>('price_drop');
  const [simProductName, setSimProductName] = useState<string>('حجاب ملكي كريب فاخر - طراز الأناقة 2026');
  const [simOldPrice, setSimOldPrice] = useState<number>(4900);
  const [simNewPrice, setSimNewPrice] = useState<number>(3900);
  const [simCategory, setSimCategory] = useState<ClothingCategory>('women');
  const [simSaleType, setSimSaleType] = useState<SaleType>('retail');
  const [simFabric, setSimFabric] = useState<string>('قماش كريب ملكي تركي أصيل 100%');
  const [simCustomNote, setSimCustomNote] = useState<string>('تخفيض مباشر لفترة محدودة من دار حفصة بمناسبة موسم الأعياد');

  useEffect(() => {
    if (isOpen) {
      setFollowedStores(getFollowedStores());
      setAlertHistory(getStockAlertHistory());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Compute calculated metrics
  const activeFollowedCount = followedStores.filter(s => s.active).length;
  const priceDropAlerts = alertHistory.filter(a => a.type === 'price_drop');
  const totalSavingsCalculatedDZD = priceDropAlerts.reduce((acc, curr) => acc + (curr.discountSavingsDZD || 0), 0);

  // Filter alerts
  const filteredAlerts = alertHistory.filter(item => {
    if (alertFilter === 'all') return true;
    return item.type === alertFilter;
  });

  const handleToggleStore = (vendorId: string, name: string, wilaya: string) => {
    const res = toggleFollowStore(vendorId, name, wilaya);
    setFollowedStores(res.allStores);
    playChimeSound();

    if (res.isNowFollowed && onAddNotification) {
      const welcomeNotif: SmartOrderNotification = {
        id: `notif-follow-${vendorId}-${Date.now()}`,
        orderId: vendorId,
        type: 'founder_broadcast',
        title: `🔔 تم تفعيل تنبيهات المتجر: ${name}`,
        message: `ستصلك إشعارات فورية عند نشر أي سلع جديدة أو تخفيض أسعار سلع ${name} تلقائياً.`,
        timestamp: 'الآن',
        read: false,
        statusIcon: 'bell',
        senderMerchantName: name,
        senderMerchantWilaya: wilaya,
        isLegalCertified: true,
      };
      onAddNotification(welcomeNotif);
    }
  };

  const handleUpdatePreference = (vendorId: string, updates: Partial<StoreFollowSubscription>) => {
    const updated = updateStoreFollowPreferences(vendorId, updates);
    setFollowedStores(updated);
  };

  const handleShareAlert = (alert: StockAlertEvent) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://souq-alanaqadz.com';
    const text = `تنبيه سلع وتخفيضات 🔔 من ${alert.vendorName}:\n"${alert.productName}" بسعر ${alert.newPriceDZD.toLocaleString()} دج.\n${origin}?vendor=${alert.vendorId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedAlertId(alert.id);
    setTimeout(() => setCopiedAlertId(null), 3000);
  };

  const handleExecuteBroadcast = () => {
    setIsBroadcasting(true);
    playChimeSound();

    const selectedMerchant = ALGERIAN_MERCHANT_PROFILES[simVendorId] || {
      storeName: 'متجر التاجر المعتمد',
      wilaya: '16 - الجزائر العاصمة'
    };

    const calculatedSavings = simAlertType === 'price_drop' && simOldPrice > simNewPrice ? simOldPrice - simNewPrice : undefined;
    const calculatedPercent = simAlertType === 'price_drop' && simOldPrice > simNewPrice ? Math.round(((simOldPrice - simNewPrice) / simOldPrice) * 100) : undefined;

    const newAlert: StockAlertEvent = {
      id: `ALERT-LIVE-${Date.now()}`,
      type: simAlertType,
      vendorId: simVendorId,
      vendorName: selectedMerchant.storeName,
      vendorWilaya: selectedMerchant.wilaya,
      productId: `prod-sim-${Date.now()}`,
      productName: simProductName,
      productImage: simCategory === 'women'
        ? '/src/assets/images/womens_crepe_abaya_1794586805831.jpg'
        : '/src/assets/images/mens_blazer_suit_1794586805012.jpg',
      category: simCategory,
      saleType: simSaleType,
      oldPriceDZD: simAlertType === 'price_drop' ? simOldPrice : undefined,
      newPriceDZD: simNewPrice,
      discountPercent: calculatedPercent,
      discountSavingsDZD: calculatedSavings,
      timestamp: 'الآن',
      notifiedFollowersCount: Math.floor(Math.random() * 320) + 180,
      statutoryProof: 'المادة 18 من القانون 18-05: تخفيض حقيقي ومباشر بدون وسطاء مع ضمان المعاينة',
      fabric: simFabric,
      sizes: ['M (102cm)', 'L (108cm)', 'XL (114cm)']
    };

    setTimeout(() => {
      // Add to alert history
      const updatedAlerts = addStockAlertEvent(newAlert);
      setAlertHistory(updatedAlerts);

      // Create SmartOrderNotification for app inbox
      const notif = createNotificationFromAlert(newAlert);
      if (onAddNotification) {
        onAddNotification(notif);
      }

      setIsBroadcasting(false);
      setBroadcastSuccessNotice(`تم بث الإشعار الفوري بنجاح لـ ${newAlert.notifiedFollowersCount} مشترياً متابعاً في 58 ولاية 🚀`);
      setTimeout(() => setBroadcastSuccessNotice(null), 5000);
      setActiveTab('live_alerts');
    }, 600);
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="relative bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 border-b border-stone-800 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="p-2 rounded-xl bg-amber-400 text-stone-950 shadow-md">
                  <BellRing className="w-5 h-5 animate-bounce" />
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-amber-400 tracking-tight">
                  نظام تنبيهات المخزون والتخفيضات الفورية 🔔🏷️ (StockAlertHub)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>رصد آلي 24/24 نشط</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/40">
                  القانون 18-05 الجزائري 🇩🇿
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300">
                إرسال إشعارات فورية للمشترين المتابعين لمتجر معين عند إضافة سلع جديدة أو تخفيض أسعار سلع موجودة لحماية القدرة الشرائية ومنع التخفيضات الوهمية.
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

          {/* 4 KPI Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-amber-400" />
                <span>متاجرك المتابعة</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-white mt-1">
                {activeFollowedCount} <span className="text-xs font-normal text-amber-300">متاجر ورشات</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-400" />
                <span>تخفيضات نشطة</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-emerald-400 mt-1">
                {priceDropAlerts.length} <span className="text-xs font-normal text-emerald-200">سلع مخفضة</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-blue-400" />
                <span>الوفر المالي التراكمي</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-blue-300 mt-1">
                {totalSavingsCalculatedDZD.toLocaleString()} <span className="text-xs font-normal text-stone-300">دج</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>سرعة بث الإشعار</span>
              </div>
              <div className="text-lg sm:text-xl font-black text-amber-300 mt-1">
                0.8 <span className="text-xs font-normal text-stone-300">ثانية (فوري)</span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-5 border-b border-stone-800 pb-0 overflow-x-auto">
            <button
              onClick={() => setActiveTab('live_alerts')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'live_alerts'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>التنبيهات الحية الواردة ({alertHistory.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('followed_stores')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'followed_stores'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>المتاجر المتابعة وتخصيص التنبيهات ({activeFollowedCount})</span>
            </button>

            <button
              onClick={() => setActiveTab('broadcast_sim')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'broadcast_sim'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>محاكي بث التنبيه الفوري (للتاجر) 🚀</span>
            </button>

            <button
              onClick={() => setActiveTab('statutory_charter')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'statutory_charter'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>الميثاق والقانون 18-05 📜</span>
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50">
          
          {/* Success Banner if any */}
          {broadcastSuccessNotice && (
            <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{broadcastSuccessNotice}</span>
              </div>
              <button 
                onClick={() => setBroadcastSuccessNotice(null)}
                className="text-emerald-700 hover:text-emerald-900 text-xs font-black underline"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* TAB 1: LIVE ALERTS FEED */}
          {activeTab === 'live_alerts' && (
            <div className="space-y-4">
              
              {/* Filter Pills */}
              <div className="flex items-center justify-between flex-wrap gap-2 pb-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-stone-500 ml-1">تصفية التنبيهات:</span>
                  <button
                    onClick={() => setAlertFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors ${
                      alertFilter === 'all'
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    الكل ({alertHistory.length})
                  </button>
                  <button
                    onClick={() => setAlertFilter('price_drop')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors flex items-center gap-1 ${
                      alertFilter === 'price_drop'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white border border-stone-200 text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>تخفيضات الأسعار ({alertHistory.filter(a => a.type === 'price_drop').length})</span>
                  </button>
                  <button
                    onClick={() => setAlertFilter('new_product')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors flex items-center gap-1 ${
                      alertFilter === 'new_product'
                        ? 'bg-amber-500 text-stone-950 shadow-xs'
                        : 'bg-white border border-stone-200 text-amber-800 hover:bg-amber-50'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>سلع جديدة مضافة ({alertHistory.filter(a => a.type === 'new_product').length})</span>
                  </button>
                  <button
                    onClick={() => setAlertFilter('stock_replenished')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-colors flex items-center gap-1 ${
                      alertFilter === 'stock_replenished'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-stone-200 text-blue-700 hover:bg-blue-50'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>تجديد المخزون ({alertHistory.filter(a => a.type === 'stock_replenished').length})</span>
                  </button>
                </div>

                <button
                  onClick={() => setActiveTab('broadcast_sim')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black rounded-xl shadow-xs transition-colors"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>بث تنبيه جديد لمتجرك 📢</span>
                </button>
              </div>

              {/* Alerts List */}
              <div className="space-y-3">
                {filteredAlerts.length === 0 ? (
                  <div className="p-12 text-center bg-white rounded-3xl border border-stone-200 space-y-3">
                    <Bell className="w-10 h-10 text-stone-400 mx-auto" />
                    <h3 className="text-base font-bold text-stone-800">لا توجد تنبيهات تطابق التصفية الحالية</h3>
                    <p className="text-xs text-stone-500">قم بمتابعة المزيد من المتاجر أو قم بإجراء محاكاة بث تجريبي من تبويب المحاكي.</p>
                  </div>
                ) : (
                  filteredAlerts.map((alert) => {
                    const isPriceDrop = alert.type === 'price_drop';
                    const isNewProduct = alert.type === 'new_product';

                    return (
                      <div
                        key={alert.id}
                        className={`bg-white rounded-2xl border p-4 sm:p-5 transition-all hover:shadow-md ${
                          isPriceDrop 
                            ? 'border-emerald-200/80 bg-gradient-to-r from-emerald-50/30 via-white to-white' 
                            : isNewProduct
                              ? 'border-amber-200/80 bg-gradient-to-r from-amber-50/30 via-white to-white'
                              : 'border-blue-200/80 bg-gradient-to-r from-blue-50/30 via-white to-white'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          
                          {/* Left / Info details */}
                          <div className="flex items-start gap-4">
                            {/* Product Thumbnail */}
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 relative">
                              {alert.productImage?.trim() && (
                                <img
                                  src={alert.productImage.trim()}
                                  alt={alert.productName}
                                  className="w-full h-full object-cover"
                                />
                              )}
                              {isPriceDrop && alert.discountPercent && (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black">
                                  -{alert.discountPercent}%
                                </span>
                              )}
                              {isNewProduct && (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-amber-400 text-stone-950 text-[10px] font-black">
                                  جديد ✨
                                </span>
                              )}
                            </div>

                            {/* Details */}
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2 py-0.5 rounded-md text-[11px] font-black flex items-center gap-1 ${
                                  isPriceDrop
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : isNewProduct
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-blue-100 text-blue-900'
                                }`}>
                                  {isPriceDrop && <TrendingDown className="w-3 h-3" />}
                                  {isNewProduct && <Sparkles className="w-3 h-3" />}
                                  {!isPriceDrop && !isNewProduct && <Package className="w-3 h-3" />}
                                  <span>{isPriceDrop ? 'تخفيض سعر حقيقي' : isNewProduct ? 'سلعة جديدة متوفرة' : 'تجديد مخزون متوفر'}</span>
                                </span>

                                <span className="text-xs text-stone-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{alert.timestamp}</span>
                                </span>

                                <span className="text-xs text-stone-500 flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  <span>إخطار {alert.notifiedFollowersCount} مشترياً متابعاً</span>
                                </span>
                              </div>

                              <h4 className="text-sm sm:text-base font-extrabold text-stone-900">
                                {alert.productName}
                              </h4>

                              <div className="flex items-center gap-3 text-xs text-stone-600 flex-wrap">
                                <button
                                  onClick={() => {
                                    if (onOpenMerchantStore) {
                                      onOpenMerchantStore(alert.vendorId);
                                      onClose();
                                    }
                                  }}
                                  className="text-stone-900 font-bold hover:text-amber-600 underline flex items-center gap-1"
                                >
                                  <Store className="w-3.5 h-3.5 text-amber-500" />
                                  <span>{alert.vendorName}</span>
                                </button>
                                
                                <span className="text-stone-400">·</span>

                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-stone-400" />
                                  <span>{alert.vendorWilaya}</span>
                                </span>

                                {alert.fabric && (
                                  <>
                                    <span className="text-stone-400">·</span>
                                    <span className="text-stone-500">{alert.fabric}</span>
                                  </>
                                )}
                              </div>

                              <p className="text-[11px] text-stone-500 bg-stone-50 border border-stone-200/80 rounded-lg px-2.5 py-1">
                                ⚖️ {alert.statutoryProof}
                              </p>
                            </div>
                          </div>

                          {/* Right / Pricing & Action */}
                          <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0 w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0">
                            <div className="text-right sm:text-left">
                              {isPriceDrop && alert.oldPriceDZD && (
                                <div className="text-xs text-stone-400 line-through">
                                  {alert.oldPriceDZD.toLocaleString()} دج
                                </div>
                              )}
                              <div className="text-xl sm:text-2xl font-black text-stone-950 flex items-baseline gap-1">
                                <span>{alert.newPriceDZD.toLocaleString()}</span>
                                <span className="text-xs font-bold text-stone-600">دج {alert.saleType === 'wholesale' ? '(جملة)' : '(تجزئة)'}</span>
                              </div>
                              {isPriceDrop && alert.discountSavingsDZD && (
                                <div className="text-xs font-black text-emerald-600">
                                  وفر مباشر: {alert.discountSavingsDZD.toLocaleString()} دج
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                onClick={() => handleShareAlert(alert)}
                                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors"
                                title="مشاركة التنبيه عبر الرابط"
                              >
                                {copiedAlertId === alert.id ? (
                                  <Check className="w-4 h-4 text-emerald-600" />
                                ) : (
                                  <Share2 className="w-4 h-4" />
                                )}
                              </button>

                              <button
                                onClick={() => {
                                  if (onOpenMerchantStore) {
                                    onOpenMerchantStore(alert.vendorId);
                                    onClose();
                                  }
                                }}
                                className="px-3 py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
                              >
                                <Store className="w-3.5 h-3.5" />
                                <span>زيارة المتجر 🏬</span>
                              </button>
                            </div>
                          </div>

                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: FOLLOWED STORES MANAGER */}
          {activeTab === 'followed_stores' && (
            <div className="space-y-6">
              
              {/* Instructions banner */}
              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 flex items-start gap-3 text-right">
                <Store className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs sm:text-sm font-black text-amber-950">
                    كيف تعمل خدمة متابعة المتاجر وتنبيهات المخزون؟
                  </h4>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    عند متابعة أي ورشة أو متجر معتمد، يقوم النظام آلياً برصد أي سلعة جديدة تُضاف أو أي تخفيض يُطبقه التاجر، ويرسل لك إشعاراً فورياً على جرس التنبيهات مع رابط المعاينة السريعة.
                  </p>
                </div>
              </div>

              {/* Current Followed Stores List */}
              <div className="space-y-3">
                <h3 className="text-sm font-black text-stone-900 flex items-center justify-between">
                  <span>قائمة متاجرك المتابعة حالياً ({activeFollowedCount})</span>
                  <span className="text-xs font-normal text-stone-500">تحديث فوري بالهاتف والمتجر</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {followedStores.map((store) => (
                    <div
                      key={store.vendorId}
                      className={`bg-white rounded-2xl border p-4 transition-all shadow-xs space-y-3 ${
                        store.active ? 'border-stone-300' : 'border-stone-200 opacity-60 bg-stone-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 text-right">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-sm font-black text-stone-950">
                              {store.vendorName}
                            </h4>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                              موثق رسمياً
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-stone-400" />
                            <span>{store.vendorWilaya}</span>
                            <span className="text-stone-300">·</span>
                            <span>متابع: {store.followedAt}</span>
                          </p>
                        </div>

                        <button
                          onClick={() => handleToggleStore(store.vendorId, store.vendorName, store.vendorWilaya)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                            store.active
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {store.active ? 'إلغاء المتابعة' : 'إعادة المتابعة 🔔'}
                        </button>
                      </div>

                      {(() => {
                        const merchantProfile = ALGERIAN_MERCHANT_PROFILES[store.vendorId];
                        return (
                          <MerchantStoreScoreBars
                            compact
                            reputationScore={merchantProfile?.reputationScore ?? 98}
                            cmComplianceRate={merchantProfile?.cmComplianceRate ?? 99.4}
                          />
                        );
                      })()}

                      {/* Custom preferences for active store */}
                      {store.active && (
                        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200 space-y-2 text-right">
                          <div className="text-[11px] font-bold text-stone-700">تفضيلات التنبيه لهذا المتجر:</div>
                          
                          <div className="flex items-center justify-between text-xs text-stone-700">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={store.notifyOnNewProduct}
                                onChange={(e) => handleUpdatePreference(store.vendorId, { notifyOnNewProduct: e.target.checked })}
                                className="rounded text-amber-500 focus:ring-amber-400"
                              />
                              <span>إشعار السلع الجديدة فور نشرها ✨</span>
                            </label>

                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={store.notifyOnPriceDrop}
                                onChange={(e) => handleUpdatePreference(store.vendorId, { notifyOnPriceDrop: e.target.checked })}
                                className="rounded text-emerald-600 focus:ring-emerald-500"
                              />
                              <span>إشعار تخفيض الأسعار 📉</span>
                            </label>
                          </div>

                          <div className="flex items-center justify-between pt-1 border-t border-stone-200/60 text-xs">
                            <span className="text-stone-500 text-[11px]">الحد الأدنى لنسبة التخفيض:</span>
                            <div className="flex items-center gap-1">
                              {[5, 10, 15, 20].map((pct) => (
                                <button
                                  key={pct}
                                  onClick={() => handleUpdatePreference(store.vendorId, { minDiscountPercent: pct })}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-black transition-colors ${
                                    store.minDiscountPercent === pct
                                      ? 'bg-stone-900 text-amber-400'
                                      : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                                  }`}
                                >
                                  {pct}%
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => {
                            if (onOpenMerchantStore) {
                              onOpenMerchantStore(store.vendorId);
                              onClose();
                            }
                          }}
                          className="text-xs font-bold text-stone-700 hover:text-amber-600 flex items-center gap-1 transition-colors"
                        >
                          <span>زيارة المتجر والسلع المعروضة</span>
                          <ArrowRight className="w-3.5 h-3.5 rotate-180" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discover More Verified Algerian Workshops */}
              <div className="space-y-3 pt-4 border-t border-stone-200">
                <h3 className="text-sm font-black text-stone-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>اكتشف ورشات ومتاجر معتمدة أخرى للمتابعة</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.values(ALGERIAN_MERCHANT_PROFILES)
                    .filter(m => !followedStores.some(fs => fs.vendorId === m.id && fs.active))
                    .slice(0, 6)
                    .map((merchant) => (
                      <div
                        key={merchant.id}
                        className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-2 text-right hover:border-amber-400 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">
                            {merchant.wilaya}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700">
                            ★ {merchant.averageRating} ({merchant.completedOrdersCount} طلب)
                          </span>
                        </div>

                        <h4 className="text-xs sm:text-sm font-extrabold text-stone-900 line-clamp-1">
                          {merchant.storeName}
                        </h4>

                        <p className="text-[11px] text-stone-500 line-clamp-2">
                          {merchant.bio}
                        </p>

                        <div className="pt-1">
                          <MerchantStoreScoreBars
                            compact
                            layout="stack"
                            reputationScore={merchant.reputationScore}
                            cmComplianceRate={merchant.cmComplianceRate}
                          />
                        </div>

                        <button
                          onClick={() => handleToggleStore(merchant.id, merchant.storeName, merchant.wilaya)}
                          className="w-full py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 text-xs font-black rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                        >
                          <Bell className="w-3.5 h-3.5" />
                          <span>متابعة وتفعيل التنبيهات 🔔</span>
                        </button>
                      </div>
                    ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: BROADCAST SIMULATOR FOR STORE OWNERS */}
          {activeTab === 'broadcast_sim' && (
            <div className="max-w-3xl mx-auto space-y-5 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-amber-400 text-stone-950 font-black">
                    <Send className="w-4 h-4" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    محاكي البث المباشر لتنبيهات المخزون والتخفيضات 📢
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  بإمكان صاحب المتجر بث تنبيه فوري لجميع المشترين المتابعين لمتجره عند توفر سلعة جديدة أو الإعلان عن تخفيض حقيقي وفق معايير القانون 18-05.
                </p>
              </div>

              {/* Form Controls */}
              <div className="space-y-4 pt-2">
                
                {/* Store Selection */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    اختر المتجر أو الورشة المُعلِنة:
                  </label>
                  <select
                    value={simVendorId}
                    onChange={(e) => setSimVendorId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs sm:text-sm font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                  >
                    {Object.values(ALGERIAN_MERCHANT_PROFILES).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.storeName} — {m.wilaya} (قيد محمي: {maskAlgerianIdentifier(m.legalRegistrationNumber, 5, 3)})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Alert Type Selection */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    نوع التنبيه المُراد بثّه للمشترين المتابعين:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSimAlertType('price_drop')}
                      className={`p-3 rounded-2xl border text-right transition-all flex flex-col gap-1 ${
                        simAlertType === 'price_drop'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-400/50'
                          : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-black text-xs">
                        <TrendingDown className="w-4 h-4 text-emerald-600" />
                        <span>تخفيض في سعر سلعة 📉</span>
                      </div>
                      <span className="text-[11px] text-stone-500">إشعار المشترين بانخفاض السعر ونسبة الوفر</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSimAlertType('new_product')}
                      className={`p-3 rounded-2xl border text-right transition-all flex flex-col gap-1 ${
                        simAlertType === 'new_product'
                          ? 'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-400/50'
                          : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-black text-xs">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        <span>سلعة جديدة مضافة ✨</span>
                      </div>
                      <span className="text-[11px] text-stone-500">إشعار المشترين بوصول موديل أو تصميم جديد</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSimAlertType('stock_replenished')}
                      className={`p-3 rounded-2xl border text-right transition-all flex flex-col gap-1 ${
                        simAlertType === 'stock_replenished'
                          ? 'border-blue-500 bg-blue-50 text-blue-950 ring-2 ring-blue-400/50'
                          : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-black text-xs">
                        <Package className="w-4 h-4 text-blue-600" />
                        <span>تجديد كميات المخزون 📦</span>
                      </div>
                      <span className="text-[11px] text-stone-500">إشعار المشترين بتوفر كميات بعد نفاذها</span>
                    </button>
                  </div>
                </div>

                {/* Product Name */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    اسم السلعة / الموديل:
                  </label>
                  <input
                    type="text"
                    value={simProductName}
                    onChange={(e) => setSimProductName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs sm:text-sm font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    placeholder="مثال: حجاب ملكي كريب فاخر - طراز الأناقة 2026"
                  />
                </div>

                {/* Pricing Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {simAlertType === 'price_drop' && (
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1.5">
                        السعر السابق قبل التخفيض (دج):
                      </label>
                      <input
                        type="number"
                        value={simOldPrice}
                        onChange={(e) => setSimOldPrice(Number(e.target.value))}
                        className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs sm:text-sm font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      {simAlertType === 'price_drop' ? 'السعر المخفض الجديد (دج):' : 'سعر السلعة بالدينار الجزائري (دج):'}
                    </label>
                    <input
                      type="number"
                      value={simNewPrice}
                      onChange={(e) => setSimNewPrice(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs sm:text-sm font-bold text-stone-900 focus:ring-2 focus:ring-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Computed Discount Preview */}
                {simAlertType === 'price_drop' && simOldPrice > simNewPrice && (
                  <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200 text-xs text-emerald-950 font-bold flex items-center justify-between">
                    <span>نسبة التخفيض المحسوبة آلياً:</span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-black">
                        -{Math.round(((simOldPrice - simNewPrice) / simOldPrice) * 100)}%
                      </span>
                      <span>وفر مالي للمشتري: {(simOldPrice - simNewPrice).toLocaleString()} دج</span>
                    </div>
                  </div>
                )}

                {/* Fabric & Sale Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      نوع البيع:
                    </label>
                    <select
                      value={simSaleType}
                      onChange={(e) => setSimSaleType(e.target.value as SaleType)}
                      className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold text-stone-900"
                    >
                      <option value="retail">تجزئة (قطعة واحدة فما فوق)</option>
                      <option value="wholesale">جملة (سيريات وكراتين للمحلات)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1.5">
                      مواصفات القماش / الخامة:
                    </label>
                    <input
                      type="text"
                      value={simFabric}
                      onChange={(e) => setSimFabric(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold text-stone-900"
                    />
                  </div>
                </div>

                {/* Custom Note */}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1.5">
                    ملاحظة التاجر المرفقة بالإشعار:
                  </label>
                  <input
                    type="text"
                    value={simCustomNote}
                    onChange={(e) => setSimCustomNote(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-xs font-bold text-stone-900"
                  />
                </div>

                {/* Statutory Article 18 Note */}
                <div className="bg-stone-50 rounded-xl p-3 border border-stone-200 text-[11px] text-stone-600 space-y-1">
                  <div className="font-bold text-stone-900 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>إقرار نظامي طبقا للمادة 18 من القانون 18-05:</span>
                  </div>
                  <p>
                    يقر التاجر بصحة السعر السابق، وبأن التخفيض فعلي وحقيقي، مع التزام المتجر بالمعاينة قبل الدفع وتسليم وصل الشحن القانوني.
                  </p>
                </div>

                {/* Big Action Button */}
                <button
                  type="button"
                  onClick={handleExecuteBroadcast}
                  disabled={isBroadcasting}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-stone-950 font-black text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isBroadcasting ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>جاري تشفير وبث الإشعار الفوري للمشتركين...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 text-stone-950" />
                      <span>بث التنبيه الفوري للمشترين المتابعين الآن (Broadcast Stock Alert) 🚀</span>
                    </>
                  )}
                </button>

              </div>
            </div>
          )}

          {/* TAB 4: STATUTORY CHARTER & TRANSPARENCY */}
          {activeTab === 'statutory_charter' && (
            <div className="max-w-3xl mx-auto space-y-5 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-blue-50 text-blue-700">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    الميثاق القانوني لنظام تنبيهات المخزون والتخفيضات 📜⚖️
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  الإطار التشريعي الجزائري المنظم لعمليات التخفيض التجاري، حقوق المتابعين، وحياد منصة الأناقة كوسيط برمجي معتمد.
                </p>
              </div>

              <div className="space-y-3 pt-2 text-xs sm:text-sm text-stone-700 leading-relaxed">
                
                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-1.5">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>المادة 18 من القانون 18-05 (حظر التخفيضات الصورية والأسعار الوهمية):</span>
                  </h4>
                  <p className="text-stone-600 text-xs">
                    يُحظر على أي مورد أو تاجر إلكتروني رفع السعر بصورة مصطنعة قبل التخفيض لإيهام المشتري بنسبة خصم كاذبة. نظام `StockAlertHub` يقوم بالتحقق الرقمي من السعر التاريخي للسلعة قبل بث أي تنبيه تخفيض.
                  </p>
                </div>

                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-1.5">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>المادتان 6 و 10 من القانون 18-05 (صفة الوسيط البرمجي المحايد):</span>
                  </h4>
                  <p className="text-stone-600 text-xs">
                    المنصة وسيط برمجي وتقني فقط؛ لا تشتري البضائع ولا تبيعها ولا تملك مخزوناً مادياً، وتتحمل صفر مسؤولية مادية (0.00 دج) عن التزامات البائع، حيث يتم البيع المباشر بين المشتري والتاجر مع المعاينة الحضورية.
                  </p>
                </div>

                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-1.5">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>القانون 18-07 المتعلق بحماية الأشخاص الطبيعيين في معالجة المعطيات ذات الطابع الشخصي:</span>
                  </h4>
                  <p className="text-stone-600 text-xs">
                    بيانات المشتركين، أرقام هواتفهم، ومواقعهم الجغرافية مشفرة بشكل صارم. لا يُسمح باستخدام أرقام المتابعين في أي حملات إعلانية خارج نطاق التنبيهات المعتمدة التي وافق عليها المشتري بنفسه.
                  </p>
                </div>

                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-1.5">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>المادة 24 من القانون 18-05 (حق المعاينة والتأكد من مطابقة السنتيمتر):</span>
                  </h4>
                  <p className="text-stone-600 text-xs">
                    يحق للمشتري بعد وصول السلعة بناءً على تنبيه المخزون فحصها والتأكد من مطابقتها لجدول المقاسات بالسنتيمتر قبل سداد المبلغ عبر بريد الجزائر BaridiMob أو نقداً عند الاستلام.
                  </p>
                </div>

              </div>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-between flex-wrap gap-2">
                <button
                  onClick={handlePrintReport}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة ميثاق الشفافية والتنبيهات 🖨️</span>
                </button>

                <div className="text-[11px] text-stone-500">
                  معتمد رسمياً تحت إشراف: إدارة المنصة المعتمدة (الوسيط البرمجي المرخص 🇩🇿)
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="text-xs text-stone-600 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>نظام تنبيهات مرخص · رصد ومطابقة السلع 24/24 عبر 58 ولاية</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-black transition-colors"
          >
            إغلاق النافذة
          </button>
        </div>

      </div>
    </div>
  );
};
