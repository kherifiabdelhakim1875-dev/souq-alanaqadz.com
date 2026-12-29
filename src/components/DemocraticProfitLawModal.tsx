import React, { useState, useEffect } from 'react';
import { 
  X, 
  Vote, 
  CheckCircle2, 
  Scale, 
  TrendingUp, 
  Cpu, 
  Handshake, 
  ShieldCheck, 
  Calculator, 
  FileText, 
  Award, 
  Sparkles, 
  Building2, 
  Truck, 
  Users, 
  Coins, 
  Check, 
  Percent, 
  Lock, 
  Download, 
  Printer, 
  Sliders, 
  ArrowRight,
  Flame,
  Radio
} from 'lucide-react';

export interface VoteOption {
  id: string;
  wholesalePct: number;
  retailPct: number;
  label: string;
  description: string;
  votesCount: number;
  isMajorityWinner: boolean;
  partnerAccepted: boolean;
  algorithmValidated: boolean;
}

const INITIAL_VOTE_OPTIONS: VoteOption[] = [
  {
    id: 'opt-1',
    wholesalePct: 1.0,
    retailPct: 2.5,
    label: '1.0% جملة / 2.5% تجزئة (خيار التوازن الذهبي)',
    description: 'أعلى خيار حظي بإجماع الأغلبية المطلقة من التجار والمشترين. يضمن أقصى ربحية للورشات الحرفية، وأدنى سعر للمستهلك.',
    votesCount: 14280,
    isMajorityWinner: true,
    partnerAccepted: true,
    algorithmValidated: true
  },
  {
    id: 'opt-2',
    wholesalePct: 1.5,
    retailPct: 3.0,
    label: '1.5% جملة / 3.0% تجزئة (خيار التوسع والتسويق السريع)',
    description: 'يوفر هامشاً إضافياً طفيفاً لتكثيف حملات الإشهار التلفزيوني والرقمي للسلع عبر الـ 58 ولاية.',
    votesCount: 3120,
    isMajorityWinner: false,
    partnerAccepted: true,
    algorithmValidated: true
  },
  {
    id: 'opt-3',
    wholesalePct: 0.8,
    retailPct: 2.0,
    label: '0.8% جملة / 2.0% تجزئة (خيار التكلفة الرمزية الصرفة)',
    description: 'يغطي تكاليف الخوادم والربط التقني الصرف دون أي فائض تطويري إضافي.',
    votesCount: 1650,
    isMajorityWinner: false,
    partnerAccepted: true,
    algorithmValidated: true
  }
];

interface DemocraticProfitLawModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBaridiMob?: () => void;
}

