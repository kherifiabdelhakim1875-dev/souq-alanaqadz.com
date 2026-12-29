import React, { useState, useEffect, useCallback } from 'react';
import {
  Globe,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Download,
  ShieldCheck,
  FileText,
  Server,
  Radio,
} from 'lucide-react';
import { safeReadJsonBody } from '../utils/safeFetchJson';

type HostartsFacilitationMode =
  | 'partner_grant_0_dzd'
  | 'deferred_gradual_expansion'
  | 'direct_dz_nic_accreditation';

type HostartsLegalEntityType = 'auto_entrepreneur' | 'commercial_register' | 'craftsman';

interface HostartsDnsRecordBlueprint {
  type: 'A' | 'CNAME' | 'TXT' | 'CAA';
  host: string;
  value: string;
  ttl: number;
  purposeAr: string;
}

interface HostartsDomainDossier {
  id: string;
  domain: string;
  extension: string;
  organizationName: string;
  legalEntityType: HostartsLegalEntityType;
  maskedRegistryRef: string;
  facilitationMode: HostartsFacilitationMode;
  cloudRunTargetHost: string;
  dnsRecords: HostartsDnsRecordBlueprint[];
  dnssecEnabled: boolean;
  whoisPrivacyEnabled: boolean;
  grantFeeDZD: number;
  status: 'dossier_ready' | 'dns_verified_pointing' | 'submitted_to_hostarts';
  partnerDispatchMode: 'built_in_dossier' | 'hostarts_api_dispatched';
  grantLetterArFr: string;
  sha256Digest: string;
  createdAtIso: string;
  createdAtAr: string;
  lastDnsCheck?: {
    checkedAtIso: string;
    nameservers: string[];
    aRecords: string[];
    cnameRecords: string[];
    pointsToCloudRun: boolean;
    usesHostartsNs: boolean;
    summaryAr: string;
  };
}

interface HostartsCandidate {
  domain: string;
  extension: string;
  tierAr: string;
  noteAr: string;
}

interface HostartsStatusResponse {
  success?: boolean;
  registrar: {
    name: string;
    accreditation: string;
    partnershipEmail: string;
    supportEmail: string;
    website: string;
    supportedExtensions: string[];
  };
  partnerApiConfigured: boolean;
  cloudRunTargetHost: string;
  recommendedCandidates: HostartsCandidate[];
  dossiers: HostartsDomainDossier[];
  dnsCheckCount: number;
  lastCheckAtIso: string | null;
}

interface DnsCheckResult {
  domain: string;
  extension: string;
  isDzExtension: boolean;
  dnsStatus: string;
  hasLiveDns: boolean;
  nameservers: string[];
  aRecords: string[];
  cnameRecords: string[];
  usesHostartsNs: boolean;
  pointsToCloudRun: boolean;
  checkedAtIso: string;
  requirementsAr: string;
  summaryAr: string;
}

interface HostartsDomainHubProps {
  onSynced?: () => void;
}

