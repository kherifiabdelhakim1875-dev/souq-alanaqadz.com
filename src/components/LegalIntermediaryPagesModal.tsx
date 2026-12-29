import React, { useEffect } from 'react';
import { X, Printer, FileText, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  LEGAL_PAGE_DOCUMENTS,
  LegalPageDocId,
  PLATFORM_STATUS_DISCLAIMER_FULL,
} from '../config/marketplaceConfig';

interface LegalIntermediaryPagesModalProps {
  isOpen: boolean;
  activeDoc: LegalPageDocId;
  onChangeDoc: (doc: LegalPageDocId) => void;
  onClose: () => void;
}

const DOC_TABS: Array<{ id: LegalPageDocId; labelAr: string; icon: React.ReactNode }> = [
  { id: 'terms', labelAr: 'شروط الاستخدام', icon: <FileText className="w-4 h-4 shrink-0" /> },
  { id: 'returns', labelAr: 'سياسة الاستبدال والاسترجاع', icon: <RotateCcw className="w-4 h-4 shrink-0" /> },
  { id: 'privacy', labelAr: 'سياسة الخصوصية', icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
];

export const LegalIntermediaryPagesModal: React.FC<LegalIntermediaryPagesModalProps> = ({
  isOpen,
  activeDoc,
  onChangeDoc,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const doc = LEGAL_PAGE_DOCUMENTS[activeDoc] || LEGAL_PAGE_DOCUMENTS.terms;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={doc.titleAr}
      onClick={onClose}
      dir="rtl"
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-2xl max-w-3xl w-full overflow-hidden border border-stone-200 max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-stone-200 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-stone-500">
              <span>الوثائق القانونية للمنصة</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{doc.legalRefAr}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-stone-950">{doc.titleAr}</h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{doc.subtitleAr}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 text-stone-500 hover:text-stone-950 hover:bg-stone-100 rounded-lg transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="px-5 sm:px-6 pt-4 pb-2 border-b border-stone-200 bg-stone-50 overflow-x-auto">
          <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-xl w-fit min-w-full sm:min-w-0">
            {DOC_TABS.map((tab) => {
              const active = tab.id === activeDoc;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeDoc(tab.id)}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-stone-950 shadow-xs'
                      : 'text-stone-600 hover:text-stone-950'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.labelAr}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Document Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 text-sm leading-relaxed">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-semibold text-amber-950 leading-relaxed">
            {PLATFORM_STATUS_DISCLAIMER_FULL}
          </div>

          <div className="divide-y divide-stone-200">
            {doc.sections.map((section) => (
              <article key={section.headingAr} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                <h3 className="text-sm sm:text-base font-bold text-stone-950">
                  {section.headingAr}
                </h3>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  {section.bodyAr}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 border-t border-stone-200 bg-stone-50 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-stone-500">
            آخر تحديث: ديسمبر 2026 · وسيط تقني وبرمجي فقط داخل الجزائر
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-bold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
