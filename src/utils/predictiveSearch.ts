import { ALGERIAN_MERCHANT_PROFILES } from '../data/mockData';
import { MerchantProfile, Product } from '../types';
import {
  normalizeArabicText,
  getArabicTokenVariants,
  parseVoiceSearchIntent,
} from './voiceSearchParser';

export interface PredictiveStoreSuggestion {
  kind: 'store';
  vendorId: string;
  storeName: string;
  wilaya: string;
  specialty: string;
  productsCount: number;
  rating: number;
  verifiedAlgerianLaw: boolean;
  score: number;
}

export interface PredictiveProductSuggestion {
  kind: 'product';
  product: Product;
  score: number;
}

export interface PredictiveSearchResults {
  stores: PredictiveStoreSuggestion[];
  products: PredictiveProductSuggestion[];
  prohibitedKeyword?: string;
}

export const PREDICTIVE_QUICK_PROMPTS: Array<{ label: string; query: string }> = [
  { label: 'أتيليه المتيجة', query: 'أتيليه المتيجة' },
  { label: 'مؤسسة الهضاب', query: 'مؤسسة الهضاب' },
  { label: 'كاراكو عاصمي', query: 'كاراكو' },
  { label: 'قمصان قطن', query: 'قميص قطن' },
  { label: 'فساتين صيفية', query: 'فستان' },
  { label: 'أطقم أطفال', query: 'أطفال' },
];

function computeTextMatchScore(rawFields: { primary: string; secondary: string }, query: string): number {
  const normQuery = normalizeArabicText(query);
  if (!normQuery) return 0;

  const primaryNorm = normalizeArabicText(rawFields.primary);
  const secondaryNorm = normalizeArabicText(rawFields.secondary);
  const fullNorm = `${primaryNorm} ${secondaryNorm}`.trim();

  let score = 0;

  if (primaryNorm === normQuery) {
    score += 40;
  } else if (primaryNorm.startsWith(normQuery)) {
    score += 28;
  } else if (primaryNorm.includes(normQuery)) {
    score += 18;
  } else if (secondaryNorm.includes(normQuery)) {
    score += 10;
  }

  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);
  if (tokens.length === 0) {
    return primaryNorm.includes(normQuery) ? 20 : secondaryNorm.includes(normQuery) ? 8 : 0;
  }

  let matchedTokenCount = 0;
  for (const tok of tokens) {
    const variants = getArabicTokenVariants(tok);
    const inPrimary = variants.some((v) => primaryNorm.includes(v));
    const inFull = inPrimary || variants.some((v) => fullNorm.includes(v));
    if (inFull) {
      matchedTokenCount += 1;
      score += inPrimary ? 10 : 5;
      if (variants.some((v) => primaryNorm.split(' ').some((w) => w.startsWith(v)))) {
        score += 4;
      }
    }
  }

  if (matchedTokenCount === 0) return 0;
  if (matchedTokenCount === tokens.length) score += 12;

  return score;
}

