import React, { useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  Store,
  Users,
  MapPin,
  ShieldCheck,
  Loader2,
  ArrowUpLeft,
  AlertCircle,
  Package,
} from 'lucide-react';
import { ALGERIAN_MERCHANT_PROFILES, ALGERIAN_WILAYAS } from '../data/mockData';
import { ClothingCategory, Order, Product } from '../types';
import { formatCurrencyPrice } from '../utils/currency';
import { maskPersonalOwnerName } from '../utils/algerianPrivacy';
import { safeReadJsonBody } from '../utils/safeFetchJson';

interface AiInternalMerchantBuyerSearchProps {
  products: Product[];
  orders?: Order[];
  onOpenStore?: (vendorId: string) => void;
}

interface RankedMerchantMatch {
  vendorId: string;
  matchScore: number;
  reasonAr: string;
}

interface RankedBuyerMatch {
  orderId: string;
  matchScore: number;
  reasonAr: string;
}

const ORDER_STATUS_LABELS: Record<Order['status'], string> = {
  escrow_held: 'طلب مسجل قيد التنسيق',
  preparing: 'قيد التحضير لدى البائع',
  in_transit: 'قيد الشحن',
  out_for_delivery: 'خرج للتسليم',
  delivered_inspected: 'تم التسليم والمعاينة',
  disputed: 'قيد المراجعة المباشرة',
  settled: 'مكتمل ومسوى',
};

const CATEGORY_LABELS_AR: Record<'all' | ClothingCategory, string> = {
  all: 'الكل',
  men: 'رجالي',
  women: 'نسائي',
  kids: 'أطفال',
};

const QUICK_PROMPTS = [
  'تجار جملة ملابس رجالية في سطيف',
  'مشترين فساتين أو عبايات نسائية في وهران',
  'ورشات ملابس أطفال متوفرة في المخزون',
  'طلبات تجزئة نشطة بالجزائر العاصمة',
];

