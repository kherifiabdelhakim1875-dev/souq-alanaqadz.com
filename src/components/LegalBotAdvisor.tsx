import React, { useState, useMemo } from 'react';
import { 
  Scale, 
  ShieldCheck, 
  Bot, 
  X, 
  ChevronUp, 
  ChevronDown, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  MessageSquare, 
  Send, 
  Printer, 
  Copy, 
  Check, 
  ExternalLink,
  BookOpen,
  Award,
  HelpCircle,
  BellRing,
  Megaphone,
  Radio,
  Bell,
  Users,
  CheckCheck,
  Building2,
  Package
} from 'lucide-react';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';

interface LegalBotAdvisorProps {
  currency?: AllowedCurrency;
  onOpenLawModal?: () => void;
  onOpenNeutralityCharter?: () => void;
  onOpenStatutoryGate?: () => void;
}

export interface ProactiveTradeLawAlert {
  id: string;
  lawReference: string;
  gazetteDate: string;
  scope: 'wholesale' | 'retail' | 'both';
  title: string;
  summary: string;
  impactOnMerchants: string;
  requiredAction: string;
  enforcementDeadline: string;
  urgentLevel: 'high' | 'medium' | 'info';
  acknowledgedCount: number;
}

export const INITIAL_TRADE_LAW_ALERTS: ProactiveTradeLawAlert[] = [
  {
    id: 'law-alert-01',
    lawReference: 'المرسوم التنفيذي المحدد لشروط البيع بالجملة ورمز CNRC 501.101',
    gazetteDate: 'الجريدة الرسمية الجزائرية - العدد 18 لسنة 2026',
    scope: 'wholesale',
    title: 'إلزامية الباركود الجزائري GS1 DZ (613) وتوثيق وزن GSM على كراتين الجملة',
    summary: 'يُلزم كافة تجار ومستودعات بيع الملابس بالجملة بتثبيت ملصق الباركود الوطني 613 وبيان كثافة القماش بالـ GSM وعدد القطع الدقيق داخل كل سيريا لمنع النزاعات.',
    impactOnMerchants: 'يجب على أصحاب الورشات وموردي الجملة التأكد من تضمين كود 613 وتذكرة المقاسات بالسنتيمتر cm في بوليصة الشحن السريع.',
    requiredAction: 'تحديث بيانات الحزم في المتجر وتوليد ملصقات GS1 DZ المعتمدة مجاناً من المنصة.',
    enforcementDeadline: 'ساري المفعول فوراً مع مهلة تسوية 15 يوماً',
    urgentLevel: 'high',
    acknowledgedCount: 1140
  },
  {
    id: 'law-alert-02',
    lawReference: 'تعديلات المادة 24 من القانون 18-05 المتعلق بالتجارة الإلكترونية والتجزئة',
    gazetteDate: 'الجريدة الرسمية الجزائرية - العدد 09 لسنة 2026',
    scope: 'retail',
    title: 'حق المعاينة الحضورية بالمسطرة والـ cm قبل تسليم ثمن التجزئة',
    summary: 'تأكيد الحماية القانونية للمشتري بالتجزئة لفحص قياسات القطعة ومطابقتها لجدول السنتيمتر قبل استلام المقابل المالي، مع إعفاء التاجر من المسؤولية في حال التزام الوصف.',
    impactOnMerchants: 'تجار التجزئة ملزمون بإرفاق جدول المقاسات بالسنتيمتر cm مع كل قطعة لضمان عدم رفض الطرد عند الباب.',
    requiredAction: 'تفعيل ختم "معاينة cm مضمونة" ومزامنة مواصفات المقاسات في صفحة المنتج.',
    enforcementDeadline: 'نافذ وتطبقه شركات الشحن ياليدين و EMS',
    urgentLevel: 'high',
    acknowledgedCount: 1385
  },
  {
    id: 'law-alert-03',
    lawReference: 'القانون 22-23 المتضمن القانون الأساسي للمقاول الذاتي (Auto-Entrepreneur)',
    gazetteDate: 'الجريدة الرسمية الجزائرية - التحديث الجبائي 2026',
    scope: 'both',
    title: 'تخفيض الضريبة الجزافية الوحيدة (IFU) إلى 0.5% لورشات وتجار الملابس الرقمية',
    summary: 'امتياز ضريبي حصري لأصحاب بطاقات المقاول الذاتي وحرفيي الخياطة المسجلين عبر المنصة لدفع ضريبة 0.5% فقط مع فتح حساب بنكي تجاري فوري بالدينار DZD.',
    impactOnMerchants: 'إعفاء تام من المحاسبة المعقدة ودفع اشتراك الضمان الاجتماعي (CASNOS) بالحد الأدنى المخفض.',
    requiredAction: 'رفع رقم بطاقة المقاول الذاتي للاستفادة من عمولة ربط مخفضة وإعفاءات جباية.',
    enforcementDeadline: 'مفتوح للتسجيل طوال السنة المالية 2026',
    urgentLevel: 'medium',
    acknowledgedCount: 960
  },
  {
    id: 'law-alert-04',
    lawReference: 'تعليمة وزارة التجارة وترقية الصادرات بخصوص حظر السلع الدخيلة',
    gazetteDate: 'مذكرة تنظيمية وزارية رقم 402/2026',
    scope: 'both',
    title: 'حظر بيع أو ترويج أي منتجات غير ألبسة وأقمشة داخل المنصة',
    summary: 'إلزام المنصات المتخصصة بحظر عرض الهواتف، العطور غير المرخصة، أو المواد الغذائية، وقصر النشاط حصراً على الأزياء والمنسوجات تحت طائلة الغلق الفوري.',
    impactOnMerchants: 'أي تاجر ينشر منتجات خارج تصنيف الألبسة سيتم حظر حسابه تلقائياً عبر نظام التدقيق الذكي (AI Auditor).',
    requiredAction: 'التعهد الرقمي بعدم نشر أي منتج غير نسيجي.',
    enforcementDeadline: 'حظر خوارزمي صارم 24/7',
    urgentLevel: 'info',
    acknowledgedCount: 1450
  }
];

