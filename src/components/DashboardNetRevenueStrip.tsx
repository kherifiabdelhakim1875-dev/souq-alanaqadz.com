import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpLeft, TrendingUp } from 'lucide-react';
import { Order } from '../types';
import {
  DEFAULT_ALGORITHMIC_POLICY,
  RawTransactionInput,
  computeProfitDistributionPortfolio,
  ordersToRawTransactions
} from '../utils/profitDistributionEngine';

const CUSTOM_TX_STORAGE_KEY = 'dz_profit_distribution_custom_tx_v2';

const formatDZD = (val: number): string => `${Math.round(val).toLocaleString('ar-DZ')} د.ج`;

export interface DashboardNetRevenueStripProps {
  orders: Order[];
  onOpenHub: () => void;
}

export const DashboardNetRevenueStrip: React.FC<DashboardNetRevenueStripProps> = ({
  orders,
  onOpenHub
}) => {
  const [customTransactions, setCustomTransactions] = useState<RawTransactionInput[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem(CUSTOM_TX_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage error
    }
    return [];
  });

  useEffect(() => {
    const syncCustomTxs = () => {
      try {
        const saved = localStorage.getItem(CUSTOM_TX_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setCustomTransactions(Array.isArray(parsed) ? parsed : []);
        } else {
          setCustomTransactions([]);
        }
      } catch {
        // ignore storage error
      }
    };
    window.addEventListener('storage', syncCustomTxs);
    window.addEventListener('dz_profit_distribution_updated', syncCustomTxs);
    return () => {
      window.removeEventListener('storage', syncCustomTxs);
      window.removeEventListener('dz_profit_distribution_updated', syncCustomTxs);
    };
  }, []);

  const summary = useMemo(() => {
    const raw = ordersToRawTransactions(orders, true, customTransactions);
    return computeProfitDistributionPortfolio(raw, DEFAULT_ALGORITHMIC_POLICY).summary;
  }, [orders, customTransactions]);

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 mb-2"
      dir="rtl"
      aria-label="ملخص صافي مكاسب الإيرادات وتوزيع العمولات الخوارزمي"
    >
      <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              <span className="inline-flex items-center gap-1.5 font-bold text-stone-900 text-sm">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                <span>توزيع الأرباح الموحد (1%–1.5% جملة · 3% تجزئة)</span>
              </span>
              <span>·</span>
              <span>{summary.transactionCount} معاملة محققة رياضياً</span>
              <span>·</span>
              <span className="text-emerald-700 font-semibold">
                انحراف المطابقة: {summary.portfolioReconciliationDeltaDZD} د.ج
              </span>
            </div>
            <p className="text-xs text-stone-600">
              عمولة ميثاق المنصة (1%–3% فقط) مع عزل تلقائي للالتزامات القانونية (IFU · 18-05 · .dz · 18-07) وبقاء 97%–99% للتاجر — مدمج داخل الخزينة المركزية الموحدة.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
              <div className="text-[11px] font-semibold text-emerald-800">صافي مكاسب المنصة</div>
              <div className="text-base sm:text-lg font-black text-emerald-900 font-mono tabular-nums">
                {formatDZD(summary.totalNetRevenueGainDZD)}
              </div>
              <div className="text-[10px] text-emerald-700 font-mono tabular-nums">
                محصل فعلياً: {formatDZD(summary.settledNetRevenueGainDZD)}
              </div>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
              <div className="text-[11px] font-semibold text-stone-600">العمولة الإجمالية (1%–3%)</div>
              <div className="text-sm sm:text-base font-bold text-stone-900 font-mono tabular-nums">
                {formatDZD(summary.totalGrossCommissionDZD)}
              </div>
              <div className="text-[10px] text-stone-500 font-mono tabular-nums">
                متوسط النسبة: {summary.weightedAvgCommissionPct}%
              </div>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
              <div className="text-[11px] font-semibold text-stone-600">مستحقات التجار الصافية</div>
              <div className="text-sm sm:text-base font-bold text-emerald-800 font-mono tabular-nums">
                {formatDZD(summary.totalVendorPayoutDZD)}
              </div>
              <div className="text-[10px] text-stone-500 tabular-nums">({summary.avgMerchantRetainedPct}% صافي للتاجر)</div>
            </div>

            <button
              type="button"
              onClick={onOpenHub}
              className="h-full min-h-[58px] px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>فتح الخزينة والتوزيع الموحد</span>
              <ArrowUpLeft className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
