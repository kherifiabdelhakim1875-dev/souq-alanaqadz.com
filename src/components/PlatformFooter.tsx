import React, { useEffect, useState } from 'react';
import { ChevronDown, Lock, Pencil, Check } from 'lucide-react';
import {
  getActiveOwnerIdentity,
  saveActiveOwnerIdentity,
  OWNER_IDENTITY_UPDATED_EVENT,
  LegalPageDocId,
  PLATFORM_STATUS_DISCLAIMER_FULL,
} from '../config/marketplaceConfig';
import {
  maskAlgerianIdentifier,
  maskAlgerianPhonePublic,
  maskPersonalOwnerName,
} from '../utils/algerianPrivacy';

export interface PlatformFooterProps {
  onOpenFounderModal: () => void;
  onOpenNeutralityModal: () => void;
  onOpenProfitLawModal: () => void;
  onOpenMerchantCensus: () => void;
  onOpenVisitorsCensus: () => void;
  onOpenRevenuesCensus: () => void;
  onOpenStockAlertHub: () => void;
  onOpenPriceWatchBot: () => void;
  onOpenGoogleCloneHub: () => void;
  onOpenImageStudio: () => void;
  onOpenOwnerStatutoryGate: () => void;
  onOpenCraftsmenSuite: () => void;
  onOpenDemandPredictor: () => void;
  onOpenSuggestionsModal: () => void;
  onOpenEconomicModel: () => void;
  onOpenTermsModal: () => void;
  onOpenIPModal: () => void;
  onOpenAutoMerchantModal: () => void;
  onOpenStatutoryComplianceGate: () => void;
  onOpenStatePartnership: () => void;
  onOpenRealWorldSuite: () => void;
  onOpenLawModal: () => void;
  onNavigateTab: (tab: 'merchant-store' | 'dzbuild' | 'barcode' | 'treasury' | 'all-pages') => void;
  onOpenLegalDoc?: (doc: LegalPageDocId) => void;
  isOwnerAuthenticated?: boolean;
}

