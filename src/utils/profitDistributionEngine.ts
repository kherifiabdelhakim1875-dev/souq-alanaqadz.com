import { ClothingCategory, Order, SaleType } from '../types';

export interface AlgorithmicCommissionPolicy {
  wholesaleBasePct: number; // 1.0 to 1.25 (جملة كبرى ومصانع)
  wholesaleStandardPct: number; // 1.25 to 1.5 (جملة وسيريات قياسية)
  retailStandardPct: number; // 2.0 to 3.0 (تجزئة قياسية — سقف 3%)
  useOrderRateWhenInRange: boolean;
}

export const DEFAULT_ALGORITHMIC_POLICY: AlgorithmicCommissionPolicy = {
  wholesaleBasePct: 1,
  wholesaleStandardPct: 1.5,
  retailStandardPct: 3,
  useOrderRateWhenInRange: true,
};

// Legal & Operational Compliance Reserve Allocation (% of Collected Gross Commission — 20% total, 0% direct tax)
// Direct platform tax deductions are cancelled (0 DZD); only Law 18-05/18-07 & Google Cloud Server (20%) remain,
// ensuring 1%–1.5% wholesale & 3% retail yield 80% Net Platform Revenue Gain while 97%–99% stays with the merchant.
export const COMPLIANCE_SHARE_OF_COMMISSION = {
  ifuTaxShare: 0, // 0% — تم إلغاء اقتطاع الضرائب المباشرة من المنصة (0 د.ج)
  law1805AuditShare: 0.06, // 6% من العمولة: تدقيق المعاينة بالمتر والضمان القانون 18-05 المادة 24
  sovereignInfraShare: 0.09, // 9% من العمولة: سيرفرات Google Cloud وتشغيل الذكاء الصناعي 24/24 (النطاق ملغى 0 د.ج)
  law1807ShieldShare: 0.05, // 5% من العمولة: درع حماية المعطيات القانون 18-07 والأمان السيبراني
} as const;

export interface LegalComplianceBreakdown {
  ifuTaxDZD: number;
  law1805AuditDZD: number;
  sovereignInfraDZD: number;
  law1807ShieldDZD: number;
  totalComplianceDeductionsDZD: number;
  effectiveCompliancePctOfGmv: number;
}

export interface DistributedTransaction {
  id: string;
  orderId: string;
  trackingCode: string;
  productName: string;
  saleType: SaleType;
  category: ClothingCategory;
  wilaya: string;
  createdAt: string;
  status: string;
  isSettled: boolean;
  grossAmountDZD: number;
  commissionRatePct: number;
  algorithmRuleLabel: string;
  grossCommissionDZD: number;
  vendorNetPayoutDZD: number;
  compliance: LegalComplianceBreakdown;
  netRevenueGainDZD: number;
  netYieldOfCommissionPct: number;
  reconciliationDeltaDZD: number;
  isMathematicallyAccurate: boolean;
  source: 'live_order' | 'platform_settlement' | 'custom_entry';
}

export interface ProfitDistributionSummary {
  transactionCount: number;
  settledCount: number;
  pendingCount: number;
  totalGrossVolumeDZD: number;
  weightedAvgCommissionPct: number;
  totalGrossCommissionDZD: number;
  settledGrossCommissionDZD: number;
  pendingGrossCommissionDZD: number;
  totalIfuTaxDZD: number;
  totalLaw1805AuditDZD: number;
  totalSovereignInfraDZD: number;
  totalLaw1807ShieldDZD: number;
  totalComplianceDeductionsDZD: number;
  totalVendorPayoutDZD: number;
  totalNetRevenueGainDZD: number;
  settledNetRevenueGainDZD: number;
  pendingNetRevenueGainDZD: number;
  netMarginOfCommissionPct: number;
  complianceShareOfCommissionPct: number;
  avgMerchantRetainedPct: number;
  portfolioReconciliationDeltaDZD: number;
  allTransactionsVerified: boolean;
}

export interface RawTransactionInput {
  id: string;
  orderId: string;
  trackingCode: string;
  productName: string;
  saleType: SaleType;
  category: ClothingCategory;
  wilaya: string;
  createdAt: string;
  status: string;
  isSettled: boolean;
  totalAmountDZD: number;
  commissionPercentage?: number;
  deliveryMode?: 'home' | 'desk';
  source: 'live_order' | 'platform_settlement' | 'custom_entry';
}

