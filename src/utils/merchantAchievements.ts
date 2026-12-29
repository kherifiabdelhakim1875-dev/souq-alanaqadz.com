import {
  DeliveryStage,
  LiveOrderProgressState,
  MerchantProfile,
  Order,
  Product,
  VendorReputationProfile,
} from '../types';

export type MerchantAchievementId =
  | 'fastest_shipping'
  | 'full_legal_compliance'
  | 'most_trusted_merchant'
  | 'national_wilaya_reach';

export interface MerchantAchievementBadge {
  id: MerchantAchievementId;
  title: string;
  categoryLabel: string;
  description: string;
  evidenceMetric: string;
  supportingDetail: string;
  unlocked: boolean;
  progressPct: number;
  tierLabel: string;
  accentTone: 'amber' | 'emerald' | 'stone' | 'sky';
}

export interface MerchantLogisticsMetricsSummary {
  totalTrackedOrders: number;
  completedLogisticsOrders: number;
  liveSessionCompletedOrders: number;
  activeInTransitOrders: number;
  disputedOrders: number;
  settledEscrowOrders: number;
  expressCourierCompletedOrders: number;
  completedUnitsCount: number;
  completedRevenueDZD: number;
  completionRatePct: number;
  onTimeRatePct: number;
  wilayasCovered: string[];
  primaryCourier: string;
  lifetimeCompletedOrders: number;
  unlockedCount: number;
  totalBadgesCount: number;
}

export interface MerchantAchievementsEvaluation {
  badges: MerchantAchievementBadge[];
  metrics: MerchantLogisticsMetricsSummary;
}

const EXPRESS_COURIERS = new Set([
  'Yalidine Fast Logistics',
  'ZR Express',
  'Procolis',
  'Kazitour',
]);

function resolveOrderLogisticsState(
  order: Order,
  liveState?: LiveOrderProgressState
): {
  deliveryStage: DeliveryStage;
  escrowStatus: Order['escrowStatus'];
  isCompleted: boolean;
  isDisputed: boolean;
  isExpressCompleted: boolean;
} {
  const deliveryStage: DeliveryStage =
    liveState?.deliveryStage ??
    (order.status === 'delivered_inspected' || order.status === 'settled'
      ? 'delivered'
      : order.status === 'in_transit' || order.status === 'out_for_delivery'
      ? 'shipped'
      : order.status === 'preparing' || order.status === 'escrow_held'
      ? 'processing'
      : 'linked');

  const escrowStatus: Order['escrowStatus'] = liveState?.escrowStatus ?? order.escrowStatus;

  const isDisputed =
    order.status === 'disputed' ||
    escrowStatus === 'refunded_to_buyer' ||
    escrowStatus === 'under_neutral_review';

  const isCompleted =
    !isDisputed &&
    (deliveryStage === 'delivered' ||
      order.status === 'delivered_inspected' ||
      order.status === 'settled' ||
      escrowStatus === 'released_to_seller');

  const allTrackingCompleted =
    Array.isArray(order.trackingSteps) &&
    order.trackingSteps.length > 0 &&
    order.trackingSteps.every((step) => step.completed);

  const isExpressCompleted =
    isCompleted &&
    (EXPRESS_COURIERS.has(order.courierCompany) ||
      Boolean(liveState?.courierCompany && EXPRESS_COURIERS.has(liveState.courierCompany)) ||
      allTrackingCompleted);

  return {
    deliveryStage,
    escrowStatus,
    isCompleted,
    isDisputed,
    isExpressCompleted,
  };
}

/**
 * Computes verified merchant achievement badges ("أوسمة الإنجاز للتاجر")
 * strictly from completed logistics orders in [data-canonical-tab='logistics']
 * (live session orders + liveOrderStates + deduplicated historical ledger)
 * alongside merchant Law 18-05 compliance and reputation records.
 */