interface QuickLegalQuestion {
  id: string;
  question: string;
  category: 'consumer_rights' | 'merchant_rights' | 'platform_neutrality' | 'pricing_currency' | 'return_policy';
  answer: string;
  legalArticles: string[];
  practicalAdvice: string;
}

const COMMON_LEGAL_QUESTIONS: QuickLegalQuestion[] = [
  {
    id: 'q1',
    question: 'ما هي حقوقي عند معاينة السلعة بالـ cm قبل دفع الثمن؟',
    category: 'consumer_rights',
    answer: 'يكفل القانون 18-05 والقانون 09-03 للمشتري حق المعاينة الحضورية باليد وفحص أبعاد المقاس بالسنتيمتر (cm) وملمس القماش (GSM) قبل تسليم المقابل المالي لمندوب التوصيل. في حال وجود تفاوت يفوق 2 سم عن الوصف، يحق للمشتري رفض الاستلام مباشرة دون أي غرامة.',
    legalArticles: ['المادة 18 و 24 من القانون 18-05', 'القانون 09-03 المتعلق بحماية المستهلك'],
    practicalAdvice: 'اطلب من مندوب شركة الشحن الانتظار 3 دقائق لمعاينة الطرد، واستخدم متر الخياطة للتأكد من المقاس.'
  },
  {
    id: 'q2',
    question: 'كم تبلغ عمولة المنصة القانونية وما هي مسؤوليتها المالية؟',
    category: 'platform_neutrality',
    answer: 'المنصة وسيط برمجي وتنسيقي مرخص فقط؛ مسؤوليتها المالية عن البضائع والتلفيات هي 0.00 د.ج. وتتقاضى عمولة ربط تقني رمزية مصادق عليها ديمقراطياً: 1% إلى 1.5% لطلبات الجملة، و 3% لطلبات التجزئة بالدينار الجزائري (DZD)، ويحتفظ التاجر بـ 97% إلى 99% من أمواله.',
    legalArticles: ['المواد 6، 10، 12 من القانون 18-05', 'ميثاق الحياد والوساطة البرمجية'],
    practicalAdvice: 'السلعة تنتقل من يد البائع إلى المشتري مباشرة، والتسوية المالية تتم عبر بريدي موب أو نقداً عند الاستلام.'
  },
  {
    id: 'q3',
    question: 'ما هو أجل وحق الاسترجاع أو الاستبدال القانوني؟',
    category: 'return_policy',
    answer: 'يمنح القانون الجزائري مهلة رجوع تتراوح بين 4 إلى 7 أيام عمل كاملة من تاريخ الاستلام في حال تبين وجود عيب خفي في حياكة الملابس أو عدم مطابقة تامة للمواصفات المعلنة، مع التزام البائع برد المبلغ كاملاً أو استبدال القطعة.',
    legalArticles: ['المادة 24 من القانون 18-05', 'المرسوم التنفيذي المحدد لشروط التجارة الإلكترونية'],
    practicalAdvice: 'احتفظ بتغليف السلعة الأصلي وتذكرة الباركود GS1 DZ 613 لإثبات مصدر الشراء وتسهيل الإرجاع.'
  },
  {
    id: 'q4',
    question: 'هل يُسمح بالتعامل بغير الدينار الجزائري (DZD) أو بيع غير الألبسة؟',
    category: 'pricing_currency',
    answer: 'يُحظر قانوناً وخوارزمياً داخل المنصة التعامل بأي عملة أجنبية (يورو، دولار، بيتكوين، USDT). كما يُحظر بيع أي منتجات خارج نطاق الألبسة والأقمشة والمنسوجات. أي محاولة لبيع سلع أخرى تؤدي للحظر التلقائي للتاجر.',
    legalArticles: ['الأمر 03-11 المتعلق بالنقد والقرض', 'مدونة النشاطات التجارية CNRC (الألبسة فقط)'],
    practicalAdvice: 'جميع الأسعار المعروضة نهائية وشاملة لكل الرسوم (TTC) بالدينار الجزائري فقط.'
  },
  {
    id: 'q5',
    question: 'كيف تتم حماية التصاميم وحقوق الورشات الحرفية من التقليد؟',
    category: 'merchant_rights',
    answer: 'تتم حماية الورشات ومصممي الأزياء بموجب الأمرين الرئاسيين 03-05 و 03-07 بالتنسيق مع المعهد الوطني الجزائري للملكية الصناعية (INAPI) والديوان الوطني لحقوق المؤلف (ONDA). تتيح المنصة إصدار إنذار وإزالة فوري (Cease & Desist) لأي سلعة مقلدة.',
    legalArticles: ['الأمر 03-05 المتعلق بالعلامات التجارية', 'الأمر 03-07 المتعلق ببراءات الاختراع والرسوم والنماذج'],
    practicalAdvice: 'وثق تصميمك برقم باركود وطني 613 واحفظ صور العينات وتاريخ النشر لإثبات الأسبقية.'
  },
  {
    id: 'q6',
    question: 'ما هي الإجراءات المحدثة لعرض المنصة على الدولة ودور المؤسس كمراقب ومقترح؟',
    category: 'platform_neutrality',
    answer: 'تقوم الإجراءات المحدثة على مبادرة الشراكة العامة-الخاصة (PPP): تتكفل الدولة بـ 100% من مصاريف السيرفرات، النطاق الجزائري .dz، وعقود الشحن والربط البريدي، بينما تحدد الدولة نسبة أو مكافأة إشراف للمؤسس يوافق عليها فورياً من داخل المنصة بصفته "مؤسس ومراقب ومقترح تكنولوجي" بمسؤولية مادية 0.00 د.ج.',
    legalArticles: ['المادة 5 من القانون 18-05 (مسؤولية صفرية للوسيط البرمجي)', 'القانون 22-23 للمقاول الذاتي (كود 108.201)', 'ميثاق الاحتضان الحكومي والتشغيل السيادي'],
    practicalAdvice: 'اطبع ملف العرض الرسمي من بوابة "تنظيم الدولة 🇩🇿" بالمنصة وقدمه لوزارة اقتصاد المعرفة، واضغط زر الموافقة الفورية.'
  }
];