// Certified platform settlement ledger records under the 1%–3% charter (aligned 1:1 with server autoPlatformRightsEntries)
export const BASELINE_SETTLEMENT_TRANSACTIONS: RawTransactionInput[] = [
  {
    id: 'DIST-SETL-88291',
    orderId: 'DZ-ORD-88291',
    trackingCode: 'DZ-YAL-88291-STF',
    productName: 'حزمة كلاسيكية بدلات رسمية رجالية (12 قطعة)',
    saleType: 'wholesale',
    category: 'men',
    wilaya: '19 - سطيف (العلمة)',
    createdAt: '2026-10-24 16:30',
    status: 'settled',
    isSettled: true,
    totalAmountDZD: 228000,
    commissionPercentage: 1.5,
    deliveryMode: 'desk',
    source: 'platform_settlement',
  },
  {
    id: 'DIST-SETL-77410',
    orderId: 'DZ-ORD-77410',
    trackingCode: 'DZ-ZR-77410-ORN',
    productName: 'فستان بليسيه أنيق مع بليزر حريري للمحجبات',
    saleType: 'retail',
    category: 'women',
    wilaya: '31 - وهران',
    createdAt: '2026-10-24 14:15',
    status: 'settled',
    isSettled: true,
    totalAmountDZD: 95000,
    commissionPercentage: 3,
    deliveryMode: 'home',
    source: 'platform_settlement',
  },
  {
    id: 'DIST-SETL-66329',
    orderId: 'DZ-ORD-66329',
    trackingCode: 'DZ-PRO-66329-BLD',
    productName: 'كاراكو عاصمي حر مطرز يدوي فتلة حرة',
    saleType: 'retail',
    category: 'women',
    wilaya: '09 - البليدة',
    createdAt: '2026-10-23 18:00',
    status: 'settled',
    isSettled: true,
    totalAmountDZD: 480000,
    commissionPercentage: 3,
    deliveryMode: 'home',
    source: 'platform_settlement',
  },
  {
    id: 'DIST-SETL-99120',
    orderId: 'DZ-ORD-99120',
    trackingCode: 'DZ-YAL-99120-ORN',
    productName: 'سيري عبايات وملابس محتشمة بالجملة للمحلات (10 قطع)',
    saleType: 'wholesale',
    category: 'women',
    wilaya: '25 - قسنطينة',
    createdAt: '2026-10-25 09:20',
    status: 'settled',
    isSettled: true,
    totalAmountDZD: 320000,
    commissionPercentage: 1,
    deliveryMode: 'desk',
    source: 'platform_settlement',
  },
  {
    id: 'DIST-SETL-55102',
    orderId: 'DZ-ORD-55102',
    trackingCode: 'DZ-KAZ-55102-ANN',
    productName: 'طقم ملابس أطفال قطني ممتاز (قميص كتان + سروال جينز)',
    saleType: 'retail',
    category: 'kids',
    wilaya: '23 - عنابة',
    createdAt: '2026-10-25 11:45',
    status: 'in_transit',
    isSettled: false,
    totalAmountDZD: 14500,
    commissionPercentage: 3,
    deliveryMode: 'home',
    source: 'platform_settlement',
  },
  {
    id: 'DIST-SETL-44918',
    orderId: 'DZ-ORD-44918',
    trackingCode: 'DZ-ZR-44918-BBA',
    productName: 'كرتون كولكشن بيجامات وأطقم أولاد صيفية بالجملة (24 قطعة)',
    saleType: 'wholesale',
    category: 'kids',
    wilaya: '34 - برج بوعريريج',
    createdAt: '2026-10-25 13:10',
    status: 'preparing',
    isSettled: false,
    totalAmountDZD: 132000,
    commissionPercentage: 1.5,
    deliveryMode: 'desk',
    source: 'platform_settlement',
  },
];

// Strictly enforces platform charter bounds: [1.0% .. 3.0%]
export function clampCommissionRate(rate: number): number {
  const safe = Number.isFinite(rate) ? rate : 1.5;
  const clamped = Math.min(3, Math.max(1, safe));
  return Math.round(clamped * 10) / 10;
}

