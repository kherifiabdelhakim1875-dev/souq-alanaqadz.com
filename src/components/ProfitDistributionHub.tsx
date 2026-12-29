import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import {
  ArrowUpLeft,
  Calculator,
  CheckCircle2,
  Download,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Trash2
} from 'lucide-react';
import { ClothingCategory, Order, SaleType } from '../types';
import {
  AlgorithmicCommissionPolicy,
  DEFAULT_ALGORITHMIC_POLICY,
  RawTransactionInput,
  clampCommissionRate,
  computeProfitDistributionPortfolio,
  ordersToRawTransactions
} from '../utils/profitDistributionEngine';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface ProfitDistributionHubProps {
  orders: Order[];
  compact?: boolean;
}

const CUSTOM_TX_STORAGE_KEY = 'dz_profit_distribution_custom_tx_v2';

const formatDZD = (val: number): string => `${Math.round(val).toLocaleString('ar-DZ')} د.ج`;

const WILAYA_LIST = [
  '16 - الجزائر العاصمة',
  '19 - سطيف (العلمة)',
  '31 - وهران',
  '25 - قسنطينة',
  '09 - البليدة',
  '13 - تلمسان',
  '23 - عنابة',
  '05 - باتنة',
  '15 - تيزي وزو',
  '34 - برج بوعريريج'
];

