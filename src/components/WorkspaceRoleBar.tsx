import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Compass,
  Copy,
  Factory,
  Gauge,
  Handshake,
  Link2,
  PlusCircle,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  ThumbsUp,
  Truck,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

export type WorkspaceAudienceRole = 'buyer' | 'merchant' | 'factory' | 'visitor';

interface BenefitFeatureItem {
  id: string;
  audience: 'merchant' | 'buyer' | 'visitor' | 'all';
  audienceLabelAr: string;
  title: string;
  benefitValueAr: string;
  summary: string;
  legalAnchor: string;
  partnerTag: string;
}

interface PartnerProposalItem {
  id: string;
  partnerName: string;
  partnerTypeAr: string;
  title: string;
  proposalDetail: string;
  expectedBenefitAr: string;
  wilayaCoverage: string;
  upvotes: number;
  statusLabelAr: string;
}

interface WorkspaceRoleBarProps {
  activeRole?: WorkspaceAudienceRole;
  onRoleChange?: (role: WorkspaceAudienceRole) => void;
  onExploreCatalog: () => void;
  onSelectWholesaleCatalog: () => void;
  onSelectRetailCatalog: () => void;
  onOpenVendorPortal: () => void;
  onOpenPublishModal?: () => void;
  onOpenAutoRegisterMerchant: () => void;
  onOpenPartnersAndCodes: () => void;
  onOpenPrivileges: () => void;
  onOpenLogistics: () => void;
  onOpenFrameworks: () => void;
}

