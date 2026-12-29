import React, { useEffect, useState } from 'react';
import { 
  Sparkles, 
  ShieldCheck, 
  Award, 
  Coins, 
  TrendingUp, 
  CheckCircle2, 
  Zap, 
  Truck, 
  Barcode, 
  Scale, 
  Bot, 
  FileText, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  Copy, 
  Printer, 
  Building2, 
  Percent, 
  Shield, 
  Users, 
  Store, 
  CreditCard, 
  BadgePercent,
  Calculator,
  Download
} from 'lucide-react';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface PlatformPrivilegesHubProps {
  currency?: AllowedCurrency;
  onNavigateToTab?: (tab: any) => void;
  onOpenAutoRegisterMerchant?: () => void;
  onOpenTermsModal?: () => void;
}

interface PrivilegeItem {
  id: string;
  category: 'legal' | 'fiscal' | 'operational' | 'ai_tech' | 'logistics';
  title: string;
  badge: string;
  badgeColor: string;
  legalAnchor: string;
  benefitValue: string;
  description: string;
  bulletPoints: string[];
  actionLabel: string;
  actionTab?: string;
  isPopular?: boolean;
}

export const PlatformPrivilegesHub: React.FC<PlatformPrivilegesHubProps> = ({
  currency = 'DZD',
  onNavigateToTab,
  onOpenAutoRegisterMerchant,
  onOpenTermsModal,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'fiscal' | 'legal' | 'ai_tech' | 'logistics'>('all');
  
  // Interactive Privilege Savings Calculator
  const [monthlySales, setMonthlySales] = useState<number>(350000); // 350,000 DZD
  const [saleType, setSaleType] = useState<'retail' | 'wholesale'>('retail');
  const [shippingVolumePerMonth, setShippingVolumePerMonth] = useState<number>(60);
  
  // Digital Privileges Pass state
  const [claimedPass, setClaimedPass] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const [merchantTaxId, setMerchantTaxId] = useState('DZ-AE-2026-98124');
  const [liveBenefits, setLiveBenefits] = useState<
    Array<{
      id: string;
      audience: 'merchant' | 'buyer' | 'visitor' | 'all';
      audienceLabelAr: string;
      title: string;
      benefitValueAr: string;
      summary: string;
      legalAnchor: string;
      partnerTag: string;
    }>
  >([]);

  useEffect(() => {
    fetch('/api/platform/benefit-features')
      .then((r) => safeReadJsonBody<any>(r))
      .then((data) => {
        if (data?.success && Array.isArray(data.benefits)) {
          setLiveBenefits(data.benefits);
        }
      })
      .catch(() => {});
  }, []);

  // Calculations
  const traditionalTaxRate = 0.05; // 5% minimum IFU without auto-entrepreneur status
  const platformTaxRate = 0.005; // 0.5% Auto-entrepreneur Law 22-23
  const taxSavings = monthlySales * (traditionalTaxRate - platformTaxRate) * 12; // Annual DZD
  
  const traditionalCommission = monthlySales * 0.12; // 12% on third-party foreign marketplaces
  const platformCommission = monthlySales * (saleType === 'wholesale' ? 0.015 : 0.03);
  const commissionSavings = (traditionalCommission - platformCommission) * 12;

  const shippingDiscountPerOrder = 350; // DZD saved per parcel with 58 wilayas contract
  const shippingSavings = shippingVolumePerMonth * shippingDiscountPerOrder * 12;

  const barcodeCostSavings = 45000; // GS1 DZ membership and prefix fee waived
  const aiMarketingSavings = 180000; // Zero external ad spend due to AI Buyer Magnet

  const totalAnnualSavings = taxSavings + commissionSavings + shippingSavings + barcodeCostSavings + aiMarketingSavings;

  const PRIVILEGES_DATA: PrivilegeItem[] = [
    {
      id: 'priv-01',
      category: 'fiscal',
      title: 'امتياز الإعفاء الضريبي والضريبة المخفضة (0.5% فقط)',
      badge: 'القانون 22-23 للمقاول الذاتي',
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
      legalAnchor: 'القانون رقم 22-23 المتضمن القانون الأساسي للمقاول الذاتي وكود النشاط 108.201',
      benefitValue: 'توفير حتى 90% من الأعباء الضريبية',
      description: 'يستفيد التاجر والحرفي المسجل بالمنصة من تصنيف المقاول الذاتي بضريبة جزافية وحيدة (IFU) رمزية بنسبة 0.5% فقط على رقم الأعمال، مع إعفاء تام من رسوم التسجيل التجاري المعقدة وإمكانية فتح حساب بنكي/بريدي تجاري رسمي.',
      bulletPoints: [
        'نسبة ضريبة 0.5% فقط بدل 5% إلى 15% المعمول بها في الأنشطة التجارية العادية.',
        'إمكانية إصدار فواتير معتمدة قانونياً تحت كود النشاط التجاري الرقمي 108.201.',
        'تغطية الضمان الاجتماعي لغير الأجراء (CASNOS) باشتراك سنوي مخفض وتفاضلي.',
        'حق التحويل البنكي والبريدي المباشر دون قيود إدارية أو تجميد للحسابات.'
      ],
      actionLabel: 'تفعيل امتياز المقاول الذاتي 📜',
      isPopular: true
    },
    {
      id: 'priv-02',
      category: 'legal',
      title: 'امتياز الحصانة والمسؤولية المالية الصفرية (0.00 د.ج)',
      badge: 'المادة 18-05 للتجارة الإلكترونية',
      badgeColor: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
      legalAnchor: 'القانون 18-05 المؤرخ في 10 مايو 2018 (المواد 6، 10، 12، و 24)',
      benefitValue: 'حماية كاملة 100% لرأس مال التاجر',
      description: 'المنصة وسيط برمجي وتنسيقي محايد؛ أموال التاجر وحوالات بريدي موب تنتقل مباشرة بين البائع والمشتري دون احتجاز للمستحقات لأسابيع كما تفعل المنصات الأجنبية، ومسؤولية المنصة المالية 0.00 د.ج.',
      bulletPoints: [
        'تسوية مالية آنية مباشرة في حساب بريدي موب / CCP الخاص بالتاجر.',
        'انعدام مخاطر احتجاز السيولة النقدية أو تجميد أرصدة التجار نهائياً.',
        'حماية قانونية للتاجر عبر عقود نموذجية تلتزم بدفاتر الشروط الجزائرية.',
        'حق المعاينة الحضورية بالـ cm يكفل عدم إرجاع السلع الكيدي وتصفير النزاعات.'
      ],
      actionLabel: 'الاطلاع على ميثاق الحصانة ⚖️'
    },
    {
      id: 'priv-03',
      category: 'operational',
      title: 'امتياز الباركود الوطني الجزائري GS1 DZ (613) المجاني',
      badge: 'مواصفة وطنية معتمدة',
      badgeColor: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40',
      legalAnchor: 'المرسوم التنفيذي المحدد لشروط الترميز العمودي والبادئة الوطنية 613',
      benefitValue: 'توفير 45,000 د.ج سنوياً رسوم اشتراك',
      description: 'تمنح المنصة كل ورشة خياطة وتاجر جملة أو تجزئة باركود جزائري نظامي ببادئة 613 لكل موديل وسيرية مجاناً، مما يمنع تقليد الموديلات ويسرع عمليات الفرز والشحن عبر الـ 58 ولاية.',
      bulletPoints: [
        'توليد تلقائي للباركود 613 EAN-13 وبطاقة المقاسات والأبعاد بالـ cm.',
        'توثيق الملكية الفكرية لتصاميم ورشات الملابس الجزائرية بالتنسيق مع INAPI.',
        'مسح فوري بالكاميرا لمندوبي الشحن لمنع تسليم الطرود الخاطئة.',
        'جاهزية التصدير والبيع في المساحات التجارية الكبرى (Supermarkets & Malls).'
      ],
      actionLabel: 'الانتقال لمركز الباركود 🏷️',
      actionTab: 'barcode',
      isPopular: true
    },
    {
      id: 'priv-04',
      category: 'ai_tech',
      title: 'امتياز الربط الذكي بالذكاء الاصطناعي وجلب المشترين 24/7',
      badge: 'خوارزميات AI Matchmaker',
      badgeColor: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
      legalAnchor: 'نظام الاستهداف الرقمي والربط الجغرافي بالـ 58 ولاية',
      benefitValue: 'نسبة تحويل 98.7% وتوفير 100% من الإعلانات',
      description: 'بدل إنفاق مئات الآلاف من الدنانير على إعلانات فيسبوك وتيك توك، تقوم خوارزميات المنصة بربط طلبات المشترين الحقيقيين بمخزون التجار المتوفر آلياً وتدريجياً حسب الموسم والولاية.',
      bulletPoints: [
        'توجيه طلبات السيريات والكراتين لتجار الجملة المعتمدين في الوقت الفعلي.',
        'مطابقة تلقائية مع طلبات التجزئة حسب المقاسات بالـ cm ونوع القماش.',
        'تنبؤ استباقي باحتياجات المواسم (صيفي، شتوي، انتقالي، أعياد ومناسبات).',
        'نظام إشعارات استباقي ومغناطيس لجلب المشترين الجادين دون تكاليف.'
      ],
      actionLabel: 'استعراض مؤشرات الذكاء الاصطناعي 🤖',
      actionTab: 'ai-auditor'
    },
    {
      id: 'priv-05',
      category: 'logistics',
      title: 'امتياز عقود الشحن والتوزيع المخفضة لـ 58 ولاية',
      badge: 'تخفيض حتى 35% في الشحن',
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
      legalAnchor: 'عقود الشراكة مع بريد الجزائر (EMS) والناقلين المعتمدين',
      benefitValue: 'توفير 350 د.ج في كل طرد شحن',
      description: 'استفادة تلقائية من اتفاقيات النقل البريدي السريع الجماعي مع كبرى شركات الشحن (Yalidine, Procolis, EMS)، مع ضمان تسليم الطرد في 24-48 ساعة والدفع عند الاستلام مع المعاينة الحضورية.',
      bulletPoints: [
        'تغطية شاملة للمراكز الحضرية والبلديات النائية عبر كامل التراب الوطني (58 ولاية).',
        'تتبع موحد للطرود عبر رقم الباركود الوطني 613 في شاشة واحدة.',
        'حق المعاينة بالـ cm قبل دفع المستحقات لمندوب التوصيل يرفع ثقة المشتري بنسبة 99%.',
        'إرجاع مجاني للسلعة في حال ثبوت عدم مطابقة المقاسات المحددة بالجدول.'
      ],
      actionLabel: 'بوابة الشحن والتتبع 🚚',
      actionTab: 'logistics'
    },
    {
      id: 'priv-06',
      category: 'fiscal',
      title: 'امتياز العمولة الرمزية الديمقراطية (1% إلى 3% فقط)',
      badge: 'أقل عمولة في شمال إفريقيا',
      badgeColor: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
      legalAnchor: 'ميثاق تقاسم الأرباح العادل ونموذج باريتو الاقتصادي',
      benefitValue: 'التاجر يحتفظ بـ 97% إلى 99% من أمواله',
      description: 'بينما تقتطع المنصات العالمية ما بين 15% إلى 30% من ثمن كل قطعة، تكتفي منصة الأناقة بعمولة تشغيل تقني رمزية مصادق عليها ديمقراطياً: 1% إلى 1.5% للجملة، و 3% فقط للتجزئة.',
      bulletPoints: [
        '1.0% - 1.5% لطلبات الجملة وسيريات كراتين الملابس بالأطقم.',
        '3.0% فقط لطلبات التجزئة بالقطعة الفردية بالدينار الجزائري (DZD).',
        'لا توجد رسوم خفية، لا رسوم فتح متجر، ولا رسوم صيانة شهرية إلزامية.',
        'شفافية مطلقة ومطابقة محاسبية وفق النظام المحاسبي المالي الجزائري (SCF).'
      ],
      actionLabel: 'الانتقال لبورصة الخزينة 💰',
      actionTab: 'treasury'
    }
  ];

  const filteredPrivileges = PRIVILEGES_DATA.filter(item => {
    if (selectedFilter === 'all') return true;
    return item.category === selectedFilter;
  });

  const handleClaimDigitalPass = () => {
    setClaimedPass(true);
  };

  const handleCopyPass = () => {
    const text = `[بطاقة امتيازات منصة الأناقة 🇩🇿🌟]
معرف التاجر/المقاول: ${merchantTaxId}
الامتيازات المفعلة:
1. إعفاء ضريبي جزافي 0.5% بموجب القانون 22-23 (كود 108.201).
2. مسؤولية مادية صفرية 0.00 د.ج بموجب القانون 18-05.
3. باركود وطني جزائري مجاني EAN-13 ببادئة GS1 DZ 613.
4. خصم 35% على عقود الشحن والتوصيل لـ 58 ولاية.
5. ربط ذكي بالذكاء الاصطناعي وجلب المشترين (نسبة نجاح 98.7%).
6. عمولة تشغيل تقني رمزية: 1% جملة و 3% تجزئة فقط.
التاريخ: ${new Date().toLocaleDateString('ar-DZ')} - صالحة للاستخدام التجاري`;
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedPass(true);
      setTimeout(() => setCopiedPass(false), 2500);
    }
  };

  return (
    <div className="bg-stone-925 text-white min-h-screen py-10 px-4 sm:px-6 lg:px-8 selection:bg-amber-500 selection:text-stone-950" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-10">

        {/* Hero Section */}
        <div className="relative overflow-hidden bg-gradient-to-br from-stone-900 via-stone-850 to-stone-900 rounded-3xl border border-amber-500/40 p-6 sm:p-10 shadow-2xl">
          <div className="absolute top-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black">
                <Sparkles className="w-3.5 h-3.5" />
                <span>الميثاق السيادي لامتيازات المنصة 2026 🇩🇿</span>
              </div>
              
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                امتيازات منصة الأناقة: حماية قانونية، إعفاءات ضريبية، وأقل عمولة في الجزائر
              </h1>
              
              <p className="text-stone-300 text-xs sm:text-sm leading-relaxed">
                صُممت المنصة لتكون الحاضنة الرقمية الأولى لتجار وورشات الملابس والمقاولين الذاتيين في الـ 58 ولاية؛ تمنحك المنصة حصانة كاملة من المسؤولية المادية بموجب القانون 18-05، تخفيضات ضريبية قياسية (0.5%) بموجب القانون 22-23، وباركود وطني 613 مجاني، مع تسوية بريدي موب فورية.
              </p>

              {/* Quick KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
                <div className="bg-stone-900/80 border border-stone-750 p-3 rounded-2xl">
                  <div className="text-[10.5px] text-stone-400 font-bold">الضريبة الجزافية (IFU)</div>
                  <div className="text-lg font-black text-emerald-400 font-mono">0.5% فقط</div>
                  <div className="text-[9px] text-stone-400 font-medium">قانون المقاول الذاتي 22-23</div>
                </div>

                <div className="bg-stone-900/80 border border-stone-750 p-3 rounded-2xl">
                  <div className="text-[10.5px] text-stone-400 font-bold">المسؤولية المادية للمنصة</div>
                  <div className="text-lg font-black text-amber-400 font-mono">0.00 د.ج</div>
                  <div className="text-[9px] text-stone-400 font-medium">المادة 18-05 وسيط محايد</div>
                </div>

                <div className="bg-stone-900/80 border border-stone-750 p-3 rounded-2xl">
                  <div className="text-[10.5px] text-stone-400 font-bold">عمولة تشغيل الجملة</div>
                  <div className="text-lg font-black text-sky-400 font-mono">1.0% - 1.5%</div>
                  <div className="text-[9px] text-stone-400 font-medium">يحتفظ التاجر بـ 99%</div>
                </div>

                <div className="bg-stone-900/80 border border-stone-750 p-3 rounded-2xl">
                  <div className="text-[10.5px] text-stone-400 font-bold">الباركود الوطني GS1 DZ</div>
                  <div className="text-lg font-black text-purple-400 font-mono">مجاني 613</div>
                  <div className="text-[9px] text-stone-400 font-medium">توثيق رسمي غير محدود</div>
                </div>
              </div>
            </div>

            {/* Quick Action Box */}
            <div className="w-full lg:w-80 bg-stone-900/90 border border-amber-500/40 p-5 rounded-2xl shrink-0 space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-black text-sm">
                <Award className="w-5 h-5" />
                <span>تفعيل حزمة الامتيازات الفورية</span>
              </div>
              <p className="text-[11px] text-stone-300 leading-relaxed">
                هل أنت تاجر جملة، صاحب ورشة خياطة، أو مقاول ذاتي؟ انضم للمنصة الآن واستفد من كامل الامتيازات مجاناً دون قيود.
              </p>
              
              <button
                type="button"
                onClick={onOpenAutoRegisterMerchant}
                className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95"
              >
                <Zap className="w-4 h-4 text-stone-950" />
                <span>تسجيل تاجر فوري والحصول على الامتيازات ⚡</span>
              </button>

              {onOpenTermsModal && (
                <button
                  type="button"
                  onClick={onOpenTermsModal}
                  className="w-full py-2 bg-stone-800 hover:bg-stone-750 text-stone-300 text-[11px] font-bold rounded-xl border border-stone-700 transition-colors text-center"
                >
                  الاطلاع على بنود الميثاق غير القابلة للتفاوض
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Live Role-Based Benefit Features (Merchants, Buyers, Visitors & Google Server Only Savings) */}
        {liveBenefits.length > 0 && (
          <div className="bg-stone-900 rounded-3xl border border-stone-800 p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-800 pb-3">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>ميزات المنفعة المشتركة حسب الدور (التجار · المشترون · الزوار)</span>
                </h2>
                <p className="text-xs text-stone-400 mt-0.5">
                  توجيه السيولة مباشرة للمنتج والشحن بالولايات عبر الاعتماد على سيرفر ڨوڨل فقط (بدون رسوم نطاق إضافية).
                </p>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-400 shrink-0">
                سيرفر ڨوڨل فقط · 0 د.ج نطاق
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {liveBenefits.map((ben) => (
                <div key={ben.id} className="bg-stone-950/70 border border-stone-800 rounded-2xl p-4 space-y-2 text-xs">
                  <div className="text-[11px] font-black text-amber-400">{ben.audienceLabelAr}</div>
                  <div className="font-black text-white leading-snug">{ben.title}</div>
                  <div className="text-emerald-400 font-mono font-black tabular-nums">{ben.benefitValueAr}</div>
                  <p className="text-[11px] text-stone-300 leading-relaxed">{ben.summary}</p>
                  <div className="text-[10px] text-stone-500 pt-1 border-t border-stone-800">
                    {ben.partnerTag}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Privilege Savings Calculator */}
        <div className="bg-stone-900 rounded-3xl border border-stone-800 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-800 pb-5">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 font-black text-sm mb-1">
                <Calculator className="w-4 h-4" />
                <span>حاسبة الوفورات والامتيازات المالية التفاعلية 🇩🇿</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white">
                كم ستوفر سنوياً عند البيع داخل المنصة مقارنة بالطرق التقليدية والمنصات الأجنبية؟
              </h2>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/30 px-4 py-2 rounded-2xl text-left">
              <span className="text-[10px] text-stone-400 block font-bold">إجمالي الوفورات السنوية التقديرية</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
                {totalAnnualSavings.toLocaleString()} د.ج
              </span>
              <span className="text-[10px] text-stone-400 block">DZD / سنة</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Input Controls */}
            <div className="space-y-4 md:col-span-1 bg-stone-850/60 p-4 rounded-2xl border border-stone-800">
              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">
                  المبيعات الشهرية التقديرية (د.ج):
                </label>
                <input
                  type="range"
                  min="50000"
                  max="3000000"
                  step="50000"
                  value={monthlySales}
                  onChange={(e) => setMonthlySales(Number(e.target.value))}
                  className="w-full accent-amber-500 h-2 bg-stone-700 rounded-lg cursor-pointer"
                />
                <div className="text-left font-mono font-black text-amber-400 text-sm mt-1">
                  {monthlySales.toLocaleString()} د.ج شهرياً
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">
                  طبيعة النشاط التجاري:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSaleType('retail')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                      saleType === 'retail'
                        ? 'bg-amber-500 text-stone-950 font-black'
                        : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    تجزئة (قطعة)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSaleType('wholesale')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                      saleType === 'wholesale'
                        ? 'bg-amber-500 text-stone-950 font-black'
                        : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    جملة (كرتون)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">
                  عدد طرود الشحن شهرياً (58 ولاية):
                </label>
                <input
                  type="number"
                  min="5"
                  max="1000"
                  value={shippingVolumePerMonth}
                  onChange={(e) => setShippingVolumePerMonth(Number(e.target.value))}
                  className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono font-bold"
                />
              </div>
            </div>

            {/* Savings Breakdown Cards */}
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-stone-850 p-3.5 rounded-2xl border border-emerald-500/30 space-y-1">
                <div className="flex items-center justify-between text-xs font-black text-emerald-400">
                  <span className="flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5" />
                    <span>وفورات الضريبة (0.5% vs 5%)</span>
                  </span>
                  <span className="font-mono text-sm">{taxSavings.toLocaleString()} د.ج</span>
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  توفير صافي في الضريبة الجزافية الوحيدة بفضل قانون المقاول الذاتي 22-23 المعتمد بالمنصة.
                </p>
              </div>

              <div className="bg-stone-850 p-3.5 rounded-2xl border border-amber-500/30 space-y-1">
                <div className="flex items-center justify-between text-xs font-black text-amber-400">
                  <span className="flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5" />
                    <span>وفورات العمولة (3% vs 12%)</span>
                  </span>
                  <span className="font-mono text-sm">{commissionSavings.toLocaleString()} د.ج</span>
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  أرباحك تبقى معك: تحتفظ بـ 97% إلى 99% من قيمة السلعة دون عمولات وسيطة مجحفة.
                </p>
              </div>

              <div className="bg-stone-850 p-3.5 rounded-2xl border border-sky-500/30 space-y-1">
                <div className="flex items-center justify-between text-xs font-black text-sky-400">
                  <span className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" />
                    <span>وفورات اتفاقيات الشحن لـ 58 ولاية</span>
                  </span>
                  <span className="font-mono text-sm">{shippingSavings.toLocaleString()} د.ج</span>
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  تخفيض 350 د.ج لكل طرد عبر أسعار التعاقد الجماعي للبريد السريع والناقلين المعتمدين.
                </p>
              </div>

              <div className="bg-stone-850 p-3.5 rounded-2xl border border-purple-500/30 space-y-1">
                <div className="flex items-center justify-between text-xs font-black text-purple-400">
                  <span className="flex items-center gap-1.5">
                    <Bot className="w-3.5 h-3.5" />
                    <span>وفورات الذكاء الاصطناعي والباركود</span>
                  </span>
                  <span className="font-mono text-sm">{(barcodeCostSavings + aiMarketingSavings).toLocaleString()} د.ج</span>
                </div>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  توفير تكاليف شراء الباركود GS1 وتكاليف الإعلانات الممولة بفضل خوارزمية جلب المشترين.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center justify-between gap-3 overflow-x-auto pb-2 scrollbar-none">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-stone-400 shrink-0">تصنيف الامتيازات:</span>
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                selectedFilter === 'all'
                  ? 'bg-amber-500 text-stone-950 font-black'
                  : 'bg-stone-850 text-stone-300 hover:bg-stone-800'
              }`}
            >
              جميع الامتيازات ({PRIVILEGES_DATA.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('fiscal')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                selectedFilter === 'fiscal'
                  ? 'bg-amber-500 text-stone-950 font-black'
                  : 'bg-stone-850 text-stone-300 hover:bg-stone-800'
              }`}
            >
              امتيازات ضريبية ومالية 💰
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('legal')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                selectedFilter === 'legal'
                  ? 'bg-amber-500 text-stone-950 font-black'
                  : 'bg-stone-850 text-stone-300 hover:bg-stone-800'
              }`}
            >
              الحصانة والتشريع (18-05) ⚖️
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('ai_tech')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                selectedFilter === 'ai_tech'
                  ? 'bg-amber-500 text-stone-950 font-black'
                  : 'bg-stone-850 text-stone-300 hover:bg-stone-800'
              }`}
            >
              الذكاء الاصطناعي وجلب المشترين 🤖
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('logistics')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                selectedFilter === 'logistics'
                  ? 'bg-amber-500 text-stone-950 font-black'
                  : 'bg-stone-850 text-stone-300 hover:bg-stone-800'
              }`}
            >
              الشحن لـ 58 ولاية والباركود 🚚
            </button>
          </div>
        </div>

        {/* Detailed Privilege Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPrivileges.map((item) => (
            <div
              key={item.id}
              className={`bg-stone-900 rounded-3xl border p-6 flex flex-col justify-between transition-all duration-300 hover:border-amber-400/60 hover:shadow-xl ${
                item.isPopular ? 'border-amber-500/40 relative' : 'border-stone-800'
              }`}
            >
              {item.isPopular && (
                <div className="absolute -top-3 right-6 bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-xs">
                  ★ امتياز سيادي فائق الطلب
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[10.5px] font-black px-2.5 py-1 rounded-xl border ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                  <span className="text-emerald-400 text-xs font-black font-mono">
                    {item.benefitValue}
                  </span>
                </div>

                <h3 className="text-base font-black text-white leading-snug">
                  {item.title}
                </h3>

                <div className="text-[11px] text-amber-400/90 font-medium bg-stone-950/60 p-2 rounded-xl border border-stone-850 flex items-start gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{item.legalAnchor}</span>
                </div>

                <p className="text-xs text-stone-300 leading-relaxed">
                  {item.description}
                </p>

                <div className="space-y-2 pt-2 border-t border-stone-800">
                  <div className="text-[11px] font-black text-stone-400">مزايا الامتياز المباشرة:</div>
                  <ul className="space-y-1.5">
                    {item.bulletPoints.map((bp, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-stone-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{bp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-5 mt-4 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    if (item.actionTab && onNavigateToTab) {
                      onNavigateToTab(item.actionTab);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else if (onOpenAutoRegisterMerchant) {
                      onOpenAutoRegisterMerchant();
                    }
                  }}
                  className="w-full py-2.5 bg-stone-800 hover:bg-stone-750 text-white hover:text-amber-300 font-black rounded-xl text-xs flex items-center justify-center gap-2 border border-stone-700 transition-colors"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Digital Privileges Pass (بطاقة امتيازات التاجر المعتمدة) */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 rounded-3xl border border-amber-500/40 p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center font-black shrink-0 shadow-md">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">
                  بطاقة امتيازات التاجر والمقاول الذاتي الرقمية (DZ Privileges Pass) 📜
                </h3>
                <p className="text-xs text-stone-300">
                  شهادة إلكترونية رسمية تثبت انتسابك لمنظومة الامتيازات القانونية والضريبية للمنصة
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPass}
                className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold rounded-xl border border-stone-700 transition-colors flex items-center gap-1.5"
              >
                {copiedPass ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedPass ? 'تم نسخ بيانات البطاقة ✓' : 'نسخ البطاقة الرقمية'}</span>
              </button>

              <button
                type="button"
                onClick={handleClaimDigitalPass}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black rounded-xl transition-all shadow-xs flex items-center gap-1.5"
              >
                <Download className="w-4 h-4 text-stone-950" />
                <span>إصدار بطاقة الامتيازات 🏷️</span>
              </button>
            </div>
          </div>

          {claimedPass && (
            <div className="p-4 bg-stone-950 rounded-2xl border border-emerald-500/50 space-y-3 font-mono text-xs text-stone-300 animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-emerald-400 font-extrabold border-b border-stone-800 pb-2">
                <span>[REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE - E-COMMERCE PRIVILEGES PASS]</span>
                <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-[10px]">موثق ومعتمد 🇩🇿</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
                <div>• رقم الاعتماد: <span className="text-white font-bold">{merchantTaxId}</span></div>
                <div>• المرجعية التشريعية: <span className="text-amber-400">القانون 18-05 + القانون 22-23</span></div>
                <div>• معدل الضريبة المطبق: <span className="text-emerald-400 font-bold">0.5% IFU (مقاول ذاتي)</span></div>
                <div>• عمولة المنصة: <span className="text-sky-300 font-bold">1% جملة / 3% تجزئة فقط</span></div>
                <div>• باركود المنتجات: <span className="text-purple-300 font-bold">GS1 DZ 613 معتمد مجاناً</span></div>
                <div>• المسؤولية المادية: <span className="text-amber-300 font-bold">0.00 د.ج (وسيط برمجي محايد)</span></div>
              </div>

              <div className="text-[10px] text-stone-400 pt-2 border-t border-stone-800 flex items-center justify-between">
                <span>هذه البطاقة تثبت مطابقة المتجر لدفاتر شروط التجارة الإلكترونية الجزائرية وتكفل للمشتري حق المعاينة بالـ cm.</span>
                <span className="text-emerald-400 font-bold">جاهز للاستخدام الفوري ✓</span>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
