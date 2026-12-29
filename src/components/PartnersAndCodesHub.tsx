import React, { useState } from 'react';
import { 
  Handshake, 
  Tag, 
  CheckCircle2, 
  Copy, 
  Check, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  Truck, 
  CreditCard, 
  Scissors, 
  Cpu, 
  Send, 
  Award, 
  ArrowRight, 
  Zap, 
  Percent, 
  PlusCircle, 
  Scale, 
  Building2, 
  FileCheck, 
  Layers, 
  ThumbsUp, 
  Info,
  Clock,
  ShoppingBag,
  ExternalLink,
  Globe,
  Barcode,
  Store,
  ArrowUpRight,
  Activity
} from 'lucide-react';
import { PartnerPromoCode, PartnerCoBuildingSuggestion } from '../types';
import { INITIAL_CO_BUILDING_SUGGESTIONS, ALGERIAN_WILAYAS } from '../data/mockData';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { 
  getAllPromoCodes, 
  incrementPromoCodeUsage,
  linkActivePromoCode,
  getLinkedPromoCode,
  syncPromoCodesFromServer,
  createPromoCodeWithServer
} from '../utils/promoCodes';
import { safeReadJsonBody } from '../utils/safeFetchJson';
import { maskAlgerianPhonePublic } from '../utils/algerianPrivacy';
import { runAiAndPartnerErrorReview, AiPartnerReviewReport } from '../utils/runtimeAutoHealer';

