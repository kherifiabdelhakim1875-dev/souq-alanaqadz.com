import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  Globe,
  Lock,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface NiceClassSpec {
  classNumber: number;
  titleAr: string;
  titleFr: string;
  scopeAr: string;
}

interface InapiProbeItem {
  url: string;
  labelAr: string;
  reachable: boolean;
  httpStatus: number | null;
  latencyMs: number;
  noteAr: string;
}

interface InapiChecklistItem {
  step: number;
  id: string;
  titleAr: string;
  detailAr: string;
  status: string;
}

interface InapiStatusPayload {
  applicantFullName: string;
  applicantLatinName: string;
  platformPrimaryName: string;
  platformAliasName: string;
  markCombinedLabel: string;
  markLatinName: string;
  markType: 'word_and_figurative' | 'word_mark' | 'design_model';
  selectedNiceClasses: number[];
  niceCatalog: NiceClassSpec[];
  allNiceClassesAvailable: NiceClassSpec[];
  jurisdiction: string;
  legalFramework: string[];
  officialPortals: {
    mainPortalUrl: string;
    eServicesUrl: string;
    regionalOffices: string[];
    cnepPaymentNoteAr: string;
  };
  distinctivenessScore: number;
  conflictMatchesCount: number;
  lastProbedAtIso: string;
  lastProbes: InapiProbeItem[];
  lastScreeningVerdictAr: string;
  aiEngineUsed: string;
  brandIntegritySeal: string;
  submissionsChecklist: InapiChecklistItem[];
  law1807PrivacyNoticeAr: string;
  transparencyHonestyNoteAr: string;
}

interface InapiIntegrationPanelProps {
  compact?: boolean;
}

