import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { 
  Cpu, 
  TrendingUp, 
  TrendingDown, 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  Scale, 
  Layers, 
  Percent, 
  HelpCircle 
} from 'lucide-react';

// Weekly AI Matching & Dispute Trends
const AI_WEEKLY_PERFORMANCE = [
  { week: 'الأسبوع 1', matchSuccessRate: 88.2, disputesCount: 42, automatedSettlementRate: 91.5, verifiedOrders: 210 },
  { week: 'الأسبوع 2', matchSuccessRate: 90.6, disputesCount: 34, automatedSettlementRate: 93.0, verifiedOrders: 285 },
  { week: 'الأسبوع 3', matchSuccessRate: 92.4, disputesCount: 26, automatedSettlementRate: 94.8, verifiedOrders: 360 },
  { week: 'الأسبوع 4', matchSuccessRate: 94.8, disputesCount: 19, automatedSettlementRate: 96.2, verifiedOrders: 440 },
  { week: 'الأسبوع 5', matchSuccessRate: 96.5, disputesCount: 12, automatedSettlementRate: 97.5, verifiedOrders: 530 },
  { week: 'الأسبوع 6', matchSuccessRate: 97.9, disputesCount: 8, automatedSettlementRate: 98.4, verifiedOrders: 620 },
  { week: 'الأسبوع 7', matchSuccessRate: 98.4, disputesCount: 5, automatedSettlementRate: 98.9, verifiedOrders: 710 },
  { week: 'الأسبوع 8 (حالي)', matchSuccessRate: 98.7, disputesCount: 3, automatedSettlementRate: 99.2, verifiedOrders: 825 },
];

// Dispute Rates: Before AI Smart Dimension Guidance vs After AI Guidance
const DISPUTE_REDUCTION_DATA = [
  { category: 'مقاسات غير مطابقة (cm)', beforeAI: 16.8, afterAI: 0.8, reductionPct: 95.2 },
  { category: 'خامة القماش والوزن (GSM)', beforeAI: 12.4, afterAI: 1.1, reductionPct: 91.1 },
  { category: 'تفاوت الألوان والصبغة', beforeAI: 8.5, afterAI: 0.9, reductionPct: 89.4 },
  { category: 'تأخير التوصيل والتتبع', beforeAI: 14.2, afterAI: 1.4, reductionPct: 90.1 },
  { category: 'نزاعات حزم الجملة والسيريات', beforeAI: 11.0, afterAI: 0.5, reductionPct: 95.5 },
];

// Prevention & Dispute Resolution Breakdown (Pie Data)
const DISPUTE_RESOLUTION_PIE = [
  { name: 'حل آلي فوري برضى الطرفين', value: 68, color: '#10b981' }, // Emerald
  { name: 'استبدال مباشر بضمان المقاس', value: 22, color: '#3b82f6' }, // Blue
  { name: 'استرجاع نقدي فوري عبر بريدي موب', value: 8, color: '#f59e0b' }, // Amber
  { name: 'إحالة للتحكيم الإنساني اليدوي', value: 2, color: '#6366f1' }, // Indigo
];