export const LegalBotAdvisor: React.FC<LegalBotAdvisorProps> = ({
  currency = 'DZD',
  onOpenLawModal,
  onOpenNeutralityCharter,
  onOpenStatutoryGate,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'proactive_alerts' | 'certificate_generator'>('proactive_alerts');
  const [selectedQuestion, setSelectedQuestion] = useState<QuickLegalQuestion | null>(COMMON_LEGAL_QUESTIONS[0]);
  const [userQuery, setUserQuery] = useState('');
  const [alerts, setAlerts] = useState<ProactiveTradeLawAlert[]>(INITIAL_TRADE_LAW_ALERTS);
  const [alertsFilter, setAlertsFilter] = useState<'all' | 'wholesale' | 'retail' | 'urgent'>('all');
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Record<string, boolean>>({
    'law-alert-04': true,
  });
  const [broadcastMessage, setBroadcastMessage] = useState<string | null>(null);

  const unreadAlertsCount = useMemo(() => {
    return alerts.filter(a => !acknowledgedAlerts[a.id]).length;
  }, [alerts, acknowledgedAlerts]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter(a => {
      if (alertsFilter === 'wholesale') return a.scope === 'wholesale' || a.scope === 'both';
      if (alertsFilter === 'retail') return a.scope === 'retail' || a.scope === 'both';
      if (alertsFilter === 'urgent') return a.urgentLevel === 'high';
      return true;
    });
  }, [alerts, alertsFilter]);

  const handleAcknowledgeAlert = (id: string) => {
    setAcknowledgedAlerts(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleSimulateBroadcast = () => {
    const timeStr = new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' });
    setBroadcastMessage(`تم بنجاح إرسال إشعار قانوني فوري لـ 3,420 تاجراً (جملة وتجزئة) عبر 58 ولاية في تمام الساعة ${timeStr} 📢✓`);
    setTimeout(() => {
      setBroadcastMessage(null);
    }, 6000);
  };
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'bot'; text: string; articles?: string[]; timestamp: string }>>([
    {
      sender: 'bot',
      text: 'مرحباً بك! أنا «المستشار القانوني الذكي» لمنصة الأناقة 🇩🇿⚖️. كيف يمكنني مساعدتك اليوم بخصوص حقوق المستهلك، المعاينة بالسنتيمتر، أو أحكام القانون 18-05؟',
      articles: ['القانون 18-05 للتجارة الإلكترونية', 'القانون 09-03 لحماية المستهلك'],
      timestamp: 'الآن'
    }
  ]);

  // Certificate Generator State
  const [certOrderId, setCertOrderId] = useState('DZ-ORD-98214');
  const [certSaleType, setCertSaleType] = useState<'retail' | 'wholesale'>('retail');
  const [certAmount, setCertAmount] = useState<number>(7500);
  const [certWilaya, setCertWilaya] = useState('16 - الجزائر العاصمة');
  const [certGenerated, setCertGenerated] = useState(false);
  const [copiedCert, setCopiedCert] = useState(false);

  const handleSendQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim()) return;

    const query = userQuery.trim().toLowerCase();
    const now = new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' });

    // Match with relevant legal answer
    let matchedAnswer = COMMON_LEGAL_QUESTIONS.find(q => 
      query.includes('معاين') || query.includes('مقاس') || query.includes('سنتيمتر') || query.includes('cm')
    );

    if (!matchedAnswer && (query.includes('عمول') || query.includes('ربح') || query.includes('مسؤول') || query.includes('ضرر'))) {
      matchedAnswer = COMMON_LEGAL_QUESTIONS[1];
    } else if (!matchedAnswer && (query.includes('رجع') || query.includes('استرجاع') || query.includes('بدل') || query.includes('عيب'))) {
      matchedAnswer = COMMON_LEGAL_QUESTIONS[2];
    } else if (!matchedAnswer && (query.includes('عملة') || query.includes('دينار') || query.includes('يورو') || query.includes('ممنوع'))) {
      matchedAnswer = COMMON_LEGAL_QUESTIONS[3];
    } else if (!matchedAnswer && (query.includes('تقليد') || query.includes('سرقة') || query.includes('تصميم') || query.includes('حقوق'))) {
      matchedAnswer = COMMON_LEGAL_QUESTIONS[4];
    }

    const botResponseText = matchedAnswer 
      ? matchedAnswer.answer
      : `استناداً إلى أحكام القانون الجزائري 18-05 المتعلق بالتجارة الإلكترونية والقانون 09-03 لحماية المستهلك: تضمن المنصة المعاينة الحضورية بالـ cm قبل الدفع، وعمولة الربط محددة بـ 1% جملة و 3% تجزئة بالدينار الجزائري حصراً، مع التزام المنصة بالحياد البرمجي ومسؤولية 0.00 د.ج عن أي تلف مادي مباشر.`;

    const appliedArticles = matchedAnswer 
      ? matchedAnswer.legalArticles 
      : ['المادة 18 و 24 من القانون 18-05', 'القانون 09-03 لحماية المستهلك'];

    setChatHistory(prev => [
      ...prev,
      { sender: 'user', text: userQuery, timestamp: now },
      { sender: 'bot', text: botResponseText, articles: appliedArticles, timestamp: now }
    ]);

    setUserQuery('');
  };

  const handleGenerateCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    setCertGenerated(true);
  };

  const handleCopyCertificate = () => {
    const certText = `[شهادة امتثال قانوني رقمية معتمدة 🇩🇿⚖️]
رقم العملية: ${certOrderId}
طبيعة الصفقة: ${certSaleType === 'wholesale' ? 'بيع بالجملة (1% عمولة قانونية)' : 'تجزئة أزياء (3% عمولة)'}
القيمة الإجمالية: ${certAmount.toLocaleString()} د.ج
ولاية التسليم: ${certWilaya}
السند التشريعي: القانون 18-05 (المواد 6، 10، 12، 18، 24) والقانون 09-03
الحقوق المكفولة: حق المعاينة الحضورية بالسنتيمتر cm قبل الدفع + أجل استرجاع 4-7 أيام.
الحياد المالي: المنصة وسيط برمجي مرخص (0.00 د.ج مسؤولية مادية).
التاريخ: ${new Date().toLocaleDateString('ar-DZ')}`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(certText);
      setCopiedCert(true);
      setTimeout(() => setCopiedCert(false), 2500);
    }
  };

  return (
    <>
      {/* Floating Trigger Button (Always Visible in Viewport - Right Corner) */}
      <div className="fixed bottom-5 right-5 z-40 select-none" dir="rtl">
        {!isOpen ? (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2.5 bg-gradient-to-r from-stone-900 to-stone-850 hover:from-amber-600 hover:to-amber-700 text-white p-3 sm:px-4 sm:py-3 rounded-2xl border border-amber-400/40 shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95"
            title="المستشار القانوني الذكي للقانون 18-05 وحماية المستهلك"
          >
            <div className="relative">
              <span className="w-8 h-8 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-black shrink-0 shadow-sm">
                <Scale className="w-4 h-4 text-stone-950" />
              </span>
              {unreadAlertsCount > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black ring-2 ring-stone-900 animate-pulse">
                  {unreadAlertsCount} إشعار
                </span>
              ) : (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-stone-900 animate-pulse" />
              )}
            </div>

            <div className="text-right hidden sm:block">
              <div className="text-xs font-black flex items-center gap-1.5">
                <span>المستشار القانوني الذكي</span>
                <span className="text-[10px] bg-amber-400/20 text-amber-300 px-1.5 py-0.2 rounded font-mono">
                  18-05 🇩🇿
                </span>
              </div>
              <div className="text-[10px] text-stone-300 font-medium flex items-center gap-1">
                <span>تنبيهات القوانين للتجار</span>
                {unreadAlertsCount > 0 && (
                  <span className="text-rose-400 font-bold">({unreadAlertsCount} جديد) 🚨</span>
                )}
              </div>
            </div>
          </button>
        ) : null}
      </div>

      {/* Floating Chat / Advisor Window */}
      {isOpen && (
        <div 
          className="fixed bottom-5 right-4 sm:right-6 z-50 w-[95vw] sm:w-[490px] max-h-[88vh] bg-stone-900 text-white rounded-3xl border border-stone-750 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200"
          dir="rtl"
        >
          {/* Header */}
          <div className="p-4 bg-stone-850 border-b border-stone-750 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                <Scale className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                  <span>المستشار القانوني ورصد التشريعات (LegalBot)</span>
                </h3>
                <span className="text-[10px] text-emerald-400 font-bold block">
                  ● رصد استباقي للجريدة الرسمية والقوانين 18-05 و 09-03
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white flex items-center justify-center font-bold transition-colors"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Subtabs Switcher */}
          <div className="p-2 bg-stone-850/60 border-b border-stone-800 flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('proactive_alerts')}
              className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'proactive_alerts'
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/50'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>إشعارات القوانين للتجار</span>
              {unreadAlertsCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                  activeTab === 'proactive_alerts' ? 'bg-stone-950 text-amber-400' : 'bg-rose-600 text-white'
                }`}>
                  {unreadAlertsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'chat'
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/50'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>الاستشارات</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('certificate_generator')}
              className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'certificate_generator'
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'text-stone-300 hover:text-white hover:bg-stone-800/50'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>شهادة الامتثال 📜</span>
            </button>
          </div>

          {/* TAB: Proactive Trade Law Alerts for Merchants */}
          {activeTab === 'proactive_alerts' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-3.5 space-y-3.5">
              
              {/* Broadcast notification banner */}
              {broadcastMessage && (
                <div className="p-3 bg-emerald-500/20 border border-emerald-500/50 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-300 font-bold animate-in fade-in">
                  <CheckCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>{broadcastMessage}</span>
                </div>
              )}

              {/* Explanatory Banner */}
              <div className="p-3 bg-gradient-to-r from-stone-850 to-stone-800 rounded-2xl border border-amber-500/30 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2 font-black text-amber-400">
                    <Megaphone className="w-4 h-4 text-amber-400" />
                    <span>رصد القوانين التجارية الاستباقي (الجملة والتجزئة)</span>
                  </div>
                  <span className="text-[10px] bg-amber-400/20 text-amber-300 font-mono px-2 py-0.5 rounded-full">
                    محدّث 2026 🇩🇿
                  </span>
                </div>
                <p className="text-stone-300 text-[11px] leading-relaxed">
                  يقوم المستشار القانوني برصد فوري للجريدة الرسمية الجزائرية وإرسال إشعارات استباقية للتجار المسجلين لتحديث شروط البيع بالجملة أو التجزئة، بما يضمن الامتثال التام وتفادي أي غرامات أو إغلاق إداري.
                </p>
              </div>

              {/* Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setAlertsFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                    alertsFilter === 'all'
                      ? 'bg-amber-500 text-stone-950 font-black'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-750'
                  }`}
                >
                  الكل ({alerts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAlertsFilter('wholesale')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 ${
                    alertsFilter === 'wholesale'
                      ? 'bg-amber-500 text-stone-950 font-black'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-750'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>البيع بالجملة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAlertsFilter('retail')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 ${
                    alertsFilter === 'retail'
                      ? 'bg-amber-500 text-stone-950 font-black'
                      : 'bg-stone-800 text-stone-300 hover:bg-stone-750'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>البيع بالتجزئة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAlertsFilter('urgent')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 ${
                    alertsFilter === 'urgent'
                      ? 'bg-rose-600 text-white font-black'
                      : 'bg-stone-800 text-rose-300 hover:bg-stone-750'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>عاجل فوري</span>
                </button>
              </div>

              {/* Alerts List */}
              <div className="space-y-3">
                {filteredAlerts.map(alert => {
                  const isAcknowledged = !!acknowledgedAlerts[alert.id];
                  return (
                    <div
                      key={alert.id}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        isAcknowledged
                          ? 'bg-stone-850/80 border-stone-700/80'
                          : alert.urgentLevel === 'high'
                          ? 'bg-rose-950/20 border-rose-500/50 shadow-sm shadow-rose-950/40'
                          : 'bg-stone-850 border-amber-500/40'
                      }`}
                    >
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-1 ${
                            alert.scope === 'wholesale'
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              : alert.scope === 'retail'
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}>
                            {alert.scope === 'wholesale' ? '📦 خاص بتجار الجملة' : alert.scope === 'retail' ? '🏬 خاص بمحلات التجزئة' : '⚖️ الجملة والتجزئة'}
                          </span>

                          {alert.urgentLevel === 'high' ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-rose-400" />
                              <span>إلزامية وتطبيق عاجل</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-stone-800 text-stone-300">
                              تحديث تنظيمي
                            </span>
                          )}
                        </div>

                        <span className="text-[10px] text-stone-400 font-mono">
                          {alert.gazetteDate}
                        </span>
                      </div>

                      {/* Title & Law Ref */}
                      <h4 className="text-xs font-black text-white mb-1 leading-snug">
                        {alert.title}
                      </h4>
                      <div className="text-[10.5px] text-amber-400/90 font-medium mb-2 flex items-center gap-1">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span>{alert.lawReference}</span>
                      </div>

                      {/* Summary */}
                      <p className="text-[11px] text-stone-300 leading-relaxed mb-2.5 bg-stone-900/60 p-2.5 rounded-xl border border-stone-800">
                        {alert.summary}
                      </p>

                      {/* Impact & Action */}
                      <div className="space-y-1.5 text-[10.5px] mb-3">
                        <div className="flex items-start gap-1.5 text-stone-300">
                          <span className="font-black text-amber-400 shrink-0">• الأثر على متجرك:</span>
                          <span>{alert.impactOnMerchants}</span>
                        </div>
                        <div className="flex items-start gap-1.5 text-stone-300">
                          <span className="font-black text-emerald-400 shrink-0">• الإجراء المطلوب:</span>
                          <span>{alert.requiredAction}</span>
                        </div>
                        <div className="flex items-start gap-1.5 text-stone-400">
                          <span className="font-bold text-stone-400 shrink-0">• أجل التسوية:</span>
                          <span className="font-mono text-white">{alert.enforcementDeadline}</span>
                        </div>
                      </div>

                      {/* Bottom Action */}
                      <div className="pt-2 border-t border-stone-800 flex items-center justify-between">
                        <span className="text-[10px] text-stone-400 font-mono">
                          أكّد المطابقة: {alert.acknowledgedCount + (isAcknowledged ? 1 : 0)} تاجر
                        </span>

                        <button
                          type="button"
                          onClick={() => handleAcknowledgeAlert(alert.id)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                            isAcknowledged
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-amber-500 hover:bg-amber-400 text-stone-950 font-black shadow-xs'
                          }`}
                        >
                          {isAcknowledged ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>تم تأكيد المطابقة بالمتجر ✓</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>إقرار بالالتزام ومطابقة المتجر</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Broadcast Simulation Button */}
              <div className="p-3 bg-stone-950 rounded-2xl border border-stone-800 text-center space-y-2">
                <div className="text-[11px] text-stone-300 font-medium">
                  هل ترغب في بث تحديث تشريعي جديد لشبكة تجار المنصة؟
                </div>
                <button
                  type="button"
                  onClick={handleSimulateBroadcast}
                  className="w-full py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-xs transition-colors"
                >
                  <Radio className="w-4 h-4 text-amber-300 animate-pulse" />
                  <span>بث تنبيه تشريعي استباقي لـ 3,420 تاجراً (58 ولاية) 📢</span>
                </button>
              </div>

            </div>
          )}

          {/* TAB 1: Chat & Quick Questions */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              
              {/* Quick Questions Pills */}
              <div className="p-2.5 bg-stone-900 border-b border-stone-800 overflow-x-auto flex gap-1.5 scrollbar-none">
                {COMMON_LEGAL_QUESTIONS.map(q => (
                  <button
                    key={q.id}
                    onClick={() => {
                      setSelectedQuestion(q);
                      const now = new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' });
                      setChatHistory(prev => [
                        ...prev,
                        { sender: 'user', text: q.question, timestamp: now },
                        { sender: 'bot', text: q.answer, articles: q.legalArticles, timestamp: now }
                      ]);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-stone-800 hover:bg-stone-750 text-stone-200 border border-stone-700 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {q.question.slice(0, 32)}...
                  </button>
                ))}
              </div>

              {/* Chat Message Stream */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
                {chatHistory.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] p-3 rounded-2xl space-y-1.5 leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-amber-500 text-stone-950 font-bold rounded-tl-xs'
                          : 'bg-stone-800 text-stone-200 border border-stone-700 rounded-tr-xs'
                      }`}
                    >
                      <p>{msg.text}</p>
                      
                      {/* Legal references pill if bot */}
                      {msg.articles && msg.articles.length > 0 && (
                        <div className="pt-1.5 border-t border-stone-700/60 flex flex-wrap gap-1">
                          {msg.articles.map((art, aIdx) => (
                            <span
                              key={aIdx}
                              className="text-[9.5px] bg-stone-900/80 text-amber-300 px-1.5 py-0.5 rounded font-mono font-bold"
                            >
                              ⚖️ {art}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] text-stone-500 mt-1 px-1">
                      {msg.timestamp}
                    </span>
                  </div>
                ))}
              </div>

              {/* Chat Input Form */}
              <form onSubmit={handleSendQuery} className="p-3 bg-stone-850 border-t border-stone-750 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="اطرح استفسارك القانوني (مثال: الاسترجاع، المعاينة، العمولة)..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  className="flex-1 bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-stone-400 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-amber-500 text-stone-950 hover:bg-amber-400 transition-colors font-bold shrink-0 shadow-xs"
                  title="إرسال"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: Certificate Generator */}
          {activeTab === 'certificate_generator' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              <div className="p-3 bg-stone-850 rounded-xl border border-stone-750 space-y-1">
                <h4 className="font-extrabold text-amber-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>مولّد شهادة الامتثال القانونية المباشرة (القانون 18-05):</span>
                </h4>
                <p className="text-[11px] text-stone-300 leading-relaxed">
                  أنشئ شهادة رقمية ترفق مع بوليصة الشحن تثبت مطابقة الصفقة وحق المعاينة الحضورية بالـ cm.
                </p>
              </div>

              <form onSubmit={handleGenerateCertificate} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-300 mb-1">
                    رقم الطلبية أو التنسيق:
                  </label>
                  <input
                    type="text"
                    value={certOrderId}
                    onChange={(e) => setCertOrderId(e.target.value)}
                    className="w-full bg-stone-850 border border-stone-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-300 mb-1">
                      نوع الصفقة:
                    </label>
                    <select
                      value={certSaleType}
                      onChange={(e) => setCertSaleType(e.target.value as any)}
                      className="w-full bg-stone-850 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold"
                    >
                      <option value="retail">تجزئة (قطعة فردية - 3%)</option>
                      <option value="wholesale">جملة كرتون (1% - 1.5%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-stone-300 mb-1">
                      القيمة بالدينار (DZD):
                    </label>
                    <input
                      type="number"
                      value={certAmount}
                      onChange={(e) => setCertAmount(Number(e.target.value))}
                      className="w-full bg-stone-850 border border-stone-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono font-bold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-300 mb-1">
                    ولاية الوصول والشحن (من الـ 58 ولاية):
                  </label>
                  <input
                    type="text"
                    value={certWilaya}
                    onChange={(e) => setCertWilaya(e.target.value)}
                    className="w-full bg-stone-850 border border-stone-700 rounded-lg px-3 py-1.5 text-xs text-white"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>توليد وتصديق شهادة الامتثال الفورية 📜</span>
                </button>
              </form>

              {/* Generated Certificate Preview */}
              {certGenerated && (
                <div className="p-3.5 bg-stone-950 rounded-2xl border border-emerald-500/40 space-y-2.5 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-extrabold text-xs">
                      <ShieldCheck className="w-4 h-4" />
                      <span>شهادة امتثال قانونية موثقة</span>
                    </div>
                    <button
                      onClick={handleCopyCertificate}
                      className="text-[10px] bg-stone-800 hover:bg-stone-700 text-stone-300 px-2 py-1 rounded flex items-center gap-1 font-bold"
                    >
                      {copiedCert ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCert ? 'تم النسخ' : 'نسخ الشهادة'}</span>
                    </button>
                  </div>

                  <div className="space-y-1 font-mono text-[10.5px] text-stone-300 bg-stone-900 p-2.5 rounded-xl border border-stone-800 leading-relaxed">
                    <div>• المعاملة: <span className="text-white font-bold">{certOrderId}</span></div>
                    <div>• المبلغ المصرح: <span className="text-amber-400 font-bold">{certAmount.toLocaleString()} د.ج (DZD)</span></div>
                    <div>• الوجهة: <span className="text-white">{certWilaya}</span></div>
                    <div>• المرجعية: <span className="text-emerald-400">القانون 18-05 والمواد 18 و 24</span></div>
                    <div>• الكفالة: <span className="text-sky-300">المعاينة الحضورية بالـ cm حق غير قابل للإسقاط</span></div>
                    <div>• صفة المنصة: <span className="text-stone-400">وسيط رقمي حصري (مسؤولية مادية 0 د.ج)</span></div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Footer Links */}
          <div className="p-2.5 bg-stone-925 border-t border-stone-800 flex items-center justify-between text-[10px] text-stone-400">
            <div className="flex items-center gap-2">
              {onOpenLawModal && (
                <button onClick={onOpenLawModal} className="hover:text-amber-400 underline">
                  نصوص القانون 18-05
                </button>
              )}
              {onOpenNeutralityCharter && (
                <button onClick={onOpenNeutralityCharter} className="hover:text-amber-400 underline">
                  ميثاق الحياد
                </button>
              )}
            </div>
            <span className="text-amber-400 font-bold">الحصانة القانونية الجزائرية 🇩🇿</span>
          </div>

        </div>
      )}
    </>
  );
};
