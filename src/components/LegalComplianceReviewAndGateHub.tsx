import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Trash2,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  EyeOff,
  KeyRound,
  Copy,
  Check,
  Server,
} from 'lucide-react';
import { Product } from '../types';
import { validateClothingOnlyProduct } from '../utils/clothingLegalAuthorization';
import {
  claimFirstRunOwnerPersonalCode,
  clearInMemoryOwnerSessionToken,
  getInMemoryOwnerSessionToken,
  getOwnerCodeSetupStatus,
  rotateOwnerPersonalCode,
  verifyOwnerPersonalCodeDetailed,
} from '../utils/ownerSecurity';
import { formatCurrencyPrice } from '../utils/currency';

interface LegalComplianceReviewAndGateHubProps {
  products: Product[];
  onDeleteProduct?: (productId: string) => void;
}

const SENSITIVE_TEXT_PATTERN =
  /(?:\b(?:RC|CNRC|ART|ANAE?|NIF|NIS|AI|NIN)[\s:/-]*[A-Z0-9./-]{4,28}\b|\b00799999\d{12}\b|\bCCP[\s:/-]*\d{5,14}\b|\b0[567]\d{8}\b)/i;

interface ClassifiedProduct {
  product: Product;
  status: 'violates_delete' | 'restricted_hide' | 'public_safe';
  reasonAr: string;
}