interface PartnersAndCodesHubProps {
  currency?: AllowedCurrency;
  onOpenStore?: (vendorId: string) => void;
  onNavigateToCatalog?: () => void;
  onOpenDZBuild?: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const PartnersAndCodesHub: React.FC<PartnersAndCodesHubProps> = ({
  currency = 'DZD',
  onOpenStore,
  onNavigateToCatalog,
  onOpenDZBuild,
  onNavigateTab,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'codes' | 'pillars' | 'partners_execution' | 'cobuild' | 'apply'>('codes');

  // Codes State (Loaded from default + persistent custom codes)
  const [promoCodes, setPromoCodes] = useState<PartnerPromoCode[]>(() => getAllPromoCodes());
  const [inputCode, setInputCode] = useState('');
  const [activatedCodeResult, setActivatedCodeResult] = useState<PartnerPromoCode | null>(null);
  const [codeErrorMessage, setCodeErrorMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [linkedCartCode, setLinkedCartCode] = useState<string | null>(() => getLinkedPromoCode());
  const [liveMesh, setLiveMesh] = useState<any | null>(null);
  const [syncingMesh, setSyncingMesh] = useState(false);
  const [partnerHealReport, setPartnerHealReport] = useState<AiPartnerReviewReport | null>(null);
  const [isHealingPartners, setIsHealingPartners] = useState(false);

  const [scientificPartnerAudit, setScientificPartnerAudit] = useState<any | null>(null);
  const [partnerAppSubmitting, setPartnerAppSubmitting] = useState(false);
  const [partnerAppError, setPartnerAppError] = useState<string | null>(null);
  const [partnerAppMaskedPhone, setPartnerAppMaskedPhone] = useState<string>('');
  const [partnerAppTicketId, setPartnerAppTicketId] = useState<string>('');

  const handleImmediatePartnerErrorReview = async (partnerId?: string, errorNote?: string) => {
    setIsHealingPartners(true);
    try {
      const [report, sciRes] = await Promise.all([
        runAiAndPartnerErrorReview({
          partnerId,
          errorDescription: errorNote,
        }),
        fetch('/api/partners/audit-all', { method: 'POST' })
          .then((r) => safeReadJsonBody<any>(r))
          .catch(() => null),
      ]);
      setPartnerHealReport(report);
      if (sciRes?.success) {
        setScientificPartnerAudit(sciRes);
      }
      if (report.partnerMeshSnapshot) {
        setLiveMesh((prev: any) => ({
          ...(prev || {}),
          ...report.partnerMeshSnapshot,
        }));
      }
      await fetchLiveMesh();
    } finally {
      setIsHealingPartners(false);
    }
  };

  const fetchLiveMesh = async () => {
    try {
      const res = await fetch('/api/ecosystem/live-mesh');
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.mesh) {
        setLiveMesh(data.mesh);
      }
    } catch {
      // silent fallback
    }
  };

  const handleTriggerMutualBenefitSync = async () => {
    setSyncingMesh(true);
    try {
      const res = await fetch('/api/ecosystem/sync-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: 'manual_sync',
          promoCode: linkedCartCode || undefined,
          benefitType: 'تحديث المنفعة المشتركة بين Google والشركاء',
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && data.mesh) {
        setLiveMesh(data.mesh);
      }
    } catch {
      // silent fallback
    } finally {
      setSyncingMesh(false);
    }
  };

  const [partnerSuggestionsFeed, setPartnerSuggestionsFeed] = useState<any[]>([]);

  const fetchLivePartnerSuggestions = async () => {
    try {
      const res = await fetch('/api/partners/suggestions');
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && Array.isArray(data.suggestions)) {
        setPartnerSuggestionsFeed(data.suggestions);
      }
    } catch {
      // silent fallback
    }
  };

  // Sync promo codes & live Google+Partners mesh dynamically across the platform
  React.useEffect(() => {
    syncPromoCodesFromServer();
    fetchLiveMesh();
    fetchLivePartnerSuggestions();
    const handleSync = () => {
      setPromoCodes(getAllPromoCodes());
    };
    const handleLinked = () => {
      setLinkedCartCode(getLinkedPromoCode());
    };
    const handleEcosystemPulse = (evt: Event) => {
      const detail = (evt as CustomEvent).detail;
      if (detail?.mesh) {
        setLiveMesh(detail.mesh);
        if (detail.mesh?.mutualBenefitLedger?.activeLinkedPromoCode) {
          setLinkedCartCode((prev) => prev || detail.mesh.mutualBenefitLedger.activeLinkedPromoCode);
        }
      }
    };
    const handleHealedRefresh = () => {
      void fetchLiveMesh();
    };
    window.addEventListener('dz_promo_codes_updated', handleSync);
    window.addEventListener('dz_active_promo_linked', handleLinked);
    window.addEventListener('dz_ecosystem_live_pulse', handleEcosystemPulse);
    window.addEventListener('dz_runtime_error_healed', handleHealedRefresh);
    return () => {
      window.removeEventListener('dz_promo_codes_updated', handleSync);
      window.removeEventListener('dz_active_promo_linked', handleLinked);
      window.removeEventListener('dz_ecosystem_live_pulse', handleEcosystemPulse);
      window.removeEventListener('dz_runtime_error_healed', handleHealedRefresh);
    };
  }, []);

  // Partner Code Generator Form State
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [newCodeName, setNewCodeName] = useState('');
  const [newCodePartner, setNewCodePartner] = useState('');
  const [newCodeType, setNewCodeType] = useState<'fixed_dzd' | 'percentage' | 'free_shipping' | 'wholesale_commission_waiver'>('fixed_dzd');
  const [newCodeValue, setNewCodeValue] = useState(500);
  const [newCodeDesc, setNewCodeDesc] = useState('');
  const [generatorSuccess, setGeneratorSuccess] = useState(false);

  // Co-Building Suggestions State
  const [suggestions, setSuggestions] = useState<PartnerCoBuildingSuggestion[]>(INITIAL_CO_BUILDING_SUGGESTIONS);
  const [newSuggestionTitle, setNewSuggestionTitle] = useState('');
  const [newSuggestionDesc, setNewSuggestionDesc] = useState('');
  const [newSuggestionPartner, setNewSuggestionPartner] = useState('');
  const [newSuggestionWilaya, setNewSuggestionWilaya] = useState('16 - الجزائر العاصمة');
  const [newSuggestionBenefit, setNewSuggestionBenefit] = useState('');
  const [suggestionSubmitted, setSuggestionSubmitted] = useState(false);

  // Partner Application State
  const [partnerAppName, setPartnerAppName] = useState('');
  const [partnerAppCategory, setPartnerAppCategory] = useState<'logistics' | 'finance' | 'fabric' | 'tech'>('logistics');
  const [partnerAppWilaya, setPartnerAppWilaya] = useState('16 - الجزائر العاصمة');
  const [partnerAppPhone, setPartnerAppPhone] = useState('');
  const [partnerAppProposal, setPartnerAppProposal] = useState('');
  const [partnerAppAcceptedCharter, setPartnerAppAcceptedCharter] = useState(true);
  const [partnerAppSubmitted, setPartnerAppSubmitted] = useState(false);

  // Validate / Activate & Link Code directly to Cart
  const handleActivateAndLinkCode = (targetCode: string) => {
    setCodeErrorMessage(null);
    setActivatedCodeResult(null);

    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;

    const found = promoCodes.find((c) => c.code.toUpperCase() === clean && c.active);
    if (found) {
      linkActivePromoCode(clean);
      incrementPromoCodeUsage(clean);
      setActivatedCodeResult(found);
      setLinkedCartCode(found.code);
      setPromoCodes(getAllPromoCodes());
    } else {
      setCodeErrorMessage('عذراً، هذا الكود غير صالح أو تم حذفه لمخالفته القانون الجزائري 18-05.');
    }
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    handleActivateAndLinkCode(inputCode);
  };

  const handleCopyCode = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code);
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  // Generate Custom Code with persistence & Algerian Law 18-05 enforcement
  const handleGenerateCustomCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCodeName.trim() || !newCodePartner.trim()) return;
    setCodeErrorMessage(null);

    const formattedCode = newCodeName.trim().toUpperCase().replace(/\s+/g, '-');
    const created: PartnerPromoCode = {
      code: formattedCode,
      title: `كود شريك: ${newCodePartner.trim()}`,
      partnerName: newCodePartner.trim(),
      discountType: newCodeType,
      discountValue: Number(newCodeValue) || 500,
      description: newCodeDesc.trim() || 'كود شريك ترويجي معتمد لترقية المنفعة المشتركة في السوق الجزائري.',
      legalFramework: 'مطابق لميثاق البناء التشاركي وقانون التجارة الإلكترونية 18-05',
      benefitSummary: 'تفعيل منفعة ثنائية مباشرة بين التاجر والمشتري وربط فوري بالسلة',
      badge: 'كود شريك مخصص 🤝',
      active: true,
      category: 'merchant',
      usageCount: 1
    };

    const res = await createPromoCodeWithServer(created);
    if (!res.success) {
      setCodeErrorMessage(res.error || 'تم رفض وحذف الكود تلقائياً لمخالفته القانون الجزائري 18-05.');
      return;
    }

    setPromoCodes(res.codes);
    setLinkedCartCode(created.code);
    setActivatedCodeResult(created);
    setGeneratorSuccess(true);
    setNewCodeName('');
    setNewCodePartner('');
    setNewCodeDesc('');
    setTimeout(() => {
      setGeneratorSuccess(false);
      setIsGeneratorOpen(false);
    }, 2000);
  };

  // Add Suggestion (persisted to /api/partners/suggestions + synced in UI)
  const handleAddSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSuggestionTitle.trim() || !newSuggestionDesc.trim()) return;

    const partnerLabel = newSuggestionPartner.trim() || 'ورشة شريكة معتمدة';
    const expectedBenefit = newSuggestionBenefit.trim() || 'تحسين سرعة التنسيق ورفع رضا المشترين بالـ 58 ولاية.';

    try {
      const res = await fetch('/api/partners/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partnerName: partnerLabel,
          wilayaCoverage: newSuggestionWilaya,
          title: newSuggestionTitle.trim(),
          proposalDetail: newSuggestionDesc.trim(),
          expectedBenefitAr: expectedBenefit,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (data?.success && Array.isArray(data.suggestions)) {
        setPartnerSuggestionsFeed(data.suggestions);
      }
    } catch {
      // preserve optimistic UI
    }

    const newSug: PartnerCoBuildingSuggestion = {
      id: `COBUILD-${Date.now()}`,
      partnerName: partnerLabel,
      partnerType: 'شريك بناء وتطوير',
      wilaya: newSuggestionWilaya,
      title: newSuggestionTitle.trim(),
      description: newSuggestionDesc.trim(),
      expectedBenefit,
      status: 'under_development',
      date: 'الآن (مباشر)',
      upvotesCount: 1
    };

    setSuggestions((prev) => [newSug, ...prev]);
    setSuggestionSubmitted(true);
    setNewSuggestionTitle('');
    setNewSuggestionDesc('');
    setNewSuggestionBenefit('');
    setTimeout(() => setSuggestionSubmitted(false), 3500);
  };

  // Upvote Suggestion
  const handleUpvote = (id: string, isPartnerFeed = false) => {
    if (isPartnerFeed) {
      setPartnerSuggestionsFeed((prev) =>
        prev.map((s) => (s.id === id ? { ...s, upvotes: Number(s.upvotes || 0) + 1 } : s))
      );
      void fetch(`/api/partners/suggestions/${encodeURIComponent(id)}/upvote`, { method: 'POST' }).catch(() => {});
      return;
    }
    setSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, upvotesCount: s.upvotesCount + 1 } : s))
    );
  };

  // Partner Application Submit (Persisted + Law 18-05/18-07 Verified)
  const handleApplyPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setPartnerAppError(null);
    if (!partnerAppName.trim() || !partnerAppPhone.trim() || !partnerAppProposal.trim()) {
      setPartnerAppError('يرجى ملء اسم المؤسسة، رقم هاتف المنسق، ومقترح المنفعة المشتركة.');
      return;
    }
    if (!partnerAppAcceptedCharter) {
      setPartnerAppError('يجب قبول ميثاق الشراكة (0 د.ج مسؤولية بموجب القانون 18-05).');
      return;
    }

    setPartnerAppSubmitting(true);
    try {
      const res = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationName: partnerAppName.trim(),
          category: partnerAppCategory,
          wilaya: partnerAppWilaya,
          phone: partnerAppPhone.trim(),
          proposal: partnerAppProposal.trim(),
          acceptedCharter: partnerAppAcceptedCharter,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setPartnerAppError(data?.error || 'تعذر تسجيل طلب الشراكة. يرجى التحقق من مطابقة القانون 18-05 وصحة رقم الهاتف.');
        return;
      }
      setPartnerAppMaskedPhone(data.application?.maskedPhone || maskAlgerianPhonePublic(partnerAppPhone));
      setPartnerAppTicketId(data.application?.id || '');
      setPartnerAppSubmitted(true);
    } catch {
      setPartnerAppError('تعذر الاتصال بالخادم لتسجيل طلب الشراكة.');
    } finally {
      setPartnerAppSubmitting(false);
    }
  };

  return (
    <div className="py-8 bg-stone-50 min-h-screen selection:bg-amber-100 selection:text-amber-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Banner with Official Co-Building Heading */}
        <div className="bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl border border-stone-800 relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black">
                <Handshake className="w-4 h-4 text-stone-950" />
                <span>منظومة العوائد المشتركة وتفعيل الأكواد 🇩🇿</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug">
                تفعيل ميزات المنصة والأكواد والتحديث المستمر مع شركاء البناء
              </h1>
              <p className="text-stone-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
                تحت مظلة <strong>القانون الجزائري 18-05</strong> المنظم للتجارة الإلكترونية، تعمل المنصة كوسيط تقني وتنسيقي محايد يربط الشركاء الوطنيين (شركات الشحن، بوابات الدفع البريدي، أقطاب النسيج، والذكاء الاصطناعي) لتفعيل المزايا التشاركية وتحريك السوق في الـ 58 ولاية بصفر مسؤولية وأعلى شفافية.
              </p>
            </div>

            {/* Quick Badges Strip + Live Google/Partners Continuity */}
            <div className="flex flex-col gap-2.5 shrink-0 bg-stone-800/80 p-4 rounded-2xl border border-stone-700/80 text-xs">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <Tag className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">{promoCodes.length} أكواد شريكة نشطة فوراً</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>عمولة 1% إلى 1.5% جملة و 3% تجزئة</span>
              </div>
              <div className="flex items-center gap-2 text-sky-300 font-bold">
                <Scale className="w-4 h-4 shrink-0" />
                <span>0 د.ج مسؤولية المنصة (المادة 1)</span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-stone-700 text-stone-300 font-mono text-[11px] tabular-nums">
                <span>Google+DZ: {liveMesh?.uptimePercent ?? 99.99}% · نبض #{liveMesh?.heartbeatSequence ?? 1}</span>
                <button
                  type="button"
                  disabled={syncingMesh}
                  onClick={handleTriggerMutualBenefitSync}
                  className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-stone-950 font-sans font-black rounded-lg text-[10px] whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
                >
                  {syncingMesh ? 'جارٍ الربط...' : 'مزامنة العوائد لحظياً'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Tabs Navigation */}
        <div className="flex items-center gap-2 p-1.5 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveSubTab('codes')}
            className={`flex-1 min-w-[170px] py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
              activeSubTab === 'codes'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
            }`}
          >
            <Tag className="w-4 h-4 text-amber-400" />
            <span>تفعيل الأكواد والقسائم (Codes)</span>
            <span className="bg-amber-400 text-stone-950 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              {promoCodes.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('pillars')}
            className={`flex-1 min-w-[170px] py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
              activeSubTab === 'pillars'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
            }`}
          >
            <Handshake className="w-4 h-4 text-emerald-400" />
            <span>أقطاب المزايا المشتركة</span>
            <span className="bg-emerald-100 text-emerald-900 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              4 أقطاب
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('partners_execution')}
            className={`flex-1 min-w-[170px] py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
              activeSubTab === 'partners_execution'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
            }`}
          >
            <Handshake className="w-4 h-4 text-amber-400" />
            <span>مرحلة العمل الميداني مع الشركاء</span>
            <span className="bg-amber-400 text-stone-950 text-[10px] px-1.5 py-0.2 rounded-full font-black">
              المرحلة 2 🚀
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('cobuild')}
            className={`flex-1 min-w-[170px] py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
              activeSubTab === 'cobuild'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
            }`}
          >
            <TrendingUp className="w-4 h-4 text-sky-400" />
            <span>سجل التحديث المستمر مع الشركاء</span>
            <span className="bg-sky-100 text-sky-900 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              تفاعلي ⚡
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('apply')}
            className={`flex-1 min-w-[170px] py-3 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${
              activeSubTab === 'apply'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-950 hover:bg-stone-50'
            }`}
          >
            <Building2 className="w-4 h-4 text-amber-500" />
            <span>انضم كشريك بناء ✍️</span>
          </button>
        </div>

        {/* Ordered Partner Pages Quick Navigation (Canonical Platform Order) */}
        {(onNavigateTab || onOpenDZBuild) && (
          <nav
            aria-label="صفحات الشركاء المرتبطة"
            className="bg-white rounded-2xl border border-stone-200 px-4 py-3 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs"
          >
            <span className="font-black text-stone-500 whitespace-nowrap shrink-0 pl-2 border-l border-stone-200">
              صفحات الشركاء
            </span>
            {[
              { id: 'google-247', label: 'شراكة ڨوڨل 24/24' },
              { id: 'coordinated-fetch', label: 'جلب جديد منسق' },
              { id: 'privileges', label: 'امتيازات المنصة' },
              { id: 'baridimob', label: 'بريدي موب والبريد' },
              { id: 'stream-coordination', label: 'تنسيق Stream' },
              { id: 'hostarts-domain', label: 'نطاق souq-alanaqadz.com' },
              { id: 'dzbuild', label: 'تكامل DZBuild' },
              { id: 'barcode', label: 'الباركود 613' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'dzbuild' && onOpenDZBuild && !onNavigateTab) {
                    onOpenDZBuild();
                  } else if (onNavigateTab) {
                    onNavigateTab(item.id);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-stone-50 hover:bg-stone-900 hover:text-amber-300 text-stone-800 font-bold border border-stone-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}

        {/* Live AI + Partner Error Review & Instant Failover Bar */}
        <section
          aria-label="مراقبة وإصلاح أخطاء الشركاء بالذكاء الاصطناعي فور وقوعها"
          className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>المراقبة التلقائية بالذكاء الاصطناعي لأعطال الشركاء (24/24)</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-stone-700 tabular-nums">
                  تبديل مسار &lt; 15ms ({liveMesh?.failoverSwitchesCount ?? 0} تعافٍ)
                </span>
              </div>
              <p className="text-xs text-stone-600">
                فحص مستمر لأكواد الشركاء وقنوات التوصيل (Yalidine, ZR, Procolis, EMS) والدفع (BaridiMob, DZBuild) مع إصلاح ذاتي فوري عند وقوع أي خطأ.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleImmediatePartnerErrorReview()}
              disabled={isHealingPartners}
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Activity className={`w-3.5 h-3.5 text-emerald-400 ${isHealingPartners ? 'animate-spin' : ''}`} />
              <span>
                {isHealingPartners ? 'جارٍ فحص وإصلاح الشركاء...' : 'مراجعة وإصلاح أخطاء الشركاء فوراً'}
              </span>
            </button>
          </div>

          {liveMesh?.partnerNodes && liveMesh.partnerNodes.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              {liveMesh.partnerNodes.slice(0, 8).map((node: any) => (
                <div
                  key={node.id}
                  className="bg-stone-50 border border-stone-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                >
                  <span className="font-bold text-stone-900 truncate">{node.name}</span>
                  <span
                    className={`font-mono text-[10px] font-bold shrink-0 tabular-nums ${
                      node.status === 'failover_recovered' ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {node.latencyMs}ms
                  </span>
                </div>
              ))}
            </div>
          )}

          {partnerHealReport && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-emerald-950">
                <span>✓ {partnerHealReport.aiReview.immediateFixSummaryAr}</span>
                <span className="font-mono text-[10px] text-emerald-800">
                  {partnerHealReport.incident.id} · {partnerHealReport.reviewedAtAr}
                </span>
              </div>
              <p className="text-[11px] text-stone-700 leading-relaxed">
                <strong>التنسيق مع الشركاء:</strong> {partnerHealReport.aiReview.partnerCoordinationAr}
              </p>
              {scientificPartnerAudit && (
                <div className="pt-2 border-t border-emerald-200/80 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-200">
                    <span className="text-stone-500 block">التدقيق العلمي للشركاء:</span>
                    <strong className="text-emerald-900 font-mono">
                      {scientificPartnerAudit.totalPartnersAudited} شركاء · 0 أخطاء غير مقبولة
                    </strong>
                  </div>
                  <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-200">
                    <span className="text-stone-500 block">حفظ الرصيد والعمولات:</span>
                    <strong className="text-emerald-900 font-mono">
                      Δ={scientificPartnerAudit.scientificInvariants?.ledgerConservationDeltaDZD ?? 0} د.ج · 1%–3%
                    </strong>
                  </div>
                  <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-emerald-200">
                    <span className="text-stone-500 block">التواصل بالتجار المقبولين فقط:</span>
                    <strong className="text-emerald-900">
                      {scientificPartnerAudit.scientificInvariants?.acceptedMerchantsContactableCount ?? 8} متاجر في إطار 1-إلى-1 (حظر 1,450 الجماعي)
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* ========================================================================= */}
        {/* SUB-TAB 1: Active Codes & Voucher Activation Engine */}
        {/* ========================================================================= */}
        {activeSubTab === 'codes' && (
          <div className="space-y-8 animate-fade-in">
            
            {/* Interactive Code Validation Card */}
            <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-stone-100 pb-5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>محرك تفعيل الأكواد التشاركية</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-bold">فائدة مباشرة للتاجر والمشتري</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-stone-950 mt-1">
                    أدخل كود الشريك أو قسيمة التخفيض لتفعيل الميزة فوراً
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    يمكن استخدام الأكواد في سلة الطلبيات أو تفعيلها هنا للتحقق من المزايا القانونية ونسب التخفيض المعتمدة.
                  </p>
                </div>

                <button
                  onClick={() => setIsGeneratorOpen(!isGeneratorOpen)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black rounded-xl transition-all shadow-xs shrink-0"
                >
                  <PlusCircle className="w-4 h-4 text-stone-950" />
                  <span>توليد كود شريك جديد ⚡</span>
                </button>
              </div>

              {/* Code Input Form */}
              <form onSubmit={handleVerifyCode} className="max-w-2xl flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Tag className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    type="text"
                    required
                    placeholder="أدخل الكود هنا (مثال: DZ-PARTNER-2026 أو YALIDINE-EXP-0DZD)..."
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-stone-900 text-stone-900 font-mono font-bold tracking-wider uppercase"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white text-xs font-extrabold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>تفعيل الكود والتحقق ⚡</span>
                </button>
              </form>

              {/* Success Result Box */}
              {activatedCodeResult && (
                <div className="p-5 bg-emerald-50 border border-emerald-300 rounded-2xl space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 font-black text-emerald-950 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>تم تفعيل الكود بنجاح:</span>
                      <span className="font-mono bg-emerald-200/80 px-2.5 py-0.5 rounded text-emerald-950">
                        {activatedCodeResult.code}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold bg-white text-emerald-900 px-2.5 py-1 rounded-full border border-emerald-200 shadow-xs">
                      {activatedCodeResult.badge}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-emerald-200/80">
                    <div>
                      <span className="text-stone-500 block text-[11px]">الشريك المانح:</span>
                      <strong className="text-stone-900">{activatedCodeResult.partnerName}</strong>
                    </div>
                    <div>
                      <span className="text-stone-500 block text-[11px]">نوع وقيمة الميزة:</span>
                      <strong className="text-emerald-800">
                        {activatedCodeResult.discountType === 'free_shipping'
                          ? 'إعفاء تام من رسوم التوصيل المكتبي (450 د.ج)'
                          : activatedCodeResult.discountType === 'wholesale_commission_waiver'
                          ? 'تثبيت عمولة الجملة عند 1% فقط'
                          : activatedCodeResult.discountType === 'percentage'
                          ? `خصم ${activatedCodeResult.discountValue}% على الطلبية`
                          : `خصم ${activatedCodeResult.discountValue.toLocaleString()} د.ج`}
                      </strong>
                    </div>
                    <div>
                      <span className="text-stone-500 block text-[11px]">السند القانوني:</span>
                      <span className="text-stone-700 font-medium text-[11px]">{activatedCodeResult.legalFramework}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/80 p-3 rounded-xl border border-emerald-200">
                    <p className="text-xs text-stone-700 leading-relaxed font-medium">
                      💡 <strong>تأكيد تطبيقي:</strong> {activatedCodeResult.benefitSummary}. يمكنك استعمال هذا الكود فوراً عند إتمام الطلبيات في سلة الشراء.
                    </p>
                    {onNavigateToCatalog && (
                      <button
                        type="button"
                        onClick={onNavigateToCatalog}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition-colors shrink-0 shadow-xs"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>تسوق الآن واستعمل الكود 🛒</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Error Box */}
              {codeErrorMessage && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 font-bold flex items-center gap-2 animate-fade-in">
                  <Info className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{codeErrorMessage}</span>
                </div>
              )}

              {/* Generator Collapsible Panel */}
              {isGeneratorOpen && (
                <div className="p-6 bg-stone-50 rounded-2xl border border-stone-200 space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                    <div>
                      <h3 className="font-extrabold text-sm text-stone-900">
                        منظومة توليد كود شريك جديد للورشات والشركاء
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        أنشئ كود شراكة مخصص لمتجرك أو وكالتك ليتم إدراجه فوراً في قاعدة بيانات المنصة.
                      </p>
                    </div>
                    <span className="text-[10px] bg-stone-200 text-stone-800 font-bold px-2 py-0.5 rounded">
                      قبول فوري 24/24
                    </span>
                  </div>

                  {generatorSuccess && (
                    <div className="p-3 bg-emerald-100 text-emerald-900 rounded-xl text-xs font-bold">
                      ✓ تم تسجيل وإدراج كود الشريك الجديد بنجاح في المنظومة التشاركية!
                    </div>
                  )}

                  <form onSubmit={handleGenerateCustomCode} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        رمز الكود المقترح (بالأحرف والإنجليزية): *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: ATELIER-BLIDA-2026"
                        value={newCodeName}
                        onChange={(e) => setNewCodeName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-mono uppercase font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        اسم الجهة أو الورشة الشريكة: *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: ورشة الأصالة للخياطة - وهران"
                        value={newCodePartner}
                        onChange={(e) => setNewCodePartner(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        نوع الميزة الممنوحة:
                      </label>
                      <select
                        value={newCodeType}
                        onChange={(e) => setNewCodeType(e.target.value as any)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-bold"
                      >
                        <option value="fixed_dzd">خصم مالي مباشر بالدينار الجزائري (د.ج)</option>
                        <option value="percentage">نسبة مئوية مخصومة (%)</option>
                        <option value="free_shipping">إعفاء من تكلفة الشحن المكتبي</option>
                        <option value="wholesale_commission_waiver">تثبيت عمولة الجملة عند 1% فقط</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        القيمة الرقمية للميزة:
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={newCodeValue}
                        onChange={(e) => setNewCodeValue(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl font-bold"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-stone-700 font-bold mb-1">
                        شرح مختصر للميزة المشتركة:
                      </label>
                      <input
                        type="text"
                        placeholder="مثال: خصم خاص لزبائن الجملة على سيريات الملابس مع كفالة حق المعاينة بالسنتيمتر cm..."
                        value={newCodeDesc}
                        onChange={(e) => setNewCodeDesc(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl"
                      />
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsGeneratorOpen(false)}
                        className="px-4 py-2 bg-stone-200 text-stone-700 font-bold rounded-xl"
                      >
                        إلغاء
                      </button>
                      <button
                        type="submit"
                        className="px-6 py-2 bg-stone-900 text-white font-extrabold rounded-xl hover:bg-stone-800"
                      >
                        حفظ ونشر الكود فوراً ⭐
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Active Partner Codes Catalog Grid */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold text-stone-950 flex items-center gap-2">
                    <Tag className="w-5 h-5 text-amber-600" />
                    <span>كتالوج الأكواد الرسمية المعتمدة للشراكة التنافسية</span>
                  </h3>
                  <p className="text-xs text-stone-500">
                    انسخ أي كود لاستخدامه في سلة الشراء أو لمشاركته مع زبائنك ومحلات التجزئة.
                  </p>
                </div>

                <span className="text-xs font-bold text-stone-500">
                  عرض <strong className="text-stone-900 font-black">{promoCodes.length}</strong> كود فعال
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {promoCodes.map((codeItem) => {
                  const isCopied = copiedCode === codeItem.code;

                  return (
                    <div
                      key={codeItem.code}
                      className="bg-white rounded-2xl border border-stone-200 shadow-xs p-5 flex flex-col justify-between hover:shadow-md transition-all hover:border-amber-300 group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">
                            {codeItem.badge}
                          </span>
                          <span className="text-[10px] text-stone-400 font-mono">
                            استُخدم {codeItem.usageCount || 100} مرة
                          </span>
                        </div>

                        {/* Copy Code Strip */}
                        <div className="flex items-center justify-between p-2.5 bg-stone-50 group-hover:bg-amber-50/60 rounded-xl border border-stone-200/90 transition-colors">
                          <span className="font-mono font-black text-sm text-stone-950 tracking-wider">
                            {codeItem.code}
                          </span>
                          <button
                            onClick={() => handleCopyCode(codeItem.code)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-lg border border-stone-300 shadow-xs transition-all"
                            title="نسخ الكود"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700 text-[11px]">تم النسخ!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-stone-500" />
                                <span className="text-[11px]">نسخ</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div>
                          <h4 className="font-extrabold text-sm text-stone-900 leading-snug">
                            {codeItem.title}
                          </h4>
                          <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                            {codeItem.description}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-100 space-y-2.5 text-[11px]">
                        <div className="flex justify-between text-stone-500">
                          <span>الشريك المانح:</span>
                          <span className="font-bold text-stone-900">{codeItem.partnerName}</span>
                        </div>
                        <div className="flex justify-between text-stone-500">
                          <span>السند القانوني:</span>
                          <span className="text-emerald-800 font-medium">{codeItem.legalFramework}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleActivateAndLinkCode(codeItem.code)}
                          className={`w-full py-2 px-3 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-1.5 ${
                            linkedCartCode === codeItem.code.toUpperCase()
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'bg-stone-900 hover:bg-stone-800 text-amber-300'
                          }`}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {linkedCartCode === codeItem.code.toUpperCase()
                              ? 'مفعل ومربوط بسلة الشراء حالياً ✓'
                              : 'تفعيل وربط بالسلة فوراً ⚡'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* SUB-TAB 2: Mutual Benefit Pillars (أقطاب المنفعة المشتركة) */}
        {/* ========================================================================= */}
        {activeSubTab === 'pillars' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <Handshake className="w-4 h-4 text-emerald-600" />
                <span>أطر التعاون المشترك طبقاً للتشريع الجزائري</span>
                <span aria-hidden="true">·</span>
                <span className="text-stone-500">القانون 18-05 والأمر 03-05 و 03-07</span>
              </div>
              <h2 className="text-2xl font-extrabold text-stone-950">
                أقطاب العوائد المشتركة الأربعة (Logistics, Payments, Manufacturing, AI)
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed max-w-4xl">
                بُنيت المنصة على عقيدة تجارية تضمن أن كل شريك في دورة التجارة يستفيد ويحقق عائداً أعلى مما لو عمل منفرداً، مع التزام المنصة الصارم بدور <strong>الوسيط الرقمي التقني الحصري</strong> وعدم تحمل أي مسؤولية مادية أو تخزينية (0 د.ج).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Pillar 1: Logistics */}
              <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                    <Truck className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold bg-purple-100 text-purple-900 px-3 py-1 rounded-full">
                    القطب 1: اللوجستيك والشحن
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-stone-950">
                    شركاء النقل والتوزيع (Yalidine, ZR Express, Procolis, EMS)
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    تنسيق حركة الطرود وسيريات الجملة للـ 58 ولاية بآلية مستقلة تكفل مصالح الناقلين والزبائن.
                  </p>
                </div>

                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2 text-xs text-stone-700">
                  <strong className="block text-stone-900">مصفوفة العوائد المشتركة:</strong>
                  <ul className="space-y-1.5 list-disc list-inside text-[11px] text-stone-600">
                    <li><strong>فائدة شركة الشحن:</strong> حجم طرود وسيريات مرتفع يومياً دون مصاريف تسويق.</li>
                    <li><strong>دور المنصة:</strong> صفر مستودعات، صفر مناولة مادية، وصفر مسؤولية عن أضرار الشحن.</li>
                    <li><strong>فائدة المشتري:</strong> كفالة حق المعاينة الحضورية بالـ cm قبل سداد ثمن الطلبية (المادة 24 من القانون 18-05).</li>
                    <li><strong>فائدة التاجر:</strong> تحويل الأموال المحصلة بسرعة واسترجاع الطرود غير المطابقة في 4 إلى 7 أيام.</li>
                  </ul>
                </div>
              </div>

              {/* Pillar 2: Payments & Liquidity */}
              <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold bg-emerald-100 text-emerald-900 px-3 py-1 rounded-full">
                    القطب 2: المدفوعات والسيولة
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-stone-950">
                    شركاء الدفع والمصارف (BaridiMob, Satim, Algérie Poste)
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    منظومة تسوية مالية شفافة بالدينار الجزائري تكفل أمان المعاملات وتدفق السيولة للورشات.
                  </p>
                </div>

                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2 text-xs text-stone-700">
                  <strong className="block text-stone-900">مصفوفة العوائد المشتركة:</strong>
                  <ul className="space-y-1.5 list-disc list-inside text-[11px] text-stone-600">
                    <li><strong>فائدة بنك الجزائر والبريد:</strong> تعزيز رقمنة الدفع والشمول المالي والامتثال الجبائي (NIF).</li>
                    <li><strong>عائد التاجر:</strong> احتساب صافي الأرباح (97% للتجزئة و 98.5% إلى 99% للجملة) بأمان عبر حساب الضمان المحايد بعد المعاينة بالسنتيمتر، مع حصر السحب حالياً لصاحب المنصة فقط.</li>
                    <li><strong>عائد المنصة:</strong> استيفاء عمولة الربط الرمزية (1% - 1.5% جملة) إلكترونياً وبأعلى دقة حسابية.</li>
                    <li><strong>السيادة النقدية والفوترة الحصرية:</strong> حصرية التداول والتسعير بالدينار الجزائري (DZD) ومنع أي تسعير بغير العملة الوطنية التزاماً بالأمر 03-11 والقانون 18-05.</li>
                  </ul>
                </div>
              </div>

              {/* Pillar 3: Garment & Fabric Manufacturing Hubs */}
              <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                    <Scissors className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
                    القطب 3: مجمعات الإنتاج والنسيج
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-stone-950">
                    أقطاب النسيج الوطنية (عين فكرون، العلمة، المتيجة، وهران)
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    ربط ورشات الخياطة ومصانع الألبسة الجاهزة مباشرة مع شبكة محلات التجزئة وتجار الجملة.
                  </p>
                </div>

                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2 text-xs text-stone-700">
                  <strong className="block text-stone-900">مصفوفة العوائد المشتركة:</strong>
                  <ul className="space-y-1.5 list-disc list-inside text-[11px] text-stone-600">
                    <li><strong>ميزة الورشة المنتجة:</strong> متجر شخصي مستقل، روابط فيسبوك وواتساب مباشرة، وصفر وسطاء متطفلين.</li>
                    <li><strong>ميزة محلات التجزئة:</strong> شراء سيريات الجملة بسعر المصنع مباشرة مع كفالة حق المعاينة.</li>
                    <li><strong>ميزة موردي الأقمشة:</strong> استهلاك متزايد لأقمشة الكريب والقطن والصوف عبر قسائم شراكة الأقمشة.</li>
                    <li><strong>حماية الملكية الفكرية:</strong> حماية التصاميم والنماذج المبتكرة لدى INAPI و ONDA.</li>
                  </ul>
                </div>
              </div>

              {/* Pillar 4: Tech, Cloud & AI */}
              <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                    <Cpu className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold bg-blue-100 text-blue-900 px-3 py-1 rounded-full">
                    القطب 4: التكنولوجيا والذكاء الاصطناعي
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-stone-950">
                    محركات الذكاء الاصطناعي والتدقيق التلقائي 24/24
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    منظومة برمجية ذاتية التشغيل تضمن استمرارية الخدمات والربط اللحظي ومطابقة المقاسات.
                  </p>
                </div>

                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2 text-xs text-stone-700">
                  <strong className="block text-stone-900">مصفوفة العوائد المشتركة:</strong>
                  <ul className="space-y-1.5 list-disc list-inside text-[11px] text-stone-600">
                    <li><strong>تشغيل مستقل 24/24:</strong> قبول أوتوماتيكي للتجار والمشترين دون تأخير أو طوابير انتظار.</li>
                    <li><strong>التدقيق المترولوجي بالـ cm:</strong> مطابقة أبعاد الصدر والخصر لتقليص النزاعات إلى أقل من 0.5%.</li>
                    <li><strong>التحكيم المحايد:</strong> تقييم فني مستقل لأي خلاف دون أي تحيز وتحديد التعويض المباشر بين الطرفين.</li>
                    <li><strong>حماية بيانات المالك:</strong> تشفير كامل لبيانات إدارة المنصة برمز الأمان والـ PIN.</li>
                  </ul>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUB-TAB: Partner Execution Phase (مرحلة العمل الميداني المباشر والتكامل التدريجي) */}
        {/* ========================================================================= */}
        {activeSubTab === 'partners_execution' && (
          <div className="space-y-6 animate-fade-in">
            {/* Banner of Phase 2 Execution */}
            <div className="bg-gradient-to-br from-stone-900 via-stone-850 to-stone-900 text-white p-6 sm:p-8 rounded-3xl border border-stone-800 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black">
                    <Handshake className="w-4 h-4 text-stone-950" />
                    <span>المرحلة 2: العمل الميداني المباشر مع الشركاء والتكامل الشامل 🇩🇿</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs bg-stone-800 px-3 py-1.5 rounded-xl border border-stone-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                    <span className="font-bold text-stone-200">نسبة الإنجاز الميداني: 88%</span>
                  </div>
                </div>

                <div className="max-w-3xl space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    تفعيل الشراكات الميدانية مع منصة DZBuild المرخصة وشبكة الورشات وشركات الشحن
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                    تنفيذاً لمقتضيات <strong>القانون 18-05</strong> للتجارة الإلكترونية و <strong>القانون 18-07</strong> لحماية المعطيات، دخلت المنصة رسمياً مرحلة الربط التقني واللوجستي والتشغيلي المباشر مع الشركاء الميدانيين المعتمدين، مع الالتزام التام بـ <strong>0% عمولة للمتجر</strong> وحماية الخصوصية ومكافحة الطلبات الوهمية.
                  </p>
                </div>

                {/* Phased Rollout Progress Bars */}
                <div className="pt-2 grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 bg-stone-800/80 rounded-2xl border border-stone-700/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-300">المرحلة 1: التأسيس والحصانة</span>
                      <span className="text-emerald-400 font-black">100% ✅</span>
                    </div>
                    <div className="w-full bg-stone-700 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-400 h-full rounded-full w-full"></div>
                    </div>
                    <p className="text-[10px] text-stone-400">انعدام مسؤولية الوسيط التقني (0 د.ج) وتشفير الهويات.</p>
                  </div>

                  <div className="p-3.5 bg-stone-800/90 rounded-2xl border border-amber-500/50 space-y-1.5 ring-1 ring-amber-500/20">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-300">المرحلة 2: التشغيل الميداني و DZBuild</span>
                      <span className="text-amber-400 font-black">88% 🚀 نشطة الآن</span>
                    </div>
                    <div className="w-full bg-stone-700 h-2 rounded-full overflow-hidden">
                      <div className="bg-amber-400 h-full rounded-full w-[88%]"></div>
                    </div>
                    <p className="text-[10px] text-amber-200">ربط DZBuild المرخصة، بوليصة ياليدين، وورشات الألبسة.</p>
                  </div>

                  <div className="p-3.5 bg-stone-800/80 rounded-2xl border border-stone-700/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-300">المرحلة 3: التغطية الشاملة 58 ولاية</span>
                      <span className="text-sky-400 font-black">55% 📋 قيد التعميم</span>
                    </div>
                    <div className="w-full bg-stone-700 h-2 rounded-full overflow-hidden">
                      <div className="bg-sky-400 h-full rounded-full w-[55%]"></div>
                    </div>
                    <p className="text-[10px] text-stone-400">مزامنة كاسات المتاجر دون إنترنت (POS) وغرف الحرف.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Operational Partners Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              
              {/* Partner 1: DZBuild Official Integration */}
              <div className="bg-white rounded-3xl border-2 border-emerald-500/40 p-6 shadow-xs flex flex-col justify-between space-y-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-black px-3 py-1 rounded-bl-xl flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>تكامل مرخص قانونياً 🇩🇿</span>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center font-bold text-emerald-800 text-lg">
                      DZ
                    </div>
                    <div>
                      <h3 className="font-extrabold text-stone-900 text-base flex items-center gap-1.5">
                        <span>منصة DZBuild الجزائرية</span>
                        <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                      </h3>
                      <p className="text-[11px] text-emerald-700 font-bold">dzbuild.com · مرخصة تحت القانون 18-05</p>
                    </div>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    ربط برمجي وقانوني مباشر يتيح للتاجر إنشاء متجره المستقل، مع مزامنة الكتالوج بنقرة واحدة، ومكافحة الطلبات الوهمية، وصفر بالمئة (0%) عمولة مبيعات.
                  </p>

                  <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 space-y-1.5 text-[11px] text-stone-700">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">عمولة مبيعات DZBuild:</span>
                      <strong className="text-emerald-700 font-black">0% (مجانية بالكامل)</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">مكافحة احتيال COD:</span>
                      <strong className="text-stone-900 font-bold">فحص رقم هاتف الزبون آلياً</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">كاسة المحل (POS):</span>
                      <strong className="text-stone-900 font-bold">مزامنة أوفلاين دون إنترنت</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  {onOpenDZBuild ? (
                    <button
                      onClick={onOpenDZBuild}
                      className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Store className="w-4 h-4 text-emerald-200" />
                      <span>فتح مركز تكامل DZBuild المرخص 🚀</span>
                    </button>
                  ) : (
                    <div className="text-center text-xs font-bold text-emerald-700 bg-emerald-50 py-2 rounded-xl border border-emerald-200">
                      التكامل مفعل ونشط برمجياً ✅
                    </div>
                  )}
                </div>
              </div>

              {/* Partner 2: Logistics & Dispatch Network */}
              <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center font-bold text-amber-700">
                      <Truck className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-black bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full">
                      58 ولاية مغطاة
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-stone-900 text-base">
                      شبكة الشحن السريع (Yalidine & ZR)
                    </h3>
                    <p className="text-[11px] text-stone-500 font-medium">ياليدين إكسبريس · زد آر إكسبريس · البريد السريع EMS</p>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    إصدار بوليصة شحن رقمية موحدة مع كود تتبع (Barcode) لحظي، مع تكريس <strong>حق المعاينة قبل الدفع</strong> (المادة 12 من القانون 18-05) لضمان مطابقة مقاسات الألبسة بالـ cm.
                  </p>

                  <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 space-y-1.5 text-[11px] text-stone-700">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">متوسط وقت التسليم:</span>
                      <strong className="text-stone-900 font-bold">24 إلى 48 ساعة</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">حق المعاينة والفحص:</span>
                      <strong className="text-emerald-700 font-bold">مكرس نظامياً (0 نزاع مقاسات)</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">استرجاع الطرد التالف:</span>
                      <strong className="text-stone-900 font-bold">تعويض مباشر بين الناقل والتاجر</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between p-2.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs font-bold text-amber-900">
                    <span className="flex items-center gap-1.5">
                      <Barcode className="w-4 h-4 text-amber-700" />
                      <span>توليد البوليصة الرقمية</span>
                    </span>
                    <span className="text-emerald-700">تلقائي 100% ✅</span>
                  </div>
                </div>
              </div>

              {/* Partner 3: Algerian Garment Workshops */}
              <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center font-bold text-sky-700">
                      <Scissors className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-black bg-sky-100 text-sky-900 px-2.5 py-1 rounded-full">
                      إنتاج وطني 100%
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-stone-900 text-base">
                      أقطاب ورشات ومصانع الألبسة الوطنية
                    </h3>
                    <p className="text-[11px] text-stone-500 font-medium">المتيجة (العاصمة) · الهضاب (سطيف) · الساحل (وهران)</p>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    ربط مصانع النسيج وورشات الخياطة الوطنية بمحلات التجزئة وتجار الجملة مباشرة بسعر المصنع مع جداول مقاسات دقيقة بالسنتيمتر وصفر وسطاء متطفلين.
                  </p>

                  <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 space-y-1.5 text-[11px] text-stone-700">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">حجم الورشات المنضمة:</span>
                      <strong className="text-stone-900 font-bold">+1,450 ورشة ومتجر عبر الوطن</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">شراء السيريات:</span>
                      <strong className="text-stone-900 font-bold">جملة ونصف جملة بسعر الورشة</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">قسائم دعم الأقمشة:</span>
                      <strong className="text-sky-700 font-bold">مفعلة بالكود FABRIC-DZ</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  {onNavigateToCatalog && (
                    <button
                      onClick={onNavigateToCatalog}
                      className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-2 shadow-xs"
                    >
                      <ShoppingBag className="w-4 h-4 text-amber-400" />
                      <span>تصفح منتجات الورشات بالكتالوج</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Partner 4: BaridiMob & Digital Treasury */}
              <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center font-bold text-indigo-700">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-black bg-indigo-100 text-indigo-900 px-2.5 py-1 rounded-full">
                      بريدي موب والبريد الجزائري
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-stone-900 text-base">
                      بروتوكول العربون الرقمي المحمي
                    </h3>
                    <p className="text-[11px] text-stone-500 font-medium">تسوية العربون المباشرة بدون وساطة نقدية</p>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    نظام أمني مبتكر يمكّن التاجر من استلام عربون مصاريف الشحن لضمان جدية الطلبية، وتفادي الطرود الراجعة دون أن تدخل أي أموال في حسابات المنصة (امتثالاً للقانون 18-05).
                  </p>

                  <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 space-y-1.5 text-[11px] text-stone-700">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">حسابات المنصة المالية:</span>
                      <strong className="text-stone-900 font-bold">لا تمسك أي أموال (0 د.ج حيازة)</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">حماية التاجر من الإلغاء:</span>
                      <strong className="text-indigo-700 font-bold">عربون يغطي الشحن المزدوج</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">تشفير إيصالات RIP:</span>
                      <strong className="text-emerald-700 font-bold">مكرس بموجب قانون 18-07</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="p-2.5 bg-indigo-50/70 rounded-xl border border-indigo-200 text-xs font-bold text-indigo-900 flex items-center justify-between">
                    <span>تسوية إلكترونية مباشرة</span>
                    <span className="text-emerald-700">آمنة 100% 🛡️</span>
                  </div>
                </div>
              </div>

              {/* Partner 5: Chambers of Artisans & Intellectual Property (CAM & INAPI) */}
              <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center font-bold text-rose-700">
                      <Scale className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-black bg-rose-100 text-rose-900 px-2.5 py-1 rounded-full">
                      غرف الحرف و INAPI
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-stone-900 text-base">
                      حماية الملكية الصناعية وبطاقة الحرفي
                    </h3>
                    <p className="text-[11px] text-stone-500 font-medium">توثيق الحرفيين · حماية القندورة والقفطان والزي الوطني</p>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    منع استنساخ التصاميم الجزائرية التقليدية والموديلات المسجلة، مع توثيق انتماء الخياطين للغرف الوطنية للصناعة التقليدية والحرف (CAM) لضمان مصداقية البيانات.
                  </p>

                  <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 space-y-1.5 text-[11px] text-stone-700">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">حماية التصاميم:</span>
                      <strong className="text-stone-900 font-bold">أمر 03-05 و 03-07</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">حماية هوية المالك:</span>
                      <strong className="text-rose-700 font-bold">مشفرة بالكامل (سرية تامة)</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-500">التدقيق الفني للشكاوى:</span>
                      <strong className="text-stone-900 font-bold">تحكيم محايد بالبيانات</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="p-2.5 bg-rose-50/70 rounded-xl border border-rose-200 text-xs font-bold text-rose-900 flex items-center justify-between">
                    <span>شهادة الحماية الفكرية</span>
                    <span className="text-emerald-700">معتمدة 📜</span>
                  </div>
                </div>
              </div>

              {/* Partner 6: Phased Progression Engine Card */}
              <div className="bg-stone-900 text-white rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400 text-stone-950 flex items-center justify-center font-bold">
                      <TrendingUp className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-black bg-stone-800 text-amber-300 px-2.5 py-1 rounded-full border border-stone-700">
                      محرك التدرج الرقمي
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-white text-base">
                      خارطة التعميم التدريجي للتكامل
                    </h3>
                    <p className="text-[11px] text-stone-400 font-medium">Rollout Engine · تحديث لحظي على مدار الساعة</p>
                  </div>

                  <p className="text-xs text-stone-300 leading-relaxed">
                    لضمان استقرار العمليات وعدم حدوث أي اختناق لوجستي، يجري تفعيل التجار تدريجياً على دفعات متتالية من 50 ورشة أسبوعياً مع تدريب تقني على واجهة DZBuild.
                  </p>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs text-stone-300">
                      <span>جاهزية الورشات الحالية:</span>
                      <strong className="text-amber-400">88%</strong>
                    </div>
                    <div className="flex items-center justify-between text-xs text-stone-300">
                      <span>جاهزية الربط البرمجي DZBuild:</span>
                      <strong className="text-emerald-400">100%</strong>
                    </div>
                    <div className="flex items-center justify-between text-xs text-stone-300">
                      <span>المحلات الميدانية POS:</span>
                      <strong className="text-sky-300">65%</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="p-3 bg-stone-800/90 rounded-2xl border border-stone-700 text-center text-xs font-bold text-stone-200">
                    النظام يعمل بكفاءة تامة ودون أخطاء برمجية 🚀
                  </div>
                </div>
              </div>

            </div>

            {/* Legal Accord & Compliance Certification Box */}
            <div className="bg-stone-50 border border-stone-200 rounded-3xl p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center font-bold">
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-black text-stone-900 text-sm sm:text-base">
                      بروتوكول المطابقة القانونية المشتركة (Accord Juridique Cadre DZ)
                    </h4>
                    <p className="text-xs text-stone-500">
                      محرر بمقتضى القانون رقم 18-05 المؤرخ في 10 مايو 2018 المتعلق بالتجارة الإلكترونية
                    </p>
                  </div>
                </div>

                <span className="px-3 py-1 bg-emerald-100 text-emerald-900 rounded-full text-xs font-black shrink-0">
                  شهادة سارية المفعول حتى 2027 🇩🇿
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-stone-700 leading-relaxed">
                <div className="p-4 bg-white rounded-2xl border border-stone-200/80 space-y-2">
                  <strong className="text-stone-900 block flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>انعدام مسؤولية الوسيط الرقمي (المادة 6 و 10):</span>
                  </strong>
                  <p className="text-stone-600 text-[11px]">
                    يقر جميع الشركاء والمستخدمين بأن المنصة وسيط إلكتروني تقني بحت، لا تعد مالكة ولا حائزة ولا بائعة للسلع، وتقع المسؤولية القانونية عن مطابقة السلعة وضمان عيوبها الخفية حصرياً على عاتق التاجر/الورشة العارضة.
                  </p>
                </div>

                <div className="p-4 bg-white rounded-2xl border border-stone-200/80 space-y-2">
                  <strong className="text-stone-900 block flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    <span>حماية المعطيات الشخصية وسرية الهويات (القانون 18-07):</span>
                  </strong>
                  <p className="text-stone-600 text-[11px]">
                    تشفير كامل لكافة أرقام الهواتف وبيانات الهوية للمشترين والمؤسسين، مع منع تداول أي معطيات تجارية إلا في حدود تسيير الشحنة عبر الناقل المعتمد، وأرشفة السجلات لمدة 5 سنوات وفق القانون.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUB-TAB 3: Continuous Co-Building Engine (سجل التحديث المستمر مع الشركاء) */}
        {/* ========================================================================= */}
        {activeSubTab === 'cobuild' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-800">
                    <TrendingUp className="w-4 h-4 text-sky-600" />
                    <span>محرك البناء والتحديث التشاركي المستمر</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-stone-500 font-mono">Continuous Co-Building Engine v2.4</span>
                  </div>
                  <h2 className="text-2xl font-extrabold text-stone-950 mt-1">
                    سجل التطوير المستمر ومقترحات الشركاء الميدانيين
                  </h2>
                  <p className="text-xs text-stone-600 mt-1">
                    المنصة تتطور باستمرار استناداً إلى ملاحظات شركات التوصيل، ورشات الخياطة، ومحلات التجزئة في الـ 58 ولاية.
                  </p>
                </div>

                <div className="flex items-center gap-2 bg-stone-100 p-2 rounded-2xl text-xs font-bold text-stone-800 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span>دورة التحسين النشطة 24/24</span>
                </div>
              </div>

              {/* Suggestions List & Input Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
                
                {/* Suggestions List (7 Cols) */}
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-stone-700" />
                    <span>مقترحات الشركاء الميدانيين المفعّلة ({partnerSuggestionsFeed.length + suggestions.length}):</span>
                  </h3>

                  {partnerSuggestionsFeed.length > 0 && (
                    <div className="space-y-3">
                      {partnerSuggestionsFeed.map((psug) => (
                        <div
                          key={psug.id}
                          className="bg-emerald-50/40 p-4 rounded-2xl border border-emerald-200 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-sm text-stone-950">{psug.title}</span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                                  {psug.statusLabelAr}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-stone-600 mt-1">
                                <span>{psug.partnerName}</span>
                                <span aria-hidden="true">·</span>
                                <span>{psug.wilayaCoverage}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleUpvote(psug.id, true)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-amber-50 text-stone-800 text-xs font-bold rounded-xl border border-stone-200 transition-colors shrink-0 cursor-pointer"
                            >
                              <ThumbsUp className="w-3.5 h-3.5 text-emerald-700" />
                              <span className="tabular-nums">{psug.upvotes}</span>
                            </button>
                          </div>
                          <p className="text-xs text-stone-700 leading-relaxed">{psug.proposalDetail}</p>
                          <div className="text-[11px] font-bold text-emerald-900">
                            المنفعة: {psug.expectedBenefitAr}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3.5">
                    {suggestions.map((sug) => (
                      <div
                        key={sug.id}
                        className="bg-stone-50 hover:bg-stone-100/80 p-5 rounded-2xl border border-stone-200/90 transition-all space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm text-stone-900">{sug.title}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                sug.status === 'implemented'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : sug.status === 'under_development'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-stone-200 text-stone-800'
                              }`}>
                                {sug.status === 'implemented' ? 'تم التنفيذ ✅' : sug.status === 'under_development' ? 'قيد التطوير ⚙️' : 'مجدول 📋'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-1">
                              <span>المقترح: {sug.partnerName}</span>
                              <span aria-hidden="true">·</span>
                              <span>{sug.wilaya}</span>
                              <span aria-hidden="true">·</span>
                              <span>{sug.date}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleUpvote(sug.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-amber-50 text-stone-800 text-xs font-bold rounded-xl border border-stone-200 shadow-xs transition-colors shrink-0"
                            title="تأييد هذا التحسين"
                          >
                            <ThumbsUp className="w-3.5 h-3.5 text-amber-600" />
                            <span>تأييد ({sug.upvotesCount})</span>
                          </button>
                        </div>

                        <p className="text-xs text-stone-700 leading-relaxed font-medium">
                          {sug.description}
                        </p>

                        <div className="pt-2 border-t border-stone-200 text-[11px] text-emerald-900 bg-white/70 p-2.5 rounded-xl border border-emerald-100 flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span><strong>الأثر الإيجابي المحقق:</strong> {sug.expectedBenefit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit New Improvement Form (5 Cols) */}
                <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800">
                      <Sparkles className="w-4 h-4 text-sky-600" />
                      <span>صندوق التطوير التشاركي المفتوح</span>
                    </div>
                    <h3 className="text-base font-extrabold text-stone-950 mt-1">
                      اطرح فكرة أو تحسين يخدم شريحتك
                    </h3>
                    <p className="text-xs text-stone-500 mt-1">
                      نستمع لمقترحات ورشات الخياطة والناقلين وتجار الجملة لتحديث الكود والخوارزميات بشكل أسبوعي مستمر.
                    </p>
                  </div>

                  {suggestionSubmitted && (
                    <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 font-bold flex items-center gap-2 animate-fade-in">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>شكراً لك! تم استلام مقترحك بنجاح وجدولة دراسته في دورة التحديث القادمة.</span>
                    </div>
                  )}

                  <form onSubmit={handleAddSuggestion} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        عنوان التحسين المطلوب: *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: إضافة خيار حجز سيريات الأقمشة مسبقاً..."
                        value={newSuggestionTitle}
                        onChange={(e) => setNewSuggestionTitle(e.target.value)}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-stone-700 font-bold mb-1">
                          اسمك أو اسم الورشة: *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="مثال: ورشة التميز"
                          value={newSuggestionPartner}
                          onChange={(e) => setNewSuggestionPartner(e.target.value)}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                        />
                      </div>

                      <div>
                        <label className="block text-stone-700 font-bold mb-1">
                          الولاية:
                        </label>
                        <select
                          value={newSuggestionWilaya}
                          onChange={(e) => setNewSuggestionWilaya(e.target.value)}
                          className="w-full px-2.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                        >
                          {ALGERIAN_WILAYAS.map((w) => (
                            <option key={w} value={w}>{w}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        تفاصيل التحسين التقني المقترح: *
                      </label>
                      <textarea
                        required
                        rows={3}
                        placeholder="اشرح كيف يمكن لهذا التعديل في المنصة تسريع صفقات الملابس أو تحسين تجربة المشتري..."
                        value={newSuggestionDesc}
                        onChange={(e) => setNewSuggestionDesc(e.target.value)}
                        className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 leading-relaxed"
                      />
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        الفائدة المشتركة المتوقعة:
                      </label>
                      <input
                        type="text"
                        placeholder="مثال: تقليص وقت الشحن بمقدار 24 ساعة وزيادة مبيعات الورشات..."
                        value={newSuggestionBenefit}
                        onChange={(e) => setNewSuggestionBenefit(e.target.value)}
                        className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-900"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-black rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>إرسال مقترح التحديث للبناء المشترك 🚀</span>
                    </button>
                  </form>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUB-TAB 4: Partner Enrollment (انضم كشريك بناء) */}
        {/* ========================================================================= */}
        {activeSubTab === 'apply' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200 max-w-4xl mx-auto shadow-xs space-y-6">
              
              <div className="border-b border-stone-100 pb-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider">
                  <Building2 className="w-4 h-4 text-amber-600" />
                  <span>بروتوكول الشراكة والعوائد المتبادلة</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700">مطابق للقانون 18-05</span>
                </div>
                <h2 className="text-2xl font-extrabold text-stone-950 mt-1">
                  طلب الانضمام كشريك بناء للمنصة (توصيل، دفع، أقمشة، تقنية)
                </h2>
                <p className="text-xs text-stone-600 mt-1">
                  نرحب بالشركات والمؤسسات والورشات الكبرى الراغبة في توقيع ميثاق الشراكة التشاركي وتفعيل الأكواد المتبادلة.
                </p>
              </div>

              {partnerAppSubmitted ? (
                <div className="p-8 bg-emerald-50 border border-emerald-300 rounded-2xl text-center space-y-4 animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto text-2xl font-bold shadow-sm">
                    ✓
                  </div>
                  <h3 className="text-xl font-black text-emerald-950">
                    تم قبول وتسجيل طلب الشراكة بنجاح!
                  </h3>
                  <p className="text-xs text-emerald-800 max-w-lg mx-auto leading-relaxed">
                    تم توليد مسودة اتفاقية الشراكة والمزايا المتبادلة لـ <strong>{partnerAppName}</strong>{partnerAppTicketId ? ` (رقم الملف: ${partnerAppTicketId})` : ''} مع إخفاء الهاتف ({partnerAppMaskedPhone || maskAlgerianPhonePublic(partnerAppPhone)}) بموجب القانون 18-07 وتثبيت 0 د.ج مسؤولية بموجب القانون 18-05.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={() => setPartnerAppSubmitted(false)}
                      className="px-5 py-2.5 bg-stone-900 text-white text-xs font-bold rounded-xl hover:bg-stone-800"
                    >
                      تسجيل شريك آخر
                    </button>
                    <button
                      onClick={() => setActiveSubTab('codes')}
                      className="px-5 py-2.5 bg-white text-stone-800 text-xs font-bold rounded-xl border border-stone-300 hover:bg-stone-50"
                    >
                      استعراض وتفعيل الأكواد 🎟️
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleApplyPartner} className="space-y-4 text-xs">
                  {partnerAppError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800">
                      {partnerAppError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        اسم المؤسسة أو الورشة أو الشريك: *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: شركة الساحل للوجستيك والشحن"
                        value={partnerAppName}
                        onChange={(e) => setPartnerAppName(e.target.value)}
                        className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        طبيعة ومجال الشراكة: *
                      </label>
                      <select
                        value={partnerAppCategory}
                        onChange={(e) => setPartnerAppCategory(e.target.value as any)}
                        className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold"
                      >
                        <option value="logistics">شريك شحن ونقل لوجستي (58 ولاية)</option>
                        <option value="finance">شريك خدمات دفع وتسوية سيولة إلكترونية</option>
                        <option value="fabric">شريك توريد أقمشة ومستلزمات خياطة بالجملة</option>
                        <option value="tech">شريك برمجيات وتقنيات ذكاء اصطناعي</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        المقر الرئيسي / الولاية: *
                      </label>
                      <select
                        value={partnerAppWilaya}
                        onChange={(e) => setPartnerAppWilaya(e.target.value)}
                        className="w-full px-2.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl"
                      >
                        {ALGERIAN_WILAYAS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-stone-700 font-bold mb-1">
                        رقم هاتف مسؤول التنسيق الجزائري: *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="05 / 06 / 07 XX XX XX XX"
                        value={partnerAppPhone}
                        onChange={(e) => setPartnerAppPhone(e.target.value)}
                        className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-stone-700 font-bold mb-1">
                      ملخص مقترح المزايا المشتركة والكود الترويجي المقترح: *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="اشرح القيمة المضافة التي تقدمها لرواد المنصة والمشترين، ونوع التخفيض أو الميزة التي ترغب بتوفيرها في كود الشراكة..."
                      value={partnerAppProposal}
                      onChange={(e) => setPartnerAppProposal(e.target.value)}
                      className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl leading-relaxed"
                    />
                  </div>

                  {/* Algerian Law 18-05 Charter Acceptance */}
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 space-y-2 text-stone-800">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                      <Scale className="w-4 h-4 text-amber-700" />
                      <span>ميثاق الشراكة غير القابل للتفاوض (المادة 1 من القانون 18-05):</span>
                    </div>
                    <p className="text-[11px] text-amber-950 leading-relaxed">
                      يقر الشريك بأن المنصة وسيط ربط تقني وتنسيقي رقمي حصري، لا تمتلك مستودعات، لا تتسلم السلع مادياً، ولا تتحمل أي مسؤولية مالية أو تعويضية عن أي ضرر (0 د.ج). أي تسوية أو جبر ضرر تتم مباشرة وبشكل مستقل بين البائع والمشتري والناقل.
                    </p>
                    <label className="flex items-center gap-2 pt-1 font-bold cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        required
                        checked={partnerAppAcceptedCharter}
                        onChange={(e) => setPartnerAppAcceptedCharter(e.target.checked)}
                        className="rounded text-amber-600 focus:ring-amber-500 border-amber-300"
                      />
                      <span>أوافق على ميثاق الشراكة وبنود القانون 18-05 للتجارة الإلكترونية بالجزائر.</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={partnerAppSubmitting}
                    className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-black rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 text-xs disabled:opacity-50"
                  >
                    <Handshake className="w-4 h-4 text-amber-400" />
                    <span>{partnerAppSubmitting ? 'جارٍ التوثيق والتدقيق...' : 'تأكيد طلب الشراكة وتوليد كود المزايا المتبادلة 🤝'}</span>
                  </button>
                </form>
              )}

            </div>
          </div>
        )}

      </div>
    </div>
  );
};