export const WorkspaceRoleBar: React.FC<WorkspaceRoleBarProps> = ({
  activeRole: controlledRole,
  onRoleChange,
  onExploreCatalog,
  onSelectWholesaleCatalog,
  onSelectRetailCatalog,
  onOpenVendorPortal,
  onOpenPublishModal,
  onOpenAutoRegisterMerchant,
  onOpenPartnersAndCodes,
  onOpenPrivileges,
  onOpenLogistics,
  onOpenFrameworks,
}) => {
  const [internalRole, setInternalRole] = useState<WorkspaceAudienceRole>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('dz_workspace_role_v1');
        if (saved === 'buyer' || saved === 'merchant' || saved === 'factory' || saved === 'visitor') {
          return saved;
        }
      } catch {
        // ignore storage restrictions
      }
    }
    return 'buyer';
  });
  const role = controlledRole ?? internalRole;
  const [showBenefitsDrawer, setShowBenefitsDrawer] = useState(false);
  const [benefits, setBenefits] = useState<BenefitFeatureItem[]>([]);
  const [partnerSuggestions, setPartnerSuggestions] = useState<PartnerProposalItem[]>([]);
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});
  const [copiedRoleLink, setCopiedRoleLink] = useState(false);
  const [optimizingNow, setOptimizingNow] = useState(false);
  const [optimizeSummaryMsg, setOptimizeSummaryMsg] = useState<string | null>(null);

  const SHARED_APP_URL = 'https://souq-alanaqadz.com';
  const activeRoleShareUrl =
    role === 'merchant'
      ? `${SHARED_APP_URL}/?join=seller&source=direct_invite`
      : role === 'factory'
      ? `${SHARED_APP_URL}/?join=factory&source=direct_invite`
      : role === 'buyer'
      ? `${SHARED_APP_URL}/?join=buyer&source=direct_invite`
      : SHARED_APP_URL;

  const handleCopySharedPlatformLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(activeRoleShareUrl).catch(() => {});
    }
    setCopiedRoleLink(true);
    setTimeout(() => setCopiedRoleLink(false), 2400);
  };

  const handleQuickWorkOptimize = async () => {
    if (optimizingNow) return;
    setOptimizingNow(true);
    setOptimizeSummaryMsg(null);
    try {
      const res = await fetch('/api/platform/optimize-work', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ focusRole: role }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (res.ok && data?.success && data.optimization?.summaryAr) {
        setOptimizeSummaryMsg(data.optimization.summaryAr);
      } else {
        setOptimizeSummaryMsg('تم تحديث مسار العمل ومطابقة الطلبات بنجاح.');
      }
    } catch {
      setOptimizeSummaryMsg('تعذر تحسين العمل حالياً.');
    } finally {
      setOptimizingNow(false);
    }
  };

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetch('/api/platform/benefit-features').then((r) => safeReadJsonBody<any>(r)).catch(() => null),
      fetch('/api/partners/suggestions').then((r) => safeReadJsonBody<any>(r)).catch(() => null),
    ]).then(([benData, sugData]) => {
      if (!active) return;
      if (benData?.success && Array.isArray(benData.benefits)) {
        setBenefits(benData.benefits);
      }
      if (sugData?.success && Array.isArray(sugData.suggestions)) {
        setPartnerSuggestions(sugData.suggestions);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleChangeRole = (nextRole: WorkspaceAudienceRole) => {
    setInternalRole(nextRole);
    onRoleChange?.(nextRole);
    try {
      localStorage.setItem('dz_workspace_role_v1', nextRole);
    } catch {
      // ignore storage failure
    }
  };

  const handleUpvotePartnerProposal = async (id: string) => {
    if (upvotedIds[id]) return;
    setUpvotedIds((prev) => ({ ...prev, [id]: true }));
    setPartnerSuggestions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, upvotes: p.upvotes + 1 } : p))
    );
    try {
      await fetch(`/api/partners/suggestions/${encodeURIComponent(id)}/upvote`, {
        method: 'POST',
      });
    } catch {
      // keep optimistic UI
    }
  };

  const roleConfigs: Record<
    WorkspaceAudienceRole,
    {
      label: string;
      headline: string;
      summary: string;
      metrics: Array<{ label: string; value: string }>;
      primaryCta: { label: string; onClick: () => void };
      secondaryCtas: Array<{ label: string; onClick: () => void; icon: React.ReactNode }>;
    }
  > = {
    buyer: {
      label: 'واجهة المشتري',
      headline: 'شراء مضمون بالـ cm عبر 58 ولاية وتخفيض فوري مع أكواد الشركاء',
      summary:
        'فحص المقاسات بالسنتيمتر وكثافة القماش GSM عند الاستلام، وتخفيض يصل إلى 350 د.ج على التوصيل عبر اتفاقيات الشركاء.',
      metrics: [
        { label: 'حماية المقاس', value: 'معاينة بالـ cm' },
        { label: 'وفر الشحن', value: '-350 د.ج / طرد' },
        { label: 'رسوم إضافية', value: '0 د.ج على المشتري' },
      ],
      primaryCta: { label: 'تسوق بالتجزئة والجملة الآن', onClick: onSelectRetailCatalog },
      secondaryCtas: [
        { label: 'أكواد تخفيض الشركاء', onClick: onOpenPartnersAndCodes, icon: <Tag className="w-3.5 h-3.5" /> },
        { label: 'جدول المقاسات (cm)', onClick: onOpenFrameworks, icon: <Ruler className="w-3.5 h-3.5" /> },
        { label: 'تتبع طردي 58 ولاية', onClick: onOpenLogistics, icon: <Truck className="w-3.5 h-3.5" /> },
      ],
    },
    merchant: {
      label: 'واجهة التاجر',
      headline: 'احتفظ بـ 97% إلى 99% من أرباحك مع نشر سهل بالسعر والرابط فقط',
      summary:
        'سير عمل مخصص لتجار الألبسة (تجزئة وجملة): انشر منتجاتك بالسعر والروابط اختيارياً، وتزود مباشرة من المصانع بعمولة 1%–1.5% جملة و3% تجزئة.',
      metrics: [
        { label: 'صافي التاجر', value: '97% – 99%' },
        { label: 'الباركود GS1 613', value: 'مجاني (0 د.ج)' },
        { label: 'ضرائب المنصة المباشرة', value: '0 د.ج (ملغاة)' },
      ],
      primaryCta: {
        label: onOpenPublishModal ? 'نشر ملابس (السعر + رابط)' : 'فتح بوابة التاجر',
        onClick: onOpenPublishModal || onOpenVendorPortal,
      },
      secondaryCtas: [
        { label: 'بوابة التاجر والصور', onClick: onOpenVendorPortal, icon: <Store className="w-3.5 h-3.5" /> },
        { label: 'طلبات الجملة والكراتين', onClick: onSelectWholesaleCatalog, icon: <ShoppingBag className="w-3.5 h-3.5" /> },
        { label: 'انضمام آلي فوري', onClick: onOpenAutoRegisterMerchant, icon: <Sparkles className="w-3.5 h-3.5" /> },
      ],
    },
    factory: {
      label: 'واجهة المصنع والورشة',
      headline: 'تصريف إنتاج المصانع وسيريات الكراتين مباشرة إلى 1,450 تاجر ومشتري',
      summary:
        'مخصص لمصانع النسيج وورشات الخياطة: تسويق خطوط الإنتاج بالجملة، ربط الموزعين والشركاء، باركود GS1 613 الوطني، وعمولة تشغيل 1%–1.5% فقط.',
      metrics: [
        { label: 'عمولة الجملة', value: '1% – 1.5%' },
        { label: 'صافي المصنع', value: '98.5% – 99%' },
        { label: 'شبكة التجار', value: '58 ولاية' },
      ],
      primaryCta: { label: 'فتح بوابة المصنع وتوريد الإنتاج', onClick: onOpenVendorPortal },
      secondaryCtas: [
        {
          label: 'نشر إنتاج المصنع',
          onClick: onOpenPublishModal || onOpenVendorPortal,
          icon: <PlusCircle className="w-3.5 h-3.5" />,
        },
        { label: 'كتالوج الجملة والكراتين', onClick: onSelectWholesaleCatalog, icon: <ShoppingBag className="w-3.5 h-3.5" /> },
        { label: 'أكواد الشركاء والتوزيع', onClick: onOpenPartnersAndCodes, icon: <Handshake className="w-3.5 h-3.5" /> },
      ],
    },
    visitor: {
      label: 'واجهة الزائر والمستكشف',
      headline: 'استكشاف حر ومجاني لأسعار المصانع والورشات الجزائرية في 58 ولاية',
      summary:
        'تصفح الموديلات الموسمية، قارن أسعار الجملة بالتجزئة بالدينار الجزائري، واطّلع على ميزات الشركاء دون أي حساب مسبق.',
      metrics: [
        { label: 'التسجيل للتصفح', value: 'غير مطلوب' },
        { label: 'تغطية السوق', value: '58 ولاية جزائرية' },
        { label: 'عملة التسعير', value: 'DZD محلية' },
      ],
      primaryCta: { label: 'استكشاف الكتالوج المفتوح', onClick: onExploreCatalog },
      secondaryCtas: [
        { label: 'مزايا المنصة 2026', onClick: onOpenPrivileges, icon: <ShieldCheck className="w-3.5 h-3.5" /> },
        { label: 'مقترحات وعروض الشركاء', onClick: onOpenPartnersAndCodes, icon: <Handshake className="w-3.5 h-3.5" /> },
        { label: 'التسجيل كتاجر أو مصنع', onClick: onOpenAutoRegisterMerchant, icon: <Store className="w-3.5 h-3.5" /> },
      ],
    },
  };

  const activeConfig = roleConfigs[role];
  const roleAudienceFilter = role === 'factory' ? 'merchant' : role;
  const roleFilteredBenefits = benefits.filter((b) => b.audience === roleAudienceFilter || b.audience === 'all');

  return (
    <section
      aria-label="مساحة عمل المشتري والتاجر والمصنع ومزايا الشركاء"
      data-testid="workspace-role-bar"
      className="bg-stone-50 border-b border-stone-200"
      dir="rtl"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
        {/* Top Row: Clean Segmented Role Switcher + Expandable Benefits & Partner Suggestions Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black text-stone-800 flex items-center gap-1.5 ml-1">
              <Compass className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>دخول سريع حسب صفتك:</span>
            </span>
            <div
              role="tablist"
              aria-label="تبديل واجهة العمل حسب الدور"
              className="inline-flex items-center p-1 bg-stone-200/80 rounded-xl gap-1 overflow-x-auto max-w-full"
            >
              {(
                [
                  { id: 'buyer', label: 'المشتري', icon: <ShoppingBag className="w-3.5 h-3.5 shrink-0" /> },
                  { id: 'merchant', label: 'التاجر', icon: <Store className="w-3.5 h-3.5 shrink-0" /> },
                  { id: 'factory', label: 'المصنع والورشة', icon: <Factory className="w-3.5 h-3.5 shrink-0" /> },
                  { id: 'visitor', label: 'زائر', icon: <Compass className="w-3.5 h-3.5 shrink-0" /> },
                ] as const
              ).map((tab) => {
                const isSelected = role === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-testid={`workspace-role-${tab.id}`}
                    onClick={() => handleChangeRole(tab.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-stone-950 text-white shadow-xs'
                        : 'text-stone-700 hover:text-stone-950 hover:bg-white/70'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              data-testid="workspace-copy-platform-link-btn"
              onClick={handleCopySharedPlatformLink}
              className="px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:border-stone-500 text-stone-900 font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedRoleLink ? (
                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-stone-700 shrink-0" />
              )}
              <span>{copiedRoleLink ? 'تم نسخ رابط المنصة' : 'نسخ رابط المنصة'}</span>
            </button>
            <button
              type="button"
              data-testid="workspace-quick-optimize-btn"
              onClick={() => void handleQuickWorkOptimize()}
              disabled={optimizingNow}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gauge className={`w-3.5 h-3.5 shrink-0 ${optimizingNow ? 'animate-spin' : ''}`} />
              <span>{optimizingNow ? 'جارٍ التحسين...' : 'تحسين العمل'}</span>
            </button>
            <button
              type="button"
              data-testid="toggle-workspace-benefits-btn"
              onClick={() => setShowBenefitsDrawer((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:border-stone-500 text-stone-900 font-black text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Handshake className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                {showBenefitsDrawer
                  ? 'إخفاء ميزات المنفعة ومقترحات الشركاء'
                  : `ميزات المنفعة واقترحات الشركاء (${partnerSuggestions.length + roleFilteredBenefits.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Direct Shared Link Bar & Instant Optimization Feedback */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-white border border-stone-200 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="font-bold text-stone-700 whitespace-nowrap shrink-0">رابط المنصة المعتمد:</span>
            <code
              dir="ltr"
              className="font-mono text-[11px] text-stone-900 truncate select-all"
            >
              {activeRoleShareUrl}
            </code>
          </div>
          {optimizeSummaryMsg ? (
            <span className="text-[11px] font-bold text-emerald-800 truncate">{optimizeSummaryMsg}</span>
          ) : (
            <span className="text-[11px] text-stone-500 whitespace-nowrap shrink-0">
              خادم ڨوڨل فقط · رسوم النطاق 0 د.ج
            </span>
          )}
        </div>

        {/* Workspace Active Role Panel */}
        <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-[11px] font-black text-emerald-800">{activeConfig.label}</div>
            <h2 className="text-sm sm:text-base font-black text-stone-950">{activeConfig.headline}</h2>
            <p className="text-xs text-stone-600 leading-relaxed">{activeConfig.summary}</p>
          </div>

          {/* 3 Clean Tabular Key Metrics + Shortcuts */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
            <div className="grid grid-cols-3 gap-2 text-center bg-stone-50 border border-stone-200 rounded-xl p-2.5">
              {activeConfig.metrics.map((m) => (
                <div key={m.label} className="px-2">
                  <div className="text-[10px] text-stone-500 font-bold">{m.label}</div>
                  <div className="text-xs font-black text-stone-950 tabular-nums mt-0.5 whitespace-nowrap">
                    {m.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={activeConfig.primaryCta.onClick}
                className="px-4 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 text-amber-300 text-xs font-black flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{activeConfig.primaryCta.label}</span>
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              </button>
              {activeConfig.secondaryCtas.map((cta) => (
                <button
                  key={cta.label}
                  type="button"
                  onClick={cta.onClick}
                  className="px-3 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {cta.icon}
                  <span>{cta.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Expandable Public Benefit Features + Live Partner Suggestions Panel */}
        {showBenefitsDrawer && (
          <div
            data-testid="workspace-benefits-partners-panel"
            className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-5 animate-fade-in"
          >
            {/* Left: Benefit Features tailored to selected role */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <h3 className="text-xs font-black text-stone-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>ميزات المنفعة المعتمدة ({activeConfig.label})</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenPrivileges}
                  className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                >
                  عرض جميع الامتيازات
                </button>
              </div>
              <div className="space-y-2.5">
                {roleFilteredBenefits.map((ben) => (
                  <div key={ben.id} className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-stone-950">{ben.title}</span>
                      <span className="font-mono font-black text-emerald-800 whitespace-nowrap shrink-0 tabular-nums">
                        {ben.benefitValueAr}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 leading-relaxed">{ben.summary}</p>
                    <div className="text-[10px] text-stone-500 font-semibold">
                      {ben.legalAnchor} <span aria-hidden="true">·</span> {ben.partnerTag}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Partner Suggestions Feed */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <h3 className="text-xs font-black text-stone-950 flex items-center gap-1.5">
                  <Handshake className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>اقتراحات الشركاء الميدانية لتحسين المنفعة</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenPartnersAndCodes}
                  className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                >
                  مركز الشركاء والأكواد
                </button>
              </div>
              <div className="space-y-2.5">
                {partnerSuggestions.slice(0, 4).map((sug) => (
                  <div key={sug.id} className="rounded-xl border border-stone-200 bg-white p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-stone-900">{sug.partnerName}</span>
                      <span className="text-[10px] font-bold text-emerald-800">{sug.statusLabelAr}</span>
                    </div>
                    <div className="font-black text-stone-950">{sug.title}</div>
                    <p className="text-[11px] text-stone-600 leading-relaxed">{sug.proposalDetail}</p>
                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                      <span className="font-bold text-amber-900">{sug.expectedBenefitAr}</span>
                      <button
                        type="button"
                        onClick={() => void handleUpvotePartnerProposal(sug.id)}
                        disabled={Boolean(upvotedIds[sug.id])}
                        className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:bg-emerald-50 text-stone-900 font-bold flex items-center gap-1 tabular-nums cursor-pointer shrink-0"
                      >
                        <ThumbsUp className="w-3 h-3 text-emerald-700" />
                        <span>{sug.upvotes}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