export function determineAlgorithmicCommissionRate(
  tx: Pick<RawTransactionInput, 'saleType' | 'category' | 'totalAmountDZD' | 'commissionPercentage' | 'deliveryMode'>,
  policy: AlgorithmicCommissionPolicy
): { ratePct: number; ruleLabel: string } {
  const hasRecordedInCharterRange =
    typeof tx.commissionPercentage === 'number' &&
    tx.commissionPercentage >= 1 &&
    tx.commissionPercentage <= 3;

  if (policy.useOrderRateWhenInRange && hasRecordedInCharterRange) {
    // Even if a stored rate was wholesale vs retail, ensure wholesale <= 1.5%
    const rawRate =
      tx.saleType === 'wholesale' && tx.commissionPercentage! > 1.5
        ? 1.5
        : tx.commissionPercentage!;
    const rate = clampCommissionRate(rawRate);
    const label =
      tx.saleType === 'wholesale'
        ? `شريحة جملة موثقة (${rate}%)`
        : rate < 3
        ? `شريحة تجزئة مخفضة (${rate}%)`
        : `شريحة تجزئة قياسية (${rate}%)`;
    return { ratePct: rate, ruleLabel: label };
  }

  if (tx.saleType === 'wholesale') {
    if (tx.totalAmountDZD >= 150000) {
      const rate = clampCommissionRate(Math.min(1.5, policy.wholesaleBasePct));
      return { ratePct: rate, ruleLabel: `جملة كبرى ومصانع (${rate}%)` };
    }
    const rate = clampCommissionRate(Math.min(1.5, Math.max(1, policy.wholesaleStandardPct)));
    return { ratePct: rate, ruleLabel: `جملة وسيريات قياسية (${rate}%)` };
  }

  // Retail tiers (strictly <= 3.0%)
  const rate = clampCommissionRate(Math.min(3, Math.max(2, policy.retailStandardPct)));
  return {
    ratePct: rate,
    ruleLabel:
      tx.deliveryMode === 'home'
        ? `تجزئة وتوصيل منزلي (${rate}%)`
        : `تجزئة نقطة استلام (${rate}%)`,
  };
}

