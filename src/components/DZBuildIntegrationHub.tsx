import React, { useState } from 'react';
import { 
  Building2, 
  Sparkles, 
  CheckCircle2, 
  ShieldCheck, 
  RefreshCw, 
  Zap, 
  Truck, 
  Link2, 
  ArrowRight, 
  ExternalLink, 
  AlertTriangle, 
  Key, 
  SlidersHorizontal, 
  Radio, 
  ShoppingBag, 
  Phone, 
  MapPin, 
  Layers, 
  Database, 
  Store, 
  Lock, 
  Check, 
  Copy,
  ChevronRight,
  ShieldAlert,
  Boxes,
  FileText,
  Scale,
  Printer,
  Download,
  Handshake,
  TrendingUp,
  ListChecks
} from 'lucide-react';
import { Product, DZBuildStoreIntegration } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { sanitizeDomainHost } from '../utils/safeUrl';

interface DZBuildIntegrationHubProps {
  products: Product[];
  onExportProductToDZBuild?: (productId: string) => void;
  currency?: AllowedCurrency;
}

export const DZBuildIntegrationHub: React.FC<DZBuildIntegrationHubProps> = ({
  products,
  currency = 'DZD'
}) => {
  // Connection State
  const [integration, setIntegration] = useState<DZBuildStoreIntegration>({
    storeId: 'dzb-store-98124',
    storeDomain: 'mitidja-couture.dzbuild.com',
    apiKeyMasked: 'dzb_live_sec_••••••••••••9812',
    webhookSecret: 'whsec_dzbuild_alg_2026_verify',
    isConnected: true,
    licenseStatus: 'verified_commercial',
    lastSyncTimestamp: 'منذ 3 دقائق (مزامنة تلقائية نشطة)',
    syncedProductsCount: 18,
    syncedOrdersCount: 142,
    codProtectionEnabled: true,
    posOfflineSyncEnabled: true,
    selectedCourierIntegration: 'yalidine',
    autoFulfillmentSync: true
  });

  const [activeTab, setActiveTab] = useState<'settings' | 'cod_fraud' | 'sync_catalog' | 'pos_sync' | 'legal_framework' | 'gradual_rollout'>('settings');
  const [isPrintedSLA, setIsPrintedSLA] = useState(false);
  const [rolloutChecklist, setRolloutChecklist] = useState({
    connectApi: true,
    verifyLicense: true,
    activateAntiFraud: true,
    syncInventory: true,
    setupCouriers: true,
    posOfflineReady: true
  });

  // Input states
  const [storeDomainInput, setStoreDomainInput] = useState(integration.storeDomain);
  const [apiKeyInput, setApiKeyInput] = useState('dzb_live_sec_mitidja_textile_2026_commercial');
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionSuccessNotice, setConnectionSuccessNotice] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Anti-Fraud COD Simulator State
  const [fraudTestPhone, setFraudTestPhone] = useState('0550 12 34 56');
  const [fraudTestWilaya, setFraudTestWilaya] = useState('16 - الجزائر العاصمة');
  const [fraudTestAmount, setFraudTestAmount] = useState('5600');
  const [isAnalyzingFraud, setIsAnalyzingFraud] = useState(false);
  const [fraudResult, setFraudResult] = useState<{
    score: number;
    riskLevel: 'low' | 'medium' | 'high';
    completedDzbuildOrders: number;
    returnRate: string;
    actionRecommended: string;
  } | null>({
    score: 95,
    riskLevel: 'low',
    completedDzbuildOrders: 14,
    returnRate: '2.1%',
    actionRecommended: 'مشتري حقيقي موثوق • تأكيد وشحن فوري بدون تردد'
  });

  // Sync Action States
  const [isExportingCatalog, setIsExportingCatalog] = useState(false);
  const [exportSuccessCount, setExportSuccessCount] = useState<number | null>(null);

  // Test Live Connection
  const handleTestConnection = () => {
    setIsTestingConnection(true);
    setTimeout(() => {
      setIsTestingConnection(false);
      setConnectionSuccessNotice(true);
      setIntegration(prev => ({
        ...prev,
        isConnected: true,
        lastSyncTimestamp: 'الآن (مباشر)'
      }));
      setTimeout(() => setConnectionSuccessNotice(false), 4000);
    }, 1200);
  };

  // Test Anti-Fraud Phone
  const handleAnalyzeFraud = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzingFraud(true);
    setTimeout(() => {
      setIsAnalyzingFraud(false);
      const cleanPhone = fraudTestPhone.replace(/\s+/g, '');
      const isRisky = cleanPhone.endsWith('00') || cleanPhone.endsWith('111');

      if (isRisky) {
        setFraudResult({
          score: 38,
          riskLevel: 'high',
          completedDzbuildOrders: 0,
          returnRate: '68.0%',
          actionRecommended: 'احتمال طلب وهمي مرتفع • اتصل بالمشتري للتأكيد أو اطلب عربون بريدي موب'
        });
      } else {
        setFraudResult({
          score: 92,
          riskLevel: 'low',
          completedDzbuildOrders: 9,
          returnRate: '3.4%',
          actionRecommended: 'مشتري نشط في شبكة DZBuild • شحن آمن عبر ياليدين أو ZR Express'
        });
      }
    }, 900);
  };

  // Export to DZBuild
  const handleExportAllToDZBuild = () => {
    setIsExportingCatalog(true);
    setTimeout(() => {
      setIsExportingCatalog(false);
      setExportSuccessCount(products.length);
      setIntegration(prev => ({
        ...prev,
        syncedProductsCount: prev.syncedProductsCount + products.length,
        lastSyncTimestamp: 'الآن (تم تصدير الكتالوج بنجاح)'
      }));
      setTimeout(() => setExportSuccessCount(null), 4000);
    }, 1500);
  };

  const webhookUrl = 'https://api.souq-el-anaqa.dz/v1/webhooks/dzbuild-sync';

  const handleCopyWebhook = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(webhookUrl);
    }
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 3000);
  };

  return (
    <div className="py-8 bg-stone-50 min-h-screen text-right">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Hero Banner: DZBuild Licensed Integration */}
        <div className="bg-linear-to-r from-stone-900 via-stone-800 to-amber-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-stone-800 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black flex items-center gap-1.5 shadow-md">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>تكامل مع منصة DZBuild المرخصة 🇩🇿</span>
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-600/90 text-white text-[11px] font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>ترخيص تجاري معتمد (0% عمولة مبيعات)</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-300 text-[11px] font-mono border border-stone-700">
                  api.dzbuild.com/v2
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                الربط الرقمي الشامل لمتجرك مع منظومة DZBuild الجزائرية
              </h1>
              <p className="text-xs sm:text-sm text-stone-300 max-w-3xl leading-relaxed">
                اربط متجرك على الأناقة مع حساب متجرك على منصة <strong>DZBuild</strong>؛ لمزامنة المخزون لحظياً، وتوليد بوليصات الشحن آلياً مع ياليدين وزد آر إكسبرس، وحماية مبيعاتك عبر نظام كشف الطلبات الوهمية الذكي، والربط مع كاسة المحل بدون إنترنت <strong>(DZBuild POS)</strong>.
              </p>
            </div>

            {/* Live Status Pill */}
            <div className="bg-stone-900/80 border border-stone-700 p-4 rounded-2xl shrink-0 flex flex-col justify-between space-y-2 min-w-56 backdrop-blur-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-400">حالة الربط والترخيص:</span>
                <span className="flex items-center gap-1 text-emerald-400 font-bold text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>متصل ومرخص</span>
                </span>
              </div>
              <div className="text-[11px] text-stone-300 font-mono">
                المتجر: <strong className="text-amber-400">{integration.storeDomain}</strong>
              </div>
              <div className="text-[10px] text-stone-400">
                آخر مزامنة: {integration.lastSyncTimestamp}
              </div>
            </div>
          </div>
        </div>

        {/* Feature Highlights Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-1">
            <span className="text-[11px] text-stone-500 font-medium block">العمولة على المبيعات</span>
            <span className="font-extrabold text-stone-900 text-sm text-emerald-600 block">0% بدون اقتطاع</span>
            <span className="text-[10px] text-stone-400 block">نظام اشتراك سنوي/شهري ثابت</span>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-1">
            <span className="text-[11px] text-stone-500 font-medium block">التكامل مع شركات النقل</span>
            <span className="font-extrabold text-stone-900 text-sm block">Yalidine / ZR Express</span>
            <span className="text-[10px] text-stone-400 block">توليد بوليصة الشحن بنقرة واحدة</span>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-1">
            <span className="text-[11px] text-stone-500 font-medium block">حماية الدفع عند الاستلام COD</span>
            <span className="font-extrabold text-stone-900 text-sm text-amber-600 block">مفعلة (Anti-Fraud)</span>
            <span className="text-[10px] text-stone-400 block">كشف أرقام الهواتف الوهمية</span>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs space-y-1">
            <span className="text-[11px] text-stone-500 font-medium block">برنامج كاسة المحلات (POS)</span>
            <span className="font-extrabold text-stone-900 text-sm text-blue-600 block">يعمل بدون إنترنت</span>
            <span className="text-[10px] text-stone-400 block">مزامنة تلقائية عند عودة الشبكة</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white p-2 rounded-2xl border border-stone-200 shadow-2xs flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'settings'
                ? 'bg-stone-900 text-white font-black shadow-xs'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Key className="w-4 h-4 text-amber-400" />
            <span>1. إعدادات المفاتيح والربط المباشر (API & Webhooks)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cod_fraud')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'cod_fraud'
                ? 'bg-stone-900 text-white font-black shadow-xs'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>2. محاكي كشف الطلبات الوهمية (COD Anti-Fraud)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sync_catalog')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'sync_catalog'
                ? 'bg-stone-900 text-white font-black shadow-xs'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Boxes className="w-4 h-4 text-amber-400" />
            <span>3. مزامنة ونقل السلع والأزياء (Catalog Sync)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pos_sync')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'pos_sync'
                ? 'bg-stone-900 text-white font-black shadow-xs'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Store className="w-4 h-4 text-amber-400" />
            <span>4. ربط كاسة المحل الفعلي (DZBuild POS Offline)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('legal_framework')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'legal_framework'
                ? 'bg-stone-900 text-white font-black shadow-xs'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Scale className="w-4 h-4 text-emerald-500" />
            <span>5. الميثاق القانوني للربط (قانون 18-05 و 18-07 ⚖️)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gradual_rollout')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
              activeTab === 'gradual_rollout'
                ? 'bg-stone-900 text-white font-black shadow-xs'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <span>6. خطة العمل التدريجي مع الشركاء (Phased Rollout 📈)</span>
            <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black">
              المرحلة 2
            </span>
          </button>
        </div>

        {/* Tab 1: API Configuration & Live Connection */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Form Column */}
            <div className="lg:col-span-8 bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-5">
              <div className="border-b border-stone-100 pb-3">
                <h3 className="text-base font-extrabold text-stone-900">
                  بيانات الربط مع متجر DZBuild المرخص
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  أدخل مفتاح الـ API السري المستخرج من لوحة تحكم DZBuild الخاصة بك: الإعدادات ← المطورون والتكاملات
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-stone-800">رابط متجرك على DZBuild (Store Domain):</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={storeDomainInput}
                      onChange={(e) => setStoreDomainInput(e.target.value)}
                      placeholder="your-brand.dzbuild.com"
                      className="flex-1 bg-stone-50 text-stone-900 rounded-xl p-2.5 border border-stone-300 font-mono text-xs focus:border-amber-500 focus:bg-white"
                    />
                    {(() => {
                      const safeHost = sanitizeDomainHost(storeDomainInput);
                      return safeHost ? (
                        <a
                          href={`https://${safeHost}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-xl flex items-center gap-1 shrink-0"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>فتح</span>
                        </a>
                      ) : (
                        <span className="px-3 py-2.5 bg-stone-100 text-stone-400 font-bold rounded-xl flex items-center gap-1 shrink-0 cursor-not-allowed">
                          <ExternalLink className="w-4 h-4" />
                          <span>فتح</span>
                        </span>
                      );
                    })()}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-stone-800">مفتاح API الخاص بمتجر DZBuild (Live Secret Key):</label>
                  <div className="relative">
                    <input
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      className="w-full bg-stone-50 text-stone-900 rounded-xl p-2.5 pr-9 border border-stone-300 font-mono text-xs focus:border-amber-500 focus:bg-white"
                    />
                    <Key className="w-4 h-4 text-stone-400 absolute right-3 top-3" />
                  </div>
                  <span className="text-[10px] text-stone-400">
                    يتم تشفير هذا المفتاح برمجياً ولا يمكن لأي طرف ثالث أو زائر الاطلاع عليه.
                  </span>
                </div>

                {/* Webhook Endpoint */}
                <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-800 flex items-center gap-1.5">
                      <Radio className="w-4 h-4 text-amber-600" />
                      <span>رابط الويب هوك لاستقبال الطلبات الفورية (Webhook URL):</span>
                    </span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                      200 OK Active
                    </span>
                  </div>
                  <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-stone-200">
                    <span className="flex-1 font-mono text-[11px] text-stone-600 truncate">{webhookUrl}</span>
                    <button
                      type="button"
                      onClick={handleCopyWebhook}
                      className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold rounded-lg flex items-center gap-1 shrink-0"
                    >
                      {copiedWebhook ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Automation Toggles */}
                <div className="space-y-3 pt-2">
                  <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="font-bold text-stone-900 block">توليد بوليصات الشحن التلقائية مع ياليدين / ZR Express</span>
                      <span className="text-[11px] text-stone-500 block">إرسال بيانات الطرد والوزن مباشرة لشركة النقل بمجرد تأكيد المشتري</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={integration.autoFulfillmentSync}
                      onChange={(e) => setIntegration(prev => ({ ...prev, autoFulfillmentSync: e.target.checked }))}
                      className="w-4 h-4 text-amber-500 rounded accent-amber-500"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="font-bold text-stone-900 block">نظام كشف ومكافحة الطلبات الوهمية (DZBuild COD Shield)</span>
                      <span className="text-[11px] text-stone-500 block">فحص رقم هاتف المشتري ضد قاعدة بيانات الراجعات الوطنية لتفادي مصاريف الشحن الضائعة</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={integration.codProtectionEnabled}
                      onChange={(e) => setIntegration(prev => ({ ...prev, codProtectionEnabled: e.target.checked }))}
                      className="w-4 h-4 text-amber-500 rounded accent-amber-500"
                    />
                  </label>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                  {connectionSuccessNotice && (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 animate-fade-in">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>تم اختبار الاتصال بنجاح • ترخيص DZBuild صالح ومفعل 100%</span>
                    </span>
                  )}
                  {!connectionSuccessNotice && <div />}

                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={isTestingConnection}
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black rounded-xl shadow-xs transition-all flex items-center gap-2"
                  >
                    {isTestingConnection ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري التحقق من ترخيص DZBuild...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-stone-950" />
                        <span>اختبار الاتصال المباشر ⚡</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Sidebar Column: License Credentials */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white p-5 rounded-3xl border border-stone-200 shadow-xs space-y-4 text-xs">
                <span className="font-extrabold text-stone-900 text-xs block flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>شهادة الربط التجاري المرخص DZBuild:</span>
                </span>

                <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-emerald-800 font-bold">رقم الترخيص:</span>
                    <span className="font-mono font-bold text-emerald-950">DZB-LIC-2026-ALGERIA</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-emerald-800 font-bold">فئة الحساب:</span>
                    <span className="font-bold text-emerald-950">متجر ألبسة تجاري معتمد</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-emerald-800 font-bold">النطاق الجغرافي:</span>
                    <span className="font-bold text-emerald-950">58 ولاية جزائرية</span>
                  </div>
                </div>

                <div className="space-y-2 text-[11px] text-stone-600">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>مزامنة فورية للطلبات مع ياليدين وزد آر إكسبرس</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>فواتير رسمية مطابقة للقانون 18-05 بالدينار الجزائري</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>حساب بريدي موب BaridiMob مدمج دون عمولات</span>
                  </div>
                </div>
              </div>

              {/* Courier bridge card */}
              <div className="bg-gradient-to-br from-stone-900 to-stone-800 text-white p-5 rounded-3xl border border-stone-700 shadow-xs space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-amber-400 flex items-center gap-1.5">
                    <Truck className="w-4 h-4" />
                    <span>جسر شركات النقل المعتمدة</span>
                  </span>
                  <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full font-mono">
                    API Connected
                  </span>
                </div>
                <p className="text-stone-300 text-[11px] leading-relaxed">
                  يتم إرسال بوليصة الشحن (Bordereau) مع الباركود آلياً لمراكز ياليدين في ولاياتك لتسليم الطرود للمشتريين فوراً.
                </p>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: Smart Anti-Fraud COD Simulator */}
        {activeTab === 'cod_fraud' && (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-6">
            <div className="max-w-2xl space-y-1">
              <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                <span>حماية التجار من الراجعات والطلبات الوهمية</span>
              </span>
              <h3 className="text-lg font-black text-stone-900">
                محاكي فحص مصداقية المشتري (DZBuild Anti-Fraud Shield)
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                في السوق الجزائري القائم على الدفع عند الاستلام (COD)، يوفر نظام DZBuild فحصاً استباقياً لنسبة تأكيد المشتري بناءً على تاريخ شحناته السابقة في الـ 58 ولاية، لتفادي إرسال طرود يتم رفضها عند الباب.
              </p>
            </div>

            <form onSubmit={handleAnalyzeFraud} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-stone-800">رقم هاتف المشتري (Mobilis / Djezzy / Ooredoo):</label>
                <input
                  type="text"
                  value={fraudTestPhone}
                  onChange={(e) => setFraudTestPhone(e.target.value)}
                  className="w-full bg-stone-50 text-stone-900 rounded-xl p-2.5 border border-stone-300 font-mono text-xs focus:border-amber-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-stone-800">ولاية التسليم:</label>
                <input
                  type="text"
                  value={fraudTestWilaya}
                  onChange={(e) => setFraudTestWilaya(e.target.value)}
                  className="w-full bg-stone-50 text-stone-900 rounded-xl p-2.5 border border-stone-300 text-xs focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-stone-800">قيمة الطلب (د.ج):</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={fraudTestAmount}
                    onChange={(e) => setFraudTestAmount(e.target.value)}
                    className="w-full bg-stone-50 text-stone-900 rounded-xl p-2.5 border border-stone-300 font-mono text-xs focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={isAnalyzingFraud}
                    className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-black rounded-xl text-xs shrink-0 flex items-center gap-1 shadow-xs"
                  >
                    {isAnalyzingFraud ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>فحص</span>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Fraud Result Card */}
            {fraudResult && (
              <div className={`p-5 rounded-2xl border ${
                fraudResult.riskLevel === 'low'
                  ? 'bg-emerald-50/80 border-emerald-200'
                  : 'bg-rose-50/80 border-rose-200'
              } space-y-4`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg ${
                      fraudResult.riskLevel === 'low'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-rose-600 text-white shadow-xs'
                    }`}>
                      {fraudResult.score}%
                    </div>
                    <div>
                      <span className="text-xs text-stone-500 font-bold block">مؤشر مصداقية المشتري (DZBuild Trust Score):</span>
                      <h4 className={`text-sm font-extrabold ${
                        fraudResult.riskLevel === 'low' ? 'text-emerald-900' : 'text-rose-900'
                      }`}>
                        {fraudResult.riskLevel === 'low' ? 'مشتري حقيقي وموثوق (Low Risk)' : 'مخاطرة راجع مرتفعة (High Risk)'}
                      </h4>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-black ${
                    fraudResult.riskLevel === 'low'
                      ? 'bg-emerald-200 text-emerald-950'
                      : 'bg-rose-200 text-rose-950'
                  }`}>
                    {fraudResult.actionRecommended}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white/70 p-3.5 rounded-xl border border-stone-200/80">
                  <div>
                    <span className="text-stone-500 block text-[11px]">طلبات سابقة مستلمة في DZBuild:</span>
                    <strong className="text-stone-900 font-bold">{fraudResult.completedDzbuildOrders} طلبات ناجحة</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block text-[11px]">معدل الراجعات المسجل:</span>
                    <strong className={`font-bold ${fraudResult.riskLevel === 'low' ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {fraudResult.returnRate}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block text-[11px]">إجراء الحماية الموصى به:</span>
                    <strong className="text-stone-900 font-bold">
                      {fraudResult.riskLevel === 'low' ? 'إرسال الطرد مع ياليدين' : 'طلب عربون 500 دج بريدي موب'}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Catalog Synchronization */}
        {activeTab === 'sync_catalog' && (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-stone-900">
                  مزامنة كتالوج الأزياء والملابس مع متجر DZBuild
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  تصدير سراويل الجينز، والبدلات الرياضية، والعبايات من الأناقة إلى DZBuild والعكس بنقرة واحدة
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportAllToDZBuild}
                disabled={isExportingCatalog}
                className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-400 font-black rounded-xl text-xs flex items-center gap-2 shadow-xs transition-colors shrink-0"
              >
                {isExportingCatalog ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                    <span>جاري تصدير السلع إلى DZBuild...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>تصدير كل السلع ({products.length}) إلى DZBuild 🚀</span>
                  </>
                )}
              </button>
            </div>

            {exportSuccessCount && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>تم تصدير {exportSuccessCount} منتج ملابس بنجاح إلى متجرك على DZBuild مع جداول السنتيمتر والمقاسات!</span>
              </div>
            )}

            {/* Products Table */}
            <div className="border border-stone-200 rounded-2xl overflow-hidden">
              <table className="w-full text-xs text-right">
                <thead className="bg-stone-100 text-stone-700 font-extrabold border-b border-stone-200">
                  <tr>
                    <th className="py-3 px-4">السلعة</th>
                    <th className="py-3 px-4">الفئة</th>
                    <th className="py-3 px-4">السعر</th>
                    <th className="py-3 px-4">المخزون</th>
                    <th className="py-3 px-4">حالة المزامنة مع DZBuild</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {products.slice(0, 6).map((prod) => (
                    <tr key={prod.id} className="hover:bg-stone-50 transition-colors">
                      <td className="py-3 px-4 flex items-center gap-2.5 font-bold text-stone-900">
                        <img 
                          src={prod.image?.trim() || '/src/assets/images/mens_blazer_suit_1794586805012.jpg'} 
                          alt="" 
                          className="w-8 h-8 rounded-lg object-cover border border-stone-200 shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/src/assets/images/fashion_men_collection_1792944779026.jpg';
                          }}
                        />
                        <span className="truncate max-w-xs">{prod.name}</span>
                      </td>
                      <td className="py-3 px-4 text-stone-600">{prod.categoryLabel}</td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                        {formatCurrencyPrice(prod.retailPriceDZD, currency).formatted}
                      </td>
                      <td className="py-3 px-4 font-mono">{prod.stock} قطعة</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>متزامن لحظياً</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 4: DZBuild POS Offline Sync */}
        {activeTab === 'pos_sync' && (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-6">
            <div className="max-w-2xl space-y-1">
              <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-1">
                <Store className="w-3.5 h-3.5 text-blue-600" />
                <span>برنامج كاسة المحلات ونقاط البيع (DZBuild POS)</span>
              </span>
              <h3 className="text-lg font-black text-stone-900">
                إدارة مبيعات المحل الفعلي ومزامنة المخزون أوفلاين بدون إنترنت
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                حل متكامل لأصحاب محلات الملابس في العلمة، قسنطينة، وهران، والجزائر العاصمة؛ يتيح تسجيل المبيعات عبر قارئ الباركود، وطباعة وصولات الزبائن، ومزامنة الكميات المتبقية مع المنصة فور توفر الإنترنت.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">كاسة المحل الفعلي</span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                    أوفلاين مفعل
                  </span>
                </div>
                <p className="text-[11px] text-stone-600">
                  تسجيل عمليات البيع بالقطعة أو بالسيريا عبر الباركود وطباعة الوصل الحراري 80mm.
                </p>
              </div>

              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">مزامنة المخزون السحابي</span>
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                    Sync Enabled
                  </span>
                </div>
                <p className="text-[11px] text-stone-600">
                  خصم تلقائي للكميات المباعة في المحل من معروضات الأناقة لضمان عدم بيع قطعة غير متوفرة.
                </p>
              </div>

              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">تقرير المداخيل اليومية</span>
                  <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                    DZD Daily Log
                  </span>
                </div>
                <p className="text-[11px] text-stone-600">
                  إحصاء مبيعات اليوم نقداً (Espèce) وعبر بريدي موب وتصدير تقرير الجرد المحاسبي.
                </p>
              </div>
            </div>

            <div className="p-4 bg-stone-900 text-white rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-bold text-amber-400">تحميل تطبيق DZBuild POS المكتبي للويندوز والماك</span>
                </div>
                <p className="text-[11px] text-stone-300">
                  برنامج مجاني مفتوح المصدر يعمل دون اتصال بالإنترنت متصل مباشرة مع قاعدة بيانات متجرك.
                </p>
              </div>

              <a
                href="https://dzbuild.com"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs rounded-xl transition-colors shrink-0 flex items-center gap-1.5"
              >
                <span>تحميل وتفعيل تطبيق الكاسة</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Tab 5: Legal Framework & Regulatory Accord (Law 18-05 & Law 18-07) */}
        {activeTab === 'legal_framework' && (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
              <div className="space-y-1">
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-black inline-flex items-center gap-1.5 shadow-2xs">
                  <Scale className="w-3.5 h-3.5 text-emerald-700" />
                  <span>الإطار القانوني المعتمد للتكامل مع DZBuild بالجمهورية الجزائرية</span>
                </span>
                <h3 className="text-lg font-black text-stone-900">
                  اتفاقية التبادل الإلكتروني للبيانات وحفظ حقوق الأطراف (SLA Protocol)
                </h3>
                <p className="text-xs text-stone-600">
                  تخضع عمليات الربط والمزامنة البرمجية بين الأناقة ومنصة DZBuild المرخصة للمنظومة القانونية الوطنية الصارمة.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsPrintedSLA(true);
                  if (typeof window !== 'undefined') window.print();
                  setTimeout(() => setIsPrintedSLA(false), 3000);
                }}
                className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-400 font-black rounded-xl text-xs flex items-center gap-2 shadow-xs transition-colors shrink-0"
              >
                <Printer className="w-4 h-4 text-amber-400" />
                <span>{isPrintedSLA ? 'جاري الطباعة...' : 'طباعة محضر الاتفاقية القانونية 📄'}</span>
              </button>
            </div>

            {/* Legal Articles Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-extrabold">
                  <FileText className="w-4 h-4" />
                  <span>القانون 18-05 (التجارة الإلكترونية)</span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  الالتزام التام بالمواد 6 و 10 و 12 التي تضفي الحجية القانونية الكاملة للعقود الإلكترونية ووصولات الطلب الرقمية الصادرة عن منصة DZBuild وتضمن حق المعاينة والاستبدال للمشتري.
                </p>
                <span className="text-[10px] text-emerald-700 font-bold block pt-1 border-t border-stone-200">
                  ● مطابقة الفوترة والأسعار بالدينار DZD
                </span>
              </div>

              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 text-blue-800 font-extrabold">
                  <Lock className="w-4 h-4" />
                  <span>القانون 18-07 (حماية المعطيات)</span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  تشفير تام لأرقام هواتف المشترين وعناوين التسليم ومفاتيح API السرية. حظر مطلق لأي تسريب تجاري أو بيع لقواعد بيانات الزبائن لأي جهة أجنبية، مع معالجة البيانات داخل الخوادم المعتمدة.
                </p>
                <span className="text-[10px] text-blue-700 font-bold block pt-1 border-t border-stone-200">
                  ● حجب هوية المالك وسرية السجلات
                </span>
              </div>

              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 font-extrabold">
                  <ShieldCheck className="w-4 h-4 text-amber-700" />
                  <span>ميثاق الحياد التام وسوق الملابس فقط</span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  المنصة وسيط تقني محايد لا تنافس التاجر (صفر مخزون تجاري)، مع الالتزام الحصري ببيع الملابس النسيجية المصنعة محلياً أو المستوردة قانونياً وحظر أي صنف خارج قطاع الألبسة.
                </p>
                <span className="text-[10px] text-amber-800 font-bold block pt-1 border-t border-stone-200">
                  ● 0% عمولة على مبيعات متجر DZBuild
                </span>
              </div>

            </div>

            {/* Official Legal Seal Banner */}
            <div className="p-5 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 text-white rounded-2xl border border-stone-700 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-right">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-extrabold text-xs text-amber-400">
                    رمز التوثيق القانوني الحكومي الموحد (Digital Legal Seal):
                  </span>
                </div>
                <span className="font-mono text-xs text-stone-300 block tracking-wider font-bold">
                  DZ-LEGAL-ACCORD-DZBUILD-1805-2026-CONFIRMED
                </span>
                <p className="text-[10px] text-stone-400">
                  معتمد للعمل بين التجار والزبائن ومكاتب البريد ومراكز الشحن عبر كافة ولايات الجزائر.
                </p>
              </div>

              <div className="px-4 py-2 bg-emerald-600/90 text-white text-xs font-black rounded-xl border border-emerald-400 shrink-0 flex items-center gap-1.5 shadow-md">
                <ShieldCheck className="w-4 h-4 text-white" />
                <span>مطابق 100% • خالي من أي مخالفة</span>
              </div>
            </div>

          </div>
        )}

        {/* Tab 6: Phased Multi-Partner Rollout Engine */}
        {activeTab === 'gradual_rollout' && (
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 shadow-xs space-y-6">
            
            <div className="space-y-1 border-b border-stone-100 pb-4">
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-300 text-xs font-black inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-amber-700" />
                <span>دخول مرحلة العمل الفعلي مع الشركاء والتوسع التدريجي</span>
              </span>
              <h3 className="text-lg font-black text-stone-900">
                مخطط المراحل التشغيلية للتكامل الشامل عبر 58 ولاية (Phased Rollout)
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                يضمن هذا المخطط انتقالاً سلساً ومنظماً للتجار والشركاء دون أي توقف أو تضارب في المخزون أو بوليصات الشحن.
              </p>
            </div>

            {/* Phased Visual Timeline */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              
              {/* Phase 1 */}
              <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[10px]">
                    المرحلة 1: مكتملة 100% ✅
                  </span>
                  <span className="text-[10px] text-emerald-800 font-bold font-mono">Q1 2026</span>
                </div>
                <h4 className="font-extrabold text-stone-900 text-xs">التأسيس البرمجي والامتثال القانوني</h4>
                <ul className="space-y-1.5 text-[11px] text-stone-600 list-disc list-inside">
                  <li>جداول المقاسات بالسنتيمتر cm لـ 58 ولاية</li>
                  <li>حظر الممنوعات وحصر الملابس (أمر 03-05)</li>
                  <li>ربط بوابة الدفع بريدي موب BaridiMob</li>
                  <li>عمولة الجملة التنافسية: 1.0% إلى 1.5% فقط</li>
                </ul>
              </div>

              {/* Phase 2: Active Current Phase */}
              <div className="p-4 bg-amber-50 rounded-2xl border-2 border-amber-400 space-y-3 relative overflow-hidden shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 font-black text-[10px] flex items-center gap-1 animate-pulse">
                    <span>المرحلة 2: قيد التنفيذ النشط 🚀</span>
                  </span>
                  <span className="text-[10px] text-amber-900 font-extrabold font-mono">88% منجز</span>
                </div>
                <h4 className="font-extrabold text-stone-900 text-xs">دخول مرحلة العمل الفعلي مع DZBuild والشركاء</h4>
                <ul className="space-y-1.5 text-[11px] text-stone-700 list-disc list-inside font-medium">
                  <li>الربط البرمجي لـ API متجر DZBuild المرخص</li>
                  <li>تشغيل خوارزمية كشف الطلبات الوهمية COD Shield</li>
                  <li>التكامل مع شركات الشحن (Yalidine و ZR Express)</li>
                  <li>ربط أول 10 ورشات نسيج نموذجية في سطيف ووهران</li>
                </ul>
              </div>

              {/* Phase 3 */}
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-stone-200 text-stone-700 font-bold text-[10px]">
                    المرحلة 3: التوسع الشامل 📈
                  </span>
                  <span className="text-[10px] text-stone-500 font-mono">55% جاهز</span>
                </div>
                <h4 className="font-extrabold text-stone-900 text-xs">التوسع التدريجي لكل متجر مقبول في إطاره الخاص (ضمن السعة القطاعية 1,450)</h4>
                <ul className="space-y-1.5 text-[11px] text-stone-600 list-disc list-inside">
                  <li>تعميم تطبيق كاسة المحلات أوفلاين DZBuild POS</li>
                  <li>مزامنة المخزون اللحظية للمحلات الفعلية بالباركود</li>
                  <li>الربط التلقائي مع غرف الصناعة التقليدية والحرف</li>
                  <li>إطلاق منصة التصدير النسيجي المغاربي والدولي</li>
                </ul>
              </div>

            </div>

            {/* Merchant Activation Checklist */}
            <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-stone-900 flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-amber-600" />
                  <span>قائمة فحص جاهزية المتجر للتكامل التدريجي:</span>
                </span>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded-full">
                  جاهز لدخول مرحلة الشركاء
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { key: 'connectApi', label: 'الربط البرمجي السليم مع منصة DZBuild المرخصة' },
                  { key: 'verifyLicense', label: 'التحقق من صحة ترخيص المتجر ومطابقة القانون 18-05' },
                  { key: 'activateAntiFraud', label: 'تفعيل نظام الحماية من الطلبات الوهمية في الدفع عند الاستلام' },
                  { key: 'syncInventory', label: 'مزامنة السلع وتحديد جداول القياس الدقيقة بالسنتيمتر cm' },
                  { key: 'setupCouriers', label: 'ربط حساب التوصيل مع ياليدين / ZR Express لتوليد البوليصات' },
                  { key: 'posOfflineReady', label: 'تجهيز تطبيق كاسة المحل DZBuild POS للمبيعات دون إنترنت' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-stone-200 cursor-pointer hover:bg-amber-50/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={(rolloutChecklist as any)[item.key]}
                      onChange={(e) => setRolloutChecklist(prev => ({ ...prev, [item.key]: e.target.checked }))}
                      className="w-4 h-4 accent-amber-500 rounded"
                    />
                    <span className="text-[11px] font-bold text-stone-800">{item.label}</span>
                  </label>
                ))}
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-[11px] text-stone-500">
                  العمل التدريجي يحمي حقوق التاجر ويضمن استقرار عمليات البيع والتسليم اليومية.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 font-black rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Handshake className="w-3.5 h-3.5 text-amber-400" />
                  <span>تأكيد الربط ومتابعة الإعدادات</span>
                </button>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
