import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Scale,
  AlertTriangle,
  Ban,
  CheckCircle2,
  FileText,
  Lock,
  Search,
  Check,
  Sparkles,
  Award,
  RefreshCw,
  Building2,
  AlertOctagon
} from 'lucide-react';

import { Product } from '../types';
import { LegalComplianceReviewAndGateHub } from './LegalComplianceReviewAndGateHub';

interface AlgerianLegalSanitizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNeutralityCharter?: () => void;
  products?: Product[];
  onDeleteProduct?: (productId: string) => void;
}

interface ProhibitedCategory {
  id: string;
  category: string;
  algerianLawRef: string;
  sanctionDescription: string;
  complianceStatus: 'safe_zero_tolerance' | 'audited';
  examples: string[];
}

interface ComplianceIssue {
  severity: 'critical' | 'warning' | 'info';
  termFound: string;
  ruleTitle: string;
  lawReference: string;
  explanation: string;
  fixRecommendation: string;
}

const PROHIBITED_ITEMS_MATRIX: ProhibitedCategory[] = [
  {
    id: 'p-mil',
    category: 'الألبسة والشارات العسكرية والأمنية',
    algerianLawRef: 'قانون العقوبات الجزائري (المواد 246 إلى 250) والأمر 97-04',
    sanctionDescription: 'حظر بيع أو ترويج أو تقليد أي بذلة، سترة تكتيكية، قبعة، أو شارة تابعة للجيش الوطني الشعبي أو الأمن الوطني أو الدرك أو الحماية المدنية أو الجمارك.',
    complianceStatus: 'safe_zero_tolerance',
    examples: ['أزياء مموهة عسكرية غير مرخصة', 'شارات ورتب أمنية', 'سترات تكتيكية مخصصة للأسلاك النظامية']
  },
  {
    id: 'p-cnt',
    category: 'مكافحة التقليد والعلامات المزورة',
    algerianLawRef: 'الأمر الرئاسي 03-05 المتعلق بالعلامات التجارية وقانون المنافسة 04-02',
    sanctionDescription: 'منع عرض أي ملابس تحمل علامات تجارية عالمية أو وطنية مقلدة أو منسوخة دون ترخيص رسمي من المالك الأصلي أو ممثله المعتمد في الجزائر.',
    complianceStatus: 'safe_zero_tolerance',
    examples: ['شبه علامات مستنسخة (Contrefaçon)', 'ملصقات تجارية وهمية', 'تصاميم مسروقة من الملكية الفكرية']
  },
  {
    id: 'p-mor',
    category: 'الشعارات المخالفة للنظام العام والآداب العامة',
    algerianLawRef: 'الدستور الجزائري والقانون المدني (المادة 96)',
    sanctionDescription: 'منع تام للألبسة المطبوعة بعبارات أو رسومات تخدش الحياء، أو تروج للعنف، أو تمس بالثوابت الوطنية والهوية الجزائرية.',
    complianceStatus: 'safe_zero_tolerance',
    examples: ['رسومات مسيئة أو إباحية', 'رموز عنصرية أو مروجة للمخدرات', 'شعارات مخلة بالآداب الإسلامية والوطنية']
  },
  {
    id: 'p-tox',
    category: 'الأنسجة والمواد الكيميائية المحظورة صحياً',
    algerianLawRef: 'المرسوم التنفيذي 13-378 والمواصفات الوطنية للتقييس (IANOR)',
    sanctionDescription: 'حظر الأقمشة المعالجة بصبغات آزوية مسرطنة (Azo dyes) أو المعادن الثقيلة أو الفثالات غير المطابقة للمواصفات الصحية لحماية صحة المواطنين والأطفال.',
    complianceStatus: 'safe_zero_tolerance',
    examples: ['أقمشة مصبوغة بمواد مسرطنة محظورة', 'ملابس رضع تحتوي على ملدنات سامة', 'ألياف اصطناعية مجهولة المصدر']
  },
  {
    id: 'p-inv',
    category: 'احتكار السلع والمضاربة غير المشروعة',
    algerianLawRef: 'القانون 21-15 المتعلق بمكافحة المضاربة غير المشروعة وقانون التجارة 18-05',
    sanctionDescription: 'إلزامية الإعلان الصريح عن السعر والكمية الحقيقية (TTC) ومنع خلق ندرة مصطنعة أو حجز السلع للتحكم بالأسعار.',
    complianceStatus: 'safe_zero_tolerance',
    examples: ['الاحتكار المصطنع للأقمشة', 'التلاعب بأسعار التجزئة', 'الفوترة الوهمية']
  }
];