export const HostartsDomainHub: React.FC<HostartsDomainHubProps> = ({ onSynced }) => {
  const [statusData, setStatusData] = useState<HostartsStatusResponse | null>(null);
  const [domainInput, setDomainInput] = useState<string>('anaqa-dz.dz');
  const [organizationName, setOrganizationName] = useState<string>('الأناقة للملابس');
  const [legalEntityType, setLegalEntityType] = useState<HostartsLegalEntityType>('auto_entrepreneur');
  const [registryRef, setRegistryRef] = useState<string>('');
  const [facilitationMode, setFacilitationMode] =
    useState<HostartsFacilitationMode>('partner_grant_0_dzd');
  const [enableDnssec, setEnableDnssec] = useState<boolean>(true);
  const [enableWhoisPrivacy, setEnableWhoisPrivacy] = useState<boolean>(true);

  const [dnsCheckResult, setDnsCheckResult] = useState<DnsCheckResult | null>(null);
  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCheckingDns, setIsCheckingDns] = useState<boolean>(false);
  const [isCreatingDossier, setIsCreatingDossier] = useState<boolean>(false);
  const [isVerifyingPropagation, setIsVerifyingPropagation] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/hostarts/status');
      const data = await safeReadJsonBody<HostartsStatusResponse>(res);
      if (data?.success) {
        setStatusData(data);
        if (data.dossiers.length > 0) {
          setSelectedDossierId((prev) =>
            data.dossiers.some((d) => d.id === prev) ? prev : data.dossiers[0].id
          );
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleCopy = (key: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2200);
  };

  const handleCheckDomain = async (overrideDomain?: string) => {
    const target = (overrideDomain ?? domainInput).trim();
    if (!target) return;
    setIsCheckingDns(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/hostarts/check-domain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: target }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setFeedback({ kind: 'error', text: data?.error || 'تعذر فحص النطاق.' });
        return;
      }
      setDnsCheckResult(data as DnsCheckResult);
      setDomainInput(data.domain);
      setStatusData((prev) =>
        prev ? { ...prev, dnsCheckCount: prev.dnsCheckCount + 1, lastCheckAtIso: data.checkedAtIso } : prev
      );
    } catch {
      setFeedback({ kind: 'error', text: 'تعذر الاتصال بخدمة فحص DNS.' });
    } finally {
      setIsCheckingDns(false);
    }
  };

  const handleCreateDossier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!domainInput.trim()) return;
    setIsCreatingDossier(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/hostarts/create-dossier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: domainInput.trim(),
          organizationName: organizationName.trim(),
          legalEntityType,
          registryRef: registryRef.trim() || undefined,
          facilitationMode,
          enableDnssec,
          enableWhoisPrivacy,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setFeedback({ kind: 'error', text: data?.error || 'تعذر إنشاء ملف تسهيل النطاق.' });
        return;
      }
      if (data.dossier?.id) {
        setSelectedDossierId(data.dossier.id);
      }
      setStatusData((prev) => (prev ? { ...prev, ...data } : data));
      setRegistryRef('');
      setFeedback({
        kind: 'success',
        text: data.message || 'تم تجهيز ملف تسهيل النطاق ومخطط DNS مع Hostarts بنجاح.',
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('dz_domain_synced'));
      }
      onSynced?.();
    } catch {
      setFeedback({ kind: 'error', text: 'حدث خطأ أثناء الاتصال بخادم المنصة.' });
    } finally {
      setIsCreatingDossier(false);
    }
  };

  const activeDossier =
    statusData?.dossiers.find((d) => d.id === selectedDossierId) ||
    statusData?.dossiers[0] ||
    null;

  const handleVerifyPropagation = async () => {
    if (!activeDossier) return;
    setIsVerifyingPropagation(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/hostarts/verify-dns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: activeDossier.domain,
          dossierId: activeDossier.id,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setFeedback({ kind: 'error', text: data?.error || 'تعذر فحص انتشار DNS.' });
        return;
      }
      if (data.dossier) {
        setStatusData((prev) =>
          prev
            ? {
                ...prev,
                dnsCheckCount: prev.dnsCheckCount + 1,
                dossiers: prev.dossiers.map((d) =>
                  d.id === data.dossier.id ? data.dossier : d
                ),
              }
            : prev
        );
      }
      setFeedback({
        kind: 'success',
        text: data.summaryAr || 'تم تحديث قراءة انتشار DNS الحية.',
      });
    } catch {
      setFeedback({ kind: 'error', text: 'تعذر فحص DNS حالياً.' });
    } finally {
      setIsVerifyingPropagation(false);
    }
  };

  const handleDownloadDossierTxt = (dossier: HostartsDomainDossier) => {
    const dnsLines = dossier.dnsRecords
      .map((r) => `${r.type.padEnd(6)} | Host: ${r.host.padEnd(6)} | Value: ${r.value} | TTL: ${r.ttl}`)
      .join('\n');
    const content = [
      `=== ملف تسهيل منح وتخصيص نطاق عبر Hostarts Algeria ===`,
      `رقم الملف: ${dossier.id}`,
      `النطاق المطلوب: ${dossier.domain}`,
      `الجهة الطالبة: ${dossier.organizationName}`,
      `المرجع القانوني (محمي 18-07): ${dossier.maskedRegistryRef}`,
      `البصمة التوثيقية SHA-256: ${dossier.sha256Digest}`,
      ``,
      `--- خطاب الشراكة وتسهيل المنح (${statusData?.registrar.partnershipEmail || 'partenariat@hostarts.com'}) ---`,
      dossier.grantLetterArFr,
      ``,
      `--- سجلات DNS للربط بخادم المنصة (${dossier.cloudRunTargetHost}) ---`,
      dnsLines,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hostarts-domain-${dossier.domain}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5"
      dir="rtl"
      aria-label="العمل مع Hostarts لتسهيل منح نطاق للمنصة"
    >
      {/* Top SaaS Header Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-600">
              <span className="inline-flex items-center gap-1.5 text-emerald-800 font-black">
                <Globe className="w-4 h-4 text-emerald-700" />
                <span>{statusData?.registrar.name || 'Hostarts Algeria'}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>معتمد DZ.NIC و ARPCE</span>
              <span aria-hidden="true">·</span>
              <span className="text-stone-700">القانون 18-05 & 18-07 · 0 د.ج رسوم بداية</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-stone-950 tracking-tight">
              التعاون مع Hostarts لتسهيل منح وتخصيص نطاق للمنصة
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-3xl leading-relaxed">
              فحص التوفر الفعلي في نظام DNS العالمي، إعداد ملف طلب الشراكة وتسهيل المنح لامتدادات <span className="font-mono font-bold text-stone-900">.dz / .com.dz / .com</span> لدى مسجل Hostarts، وتوليد سجلات DNS الدقيقة لربط النطاق مباشرة بخادم المنصة.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadStatus()}
              disabled={isLoading}
              className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-900 font-bold text-xs rounded-xl border border-stone-200 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>تحديث الحالة</span>
            </button>
          </div>
        </div>

        {/* Clean 4-Metric Hairline Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-stone-200 bg-stone-50/60">
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">المسجل المنسق</div>
            <div className="text-base font-black text-stone-950 mt-0.5 truncate">
              Hostarts (.dz / .com)
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">ملفات التسهيل الجاهزة</div>
            <div className="text-lg font-black text-stone-950 tabular-nums mt-0.5">
              {statusData?.dossiers.length ?? 0} ملف
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">فحوصات DNS الحية</div>
            <div className="text-lg font-black text-emerald-800 tabular-nums mt-0.5">
              {statusData?.dnsCheckCount ?? 0} فحص
            </div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-bold text-stone-500">تكلفة البدء على المنصة</div>
            <div className="text-lg font-black text-stone-950 tabular-nums mt-0.5">
              0 د.ج · شراكة وتسهيل
            </div>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-xl p-3 border text-xs font-bold flex items-center justify-between gap-3 ${
              feedback.kind === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[11px] underline shrink-0 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Start Panel (6/12): Live DNS Availability + Grant Dossier Form */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-5 space-y-5">
          <div className="space-y-3 border-b border-stone-200 pb-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-stone-950">
                1. اختيار وفحص النطاق المقترح عبر DNS الحقيقي
              </h2>
              <span className="text-[11px] font-mono text-stone-500">
                {statusData?.registrar.partnershipEmail || 'partenariat@hostarts.com'}
              </span>
            </div>

            {/* Quick Suggested Candidates */}
            <div className="flex flex-wrap gap-1.5">
              {(statusData?.recommendedCandidates || []).map((cand) => (
                <button
                  key={cand.domain}
                  type="button"
                  onClick={() => {
                    setDomainInput(cand.domain);
                    void handleCheckDomain(cand.domain);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer ${
                    domainInput === cand.domain
                      ? 'bg-stone-900 text-amber-300 border-stone-900'
                      : 'bg-stone-50 hover:bg-stone-100 text-stone-800 border-stone-200'
                  }`}
                >
                  {cand.domain}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                dir="ltr"
                placeholder="anaqa-dz.dz"
                className="flex-1 px-3 py-2.5 text-xs font-mono bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-stone-900 text-left"
              />
              <button
                type="button"
                onClick={() => void handleCheckDomain()}
                disabled={isCheckingDns || !domainInput.trim()}
                className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isCheckingDns ? 'جاري الفحص...' : 'فحص DNS الفعلي'}</span>
              </button>
            </div>

            {dnsCheckResult && (
              <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-black text-stone-950">{dnsCheckResult.domain}</span>
                  <span
                    className={`font-bold text-[11px] ${
                      dnsCheckResult.hasLiveDns ? 'text-amber-800' : 'text-emerald-800'
                    }`}
                  >
                    {dnsCheckResult.hasLiveDns
                      ? 'مفوض في DNS حالياً (قابل للنقل أو الربط)'
                      : 'غير مفوض في DNS — مرشح متاح للتخصيص'}
                  </span>
                </div>
                <p className="text-stone-700 leading-relaxed">{dnsCheckResult.summaryAr}</p>
                <p className="text-[11px] text-stone-500">{dnsCheckResult.requirementsAr}</p>
                {dnsCheckResult.nameservers.length > 0 && (
                  <div className="font-mono text-[11px] text-stone-600">
                    NS: {dnsCheckResult.nameservers.join(' , ')}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Facilitation Dossier Builder Form */}
          <form onSubmit={handleCreateDossier} className="space-y-3.5">
            <h2 className="text-sm font-black text-stone-950">
              2. إعداد ملف تسهيل منح النطاق عبر Hostarts
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  اسم المنصة أو المؤسسة الطالبة
                </label>
                <input
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  الصفة القانونية (DZ.NIC / CNRC)
                </label>
                <select
                  value={legalEntityType}
                  onChange={(e) => setLegalEntityType(e.target.value as HostartsLegalEntityType)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                >
                  <option value="auto_entrepreneur">بطاقة المقاول الذاتي (ANAE)</option>
                  <option value="commercial_register">سجل تجاري للألبسة (CNRC)</option>
                  <option value="craftsman">بطاقة حرفي وطنية للألبسة</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  صيغة التسهيل مع Hostarts
                </label>
                <select
                  value={facilitationMode}
                  onChange={(e) => setFacilitationMode(e.target.value as HostartsFacilitationMode)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                >
                  <option value="partner_grant_0_dzd">رعاية وتسهيل شراكة (0 د.ج رسوم بداية)</option>
                  <option value="direct_dz_nic_accreditation">تفويض واعتماد DZ.NIC عبر Hostarts</option>
                  <option value="deferred_gradual_expansion">تفعيل تدريجي مع نمو العوائد</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  مرجع الوثيقة (اختياري — يُخفى آلياً 18-07)
                </label>
                <input
                  type="text"
                  value={registryRef}
                  onChange={(e) => setRegistryRef(e.target.value)}
                  placeholder="يُحجب للزوار والمشترين"
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-stone-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableDnssec}
                  onChange={(e) => setEnableDnssec(e.target.checked)}
                  className="w-4 h-4 accent-stone-900 rounded"
                />
                <span>تفعيل أمان DNSSEC (.dz)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableWhoisPrivacy}
                  onChange={(e) => setEnableWhoisPrivacy(e.target.checked)}
                  className="w-4 h-4 accent-stone-900 rounded"
                />
                <span>حماية خصوصية WHOIS (القانون 18-07)</span>
              </label>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-stone-100">
              <span className="text-[11px] text-stone-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>خاضع لحصرية الملابس 18-05</span>
              </span>
              <button
                type="submit"
                disabled={isCreatingDossier}
                className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {isCreatingDossier ? 'جاري التجهيز...' : 'تجهيز ملف Hostarts ومخطط DNS'}
              </button>
            </div>
          </form>
        </div>

        {/* Right/End Panel (6/12): DNS Records Blueprint + Official Bilingual Grant Dossier */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-5 space-y-5">
          {!activeDossier ? (
            <div className="py-10 text-center space-y-3">
              <Server className="w-8 h-8 text-stone-300 mx-auto" />
              <div className="text-sm font-black text-stone-900">
                جاهز لتوليد ملف Hostarts وسجلات الربط السحابي
              </div>
              <p className="text-xs text-stone-600 max-w-md mx-auto leading-relaxed">
                اختر النطاق المقترح واضغط «تجهيز ملف Hostarts ومخطط DNS» لإصدار خطاب الشراكة الرسمي باللغتين العربية والفرنسية وقيم السجلات (<span className="font-mono">A / CNAME / TXT / CAA</span>) الموجهة إلى <span className="font-mono font-bold text-stone-800">{statusData?.cloudRunTargetHost || 'Cloud Run'}</span>.
              </p>
            </div>
          ) : (
            <>
              {/* Active Dossier Switcher if multiple */}
              {statusData && statusData.dossiers.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2 border-b border-stone-100">
                  {statusData.dossiers.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedDossierId(d.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold shrink-0 cursor-pointer ${
                        d.id === activeDossier.id
                          ? 'bg-stone-900 text-amber-300 border-stone-900'
                          : 'bg-stone-50 text-stone-700 border-stone-200'
                      }`}
                    >
                      {d.domain}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
                <div>
                  <div className="text-[11px] font-mono text-stone-500">
                    {activeDossier.id} · SHA-256: {activeDossier.sha256Digest.slice(0, 12)}
                  </div>
                  <h3 className="text-base font-black text-stone-950 font-mono">
                    {activeDossier.domain}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleVerifyPropagation()}
                    disabled={isVerifyingPropagation}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{isVerifyingPropagation ? 'جاري الفحص...' : 'فحص انتشار DNS'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadDossierTxt(activeDossier)}
                    className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-bold rounded-lg border border-stone-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل الملف</span>
                  </button>
                </div>
              </div>

              {activeDossier.lastDnsCheck && (
                <div className="p-3 rounded-xl border border-stone-200 bg-stone-50 text-xs space-y-1">
                  <div className="font-black text-stone-900">
                    نتيجة فحص الانتشار المباشر ({activeDossier.domain}):
                  </div>
                  <p className="text-stone-700">{activeDossier.lastDnsCheck.summaryAr}</p>
                </div>
              )}

              {/* DNS Records Blueprint Table */}
              <div className="space-y-2">
                <div className="text-xs font-black text-stone-900">
                  سجلات DNS المطلوب إضافتها في لوحة تحكم Hostarts:
                </div>
                <div className="overflow-x-auto border border-stone-200 rounded-xl">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead className="bg-stone-100 text-stone-700 border-b border-stone-200">
                      <tr>
                        <th className="py-2 px-3 font-black">النوع</th>
                        <th className="py-2 px-3 font-black">المضيف</th>
                        <th className="py-2 px-3 font-black">القيمة (Value)</th>
                        <th className="py-2 px-3 font-black">نسخ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 bg-white">
                      {activeDossier.dnsRecords.map((rec, idx) => {
                        const rowKey = `${rec.type}-${idx}`;
                        return (
                          <tr key={rowKey} className="hover:bg-stone-50">
                            <td className="py-2 px-3 font-mono font-black text-stone-900">
                              {rec.type}
                            </td>
                            <td className="py-2 px-3 font-mono text-stone-700">{rec.host}</td>
                            <td className="py-2 px-3 font-mono text-[11px] text-stone-800 break-all">
                              <div>{rec.value}</div>
                              <div className="font-sans text-[10px] text-stone-500 mt-0.5">
                                {rec.purposeAr}
                              </div>
                            </td>
                            <td className="py-2 px-3">
                              <button
                                type="button"
                                onClick={() => handleCopy(rowKey, rec.value)}
                                className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-700 cursor-pointer"
                                title="نسخ القيمة"
                              >
                                {copiedKey === rowKey ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bilingual Hostarts Grant / Partnership Request Letter */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-stone-900">
                    <FileText className="w-4 h-4 text-amber-700" />
                    <span>خطاب طلب تسهيل المنح والشراكة (إلى Hostarts)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('grant-letter', activeDossier.grantLetterArFr)}
                    className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-900 text-[11px] font-bold rounded-lg border border-stone-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'grant-letter' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-700" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>نسخ الخطاب</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 text-[11px] text-stone-800 whitespace-pre-wrap leading-relaxed font-sans max-h-56 overflow-y-auto">
                  {activeDossier.grantLetterArFr}
                </pre>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
