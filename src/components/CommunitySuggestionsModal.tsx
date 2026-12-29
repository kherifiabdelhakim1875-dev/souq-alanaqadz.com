import React, { useState, useEffect } from 'react';
import { 
  X, 
  MessageSquare, 
  Send, 
  ThumbsUp, 
  CheckCircle2, 
  Sparkles, 
  Clock, 
  UserCheck, 
  Filter, 
  ShieldCheck, 
  Award, 
  AlertCircle,
  Lightbulb,
  Cpu,
  Scale
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

export interface SuggestionItem {
  id: string;
  authorName: string;
  role: 'merchant' | 'buyer' | 'rights_holder' | 'partner' | 'legal_expert';
  roleLabel: string;
  wilaya: string;
  category: 'technical' | 'legal' | 'economic' | 'intellectual_property' | 'logistics';
  title: string;
  description: string;
  expectedBenefitDZD: string;
  upvotes: number;
  status: 'under_review' | 'algorithmic_approved' | 'implemented_in_code';
  statusLabel: string;
  submittedAt: string;
  responses?: Array<{
    responder: string;
    text: string;
    date: string;
  }>;
}

interface CommunitySuggestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ALGERIAN_WILAYAS_58 = [
  '01 - أدرار', '02 - الشلف', '03 - الأغواط', '04 - أم البواقي', '05 - باتنة',
  '06 - بجاية', '07 - بسكرة', '08 - بشار', '09 - البليدة', '10 - البويرة',
  '11 - تمنراست', '12 - تبسة', '13 - تلمسان', '14 - تيارت', '15 - تيزي وزو',
  '16 - الجزائر', '17 - الجلفة', '18 - جيجل', '19 - سطيف', '20 - سعيدة',
  '21 - سكيكدة', '22 - سيدي بلعباس', '23 - عنابة', '24 - قالمة', '25 - قسنطينة',
  '26 - المدية', '27 - مستغانم', '28 - المسيلة', '29 - معسكر', '30 - ورقلة',
  '31 - وهران', '32 - البيض', '33 - إليزي', '34 - برج بوعريريج', '35 - بومرداس',
  '36 - الطارف', '37 - تندوف', '38 - تسمسيلت', '39 - الوادي', '40 - خنشلة',
  '41 - سوق أهراس', '42 - تيبازة', '43 - ميلة', '44 - عين الدفلى', '45 - النعامة',
  '46 - عين تموشنت', '47 - غرداية', '48 - غليزان', '49 - تيميمون', '50 - برج باجي مختار',
  '51 - أولاد جلال', '52 - بني عباس', '53 - عين صالح', '54 - عين قزام', '55 - تقرت',
  '56 - جانت', '57 - المغير', '58 - المنيعة'
];

export const CommunitySuggestionsModal: React.FC<CommunitySuggestionsModalProps> = ({
  isOpen,
  onClose,
}) => {

  const [activeFilter, setActiveFilter] = useState<'all' | 'merchant' | 'buyer' | 'rights_holder' | 'legal_expert'>('all');
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [upvotedIds, setUpvotedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('dz_upvoted_suggestions');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Form State
  const [authorName, setAuthorName] = useState('');
  const [role, setRole] = useState<'merchant' | 'buyer' | 'rights_holder' | 'partner' | 'legal_expert'>('merchant');
  const [wilaya, setWilaya] = useState('16 - الجزائر');
  const [category, setCategory] = useState<'technical' | 'legal' | 'economic' | 'intellectual_property' | 'logistics'>('technical');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [expectedBenefitDZD, setExpectedBenefitDZD] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Load suggestions
  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await fetch('/api/suggestions');
        if (res.ok) {
          const data = await safeReadJsonBody<any>(res);
          if (data?.success && data.suggestions) {
            setSuggestions(data.suggestions);
          }
        }
      } catch (err) {
        console.error('Failed to load suggestions:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSuggestions();
  }, []);

  // Handle Upvote
  const handleUpvote = async (id: string) => {
    if (upvotedIds.includes(id)) return;

    // optimistic update
    setSuggestions(prev => prev.map(item => item.id === id ? { ...item, upvotes: item.upvotes + 1 } : item));
    const newUpvoted = [...upvotedIds, id];
    setUpvotedIds(newUpvoted);
    try {
      localStorage.setItem('dz_upvoted_suggestions', JSON.stringify(newUpvoted));
      await fetch(`/api/suggestions/${id}/upvote`, { method: 'POST' });
    } catch (e) {
      console.error('Upvote error:', e);
    }
  };

  // Submit New Suggestion
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setSubmitting(true);
    try {
      const payload = {
        authorName: authorName.trim() || 'عضو مجتمع الأناقة',
        role,
        wilaya,
        category,
        title: title.trim(),
        description: description.trim(),
        expectedBenefitDZD: expectedBenefitDZD.trim() || 'تعزيز الوفورات المشتركة وسلامة العمليات',
      };

      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await safeReadJsonBody<any>(res);
        if (data?.success && data.suggestion) {
          setSuggestions(prev => [data.suggestion, ...prev]);
          setSubmitSuccess(true);
          setTitle('');
          setDescription('');
          setExpectedBenefitDZD('');
          setTimeout(() => setSubmitSuccess(false), 4000);
        }
      }
    } catch (err) {
      console.error('Submission failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSuggestions = activeFilter === 'all'
    ? suggestions
    : suggestions.filter(s => s.role === activeFilter);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right" dir="rtl">
      <div className="relative bg-white rounded-3xl max-w-5xl w-full overflow-hidden shadow-2xl border border-stone-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center font-black shadow-sm shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  محور مقترحات المجتمع والتعليقات المبرمجة
                </h3>
                <span className="text-[11px] bg-amber-400/20 text-amber-300 font-bold px-2.5 py-0.5 rounded-full border border-amber-400/30">
                  كلا هذا مبرمج في المنصة
                </span>
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                تطوير مستمر يدمج التجار، المشترين، أصحاب الحقوق، والشركاء تحت مظلة القانون الجزائري
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          
          {/* Top Banner Explaining the Algorithmic Programming Integration */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-stone-700">
            <div className="flex items-start gap-2.5">
              <Lightbulb className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-stone-900 block mb-0.5">
                  هندسة تشاركية لحل نقائص التجارة التقليدية:
                </span>
                كل تعليق أو مقترح يتم تحليله خوارزمياً وبرمجته مباشرة في كود المنصة لتعظيم المنفعة وحماية حقوق الجميع دون وسطاء طفيليين.
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-amber-300 font-bold text-amber-900">
              <Scale className="w-4 h-4 text-emerald-600" />
              <span>معدل قبول القوانين: 99.4%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column (5 Cols): Add New Suggestion / Comment */}
            <div className="lg:col-span-5 bg-stone-50 rounded-2xl p-5 border border-stone-200">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-stone-200">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <h4 className="font-black text-sm text-stone-900">
                  إضافة تعليق أو مقترح لتطوير المنصة
                </h4>
              </div>

              {submitSuccess && (
                <div className="mb-4 bg-emerald-50 border border-emerald-300 text-emerald-800 p-3 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>تم إدراج مقترحك بنجاح! سيتم تحليله وبرمجته خوارزمياً في النظام.</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    الاسم أو الورشة / المؤسسة:
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="مثال: ورشة الأصالة للخياطة / كريم من وهران"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-stone-700 font-bold mb-1">
                      صفتك في المنصة:
                    </label>
                    <select
                      value={role}
                      onChange={(e: any) => setRole(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    >
                      <option value="merchant">تاجر / ورشة</option>
                      <option value="buyer">مشتري جزائري</option>
                      <option value="rights_holder">صاحب حقوق / مصمم</option>
                      <option value="partner">شريك تقني / لوجستي</option>
                      <option value="legal_expert">خبير تشريعي وقانوني</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-stone-700 font-bold mb-1">
                      الولاية (من 58):
                    </label>
                    <select
                      value={wilaya}
                      onChange={(e) => setWilaya(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    >
                      {ALGERIAN_WILAYAS_58.map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    فئة المقترح / التعليق:
                  </label>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="technical">برمجي وتقني (بريدي موب، خوارزميات)</option>
                    <option value="economic">اقتصادي ومالي (هوامش الأرباح والعمولات)</option>
                    <option value="intellectual_property">حماية حقوق المؤلف و INAPI</option>
                    <option value="logistics">المعاينة الثنائية وشركات التوصيل</option>
                    <option value="legal">قانوني وتشريعي (القانون 18-05)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    عنوان الفكرة أو الملاحظة:
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثال: إضافة التحقق من كثافة النسيج GSM قبل الشحن"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    نص المقترح أو التعليق بالتفصيل:
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="اشرح المشكلة الحالية أو الإضافة البرمجية المقترحة وكيف تعود بالنفع على الجميع..."
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-stone-700 font-bold mb-1">
                    الفائدة المتوقعة أو التوفير المالي (د.ج):
                  </label>
                  <input
                    type="text"
                    value={expectedBenefitDZD}
                    onChange={(e) => setExpectedBenefitDZD(e.target.value)}
                    placeholder="مثال: توفير 20% من كلفة النقل أو منع النزاعات"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-400 font-bold rounded-xl flex items-center justify-center gap-2 shadow transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال المقترح إلى خوارزميات المنصة'}</span>
                </button>
              </form>
            </div>

            {/* Right Column (7 Cols): List of Suggestions with Status & Upvoting */}
            <div className="lg:col-span-7 space-y-4">
              
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-stone-200">
                <button
                  onClick={() => setActiveFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    activeFilter === 'all'
                      ? 'bg-stone-900 text-amber-400'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  الكل ({suggestions.length})
                </button>
                <button
                  onClick={() => setActiveFilter('merchant')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    activeFilter === 'merchant'
                      ? 'bg-stone-900 text-amber-400'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  التجار والورشات
                </button>
                <button
                  onClick={() => setActiveFilter('buyer')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    activeFilter === 'buyer'
                      ? 'bg-stone-900 text-amber-400'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  المشترون
                </button>
                <button
                  onClick={() => setActiveFilter('rights_holder')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    activeFilter === 'rights_holder'
                      ? 'bg-stone-900 text-amber-400'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  أصحاب الحقوق و INAPI
                </button>
                <button
                  onClick={() => setActiveFilter('legal_expert')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    activeFilter === 'legal_expert'
                      ? 'bg-stone-900 text-amber-400'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  خبراء القانون
                </button>
              </div>

              {/* Suggestions Cards List */}
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredSuggestions.map((item) => {
                  const hasUpvoted = upvotedIds.includes(item.id);

                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-stone-200 rounded-2xl p-4 shadow-sm hover:border-amber-400 transition-all text-xs space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-black text-stone-900 text-sm">
                              {item.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-stone-500">
                            <span className="font-semibold text-stone-800">{item.authorName}</span>
                            <span>•</span>
                            <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">{item.roleLabel}</span>
                            <span>•</span>
                            <span>{item.wilaya}</span>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-xl shrink-0 flex items-center gap-1 ${
                          item.status === 'implemented_in_code'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : item.status === 'algorithmic_approved'
                            ? 'bg-blue-100 text-blue-800 border border-blue-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{item.statusLabel}</span>
                        </span>
                      </div>

                      <p className="text-stone-700 leading-relaxed text-xs">
                        {item.description}
                      </p>

                      {item.expectedBenefitDZD && (
                        <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200 text-stone-600 flex items-center gap-2 text-[11px]">
                          <Award className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>الأثر المتوقع: <strong className="text-stone-900">{item.expectedBenefitDZD}</strong></span>
                        </div>
                      )}

                      {/* Official Response */}
                      {item.responses && item.responses.length > 0 && (
                        <div className="bg-stone-900 text-stone-200 p-3 rounded-xl space-y-1 text-[11px] border-r-4 border-amber-400">
                          <div className="flex items-center justify-between text-amber-400 font-bold">
                            <span className="flex items-center gap-1">
                              <Cpu className="w-3.5 h-3.5" />
                              <span>{item.responses[0].responder}</span>
                            </span>
                            <span className="text-[10px] text-stone-400">{item.responses[0].date}</span>
                          </div>
                          <p className="leading-relaxed">
                            {item.responses[0].text}
                          </p>
                        </div>
                      )}

                      {/* Card Footer: Upvote + Timestamp */}
                      <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-[11px] text-stone-400">
                        <span>قُدم {item.submittedAt}</span>
                        
                        <button
                          onClick={() => handleUpvote(item.id)}
                          className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all ${
                            hasUpvoted
                              ? 'bg-amber-500 text-stone-950 shadow-sm cursor-default'
                              : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${hasUpvoted ? 'fill-current' : ''}`} />
                          <span>تأييد المقترح ({item.upvotes})</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="bg-stone-100 p-4 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>نظام مفتوح لكافة تجار ومواطني الجزائر الـ 58 لضمان الشفافية التامة.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