export function buildPredictiveSuggestions(
  query: string,
  products: Product[],
  options?: { maxStores?: number; maxProducts?: number }
): PredictiveSearchResults {
  const trimmed = (query || '').trim();
  const maxStores = options?.maxStores ?? 4;
  const maxProducts = options?.maxProducts ?? 6;

  if (!trimmed) {
    return { stores: [], products: [] };
  }

  // Enforce Law 18-05 clothing-only red line in predictive search
  const intent = parseVoiceSearchIntent(trimmed);
  if (intent.prohibitedMatch) {
    return {
      stores: [],
      products: [],
      prohibitedKeyword: intent.prohibitedMatch,
    };
  }

  // Build unified store directory from ALGERIAN_MERCHANT_PROFILES + dynamic product vendors
  const storeMap = new Map<string, MerchantProfile & { productsCount: number }>();

  Object.values(ALGERIAN_MERCHANT_PROFILES).forEach((profile) => {
    if (!profile?.id) return;
    storeMap.set(profile.id, { ...profile, productsCount: 0 });
  });

  products.forEach((prod) => {
    const existing = storeMap.get(prod.vendorId);
    if (existing) {
      existing.productsCount += 1;
    } else if (prod.vendorId && prod.vendorName) {
      storeMap.set(prod.vendorId, {
        id: prod.vendorId,
        storeName: prod.vendorName,
        ownerName: prod.vendorName,
        phone: '0550 00 00 00',
        whatsappPhone: '213550000000',
        wilaya: prod.originWilaya || '16 - الجزائر العاصمة',
        address: prod.originDistrict || prod.originWilaya || 'الجزائر',
        legalType: 'commercial_register',
        legalRegistrationNumber: `RC-${prod.vendorId.toUpperCase()}`,
        taxNif: `NIF-${prod.vendorId}`,
        bio: prod.description || prod.categoryLabel,
        establishedYear: 2022,
        reputationScore: prod.vendorReputation?.reputationScore ?? 96,
        averageRating: prod.vendorReputation?.averageRating ?? 4.8,
        totalReviewsCount: prod.vendorReputation?.totalReviewsCount ?? 1,
        completedOrdersCount: prod.vendorReputation?.completedOrdersCount ?? 1,
        cmComplianceRate: prod.vendorReputation?.cmComplianceRate ?? 99,
        verifiedAlgerianLaw: true,
        specialties: [prod.categoryLabel, prod.fabric].filter(Boolean),
        productsCount: 1,
      });
    }
  });

  const storeSuggestions: PredictiveStoreSuggestion[] = [];
  storeMap.forEach((store) => {
    const specialtyText = (store.specialties || []).join(' · ') || 'ألبسة جاهزة معتمدة';
    const score = computeTextMatchScore(
      {
        primary: store.storeName,
        secondary: `${store.ownerName} ${store.wilaya} ${store.address} ${specialtyText}`,
      },
      trimmed
    );
    if (score > 0) {
      storeSuggestions.push({
        kind: 'store',
        vendorId: store.id,
        storeName: store.storeName,
        wilaya: store.wilaya,
        specialty: specialtyText,
        productsCount: store.productsCount,
        rating: Number(store.averageRating || 4.8),
        verifiedAlgerianLaw: Boolean(store.verifiedAlgerianLaw),
        score: score + (store.productsCount > 0 ? 2 : 0),
      });
    }
  });

  storeSuggestions.sort((a, b) => b.score - a.score || b.productsCount - a.productsCount);

  const productSuggestions: PredictiveProductSuggestion[] = [];
  products.forEach((prod) => {
    const score = computeTextMatchScore(
      {
        primary: prod.name,
        secondary: `${prod.vendorName} ${prod.categoryLabel} ${prod.fabric} ${prod.originWilaya} ${prod.description || ''}`,
      },
      trimmed
    );
    if (score > 0) {
      productSuggestions.push({
        kind: 'product',
        product: prod,
        score: score + ((prod.stock || 0) > 0 ? 1 : 0),
      });
    }
  });

  productSuggestions.sort(
    (a, b) =>
      b.score - a.score ||
      (b.product.vendorReputation?.averageRating || 0) - (a.product.vendorReputation?.averageRating || 0)
  );

  return {
    stores: storeSuggestions.slice(0, maxStores),
    products: productSuggestions.slice(0, maxProducts),
  };
}

/**
 * Splits a label into plain/highlighted segments safely using normalized character offsets (no raw HTML injection).
 */
export function splitHighlightSegments(text: string, query: string): Array<{ text: string; highlight: boolean }> {
  const raw = text || '';
  const trimmedQuery = (query || '').trim();
  if (!trimmedQuery || trimmedQuery.length < 1) {
    return [{ text: raw, highlight: false }];
  }

  const lowerRaw = raw.toLowerCase();
  const terms = Array.from(
    new Set(
      [trimmedQuery.toLowerCase(), ...trimmedQuery.toLowerCase().split(/\s+/).filter((t) => t.length >= 2)]
    )
  );

  let bestIdx = -1;
  let bestLen = 0;
  for (const term of terms) {
    const idx = lowerRaw.indexOf(term);
    if (idx !== -1 && (bestIdx === -1 || idx < bestIdx || (idx === bestIdx && term.length > bestLen))) {
      bestIdx = idx;
      bestLen = term.length;
    }
  }

  if (bestIdx === -1 || bestLen === 0) {
    return [{ text: raw, highlight: false }];
  }

  const parts: Array<{ text: string; highlight: boolean }> = [];
  if (bestIdx > 0) parts.push({ text: raw.slice(0, bestIdx), highlight: false });
  parts.push({ text: raw.slice(bestIdx, bestIdx + bestLen), highlight: true });
  if (bestIdx + bestLen < raw.length) parts.push({ text: raw.slice(bestIdx + bestLen), highlight: false });
  return parts;
}