export const LegalComplianceReviewAndGateHub: React.FC<LegalComplianceReviewAndGateHubProps> = ({
  products,
  onDeleteProduct,
}) => {
  const [isOwnerUnlocked, setIsOwnerUnlocked] = useState<boolean>(() =>
    Boolean(getInMemoryOwnerSessionToken())
  );
  const [setupStatus, setSetupStatus] = useState<{
    configured: boolean;
    setupRequired: boolean;
    mode: 'env' | 'claimed' | 'unconfigured';
  }>({ configured: true, setupRequired: false, mode: 'env' });

  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isWorking, setIsWorking] = useState(false);

  const [currentCodeInput, setCurrentCodeInput] = useState('');
  const [newCodeInput, setNewCodeInput] = useState('');
  const [confirmNewCodeInput, setConfirmNewCodeInput] = useState('');
  const [rotateMsg, setRotateMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedVercelEnv, setCopiedVercelEnv] = useState(false);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const [manuallyHiddenIds, setManuallyHiddenIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const syncAuth = () => setIsOwnerUnlocked(Boolean(getInMemoryOwnerSessionToken()));
    window.addEventListener('dz_owner_security_state_changed', syncAuth);
    return () => window.removeEventListener('dz_owner_security_state_changed', syncAuth);
  }, []);

  useEffect(() => {
    let active = true;
    getOwnerCodeSetupStatus()
      .then((s) => {
        if (active) setSetupStatus(s);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOwnerUnlocked]);

  const classifiedItems = useMemo<ClassifiedProduct[]>(() => {
    return products
      .filter((p) => !deletedIds.has(p.id))
      .map((product) => {
        const combined = `${product.name} ${product.description || ''} ${product.fabric || ''}`;
        const lawCheck = validateClothingOnlyProduct(
          product.name,
          product.description || '',
          product.fabric || ''
        );

        if (!lawCheck.isValid) {
          return {
            product,
            status: 'violates_delete',
            reasonAr:
              lawCheck.reason || 'مخالف لضوابط البيع المسموح بها (الملابس فقط — القانون 18-05).',
          };
        }

        if (manuallyHiddenIds.has(product.id) || SENSITIVE_TEXT_PATTERN.test(combined)) {
          return {
            product,
            status: 'restricted_hide',
            reasonAr: manuallyHiddenIds.has(product.id)
              ? 'محتوى غير ممنوع محجوب يدوياً خلف الكود السري.'
              : 'غير ممنوع قانونياً لكنه يتضمن أرقاماً أو بيانات حساسة (يُحجب عن العامة وفق القانون 18-07).',
          };
        }

        return {
          product,
          status: 'public_safe',
          reasonAr: 'مطابق للقانون الجزائري (ملابس فقط، بالدينار DZD، وخالٍ من بيانات خاصة).',
        };
      });
  }, [products, deletedIds, manuallyHiddenIds]);

  const violations = classifiedItems.filter((x) => x.status === 'violates_delete');
  const restricted = classifiedItems.filter((x) => x.status === 'restricted_hide');
  const safePublic = classifiedItems.filter((x) => x.status === 'public_safe');

  const handleUnlockOrSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setIsWorking(true);
    try {
      const res = setupStatus.setupRequired
        ? await claimFirstRunOwnerPersonalCode(pinInput)
        : await verifyOwnerPersonalCodeDetailed(pinInput);
      if (res.verified) {
        setPinInput('');
        setIsOwnerUnlocked(true);
        setAuthSuccess(
          setupStatus.setupRequired
            ? 'تم إعداد الكود السري وتشفيره على الخادم بنجاح.'
            : 'تم فتح المحتوى المحجوب وخزينة المنصة لهذه الجلسة.'
        );
      } else {
        setAuthError(res.error || 'الكود السري غير صحيح.');
      }
    } finally {
      setIsWorking(false);
    }
  };

  const handleRotate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRotateMsg(null);
    if (newCodeInput.trim().length < 8) {
      setRotateMsg({ type: 'err', text: 'يجب أن يتكون الكود الجديد من 8 أحرف أو أرقام على الأقل.' });
      return;
    }
    if (newCodeInput !== confirmNewCodeInput) {
      setRotateMsg({ type: 'err', text: 'تأكيد الكود الجديد غير متطابق.' });
      return;
    }
    setIsWorking(true);
    try {
      const res = await rotateOwnerPersonalCode(currentCodeInput, newCodeInput);
      if (res.success) {
        setCurrentCodeInput('');
        setNewCodeInput('');
        setConfirmNewCodeInput('');
        setRotateMsg({ type: 'ok', text: res.message || 'تم تحديث الكود السري الموحد بنجاح.' });
      } else {
        setRotateMsg({ type: 'err', text: res.error || 'تعذر تحديث الكود السري.' });
      }
    } finally {
      setIsWorking(false);
    }
  };

  const handleDeleteViolating = (productId: string) => {
    setDeletedIds((prev) => {
      const next = new Set(prev);
      next.add(productId);
      return next;
    });
    if (onDeleteProduct) onDeleteProduct(productId);
  };

  const handleToggleHide = (productId: string) => {
    setManuallyHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleCopyEnvSnippet = () => {
    const snippet = 'OWNER_PERSONAL_CODE=<ضع_الكود_السري_هنا_في_إعدادات_Vercel_فقط>';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(snippet).catch(() => {});
    }
    setCopiedVercelEnv(true);
    window.setTimeout(() => setCopiedVercelEnv(false), 2500);
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
          <span className="text-rose-800 font-bold block">مخالف للقانون (يُحذف)</span>
          <div className="text-2xl font-black text-rose-900 font-mono">{violations.length}</div>
        </div>
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
          <span className="text-amber-900 font-bold block">غير ممنوع ومحجوب بكود</span>
          <div className="text-2xl font-black text-amber-950 font-mono">{restricted.length}</div>
        </div>
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
          <span className="text-emerald-800 font-bold block">مطابق وآمن للعرض العام</span>
          <div className="text-2xl font-black text-emerald-950 font-mono">{safePublic.length}</div>
        </div>
      </div>

      {/* Section 1: Violating Items (Auto-flagged for Deletion) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100">
          <h3 className="text-sm font-black text-stone-950 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-700" />
            <span>منشورات مخالفة للقانون الجزائري (جاهزة للحذف)</span>
          </h3>
          <span className="text-[11px] font-mono text-stone-500">{violations.length}</span>
        </div>

        {violations.length === 0 ? (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>لا توجد حالياً منشورات مخالفة للقانون الجزائري داخل المنصة.</span>
          </p>
        ) : (
          <div className="space-y-2.5">
            {violations.map(({ product, reasonAr }) => (
              <div
                key={product.id}
                className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <strong className="text-stone-950 block">{product.name}</strong>
                  <span className="text-rose-900">{reasonAr}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteViolating(product.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف نهائي</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Restricted (Non-illegal) Items Behind Server-Verified Passcode */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
          <h3 className="text-sm font-black text-stone-950 flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-amber-700" />
            <span>محتوى غير ممنوع محجوب خلف الكود السري + خزينة المنصة</span>
          </h3>
          {isOwnerUnlocked && (
            <button
              type="button"
              onClick={() => {
                clearInMemoryOwnerSessionToken();
                setIsOwnerUnlocked(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>إعادة القفل</span>
            </button>
          )}
        </div>

        {!isOwnerUnlocked ? (
          <form onSubmit={handleUnlockOrSetup} className="space-y-3 bg-stone-50 border border-stone-200 rounded-xl p-4 text-xs">
            <p className="text-stone-700 leading-relaxed font-semibold">
              {setupStatus.setupRequired
                ? 'الكود السري الموحد للخزينة والمحتوى المحجوب غير مُعد بعد. يمكنك تعيينه الآن ليُشفّر ويُحفظ على الخادم فقط (لا يُدرج داخل الشفرة البرمجية أبداً).'
                : 'أدخل الكود السري للأدمن لعرض المحتوى المحجوب (غير الممنوع) وإدارة قفل الخزينة.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="password"
                autoComplete="off"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={setupStatus.setupRequired ? 'أدخل كوداً سرياً جديداً (8+ أحرف/أرقام)' : 'أدخل الكود السري للأدمن'}
                className="flex-1 px-3 py-2.5 rounded-lg border border-stone-300 bg-white font-mono text-stone-950 focus:outline-none focus:border-stone-900"
              />
              <button
                type="submit"
                disabled={isWorking || !pinInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-white font-black shrink-0 cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                <span>{setupStatus.setupRequired ? 'حفظ وتشفير الكود' : 'فتح المعاينة المحمية'}</span>
              </button>
            </div>
            {authError && <p className="text-rose-800 font-bold">{authError}</p>}
            {authSuccess && <p className="text-emerald-800 font-bold">{authSuccess}</p>}
          </form>
        ) : (
          <div className="space-y-4">
            {/* List of restricted items visible ONLY when unlocked */}
            <div className="space-y-2">
              {restricted.length === 0 ? (
                <p className="text-xs text-stone-600 bg-stone-50 border border-stone-200 rounded-xl p-3">
                  لا توجد منشورات محجوبة حالياً. يمكنك حجب أي منتج يدوياً من القائمة الآمنة أدناه عند الحاجة.
                </p>
              ) : (
                restricted.map(({ product, reasonAr }) => (
                  <div
                    key={product.id}
                    className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <strong className="text-stone-950 block">{product.name}</strong>
                      <span className="text-amber-950">{reasonAr}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleHide(product.id)}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-950 font-bold shrink-0 cursor-pointer"
                    >
                      إلغاء الحجب
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Unified Passcode Rotation Form (Protects Both Hidden Content & Platform Treasury) */}
            <form onSubmit={handleRotate} className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-black text-stone-950">
                <KeyRound className="w-4 h-4 text-emerald-700" />
                <span>تغيير الكود السري الموحد (للخزينة والمحتوى المحجوب معاً)</span>
              </div>
              {setupStatus.mode === 'env' ? (
                <p className="text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed font-semibold">
                  الكود السري مُدار حالياً عبر متغير البيئة <span className="font-mono">OWNER_PERSONAL_CODE</span> على الخادم أو Vercel. لتغييره بأمان دون إظهاره في الشفرة البرمجية، حدّث المتغير في إعدادات البيئة ثم أعد النشر.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="password"
                      autoComplete="off"
                      value={currentCodeInput}
                      onChange={(e) => setCurrentCodeInput(e.target.value)}
                      placeholder="الكود الحالي"
                      className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono"
                    />
                    <input
                      type="password"
                      autoComplete="off"
                      value={newCodeInput}
                      onChange={(e) => setNewCodeInput(e.target.value)}
                      placeholder="الكود الجديد (8+)"
                      className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono"
                    />
                    <input
                      type="password"
                      autoComplete="off"
                      value={confirmNewCodeInput}
                      onChange={(e) => setConfirmNewCodeInput(e.target.value)}
                      placeholder="تأكيد الكود الجديد"
                      className="px-3 py-2 rounded-lg border border-stone-300 bg-white font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isWorking}
                    className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-black cursor-pointer"
                  >
                    حفظ الكود الجديد وتشفيره
                  </button>
                </>
              )}
              {rotateMsg && (
                <p
                  className={`font-bold ${
                    rotateMsg.type === 'ok' ? 'text-emerald-800' : 'text-rose-800'
                  }`}
                >
                  {rotateMsg.text}
                </p>
              )}
            </form>
          </div>
        )}
      </section>

      {/* Section 3: Public Safe Items Preview (Google-friendly DZD clothing catalog) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100">
          <h3 className="text-sm font-black text-stone-950 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>عينة المنتجات المطابقة والآمنة للعرض العام وفهرسة ڨوڨل ({safePublic.length})</span>
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {safePublic.slice(0, 6).map(({ product }) => (
            <div
              key={product.id}
              className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <strong className="text-stone-900 block truncate">{product.name}</strong>
                <span className="text-[11px] text-stone-600 font-mono">
                  {formatCurrencyPrice(product.retailPriceDZD, 'DZD').formatted}
                </span>
              </div>
              {isOwnerUnlocked && (
                <button
                  type="button"
                  onClick={() => handleToggleHide(product.id)}
                  className="px-2.5 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-100 text-[11px] font-bold text-stone-700 shrink-0 cursor-pointer"
                >
                  حجب بكود
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Secure Vercel Deployment Guide (Never Hardcode Secrets) */}
      <section className="bg-stone-900 text-stone-200 rounded-2xl border border-stone-800 p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-black text-white">
            <Server className="w-4 h-4 text-amber-400" />
            <span>التكامل الآمن مع Vercel وحماية الكود السري</span>
          </div>
          <button
            type="button"
            onClick={handleCopyEnvSnippet}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-[11px] font-bold cursor-pointer"
          >
            {copiedVercelEnv ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedVercelEnv ? 'تم النسخ' : 'نسخ اسم المتغير'}</span>
          </button>
        </div>
        <p className="text-stone-300 leading-relaxed">
          لا يُكتب الكود السري داخل ملفات الواجهة أو المستودع البرمجي أبداً حتى لا يراه أحد عند فتح التطبيق أو سحبه على Vercel. بدلاً من ذلك يُضاف في إعدادات البيئة على الخادم عبر المتغير <strong className="font-mono text-amber-300">OWNER_PERSONAL_CODE</strong>، ليتم التحقق منه مشفراً على الخادم فقط.
        </p>
      </section>
    </div>
  );
};