export const AiInternalMerchantBuyerSearch: React.FC<AiInternalMerchantBuyerSearchProps> = ({
  products,
  orders = [],
  onOpenStore,
}) => {
  const [query, setQuery] = useState('');
  const [targetRole, setTargetRole] = useState<'both' | 'merchants' | 'buyers'>('both');
  const [wilaya, setWilaya] = useState('all');
  const [category, setCategory] = useState<'all' | ClothingCategory>('all');
  const [saleType, setSaleType] = useState<'all' | 'retail' | 'wholesale'>('all');

  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [engineUsed, setEngineUsed] = useState<string | null>(null);
  const [summaryAr, setSummaryAr] = useState<string | null>(null);
  const [merchantMatches, setMerchantMatches] = useState<RankedMerchantMatch[] | null>(null);
  const [buyerMatches, setBuyerMatches] = useState<RankedBuyerMatch[] | null>(null);

  // Build anonymized public merchant directory from live platform products + store profiles
  const platformMerchants = useMemo(() => {
    const map = new Map<
      string,
      {
        vendorId: string;
        storeName: string;
        wilaya: string;
        specialty: string;
        categories: Set<string>;
        saleTypes: Set<string>;
        productsCount: number;
        inStockCount: number;
        sampleItems: string[];
      }
    >();

    for (const profile of Object.values(ALGERIAN_MERCHANT_PROFILES)) {
      map.set(profile.id, {
        vendorId: profile.id,
        storeName: profile.storeName,
        wilaya: profile.wilaya || 'الجزائر',
        specialty: Array.isArray(profile.specialties) && profile.specialties.length > 0
          ? profile.specialties.join(' · ')
          : 'ملابس وأنسجة',
        categories: new Set(),
        saleTypes: new Set(),
        productsCount: 0,
        inStockCount: 0,
        sampleItems: [],
      });
    }

    for (const p of products) {
      const id = p.vendorId || 'v-01';
      if (!map.has(id)) {
        map.set(id, {
          vendorId: id,
          storeName: p.vendorName || 'متجر ملابس معتمد',
          wilaya: p.originWilaya || 'الجزائر',
          specialty: p.categoryLabel || 'ملابس وأنسجة',
          categories: new Set(),
          saleTypes: new Set(),
          productsCount: 0,
          inStockCount: 0,
          sampleItems: [],
        });
      }
      const entry = map.get(id)!;
      entry.productsCount += 1;
      if (Number(p.stock ?? 0) > 0) entry.inStockCount += 1;
      entry.categories.add(p.category);
      entry.saleTypes.add(p.saleType);
      if (entry.sampleItems.length < 4 && p.name) {
        entry.sampleItems.push(p.name);
      }
    }

    return Array.from(map.values()).map((m) => ({
      ...m,
      categories: Array.from(m.categories),
      saleTypes: Array.from(m.saleTypes),
    }));
  }, [products]);

  // Build masked buyer records from platform orders (no phone, no street address — Law 18-07)
  const platformBuyers = useMemo(() => {
    return orders.map((o) => ({
      orderId: o.id,
      buyerMasked: maskPersonalOwnerName(o.buyerName),
      wilaya: o.shippingWilaya || 'الجزائر',
      category: o.category || 'men',
      saleType: o.saleType || 'retail',
      productName: o.productName || 'طلب ملابس',
      amountDZD: Math.round(Number(o.totalAmountDZD) || 0),
      statusLabel: ORDER_STATUS_LABELS[o.status] || 'طلب داخل المنصة',
    }));
  }, [orders]);

  const merchantById = useMemo(() => {
    const rec: Record<string, typeof platformMerchants[number]> = {};
    for (const m of platformMerchants) rec[m.vendorId] = m;
    return rec;
  }, [platformMerchants]);

  const buyerByOrderId = useMemo(() => {
    const rec: Record<string, typeof platformBuyers[number]> = {};
    for (const b of platformBuyers) rec[b.orderId] = b;
    return rec;
  }, [platformBuyers]);

  const runSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery !== undefined ? overrideQuery : query).trim();
    if (overrideQuery !== undefined) setQuery(overrideQuery);
    setIsSearching(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai-internal-match-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          targetRole,
          wilaya,
          category,
          saleType,
          merchants: platformMerchants,
          buyers: platformBuyers,
        }),
      });
      const data = await safeReadJsonBody<any>(res);
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'تعذر تنفيذ البحث الذكي حالياً، يرجى المحاولة مجدداً.');
        return;
      }

      setEngineUsed(data.engine || 'local-ranking-fallback');
      setSummaryAr(data.summaryAr || null);
      setMerchantMatches(Array.isArray(data.merchants) ? data.merchants : []);
      setBuyerMatches(Array.isArray(data.buyers) ? data.buyers : []);
    } catch {
      setErrorMsg('تعذر الاتصال بمحرك البحث، يرجى التحقق من الشبكة والمحاولة مرة أخرى.');
    } finally {
      setIsSearching(false);
    }
  };

  const displayedMerchants = useMemo(() => {
    if (merchantMatches) {
      return merchantMatches
        .map((r) => ({ ...r, data: merchantById[r.vendorId] }))
        .filter((x) => Boolean(x.data));
    }
    if (targetRole === 'buyers') return [];
    return platformMerchants.slice(0, 6).map((m) => ({
      vendorId: m.vendorId,
      matchScore: 0,
      reasonAr: '',
      data: m,
    }));
  }, [merchantMatches, merchantById, platformMerchants, targetRole]);

  const displayedBuyers = useMemo(() => {
    if (buyerMatches) {
      return buyerMatches
        .map((r) => ({ ...r, data: buyerByOrderId[r.orderId] }))
        .filter((x) => Boolean(x.data));
    }
    if (targetRole === 'merchants') return [];
    return platformBuyers.slice(0, 6).map((b) => ({
      orderId: b.orderId,
      matchScore: 0,
      reasonAr: '',
      data: b,
    }));
  }, [buyerMatches, buyerByOrderId, platformBuyers, targetRole]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Search Card */}
      <section className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-stone-200">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-stone-950 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
              <span>بحث عن تجار ومشترين بالذكاء الاصطناعي داخل المنصة</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              يبحث داخل متاجر الملابس وطلبات المشترين المسجلة في المنصة فقط ويرتب النتائج حسب التطابق والولاية ونوع البيع (DZD).
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg shrink-0">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>حجب الخصوصية · القانون 18-07</span>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch();
          }}
          className="space-y-4"
        >
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="مثال: تجار جملة ملابس رجالية في سطيف أو مشترين فساتين في وهران..."
                className="w-full pr-10 pl-4 py-3 rounded-xl border border-stone-300 bg-stone-50 text-sm text-stone-950 focus:outline-none focus:border-stone-900 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جارٍ البحث الذكي...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>ابحث بالذكاء الاصطناعي</span>
                </>
              )}
            </button>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">الفئة المستهدفة:</span>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as 'both' | 'merchants' | 'buyers')}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
              >
                <option value="both">تجار ومشترون معاً</option>
                <option value="merchants">التجار والمتاجر فقط</option>
                <option value="buyers">المشترون والطلبات فقط</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">الولاية:</span>
              <select
                value={wilaya}
                onChange={(e) => setWilaya(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
              >
                <option value="all">كل الـ 58 ولاية</option>
                {ALGERIAN_WILAYAS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">قسم الملابس:</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'all' | ClothingCategory)}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
              >
                {(['all', 'men', 'women', 'kids'] as const).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS_AR[cat]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-stone-700 block">نوع البيع:</span>
              <select
                value={saleType}
                onChange={(e) => setSaleType(e.target.value as 'all' | 'retail' | 'wholesale')}
                className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold"
              >
                <option value="all">تجزئة وجملة</option>
                <option value="retail">تجزئة</option>
                <option value="wholesale">جملة</option>
              </select>
            </label>
          </div>

          {/* Quick prompts */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
            <span className="text-stone-500 font-bold">اقتراحات سريعة:</span>
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => void runSearch(qp)}
                className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold transition-colors cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>
        </form>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
            <span>{errorMsg}</span>
          </div>
        )}

        {summaryAr && (
          <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="font-semibold leading-relaxed">{summaryAr}</p>
            {engineUsed && (
              <span className="text-[10px] font-bold text-stone-700 bg-white border border-amber-200 px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap">
                {engineUsed === 'gemini-4-hydrogen' ? 'مطابقة بالذكاء الاصطناعي' : 'ترتيب محلي فوري'}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Merchants Column */}
        {targetRole !== 'buyers' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-base font-black text-stone-950 flex items-center gap-2">
                <Store className="w-4 h-4 text-emerald-700" />
                <span>التجار والمتاجر المطابقة ({displayedMerchants.length})</span>
              </h3>
              <span className="text-[11px] text-stone-500">اسم المتجر والولاية فقط</span>
            </div>

            {displayedMerchants.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 text-center text-xs text-stone-500">
                لا توجد متاجر مطابقة لهذه المعايير حالياً.
              </div>
            ) : (
              <div className="space-y-3">
                {displayedMerchants.map(({ vendorId, matchScore, reasonAr, data }) => (
                  <article
                    key={vendorId}
                    className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-sm font-black text-stone-950 truncate">
                          {data.storeName}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-600">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-stone-400" />
                            {data.wilaya}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Package className="w-3 h-3 text-stone-400" />
                            {data.inStockCount > 0
                              ? `${data.inStockCount} قطع متوفرة`
                              : 'نفذت الكمية حالياً'}
                          </span>
                        </div>
                      </div>
                      {matchScore > 0 && (
                        <span className="text-xs font-black font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg shrink-0">
                          {matchScore}%
                        </span>
                      )}
                    </div>

                    {data.specialty && (
                      <p className="text-xs text-stone-700 leading-relaxed">{data.specialty}</p>
                    )}

                    {reasonAr && (
                      <p className="text-[11px] text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 font-semibold">
                        {reasonAr}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 text-xs">
                      <span className="text-[11px] text-stone-500">
                        {data.productsCount} منتج معروض
                      </span>
                      {onOpenStore && (
                        <button
                          type="button"
                          onClick={() => onOpenStore(vendorId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <span>زيارة المتجر</span>
                          <ArrowUpLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Buyers Column */}
        {targetRole !== 'merchants' && (
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-base font-black text-stone-950 flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-700" />
                <span>المشترون والطلبات داخل المنصة ({displayedBuyers.length})</span>
              </h3>
              <span className="text-[11px] text-stone-500">هوية وهاتف محجوبان (18-07)</span>
            </div>

            {displayedBuyers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 text-center text-xs text-stone-500">
                لا توجد طلبات مشترين مطابقة لهذه المعايير حالياً.
              </div>
            ) : (
              <div className="space-y-3">
                {displayedBuyers.map(({ orderId, matchScore, reasonAr, data }) => (
                  <article
                    key={orderId}
                    className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <h4 className="text-sm font-black text-stone-950 truncate">
                          {data.buyerMasked}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-600">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-stone-400" />
                            {data.wilaya}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{data.saleType === 'wholesale' ? 'جملة' : 'تجزئة'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{data.orderId}</span>
                        </div>
                      </div>
                      {matchScore > 0 && (
                        <span className="text-xs font-black font-mono text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg shrink-0">
                          {matchScore}%
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-800 font-semibold leading-relaxed">
                      {data.productName}
                    </p>

                    {reasonAr && (
                      <p className="text-[11px] text-stone-800 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 font-medium">
                        {reasonAr}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 text-[11px]">
                      <span className="text-stone-600 font-semibold">{data.statusLabel}</span>
                      <strong className="font-mono text-stone-950">
                        {formatCurrencyPrice(data.amountDZD, 'DZD').formatted}
                      </strong>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      <p className="text-[11px] text-stone-500 text-center leading-relaxed">
        تعمل المنصة كوسيط تقني للربط البرمجي فقط؛ جميع أرقام الهواتف، العناوين التفصيلية، والحسابات البنكية أو البريدية محجوبة تلقائياً وفق القانون الجزائري 18-07.
      </p>
    </div>
  );
};