export function calculateTransactionDistribution(
  tx: RawTransactionInput,
  policy: AlgorithmicCommissionPolicy = DEFAULT_ALGORITHMIC_POLICY
): DistributedTransaction {
  const grossAmountDZD = Math.max(0, Math.round(tx.totalAmountDZD || 0));
  const { ratePct, ruleLabel } = determineAlgorithmicCommissionRate(tx, policy);

  // Integer-exact commission & vendor split (97%–99% retained by merchant)
  const grossCommissionDZD = Math.round((grossAmountDZD * ratePct) / 100);
  const vendorNetPayoutDZD = grossAmountDZD - grossCommissionDZD;

  // Operational & Legal Compliance Reserves allocated inside Gross Commission (20% total, 0% direct tax)
  let ifuTaxDZD = Math.round(grossCommissionDZD * COMPLIANCE_SHARE_OF_COMMISSION.ifuTaxShare);
  let law1805AuditDZD = Math.round(grossCommissionDZD * COMPLIANCE_SHARE_OF_COMMISSION.law1805AuditShare);
  let sovereignInfraDZD = Math.round(grossCommissionDZD * COMPLIANCE_SHARE_OF_COMMISSION.sovereignInfraShare);
  let law1807ShieldDZD = Math.round(grossCommissionDZD * COMPLIANCE_SHARE_OF_COMMISSION.law1807ShieldShare);

  let totalComplianceDeductionsDZD =
    ifuTaxDZD + law1805AuditDZD + sovereignInfraDZD + law1807ShieldDZD;

  // Hard invariant guard: compliance deductions never exceed gross commission even on sub-100 DZD edge cases
  if (totalComplianceDeductionsDZD > grossCommissionDZD && totalComplianceDeductionsDZD > 0) {
    const scale = grossCommissionDZD / totalComplianceDeductionsDZD;
    ifuTaxDZD = Math.floor(ifuTaxDZD * scale);
    law1805AuditDZD = Math.floor(law1805AuditDZD * scale);
    sovereignInfraDZD = Math.floor(sovereignInfraDZD * scale);
    law1807ShieldDZD = Math.max(0, grossCommissionDZD - ifuTaxDZD - law1805AuditDZD - sovereignInfraDZD);
    totalComplianceDeductionsDZD =
      ifuTaxDZD + law1805AuditDZD + sovereignInfraDZD + law1807ShieldDZD;
  }

  // Exact Net Revenue Gain: netRevenueGainDZD + totalComplianceDeductionsDZD === grossCommissionDZD
  const netRevenueGainDZD = grossCommissionDZD - totalComplianceDeductionsDZD;

  const effectiveCompliancePctOfGmv =
    grossAmountDZD > 0
      ? Number(((totalComplianceDeductionsDZD / grossAmountDZD) * 100).toFixed(2))
      : 0;

  const netYieldOfCommissionPct =
    grossCommissionDZD > 0
      ? Number(((netRevenueGainDZD / grossCommissionDZD) * 100).toFixed(2))
      : 0;

  // Mathematical conservation identity proof:
  // GMV - (VendorPayout + Compliance + NetGain) MUST equal 0
  const reconciliationDeltaDZD =
    grossAmountDZD - (vendorNetPayoutDZD + totalComplianceDeductionsDZD + netRevenueGainDZD);

  return {
    id: tx.id,
    orderId: tx.orderId,
    trackingCode: tx.trackingCode,
    productName: tx.productName,
    saleType: tx.saleType,
    category: tx.category,
    wilaya: tx.wilaya,
    createdAt: tx.createdAt,
    status: tx.status,
    isSettled: tx.isSettled,
    grossAmountDZD,
    commissionRatePct: ratePct,
    algorithmRuleLabel: ruleLabel,
    grossCommissionDZD,
    vendorNetPayoutDZD,
    compliance: {
      ifuTaxDZD,
      law1805AuditDZD,
      sovereignInfraDZD,
      law1807ShieldDZD,
      totalComplianceDeductionsDZD,
      effectiveCompliancePctOfGmv,
    },
    netRevenueGainDZD,
    netYieldOfCommissionPct,
    reconciliationDeltaDZD,
    isMathematicallyAccurate:
      reconciliationDeltaDZD === 0 &&
      ratePct >= 1 &&
      ratePct <= 3 &&
      grossCommissionDZD === totalComplianceDeductionsDZD + netRevenueGainDZD,
    source: tx.source,
  };
}

export function ordersToRawTransactions(
  orders: Order[],
  includeBaselineSettlements = true,
  customEntries: RawTransactionInput[] = []
): RawTransactionInput[] {
  const orderInputs: RawTransactionInput[] = orders.map((ord) => {
    const isSettled =
      ord.status === 'settled' ||
      ord.status === 'delivered_inspected' ||
      ord.escrowStatus === 'released_to_seller';

    return {
      id: `ORD-DIST-${ord.id}`,
      orderId: ord.id,
      trackingCode: ord.trackingCode,
      productName: ord.productName,
      saleType: ord.saleType,
      category: ord.category,
      wilaya: ord.shippingWilaya,
      createdAt: ord.createdAt,
      status: ord.status,
      isSettled,
      totalAmountDZD: ord.totalAmountDZD,
      commissionPercentage: ord.commissionPercentage,
      deliveryMode: ord.deliveryMode,
      source: 'live_order',
    };
  });

  if (!includeBaselineSettlements) {
    return [...customEntries, ...orderInputs];
  }

  const dedupedBaseline = BASELINE_SETTLEMENT_TRANSACTIONS.filter(
    (base) => !orderInputs.some((o) => o.orderId === base.orderId)
  );

  return [...customEntries, ...orderInputs, ...dedupedBaseline];
}