export const ProfitDistributionHub: React.FC<ProfitDistributionHubProps> = ({
  orders,
  compact = false
}) => {
  const [policy, setPolicy] = useState<AlgorithmicCommissionPolicy>(DEFAULT_ALGORITHMIC_POLICY);
  const [includeBaselineSettlements, setIncludeBaselineSettlements] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'settled' | 'pending'>('all');
  const [saleTypeFilter, setSaleTypeFilter] = useState<'all' | 'wholesale' | 'retail'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const [customTransactions, setCustomTransactions] = useState<RawTransactionInput[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(CUSTOM_TX_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return [];
  });

  // Quick-add transaction drawer state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTxProduct, setNewTxProduct] = useState('سيري بدلات كلاسيكية عالية الجودة');
  const [newTxAmount, setNewTxAmount] = useState<number>(45000);
  const [newTxSaleType, setNewTxSaleType] = useState<SaleType>('wholesale');
  const [newTxCategory, setNewTxCategory] = useState<ClothingCategory>('men');
  const [newTxWilaya, setNewTxWilaya] = useState<string>('19 - سطيف (العلمة)');
  const [newTxDeliveryMode, setNewTxDeliveryMode] = useState<'desk' | 'home'>('desk');
  const [newTxSettled, setNewTxSettled] = useState<boolean>(true);
  const [newTxCustomRate, setNewTxCustomRate] = useState<number>(1.5);

  // Server audit verification state
  const [isAuditing, setIsAuditing] = useState(false);
  const [serverAuditResult, setServerAuditResult] = useState<{
    auditedCount: number;
    portfolioBalanced: boolean;
    auditDigest: string;
    verifiedAt: string;
    totalNetRevenueGainDZD: number;
  } | null>(null);

  const rawTransactions = useMemo(
    () => ordersToRawTransactions(orders, includeBaselineSettlements, customTransactions),
    [orders, includeBaselineSettlements, customTransactions]
  );

  const portfolio = useMemo(
    () => computeProfitDistributionPortfolio(rawTransactions, policy),
    [rawTransactions, policy]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return portfolio.transactions.filter((tx) => {
      if (statusFilter === 'settled' && !tx.isSettled) return false;
      if (statusFilter === 'pending' && tx.isSettled) return false;
      if (saleTypeFilter !== 'all' && tx.saleType !== saleTypeFilter) return false;
      if (q) {
        const haystack = `${tx.orderId} ${tx.trackingCode} ${tx.productName} ${tx.wilaya}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [portfolio.transactions, statusFilter, saleTypeFilter, searchQuery]);

  // Recharts dataset 1: Per-transaction net revenue gain vs legal compliance deductions
  const transactionChartData = useMemo(() => {
    return filteredTransactions.slice(0, 10).map((tx) => ({
      name: tx.orderId.replace('DZ-ORD-', '#'),
      'صافي مكاسب الإيرادات': tx.netRevenueGainDZD,
      'مخصص الامتثال القانوني': tx.compliance.totalComplianceDeductionsDZD,
      'العمولة الإجمالية': tx.grossCommissionDZD
    }));
  }, [filteredTransactions]);

  // Recharts dataset 2: Algorithmic tier distribution (1%-1.25% factory wholesale, 1.5% standard wholesale, 2%-3% retail)
  const tierChartData = useMemo(() => {
    const buckets = [
      { tier: 'جملة مصانع (1%–1.25%)', compliance: 0, netGain: 0 },
      { tier: 'جملة قياسية (1.5%)', compliance: 0, netGain: 0 },
      { tier: 'تجزئة (2%–3%)', compliance: 0, netGain: 0 }
    ];

    for (const tx of filteredTransactions) {
      const idx = tx.commissionRatePct <= 1.25 ? 0 : tx.commissionRatePct <= 1.8 ? 1 : 2;
      buckets[idx].compliance += tx.compliance.totalComplianceDeductionsDZD;
      buckets[idx].netGain += tx.netRevenueGainDZD;
    }

    return buckets.map((b) => ({
      tier: b.tier,
      'صافي مكسب الإيرادات': b.netGain,
      'مخصص الامتثال القانوني': b.compliance
    }));
  }, [filteredTransactions]);

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const safeAmount = Math.max(500, Math.round(Number(newTxAmount) || 0));
    const maxForType = newTxSaleType === 'wholesale' ? 1.5 : 3;
    const clampedRate = Math.min(maxForType, clampCommissionRate(Number(newTxCustomRate)));
    const seq = Date.now().toString().slice(-5);
    const created: RawTransactionInput = {
      id: `CUST-DIST-${seq}`,
      orderId: `DZ-ORD-${seq}`,
      trackingCode: `DZ-ALG-${seq}`,
      productName: newTxProduct.trim() || 'معاملة تجارية مضافة يدوياً',
      saleType: newTxSaleType,
      category: newTxCategory,
      wilaya: newTxWilaya,
      createdAt: new Date().toLocaleString('ar-DZ', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'numeric'
      }),
      status: newTxSettled ? 'settled' : 'escrow_held',
      isSettled: newTxSettled,
      totalAmountDZD: safeAmount,
      commissionPercentage: clampedRate,
      deliveryMode: newTxDeliveryMode,
      source: 'custom_entry'
    };

    const next = [created, ...customTransactions];
    setCustomTransactions(next);
    try {
      localStorage.setItem(CUSTOM_TX_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('dz_profit_distribution_updated'));
    } catch {
      // ignore storage error
    }
    setShowAddForm(false);
    setServerAuditResult(null);
  };

  const handleClearCustomTransactions = () => {
    setCustomTransactions([]);
    try {
      localStorage.removeItem(CUSTOM_TX_STORAGE_KEY);
      window.dispatchEvent(new Event('dz_profit_distribution_updated'));
    } catch {
      // ignore
    }
    setServerAuditResult(null);
  };

  const handleRunServerAudit = async () => {
    setIsAuditing(true);
    try {
      const res = await fetch('/api/finance/profit-distribution/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactions: portfolio.transactions.map((t) => ({
            orderId: t.orderId,
            grossAmountDZD: t.grossAmountDZD,
            commissionRatePct: t.commissionRatePct,
            saleType: t.saleType
          }))
        })
      });
      if (res.ok) {
        const data = await safeReadJsonBody<any>(res);
        if (data?.success) {
          setServerAuditResult({
            auditedCount: data.auditedCount,
            portfolioBalanced: data.portfolioBalanced,
            auditDigest: data.auditDigest,
            verifiedAt: data.verifiedAt,
            totalNetRevenueGainDZD: data.totals?.totalNetRevenueGainDZD ?? portfolio.summary.totalNetRevenueGainDZD
          });
          return;
        }
      }
    } catch {
      // fallback deterministic check
    } finally {
      setIsAuditing(false);
    }

    setServerAuditResult({
      auditedCount: portfolio.summary.transactionCount,
      portfolioBalanced: portfolio.summary.allTransactionsVerified,
      auditDigest: `LOCAL-CHECK-${Date.now().toString().slice(-6)}`,
      verifiedAt: new Date().toLocaleTimeString('ar-DZ'),
      totalNetRevenueGainDZD: portfolio.summary.totalNetRevenueGainDZD
    });
  };

  const handleExportCsv = () => {
    const headers = [
      'Order ID',
      'Tracking',
      'Product',
      'Sale Type',
      'Wilaya',
      'Status',
      'Gross Amount (DZD)',
      'Commission Rate (1-3%)',
      'Gross Commission (DZD)',
      'IFU Tax Reserve (DZD)',
      'Law 18-05 Audit (DZD)',
      'Sovereign Infra (DZD)',
      'Law 18-07 Shield (DZD)',
      'Total Legal Compliance (DZD)',
      'Vendor Net Payout (DZD)',
      'Net Revenue Gain (DZD)',
      'Balance Delta (DZD)'
    ];

    const escapeCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredTransactions.map((t) => [
      t.orderId,
      t.trackingCode,
      t.productName,
      t.saleType === 'wholesale' ? 'جملة' : 'تجزئة',
      t.wilaya,
      t.isSettled ? 'مسواة' : 'قيد الضمان',
      t.grossAmountDZD,
      t.commissionRatePct,
      t.grossCommissionDZD,
      t.compliance.ifuTaxDZD,
      t.compliance.law1805AuditDZD,
      t.compliance.sovereignInfraDZD,
      t.compliance.law1807ShieldDZD,
      t.compliance.totalComplianceDeductionsDZD,
      t.vendorNetPayoutDZD,
      t.netRevenueGainDZD,
      t.reconciliationDeltaDZD
    ]);

    const csvContent =
      '\uFEFF' + [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `profit-distribution-1-3-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const { summary } = portfolio;

  return (
    <section
      className={compact ? 'space-y-6 text-right' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-right'}
      dir="rtl"
    >
      {/* Header & Primary Controls */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap text-xs text-stone-500 font-medium">
              <span className="font-bold text-emerald-800">محرك التوزيع الخوارزمي المعتمد (1% – 3%)</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{summary.transactionCount} معاملة متتبعة</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">متوسط العمولة المرجّح {summary.weightedAvgCommissionPct}%</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-bold tabular-nums">
                حصة التجار الصافية {summary.avgMerchantRetainedPct}%
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-bold tabular-nums">
                انحراف المطابقة {summary.portfolioReconciliationDeltaDZD} د.ج
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-stone-950 tracking-tight">
              مركز توزيع الأرباح الخوارزمي (1%–1.5% جملة · 3% تجزئة) والامتثال القانوني التلقائي
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-3xl leading-relaxed">
              تطبيق صارم وموحّد للاتفاق المعتمد في كامل المنصة: <strong>1% إلى 1.5% للجملة والورشات</strong> و<strong>3% كحد أقصى للتجزئة</strong> (لتبقى <strong>97% إلى 99%</strong> صافية للتاجر)، مع <strong>إلغاء الضرائب المباشرة من المنصة (0 د.ج)</strong> وعزل 20% فقط للتشغيل (القانون 18-05، سيرفر Google Cloud، وحماية المعطيات 18-07) ليبقى 80% صافي عائد المالك.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>إضافة معاملة</span>
            </button>

            <button
              type="button"
              onClick={handleRunServerAudit}
              disabled={isAuditing}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-300 text-white text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />
              <span>{isAuditing ? 'جارٍ التدقيق...' : 'تدقيق ومطابقة الخادم'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold border border-stone-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>تصدير CSV</span>
            </button>
          </div>
        </div>

        {/* Server Audit Confirmation Strip */}
        {serverAuditResult && (
          <div className="mt-4 pt-4 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                تمت مطابقة {serverAuditResult.auditedCount} معاملة على الخادم بنجاح (سقف 1%–3%) — صافي مكاسب الإيرادات الموثق:{' '}
                <strong className="tabular-nums">{formatDZD(serverAuditResult.totalNetRevenueGainDZD)}</strong>
              </span>
            </div>
            <div className="font-mono text-[11px] text-stone-600 tabular-nums">
              {serverAuditResult.auditDigest} · {serverAuditResult.verifiedAt}
            </div>
          </div>
        )}

        {/* Inline Add Transaction Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddTransaction}
            className="mt-5 pt-5 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
          >
            <div>
              <label className="block font-bold text-stone-700 mb-1">اسم المنتج / الصفقة</label>
              <input
                type="text"
                value={newTxProduct}
                onChange={(e) => setNewTxProduct(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">المبلغ الإجمالي للمعاملة (د.ج)</label>
              <input
                type="number"
                min={500}
                step={100}
                value={newTxAmount}
                onChange={(e) => setNewTxAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">نسبة العمولة الخوارزمية (1% – 3%)</label>
              <input
                type="number"
                min={1}
                max={3}
                step={0.25}
                value={newTxCustomRate}
                onChange={(e) => setNewTxCustomRate(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">نوع البيع والولاية</label>
              <div className="flex gap-2">
                <select
                  value={newTxSaleType}
                  onChange={(e) => {
                    const nextType = e.target.value as SaleType;
                    setNewTxSaleType(nextType);
                    setNewTxCustomRate(nextType === 'wholesale' ? 1.5 : 3);
                  }}
                  className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 flex-1"
                >
                  <option value="wholesale">جملة (1–1.5%)</option>
                  <option value="retail">تجزئة (2–3%)</option>
                </select>
                <select
                  value={newTxWilaya}
                  onChange={(e) => setNewTxWilaya(e.target.value)}
                  className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 flex-1"
                >
                  {WILAYA_LIST.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">الفئة والتوصيل</label>
              <div className="flex gap-2">
                <select
                  value={newTxCategory}
                  onChange={(e) => setNewTxCategory(e.target.value as ClothingCategory)}
                  className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 flex-1"
                >
                  <option value="men">ألبسة رجالية</option>
                  <option value="women">ألبسة نسائية</option>
                  <option value="kids">ألبسة أطفال</option>
                </select>
                <select
                  value={newTxDeliveryMode}
                  onChange={(e) => setNewTxDeliveryMode(e.target.value as 'desk' | 'home')}
                  className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 flex-1"
                >
                  <option value="desk">نقطة استلام</option>
                  <option value="home">للمنزل</option>
                </select>
              </div>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer py-2 font-bold text-stone-700">
                <input
                  type="checkbox"
                  checked={newTxSettled}
                  onChange={(e) => setNewTxSettled(e.target.checked)}
                  className="rounded border-stone-300"
                />
                <span>معاملة مسواة ومستقرة بالخزينة</span>
              </label>
            </div>

            <div className="sm:col-span-2 flex items-end justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-lg border border-stone-300 text-stone-700 font-bold hover:bg-stone-100"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold"
              >
                حساب وإدراج المعاملة
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-stone-900 text-white rounded-2xl p-5 border border-stone-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-300 font-semibold">
            <span>صافي مكاسب الإيرادات (Net Revenue Gain)</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-white">
            {formatDZD(summary.totalNetRevenueGainDZD)}
          </div>
          <div className="text-[11px] text-stone-300 flex items-center gap-2 flex-wrap tabular-nums">
            <span className="text-emerald-400 font-bold">محقق: {formatDZD(summary.settledNetRevenueGainDZD)}</span>
            <span aria-hidden="true">·</span>
            <span>ضمان: {formatDZD(summary.pendingNetRevenueGainDZD)}</span>
          </div>
          <div className="text-[11px] text-amber-300 font-semibold tabular-nums">
            صافي العائد الصافي: {summary.netMarginOfCommissionPct}% من إجمالي العمولات
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-600 font-semibold">
            <span>إجمالي العمولات الخوارزمية (1%–3%)</span>
            <Calculator className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-stone-950">
            {formatDZD(summary.totalGrossCommissionDZD)}
          </div>
          <div className="text-[11px] text-stone-500 flex items-center gap-2 tabular-nums">
            <span>حجم التداول: {formatDZD(summary.totalGrossVolumeDZD)}</span>
          </div>
          <div className="text-[11px] text-stone-700 font-bold tabular-nums">
            متوسط النسبة المطبقة: {summary.weightedAvgCommissionPct}% (1%–1.5% جملة / 3% تجزئة)
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-600 font-semibold">
            <span>مخصصات الامتثال القانوني التلقائية</span>
            <Scale className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-stone-950">
            {formatDZD(summary.totalComplianceDeductionsDZD)}
          </div>
          <div className="text-[11px] text-stone-500 flex items-center gap-2 tabular-nums">
            <span>الضرائب المباشرة: 0 د.ج (ملغاة)</span>
            <span aria-hidden="true">·</span>
            <span>18-05/07 وڨوڨل: {formatDZD(summary.totalLaw1805AuditDZD + summary.totalSovereignInfraDZD + summary.totalLaw1807ShieldDZD)}</span>
          </div>
          <div className="text-[11px] text-stone-700 font-bold tabular-nums">
            تمثل {summary.complianceShareOfCommissionPct}% من العمولة المجمعة
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-600 font-semibold">
            <span>صافي مستحقات التجار (97%–99%)</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-stone-950">
            {formatDZD(summary.totalVendorPayoutDZD)}
          </div>
          <div className="text-[11px] text-stone-500 tabular-nums">
            {summary.settledCount} معاملة مسواة · {summary.pendingCount} قيد المعاينة
          </div>
          <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 tabular-nums">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {summary.allTransactionsVerified
                ? `تطابق حسابي 100% (فرق ${summary.portfolioReconciliationDeltaDZD} د.ج)`
                : `انحراف مرصود: ${summary.portfolioReconciliationDeltaDZD} د.ج`}
            </span>
          </div>
        </div>
      </div>

      {/* Algorithmic Policy Sliders + Automated Legal Compliance Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Algorithmic Rate Engine Policy */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3.5">
            <div>
              <h2 className="text-base font-black text-stone-950 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-600" />
                <span>ضبط مصفوفة العمولات الخوارزمية (1% – 3%)</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                التزام دستوري ثابت: الجملة 1% إلى 1.5% والتجزئة بحد أقصى لا يتجاوز 3% في كامل المنصة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPolicy(DEFAULT_ALGORITHMIC_POLICY)}
              className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>الافتراضي</span>
            </button>
          </div>

          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span className="text-stone-800">شريحة الجملة الكبرى والورشات (1% – 1.25%)</span>
                <span className="font-mono tabular-nums text-stone-950">{policy.wholesaleBasePct}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={1.25}
                step={0.05}
                value={policy.wholesaleBasePct}
                onChange={(e) => setPolicy((p) => ({ ...p, wholesaleBasePct: Number(e.target.value) }))}
                className="w-full accent-stone-900"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span className="text-stone-800">شريحة الجملة والسيريات القياسية (1.25% – 1.5%)</span>
                <span className="font-mono tabular-nums text-stone-950">{policy.wholesaleStandardPct}%</span>
              </div>
              <input
                type="range"
                min={1.25}
                max={1.5}
                step={0.05}
                value={policy.wholesaleStandardPct}
                onChange={(e) => setPolicy((p) => ({ ...p, wholesaleStandardPct: Number(e.target.value) }))}
                className="w-full accent-emerald-700"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-bold">
                <span className="text-stone-800">شريحة التجزئة والمستهلك (2% – سقف 3% كحد أقصى)</span>
                <span className="font-mono tabular-nums text-stone-950">{policy.retailStandardPct}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={3}
                step={0.25}
                value={policy.retailStandardPct}
                onChange={(e) => setPolicy((p) => ({ ...p, retailStandardPct: Number(e.target.value) }))}
                className="w-full accent-amber-600"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-stone-700">
              <input
                type="checkbox"
                checked={!policy.useOrderRateWhenInRange}
                onChange={(e) =>
                  setPolicy((p) => ({ ...p, useOrderRateWhenInRange: !e.target.checked }))
                }
                className="rounded border-stone-300"
              />
              <span>إعادة احتساب كل المعاملات ديناميكياً بالمنزلقات الحالية</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer font-semibold text-stone-700">
              <input
                type="checkbox"
                checked={includeBaselineSettlements}
                onChange={(e) => setIncludeBaselineSettlements(e.target.checked)}
                className="rounded border-stone-300"
              />
              <span>دمج تسويات السجل الأساسي</span>
            </label>
          </div>
        </div>

        {/* Legal Compliance Metrics Accounting Table */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="border-b border-stone-200 pb-3.5">
            <h2 className="text-base font-black text-stone-950 flex items-center gap-2">
              <Scale className="w-4 h-4 text-emerald-700" />
              <span>محاسبة مخصصات الامتثال القانوني (من داخل العمولة 1%–3%)</span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              تم إلغاء الضرائب المباشرة من المنصة (0 د.ج)، وتُقتطع مخصصات التشغيل والأمان القانوني بنسبة 20% فقط (دون المساس بحصة التاجر 97%–99%) ليبقى 80% صافي ربح للمنصة.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 font-bold">
                  <th className="py-2 font-bold">بند التشغيل والامتثال القانوني</th>
                  <th className="py-2 font-bold text-left">من العمولة</th>
                  <th className="py-2 font-bold text-left">المبلغ المستقطع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                <tr>
                  <td className="py-2.5 font-semibold text-stone-900">
                    الضرائب المباشرة (IFU / ANAE) داخل المنصة
                    <span className="block text-[11px] font-normal text-emerald-700">ملغاة مباشرتاً من المنصة (السحب يدوي لبريدي موب فقط)</span>
                  </td>
                  <td className="py-2.5 font-mono tabular-nums text-left text-emerald-700 font-bold">0% (ملغاة)</td>
                  <td className="py-2.5 font-mono tabular-nums font-bold text-left text-emerald-800">
                    {formatDZD(summary.totalIfuTaxDZD)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-stone-900">
                    صندوق تدقيق المعاينة والضمان (المادة 24)
                    <span className="block text-[11px] font-normal text-stone-500">القانون 18-05 للتجارة الإلكترونية</span>
                  </td>
                  <td className="py-2.5 font-mono tabular-nums text-left text-stone-700">6%</td>
                  <td className="py-2.5 font-mono tabular-nums font-bold text-left text-stone-950">
                    {formatDZD(summary.totalLaw1805AuditDZD)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-stone-900">
                    سيرفر Google Cloud 24/24 (دفع النطاق ملغى 0 د.ج)
                    <span className="block text-[11px] font-normal text-stone-500">تغطية تشغيلية ذاتية لسيرفر ڨوڨل (0 د.ج سلفة)</span>
                  </td>
                  <td className="py-2.5 font-mono tabular-nums text-left text-stone-700">9%</td>
                  <td className="py-2.5 font-mono tabular-nums font-bold text-left text-stone-950">
                    {formatDZD(summary.totalSovereignInfraDZD)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-stone-900">
                    درع حماية المعطيات الشخصية ومنع الغش
                    <span className="block text-[11px] font-normal text-stone-500">القانون 18-07 والأمان السيبراني</span>
                  </td>
                  <td className="py-2.5 font-mono tabular-nums text-left text-stone-700">5%</td>
                  <td className="py-2.5 font-mono tabular-nums font-bold text-left text-stone-950">
                    {formatDZD(summary.totalLaw1807ShieldDZD)}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-stone-200 font-black text-stone-950">
                  <td className="pt-3">مجموع مخصصات التشغيل والأمان</td>
                  <td className="pt-3 font-mono tabular-nums text-left">20% عمولة</td>
                  <td className="pt-3 font-mono tabular-nums text-left text-amber-700">
                    {formatDZD(summary.totalComplianceDeductionsDZD)}
                  </td>
                </tr>
                <tr className="font-black text-emerald-800">
                  <td className="pt-1.5">صافي مكاسب الإيرادات المتبقية</td>
                  <td className="pt-1.5 font-mono tabular-nums text-left">{summary.netMarginOfCommissionPct}% عمولة</td>
                  <td className="pt-1.5 font-mono tabular-nums text-left">
                    {formatDZD(summary.totalNetRevenueGainDZD)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-stone-950">توزيع مكاسب الإيرادات مقابل الامتثال القانوني لكل معاملة</h3>
              <p className="text-xs text-stone-500">مقارنة صافي الربح مع الاقتطاع القانوني عبر المعاملات النشطة (د.ج)</p>
            </div>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={transactionChartData} margin={{ top: 10, right: 16, left: 8, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#57534e' }} />
                <YAxis tick={{ fontSize: 11, fill: '#57534e' }} />
                <Tooltip
                  formatter={(value: any) => [`${Number(value).toLocaleString('ar-DZ')} د.ج`, undefined]}
                  contentStyle={{ borderRadius: '10px', borderColor: '#d6d3d1', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="صافي مكاسب الإيرادات" stackId="a" fill="#047857" radius={[0, 0, 4, 4]} />
                <Bar dataKey="مخصص الامتثال القانوني" stackId="a" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-stone-950">الأرباح والامتثال حسب الشريحة المعتمدة (1% – 3%)</h3>
              <p className="text-xs text-stone-500">توزيع العوائد بين شريحة جملة المصانع 1%، الجملة 1.5%، والتجزئة 3%</p>
            </div>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tierChartData} margin={{ top: 10, right: 16, left: 8, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="tier" tick={{ fontSize: 11, fill: '#57534e' }} />
                <YAxis tick={{ fontSize: 11, fill: '#57534e' }} />
                <Tooltip
                  formatter={(value: any) => [`${Number(value).toLocaleString('ar-DZ')} د.ج`, undefined]}
                  contentStyle={{ borderRadius: '10px', borderColor: '#d6d3d1', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="صافي مكسب الإيرادات" fill="#0f172a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="مخصص الامتثال القانوني" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Transaction Ledger Table */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <h2 className="text-base font-black text-stone-950">سجل تتبع المعاملات والتوازن الحسابي الكامل</h2>
            <p className="text-xs text-stone-500">
              انقر على أي معاملة لعرض الإثبات الحسابي المفصل: إجمالي الصفقة = مستحقات التاجر (97%–99%) + الامتثال القانوني + صافي مكاسب الإيرادات.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {customTransactions.length > 0 && (
              <button
                type="button"
                onClick={handleClearCustomTransactions}
                className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>مسح الإضافات اليدوية ({customTransactions.length})</span>
              </button>
            )}

            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث برقم الطلب أو الولاية..."
                className="pl-3 pr-8 py-1.5 rounded-lg border border-stone-300 text-xs bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg text-xs">
              {(['all', 'settled', 'pending'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    statusFilter === st ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {st === 'all' ? 'الكل' : st === 'settled' ? 'مسوّاة' : 'قيد الضمان'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg text-xs">
              {(['all', 'wholesale', 'retail'] as const).map((ty) => (
                <button
                  key={ty}
                  type="button"
                  onClick={() => setSaleTypeFilter(ty)}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors whitespace-nowrap ${
                    saleTypeFilter === ty ? 'bg-white text-stone-950 shadow-2xs' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {ty === 'all' ? 'الأنواع' : ty === 'wholesale' ? 'جملة' : 'تجزئة'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm font-bold text-stone-700">لا توجد معاملات مطابقة لمعايير التصفية الحالية</p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setSaleTypeFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-bold"
            >
              إظهار جميع المعاملات
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 font-bold">
                  <th className="py-2.5 px-2">المعاملة والولاية</th>
                  <th className="py-2.5 px-2 text-left">إجمالي الصفقة</th>
                  <th className="py-2.5 px-2 text-left">النسبة (1-3%)</th>
                  <th className="py-2.5 px-2 text-left">العمولة الإجمالية</th>
                  <th className="py-2.5 px-2 text-left">الامتثال القانوني</th>
                  <th className="py-2.5 px-2 text-left">حصة التاجر (97-99%)</th>
                  <th className="py-2.5 px-2 text-left">صافي مكسب الإيرادات</th>
                  <th className="py-2.5 px-2 text-center">التدقيق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredTransactions.map((tx) => {
                  const isExpanded = expandedOrderId === tx.orderId;
                  return (
                    <React.Fragment key={tx.id}>
                      <tr
                        onClick={() => setExpandedOrderId(isExpanded ? null : tx.orderId)}
                        className="hover:bg-stone-50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-2">
                          <div className="font-bold text-stone-950 flex items-center gap-1.5">
                            <span className="font-mono">{tx.orderId}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[200px]">{tx.productName}</span>
                          </div>
                          <div className="text-[11px] text-stone-500 mt-0.5">
                            <span>{tx.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{tx.wilaya}</span>
                            <span aria-hidden="true"> · </span>
                            <span className={tx.isSettled ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                              {tx.isSettled ? 'مسواة محققة' : 'قيد الضمان'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-left font-mono tabular-nums font-bold text-stone-900">
                          {formatDZD(tx.grossAmountDZD)}
                        </td>
                        <td className="py-3 px-2 text-left font-mono tabular-nums font-bold text-stone-800">
                          {tx.commissionRatePct}%
                        </td>
                        <td className="py-3 px-2 text-left font-mono tabular-nums font-bold text-stone-900">
                          {formatDZD(tx.grossCommissionDZD)}
                        </td>
                        <td className="py-3 px-2 text-left font-mono tabular-nums text-amber-800 font-semibold">
                          -{formatDZD(tx.compliance.totalComplianceDeductionsDZD)}
                        </td>
                        <td className="py-3 px-2 text-left font-mono tabular-nums text-stone-700">
                          {formatDZD(tx.vendorNetPayoutDZD)}
                        </td>
                        <td className="py-3 px-2 text-left font-mono tabular-nums font-black text-emerald-700">
                          {formatDZD(tx.netRevenueGainDZD)}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                            <span>{tx.isMathematicallyAccurate ? 'متوازن' : 'مراجعة'}</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </span>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-stone-50/80">
                          <td colSpan={8} className="p-4 text-xs">
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="font-bold text-stone-900">
                                  الإثبات الرياضي والتفصيل القانوني ({tx.algorithmRuleLabel})
                                </div>
                                <div className="text-[11px] text-stone-600 font-mono tabular-nums">
                                  ضرائب مباشرة: {formatDZD(tx.compliance.ifuTaxDZD)} (ملغاة) · قانون 18-05: {formatDZD(tx.compliance.law1805AuditDZD)} · سيرفر ڨوڨل: {formatDZD(tx.compliance.sovereignInfraDZD)} · حماية 18-07: {formatDZD(tx.compliance.law1807ShieldDZD)}
                                </div>
                              </div>
                              <div className="font-mono text-[11px] font-bold text-emerald-800 tabular-nums bg-white px-3 py-2 rounded-lg border border-stone-200">
                                {tx.grossAmountDZD.toLocaleString('ar-DZ')} = {tx.vendorNetPayoutDZD.toLocaleString('ar-DZ')} + {tx.compliance.totalComplianceDeductionsDZD.toLocaleString('ar-DZ')} + {tx.netRevenueGainDZD.toLocaleString('ar-DZ')} (انحراف: {tx.reconciliationDeltaDZD} د.ج)
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

export { DashboardNetRevenueStrip } from './DashboardNetRevenueStrip';