export const InapiIntegrationPanel: React.FC<InapiIntegrationPanelProps> = ({ compact = false }) => {
  const [inapi, setInapi] = useState<InapiStatusPayload | null>(null);
  const [applicantName, setApplicantName] = useState('خريفي عبد الحكيم');
  const [primaryMark, setPrimaryMark] = useState('الأناقة للملابس');
  const [aliasMark, setAliasMark] = useState('منصة سوق بلد');
  const [selectedClasses, setSelectedClasses] = useState<number[]>([25, 35, 42]);
  const [markType, setMarkType] = useState<'word_and_figurative' | 'word_mark' | 'design_model'>(
    'word_and_figurative'
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isProbing, setIsProbing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/inapi/status');
      const data = await safeReadJsonBody<{ success?: boolean; inapi?: InapiStatusPayload; error?: string }>(
        res
      );
      if (res.ok && data?.success && data.inapi) {
        setInapi(data.inapi);
        setApplicantName(data.inapi.applicantFullName);
        setPrimaryMark(data.inapi.platformPrimaryName);
        setAliasMark(data.inapi.platformAliasName);
        setSelectedClasses(data.inapi.selectedNiceClasses);
        setMarkType(data.inapi.markType);
      } else {
        setErrorMsg(data?.error || 'تعذر جلب حالة تكامل INAPI الآن.');
      }
    } catch {
      setErrorMsg('تعذر الاتصال بخدمة INAPI المحلية، يرجى إعادة المحاولة.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const toggleNiceClass = (num: number) => {
    setSelectedClasses((prev) => {
      if (prev.includes(num)) {
        return prev.length > 1 ? prev.filter((c) => c !== num) : prev;
      }
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleRunProbeAndScreen = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsProbing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/inapi/probe-and-screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantFullName: applicantName.trim(),
          platformPrimaryName: primaryMark.trim(),
          platformAliasName: aliasMark.trim(),
          markType,
          selectedNiceClasses: selectedClasses,
        }),
      });
      const data = await safeReadJsonBody<{ success?: boolean; inapi?: InapiStatusPayload; error?: string }>(
        res
      );
      if (res.ok && data?.success && data.inapi) {
        setInapi(data.inapi);
      } else {
        setErrorMsg(data?.error || 'تعذر تنفيذ محاولة التكامل وفحص الأسبقية مع INAPI.');
      }
    } catch {
      setErrorMsg('حدث خطأ في الاتصال بالخادم أثناء محاولة فحص بوابة INAPI.');
    } finally {
      setIsProbing(false);
    }
  };

  return (
    <div
      dir="rtl"
      className={`bg-white border border-stone-200 rounded-2xl shadow-sm text-right ${
        compact ? 'p-4 sm:p-5 space-y-4' : 'p-6 sm:p-7 space-y-6'
      }`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-stone-100">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
            <span className="inline-flex items-center gap-1.5 text-emerald-800">
              <Award className="w-4 h-4 text-emerald-700" />
              <span>المعهد الوطني الجزائري للملكية الصناعية (INAPI)</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>الأمر 03-06 و 03-05</span>
            {inapi?.brandIntegritySeal && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] text-stone-700">{inapi.brandIntegritySeal}</span>
              </>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-stone-900">
            تكامل إيداع العلامة التجارية: {primaryMark} — {aliasMark}
          </h3>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            ملف التكامل المسبق باسم المودع <strong className="text-stone-900">{applicantName}</strong> لفحص الاتصال ببوابة INAPI الرسمية، التحقق من الأسبقية في فئات نيس (25، 35، 42)، وتجهيز ملف الإيداع الرسمي.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleRunProbeAndScreen()}
            disabled={isProbing || isLoading}
            className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isProbing ? 'animate-spin' : ''}`} />
            <span>{isProbing ? 'جاري اختبار بوابة INAPI...' : 'محاولة التكامل وفحص الأسبقية INAPI'}</span>
          </button>

          <a
            href="/api/inapi/filing-dossier.json?download=1"
            download="inapi-dossier-souq-alanaqa-balad.json"
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            <span>تحميل ملف الإيداع JSON</span>
          </a>

          <a
            href="https://e-services.inapi.org"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>بوابة INAPI الرسمية</span>
          </a>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {errorMsg}
        </div>
      )}

      {/* Configurable Applicant & Mark Form */}
      <form onSubmit={handleRunProbeAndScreen} className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">اسم المودع / المالك</label>
          <input
            type="text"
            value={applicantName}
            onChange={(e) => setApplicantName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-900 bg-stone-50/70 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            required
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">العلامة الأساسية</label>
          <input
            type="text"
            value={primaryMark}
            onChange={(e) => setPrimaryMark(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-900 bg-stone-50/70 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            required
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">اسم المنصة المرافق</label>
          <input
            type="text"
            value={aliasMark}
            onChange={(e) => setAliasMark(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-900 bg-stone-50/70 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-stone-600 mb-1">نوع الإيداع القانوني</label>
          <select
            value={markType}
            onChange={(e) => setMarkType(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-900 bg-stone-50/70 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="word_and_figurative">علامة لفظية وتصويرية (الأمر 03-06)</option>
            <option value="word_mark">علامة لفظية مسماة (Word Mark)</option>
            <option value="design_model">نموذج صناعي وواجهة (الأمر 03-05)</option>
          </select>
        </div>
      </form>

      {/* Nice Classification Selector */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
          <Scale className="w-4 h-4 text-emerald-700" />
          <span>فئات التصنيف الدولي (تصنيف نيس) المشمولة بالحماية:</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(inapi?.allNiceClassesAvailable || []).map((cls) => {
            const active = selectedClasses.includes(cls.classNumber);
            return (
              <button
                key={cls.classNumber}
                type="button"
                onClick={() => toggleNiceClass(cls.classNumber)}
                className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-300 bg-emerald-50/70 text-stone-900'
                    : 'border-stone-200 bg-stone-50/50 text-stone-500 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-stone-900">{cls.titleAr}</span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold ${
                      active ? 'bg-emerald-700 text-white' : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {active ? '✓' : '+'}
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">{cls.scopeAr}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Reachability Probes & AI Screening Result */}
      {inapi && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
                <Globe className="w-4 h-4 text-emerald-700" />
                <span>نتيجة فحص الاتصال ببوابات INAPI الرسمية</span>
              </div>
              <span className="text-[11px] font-mono text-stone-500">
                التميّز: {inapi.distinctivenessScore}%
              </span>
            </div>

            {inapi.lastProbes.length === 0 ? (
              <p className="text-xs text-stone-600 leading-relaxed">
                اضغط «محاولة التكامل وفحص الأسبقية INAPI» لاختبار الاتصال الشبكي المباشر بـ{' '}
                <span className="font-mono">inapi.dz</span> و{' '}
                <span className="font-mono">e-services.inapi.org</span> وتوليد التقرير الفوري.
              </p>
            ) : (
              <div className="space-y-2">
                {inapi.lastProbes.map((probe) => (
                  <div
                    key={probe.url}
                    className="p-2.5 rounded-lg bg-white border border-stone-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900 flex items-center gap-1.5">
                        {probe.reachable ? (
                          <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        )}
                        <span>{probe.labelAr}</span>
                      </span>
                      <span className="font-mono text-[11px] text-stone-600 shrink-0">
                        {probe.httpStatus ? `HTTP ${probe.httpStatus}` : 'مهلة/محصور'} · {probe.latencyMs}ms
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600">{probe.noteAr}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                <Sparkles className="w-4 h-4 text-emerald-700" />
                <span>تقييم الأسبقية والصلاحية القانونية (الأمر 03-06)</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-800">{inapi.aiEngineUsed}</span>
            </div>
            <p className="text-xs text-emerald-950 leading-relaxed">{inapi.lastScreeningVerdictAr}</p>
            <div className="pt-2 border-t border-emerald-200/70 flex items-center gap-1.5 text-[11px] text-emerald-800">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{inapi.law1807PrivacyNoticeAr}</span>
            </div>
          </div>
        </div>
      )}

      {/* Official Submission Steps & Honest Portal Note */}
      {inapi && (
        <div className="space-y-3 pt-2 border-t border-stone-100">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-stone-900 flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-emerald-700" />
              <span>مسار الإيداع الرسمي المعتمد لدى INAPI والوكالات البنكية CNEP:</span>
            </span>
            <span className="text-[11px] text-stone-500">
              المقرات: {inapi.officialPortals.regionalOffices.join(' · ')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {inapi.submissionsChecklist.map((st) => (
              <div
                key={st.id}
                className="p-3 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-stone-900">
                    {st.step}. {st.titleAr}
                  </span>
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      st.status === 'ready_for_applicant' ? 'text-emerald-600' : 'text-stone-400'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-stone-600 leading-relaxed">{st.detailAr}</p>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-start gap-2 text-[11px] text-stone-600">
            <ShieldCheck className="w-4 h-4 text-stone-700 shrink-0 mt-0.5" />
            <span>
              {inapi.transparencyHonestyNoteAr} · {inapi.officialPortals.cnepPaymentNoteAr}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