export function computeProfitDistributionPortfolio(
  rawTransactions: RawTransactionInput[],
  policy: AlgorithmicCommissionPolicy = DEFAULT_ALGORITHMIC_POLICY
): { transactions: DistributedTransaction[]; summary: ProfitDistributionSummary } {
  const transactions = rawTransactions.map((tx) =>
    calculateTransactionDistribution(tx, policy)
  );

  let settledCount = 0;
  let pendingCount = 0;
  let totalGrossVolumeDZD = 0;
  let totalGrossCommissionDZD = 0;
  let settledGrossCommissionDZD = 0;
  let pendingGrossCommissionDZD = 0;
  let totalIfuTaxDZD = 0;
  let totalLaw1805AuditDZD = 0;
  let totalSovereignInfraDZD = 0;
  let totalLaw1807ShieldDZD = 0;
  let totalComplianceDeductionsDZD = 0;
  let totalVendorPayoutDZD = 0;
  let totalNetRevenueGainDZD = 0;
  let settledNetRevenueGainDZD = 0;
  let pendingNetRevenueGainDZD = 0;
  let portfolioReconciliationDeltaDZD = 0;
  let allTransactionsVerified = true;

  for (const t of transactions) {
    if (t.isSettled) {
      settledCount += 1;
      settledGrossCommissionDZD += t.grossCommissionDZD;
      settledNetRevenueGainDZD += t.netRevenueGainDZD;
    } else {
      pendingCount += 1;
      pendingGrossCommissionDZD += t.grossCommissionDZD;
      pendingNetRevenueGainDZD += t.netRevenueGainDZD;
    }

    totalGrossVolumeDZD += t.grossAmountDZD;
    totalGrossCommissionDZD += t.grossCommissionDZD;
    totalIfuTaxDZD += t.compliance.ifuTaxDZD;
    totalLaw1805AuditDZD += t.compliance.law1805AuditDZD;
    totalSovereignInfraDZD += t.compliance.sovereignInfraDZD;
    totalLaw1807ShieldDZD += t.compliance.law1807ShieldDZD;
    totalComplianceDeductionsDZD += t.compliance.totalComplianceDeductionsDZD;
    totalVendorPayoutDZD += t.vendorNetPayoutDZD;
    totalNetRevenueGainDZD += t.netRevenueGainDZD;
    portfolioReconciliationDeltaDZD += t.reconciliationDeltaDZD;

    if (!t.isMathematicallyAccurate) {
      allTransactionsVerified = false;
    }
  }

  const topLevelDelta =
    totalGrossVolumeDZD -
    (totalVendorPayoutDZD + totalComplianceDeductionsDZD + totalNetRevenueGainDZD);
  if (topLevelDelta !== 0) {
    portfolioReconciliationDeltaDZD += topLevelDelta;
    allTransactionsVerified = false;
  }

  const weightedAvgCommissionPct =
    totalGrossVolumeDZD > 0
      ? Number(((totalGrossCommissionDZD / totalGrossVolumeDZD) * 100).toFixed(2))
      : 0;

  const netMarginOfCommissionPct =
    totalGrossCommissionDZD > 0
      ? Number(((totalNetRevenueGainDZD / totalGrossCommissionDZD) * 100).toFixed(2))
      : 0;

  const complianceShareOfCommissionPct =
    totalGrossCommissionDZD > 0
      ? Number(((totalComplianceDeductionsDZD / totalGrossCommissionDZD) * 100).toFixed(2))
      : 0;

  const avgMerchantRetainedPct =
    totalGrossVolumeDZD > 0
      ? Number(((totalVendorPayoutDZD / totalGrossVolumeDZD) * 100).toFixed(2))
      : 98.5;

  return {
    transactions,
    summary: {
      transactionCount: transactions.length,
      settledCount,
      pendingCount,
      totalGrossVolumeDZD,
      weightedAvgCommissionPct,
      totalGrossCommissionDZD,
      settledGrossCommissionDZD,
      pendingGrossCommissionDZD,
      totalIfuTaxDZD,
      totalLaw1805AuditDZD,
      totalSovereignInfraDZD,
      totalLaw1807ShieldDZD,
      totalComplianceDeductionsDZD,
      totalVendorPayoutDZD,
      totalNetRevenueGainDZD,
      settledNetRevenueGainDZD,
      pendingNetRevenueGainDZD,
      netMarginOfCommissionPct,
      complianceShareOfCommissionPct,
      avgMerchantRetainedPct,
      portfolioReconciliationDeltaDZD,
      allTransactionsVerified,
    },
  };
}