export const PlatformFooter: React.FC<PlatformFooterProps> = React.memo(({
  onOpenFounderModal,
  onOpenNeutralityModal,
  onOpenProfitLawModal,
  onOpenMerchantCensus,
  onOpenVisitorsCensus,
  onOpenRevenuesCensus,
  onOpenStockAlertHub,
  onOpenPriceWatchBot,
  onOpenGoogleCloneHub,
  onOpenImageStudio,
  onOpenOwnerStatutoryGate,
  onOpenCraftsmenSuite,
  onOpenDemandPredictor,
  onOpenSuggestionsModal,
  onOpenEconomicModel,
  onOpenTermsModal,
  onOpenIPModal,
  onOpenAutoMerchantModal,
  onOpenStatutoryComplianceGate,
  onOpenStatePartnership,
  onOpenRealWorldSuite,
  onOpenLawModal,
  onNavigateTab,
  onOpenLegalDoc,
  isOwnerAuthenticated = false,
}) => {
  const [showAdminLinks, setShowAdminLinks] = useState(false);
  const [ownerIdentity, setOwnerIdentity] = useState(() => getActiveOwnerIdentity());
  const [isEditingOwnerInfo, setIsEditingOwnerInfo] = useState(false);
  const [ownerDraft, setOwnerDraft] = useState(() => getActiveOwnerIdentity());
  const [ownerSavedNotice, setOwnerSavedNotice] = useState(false);

  useEffect(() => {
    const syncOwner = () => {
      const latest = getActiveOwnerIdentity();
      setOwnerIdentity(latest);
      setOwnerDraft(latest);
    };
    window.addEventListener(OWNER_IDENTITY_UPDATED_EVENT, syncOwner);
    return () => window.removeEventListener(OWNER_IDENTITY_UPDATED_EVENT, syncOwner);
  }, []);

  const handleSaveOwnerIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = saveActiveOwnerIdentity({
      ownerFullName: ownerDraft.ownerFullName,
      autoEntrepreneurCardNumber: ownerDraft.autoEntrepreneurCardNumber,
      nifNumber: ownerDraft.nifNumber,
      phone: ownerDraft.phone,
      email: ownerDraft.email,
    });
    setOwnerIdentity(saved);
    setOwnerDraft(saved);
    setIsEditingOwnerInfo(false);
    setOwnerSavedNotice(true);
    window.setTimeout(() => setOwnerSavedNotice(false), 2500);
  };

  return (
    <footer className="cv-auto bg-stone-900 text-stone-300 border-t border-stone-800 mt-12" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Owner Legal Identity & Technical Intermediary Strip */}
        <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-stone-950/70 border border-stone-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold text-white">
                بيانات صاحب المنصة القانونية (وسيط تقني وبرمجي فقط)
              </h3>
              <p className="text-[11px] text-stone-300 mt-1 leading-relaxed max-w-4xl">
                {PLATFORM_STATUS_DISCLAIMER_FULL}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {ownerSavedNotice && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                  <Check className="w-3.5 h-3.5" />
                  <span>تم الحفظ</span>
                </span>
              )}
              {isOwnerAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setOwnerDraft(ownerIdentity);
                    setIsEditingOwnerInfo((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>{isEditingOwnerInfo ? 'إلغاء' : 'تعديل بيانات المالك'}</span>
                </button>
              )}
            </div>
          </div>

          {!isEditingOwnerInfo || !isOwnerAuthenticated ? (
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-[11px] pt-2 border-t border-stone-800/80">
              <div>
                <dt className="text-stone-500 font-semibold">الاسم</dt>
                <dd className="text-stone-200 font-bold mt-0.5 break-words">
                  {isOwnerAuthenticated || ownerIdentity.ownerFullName.startsWith('[')
                    ? ownerIdentity.ownerFullName
                    : maskPersonalOwnerName(ownerIdentity.ownerFullName)}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 font-semibold">رقم بطاقة المقاول الذاتي</dt>
                <dd className="text-stone-200 font-mono mt-0.5 break-words" dir="ltr">
                  {isOwnerAuthenticated || ownerIdentity.autoEntrepreneurCardNumber.startsWith('[')
                    ? ownerIdentity.autoEntrepreneurCardNumber
                    : maskAlgerianIdentifier(ownerIdentity.autoEntrepreneurCardNumber, 3, 2)}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 font-semibold">رقم التعريف الجبائي NIF</dt>
                <dd className="text-stone-200 font-mono mt-0.5 break-words" dir="ltr">
                  {isOwnerAuthenticated || ownerIdentity.nifNumber.startsWith('[')
                    ? ownerIdentity.nifNumber
                    : maskAlgerianIdentifier(ownerIdentity.nifNumber, 3, 2)}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 font-semibold">الهاتف</dt>
                <dd className="text-stone-200 font-mono mt-0.5 break-words" dir="ltr">
                  {isOwnerAuthenticated || ownerIdentity.phone.startsWith('[')
                    ? ownerIdentity.phone
                    : maskAlgerianPhonePublic(ownerIdentity.phone)}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 font-semibold">البريد الإلكتروني</dt>
                <dd className="text-stone-200 font-mono mt-0.5 break-all" dir="ltr">
                  {isOwnerAuthenticated || ownerIdentity.email.startsWith('[')
                    ? ownerIdentity.email
                    : (() => {
                        const [local, domain] = ownerIdentity.email.split('@');
                        if (!domain) return maskAlgerianIdentifier(ownerIdentity.email, 2, 2);
                        return `${local.slice(0, 2)}•••@${domain}`;
                      })()}
                </dd>
              </div>
            </dl>
          ) : (
            <form onSubmit={handleSaveOwnerIdentity} className="pt-2 border-t border-stone-800/80 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-stone-400 font-semibold block">الاسم</span>
                  <input
                    type="text"
                    value={ownerDraft.ownerFullName}
                    onChange={(e) => setOwnerDraft((p) => ({ ...p, ownerFullName: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-white text-[11px] focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-stone-400 font-semibold block">رقم بطاقة المقاول الذاتي</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={ownerDraft.autoEntrepreneurCardNumber}
                    onChange={(e) => setOwnerDraft((p) => ({ ...p, autoEntrepreneurCardNumber: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-white text-[11px] font-mono focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-stone-400 font-semibold block">رقم التعريف الجبائي NIF</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={ownerDraft.nifNumber}
                    onChange={(e) => setOwnerDraft((p) => ({ ...p, nifNumber: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-white text-[11px] font-mono focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-stone-400 font-semibold block">الهاتف</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={ownerDraft.phone}
                    onChange={(e) => setOwnerDraft((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-white text-[11px] font-mono focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-stone-400 font-semibold block">البريد الإلكتروني</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={ownerDraft.email}
                    onChange={(e) => setOwnerDraft((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-stone-900 border border-stone-700 text-white text-[11px] font-mono focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black transition-colors cursor-pointer"
                >
                  حفظ البيانات في التذييل
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-stone-800 text-xs">
          {/* Brand column */}
          <div className="space-y-2.5">
            <span className="text-base font-extrabold text-white tracking-tight block">
              الأناقة <span className="text-xs font-semibold text-amber-400 tracking-wider">Alanaqa</span>
            </span>
            <p className="text-stone-400 leading-relaxed text-[11px]">
              فضاء رقمي للربط التقني بين بائعي الملابس والمشترين في الجزائر (تجزئة وجملة لـ رجالي، نسائي، أطفال) دون أي صفة ضمان تجاري.
            </p>
            <div className="text-[11px] text-amber-400 font-semibold">
              souq-alanaqadz.com · 58 ولاية
            </div>
          </div>

          {/* Buyer column */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-xs">للمشتري</h4>
            <ul className="space-y-1.5 text-stone-400 text-[11px]">
              <li>
                <button type="button" onClick={() => onNavigateTab('merchant-store')} className="hover:text-white transition-colors">
                  دليل المتاجر والورشات
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenPriceWatchBot} className="hover:text-white transition-colors">
                  تنبيهات انخفاض الأسعار
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenStockAlertHub} className="hover:text-white transition-colors">
                  تنبيهات توفر المقاسات والمخزون
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenSuggestionsModal} className="hover:text-white transition-colors">
                  اقترح ميزة أو نوع لباس
                </button>
              </li>
            </ul>
          </div>

          {/* Seller column */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-xs">للتاجر والمصنع</h4>
            <ul className="space-y-1.5 text-stone-400 text-[11px]">
              <li>
                <button type="button" onClick={onOpenAutoMerchantModal} className="hover:text-amber-300 transition-colors">
                  انضم كتاجر أو ورشة
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenProfitLawModal} className="hover:text-white transition-colors">
                  عمولة الجملة (1%–1.5%) والتجزئة (3%)
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenImageStudio} className="hover:text-white transition-colors">
                  استوديو صور الملابس
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenCraftsmenSuite} className="hover:text-white transition-colors">
                  دعم الحرفيين والورشات المحلية
                </button>
              </li>
            </ul>
          </div>

          {/* Legal & Trust column */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-xs">الصفحات القانونية (الجزائر)</h4>
            <ul className="space-y-1.5 text-stone-300 text-[11px]">
              <li>
                <button
                  type="button"
                  onClick={() => (onOpenLegalDoc ? onOpenLegalDoc('terms') : onOpenTermsModal())}
                  className="hover:text-amber-300 font-bold transition-colors cursor-pointer"
                >
                  شروط الاستخدام
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (onOpenLegalDoc ? onOpenLegalDoc('returns') : onOpenTermsModal())}
                  className="hover:text-amber-300 font-bold transition-colors cursor-pointer"
                >
                  سياسة الاستبدال والاسترجاع
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (onOpenLegalDoc ? onOpenLegalDoc('privacy') : onOpenLawModal())}
                  className="hover:text-amber-300 font-bold transition-colors cursor-pointer"
                >
                  سياسة الخصوصية (قانون 18-07)
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenLawModal} className="text-stone-400 hover:text-white transition-colors cursor-pointer">
                  قانون التجارة الإلكترونية 18-05
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenNeutralityModal} className="text-stone-400 hover:text-white transition-colors cursor-pointer">
                  ميثاق حياد المنصة
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Discreet Collapsible Owner / Technical Tools Drawer */}
        <div className="pt-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-stone-400">
            <span>
              &copy; 2026 الأناقة (Alanaqa) · منصة أزياء جزائرية مطابقة للقانون 18-05 وحماية الخصوصية 18-07.
            </span>
            <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => onNavigateTab('all-pages')}
                className="text-amber-400 hover:text-amber-300 font-bold transition-colors cursor-pointer"
              >
                عرض الباقي في ملف (صفحة واحدة)
              </button>
              <button
                type="button"
                onClick={() => setShowAdminLinks((v) => !v)}
                aria-expanded={showAdminLinks}
                className="inline-flex items-center gap-1.5 text-stone-400 hover:text-stone-200 transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>إدارة المنصة والأدوات التقنية</span>
                <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${showAdminLinks ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {showAdminLinks && (
            <div className="pt-3 border-t border-stone-800/80 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[11px] text-stone-400">
              <button type="button" onClick={onOpenFounderModal} className="hover:text-amber-300 transition-colors">
                البلاغات الرسمية
              </button>
              <span aria-hidden="true" className="text-stone-700">·</span>
              <button type="button" onClick={onOpenOwnerStatutoryGate} className="hover:text-emerald-300 transition-colors">
                الملف المحمي للمالك
              </button>
              {isOwnerAuthenticated ? (
                <>
                  <span aria-hidden="true" className="text-stone-700">·</span>
                  <button type="button" onClick={() => onNavigateTab('treasury')} className="hover:text-white transition-colors cursor-pointer">
                    خزينة المنصة
                  </button>
                  <span aria-hidden="true" className="text-stone-700">·</span>
                  <button type="button" onClick={onOpenRevenuesCensus} className="hover:text-white transition-colors cursor-pointer">
                    المداخيل والعوائد
                  </button>
                </>
              ) : (
                <>
                  <span aria-hidden="true" className="text-stone-700">·</span>
                  <button type="button" onClick={() => onNavigateTab('treasury')} className="hover:text-amber-300 transition-colors cursor-pointer">
                    دخول الأدمن (محمي برمز)
                  </button>
                </>
              )}
              <span aria-hidden="true" className="text-stone-700">·</span>
              <button type="button" onClick={onOpenEconomicModel} className="hover:text-white transition-colors">
                النموذج الرياضي
              </button>
              <span aria-hidden="true" className="text-stone-700">·</span>
              <button type="button" onClick={() => onNavigateTab('dzbuild')} className="hover:text-white transition-colors">
                تكامل DZBuild
              </button>
              <span aria-hidden="true" className="text-stone-700">·</span>
              <button type="button" onClick={() => onNavigateTab('barcode')} className="hover:text-white transition-colors">
                توثيق الباركود 613
              </button>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
});