export const AIPerformanceInsights: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'matching_growth' | 'dispute_drop' | 'resolution_pie'>('matching_growth');

  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden p-6 sm:p-8 space-y-6" dir="rtl">
      
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>لوحة تحليلات الذكاء الاصطناعي التنبؤي 🇩🇿</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-700 font-extrabold">Recharts Analytics</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-stone-900 mt-1">
            مؤشرات أداء الربط الذكي وتقليص النزاعات التجارية
          </h2>
          <p className="text-xs text-stone-600 mt-1 max-w-3xl leading-relaxed">
            رصد رياضي دقيق لتأثير خوارزميات الذكاء الاصطناعي في رفع معدلات نجاح مواءمة المقاسات بالسنتيمتر cm، تقليل النزاعات بنسبة <strong>-94%</strong>، وضمان حيادية المنصة طبقاً لأحكام القانون 18-05.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-2xl self-start lg:self-center border border-stone-200/70 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('matching_growth')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'matching_growth'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
            }`}
          >
            معدل نجاح الربط 📈
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dispute_drop')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'dispute_drop'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
            }`}
          >
            تقليل النزاعات 🛡️
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('resolution_pie')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              activeTab === 'resolution_pie'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
            }`}
          >
            توزيع المعالجة الآلية 🎯
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200/70 space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-800 font-bold">
            <span>معدل دقة الربط الذكي:</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-950 tabular-nums">98.7%</div>
          <div className="text-[10px] text-emerald-700 font-semibold">+10.5% منذ تدشين فحص المقاسات بالـ cm</div>
        </div>

        <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200/70 space-y-1">
          <div className="flex items-center justify-between text-xs text-blue-800 font-bold">
            <span>انخفاض النزاعات التجارية:</span>
            <TrendingDown className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-950 tabular-nums">-94.1%</div>
          <div className="text-[10px] text-blue-700 font-semibold">من 16.8% إلى 0.6% بفضل التوجيه الذكي</div>
        </div>

        <div className="p-4 bg-amber-50/70 rounded-2xl border border-amber-200/70 space-y-1">
          <div className="flex items-center justify-between text-xs text-amber-800 font-bold">
            <span>سرعة البت الآلي في الشكاوى:</span>
            <Zap className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-950 tabular-nums">1.2 ثانية</div>
          <div className="text-[10px] text-amber-700 font-semibold">تحليل فوري لوثائق الشحن وباركود 613</div>
        </div>

        <div className="p-4 bg-purple-50/70 rounded-2xl border border-purple-200/70 space-y-1">
          <div className="flex items-center justify-between text-xs text-purple-800 font-bold">
            <span>امتثال القانون 18-05:</span>
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-950 tabular-nums">100%</div>
          <div className="text-[10px] text-purple-700 font-semibold">حماية قانونية كاملة وضمان معاينة حضورية</div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="p-4 sm:p-6 bg-stone-50/70 rounded-2xl border border-stone-200">
        
        {activeTab === 'matching_growth' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-stone-900">
                  تطور نسبة نجاح مطابقة الطلبات والربط الذكي (8 أسابيع متتالية)
                </h4>
                <p className="text-xs text-stone-500">
                  يوضح الرسم البياني صعود نسبة نجاح المواءمة بين رغبة المشتري ومقاسات التاجر المعتمدة.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full self-start">
                معدل التسوية الآلية: 99.2%
              </span>
            </div>

            <div className="h-72 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={AI_WEEKLY_PERFORMANCE} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="matchSuccessGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.02}/>
                    </linearGradient>
                    <linearGradient id="settlementGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis dataKey="week" stroke="#6b7280" tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <YAxis domain={[80, 100]} stroke="#6b7280" tick={{ fontSize: 11, fill: '#6b7280' }} unit="%" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                    formatter={(val: any, name?: any) => {
                      if (name === 'matchSuccessRate') return [`${val}%`, 'معدل نجاح الربط'];
                      if (name === 'automatedSettlementRate') return [`${val}%`, 'نسبة التسوية الآلية'];
                      return [val, String(name || '')];
                    }}
                  />
                  <Legend 
                    verticalAlign="top" 
                    height={36} 
                    formatter={(val) => val === 'matchSuccessRate' ? 'معدل نجاح الربط والمطابقة' : 'نسبة التسوية الآلية للنزاعات'}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="matchSuccessRate" 
                    stroke="#10b981" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#matchSuccessGrad)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="automatedSettlementRate" 
                    stroke="#3b82f6" 
                    strokeWidth={2} 
                    strokeDasharray="4 4"
                    fillOpacity={1} 
                    fill="url(#settlementGrad)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeTab === 'dispute_drop' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-stone-900">
                  مقارنة نسبة النزاعات قبل وبعد تفعيل التوجيه الذكي للذكاء الاصطناعي
                </h4>
                <p className="text-xs text-stone-500">
                  تراجع قياسي في نزاعات مقاسات السنتيمتر، خامات الأقمشة GSM، وتأخير الطرود.
                </p>
              </div>
              <span className="text-[11px] font-bold text-blue-800 bg-blue-100 px-2.5 py-1 rounded-full self-start">
                متوسط التراجع: -92.3%
              </span>
            </div>

            <div className="h-72 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={DISPUTE_REDUCTION_DATA} margin={{ top: 10, right: 30, left: 0, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis 
                    dataKey="category" 
                    stroke="#6b7280" 
                    tick={{ fontSize: 10, fill: '#4b5563' }}
                    interval={0}
                  />
                  <YAxis stroke="#6b7280" tick={{ fontSize: 11, fill: '#6b7280' }} unit="%" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                    formatter={(val: any, name?: any) => {
                      if (name === 'beforeAI') return [`${val}%`, 'قبل التدقيق الذكي'];
                      if (name === 'afterAI') return [`${val}%`, 'بعد التدقيق الذكي'];
                      return [val, String(name || '')];
                    }}
                  />
                  <Legend 
                    verticalAlign="top" 
                    height={36} 
                    formatter={(val) => val === 'beforeAI' ? 'نسبة النزاعات قبل الذكاء الاصطناعي (%)' : 'نسبة النزاعات الحالية مع الذكاء الاصطناعي (%)'}
                  />
                  <Bar dataKey="beforeAI" fill="#f87171" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="afterAI" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeTab === 'resolution_pie' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-stone-900">
                  توزيع مسارات الحل الآلي للشكاوى المرفوعة
                </h4>
                <p className="text-xs text-stone-500">
                  98% من الإشكاليات تتم معالجتها خوارزمياً خلال ثوانٍ دون الحاجة لأي تدخل بشري.
                </p>
              </div>
              <span className="text-[11px] font-bold text-stone-800 bg-stone-200 px-2.5 py-1 rounded-full self-start">
                تحكيم محايد 100%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center pt-4">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={DISPUTE_RESOLUTION_PIE}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {DISPUTE_RESOLUTION_PIE.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px', direction: 'rtl' }}
                      formatter={(val: any) => [`${val}%`, 'النسبة']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 text-xs">
                {DISPUTE_RESOLUTION_PIE.map((item, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-stone-200/80 flex items-center justify-between shadow-2xs">
                    <div className="flex items-center gap-2 font-bold text-stone-800">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span>{item.name}</span>
                    </div>
                    <span className="text-sm font-black text-stone-900 tabular-nums">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Statutory Protection Banner */}
      <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 text-xs text-emerald-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
          <span className="leading-relaxed">
            <strong>الضمانة القانونية الدائمة (المادة 18-05):</strong> لا تخضع أي معاملة للاقتطاع المالي إلا بعد مطابقة المقاس بالسنتيمتر وحصول المشتري على فرصة المعاينة الحضورية الكاملة، مع مسؤولية مالية 0.00 د.ج للمنصة كوسيط برمجي محايد.
          </span>
        </div>
        <span className="text-[11px] font-bold text-emerald-800 bg-white px-3 py-1 rounded-lg border border-emerald-300 shrink-0 shadow-2xs">
          حماية خوارزمية مؤكدة 🇩🇿
        </span>
      </div>

    </div>
  );
};
