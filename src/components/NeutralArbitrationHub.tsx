import React, { useState, useMemo } from 'react';
import { 
  Scale, 
  Handshake, 
  Sparkles, 
  CheckCircle2, 
  PlusCircle,
  X
} from 'lucide-react';
import { DisputeCase, Order } from '../types';

interface NeutralArbitrationHubProps {
  disputes: DisputeCase[];
  orders?: Order[];
  onOpenAIAuditor: (dispute: DisputeCase) => void;
  onSettleAmicably: (disputeId: string, solutionText: string) => void;
  onCreateDispute?: (dispute: DisputeCase) => void;
}

export const NeutralArbitrationHub: React.FC<NeutralArbitrationHubProps> = ({
  disputes,
  orders = [],
  onOpenAIAuditor,
  onSettleAmicably,
  onCreateDispute,
}) => {
  const [selectedDisputeId, setSelectedDisputeId] = useState<string>(disputes[0]?.id || '');
  const [statusFilter, setStatusFilter] = useState<'all' | DisputeCase['status']>('all');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // New Dispute Creation Form State
  const [isNewDisputeOpen, setIsNewDisputeOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '');
  const [customOrderRef, setCustomOrderRef] = useState('');
  const [customProductName, setCustomProductName] = useState('');
  const [customAmountDZD, setCustomAmountDZD] = useState('4500');
  const [disputeCategory, setDisputeCategory] = useState<
    'cm_mismatch' | 'gsm_defect' | 'damage_shortage' | 'delivery_delay'
  >('cm_mismatch');
  const [buyerNameInput, setBuyerNameInput] = useState('');
  const [sellerNameInput, setSellerNameInput] = useState('ورشة الأطلس للألبسة');
  const [buyerClaimInput, setBuyerClaimInput] = useState('');
  const [buyerEvidenceInput, setBuyerEvidenceInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredDisputes = useMemo(() => {
    if (statusFilter === 'all') return disputes;
    return disputes.filter((d) => d.status === statusFilter);
  }, [disputes, statusFilter]);

  const selectedDispute =
    filteredDisputes.find((d) => d.id === selectedDisputeId) ||
    disputes.find((d) => d.id === selectedDisputeId) ||
    filteredDisputes[0] ||
    disputes[0];

  const handleApplyAmicable = (solution: string) => {
    if (!selectedDispute) return;
    onSettleAmicably(selectedDispute.id, solution);
    setSuccessMessage(`تم اعتماد اتفاق التراضي والتسوية بنجاح: "${solution}". تم تحديث قيود صندوق الضمان المحايد.`);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const handleSubmitNewDispute = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (buyerClaimInput.trim().length < 5) {
      setFormError('يرجى وصف سبب النزاع بوضوح (5 أحرف على الأقل) لتمكين التراضي أو التدقيق العلمي.');
      return;
    }

    const matchedOrder = orders.find((o) => o.id === selectedOrderId);
    const categoryLabelMap: Record<typeof disputeCategory, string> = {
      cm_mismatch: 'اختلاف المقاس بالسنتيمتر (cm)',
      gsm_defect: 'عدم مطابقة القماش أو الكثافة (GSM)',
      damage_shortage: 'نقص أو تلف أثناء التسليم المباشر',
      delivery_delay: 'تأخر في التنسيق أو الشحن',
    };

    const resolvedOrderId = matchedOrder?.id || customOrderRef.trim() || `DZ-ORD-${Date.now().toString().slice(-5)}`;
    const resolvedProductName = matchedOrder?.productName || customProductName.trim() || 'منتج ملابس وطني';
    const resolvedAmount = matchedOrder?.totalAmountDZD || Math.max(500, parseInt(customAmountDZD, 10) || 4500);
    const resolvedBuyer = buyerNameInput.trim() || matchedOrder?.buyerName || 'مشتري موثق بالمنصة';
    const resolvedSeller = sellerNameInput.trim() || 'التاجر المستقل المعني';

    const newDispute: DisputeCase = {
      id: `DSP-DZ-${Date.now().toString().slice(-4)}`,
      orderId: resolvedOrderId,
      productName: resolvedProductName,
      productType: matchedOrder?.saleType || 'retail',
      orderAmountDZD: resolvedAmount,
      buyerName: resolvedBuyer,
      sellerName: resolvedSeller,
      buyerClaim: `[${categoryLabelMap[disputeCategory]}] ${buyerClaimInput.trim()}`,
      sellerResponse: 'في انتظار رد التاجر المستقل ومطابقة بطاقة القياسات بالسنتيمتر (cm) خلال 24 ساعة.',
      filedDate: new Date().toLocaleDateString('ar-DZ'),
      status: 'pending_ai_audit',
      buyerEvidence: buyerEvidenceInput.trim() || 'محضر معاينة رقمي وطلب فحص مطابق للوصف القانوني 18-05.',
    };

    if (onCreateDispute) {
      onCreateDispute(newDispute);
    }
    setStatusFilter('all');
    setSelectedDisputeId(newDispute.id);
    setIsNewDisputeOpen(false);
    setBuyerClaimInput('');
    setBuyerEvidenceInput('');
    setSuccessMessage(`تم فتح ملف النزاع رقم ${newDispute.id} وربطه بالطلب ${resolvedOrderId} لحماية حقوق الطرفين.`);
    setTimeout(() => setSuccessMessage(null), 5000);
  };

  return (
    <div className="py-10 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 uppercase tracking-wider">
                <span>تنسيق علمي وتراضي مباشر</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-800 font-bold">داخل الجزائر فقط</span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-700 font-bold">المنصة لا تدفع لأي ضرر</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1">
                مركز التنسيق العلمي والتراضي المباشر بين البائع والمشتري
              </h1>
              <p className="text-sm text-stone-600 mt-1 max-w-3xl leading-relaxed">
                المنصة أداة ربط وتنسيق معلوماتي وتقني محايدة داخل الجزائر؛ مهمتها تنظيم التراضي المباشر بين البائع والمشتري بالاستناد للأطر العلمية وتقارير الذكاء الاصطناعي. <strong>المنصة لا تتحمل ولا تدفع تعويضات عن أي ضرر</strong>، بل يتحمل المتسبب في الخطأ جبر الضرر مباشرة.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <div className="flex items-center gap-3 bg-stone-50 p-3.5 rounded-xl border border-stone-200/80">
                <Scale className="w-6 h-6 text-amber-700 shrink-0" />
                <div>
                  <span className="text-xs font-bold text-stone-900 block">إخلاء مسؤولية صريح:</span>
                  <span className="text-[11px] text-stone-500">جبر الضرر مباشر بين البائع والمشتري</span>
                </div>
              </div>

              {onCreateDispute && (
                <button
                  type="button"
                  onClick={() => setIsNewDisputeOpen((v) => !v)}
                  className="px-4 py-3 bg-stone-900 hover:bg-stone-800 text-amber-300 text-xs font-black rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs whitespace-nowrap"
                >
                  {isNewDisputeOpen ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
                  <span>{isNewDisputeOpen ? 'إغلاق نموذج النزاع' : 'فتح ملف نزاع جديد ⚖️'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Foundational Laws Reference Bar */}
          <div className="mt-6 pt-5 border-t border-stone-100 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-stone-600">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>المادتان 2 و 3 (المقاس و GSM):</strong> حسم النزاع يتم بمقارنة المقاس بالسنتيمتر وكثافة القماش بالجرام/م² الموثقة.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>المادتان 1 و 5 (جبر الضرر):</strong> الطرف المخطئ يعوض مباشرة؛ مسؤولية المنصة المالية قطعية (0 د.ج).</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>المادتان 4 و 7 (المعاينة والتحكيم):</strong> الاحتكام لمحضر المعاينة الثنائية وشجرة القرار الرياضية للذكاء الاصطناعي.</span>
            </div>
          </div>
        </div>

        {/* Interactive New Dispute Filing Form */}
        {isNewDisputeOpen && (
          <form
            onSubmit={handleSubmitNewDispute}
            className="mt-6 bg-white rounded-2xl border border-amber-300 p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-stone-900">
                  تقديم ملف نزاع أو طلب معاينة ثنائية جديد (القانون 18-05)
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  اختر الطلب المعني وحدد سبب الاختلاف بالمقاس أو الخامة لتفعيل الضمان المحايد والتحكيم الفوري.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewDisputeOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">الطلب المسجل:</label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 font-bold focus:outline-none focus:border-stone-900"
                >
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {ord.id} — {ord.productName.slice(0, 30)} ({ord.totalAmountDZD.toLocaleString()} د.ج)
                    </option>
                  ))}
                  <option value="custom">إدخال مرجع طلب آخر يدوياً...</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">تصنيف النزاع العلمي:</label>
                <select
                  value={disputeCategory}
                  onChange={(e) => setDisputeCategory(e.target.value as any)}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 font-bold focus:outline-none focus:border-stone-900"
                >
                  <option value="cm_mismatch">اختلاف المقاس بالسنتيمتر (cm)</option>
                  <option value="gsm_defect">عدم مطابقة القماش أو الكثافة (GSM)</option>
                  <option value="damage_shortage">نقص في القطع أو تلف تغليف</option>
                  <option value="delivery_delay">تأخر التسليم عن الموعد المتفق</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">اسم المشتري / مقدم الطلب:</label>
                <input
                  type="text"
                  value={buyerNameInput}
                  onChange={(e) => setBuyerNameInput(e.target.value)}
                  placeholder="مثال: أمين بن يوسف (أو اتركه للافتراضي)"
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>
            </div>

            {(selectedOrderId === 'custom' || orders.length === 0) && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">رقم الطلب:</label>
                  <input
                    type="text"
                    value={customOrderRef}
                    onChange={(e) => setCustomOrderRef(e.target.value)}
                    placeholder="DZ-ORD-..."
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">اسم سلعة الملابس:</label>
                  <input
                    type="text"
                    value={customProductName}
                    onChange={(e) => setCustomProductName(e.target.value)}
                    placeholder="مثال: بدلة رجالية كلاسيكية"
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">قيمة المعاملة (د.ج):</label>
                  <input
                    type="number"
                    min={500}
                    value={customAmountDZD}
                    onChange={(e) => setCustomAmountDZD(e.target.value)}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 font-mono"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">تفاصيل الشكوى والملاحظات الميدانية *:</label>
                <textarea
                  rows={2}
                  value={buyerClaimInput}
                  onChange={(e) => setBuyerClaimInput(e.target.value)}
                  placeholder="اشرح الفرق المسجل بالسنتيمتر أو نوعية القماش عند المعاينة..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">اسم المتجر / البائع المعني:</label>
                  <input
                    type="text"
                    value={sellerNameInput}
                    onChange={(e) => setSellerNameInput(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-700 mb-1">الأدلة أو قياس الشريط المتري المرفق:</label>
                  <input
                    type="text"
                    value={buyerEvidenceInput}
                    onChange={(e) => setBuyerEvidenceInput(e.target.value)}
                    placeholder="مثال: قياس الكتف الفعلي 43 cm بدل 46 cm الموثق"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsNewDisputeOpen(false)}
                className="px-4 py-2 text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-black text-white bg-emerald-700 hover:bg-emerald-600 rounded-xl shadow-xs"
              >
                تسجيل ملف النزاع وتأمين الضمان
              </button>
            </div>
          </form>
        )}

        {/* Status Filter Pills + Dispute Selector Tabs */}
        <div className="mt-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-700">قضايا النزاع الجارية ({filteredDisputes.length}):</span>
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              {[
                { id: 'all', label: `الكل (${disputes.length})` },
                { id: 'pending_ai_audit', label: 'قيد المعالجة' },
                { id: 'amicable_agreement', label: 'تم التراضي' },
                { id: 'arbitrated_settled', label: 'تم التحكيم' },
              ].map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  onClick={() => setStatusFilter(flt.id as any)}
                  className={`px-3 py-1 rounded-lg font-bold border transition-colors ${
                    statusFilter === flt.id
                      ? 'bg-stone-900 text-amber-300 border-stone-900'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {flt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredDisputes.length === 0 ? (
            <div className="p-6 bg-white rounded-2xl border border-stone-200 text-center text-xs text-stone-500 space-y-2">
              <p className="font-bold text-stone-800">لا توجد قضايا نزاع ضمن هذا التصنيف.</p>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold rounded-lg"
              >
                عرض كافة القضايا
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
              {filteredDisputes.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDisputeId(d.id)}
                  className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap flex items-center gap-2 ${
                    selectedDispute?.id === d.id
                      ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <span>{d.id}: {d.productName.substring(0, 24)}...</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                    d.status === 'amicable_agreement'
                      ? 'bg-emerald-500 text-white'
                      : d.status === 'arbitrated_settled'
                      ? 'bg-indigo-500 text-white'
                      : 'bg-amber-400 text-stone-950'
                  }`}>
                    {d.status === 'amicable_agreement'
                      ? 'تم التراضي'
                      : d.status === 'arbitrated_settled'
                      ? 'تم التحكيم'
                      : 'قيد المعالجة'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {successMessage && (
          <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Selected Dispute Resolution Workspace */}
        {selectedDispute && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left: Case Details & Both Parties Arguments */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Case Summary */}
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <div>
                    <span className="text-xs text-stone-500 font-mono">رقم القضية: {selectedDispute.id}</span>
                    <h3 className="text-base font-extrabold text-stone-900 mt-0.5">
                      {selectedDispute.productName}
                    </h3>
                  </div>
                  <div className="text-left">
                    <span className="text-[11px] text-stone-500 block">قيمة الطلب المحجوزة:</span>
                    <span className="text-base font-black text-stone-950 tabular-nums">
                      {selectedDispute.orderAmountDZD.toLocaleString()} د.ج
                    </span>
                  </div>
                </div>

                {/* Two Parties Claims Comparison Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  
                  {/* Buyer Side */}
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-900">
                      <span>طرف المشتري:</span>
                      <span className="text-[11px] text-stone-500">{selectedDispute.buyerName}</span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed bg-white p-3 rounded-lg border border-stone-100">
                      "{selectedDispute.buyerClaim}"
                    </p>
                    {selectedDispute.buyerEvidence && (
                      <div className="text-[11px] text-stone-500 pt-1">
                        <strong>الأدلة المرفقة:</strong> {selectedDispute.buyerEvidence}
                      </div>
                    )}
                  </div>

                  {/* Seller Side */}
                  <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-900">
                      <span>طرف البائع (التاجر المستقل):</span>
                      <span className="text-[11px] text-stone-500">{selectedDispute.sellerName}</span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed bg-white p-3 rounded-lg border border-stone-100">
                      "{selectedDispute.sellerResponse}"
                    </p>
                    {selectedDispute.sellerEvidence && (
                      <div className="text-[11px] text-stone-500 pt-1">
                        <strong>الأدلة المرفقة:</strong> {selectedDispute.sellerEvidence}
                      </div>
                    )}
                  </div>

                </div>

                {/* AI Arbiter Trigger Banner */}
                <div className="mt-4 p-4 bg-stone-900 text-white rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                      <Sparkles className="w-4 h-4" />
                      <span>فحص النزاع عبر محرك الذكاء الاصطناعي الدوري</span>
                    </div>
                    <p className="text-xs text-stone-300">
                      تحليل موضوعي فوري لمطابقة المقاسات والأدلة، وتحديد نسبة خطأ كل طرف بدقة.
                    </p>
                  </div>
                  <button
                    onClick={() => onOpenAIAuditor(selectedDispute)}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-extrabold rounded-lg transition-colors whitespace-nowrap shadow-xs"
                  >
                    تشغيل التحكيم الذكي
                  </button>
                </div>

              </div>

            </div>

            {/* Right: Amicable Agreement Solutions (تراضي الطرفين) */}
            <div className="lg:col-span-5 space-y-6">
              
              <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
                <div className="flex items-center gap-2 text-stone-900 font-bold text-sm border-b border-stone-100 pb-3">
                  <Handshake className="w-5 h-5 text-emerald-600" />
                  <span>حلول التراضي الودي المعتمدة من المنصة</span>
                </div>

                <p className="text-xs text-stone-600 leading-relaxed">
                  يمكن للطرفين اختيار أحد مسارات التراضي التوافقية لحل المشكلة فوراً ودون انتظار التحكيم القضائي أو الإداري:
                </p>

                {/* Solution Presets */}
                <div className="space-y-3">
                  
                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 hover:border-stone-400 transition-colors space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-stone-900">الخيار 1: استبدال فوري مجاني</span>
                      <span className="text-[10px] bg-stone-200 text-stone-700 px-2 py-0.5 rounded font-medium">خطأ مقاس</span>
                    </div>
                    <p className="text-[11px] text-stone-600">
                      يتعهد البائع بإرسال القطعة أو المقاس الصحيح على حسابه، ويبقى المبلغ محجوزاً في الضمان حتى تسليم البديل.
                    </p>
                    <button
                      onClick={() => handleApplyAmicable('استبدال فوري بمقاس مطابق مع بقاء المبلغ في الضمان')}
                      className="w-full py-2 text-xs font-bold text-stone-800 bg-white border border-stone-300 hover:bg-stone-100 rounded-lg transition-colors"
                    >
                      اعتماد هذا الحل الودي
                    </button>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 hover:border-stone-400 transition-colors space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-stone-900">الخيار 2: تعويض جزئي (25%) واحتفاظ بالسلعة</span>
                      <span className="text-[10px] bg-stone-200 text-stone-700 px-2 py-0.5 rounded font-medium">عيب طفيف</span>
                    </div>
                    <p className="text-[11px] text-stone-600">
                      يحتفظ المشتري بالسلعة ويسترد فوراً 25% من ثمنها من صندوق الضمان كتعويض، بينما يُحوّل الباقي للبائع.
                    </p>
                    <button
                      onClick={() => handleApplyAmicable('تعويض جزئي 25% للمشتري وتحرير 75% للبائع')}
                      className="w-full py-2 text-xs font-bold text-stone-800 bg-white border border-stone-300 hover:bg-stone-100 rounded-lg transition-colors"
                    >
                      اعتماد هذا الحل الودي
                    </button>
                  </div>

                  <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 hover:border-stone-400 transition-colors space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-stone-900">الخيار 3: إرجاع كامل السلعة واسترداد 100%</span>
                      <span className="text-[10px] bg-stone-200 text-stone-700 px-2 py-0.5 rounded font-medium">عدم مطابقة تامة</span>
                    </div>
                    <p className="text-[11px] text-stone-600">
                      إعادة الطرد لشركة الشحن، واسترجاع كامل مبلغ الطلب إلى حساب المشتري فورا مع إعفاء المنصة من أي عمولة.
                    </p>
                    <button
                      onClick={() => handleApplyAmicable('إرجاع كامل مع استرداد 100% من الضمان للمشتري')}
                      className="w-full py-2 text-xs font-bold text-stone-800 bg-white border border-stone-300 hover:bg-stone-100 rounded-lg transition-colors"
                    >
                      اعتماد هذا الحل الودي
                    </button>
                  </div>

                </div>

              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
};