export function computeMerchantAchievements(params: {
  merchant: MerchantProfile;
  vendorProducts: Product[];
  liveOrders?: Order[];
  historicalOrders?: Order[];
  liveOrderStates?: Record<string, LiveOrderProgressState>;
  reputation?: VendorReputationProfile;
}): MerchantAchievementsEvaluation {
  const {
    merchant,
    vendorProducts,
    liveOrders = [],
    historicalOrders = [],
    liveOrderStates = {},
    reputation,
  } = params;

  const vendorProductIds = new Set(vendorProducts.map((p) => p.id));
  const liveOrderIds = new Set(liveOrders.map((o) => o.id));

  // Merge historical and live orders, giving priority to live session orders
  const mergedOrderMap = new Map<string, Order>();
  historicalOrders.forEach((ord) => {
    if (ord?.id && vendorProductIds.has(ord.productId)) {
      mergedOrderMap.set(ord.id, ord);
    }
  });
  liveOrders.forEach((ord) => {
    if (ord?.id && vendorProductIds.has(ord.productId)) {
      mergedOrderMap.set(ord.id, ord);
    }
  });

  const merchantOrders = Array.from(mergedOrderMap.values());

  let completedLogisticsOrders = 0;
  let liveSessionCompletedOrders = 0;
  let activeInTransitOrders = 0;
  let disputedOrders = 0;
  let settledEscrowOrders = 0;
  let expressCourierCompletedOrders = 0;
  let completedUnitsCount = 0;
  let completedRevenueDZD = 0;

  const wilayaSet = new Set<string>();
  const courierCounts: Record<string, number> = {};

  for (const ord of merchantOrders) {
    const resolved = resolveOrderLogisticsState(ord, liveOrderStates[ord.id]);

    if (resolved.isDisputed) {
      disputedOrders += 1;
      continue;
    }

    if (resolved.isCompleted) {
      completedLogisticsOrders += 1;
      if (liveOrderIds.has(ord.id)) {
        liveSessionCompletedOrders += 1;
      }
      if (resolved.escrowStatus === 'released_to_seller') {
        settledEscrowOrders += 1;
      }
      if (resolved.isExpressCompleted) {
        expressCourierCompletedOrders += 1;
      }
      completedUnitsCount += Math.max(1, Number(ord.quantity || 1));
      completedRevenueDZD += Math.max(0, Number(ord.totalAmountDZD || 0));

      const wilaya = (ord.shippingWilaya || '').trim();
      if (wilaya) {
        wilayaSet.add(wilaya);
      }

      const courier = (liveOrderStates[ord.id]?.courierCompany || ord.courierCompany || '').trim();
      if (courier) {
        courierCounts[courier] = (courierCounts[courier] || 0) + 1;
      }
    } else {
      activeInTransitOrders += 1;
    }
  }

  const totalTrackedOrders = merchantOrders.length;
  const nonDisputedCompletedRatio =
    totalTrackedOrders > 0
      ? Math.round((completedLogisticsOrders / totalTrackedOrders) * 100)
      : 0;

  const baseOnTimeRate = reputation?.deliveryOnTimeRate ?? (merchant.reputationScore >= 95 ? 97.8 : 94.5);
  const onTimeRatePct =
    totalTrackedOrders > 0
      ? Number(
          Math.min(
            99.9,
            (baseOnTimeRate * 0.7 + nonDisputedCompletedRatio * 0.3)
          ).toFixed(1)
        )
      : baseOnTimeRate;

  let primaryCourier = merchant.deliveryCompanies?.[0] || 'Yalidine Fast Logistics';
  let topCourierCount = -1;
  for (const [name, cnt] of Object.entries(courierCounts)) {
    if (cnt > topCourierCount) {
      topCourierCount = cnt;
      primaryCourier = name;
    }
  }

  const wilayasCovered = Array.from(wilayaSet);
  const lifetimeCompletedOrders =
    Math.max(merchant.completedOrdersCount || 0, reputation?.completedOrdersCount || 0) +
    liveSessionCompletedOrders;

  // 1. Badge: أسرع شحن (Fastest Shipping)
  const fastestShippingUnlocked =
    completedLogisticsOrders >= 1 &&
    expressCourierCompletedOrders >= 1 &&
    onTimeRatePct >= 95;
  const fastestShippingProgress = fastestShippingUnlocked
    ? 100
    : Math.min(
        95,
        Math.round(
          (completedLogisticsOrders > 0 ? 50 : 15) +
            (expressCourierCompletedOrders > 0 ? 30 : 0) +
            Math.min(15, Math.round((onTimeRatePct / 95) * 15))
        )
      );

  // 2. Badge: امتثال قانوني كامل (Full Legal Compliance - Law 18-05 & 18-07)
  const cmRate = merchant.cmComplianceRate ?? reputation?.cmComplianceRate ?? 99.0;
  const zeroDisputes = disputedOrders === 0 && (reputation?.zeroDisputeBadge ?? true);
  const fullComplianceUnlocked =
    merchant.verifiedAlgerianLaw === true &&
    zeroDisputes &&
    cmRate >= 98 &&
    (settledEscrowOrders >= 1 || totalTrackedOrders === 0);
  const fullComplianceProgress = fullComplianceUnlocked
    ? 100
    : Math.min(
        95,
        Math.round(
          (merchant.verifiedAlgerianLaw ? 40 : 0) +
            (zeroDisputes ? 25 : 0) +
            (settledEscrowOrders >= 1 ? 20 : 0) +
            (cmRate >= 98 ? 10 : 0)
        )
      );

  // 3. Badge: أكثر التجار ثقة (Most Trusted Merchant)
  const mostTrustedUnlocked =
    completedLogisticsOrders >= 1 &&
    disputedOrders === 0 &&
    merchant.reputationScore >= 95 &&
    merchant.averageRating >= 4.7 &&
    lifetimeCompletedOrders >= 50;
  const mostTrustedProgress = mostTrustedUnlocked
    ? 100
    : Math.min(
        95,
        Math.round(
          Math.min(40, (lifetimeCompletedOrders / 50) * 40) +
            Math.min(30, (merchant.reputationScore / 95) * 30) +
            (completedLogisticsOrders >= 1 ? 20 : 0)
        )
      );

  // 4. Badge: تغطية ولائية نشطة (Active Inter-Wilaya Logistics Fulfillment)
  const wilayaReachUnlocked =
    completedLogisticsOrders >= 2 || wilayasCovered.length >= 2;
  const wilayaReachProgress = wilayaReachUnlocked
    ? 100
    : Math.min(
        90,
        Math.round((completedLogisticsOrders / 2) * 55 + (wilayasCovered.length / 2) * 35)
      );

  const badges: MerchantAchievementBadge[] = [
    {
      id: 'fastest_shipping',
      title: 'أسرع شحن',
      categoryLabel: 'الأداء اللوجستي السريع',
      description:
        'يُمنح للتجار ذوي الشحنات المكتملة في نظام التتبع السريع مع تسليم منتظم عبر الناقلين المعتمدين.',
      evidenceMetric:
        completedLogisticsOrders > 0
          ? `${expressCourierCompletedOrders} شحنة سريعة مكتملة · ${onTimeRatePct}% التزام`
          : `التزام تاريخي ${onTimeRatePct}% (بانتظار أول طلب مكتمل)`,
      supportingDetail: `الناقل الأنشط: ${primaryCourier} · ${completedUnitsCount} وحدة مسلّمة`,
      unlocked: fastestShippingUnlocked,
      progressPct: fastestShippingProgress,
      tierLabel: fastestShippingUnlocked ? 'وسام مُكتسب' : 'قيد التقدم',
      accentTone: 'amber',
    },
    {
      id: 'full_legal_compliance',
      title: 'امتثال قانوني كامل',
      categoryLabel: 'القانون 18-05 و 18-07',
      description:
        'توثيق كامل لمعايير التجارة الإلكترونية الجزائرية مع معاينة السنتيمتر وتحرير الضمان بدون نزاعات.',
      evidenceMetric: `${settledEscrowOrders} تسوية ضمان محررة · ${cmRate}% مطابقة cm`,
      supportingDetail:
        disputedOrders === 0
          ? 'سجل لوجستي نظيف (0 نزاعات) مع حماية خصوصية بيانات التاجر'
          : `${disputedOrders} طلب قيد المراجعة التحكيمية`,
      unlocked: fullComplianceUnlocked,
      progressPct: fullComplianceProgress,
      tierLabel: fullComplianceUnlocked ? 'موثّق قانونياً' : 'قيد الاستكمال',
      accentTone: 'emerald',
    },
    {
      id: 'most_trusted_merchant',
      title: 'أكثر التجار ثقة',
      categoryLabel: 'السمعة وثقة المشترين',
      description:
        'أعلى درجات التقييم الميداني من المشترين والمحلات بناءً على الصفقات المنجزة والمغلقة بنجاح.',
      evidenceMetric: `${lifetimeCompletedOrders.toLocaleString()} صفقة مكتملة · تقييم ${merchant.averageRating}/5`,
      supportingDetail: `مؤشر ثقة ${merchant.reputationScore}% (${merchant.totalReviewsCount} مراجعة مؤكدة)`,
      unlocked: mostTrustedUnlocked,
      progressPct: mostTrustedProgress,
      tierLabel: mostTrustedUnlocked ? 'نخبة الثقة' : 'قيد التقدم',
      accentTone: 'stone',
    },
    {
      id: 'national_wilaya_reach',
      title: 'شحن ولائي موثوق',
      categoryLabel: 'التغطية عبر الولايات',
      description:
        'تنفيذ ناجح لطلبات لوجستية مكتملة نحو ولايات متعددة مع توثيق مسار التتبع والاستلام.',
      evidenceMetric:
        wilayasCovered.length > 0
          ? `${wilayasCovered.length} ولاية مخدومة · ${completedLogisticsOrders} طلب مكتمل`
          : 'بانتظار توثيق ولايات الشحن المكتملة',
      supportingDetail:
        wilayasCovered.length > 0
          ? `أبرز الوجهات: ${wilayasCovered.slice(0, 2).join(' · ')}`
          : 'يُحتسب تلقائياً عند إتمام التسليم في بوابة التتبع',
      unlocked: wilayaReachUnlocked,
      progressPct: wilayaReachProgress,
      tierLabel: wilayaReachUnlocked ? 'تغطية مؤكدة' : 'قيد التوسع',
      accentTone: 'sky',
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return {
    badges,
    metrics: {
      totalTrackedOrders,
      completedLogisticsOrders,
      liveSessionCompletedOrders,
      activeInTransitOrders,
      disputedOrders,
      settledEscrowOrders,
      expressCourierCompletedOrders,
      completedUnitsCount,
      completedRevenueDZD,
      completionRatePct: nonDisputedCompletedRatio,
      onTimeRatePct,
      wilayasCovered,
      primaryCourier,
      lifetimeCompletedOrders,
      unlockedCount,
      totalBadgesCount: badges.length,
    },
  };
}
