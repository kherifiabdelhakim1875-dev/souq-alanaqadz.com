import { Order, Product, SaleType } from '../types';

export interface StoreBestsellerMetric {
  product: Product;
  rank: number;
  ordersCount: number;
  unitsSold: number;
  totalRevenueDZD: number;
  salesSharePercent: number;
  topWilaya: string;
  lastOrderedAt: string;
}

export interface StoreBestsellersSummary {
  bestsellers: StoreBestsellerMetric[];
  allRankedProducts: StoreBestsellerMetric[];
  totalHistoricalOrders: number;
  totalUnitsSold: number;
  totalRevenueDZD: number;
}

/**
 * Aggregates historical & live session orders by productId to rank a store's
 * best-selling products ("مفضلات المتجر") with full statutory accuracy.
 */
export function computeStoreBestsellers(
  storeProducts: Product[],
  liveOrders: Order[] = [],
  historicalOrders: Order[] = [],
  saleTypeFilter: 'all' | SaleType = 'all'
): StoreBestsellersSummary {
  const scopedProducts =
    saleTypeFilter === 'all'
      ? storeProducts
      : storeProducts.filter((p) => p.saleType === saleTypeFilter);

  if (scopedProducts.length === 0) {
    return {
      bestsellers: [],
      allRankedProducts: [],
      totalHistoricalOrders: 0,
      totalUnitsSold: 0,
      totalRevenueDZD: 0,
    };
  }

  // Deduplicate orders by ID, letting live session orders override historical baselines
  const mergedOrderMap = new Map<string, Order>();
  historicalOrders.forEach((ord) => {
    if (ord?.id) mergedOrderMap.set(ord.id, ord);
  });
  liveOrders.forEach((ord) => {
    if (ord?.id) mergedOrderMap.set(ord.id, ord);
  });

  const scopedProductIds = new Set(scopedProducts.map((p) => p.id));

  interface ProductAccumulator {
    ordersCount: number;
    unitsSold: number;
    totalRevenueDZD: number;
    wilayaCounts: Record<string, number>;
    lastOrderedAt: string;
  }

  const statsByProduct = new Map<string, ProductAccumulator>();

  for (const ord of mergedOrderMap.values()) {
    if (!scopedProductIds.has(ord.productId)) continue;
    // Exclude disputed or refunded orders from confirmed bestseller performance
    if (ord.status === 'disputed' || ord.escrowStatus === 'refunded_to_buyer') continue;

    const current = statsByProduct.get(ord.productId) || {
      ordersCount: 0,
      unitsSold: 0,
      totalRevenueDZD: 0,
      wilayaCounts: {},
      lastOrderedAt: ord.createdAt || '',
    };

    const qty = Math.max(1, Number(ord.quantity || 1));
    const rev = Math.max(0, Number(ord.totalAmountDZD || 0));
    const wilaya = (ord.shippingWilaya || '16 - الجزائر العاصمة').trim();

    current.ordersCount += 1;
    current.unitsSold += qty;
    current.totalRevenueDZD += rev;
    current.wilayaCounts[wilaya] = (current.wilayaCounts[wilaya] || 0) + qty;
    if (ord.createdAt && (!current.lastOrderedAt || ord.createdAt > current.lastOrderedAt)) {
      current.lastOrderedAt = ord.createdAt;
    }

    statsByProduct.set(ord.productId, current);
  }

  let totalHistoricalOrders = 0;
  let totalUnitsSold = 0;
  let totalRevenueDZD = 0;

  for (const acc of statsByProduct.values()) {
    totalHistoricalOrders += acc.ordersCount;
    totalUnitsSold += acc.unitsSold;
    totalRevenueDZD += acc.totalRevenueDZD;
  }

  const rankedRaw = scopedProducts
    .map((product) => {
      const acc = statsByProduct.get(product.id);
      const ordersCount = acc?.ordersCount ?? 0;
      const unitsSold = acc?.unitsSold ?? 0;
      const revenue = acc?.totalRevenueDZD ?? 0;

      let topWilaya = product.originWilaya;
      if (acc) {
        let bestCount = -1;
        for (const [wil, cnt] of Object.entries(acc.wilayaCounts)) {
          if (cnt > bestCount) {
            bestCount = cnt;
            topWilaya = wil;
          }
        }
      }

      const salesSharePercent =
        totalUnitsSold > 0 ? Math.round((unitsSold / totalUnitsSold) * 100) : 0;

      return {
        product,
        ordersCount,
        unitsSold,
        totalRevenueDZD: revenue,
        salesSharePercent,
        topWilaya,
        lastOrderedAt: acc?.lastOrderedAt || '',
      };
    })
    .sort((a, b) => {
      if (b.unitsSold !== a.unitsSold) return b.unitsSold - a.unitsSold;
      if (b.ordersCount !== a.ordersCount) return b.ordersCount - a.ordersCount;
      if (b.totalRevenueDZD !== a.totalRevenueDZD) return b.totalRevenueDZD - a.totalRevenueDZD;
      return b.product.stock - a.product.stock;
    });

  const allRankedProducts: StoreBestsellerMetric[] = rankedRaw.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  const bestsellers = allRankedProducts.filter((item) => item.ordersCount > 0).slice(0, 3);

  return {
    bestsellers,
    allRankedProducts,
    totalHistoricalOrders,
    totalUnitsSold,
    totalRevenueDZD,
  };
}