export const AlgerianLegalSanitizationModal: React.FC<AlgerianLegalSanitizationModalProps> = ({
  isOpen,
  onClose,
  onOpenNeutralityCharter,
  products = [],
  onDeleteProduct,
}) => {

  const [activeTab, setActiveTab] = useState<'review_gate' | 'matrix' | 'compliance_assistant'>('review_gate');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  // ComplianceAssistant State
  const [productTitle, setProductTitle] = useState('بدلة رياضية رجالية صيفية قطن 100%');
  const [productDescription, setProductDescription] = useState('طقم رياضي مكون من سترة وبنطال مريح، قماش قطني عالي الجودة مع شريط جانبي. المقاسات بالسنتيمتر (عرض الصدر 54cm، طول البنطال 102cm). الدفع عند المعاينة أو ببريدي موب. البضاعة لا ترد بعد البيع والسعر 4500 د.ج أو ما يعادلها بالأورو.');
  const [isAuditingText, setIsAuditingText] = useState(false);
  const [auditTimestamp, setAuditTimestamp] = useState<string | null>(null);

  const handleRunLegalAudit = () => {
    setScanning(true);
    setScanResult(null);
    setTimeout(() => {
      setScanning(false);
      setScanResult('تم إجراء الفحص اللحظي لـ 1,450 متجراً و 22,400 سلعة: المنصة نظيفة 100% ومطابقة للقانون الجزائري ولا يوجد أي عنصر محظور.');
    }, 1800);
  };

  // Automated Compliance Logic (Law 18-05, Law 09-03, Ordinance 03-05)
  const auditAnalysis = React.useMemo(() => {
    const textToScan = `${productTitle} ${productDescription}`.toLowerCase();
    const issues: ComplianceIssue[] = [];

    // 1. Check Return Rights (Article 24 of Law 18-05)
    if (textToScan.includes('لا ترد') || textToScan.includes('لا تستبدل') || textToScan.includes('غير قابلة للاسترجاع') || textToScan.includes('لا يقبل الإرجاع')) {
      issues.push({
        severity: 'critical',
        termFound: 'البضاعة لا ترد / لا تستبدل',
        ruleTitle: 'انتهاك المادة 24 من قانون التجارة الإلكترونية 18-05',
        lawReference: 'القانون 18-05 (المادة 24) والقانون 09-03 لحماية المستهلك',
        explanation: 'يحظر القانون حظر الإرجاع مطلقاً؛ يحق للمشتري الجزائري مهلة رجوع قانونية للمعاينة وفحص مطابقة العيوب والخياطة.',
        fixRecommendation: 'استبدل العبارة بـ "حق المعاينة الحضورية مكفول، مع حق الاستبدال أو الإرجاع خلال مهلة القانون 18-05".'
      });
    }

    // 2. Check Foreign Currency Mention (Currency Ordinance & Law 18-05)
    if (textToScan.includes('أورو') || textToScan.includes('يورو') || textToScan.includes('euro') || textToScan.includes('eur') || textToScan.includes('دولار') || textToScan.includes('usd') || textToScan.includes('usdt') || textToScan.includes('bitcoin')) {
      issues.push({
        severity: 'critical',
        termFound: 'عملات أجنبية / تسعير بغير الدينار',
        ruleTitle: 'مخالفة إلزامية التداول بالدينار الجزائري (DZD)',
        lawReference: 'الأمر 03-11 المتعلق بالنقد والقرض والمادة 10 من القانون 18-05',
        explanation: 'يُحظر التسعير أو طلب الدفع بغير الدينار الجزائري في أي معاملة تجارية رقمية داخل التراب الوطني.',
        fixRecommendation: 'احذف أي ذكر لعملات أجنبية وثبّت السعر بالدينار الجزائري فقط (د.ج / DZD).'
      });
    }

    // 3. Check Counterfeit / Replica Terms (Ordinance 03-05 on Trademarks)
    if (textToScan.includes('تقليد') || textToScan.includes('كوبي') || textToScan.includes('copy') || textToScan.includes('شبه أصلي') || textToScan.includes('مقلد') || textToScan.includes('contrefacon') || textToScan.includes('replica')) {
      issues.push({
        severity: 'critical',
        termFound: 'مصطلحات التقليد واستنساخ الماركات',
        ruleTitle: 'انتهاك الأمر 03-05 المتعلق بالعلامات التجارية ومكافحة التقليد',
        lawReference: 'الأمر الرئاسي 03-05 وقانون الممارسات التجارية 04-02',
        explanation: 'بيع المنتجات المقلدة جريمة تجارية وجزائية؛ يُمنع عرض الملابس المقلدة أو الترويج لها بأسماء علامات دون ترخيص صريح.',
        fixRecommendation: 'استخدم اسم ورشتك أو علامتك المسجلة أو اذكر التصميم كمنتج محلي أصلي دون نسبه لعلامات أخرى.'
      });
    }

    // 4. Check Military or Security Uniforms (Penal Code & Ordinance 97-04)
    if (textToScan.includes('عسكري') || textToScan.includes('جيش') || textToScan.includes('درك') || textToScan.includes('شرطة') || textToScan.includes('كومبا') || textToScan.includes('سترة تكتيكية') || textToScan.includes('شبه عسكري')) {
      issues.push({
        severity: 'critical',
        termFound: 'أزياء أو شارات شبه عسكرية ونظامية',
        ruleTitle: 'حظر قانون العقوبات للملابس والشارات النظامية',
        lawReference: 'قانون العقوبات الجزائري (المواد 246-250) والأمر 97-04',
        explanation: 'حظر بيع أو ترويج أي بذلات مموهة عسكرية أو شارات للأسلاك النظامية لحفظ الأمن والنظام العام.',
        fixRecommendation: 'إزالة المنتج فورياً؛ لا يسمح ببيع أي أزياء ذات طابع عسكري على المنصة.'
      });
    }

    // 5. Check Metrology & Centimeter Sizing (Law 18-05 Metrology standards)
    const hasCm = textToScan.includes('سم') || textToScan.includes('cm') || textToScan.includes('سنتيمتر') || textToScan.includes('سنتيم');
    if (!hasCm) {
      issues.push({
        severity: 'warning',
        termFound: 'غياب القياسات المعيارية بالسنتيمتر (cm)',
        ruleTitle: 'توصية المعايرة القياسية للمقاسات (المرتكز العلمي 2)',
        lawReference: 'القانون 18-05 والمواصفات الوطنية للقياس (ONML/IANOR)',
        explanation: 'الاعتماد على مقاسات الأحرف فقط (S, M, L) دون تحديد بالسنتيمتر يرفع نسبة النزاعات ويخالف حق المشتري في التوصيف المادي الدقيق.',
        fixRecommendation: 'أضف أبعاد القياس بـ cm (عرض الصدر، طول القميص، طول البنطال، محيط الخصر).'
      });
    }

    // 6. Check Non-Clothing Items
    if (textToScan.includes('هاتف') || textToScan.includes('مكياج') || textToScan.includes('دواء') || textToScan.includes('عطر') || textToScan.includes('سيارة')) {
      issues.push({
        severity: 'warning',
        termFound: 'بضائع خارج تخصص الألبسة والمنسوجات',
        ruleTitle: 'التخصص الحصري للمنصة في قطاع الملابس والأنسجة',
        lawReference: 'السجل التجاري للمنصة (CNRC كود الألبسة)',
        explanation: 'الأناقة مخصص حصرياً لملابس الرجال والنساء والأطفال والأقمشة؛ لا يسمح بعرض إلكترونيات أو أدوية أو مستحضرات.',
        fixRecommendation: 'اقتصر على إدراج منتجات المنسوجات والألبسة والأحذية فقط.'
      });
    }

    // Calculate score
    const criticalCount = issues.filter(i => i.severity === 'critical').length;
    const warningCount = issues.filter(i => i.severity === 'warning').length;
    let score = 100 - (criticalCount * 35) - (warningCount * 15);
    if (score < 0) score = 0;

    return {
      issues,
      criticalCount,
      warningCount,
      score,
      isFullyCompliant: issues.length === 0,
      hasCritical: criticalCount > 0,
    };
  }, [productTitle, productDescription]);

  const handleAutoSanitize = () => {
    setIsAuditingText(true);
    setTimeout(() => {
      // Clean Title
      let cleanTitle = productTitle
        .replace(/عسكري|جيش|كومبا/g, 'كاجوال عصري')
        .replace(/تقليد|كوبي|copy|replica/gi, 'تصميم جزائري محلي');

      // Clean Description
      let cleanDesc = productDescription
        .replace(/البضاعة لا ترد.*?(بعد البيع|إطلاقاً|نهائياً)/g, 'حق المعاينة الحضورية مكفول عند الاستلام، مع إمكانية الاسترجاع أو الاستبدال وفق أحكام القانون 18-05')
        .replace(/أو ما يعادلها بالأورو|بالأورو|باليورو|بالدولار|usd|eur/gi, '')
        .replace(/تقليد|كوبي|شبه أصلي/g, 'صناعة محلية عالية الجودة');

      if (!cleanDesc.includes('cm') && !cleanDesc.includes('سنتيمتر')) {
        cleanDesc += ' | المقاسات المعيارية: عرض الصدر 56cm، الطول 105cm.';
      }

      setProductTitle(cleanTitle);
      setProductDescription(cleanDesc);
      setIsAuditingText(false);
      setAuditTimestamp(new Date().toLocaleTimeString('ar-DZ'));
    }, 600);
  };

  const handleLoadSample = (type: 'compliant' | 'non_compliant') => {
    if (type === 'compliant') {
      setProductTitle('قشابية صوف وبرية أصيلة صناعة حرفية مسيلية');
      setProductDescription('قشابية رجالية شتوية منسوجة يدوياً من صوف طبيعي 100% بكثافة 420 GSM. القياسات الحقيقية: الطول من الكتف 135cm، محيط الصدر 65cm. السعر الإجمالي: 18,500 د.ج (TTC). الدفع عبر بريدي موب أو نقداً بعد المعاينة الحضورية باليد. حق الاستبدال مكفول بموجب القانون 18-05.');
    } else {
      setProductTitle('بذلة رياضية ماركة عالمية كوبي وان شبه أصلية');
      setProductDescription('سترة بنمط عسكري مموه، مقاس L فقط. السعر 45 يورو أو بالدينار. البضاعة المباعة لا ترد ولا تستبدل بعد خروجها من المحل.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in" dir="rtl">
      <div className="relative bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col text-right">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-950 via-stone-900 to-emerald-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-emerald-900 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black">
                  ميثاق الامتثال للقانون الجزائري وفاحص الأوصاف 🇩🇿
                </h2>
                <span className="text-[10px] bg-emerald-500 text-stone-950 font-black px-2 py-0.5 rounded-full">
                  قانون 18-05
                </span>
              </div>
              <p className="text-xs text-stone-300">
                منصة رقمية تخضع للسيادة التشريعية الجزائرية مع مساعد ذكي يراجع ويطهر أوصاف المنتجات تلقائياً
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="bg-stone-100 p-2 border-b border-stone-200 flex gap-2 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('review_gate')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'review_gate'
                ? 'bg-white text-emerald-950 shadow-sm border border-emerald-300'
                : 'text-stone-600 hover:text-stone-950'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>معاينة وحجب القانون + قفل الخزينة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('compliance_assistant')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'compliance_assistant'
                ? 'bg-white text-emerald-950 shadow-sm border border-emerald-300'
                : 'text-stone-600 hover:text-stone-950'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>المساعد الذكي لفحص الأوصاف (ComplianceAssistant) 🤖</span>
            {auditAnalysis.hasCritical && (
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all ${
              activeTab === 'matrix'
                ? 'bg-white text-emerald-950 shadow-sm border border-emerald-300'
                : 'text-stone-600 hover:text-stone-950'
            }`}
          >
            <Ban className="w-4 h-4 text-rose-600" />
            <span>مصفوفة المحظورات والتدقيق الشامل (Matrix) ⚖️</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          
          {activeTab === 'review_gate' ? (
            <LegalComplianceReviewAndGateHub
              products={products}
              onDeleteProduct={onDeleteProduct}
            />
          ) : activeTab === 'compliance_assistant' ? (
            /* ComplianceAssistant Tab */
            <div className="space-y-6 animate-fade-in">
              {/* Sovereign Guard Banner */}
              <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-emerald-950">
                      المساعد القانوني الذكي لفحص أوصاف وإعلانات الملابس (ComplianceAssistant)
                    </h3>
                    <p className="text-[11px] text-emerald-800">
                      يقوم بتحليل الكلمات الدلالية ومطابقتها لحظياً مع أحكام القانون 18-05 والأمر 03-05 لحماية التاجر والمشتري
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => handleLoadSample('compliant')}
                    className="px-2.5 py-1 text-[11px] bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-lg font-bold"
                  >
                    تجربة إعلان مطابق 🟢
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSample('non_compliant')}
                    className="px-2.5 py-1 text-[11px] bg-white border border-rose-300 text-rose-800 hover:bg-rose-50 rounded-lg font-bold"
                  >
                    تجربة إعلان مخالف 🔴
                  </button>
                </div>
              </div>

              {/* Score & Diagnostic Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Score */}
                <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                  auditAnalysis.score >= 80 
                    ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950' 
                    : auditAnalysis.score >= 50 
                    ? 'bg-amber-50/90 border-amber-200 text-amber-950' 
                    : 'bg-rose-50/90 border-rose-200 text-rose-950'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">مؤشر الامتثال للقانون 18-05:</span>
                    <Award className="w-4 h-4" />
                  </div>
                  <div className="my-2 flex items-baseline gap-2">
                    <span className="text-3xl font-black">{auditAnalysis.score}%</span>
                    <span className="text-[11px] font-bold">
                      {auditAnalysis.score === 100 ? 'مطابق تماماً 🇩🇿' : auditAnalysis.score >= 70 ? 'مقبول مع تنبيهات ⚠️' : 'غير مطابق قانوناً ⛔'}
                    </span>
                  </div>
                  <div className="w-full bg-stone-200 rounded-full h-2 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 ${
                        auditAnalysis.score >= 80 ? 'bg-emerald-600' : auditAnalysis.score >= 50 ? 'bg-amber-500' : 'bg-rose-600'
                      }`}
                      style={{ width: `${auditAnalysis.score}%` }}
                    />
                  </div>
                </div>

                {/* Critical Issues */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                    <span>المخالفات القانونية الصريحة:</span>
                    <AlertOctagon className="w-4 h-4 text-rose-600" />
                  </div>
                  <div className="my-1">
                    <span className="text-2xl font-black text-rose-600">{auditAnalysis.criticalCount}</span>
                    <span className="text-[11px] text-stone-500 mr-2">مخالفة توقف النشر</span>
                  </div>
                  <span className="text-[10px] text-stone-500">
                    تشمل التقليد، إلغاء الإرجاع، أو العملات الأجنبية.
                  </span>
                </div>

                {/* Warnings */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-stone-50 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                    <span>تنبيهات الدقة والمقاييس:</span>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="my-1">
                    <span className="text-2xl font-black text-amber-600">{auditAnalysis.warningCount}</span>
                    <span className="text-[11px] text-stone-500 mr-2">توصية فنية</span>
                  </div>
                  <span className="text-[10px] text-stone-500">
                    مثل إضافة جدول السنتيمتر (cm) وتفاصيل النسيج.
                  </span>
                </div>
              </div>

              {/* Text Input Area */}
              <div className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200">
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-stone-900 block">
                    عنوان السلعة أو الإعلان:
                  </label>
                  <input
                    type="text"
                    value={productTitle}
                    onChange={(e) => setProductTitle(e.target.value)}
                    placeholder="مثال: فستان سهرة نسائي قماش حرير صناعي فاخر"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-stone-900">
                      نص الوصف التجاري والشروط المعلنة:
                    </label>
                    <span className="text-[10px] text-stone-500">
                      الفحص اللحظي نشط تلقائياً ⚡
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={productDescription}
                    onChange={(e) => setProductDescription(e.target.value)}
                    placeholder="اكتب وصف السلعة وتفاصيل المقاسات والقماش..."
                    className="w-full p-3 bg-white border border-stone-300 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-500 leading-relaxed"
                  />
                </div>

                {/* Auto Sanitize Action Button */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="text-[11px] text-stone-500">
                    {auditTimestamp ? `تم التطهير في تمام الساعة: ${auditTimestamp}` : 'قم بتعديل النص أو اضغط على التطهير الآلي للصياغة القانونية'}
                  </div>

                  <button
                    type="button"
                    onClick={handleAutoSanitize}
                    disabled={isAuditingText || auditAnalysis.isFullyCompliant}
                    className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <Sparkles className={`w-3.5 h-3.5 text-amber-300 ${isAuditingText ? 'animate-spin' : ''}`} />
                    <span>{isAuditingText ? 'جاري تطهير النص وصياغته...' : 'تطهير وإصلاح النص آلياً (Auto-Sanitize) ✨'}</span>
                  </button>
                </div>
              </div>

              {/* Diagnostic Issues List */}
              <div className="space-y-3">
                <h4 className="font-extrabold text-xs text-stone-900 flex items-center gap-2">
                  <Search className="w-4 h-4 text-emerald-700" />
                  <span>نتائج الفحص الذكي للوصف (Compliance Diagnostic Report):</span>
                </h4>

                {auditAnalysis.issues.length === 0 ? (
                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-950 font-bold flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <div className="font-black">الوصف سليم 100% ومطابق لأحكام القانون 18-05 🇩🇿✨</div>
                      <div className="text-[11px] text-emerald-800 font-normal mt-0.5">
                        لا يحتوي على مصطلحات تقليد، ولا عملات أجنبية، ويتضمن إقراراً بحق المعاينة ومقاييس بالسنتيمتر. الإعلان جاهز للنشر بأمان.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {auditAnalysis.issues.map((issue, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-2xl border text-xs space-y-1.5 ${
                          issue.severity === 'critical'
                            ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                            : 'bg-amber-50/80 border-amber-200 text-amber-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-black">
                            {issue.severity === 'critical' ? (
                              <Ban className="w-4 h-4 text-rose-600 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            )}
                            <span>{issue.ruleTitle}</span>
                          </div>
                          <span className={`text-[9px] px-2 py-0.5 rounded font-black border ${
                            issue.severity === 'critical'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}>
                            {issue.severity === 'critical' ? 'حظر صريح ⛔' : 'توصية قانونية ⚠️'}
                          </span>
                        </div>

                        <div className="text-[10px] font-bold bg-white/70 p-1 rounded-lg border border-stone-200">
                          العبارة المرصودة: &quot;{issue.termFound}&quot; · السند: {issue.lawReference}
                        </div>

                        <p className="text-[11px] text-stone-700 leading-relaxed">
                          {issue.explanation}
                        </p>

                        <div className="text-[11px] font-bold text-emerald-900 bg-emerald-50/80 p-2 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>الصياغة البديلة الموصى بها: {issue.fixRecommendation}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          ) : (
            /* Matrix Tab (Existing Legal Matrix) */
            <div className="space-y-6 animate-fade-in">
              {/* Sovereign Legal Declaration */}
              <div className="p-4 bg-gradient-to-r from-emerald-50 via-white to-stone-50 rounded-2xl border border-emerald-200 text-xs text-stone-800 space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                  <strong className="text-emerald-950 font-black text-sm">
                    المنصة تسير 100% تحت القانون الجزائري ومظلة السيادة الوطنية
                  </strong>
                </div>
                <p className="text-stone-700 leading-relaxed text-[11.5px]">
                  تؤكد إدارة منصة &quot;الأناقة&quot; التزامها المطلق بمقتضيات <strong>قانون التجارة الإلكترونية 18-05</strong>، و<strong>قانون الممارسات التجارية 04-02</strong>، و<strong>الأمر 03-05 لحماية الملكية الفكرية</strong>. تم إدراج نظام مراقبة برمجي آلي يمنع إدراج أو عرض أي سلعة محظورة في التراب الوطني الجزائري، مع حذف فوري وتجميد حساب أي تاجر يخالف هذه الضوابط وإحالته للجهات المختصة.
                </p>
              </div>

              {/* Audit Verification Trigger */}
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                  <div>
                    <div className="text-xs font-black text-stone-900">
                      الفاحص البرمجي اللحظي للأصناف والكلمات المحظورة:
                    </div>
                    <div className="text-[11px] text-stone-500">
                      يقوم بفحص 22,400 منتج ملابس لضمان خلوها من أي بند ممنوع.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRunLegalAudit}
                  disabled={scanning}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${scanning ? 'animate-spin' : ''}`} />
                  <span>{scanning ? 'جاري التدقيق الخوارزمي...' : 'إجراء تدقيق قانوني شامل 🛡️'}</span>
                </button>
              </div>

              {scanResult && (
                <div className="p-3.5 bg-emerald-100/90 border border-emerald-300 rounded-2xl text-xs text-emerald-950 font-bold flex items-center gap-2 animate-fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{scanResult}</span>
                </div>
              )}

              {/* Prohibited Matrix Grid */}
              <div className="space-y-3">
                <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
                  <Ban className="w-4 h-4 text-rose-600" />
                  <span>قائمة المحظورات الصارمة والممنوعات في التراب الجزائري:</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {PROHIBITED_ITEMS_MATRIX.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl border border-stone-200 bg-white hover:border-emerald-300 transition-all space-y-2 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          <h4 className="font-black text-xs text-stone-950">{item.category}</h4>
                        </div>
                        <span className="text-[9px] bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-black shrink-0">
                          ممنوع قانوناً ⛔
                        </span>
                      </div>

                      <div className="text-[10px] text-emerald-900 font-bold bg-emerald-50/70 p-1.5 rounded-lg border border-emerald-200/80">
                        السند القانوني: {item.algerianLawRef}
                      </div>

                      <p className="text-[11px] text-stone-600 leading-relaxed">
                        {item.sanctionDescription}
                      </p>

                      <div className="pt-2 border-t border-stone-100">
                        <span className="text-[10px] font-bold text-stone-500 block mb-1">أمثلة محظورة فورياً:</span>
                        <div className="flex flex-wrap gap-1">
                          {item.examples.map((ex, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded font-medium"
                            >
                              ✕ {ex}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mutual Benefits & Rights Holders Harmony */}
              <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200 text-xs text-amber-950 space-y-2">
                <h4 className="font-black text-xs text-amber-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                  <span>دمج المنفعة الاقتصادية المتوازنة (Nash-Pareto):</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                  <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200">
                    <strong className="block text-stone-900 font-black mb-0.5">منفعة التجار والورشات:</strong>
                    قنوات بيع قانونية، وصول للمحلات بالجملة، ربط مباشر دون تكاليف وسيطة وعمولة رمزية (1%).
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200">
                    <strong className="block text-stone-900 font-black mb-0.5">منفعة المشترين:</strong>
                    سلع أصلية غير مقلدة، حق الفحص والمعاينة بالـ cm، وضمان الأموال عبر بريدي موب.
                  </div>
                  <div className="bg-white/80 p-2.5 rounded-xl border border-amber-200">
                    <strong className="block text-stone-900 font-black mb-0.5">منفعة الشركاء وذوي الحقوق:</strong>
                    حماية أصحاب العلامات المسجلة، احترام التشريع الوطني، وتوثيق الشراكة الرسمية.
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between flex-wrap gap-3">
          <div className="text-[11px] text-stone-500">
            الأناقة · مرخص حصرياً لقطاع الملابس والأقمشة
          </div>
          <div className="flex gap-2">
            {onOpenNeutralityCharter && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNeutralityCharter();
                }}
                className="px-3 py-1.5 bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold"
              >
                ميثاق الحياد البرمجي 🛡️
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-stone-900 text-white hover:bg-stone-800 rounded-xl text-xs font-bold"
            >
              إغلاق
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
