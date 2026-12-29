import React, { useState, useMemo } from 'react';
import { 
  Store, 
  ShoppingBag, 
  CheckCircle2, 
  Phone, 
  RefreshCw, 
  Zap,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';
import { ALGERIAN_WILAYAS, ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { setInMemoryMerchantSessionToken } from '../utils/ownerSecurity';
import { PLATFORM_STATUS_DISCLAIMER_FULL } from '../config/marketplaceConfig';

export interface FastEntryUser {
  role: 'merchant' | 'buyer';
  name: string;
  phone: string;
  wilaya: string;
  passportCode: string;
  storeVendorId?: string;
  storeEntryPath?: string;
}

interface FastEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessLogin: (user: FastEntryUser) => void;
  onOpenMerchantStore?: (vendorId: string) => void;
  initialRole?: 'merchant' | 'buyer';
}

export const FastEntryModal: React.FC<FastEntryModalProps> = ({
  isOpen,
  onClose,
  onSuccessLogin,
  onOpenMerchantStore,
  initialRole = 'merchant',
}) => {
  const [role, setRole] = useState<'merchant' | 'buyer'>(initialRole);
  React.useEffect(() => {
    if (isOpen && initialRole) {
      setRole(initialRole);
    }
  }, [isOpen, initialRole]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('new');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilaya, setWilaya] = useState(ALGERIAN_WILAYAS[18]); // سطيف
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string>('');
  const [successInfo, setSuccessInfo] = useState<FastEntryUser | null>(null);
  const [copiedStoreUrl, setCopiedStoreUrl] = useState(false);
  const [agreedDisclaimer, setAgreedDisclaimer] = useState(false);

  const verifiedStores = useMemo(() => Object.values(ALGERIAN_MERCHANT_PROFILES), []);

  const submitInFlightRef = React.useRef(false);

  if (!isOpen) return null;

  const handleSelectVerifiedStore = (vendorId: string) => {
    setSelectedStoreId(vendorId);
    setLoginError('');
    const matched = ALGERIAN_MERCHANT_PROFILES[vendorId];
    if (matched) {
      setName(matched.storeName);
      setPhone(matched.phone);
      if (matched.wilaya) setWilaya(matched.wilaya);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    const cleanPhone = phone.trim();
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (digitsOnly.length < 9) {
      setLoginError('يرجى إدخال رقم هاتف جزائري صحيح (مثال: 0550123456).');
      return;
    }
    if (!agreedDisclaimer) {
      setLoginError('يرجى الموافقة على بند إخلاء المسؤولية وتحديد صفة المنصة للمتابعة.');
      return;
    }

    submitInFlightRef.current = true;
    setIsSubmitting(true);
    setLoginError('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    try {
      const targetVendorId =
        role === 'merchant' && selectedStoreId && selectedStoreId !== 'new'
          ? selectedStoreId
          : undefined;

      const [evalRes, storeLoginRes] = await Promise.all([
        fetch('/api/security/automatic-onboarding-eval', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fastEntry: true,
            role,
            name: name || (role === 'merchant' ? 'تاجر / ورشة أزياء جزائرية' : 'مشتري جاد'),
            phone: cleanPhone,
            wilaya,
            activityField: role === 'merchant' ? 'تجارة الجملة والتجزئة' : 'شراء أزياء'
          })
        }),
        role === 'merchant'
          ? fetch('/api/merchants/store-login', {
              method: 'POST',
              signal: controller.signal,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                vendorId: targetVendorId,
                name: name || undefined,
                wilaya,
                phone: cleanPhone,
              })
            })
          : Promise.resolve(null),
      ]);

      const data = await safeReadJsonBody<any>(evalRes);
      const storeLoginData = storeLoginRes ? await safeReadJsonBody<any>(storeLoginRes) : null;

      if (data && data.accessGranted === false) {
        setLoginError(data.explanation || 'تم رفض الدخول لمخالفة شروط التحقق.');
        return;
      }

      if (storeLoginRes && (!storeLoginRes.ok || !storeLoginData?.success)) {
        setLoginError(storeLoginData?.error || 'تعذر التحقق من ملكية المتجر برقم الهاتف المدخل.');
        return;
      }

      if (typeof storeLoginData?.merchantSessionToken === 'string') {
        setInMemoryMerchantSessionToken(storeLoginData.merchantSessionToken);
      }

      const passport = data?.passportCode || `DZ-PASS-${Math.floor(100000 + Math.random() * 900000)}`;
      const resolvedStoreId = storeLoginData?.store?.id || targetVendorId;
      const maskedPhone =
        cleanPhone.length > 4
          ? `${cleanPhone.slice(0, 3)}****${cleanPhone.slice(-2)}`
          : '****';
      const user: FastEntryUser = {
        role,
        name:
          name ||
          storeLoginData?.store?.storeName ||
          (role === 'merchant' ? 'تاجر أزياء معتمد' : 'مشتري جاد'),
        phone: maskedPhone,
        wilaya: storeLoginData?.store?.wilaya || wilaya,
        passportCode: passport,
        storeVendorId: resolvedStoreId,
        storeEntryPath: resolvedStoreId ? `?store=${resolvedStoreId}` : undefined,
      };

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('dz_fast_user_session', JSON.stringify(user));
        } catch {
          // non-fatal storage error
        }
      }

      setSuccessInfo(user);
      onSuccessLogin(user);
    } catch (err: any) {
      const isAbort = err?.name === 'AbortError';
      setLoginError(
        isAbort
          ? 'انتهت مهلة الاتصال المؤقتة؛ يرجى إعادة الضغط للدخول فوراً.'
          : 'تعذر الاتصال بخادم التحقق الأمني للدخول. يرجى المحاولة مجدداً.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      submitInFlightRef.current = false;
      setIsSubmitting(false);
    }
  };

  const fullStoreShareUrl =
    successInfo?.storeEntryPath && typeof window !== 'undefined' && window.location.origin
      ? `${window.location.origin}${successInfo.storeEntryPath}`
      : successInfo?.storeEntryPath || '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-stone-200 space-y-6 text-right max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-center font-black text-sm">
              DZ
            </span>
            <div>
              <h3 className="font-extrabold text-stone-900 text-base">
                الدخول السريع التلقائي (1-Click)
              </h3>
              <span className="text-[11px] text-stone-500">
                بدون كلمات سر معقدة · دخول فوري للمتاجر والمشترين
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 flex items-center justify-center font-bold text-xs"
          >
            ✕
          </button>
        </div>

        {!successInfo ? (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            
            {/* Role picker */}
            <div>
              <label className="block font-bold text-stone-700 mb-1.5">أدخل بصفتي:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('merchant')}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    role === 'merchant'
                      ? 'border-amber-500 bg-amber-50 text-amber-950 font-bold shadow-xs'
                      : 'border-stone-200 bg-stone-50 text-stone-600'
                  }`}
                >
                  <Store className="w-5 h-5 mx-auto mb-1 text-amber-700" />
                  <span className="block font-bold">تاجر أو حرفي / ورشة</span>
                  <span className="text-[10px] text-amber-800 font-semibold">تسجيل دخول أو إنشاء حساب خاص</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('buyer')}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    role === 'buyer'
                      ? 'border-amber-500 bg-amber-50 text-amber-950 font-bold shadow-xs'
                      : 'border-stone-200 bg-stone-50 text-stone-600'
                  }`}
                >
                  <ShoppingBag className="w-5 h-5 mx-auto mb-1 text-stone-800" />
                  <span className="block font-bold">مشتري / صاحب محل</span>
                  <span className="text-[10px] text-stone-500">مجاني 100%</span>
                </button>
              </div>
            </div>

            {/* Existing Verified Store Direct Login Picker */}
            {role === 'merchant' && (
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  اختر متجرك المعتمد للدخول المباشر (أو سجل متجراً جديداً):
                </label>
                <select
                  value={selectedStoreId}
                  onChange={(e) => handleSelectVerifiedStore(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {verifiedStores.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.storeName} ({st.wilaya}) · ?store={st.id}
                    </option>
                  ))}
                  <option value="new">+ حساب تاجر جديد عبر رقم الهاتف</option>
                </select>
              </div>
            )}

            {/* Name / Workshop */}
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                {role === 'merchant' ? 'اسم المتجر أو ورشة الخياطة:' : 'الاسم الكامل أو المحل:'}
              </label>
              <input
                type="text"
                placeholder={role === 'merchant' ? 'مثال: ورشة النور للأزياء' : 'مثال: محل الفخامة أو أحمد ب.'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block font-bold text-stone-700 mb-1 flex items-center justify-between">
                <span>رقم الهاتف الجزائري:</span>
                <span className="text-[10px] text-stone-500 font-mono">05 / 06 / 07</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  placeholder="0661 XX XX XX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Wilaya Selection */}
            <div>
              <label className="block font-bold text-stone-700 mb-1">الولاية (من الـ 58 ولاية):</label>
              <select
                value={wilaya}
                onChange={(e) => setWilaya(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {ALGERIAN_WILAYAS.map(w => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                {loginError}
              </div>
            )}

            {/* Platform Status & Disclaimer Consent */}
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-[11px] leading-relaxed text-amber-950">
              <p className="font-medium">{PLATFORM_STATUS_DISCLAIMER_FULL}</p>
              <label className="flex items-start gap-2 pt-2 border-t border-amber-200/80 cursor-pointer select-none font-bold text-stone-900">
                <input
                  type="checkbox"
                  checked={agreedDisclaimer}
                  onChange={(e) => {
                    setAgreedDisclaimer(e.target.checked);
                    if (e.target.checked) setLoginError('');
                  }}
                  required
                  className="mt-0.5 w-4 h-4 rounded border-stone-400 text-stone-900 focus:ring-stone-900 shrink-0"
                />
                <span>أقرّ وأوافق على بند إخلاء المسؤولية وتحديد صفة المنصة</span>
              </label>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || !agreedDisclaimer}
                className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 disabled:bg-stone-300 disabled:text-stone-600 text-stone-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-stone-950" />
                    <span>جارٍ إصدار جواز الدخول الأخضر وتفعيل رابط المتجر...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>دخول فوري مباشر وتفعيل الحساب 🇩🇿</span>
                  </>
                )}
              </button>
            </div>

          </form>
        ) : (
          <div className="space-y-4 text-xs animate-fade-in">
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-950 font-black text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>مرحباً بك! تم الدخول وتفعيل الجواز بنجاح</span>
              </div>
              <p className="text-emerald-900 leading-relaxed text-[11px]">
                تم ربط حسابك في الأناقة وتفعيل مزايا {successInfo.role === 'merchant' ? 'التاجر مع سقف عمولة 1%–1.5% جملة و 3% تجزئة' : 'المشتري الجاد والتسوق المباشر'}.
              </p>
            </div>

            <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl space-y-1.5 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">كود الجواز الأخضر:</span>
                <strong className="text-stone-900 font-bold">{successInfo.passportCode}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">الهاتف المعتمد:</span>
                <span className="text-stone-800">{successInfo.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">الولاية:</span>
                <span className="text-stone-800">{successInfo.wilaya}</span>
              </div>
              {successInfo.storeEntryPath && (
                <div className="flex items-center justify-between pt-1.5 border-t border-stone-200">
                  <span className="text-stone-500 font-sans">رابط دخول المتجر المباشر:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-800 font-bold">{successInfo.storeEntryPath}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (navigator.clipboard) {
                          navigator.clipboard.writeText(fullStoreShareUrl).catch(() => {});
                        }
                        setCopiedStoreUrl(true);
                        setTimeout(() => setCopiedStoreUrl(false), 2000);
                      }}
                      className="p-1 bg-white border border-stone-200 rounded text-stone-700 hover:bg-stone-100"
                      title="نسخ الرابط الكامل للمتجر"
                    >
                      {copiedStoreUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {successInfo.storeVendorId && onOpenMerchantStore && (
              <button
                type="button"
                onClick={() => {
                  const vid = successInfo.storeVendorId!;
                  onClose();
                  onOpenMerchantStore(vid);
                }}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>الدخول لصفحة المتجر الآن ({successInfo.storeVendorId})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl transition-colors"
            >
              متابعة تصفح المنصة الآن
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

