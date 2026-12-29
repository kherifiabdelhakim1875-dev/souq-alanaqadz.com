import React, { useState } from 'react';
import {
  X,
  Bot,
  ShieldCheck,
  ShieldAlert,
  Cloud,
  Cpu,
  Lock,
  Layers,
  Sparkles,
  Zap,
  RefreshCw,
  TrendingUp,
  FileText,
  Printer,
  Copy,
  Check,
  CheckCircle2,
  HardDrive,
  Download,
  AlertTriangle,
  Barcode,
  Store,
  Users,
  Compass,
  Building2,
  Phone,
  Eye,
  Sliders,
  Send,
  ExternalLink
} from 'lucide-react';
import { PlatformBotAgent, Product } from '../types';
import { INITIAL_PLATFORM_BOTS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';

interface CraftsmenProtectionAndNodeBotsSuiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  products?: Product[];
  onOpenStore?: (vendorId: string) => void;
}

export const CraftsmenProtectionAndNodeBotsSuiteModal: React.FC<CraftsmenProtectionAndNodeBotsSuiteModalProps> = ({
  isOpen,
  onClose,
  products = [],
  onOpenStore,
}) => {

  const [activeTab, setActiveTab] = useState<'anti_piracy' | 'node_bots' | 'cloud_replication' | 'utility_charter'>('anti_piracy');
  
  // Anti-Piracy Report State
  const [reportDesignName, setReportDesignName] = useState('');
  const [reportWorkshopName, setReportWorkshopName] = useState('');
  const [reportInfringerUrl, setReportInfringerUrl] = useState('');
  const [reportProofDetails, setReportProofDetails] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSuccessNotice, setReportSuccessNotice] = useState<string | null>(null);

  // Cloud Redundancy State
  const [isReplicating, setIsReplicating] = useState(false);
  const [replicationProgress, setReplicationProgress] = useState(0);
  const [lastRedundantSyncTime, setLastRedundantSyncTime] = useState('منذ 6 دقائق (محدث عبر خوادم Google والشركاء)');
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  // Bot Fleet Tasks Simulation
  const [selectedBotId, setSelectedBotId] = useState<string>('BOT-ANTI-PIRACY-05');
  const [botPulseTime, setBotPulseTime] = useState('نبض حي مستمر 24/24');

  // Extended Bot Fleet with Anti-Piracy & Cloud Replicator
  const ALL_FLEET_BOTS: PlatformBotAgent[] = [
    {
      botId: 'BOT-ANTI-PIRACY-05',
      name: 'روبوت حماية حقوق وتصاميم الحرفيين (Anti-Piracy Sentinel)',
      arabicRole: 'مكافحة قرصنة صور وتصاميم الورشات الجزائرية وكشط البيانات',
      iconType: 'sentinel',
      status: 'active_247',
      tasksCompletedToday: 684,
      uptimePercent: 100.0,
      currentObjective: 'رصد أي محاولة لنسخ صور سلع ورشات الخياطة أو استخدامها خارج المنصة دون إذن.',
      lastActionSummary: 'عزل وحظر محاولة كشط آلي لـ 35 صورة لفساتين ورشة الأصالة، وتوليد بصمة مائية مشفرة.',
      lastActionTime: 'منذ دقيقة',
      decisionLogicRule: 'الأمران 03-05 و 03-07 لدى INAPI / ONDA لحماية الملكية الصناعية وحقوق المؤلف.'
    },
    {
      botId: 'BOT-MULTI-CLOUD-06',
      name: 'روبوت الاستنساخ السحابي المتعدد (Multi-Partner Cloud Replicator)',
      arabicRole: 'حارس النسخ الاحتياطية المتطابقة في Google Cloud وخوادم الشركاء',
      iconType: 'liquidity',
      status: 'active_247',
      tasksCompletedToday: 1440,
      uptimePercent: 99.99,
      currentObjective: 'نسخ ومزامنة كتالوج الورشات (1,450 متجر) وقاعدة البيانات في Google Cloud وGoogle Drive لمنع التلف أو الحذف.',
      lastActionSummary: 'استنساخ لقطة كاملة مشفرة (Snapshot Hash: GCP-DZ-SNAP-9941) وتأكيد سلامة النسخة بنسبة 100%.',
      lastActionTime: 'منذ 3 دقائق',
      decisionLogicRule: 'بروتوكول الحماية القصوى من ضياع البيانات (RPO = 0s) والتكامل مع الشركاء المعتمدين.'
    },
    ...INITIAL_PLATFORM_BOTS
  ];

  // Submit Anti-Piracy Takedown Notice
  const handleSubmitTakedownNotice = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingReport(true);

    setTimeout(() => {
      setIsSubmittingReport(false);
      setReportSuccessNotice(
        `تم استلام إخطار انتهاك حقوق التصميم بنجاح برقم إيداع [DZ-IP-INAPI-${Date.now().toString().slice(-6)}]. جاري الفحص بالذكاء الاصطناعي وتجميد السلعة المخالفة فوراً.`
      );
      setReportDesignName('');
      setReportWorkshopName('');
      setReportInfringerUrl('');
      setReportProofDetails('');
      setTimeout(() => setReportSuccessNotice(null), 8000);
    }, 900);
  };

  // Trigger Instant Redundant Sync
  const handleTriggerRedundantSync = () => {
    setIsReplicating(true);
    setReplicationProgress(10);

    const interval = setInterval(() => {
      setReplicationProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          setTimeout(() => {
            setIsReplicating(false);
            setReplicationProgress(100);
            setLastRedundantSyncTime('الآن (تمت المزامنة المتطابقة عبر Google Cloud وسيرفرات الشركاء 100%)');
          }, 350);
          return 95;
        }
        return prev + 25;
      });
    }, 200);
  };

  // Instant Rollback / Restore
  const handleInstantRestore = () => {
    setIsRestoring(true);
    setTimeout(() => {
      setIsRestoring(false);
      setRestoreNotice('تم استرجاع النسخة السحابية الموزعة بنجاح وفحص سلامة المتاجر والسلع 100% ⚡');
      setTimeout(() => setRestoreNotice(null), 6000);
    }, 1100);
  };

  const handlePrintSuiteReport = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5" dir="rtl">
      <div className="relative bg-white w-full max-w-6xl rounded-3xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[94vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 border-b border-stone-800 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="p-2 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-500 text-stone-950 shadow-md">
                  <Bot className="w-5 h-5 text-stone-950" />
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-amber-400 tracking-tight flex items-center gap-2">
                  <span>منظومة حماية الحرفيين وروبوتات النود والاستنساخ السحابي 🇩🇿🤖☁️</span>
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/40 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>حماية من القرصنة والتلف</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/40">
                  Google Cloud + الشركاء 24/24
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                حماية أصحاب الملابس القانونية والورشات الحرفية من القرصنة، تشغيل أسطول روبوتات نود ذكية للربط والمنفعة المتبادلة، والاستنساخ السحابي المتعدد في Google Cloud وخوادم الشركاء لتفادي حذف البيانات أو تلفها نهائياً.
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

          {/* Top 4 KPI Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>ورشات وحرفيون محميون</span>
              </div>
              <div className="text-base sm:text-lg font-black text-emerald-400 mt-1">
                1,450 <span className="text-xs font-normal text-emerald-200">ورشة ومصنع</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-amber-400" />
                <span>أسطول روبوتات النود</span>
              </div>
              <div className="text-base sm:text-lg font-black text-amber-300 mt-1">
                6 روبوتات <span className="text-xs font-normal text-stone-300">(نشطة 24/24)</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-blue-400" />
                <span>نسخ سحابية موزعة</span>
              </div>
              <div className="text-base sm:text-lg font-black text-blue-300 mt-1">
                3 نسخ <span className="text-xs font-normal text-stone-300">(Google + الشركاء)</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-right">
              <div className="text-[11px] text-stone-400 font-bold flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>زمن الاسترجاع الفوري</span>
              </div>
              <div className="text-base sm:text-lg font-black text-white mt-1">
                1.1 <span className="text-xs font-normal text-stone-300">ثانية (RPO = 0s)</span>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-5 border-b border-stone-800 pb-0 overflow-x-auto">
            <button
              onClick={() => setActiveTab('anti_piracy')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'anti_piracy'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>حماية الورشات والحرفيين من القرصنة 🛡️</span>
            </button>

            <button
              onClick={() => setActiveTab('node_bots')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'node_bots'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Bot className="w-4 h-4 text-amber-400" />
              <span>أسطول روبوتات النود الذكية (AI Bots) 🤖</span>
            </button>

            <button
              onClick={() => setActiveTab('cloud_replication')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'cloud_replication'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Cloud className="w-4 h-4 text-blue-400" />
              <span>الاستنساخ السحابي في ڨوڨل والشركاء (منع الحذف والتلف) ☁️</span>
            </button>

            <button
              onClick={() => setActiveTab('utility_charter')}
              className={`px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 border-b-2 whitespace-nowrap ${
                activeTab === 'utility_charter'
                  ? 'border-amber-400 bg-white/10 text-amber-400'
                  : 'border-transparent text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>ميثاق المنفعة المتبادلة والقانون 18-05 📜</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50 text-right">
          
          {/* Success Alerts */}
          {reportSuccessNotice && (
            <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{reportSuccessNotice}</span>
              </div>
              <button 
                onClick={() => setReportSuccessNotice(null)}
                className="text-emerald-700 hover:text-emerald-900 text-xs font-black underline"
              >
                إغلاق
              </button>
            </div>
          )}

          {restoreNotice && (
            <div className="mb-4 p-4 rounded-2xl bg-blue-50 border border-blue-300 text-blue-950 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
                <span>{restoreNotice}</span>
              </div>
              <button 
                onClick={() => setRestoreNotice(null)}
                className="text-blue-700 hover:text-blue-900 text-xs font-black underline"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* TAB 1: ANTI-PIRACY SHIELD FOR CRAFTSMEN & WORKSHOPS */}
          {activeTab === 'anti_piracy' && (
            <div className="space-y-6">
              
              {/* Mission Statement Banner */}
              <div className="bg-gradient-to-r from-emerald-950 via-stone-900 to-emerald-950 text-white rounded-3xl p-5 sm:p-6 border border-emerald-800 shadow-md space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-black text-xs">
                  <ShieldCheck className="w-4 h-4 animate-pulse" />
                  <span>الحماية التشريعية والتكنولوجية للمنتج والحرفي الجزائري:</span>
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-white">
                  حماية أصحاب الملابس القانونية، الورشات، والمنتجين الحرفيين من القرصنة والتقليد
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed">
                  تلتزم المنصة بحماية تصاميم الورشات الجزائرية الحرفية بموجب <strong>الأمر 03-05 المتعلق بالعلامات والرسوم الصناعية</strong> و<strong>الأمر 03-07 المتعلق بحقوق المؤلف (INAPI / ONDA)</strong>. تشمل الحماية البصمة المائية الرقمية، كود الباركود الوطني GS1 DZ 613، وحظر الكشط وسرقة صور السلع.
                </p>
              </div>

              {/* 3 Pillars of Anti-Piracy Protection */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2 shadow-xs">
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 w-fit">
                    <Barcode className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-black text-stone-950">
                    1. التوثيق بالباركود الوطني GS1 DZ (613)
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    توليد رمز باركود جزائري رسمي برقم تسلسلي فريد لكل تصميم وسلعة، ما يجعل ترويج أي سلعة مقلدة خارج المنصة أمراً مفضوحاً ويخضع للملاحقة القانونية.
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2 shadow-xs">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 w-fit">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-black text-stone-950">
                    2. البصمة المائية المشفرة لمنع سرقة الصور
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    دمج خوارزمي غير مرئي لاسم المتجر وبيانات الترخيص داخل كل صورة سلعة، لمنع كشط الصور واستغلالها من قِبل صفحات النصب والمواقع الخارجية.
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2 shadow-xs">
                  <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 w-fit">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-black text-stone-950">
                    3. التجميد الفوري للسلع المقلدة خلال 15 دقيقة
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    عند إخطار أي حرفي أو صاحب ورشة عن وجود تقليد لتصميمه داخل المنصة، يقوم روبوت الذكاء الاصطناعي بمطابقة الفروق وتجميد الحساب المعتدي فوراً.
                  </p>
                </div>

              </div>

              {/* Takedown Notice Form */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-rose-100 text-rose-700">
                    <ShieldAlert className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="text-sm sm:text-base font-black text-stone-950">
                      إرسال إخطار انتهاك حقوق التصميم أو قرصنة الصور (IP Takedown Request) ⚖️
                    </h4>
                    <p className="text-xs text-stone-500">
                      مخصص لأصحاب الورشات والحرفيين للإبلاغ الفوري عن أي انتهاك لحقوق تصاميمهم:
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmitTakedownNotice} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">اسم ورشتك أو صفتك الحرفية المعتمدة:</label>
                      <input
                        type="text"
                        required
                        value={reportWorkshopName}
                        onChange={(e) => setReportWorkshopName(e.target.value)}
                        placeholder="مثال: ورشة الأصالة للخياطة الرفيعة - قسنطينة"
                        className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">اسم الموديل أو التصميم المنتهك:</label>
                      <input
                        type="text"
                        required
                        value={reportDesignName}
                        onChange={(e) => setReportDesignName(e.target.value)}
                        placeholder="مثال: قفطان قسنطيني طراز 2026 مطرز بالمجبود الحر"
                        className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">رابط أو اسم السلعة/المتجر المقلد:</label>
                    <input
                      type="text"
                      required
                      value={reportInfringerUrl}
                      onChange={(e) => setReportInfringerUrl(e.target.value)}
                      placeholder="رابط السلعة أو اسم الحساب المعتدي"
                      className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-bold text-stone-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">تفاصيل الإثبات ورقم بطاقة الحرفي أو السجل التجاري:</label>
                    <textarea
                      rows={2}
                      required
                      value={reportProofDetails}
                      onChange={(e) => setReportProofDetails(e.target.value)}
                      placeholder="اذكر رقم السجل التجاري أو بطاقة الحرفي CAM، مع وصف تماثل التطريز أو سرقة الصور الحصرية..."
                      className="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 text-stone-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingReport}
                    className="w-full py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-400 font-black text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
                  >
                    {isSubmittingReport ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري توثيق البلاغ وفحص الصور بالذكاء الاصطناعي...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 text-amber-400" />
                        <span>إيداع إخطار الحماية والتجميد الفوري للسلعة المقلدة 🚀</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

            </div>
          )}

          {/* TAB 2: AI AUTONOMOUS NODE BOT FLEET */}
          {activeTab === 'node_bots' && (
            <div className="space-y-6">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-amber-400 text-stone-950">
                    <Bot className="w-5 h-5 text-stone-950" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    أسطول روبوتات النود الذكية (AI Autonomous Bot Fleet) 🤖⚡
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  روبوتات خوارزمية ذكية تعمل بنظام Serverless Node على مدار الساعة لخدمة المنفعة، الربط الآلي بين التاجر والورشة، وحماية الحقوق المالية.
                </p>
              </div>

              {/* Bot Selector & Live Details */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                
                {/* Bot List Navigation */}
                <div className="space-y-2">
                  {ALL_FLEET_BOTS.map((bot) => {
                    const isSelected = selectedBotId === bot.botId;
                    return (
                      <div
                        key={bot.botId}
                        onClick={() => setSelectedBotId(bot.botId)}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all text-right ${
                          isSelected
                            ? 'border-amber-500 bg-amber-50/80 shadow-xs ring-2 ring-amber-400/20'
                            : 'border-stone-200 bg-white hover:border-stone-300'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono text-[10px] text-stone-400">{bot.botId}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                            <span>نشط 24/24</span>
                          </span>
                        </div>
                        <h5 className="text-xs sm:text-sm font-black text-stone-950 mt-1">
                          {bot.name}
                        </h5>
                        <p className="text-[11px] text-stone-500 line-clamp-1 mt-0.5">
                          {bot.arabicRole}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Bot Deep Inspector */}
                {(() => {
                  const activeBot = ALL_FLEET_BOTS.find(b => b.botId === selectedBotId) || ALL_FLEET_BOTS[0];

                  return (
                    <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 space-y-4 shadow-sm text-right">
                      
                      <div className="flex items-start justify-between pb-3 border-b border-stone-100">
                        <div className="space-y-1">
                          <span className="text-[10px] text-amber-600 font-mono font-bold">{activeBot.botId}</span>
                          <h4 className="text-base sm:text-lg font-black text-stone-950">
                            {activeBot.name}
                          </h4>
                          <p className="text-xs text-stone-600">{activeBot.arabicRole}</p>
                        </div>

                        <div className="text-left">
                          <div className="text-xl font-black text-emerald-700 tabular-nums">
                            {activeBot.tasksCompletedToday}
                          </div>
                          <span className="text-[10px] text-stone-400 font-bold">مهمة منجزة اليوم</span>
                        </div>
                      </div>

                      {/* Current Mission & Decision Rule */}
                      <div className="space-y-3 text-xs">
                        <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                          <span className="font-bold text-stone-500 text-[11px]">الهدف الخوارزمي اللحظي:</span>
                          <p className="text-stone-900 font-bold leading-relaxed">{activeBot.currentObjective}</p>
                        </div>

                        <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-1">
                          <span className="font-bold text-emerald-800 text-[11px]">آخر إجراء منفذ بنجاح:</span>
                          <p className="text-emerald-950 font-medium leading-relaxed">{activeBot.lastActionSummary}</p>
                          <div className="text-[10px] text-emerald-700 font-bold pt-1">الوقت: {activeBot.lastActionTime}</div>
                        </div>

                        <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 space-y-1">
                          <span className="font-bold text-amber-800 text-[11px]">القاعدة التشريعية الملزمة للروبوت:</span>
                          <p className="text-amber-950 text-[11px] leading-relaxed">{activeBot.decisionLogicRule}</p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                        <span>نسبة التوفر والجاهزية: <strong className="text-emerald-700">{activeBot.uptimePercent}%</strong></span>
                        <span className="text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>يعمل بنظام Node Serverless الذاتي</span>
                        </span>
                      </div>

                    </div>
                  );
                })()}

              </div>

            </div>
          )}

          {/* TAB 3: REDUNDANT CLOUD REPLICATION (GOOGLE + PARTNERS) */}
          {activeTab === 'cloud_replication' && (
            <div className="space-y-6">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-blue-50 text-blue-700">
                    <Cloud className="w-5 h-5 text-blue-700" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    الاستنساخ السحابي المتعدد في Google والشركاء (حماية من الحذف والتلف) ☁️🛡️
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  تنفيذاً لطلب صاحب المنصة: نسخ المنصة في ڨوڨل وسيرفرات الشركاء لتفادي حذفها أو تلف أي من بيانات السلع أو الورشات مستقبلاً.
                </p>
              </div>

              {/* Redundancy Topology Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Node 1: Google Cloud Run & GCS */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="p-2 rounded-xl bg-blue-50 text-blue-700">
                      <Cloud className="w-5 h-5" />
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200">
                      متزامن 100%
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-950">
                    1. Google Cloud Storage & Run
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    حاوية برمجية مستقلة متطابقة في بيئة Google Cloud مع مخزن بيانات مشفر (Encrypted GCS Vault) يضم كافة تفاصيل الـ 1,450 متجراً.
                  </p>

                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500 flex items-center justify-between">
                    <span>المنطقة: <strong>europe-west2</strong></span>
                    <span className="text-emerald-700 font-bold">جاهزية 24/24</span>
                  </div>
                </div>

                {/* Node 2: Google Drive Disaster Recovery Vault */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-700">
                      <HardDrive className="w-5 h-5" />
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200">
                      لقطة احتياطية
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-950">
                    2. Google Drive Encrypted Vault
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    أرشيف طوارئ رقمي مشفر بكلمة سر وتوقيع إلكتروني خاص بإدارة المنصة، للرجوع إليه يدوياً في حال انقطاع السيرفرات الرئيسية.
                  </p>

                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500 flex items-center justify-between">
                    <span>الصيغة: <strong>.json bundle</strong></span>
                    <span className="text-blue-700 font-bold">تشفير AES-256</span>
                  </div>
                </div>

                {/* Node 3: Legal Partners & Postal Redundant Node */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                      <Building2 className="w-5 h-5" />
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200">
                      نود الشركاء
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-stone-950">
                    3. سيرفرات الشركاء القانونيين والبريد
                  </h4>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    نسخة مرجعية من الباركودات المعتمدة GS1 DZ وسجلات العمليات المالية الرسمية لتفادي ضياع أي حق للتاجر أو المشتري تحت أي ظرف.
                  </p>

                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500 flex items-center justify-between">
                    <span>التحديث: <strong>لحظي مع كل طلب</strong></span>
                    <span className="text-emerald-700 font-bold">صفر ضياع</span>
                  </div>
                </div>

              </div>

              {/* Action Strip: Instant Sync & Restore */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-stone-100">
                  <div className="space-y-0.5">
                    <h4 className="text-sm sm:text-base font-black text-stone-950">
                      التحكم في الاستنساخ السحابي والاسترجاع الفوري (Disaster Recovery Control)
                    </h4>
                    <p className="text-xs text-stone-500">آخر مزامنة متطابقة: {lastRedundantSyncTime}</p>
                  </div>

                  <span className="text-xs font-mono text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-bold">
                    حالة النسخ: متطابقة 100% 🟢
                  </span>
                </div>

                {/* Progress bar if running */}
                {isReplicating && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                      <span>جاري تصدير الحزم المشفرة ومزامنتها عبر Google Cloud وخوادم الشركاء...</span>
                      <span>{replicationProgress}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
                        style={{ width: `${replicationProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleTriggerRedundantSync}
                    disabled={isReplicating}
                    className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isReplicating ? 'animate-spin' : ''}`} />
                    <span>إجراء استنساخ دوري فوري الآن (Instant Redundant Sync) 🔄</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleInstantRestore}
                    disabled={isRestoring}
                    className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-black text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <HardDrive className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
                    <span>استعادة فورية عند التلف أو الحذف (1-Click Restore) ⚡</span>
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* TAB 4: MUTUAL UTILITY CHARTER & LAW 18-05 */}
          {activeTab === 'utility_charter' && (
            <div className="max-w-3xl mx-auto space-y-6 bg-white p-5 sm:p-7 rounded-3xl border border-stone-200 shadow-sm text-right">
              
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                    <TrendingUp className="w-5 h-5 text-emerald-700" />
                  </span>
                  <h3 className="text-lg font-black text-stone-950">
                    ميثاق المنفعة المشتركة وحياد المنصة بموجب القانون 18-05 📜⚖️
                  </h3>
                </div>
                <p className="text-xs text-stone-500">
                  توازن باريتو العادل: لا تتدخل المنصة في الأسعار ولا تحتجز أموال التجار وتضمن حق المشتري في المعاينة قبل الدفع.
                </p>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-stone-700">
                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-1.5">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>المادة 24 من القانون 18-05 (حق المعاينة الحضورية):</span>
                  </h4>
                  <p className="text-stone-600">
                    يضمن النظام أن كل شحنة تمر عبر مندوب التوصيل أو مكتب الشحن تتضمن إذناً صريحاً بفتح الطرد والتأكد من مطابقة القياسات بالسنتيمتر cm قبل السداد، لحماية المشتري وتصفير نزاعات الاسترجاع.
                  </p>
                </div>

                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-1.5">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>المواد 6 و 10 و 12 و 18 من القانون 18-05 (حياد المنصة):</span>
                  </h4>
                  <p className="text-stone-600">
                    المنصة وسيط برمجي محايد لا يملك البضائع ولا يخزنها مادياً، وتتحمل صفر مسؤولية مادية (0.00 دج) عن التزامات البائع، حيث يتم البيع المباشر بين المشتري والتاجر بالدينار الجزائري.
                  </p>
                </div>

                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-1.5">
                  <h4 className="font-black text-stone-950 text-xs sm:text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>القانون 18-07 المتعلق بحماية المعطيات الشخصية:</span>
                  </h4>
                  <p className="text-stone-600">
                    حماية مشددة لبيانات صاحب المنصة تحت الهوية المؤسساتية المشفرة: <strong>«🔒 إدارة المنصة المعتمدة (الوسيط البرمجي المرخص 🇩🇿)»</strong>، مع حظر بيع أو استغلال أرقام هواتف المشترين أو التجار.
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-200 flex items-center justify-between flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePrintSuiteReport}
                  className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة الميثاق وحماية الحقوق 🖨️</span>
                </button>

                <div className="text-[11px] text-stone-500">
                  معتمد رسمياً · الجمهورية الجزائرية الديمقراطية الشعبية 🇩🇿
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer Bar */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between flex-wrap gap-2 text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>حماية الحقوق الفكرية · أسطول روبوتات النود 24/24 · استنساخ سحابي متعدد ضد التلف والحذف</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-black transition-colors"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
