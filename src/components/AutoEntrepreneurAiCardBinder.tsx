import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Bot,
  CheckCircle2,
  CreditCard,
  FileText,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { AnaeAutoEntrepreneurCardSummary } from '../types';
import {
  getInMemoryOwnerSessionToken,
  getPrivilegedAuthHeaders,
  verifyOwnerPersonalCodeDetailed,
} from '../utils/ownerSecurity';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface AutoEntrepreneurAiCardBinderProps {
  initialCardSummary?: AnaeAutoEntrepreneurCardSummary | null;
  defaultHolderName?: string;
  defaultWilaya?: string;
  onCardBoundOrUpdated?: (payload: {
    anaeCard: AnaeAutoEntrepreneurCardSummary;
    legalReadiness?: any;
  }) => void;
}

const ALGERIAN_WILAYAS_COMPACT = [
  '16 - الجزائر العاصمة',
  '19 - سطيف',
  '31 - وهران',
  '25 - قسنطينة',
  '09 - البليدة',
  '23 - عنابة',
  '15 - تيزي وزو',
  '06 - بجاية',
  '13 - تلمسان',
  '05 - باتنة',
  '34 - برج بوعريريج',
  '35 - بومرداس',
  '42 - تيبازة',
];

export const AutoEntrepreneurAiCardBinder: React.FC<AutoEntrepreneurAiCardBinderProps> = ({
  initialCardSummary = null,
  defaultHolderName = '',
  defaultWilaya = '16 - الجزائر العاصمة',
  onCardBoundOrUpdated,
}) => {
  const [cardSummary, setCardSummary] = useState<AnaeAutoEntrepreneurCardSummary | null>(
    initialCardSummary
  );
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isAutoBinding, setIsAutoBinding] = useState(false);
  const [isUnbinding, setIsUnbinding] = useState(false);
  const [hasSession, setHasSession] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );

  // Optional user inputs (leaving blank triggers automatic AI inference & provisioning)
  const [cardNumberInput, setCardNumberInput] = useState('');
  const [holderNameInput, setHolderNameInput] = useState(defaultHolderName);
  const [wilayaInput, setWilayaInput] = useState(defaultWilaya);
  const [nifInput, setNifInput] = useState('');
  const [ninInput, setNinInput] = useState('');
  const [rawCardTextInput, setRawCardTextInput] = useState('');
  const [showAdvancedFields, setShowAdvancedFields] = useState(false);

  // Optional card photo upload (JPG / PNG / WebP)
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedBase64, setUploadedBase64] = useState('');
  const [uploadedMimeType, setUploadedMimeType] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Inline Owner code unlock if accessed before unlocking vault
  const [ownerCodeInput, setOwnerCodeInput] = useState('');

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (initialCardSummary) {
      setCardSummary(initialCardSummary);
    }
  }, [initialCardSummary]);

  const fetchCardStatus = async () => {
    if (!getInMemoryOwnerSessionToken()) {
      setHasSession(false);
      return;
    }
    setHasSession(true);
    setIsLoadingStatus(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch('/api/finance/auto-entrepreneur-card/status', {
        signal: controller.signal,
        headers: {
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success && data.anaeCard) {
        setCardSummary(data.anaeCard);
      }
    } catch {
      // Silent status retry handled by manual refresh or next sync
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    void fetchCardStatus();
    const handleSync = () => {
      const unlocked = Boolean(getInMemoryOwnerSessionToken());
      setHasSession(unlocked);
      if (unlocked) {
        void fetchCardStatus();
      }
    };
    window.addEventListener('dz_owner_security_state_changed', handleSync);
    return () => {
      window.removeEventListener('dz_owner_security_state_changed', handleSync);
    };
  }, []);

  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setFeedback({
        ok: false,
        text: 'يرجى اختيار صورة بصيغة PNG أو JPG أو WebP فقط.',
      });
      return;
    }
    if (file.size > 3.2 * 1024 * 1024) {
      setFeedback({
        ok: false,
        text: 'حجم صورة البطاقة يتجاوز 3.2 ميغابايت؛ يرجى ضغطها أو اختيار صورة أصغر.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setUploadedFileName(file.name);
      setUploadedMimeType(file.type);
      setUploadedBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const handleAiAutoBind = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFeedback(null);

    if (!getInMemoryOwnerSessionToken()) {
      const cleanCode = ownerCodeInput.trim();
      if (!cleanCode) {
        setFeedback({
          ok: false,
          text: 'أدخل الكود الشخصي السري للمالك أولاً لتنفيذ الربط الأوتوماتيكي المشفر بالذكاء الصناعي.',
        });
        return;
      }
      const unlockRes = await verifyOwnerPersonalCodeDetailed(cleanCode);
      if (!unlockRes.verified) {
        setFeedback({
          ok: false,
          text: unlockRes.error || 'الكود الشخصي السري للمالك غير مطابق.',
        });
        return;
      }
      setHasSession(true);
      setOwnerCodeInput('');
    }

    setIsAutoBinding(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 16000);
    try {
      const res = await fetch('/api/finance/auto-entrepreneur-card/ai-auto-bind', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
        body: JSON.stringify({
          cardNumber: cardNumberInput.trim() || undefined,
          holderName: holderNameInput.trim() || undefined,
          wilaya: wilayaInput.trim() || undefined,
          taxIdNif: nifInput.replace(/\s+/g, '').trim() || undefined,
          nin: ninInput.replace(/\s+/g, '').trim() || undefined,
          rawCardText: rawCardTextInput.trim() || undefined,
          cardImageBase64: uploadedBase64 || undefined,
          cardImageMimeType: uploadedMimeType || undefined,
          autoActivateWithdrawal: true,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success && data.anaeCard) {
        setCardSummary(data.anaeCard);
        setCardNumberInput('');
        setNifInput('');
        setNinInput('');
        setRawCardTextInput('');
        setUploadedBase64('');
        setUploadedMimeType('');
        setUploadedFileName('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        setFeedback({
          ok: true,
          text: data.message || 'تم ربط المنصة ببطاقة المقاول الذاتي أوتوماتيكياً بالذكاء الصناعي بنجاح.',
        });
        onCardBoundOrUpdated?.({
          anaeCard: data.anaeCard,
          legalReadiness: data.legalReadiness,
        });
      } else {
        setFeedback({
          ok: false,
          text: data?.error || 'تعذر إتمام الربط الأوتوماتيكي بالذكاء الصناعي؛ يرجى المحاولة مرة أخرى.',
        });
      }
    } catch (err: any) {
      setFeedback({
        ok: false,
        text:
          err?.name === 'AbortError'
            ? 'انتهت مهلة التحليل الذكي للبطاقة؛ يمكنك إعادة المحاولة مباشرة.'
            : 'تعذر الاتصال بخادم الذكاء الصناعي لربط بطاقة المقاول الذاتي.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      setIsAutoBinding(false);
    }
  };

  const handleUnbindCard = async () => {
    setFeedback(null);
    setIsUnbinding(true);
    try {
      const res = await fetch('/api/finance/auto-entrepreneur-card/unbind', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getPrivilegedAuthHeaders(),
        },
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success) {
        setCardSummary(data.anaeCard);
        setFeedback({ ok: true, text: data.message || 'تم فك ربط البطاقة بأمان.' });
        onCardBoundOrUpdated?.({
          anaeCard: data.anaeCard,
          legalReadiness: data.legalReadiness,
        });
      } else {
        setFeedback({ ok: false, text: data?.error || 'تعذر فك ربط بطاقة المقاول الذاتي.' });
      }
    } catch {
      setFeedback({ ok: false, text: 'حدث خطأ أثناء فك ربط البطاقة.' });
    } finally {
      setIsUnbinding(false);
    }
  };

  const isBound = Boolean(cardSummary?.bound);

  return (
    <div
      data-testid="anae-ai-auto-binder"
      className="rounded-2xl border-2 border-stone-900 bg-white p-5 space-y-4 text-right"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-black">
            <span className="inline-flex items-center gap-1.5 text-stone-950">
              <BadgeCheck className="w-4 h-4 text-emerald-700" />
              <span>بطاقة المقاول الذاتي الوطنية (ANAE · القانون 22-23)</span>
            </span>
            <span aria-hidden="true" className="text-stone-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-800">
              <Bot className="w-3.5 h-3.5" />
              <span>ربط أوتوماتيكي بالذكاء الصناعي</span>
            </span>
            {isBound && (
              <span className="text-emerald-700 font-black">· مربوط ومحمّي 18-07 ✓</span>
            )}
          </div>
          <h3 className="text-base font-black text-stone-950">
            ربط المنصة ببطاقة المقاول الذاتي (ANAE) أوتوماتيكياً بالذكاء الصناعي
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed max-w-3xl">
            يقوم الذكاء الصناعي بقراءة وتدقيق بيانات بطاقة المقاول الذاتي أو إعداد ملف التوافق الرقمي (النشاط{' '}
            <span className="font-mono font-bold">108.201</span> · ضرائب المنصة المباشرة{' '}
            <span className="font-mono font-bold">0 د.ج (ملغاة)</span> · سقف{' '}
            <span className="font-mono font-bold">5,000,000 د.ج</span> · السحب يدوي لبريدي موب فقط) وربطها مباشرة بخزينة المنصة مع التشفير والحجب وفق القانون 18-07.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isBound && (
            <button
              type="button"
              disabled={isUnbinding || isAutoBinding}
              onClick={() => void handleUnbindCard()}
              className="min-h-[40px] px-3 rounded-xl border border-stone-200 hover:bg-rose-50 hover:border-rose-200 text-xs font-bold text-rose-700 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>فك الربط</span>
            </button>
          )}
          <button
            type="button"
            disabled={isAutoBinding}
            data-testid="anae-ai-auto-bind-btn"
            onClick={() => void handleAiAutoBind()}
            className="min-h-[44px] px-5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-amber-300 text-xs font-black inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAutoBinding ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                <span>جارٍ التدقيق والربط بالذكاء الصناعي...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>
                  {isBound
                    ? 'تحديث وإعادة الفحص بالذكاء الصناعي'
                    : 'ربط أوتوماتيك بالذكاء الصناعي الآن'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Bound Card Telemetry View */}
      {isBound && cardSummary && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
              <div className="text-[11px] font-bold text-emerald-900">مرجع بطاقة المقاول الذاتي (18-07)</div>
              <div className="font-mono font-black text-sm text-stone-950" dir="ltr">
                {cardSummary.maskedCardNumber}
              </div>
              <div className="text-[11px] text-emerald-800 font-semibold">
                {cardSummary.holderNameMasked} · {cardSummary.wilaya}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
              <div className="text-[11px] font-bold text-stone-600">النشاط القانوني في مدونة ANAE</div>
              <div className="font-mono font-black text-sm text-stone-950">
                رمز {cardSummary.anaeActivityCode}
              </div>
              <div className="text-[11px] text-stone-600 line-clamp-2">
                {cardSummary.anaeActivityLabelAr}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-stone-600">
                <span>سقف رقم الأعمال السنوي</span>
                <span className="font-mono text-stone-900 tabular-nums">
                  {cardSummary.ceilingUsedPct}%
                </span>
              </div>
              <div className="font-mono font-black text-sm text-stone-950 tabular-nums">
                {cardSummary.currentAnnualTurnoverDZD.toLocaleString('ar-DZ')} /{' '}
                {cardSummary.annualTurnoverCeilingDZD.toLocaleString('ar-DZ')} د.ج
              </div>
              <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${Math.min(100, Math.max(2, cardSummary.ceilingUsedPct))}%` }}
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
              <div className="text-[11px] font-bold text-stone-600">الضرائب المباشرة بالمنصة &amp; التغطية CASNOS</div>
              <div className="font-mono font-black text-sm text-emerald-800 tabular-nums">
                0 د.ج (الضرائب المباشرة ملغاة من المنصة)
              </div>
              <div className="text-[11px] text-stone-600">
                {cardSummary.casnosSocialSecurityLabelAr}
              </div>
            </div>
          </div>

          {(cardSummary.aiExtractionSummaryAr || cardSummary.aiComplianceVerdictAr) && (
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black text-stone-900 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>خلاصة التحقق والتوافق القانوني الذكي (ثقة {cardSummary.aiConfidenceScore}%)</span>
                </span>
                <span className="font-mono text-[11px] text-stone-500">
                  NIF: {cardSummary.maskedTaxIdNif} · صالحة إلى {cardSummary.expiryDate}
                </span>
              </div>
              <p className="text-stone-700 leading-relaxed">{cardSummary.aiExtractionSummaryAr}</p>
              <p className="text-emerald-900 font-bold leading-relaxed">
                {cardSummary.aiComplianceVerdictAr}
              </p>
              {cardSummary.aiRecommendationsAr.length > 0 && (
                <ul className="list-disc pr-5 space-y-1 text-[11px] text-stone-600 pt-1">
                  {cardSummary.aiRecommendationsAr.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Optional Card Photo Upload / Card Details Inputs */}
      <div className="space-y-3 bg-stone-50 border border-stone-200 rounded-xl p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-stone-800 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-emerald-700" />
            <span>
              اختياري: ارفع صورة بطاقة المقاول الذاتي أو أدخل الرقم ليقرأها الذكاء الصناعي، أو اضغط زر الربط الأوتوماتيكي مباشرة
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAdvancedFields((v) => !v)}
            className="text-emerald-800 font-black hover:underline cursor-pointer"
          >
            {showAdvancedFields ? 'إخفاء الحقول التفصيلية' : 'إدخال رقم البطاقة / NIN / النص يدوياً'}
          </button>
        </div>

        {/* Upload Image Strip + Quick Inline Owner Code if needed */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageFileSelect}
              className="hidden"
              id="anae-card-image-upload"
            />
            <label
              htmlFor="anae-card-image-upload"
              className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-dashed border-stone-400 bg-white hover:bg-stone-100 text-stone-800 font-bold flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Upload className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="truncate">
                  {uploadedFileName
                    ? `تم اختيار: ${uploadedFileName}`
                    : 'مسح صورة بطاقة المقاول الذاتي بالذكاء الصناعي (JPG/PNG)'}
                </span>
              </span>
              {uploadedFileName && (
                <span className="text-[10px] font-black text-emerald-700 shrink-0">جاهز للقراءة ✓</span>
              )}
            </label>
          </div>

          {!hasSession ? (
            <div className="relative">
              <input
                type="password"
                autoComplete="off"
                value={ownerCodeInput}
                onChange={(e) => setOwnerCodeInput(e.target.value)}
                placeholder="الكود الشخصي السري للمالك (لتوثيق الربط)..."
                dir="ltr"
                className="w-full h-[42px] pl-3.5 pr-9 rounded-xl border border-stone-300 bg-white font-mono text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
              <KeyRound className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          ) : (
            <div className="h-[42px] px-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>جلسة المالك موثقة — ربط فوري بنقرة واحدة</span>
              </span>
              {isLoadingStatus && <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-700" />}
            </div>
          )}
        </div>

        {showAdvancedFields && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-200">
            <div className="space-y-1">
              <label className="block font-bold text-stone-700">رقم بطاقة ANAE (إن وُجد)</label>
              <input
                type="text"
                dir="ltr"
                value={cardNumberInput}
                onChange={(e) => setCardNumberInput(e.target.value)}
                placeholder="ANAE-16-2026-00412"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white font-mono text-xs text-stone-900"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-stone-700">اسم صاحب البطاقة</label>
              <input
                type="text"
                value={holderNameInput}
                onChange={(e) => setHolderNameInput(e.target.value)}
                placeholder="اللقب والاسم الكامل"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white text-xs text-stone-900"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-stone-700">الولاية</label>
              <select
                value={wilayaInput}
                onChange={(e) => setWilayaInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white text-xs font-bold text-stone-900"
              >
                {ALGERIAN_WILAYAS_COMPACT.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-stone-700">التعريف الجبائي NIF (15–20 رقماً)</label>
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                value={nifInput}
                onChange={(e) => setNifInput(e.target.value.replace(/\D/g, '').slice(0, 20))}
                placeholder="15 إلى 20 رقماً"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white font-mono text-xs text-stone-900"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="block font-bold text-stone-700">رقم التعريف الوطني NIN (18 رقماً - اختياري ومقنع 18-07)</label>
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                value={ninInput}
                onChange={(e) => setNinInput(e.target.value.replace(/\D/g, '').slice(0, 18))}
                placeholder="18 رقماً جزائرياً"
                className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white font-mono text-xs text-stone-900"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="block font-bold text-stone-700 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-stone-500" />
                <span>نص منسوخ من بطاقة أو استمارة anae.dz (اختياري)</span>
              </label>
              <input
                type="text"
                value={rawCardTextInput}
                onChange={(e) => setRawCardTextInput(e.target.value)}
                placeholder="الصق أي بيانات من بطاقتك ليحللها الذكاء الصناعي..."
                className="w-full h-10 px-3 rounded-lg border border-stone-300 bg-white text-xs text-stone-900"
              />
            </div>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-start gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
};
