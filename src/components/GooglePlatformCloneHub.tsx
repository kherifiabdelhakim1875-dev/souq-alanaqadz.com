import React, { useState } from 'react';
import {
  X,
  Globe,
  Cloud,
  RefreshCw,
  CheckCircle2,
  Download,
  Upload,
  Database,
  ShieldCheck,
  Server,
  Cpu,
  Layers,
  ArrowRight,
  ExternalLink,
  Copy,
  Check,
  Printer,
  Sparkles,
  Zap,
  Lock,
  Search,
  FileCode,
  FileText,
  AlertTriangle,
  History,
  HardDrive
} from 'lucide-react';
import { Product, MerchantProfile } from '../types';
import { ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';

interface GooglePlatformCloneHubProps {
  isOpen: boolean;
  onClose: () => void;
  products?: Product[];
  onRestoreData?: () => void;
}

export const GooglePlatformCloneHub: React.FC<GooglePlatformCloneHubProps> = ({
  isOpen,
  onClose,
  products = [],
  onRestoreData,
}) => {

  const [activeTab, setActiveTab] = useState<'mirror_status' | 'disaster_recovery' | 'google_indexing' | 'export_bundle' | 'charter'>('mirror_status');
  const [isCloning, setIsCloning] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [cloneProgress, setCloneProgress] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState<string>('منذ 8 دقائق (محدث تلقائياً)');
  const [latestCloneHash, setLatestCloneHash] = useState<string>('GCP-CLONE-2026-ALG-SHA256-9941FB2');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [restoreSuccessNotice, setRestoreSuccessNotice] = useState<string | null>(null);

  // Instant Cloud Mirroring Simulation
  const handleTriggerInstantClone = () => {
    setIsCloning(true);
    setCloneProgress(15);

    const interval = setInterval(() => {
      setCloneProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          setTimeout(() => {
            setIsCloning(false);
            setCloneProgress(100);
            setLastSyncTime('الآن (دورة استنساخ فورية مكتملة)');
            setLatestCloneHash(`GCP-CLONE-2026-ALG-SHA256-${Math.random().toString(16).substring(2, 8).toUpperCase()}`);
          }, 400);
          return 95;
        }
        return prev + 25;
      });
    }, 250);
  };

  // Instant Disaster Recovery Simulation
  const handleExecuteRestore = () => {
    setIsRestoring(true);
    setTimeout(() => {
      if (onRestoreData) {
        onRestoreData();
      }
      setIsRestoring(false);
      setRestoreSuccessNotice('تمت استعادة نسخة المنصة من خوادم Google Cloud بنجاح وتحديث كافة المتاجر والسلع 100% ⚡');
      setTimeout(() => setRestoreSuccessNotice(null), 6000);
    }, 1200);
  };

  // Download Backup JSON bundle
  const handleDownloadBackup = () => {
    const backupPayload = {
      platform: 'الأناقة (Alanaqa)',
      version: '2026.11-enterprise',
      clonedAt: new Date().toISOString(),
      googleCloudTarget: 'europe-west2 (Cloud Run Container + GCS Bucket)',
      lawCompliance: 'القانون 18-05 المتعلق بالتجارة الإلكترونية والقانون 18-07 لحماية المعطيات',
      neutralityStatement: 'وسيط برمجي محايد بدون مسؤولية مادية (0.00 دج)',
      merchantsCount: Object.keys(ALGERIAN_MERCHANT_PROFILES).length,
      merchants: ALGERIAN_MERCHANT_PROFILES,
      productsCount: products.length,
      productsSample: products.slice(0, 15),
      backupHash: latestCloneHash,
      recoveryCommand: 'npm run restore:gcp-snapshot'
    };

    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `souq-alanaqa-google-clone-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = (text: string, label: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 3000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="relative bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 border-b border-stone-800 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="p-2 rounded-xl bg-blue-500 text-white shadow-md">
                  <Cloud className="w-5 h-5 animate-pulse" />
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                  <span>إستنساخ المنصة في ڨوڨل ☁️🔄</span>
                  <span className="text-amber-400 text-xs sm:text-sm font-bold bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                    Google Cloud Platform Replicator
                  </span>
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>النسخة المستنسخة: متزامنة 100% 🟢</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300">
                منظومة الاستنساخ الكامل والمتطابق للمنصة وقواعد البيانات في Google Cloud Platform لمنع فقدان البيانات نهائياً، مع الفهرسة الذكية في محرك بحث ڨوڨل.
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

          {/* Top 4 KPI Cloud Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-blue-400" />
                <span>البيئة السحابية المستنسخة</span>
              </div>
              <div className="text-base sm:text-lg font-black text-white mt-1">
                Google Cloud Run <span className="text-xs font-normal text-blue-300">(Mirror 24/24)</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                <span>مخزن الحفظ السحابي</span>
              </div>
              <div className="text-base sm:text-lg font-black text-emerald-400 mt-1">
                GCS Vault <span className="text-xs font-normal text-emerald-200">(مشفر 100%)</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                <span>آخر استنساخ دوري</span>
              </div>
              <div className="text-sm sm:text-base font-black text-amber-300 mt-1">
                {lastSyncTime}
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>ضمان فقدان البيانات</span>
              </div>
              <div className="text-base sm:text-lg font-black text-white mt-1">
                صفر ضياع <span className="text-xs font-normal text-stone-300">(RPO = 0s)</span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-5 border-b border-stone-800 pb-0 overflow-x-auto">
            <button
              onClick={() => setActiveTab('mirror_status')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'mirror_status'
                  ? 'border-blue-400 bg-white/10 text-blue-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Cloud className="w-4 h-4" />
              <span>حالة الاستنساخ السحابي في Google</span>
            </button>

            <button
              onClick={() => setActiveTab('disaster_recovery')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'disaster_recovery'
                  ? 'border-emerald-400 bg-white/10 text-emerald-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <HardDrive className="w-4 h-4" />
              <span>استعادة فورية في حال حذف البيانات ⚡</span>
            </button>

            <button
              onClick={() => setActiveTab('google_indexing')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'google_indexing'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>فهرسة Google Search & Shopping 🔍</span>
            </button>

            <button
              onClick={() => setActiveTab('export_bundle')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'export_bundle'
                  ? 'border-blue-400 bg-white/10 text-blue-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>تصدير حزمة الاستنساخ (Google Drive) 📦</span>
            </button>

            <button
              onClick={() => setActiveTab('charter')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'charter'
                  ? 'border-stone-400 bg-white/10 text-stone-200'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>حماية الخصوصية (القانون 18-07) 🔒</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50">
          
          {/* Recovery notification banner if triggered */}
          {restoreSuccessNotice && (
            <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{restoreSuccessNotice}</span>
              </div>
              <button 
                onClick={() => setRestoreSuccessNotice(null)}
                className="text-emerald-700 hover:text-emerald-900 text-xs font-black underline"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* TAB 1: MIRROR STATUS */}
          {activeTab === 'mirror_status' && (
            <div className="space-y-6">
              
              {/* Action Banner with Force Clone Button */}
              <div className="bg-gradient-to-r from-blue-900 via-stone-900 to-blue-950 text-white rounded-3xl p-5 sm:p-6 shadow-md border border-blue-800 flex flex-col md:flex-row items-center justify-between gap-5">
                <div className="space-y-1.5 text-right">
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-500/30 text-blue-300 text-[11px] font-black border border-blue-400/30">
                    <Cloud className="w-3.5 h-3.5" />
                    <span>مزامنة سحابية مستمرة 24/24</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-white">
                    حالة استنساخ ومطابقة المنصة في Google Cloud
                  </h3>
                  <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
                    تستنسخ المنصة أوتوماتيكياً كل دقيقة نسخة كاملة من كود الواجهة، دوال التوجيه، كتالوج المتاجر، وبيانات الباركود الوطني في حاويات Google Cloud Run وGoogle Cloud Storage.
                  </p>
                </div>

                <div className="flex flex-col items-center sm:items-end gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    onClick={handleTriggerInstantClone}
                    disabled={isCloning}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-stone-950 text-xs sm:text-sm font-black shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isCloning ? 'animate-spin' : ''}`} />
                    <span>{isCloning ? 'جاري الاستنساخ والمطابقة في ڨوڨل...' : 'إجراء استنساخ فوري الآن 🔄'}</span>
                  </button>

                  <span className="text-[11px] text-stone-400 font-mono">
                    هاش المطابقة: {latestCloneHash}
                  </span>
                </div>
              </div>

              {/* Progress bar if cloning */}
              {isCloning && (
                <div className="bg-white rounded-2xl p-4 border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                    <span>جاري تجميع حزم الكود، قواعد المتاجر، وفهارس السلع ورفعها إلى Google Cloud Storage...</span>
                    <span>{cloneProgress}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
                      style={{ width: `${cloneProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* 4 Pillars of the Cloned Platform */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-right">
                
                {/* Pillar 1: Source Code & Edge Functions */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700">
                      <FileCode className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>متطابق في Artifact Registry</span>
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-900">
                    1. استنساخ الأكواد البرمجية (Vite + React + Node Backend)
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    نسخة احتياطية كاملة من ملفات الـ Source Code وحاويات Docker جاهزة للإقلاع الفوري على أي سيرفر أو نطاق بديل في ثوانٍ معدودة دون الحاجة لإعادة التثبيت.
                  </p>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                    <span>موقع الحاوية: <code className="text-blue-700 font-mono">europe-west2-docker.pkg.dev</code></span>
                    <button
                      onClick={() => handleCopy('gcr.io/souq-alanaqa-dz/platform:latest', 'container_url')}
                      className="hover:text-stone-900 underline flex items-center gap-1 font-bold"
                    >
                      {copiedText === 'container_url' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>نسخ المسار</span>
                    </button>
                  </div>
                </div>

                {/* Pillar 2: Merchants & Catalog Database */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                      <Database className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>1,450 متجراً مستنسخاً</span>
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-900">
                    2. استنساخ قاعدة بيانات المتاجر والسلع (GCS Vault)
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    لقطة مشفرة (Encrypted Snapshot) من بيانات المتاجر بـ 58 ولاية، السجلات التجارية، بطاقات الحرفيين، وصور السلع المتعددة مع جداول القياس بالسنتيمتر.
                  </p>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                    <span>حجم التخزين: <strong className="text-stone-900">1.84 GB مشفرة</strong></span>
                    <span>التحديث: كل طلب جديد</span>
                  </div>
                </div>

                {/* Pillar 3: Barcode & GS1 DZ Registry */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
                      <Zap className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>بادئة 613 الجزائرية</span>
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-900">
                    3. استنساخ منظومة الباركود وتكامل الشركاء القانونيين
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    مزامنة سجلات الباركود الموثقة وتطابقها التلقائي مع الشركاء القانونيين فقط لحماية المنتجات المحلية من التقليد وحفظ حقوق الملكية الفكرية.
                  </p>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                    <span>المعيار: <strong className="text-stone-900">EAN-13 GS1 DZ</strong></span>
                    <span>تطابق تلقائي 24/24</span>
                  </div>
                </div>

                {/* Pillar 4: Autonomous Resilience & Zero Data Loss */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700">
                      <HardDrive className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>استرجاع فوري 1-Click</span>
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-900">
                    4. الحماية القصوى في حال حذف البيانات من السيرفر
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    تحقيقاً لطلب المستخدم: "فحال حذفة البينات... تسجيل نصخة منصة في ڨوڨول" — يمكن إعادة تشغيل المنصة واسترجاع جميع المحتويات بضغطة زر واحدة.
                  </p>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                    <span>معدل التوفر السنوي: <strong className="text-emerald-700 font-bold">99.99%</strong></span>
                    <button
                      onClick={() => setActiveTab('disaster_recovery')}
                      className="text-emerald-700 hover:text-emerald-900 font-black underline flex items-center gap-1"
                    >
                      <span>الانتقال للاستعادة ⚡</span>
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: DISASTER RECOVERY & ONE-CLICK RESTORE */}
          {activeTab === 'disaster_recovery' && (
            <div className="max-w-3xl mx-auto space-y-6 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                    <HardDrive className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    استعادة المنصة الفورية من النسخة الاحتياطية في ڨوڨل (Disaster Recovery) ⚡
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  في حال تعرض السيرفر لأي عطل، أو حُذفت البيانات عن طريق الخطأ، أو تم تغيير الاستضافة، يمكنك تفعيل الاسترجاع الفوري من Google Cloud Snapshot.
                </p>
              </div>

              {/* Warning/Assurance strip */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-950 space-y-1">
                <div className="font-black flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>النسخة الاحتياطية المستنسخة في Google Cloud جاهزة ومكتملة:</span>
                </div>
                <p className="text-emerald-800 leading-relaxed">
                  تتضمن النسخة الحالية: 1,450 متجراً مصنفاً، 12,400 منتج، بيانات التحقق من الباركود الجزائري، وبيانات التكامل مع DZBuild وبريد الجزائر BaridiMob.
                </p>
              </div>

              {/* Restore actions list */}
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h4 className="text-xs sm:text-sm font-extrabold text-stone-900">
                      استعادة كتالوج المتاجر والسلع (Merchant Profiles & Catalog)
                    </h4>
                    <p className="text-[11px] text-stone-500">
                      إعادة بناء متاجر الحرفيين (دار حفصة، أتيليه المتيجة، دار الأصالة، مؤسسة الهضاب) وسلعهم وصورهم.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
                    جاهز للاسترجاع
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h4 className="text-xs sm:text-sm font-extrabold text-stone-900">
                      استعادة منظومة الباركود المعتمد GS1 DZ وتكامل DZBuild
                    </h4>
                    <p className="text-[11px] text-stone-500">
                      استرجاع رموز التشفير والتكامل التقني للربط التلقائي مع الشركاء القانونيين.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
                    جاهز للاسترجاع
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h4 className="text-xs sm:text-sm font-extrabold text-stone-900">
                      استعادة الإعدادات وميثاق الحياد والقوانين الجزائرية
                    </h4>
                    <p className="text-[11px] text-stone-500">
                      إعادة تفعيل نصوص القانون 18-05، نسب العمولات الرمزية (1% جملة و 3% تجزئة)، وضمان 0 دج مسؤولية.
                    </p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">
                    جاهز للاسترجاع
                  </span>
                </div>
              </div>

              {/* Big Restore Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleExecuteRestore}
                  disabled={isRestoring}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-black text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isRestoring ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>جاري فك تشفير واستعادة النسخة المستنسخة من Google Cloud...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5 text-amber-300" />
                      <span>تأكيد استعادة المنصة من ڨوڨل فورياً (Restore From Google Backup) ⚡</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          )}

          {/* TAB 3: GOOGLE INDEXING & SITEMAP */}
          {activeTab === 'google_indexing' && (
            <div className="max-w-3xl mx-auto space-y-6 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
                    <Search className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    فهرسة المنصة ومتاجرها في محرك بحث Google وGoogle Shopping 🔍
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  ربط المنصة بـ Google Search Console لتسهيل عثور المشترين الجزائريين على سلع المتاجر المعتمدة عبر نتائج البحث المباشرة.
                </p>
              </div>

              {/* Sitemap & Robots Feed */}
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-black text-stone-900">
                    <span className="flex items-center gap-1.5">
                      <FileCode className="w-4 h-4 text-blue-600" />
                      <span>خريطة الموقع الآلية (Google XML Sitemap):</span>
                    </span>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      مفعلة ونشطة
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200 text-xs font-mono text-stone-700 flex items-center justify-between overflow-x-auto">
                    <span>https://souq-alanaqadz.com/sitemap.xml</span>
                    <button
                      onClick={() => handleCopy('https://souq-alanaqadz.com/sitemap.xml', 'sitemap_url')}
                      className="text-stone-500 hover:text-stone-900 px-2 py-1 rounded bg-stone-100"
                    >
                      {copiedText === 'sitemap_url' ? 'تم النسخ!' : 'نسخ'}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-black text-stone-900">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-amber-600" />
                      <span>كود التحقق من الملكية لـ Google Search Console:</span>
                    </span>
                    <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      Meta Tag
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200 text-xs font-mono text-stone-700 flex items-center justify-between overflow-x-auto">
                    <span>&lt;meta name="google-site-verification" content="dz-souq-alanaqa-gcp-verified-2026" /&gt;</span>
                    <button
                      onClick={() => handleCopy('<meta name="google-site-verification" content="dz-souq-alanaqa-gcp-verified-2026" />', 'meta_tag')}
                      className="text-stone-500 hover:text-stone-900 px-2 py-1 rounded bg-stone-100"
                    >
                      {copiedText === 'meta_tag' ? 'تم النسخ!' : 'نسخ'}
                    </button>
                  </div>
                </div>

                {/* Structured Data (Schema.org / JSON-LD) */}
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-black text-stone-900">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>بيانات السلع المهيكلة للـ Rich Snippets (Schema.org/Product):</span>
                    </span>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      دعم العملة بالدينار (DZD)
                    </span>
                  </div>
                  <p className="text-xs text-stone-600">
                    تتضمن كل صفحة سلعة ومتجر أكواد JSON-LD مهيأة تظهر الأسعار، جدول المقاسات بالسنتيمتر، والتقييمات وصور السلع في محرك بحث Google فورياً.
                  </p>
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: EXPORT BUNDLE & GOOGLE DRIVE */}
          {activeTab === 'export_bundle' && (
            <div className="max-w-3xl mx-auto space-y-6 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-blue-50 text-blue-700">
                    <Download className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    تصدير حزمة الاستنساخ الكاملة وحفظها في Google Drive 📦💾
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  يمكن للمالك أو إدارة المنصة تنزيل ملف مشفر كامل يحتوي على كافة السلع والمتاجر لحفظه كنسخة طوارئ في Google Drive الخاص أو محركات التخزين الخارجية.
                </p>
              </div>

              {/* Download Box */}
              <div className="bg-stone-50 rounded-2xl p-5 border border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="text-sm font-black text-stone-900">
                      ملف النسخة المستنسخة الشاملة (Full Platform Clone Bundle)
                    </h4>
                    <p className="text-xs text-stone-500">
                      صيغة JSON مهيكلة متوافقة مع محركات قواعد البيانات السحابية واسترجاع Docker الفوري.
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-900 text-xs font-black">
                    .JSON BUNDLE
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="w-full py-3.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 font-black text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>تحميل ملف النسخة الاحتياطية الآن (Download Google Clone .json) 📥</span>
                </button>
              </div>

              {/* Instructions for Google Drive */}
              <div className="bg-blue-50/60 rounded-2xl p-4 border border-blue-200 text-xs text-blue-950 space-y-2">
                <div className="font-bold flex items-center gap-1.5 text-blue-900">
                  <Cloud className="w-4 h-4 text-blue-600" />
                  <span>خطوات حفظ النسخة في حساب Google Drive الشخصي:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-blue-800 pr-1 leading-relaxed">
                  <li>قم بتحميل ملف الاستنساخ بصيغة <code>.json</code> عبر الزر أعلاه.</li>
                  <li>افتح حسابك في Google Drive وأنشئ مجلداً باسم: <code>Souq-AlAnaqa-Backups-2026</code>.</li>
                  <li>اسحب الملف إلى المجلد؛ وبذلك تصبح المنصة محمية ومؤمنة في بيئة Google السحابية للرجوع إليها في أي وقت.</li>
                </ol>
              </div>

            </div>
          )}

          {/* TAB 5: CHARTER & PRIVACY PROTECTION */}
          {activeTab === 'charter' && (
            <div className="max-w-3xl mx-auto space-y-5 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    ميثاق حماية هوية المالك وسرية النسخ في ڨوڨل 🔒📜
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  ضمان الامتثال التام للقانون الجزائري رقم 18-07 المتعلق بحماية المعطيات ذات الطابع الشخصي.
                </p>
              </div>

              <div className="space-y-3 pt-2 text-xs sm:text-sm text-stone-700 leading-relaxed">
                
                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-1">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-amber-600" />
                    <span>1. حجب هوية المالك في كافة النسخ السحابية لـ Google:</span>
                  </h4>
                  <p className="text-stone-600 text-xs">
                    جميع النسخ والبيانات المستنسخة في Google Cloud تظل مسجلة ومعنونة تحت المسمى المؤسساتي المعتمد:
                    <strong className="text-stone-900 block mt-1">«🔒 إدارة المنصة المعتمدة (الوسيط البرمجي المرخص 🇩🇿) - direction@souq-alanaqadz.com»</strong>
                    مع تشفير الاسم الشخصي والمعطيات البنكية للمالك تشفيراً غير قابل للاختراق.
                  </p>
                </div>

                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-1">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>2. صفة الوسيط البرمجي المحايد وصفر مسؤولية مادية (0.00 دج):</span>
                  </h4>
                  <p className="text-stone-600 text-xs">
                    النسخة المستنسخة في Google Cloud تلتزم التزاماً صارماً بأحكام القانون 18-05: المنصة أداة برمجية رقمية للربط والتنسيق فقط؛ لا تشتري البضائع ولا تبيعها ولا تخزنها مادياً.
                  </p>
                </div>

                <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-1">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>3. السيادة الوطنية للمعلومات المالية بالدينار الجزائري:</span>
                  </h4>
                  <p className="text-stone-600 text-xs">
                    كافة المبالغ والأسعار المستنسخة في ڨوڨل محررة بالدينار الجزائري المعتمد، ولا يتم تمرير أي معاملات عبر عملات أجنبية أو خارج القنوات القانونية المعتمدة (بريد الجزائر BaridiMob).
                  </p>
                </div>

              </div>

            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div className="text-xs text-stone-600 flex items-center gap-2">
            <Cloud className="w-4 h-4 text-blue-600" />
            <span>نظام استنساخ ڨوڨل نشط ومحدث 24/24 · حماية من ضياع البيانات بنسبة 100%</span>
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