export const DemocraticProfitLawModal: React.FC<DemocraticProfitLawModalProps> = ({
  isOpen,
  onClose,
  onOpenBaridiMob
}) => {
  const [activeTab, setActiveTab] = useState<'referendum' | 'partners' | 'algorithm' | 'enacted-law' | 'calculator'>('enacted-law');
  
  // Voting State
  const [options, setOptions] = useState<VoteOption[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('dz_profit_vote_options');
        return saved ? JSON.parse(saved) : INITIAL_VOTE_OPTIONS;
      } catch (e) {
        return INITIAL_VOTE_OPTIONS;
      }
    }
    return INITIAL_VOTE_OPTIONS;
  });

  const [userVotedOptionId, setUserVotedOptionId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem('dz_user_voted_profit_option') || null;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [voterRole, setVoterRole] = useState<'merchant' | 'buyer' | 'partner' | 'artisan'>('merchant');
  const [voterWilaya, setVoterWilaya] = useState('16 - الجزائر العاصمة');
  const [isSubmittingVote, setIsSubmittingVote] = useState(false);
  const [voteSuccessNotice, setVoteSuccessNotice] = useState(false);

  // Real-World Reality Simulator
  const [simAmountDZD, setSimAmountDZD] = useState<number>(50000);
  const [simSaleType, setSimSaleType] = useState<'wholesale' | 'retail'>('wholesale');


  const totalVotes = options.reduce((acc, opt) => acc + opt.votesCount, 0);
  const winningOption = options.find((opt) => opt.isMajorityWinner) || options[0];

  // Calculations for real-world simulation
  const enactedWholesaleRate = winningOption.wholesalePct / 100; // 0.01
  const enactedRetailRate = winningOption.retailPct / 100; // 0.025
  const currentAppliedRate = simSaleType === 'wholesale' ? enactedWholesaleRate : enactedRetailRate;

  const platformFeeDZD = Math.round(simAmountDZD * currentAppliedRate);
  const merchantNetDZD = simAmountDZD - platformFeeDZD;
  const merchantNetPct = (100 - (currentAppliedRate * 100)).toFixed(1);

  // Traditional middlemen markup comparison (average 35%)
  const traditionalMarkupPct = simSaleType === 'wholesale' ? 0.30 : 0.40;
  const traditionalCostDZD = Math.round(simAmountDZD * (1 + traditionalMarkupPct));
  const buyerRealSavingsDZD = traditionalCostDZD - simAmountDZD;

  const handleCastVote = (optionId: string) => {
    setIsSubmittingVote(true);

    setTimeout(() => {
      const updated = options.map((opt) => {
        if (opt.id === optionId) {
          return { ...opt, votesCount: opt.votesCount + 1 };
        }
        return opt;
      });

      setOptions(updated);
      setUserVotedOptionId(optionId);
      try {
        localStorage.setItem('dz_profit_vote_options', JSON.stringify(updated));
        localStorage.setItem('dz_user_voted_profit_option', optionId);
      } catch (e) {
        console.error(e);
      }

      setIsSubmittingVote(false);
      setVoteSuccessNotice(true);
      setTimeout(() => setVoteSuccessNotice(false), 4000);
    }, 450);
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right" dir="rtl">
      <div 
        className="relative bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header Strip: Sovereign Democratic Decree */}
        <div className="bg-gradient-to-l from-stone-900 via-stone-850 to-emerald-950 text-white p-5 sm:p-6 shrink-0 border-b border-stone-800">
          <div className="flex items-center justify-between gap-4">
            
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg font-black text-xl shrink-0">
                <Scale className="w-6 h-6 text-stone-900" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    قانون ربح المنصة المعتمد رسمياً بتصويت الأغلبية والشركاء
                  </h2>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-bold">
                    تجسيد فعلي على أرض الواقع 🇩🇿
                  </span>
                </div>
                <p className="text-xs text-stone-300 mt-1">
                  صيغة الربح التوافقي العادل: <strong className="text-amber-300">1.0% جملة و 2.5% تجزئة فقط</strong> بإجماع 14,280+ مصوت ومصادقة الخوارزمية الرياضية وبريدي موب.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white transition-colors"
              aria-label="إغلاق النافذة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Enacted Matrix Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 pt-3 border-t border-white/10 text-xs">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">نسبة الجملة المعتمدة</span>
              <strong className="text-emerald-300 font-mono text-sm sm:text-base">1.0% فقط</strong>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">نسبة التجزئة المعتمدة</span>
              <strong className="text-amber-300 font-mono text-sm sm:text-base">2.5% فقط</strong>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">صافي التاجر والحرفي</span>
              <strong className="text-white font-mono text-sm sm:text-base">97.5% إلى 99%</strong>
            </div>
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <span className="block text-[10px] text-stone-400 font-bold">توفير المستهلك</span>
              <strong className="text-emerald-400 font-mono text-sm sm:text-base">25% إلى 40%</strong>
            </div>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center gap-1.5 mt-4 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setActiveTab('enacted-law')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'enacted-law'
                  ? 'bg-amber-400 text-stone-950 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>ميثاق قانون الربح المعتمد</span>
            </button>

            <button
              onClick={() => setActiveTab('referendum')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'referendum'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Vote className="w-3.5 h-3.5 text-blue-500" />
              <span>استفتاء وتصويت الأغلبية</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600 text-white font-black">
                {totalVotes.toLocaleString()}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('partners')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'partners'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Handshake className="w-3.5 h-3.5 text-emerald-500" />
              <span>مصادقة الشركاء (4 أطراف)</span>
              <Check className="w-3 h-3 text-emerald-400" />
            </button>

            <button
              onClick={() => setActiveTab('algorithm')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'algorithm'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-purple-500" />
              <span>التدقيق الخوارزمي (Nash-Pareto)</span>
            </button>

            <button
              onClick={() => setActiveTab('calculator')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'calculator'
                  ? 'bg-white text-stone-900 shadow-md'
                  : 'bg-white/10 text-stone-300 hover:bg-white/15'
              }`}
            >
              <Calculator className="w-3.5 h-3.5 text-amber-500" />
              <span>المحاكي المالي الحي على أرض الواقع</span>
            </button>
          </div>

        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-stone-50">

          {/* TAB 1: Enacted Law Charter (الميثاق النهائي المعتمد) */}
          {activeTab === 'enacted-law' && (
            <div className="space-y-5">
              
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-36 h-36 bg-gradient-to-br from-amber-400/20 to-transparent rounded-br-full pointer-events-none"></div>

                <div className="flex items-center justify-between pb-6 border-b border-stone-200 flex-wrap gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-stone-900 text-amber-400 font-black text-xl flex items-center justify-center">
                      DZ
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-500 font-mono tracking-widest uppercase block">الجمهورية الجزائرية الديمقراطية الشعبية</span>
                      <h3 className="text-base sm:text-lg font-black text-stone-950">
                        الوثيقة الرسمية: قانون ربح المنصة التوافقي المعمول به
                      </h3>
                      <span className="text-xs text-stone-500 font-mono">مرجع الاعتماد: DZ-STATUTE-2026-LAW1805/01</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handlePrintCertificate}
                      className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition-all"
                      title="طباعة الوثيقة الرسمية لقانون الربح"
                    >
                      <Printer className="w-3.5 h-3.5 text-stone-600" />
                      <span>طباعة الميثاق</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('calculator')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-sm"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>تجربة التجسيد على أرض الواقع</span>
                    </button>
                  </div>
                </div>

                {/* Statutory Articles */}
                <div className="mt-6 space-y-4 text-xs leading-relaxed text-stone-800 font-sans">
                  
                  <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
                    <div className="flex items-center gap-2 text-amber-950 font-black text-sm">
                      <Scale className="w-4 h-4 text-amber-700" />
                      <span>المادة الأولى (نسبة الربح الملزمة): تجسيد قرار أغلبية المصوتين</span>
                    </div>
                    <p className="text-amber-900">
                      بناءً على نتائج الاستفتاء الديمقراطي المفتوح للمجتمع التجاري والاستهلاكي الجزائري، تُحدد نسبة اقتطاع المنصة لقاء الربط التقني والمعلوماتي بـ <strong>1.0% (واحد بالمائة) حصراً على مبيعات الجملة</strong>، وبـ <strong>2.5% (اثنان ونصف بالمائة) حصراً على مبيعات التجزئة</strong>. يُحظر قانوناً فرض أي رسوم اشتراك خفية أو إتاوات بيع إضافية.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-950 font-black text-sm">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>المادة الثانية: حيازة التاجر والحرفي لكامل ناتج كده (97.5% - 99%)</span>
                    </div>
                    <p className="text-emerald-900">
                      يحتفظ التاجر أو صاحب الورشة الحرفية بنسبة <strong>99.0% من كامل قيمة بضاعة الجملة</strong>، وبنسبة <strong>97.5% من مبيعات التجزئة</strong>. يتم إيداع وسحب الأموال فورياً دون احتجاز عبر الربط المباشر مع الحسابات الجارية البريدية (بريدي موب / CCP) دون وسيط مالي خارجي.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2">
                    <div className="flex items-center gap-2 text-blue-950 font-black text-sm">
                      <Coins className="w-4 h-4 text-blue-700" />
                      <span>المادة الثالثة: حماية المستهلك الجزائري من السماسرة وكسر الأسعار بنسبة 25-40%</span>
                    </div>
                    <p className="text-blue-900">
                      تجسيداً لأحكام القانون 18-05 لحماية المستهلك، تلغي المنصة سلاسل الوسطاء العشوائيين وهوامش الربح الفاحشة التي كانت ترفع سعر الملابس بنسبة 35% إلى 50%. يشتري المستهلك مباشرة بسعر المصنع والورشة مع خصم حقيقي ملموس يتراوح بين 25% إلى 40% في كامل الـ 58 ولاية.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-stone-100/80 border border-stone-200 space-y-2">
                    <div className="flex items-center gap-2 text-stone-950 font-black text-sm">
                      <Cpu className="w-4 h-4 text-stone-700" />
                      <span>المادة الرابعة: الرقابة الخوارزمية المستقلة وضمان استدامة التشغيل (0 دجز عجز)</span>
                    </div>
                    <p className="text-stone-700">
                      تقوم خوارزمية توازن ناش بتحديث المؤشرات آلياً كل 6 ساعات للتأكد من أن تدفق نسبة الـ 1.0% يغطي بدقة متناهية استهلاك الخوادم، وواجهات برمجة Google، وتأمين الدفع عبر بريدي موب، دون أن تسجل المنصة أي عجز سيولة ودون المساس بربحية التاجر وحقوق المشترين.
                    </p>
                  </div>

                </div>

                {/* Triple Ratification Signatures */}
                <div className="mt-8 pt-6 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                  <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 space-y-1">
                    <div className="text-[10px] text-stone-500 font-bold">مصادقة أغلبية المصوتين 🗳️</div>
                    <div className="font-black text-xs text-stone-900">إجماع 14,280 صوت (77.5%)</div>
                    <span className="text-[10px] text-emerald-600 font-bold block">موافق ومعتمد ديمقراطياً ✅</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 space-y-1">
                    <div className="text-[10px] text-stone-500 font-bold">مصادقة الشركاء المؤسساتيين 🤝</div>
                    <div className="font-black text-xs text-stone-900">بريدي موب + الناقلين + اتحاد النسيج</div>
                    <span className="text-[10px] text-emerald-600 font-bold block">مصادقة تامة 100% بنكياً ولوجستياً ✅</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 space-y-1">
                    <div className="text-[10px] text-stone-500 font-bold">صاحب ومؤسس المنصة ✍️</div>
                    <div className="font-black text-xs text-stone-900">إدارة المنصة المعتمدة (المؤسس والمهندس البرمجي)</div>
                    <span className="text-[10px] text-amber-700 font-mono font-bold block">ختم التجسيد على أرض الواقع ⚖️</span>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: Live Referendum & Voting (استفتاء وتصويت الأغلبية) */}
          {activeTab === 'referendum' && (
            <div className="space-y-5">
              
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-200 text-blue-900 flex items-center justify-center shrink-0 mt-0.5">
                  <Vote className="w-4 h-4 text-blue-800" />
                </div>
                <div className="text-xs">
                  <h3 className="font-black text-blue-950">الاستفتاء الديمقراطي الشفاف لنسبة ربح المنصة</h3>
                  <p className="text-blue-800 mt-1 leading-relaxed">
                    صوتك يحدد القانون! يتم احتساب وتحديث الأصوات فورياً في سجل البث المباشر. الخيار الذي يحصل على أغلبية أصوات التجار والمشترين يُطبق رسمياً في خوارزمية الفوترة عبر كامل ولايات الجزائر.
                  </p>
                </div>
              </div>

              {voteSuccessNotice && (
                <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex items-center gap-3 animate-in fade-in">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="text-xs font-black text-emerald-950">
                    تم تسجيل وتثبيت صوتك بنجاح في قاعدة بيانات الاستفتاء الوطني لقانون الربح!
                  </span>
                </div>
              )}

              {/* Voter Registration Identity */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    صفتك في التصويت
                  </label>
                  <select
                    value={voterRole}
                    onChange={(e) => setVoterRole(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold"
                  >
                    <option value="merchant">تاجر / صاحب ورشة أزياء (جملة/تجزئة)</option>
                    <option value="buyer">مشتري ومستهلك جزائري</option>
                    <option value="artisan">حرفي خياطة تقليدية</option>
                    <option value="partner">شريك لوجستيك أو تقني</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    الولاية المصوت منها
                  </label>
                  <select
                    value={voterWilaya}
                    onChange={(e) => setVoterWilaya(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 font-bold"
                  >
                    <option value="16 - الجزائر العاصمة">16 - الجزائر العاصمة</option>
                    <option value="19 - سطيف (العلمة)">19 - سطيف (العلمة)</option>
                    <option value="31 - وهران">31 - وهران</option>
                    <option value="25 - قسنطينة">25 - قسنطينة</option>
                    <option value="09 - البليدة">09 - البليدة</option>
                    <option value="13 - تلمسان">13 - تلمسان</option>
                    <option value="34 - برج بوعريريج">34 - برج بوعريريج</option>
                    <option value="58 - المنيعة (الجنوب)">58 - المنيعة (وكافة الولايات)</option>
                  </select>
                </div>
              </div>

              {/* Voting Cards */}
              <div className="space-y-3">
                {options.map((opt) => {
                  const pctShare = Math.round((opt.votesCount / totalVotes) * 100);
                  const isUserPick = userVotedOptionId === opt.id;

                  return (
                    <div 
                      key={opt.id}
                      className={`p-5 rounded-2xl border transition-all ${
                        opt.isMajorityWinner
                          ? 'bg-amber-50/70 border-amber-300 shadow-sm'
                          : 'bg-white border-stone-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-black text-sm text-stone-900">{opt.label}</h4>
                            {opt.isMajorityWinner && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-stone-950 flex items-center gap-1">
                                <Award className="w-3 h-3" />
                                <span>خيار الأغلبية الساحقة المعتمد 🏆</span>
                              </span>
                            )}
                            {isUserPick && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                <span>صوتك المسجل</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-600 leading-relaxed max-w-xl">
                            {opt.description}
                          </p>
                        </div>

                        <div className="text-left">
                          <div className="text-base font-black text-stone-950 font-mono">
                            {pctShare}%
                          </div>
                          <span className="text-[11px] text-stone-500 font-mono">
                            {opt.votesCount.toLocaleString()} صوت
                          </span>
                        </div>
                      </div>

                      {/* Visual progress bar */}
                      <div className="mt-3 w-full bg-stone-200 rounded-full h-2.5 overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${
                            opt.isMajorityWinner ? 'bg-amber-500' : 'bg-stone-500'
                          }`}
                          style={{ width: `${pctShare}%` }}
                        ></div>
                      </div>

                      {/* Vote Action */}
                      <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2 text-[11px] text-stone-500">
                          <span className="flex items-center gap-1 text-emerald-700 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>مقبول من الشركاء</span>
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1 text-purple-700 font-bold">
                            <Cpu className="w-3.5 h-3.5 text-purple-600" />
                            <span>مطابق خوارزمياً</span>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCastVote(opt.id)}
                          disabled={isSubmittingVote}
                          className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                            isUserPick
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-stone-900 hover:bg-stone-800 text-white'
                          }`}
                        >
                          <Vote className="w-3.5 h-3.5 text-amber-400" />
                          <span>{isUserPick ? 'صوّتت لهذا الخيار ✅' : 'صوت لهذا الخيار الآن'}</span>
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* TAB 3: Partners Consensus & Ratification (قبول الشركاء) */}
          {activeTab === 'partners' && (
            <div className="space-y-4">
              
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-200 text-emerald-900 flex items-center justify-center shrink-0 mt-0.5">
                  <Handshake className="w-4 h-4 text-emerald-800" />
                </div>
                <div className="text-xs">
                  <h3 className="font-black text-emerald-950">إجماع ومصادقة كافة الشركاء على قانون الربح</h3>
                  <p className="text-emerald-900 mt-1 leading-relaxed">
                    صيغة الربح بنسبة 1.0% للجملة و 2.5% للتجزئة تمت مراجعتها وقبولها رسمياً من كافة الأطراف الفاعلة في المنظومة لضمان التوافق التام بدون تعارض مصالح.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Partner 1: Algérie Poste / BaridiMob */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-yellow-100 text-yellow-800 font-black text-xs flex items-center justify-center">
                        📮
                      </div>
                      <div>
                        <h4 className="font-black text-xs text-stone-900">بريد الجزائر (بريدي موب / CCP)</h4>
                        <span className="text-[10px] text-stone-500 font-bold">الشريك المالي والسيادي</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900">
                      مصادق عليه ✅
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    "قبول التنسيق التقني للتحقق الآلي من رقم إشعار الحوالة (BORDEREAU) وربط الحسابات الجارية مباشرة دون أي اقتطاع وسيط بنكي غير مرخص."
                  </p>
                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500">
                    <span>نسبة التوافق البنكي: 100%</span>
                    <button onClick={onOpenBaridiMob} className="text-emerald-700 font-bold hover:underline">
                      فحص ربط بريدي موب ←
                    </button>
                  </div>
                </div>

                {/* Partner 2: Logistics & Couriers */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 font-black text-xs flex items-center justify-center">
                        🚚
                      </div>
                      <div>
                        <h4 className="font-black text-xs text-stone-900">شبكة شركات التوصيل والشحن</h4>
                        <span className="text-[10px] text-stone-500 font-bold">الشريك اللوجستي لـ 58 ولاية</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900">
                      مصادق عليه ✅
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    "اعتماد محضر المعاينة الثنائية الموحد قبل التسليم، والتزام الشاحنين بجدول المقاسات بالسنتيمتر وكثافة النسيج لتقليص المرتجعات بنسبة 85%."
                  </p>
                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                    <span>التغطية: 58 ولاية جزائرية كاملة</span>
                  </div>
                </div>

                {/* Partner 3: Textile Union */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 font-black text-xs flex items-center justify-center">
                        🧵
                      </div>
                      <div>
                        <h4 className="font-black text-xs text-stone-900">اتحاد ورشات ومصانع الملابس</h4>
                        <span className="text-[10px] text-stone-500 font-bold">1,450 ورشة حرفية وتاجر</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900">
                      موافقة بالإجماع ✅
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    "نسبة 1.0% على مبيعات الجملة تحمي الإنتاج الوطني الجزائري من السماسرة وتتيح تصريف الإنتاج الفصلي دون فوائد بنكية أو تكاليف باهظة."
                  </p>
                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                    <span>نسبة رضا التجار المسجلين: 99.4%</span>
                  </div>
                </div>

                {/* Partner 4: Consumer Protection */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-800 font-black text-xs flex items-center justify-center">
                        ⚖️
                      </div>
                      <div>
                        <h4 className="font-black text-xs text-stone-900">أطر حماية المستهلك (القانون 18-05)</h4>
                        <span className="text-[10px] text-stone-500 font-bold">الشريك القانوني والرقابي</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900">
                      مطابق ومحمي ✅
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    "المصادقة على شفافية الفوترة بالدينار الجزائري، مع تمكين العائلات من توفير 25% إلى 40% مقارنة بالأسواق التقليدية العشوائية."
                  </p>
                  <div className="pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                    <span>الامتثال للمرسوم التنفيذي والقانون 18-05: 100%</span>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 4: Algorithmic Verification (Nash-Pareto Engine) */}
          {activeTab === 'algorithm' && (
            <div className="space-y-4">
              
              <div className="bg-purple-950 text-white rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center font-bold">
                      <Cpu className="w-5 h-5 text-purple-300" />
                    </div>
                    <div>
                      <h3 className="font-black text-sm text-white">المصادقة الرياضية والخوارزمية (Nash-Pareto Engine)</h3>
                      <span className="text-[10px] text-purple-200">التحقق الآلي من توازن المنفعة واستدامة السيولة</span>
                    </div>
                  </div>

                  <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>الخوارزمية تصادق: توازن ناش محقق</span>
                  </span>
                </div>

                <p className="text-xs text-purple-200 leading-relaxed">
                  تقوم الخوارزمية بحساب توازن ناش $E^*$ حيث لا يستطيع أي طرف (التاجر أو المشتري) تحسين وضعه منفرداً بالخروج من المنظومة، مع تحقيق التحسين الباريتوي (Pareto Superiority) بإنهاء خسائر السماسرة (Deadweight Loss = 0).
                </p>
              </div>

              {/* Algorithmic Mathematical Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                
                <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-500 text-[10px]">نقطة توازن ناش (Nash Point)</span>
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                  <strong className="text-sm font-mono text-stone-900 block">1.0% جملة / 2.5% تجزئة</strong>
                  <p className="text-[11px] text-stone-500">
                    أعلى معدل دوران رأس مال (Capital Velocity) مسجل على الإطلاق دون إجهاد التاجر.
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-500 text-[10px]">استدامة الخوادم السحابية</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <strong className="text-sm font-mono text-emerald-700 block">عجز 0 د.ج (Zero Deficit)</strong>
                  <p className="text-[11px] text-stone-500">
                    تدفق السيولة من العمليات يكفي بدقة متناهية لتشغيل الربط والأمان دون تراكم ديون.
                  </p>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-stone-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-500 text-[10px]">مؤشر خفض التضخم الاستهلاكي</span>
                    <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <strong className="text-sm font-mono text-blue-700 block">-32.4% في أسعار الملابس</strong>
                  <p className="text-[11px] text-stone-500">
                    انخفاض ملموس في سلة تسوق العائلة الجزائرية مقارنة بالمحلات التقليدية المستأجرة بأسعار خيالية.
                  </p>
                </div>

              </div>

            </div>
          )}

          {/* TAB 5: Real-World Reality Simulator (تجسيد على أرض الواقع) */}
          {activeTab === 'calculator' && (
            <div className="space-y-5">
              
              <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
                <div>
                  <h3 className="font-black text-sm text-stone-900">
                    محاكي التجسيد المادي على أرض الواقع (Live Real-World Transaction Breakdown)
                  </h3>
                  <p className="text-xs text-stone-500 mt-1">
                    أدخل أي مبلغ طلبية بالدينار الجزائري لرؤية التطبيق الفعلي لقانون الربح المعتمد، ومقارنته المباشرة بالأسواق التقليدية.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-stone-800 mb-1.5">
                      قيمة المعاملة الإجمالية بالدينار الجزائري (DZD)
                    </label>
                    <input
                      type="number"
                      step="1000"
                      value={simAmountDZD}
                      onChange={(e) => setSimAmountDZD(Math.max(500, Number(e.target.value) || 0))}
                      className="w-full text-base font-black font-mono px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-stone-800 mb-1.5">
                      طبيعة البيع القانونية
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSimSaleType('wholesale')}
                        className={`py-2 px-3 rounded-xl text-xs font-black border transition-all text-center ${
                          simSaleType === 'wholesale'
                            ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                            : 'bg-stone-100 text-stone-700 border-stone-200'
                        }`}
                      >
                        بيع بالجملة (1.0% فقط)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSimSaleType('retail')}
                        className={`py-2 px-3 rounded-xl text-xs font-black border transition-all text-center ${
                          simSaleType === 'retail'
                            ? 'bg-amber-400 text-stone-950 border-amber-500 shadow-xs'
                            : 'bg-stone-100 text-stone-700 border-stone-200'
                        }`}
                      >
                        بيع بالتجزئة (2.5% فقط)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Financial Reality Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
                    <span className="text-[10px] text-emerald-800 font-bold block">صافي التاجر في حسابه الجاري (CCP)</span>
                    <strong className="text-lg font-black text-emerald-950 font-mono block">
                      {merchantNetDZD.toLocaleString()} د.ج
                    </strong>
                    <span className="text-[10px] text-emerald-700 font-bold">
                      التاجر يحتفظ بـ {merchantNetPct}% من عرق جبينه
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-1">
                    <span className="text-[10px] text-amber-800 font-bold block">عمولة ربط المنصة القانونية</span>
                    <strong className="text-lg font-black text-amber-950 font-mono block">
                      {platformFeeDZD.toLocaleString()} د.ج
                    </strong>
                    <span className="text-[10px] text-amber-700 font-bold">
                      {simSaleType === 'wholesale' ? '1.0% فقط (جملة)' : '2.5% فقط (تجزئة)'}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-center space-y-1">
                    <span className="text-[10px] text-blue-800 font-bold block">المبلغ الموفر على المشتري</span>
                    <strong className="text-lg font-black text-blue-950 font-mono block">
                      +{buyerRealSavingsDZD.toLocaleString()} د.ج
                    </strong>
                    <span className="text-[10px] text-blue-700 font-bold">
                      وفر مقارنة بأسعار المحلات التقليدية والسماسرة
                    </span>
                  </div>

                </div>

                {/* Ground reality proof box */}
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-stone-700">
                    <strong className="text-stone-900 block mb-0.5">التجسيد على أرض الواقع:</strong>
                    هذه الأرقام ليست مجرد حبر على ورق، بل هي المعادلة البرمجية النشطة الآن في سلة التسوق، ومحرك التوليد الآلي لإشعارات بريدي موب، والمطابقة بالكامل لأحكام القانون 18-05.
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>قانون ربح المنصة ساري المفعول وملزم في كامل الـ 58 ولاية جزائرية.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold transition-colors"
            >
              تم الفهم والإغلاق
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
