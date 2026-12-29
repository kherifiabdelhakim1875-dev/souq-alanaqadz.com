import React from 'react';
import {
  Award,
  CheckCircle2,
  Lock,
  MapPin,
  ShieldCheck,
  Truck,
  Zap,
  ArrowUpLeft,
} from 'lucide-react';
import {
  MerchantAchievementBadge,
  MerchantAchievementsEvaluation,
} from '../utils/merchantAchievements';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';

interface MerchantAchievementBadgesCardProps {
  storeName: string;
  evaluation: MerchantAchievementsEvaluation;
  currency?: AllowedCurrency;
  onOpenLogistics?: () => void;
}

function getBadgeIcon(id: MerchantAchievementBadge['id']) {
  switch (id) {
    case 'fastest_shipping':
      return Zap;
    case 'full_legal_compliance':
      return ShieldCheck;
    case 'most_trusted_merchant':
      return Award;
    case 'national_wilaya_reach':
      return MapPin;
  }
}

function getToneClasses(
  tone: MerchantAchievementBadge['accentTone'],
  unlocked: boolean
): {
  card: string;
  iconBox: string;
  tierText: string;
  progressFill: string;
} {
  if (!unlocked) {
    return {
      card: 'bg-stone-50/60 border-dashed border-stone-200 text-stone-600',
      iconBox: 'bg-stone-100 text-stone-400 border border-stone-200',
      tierText: 'text-stone-500',
      progressFill: 'bg-stone-400',
    };
  }

  switch (tone) {
    case 'amber':
      return {
        card: 'bg-amber-50/45 border-amber-200/90 text-stone-900',
        iconBox: 'bg-amber-100 text-amber-800 border border-amber-200',
        tierText: 'text-amber-800',
        progressFill: 'bg-amber-600',
      };
    case 'emerald':
      return {
        card: 'bg-emerald-50/45 border-emerald-200/90 text-stone-900',
        iconBox: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
        tierText: 'text-emerald-800',
        progressFill: 'bg-emerald-600',
      };
    case 'sky':
      return {
        card: 'bg-sky-50/45 border-sky-200/90 text-stone-900',
        iconBox: 'bg-sky-100 text-sky-800 border border-sky-200',
        tierText: 'text-sky-800',
        progressFill: 'bg-sky-600',
      };
    case 'stone':
    default:
      return {
        card: 'bg-stone-50 border-stone-200 text-stone-900',
        iconBox: 'bg-stone-900 text-amber-300 border border-stone-800',
        tierText: 'text-stone-900',
        progressFill: 'bg-stone-900',
      };
  }
}

export const MerchantAchievementBadgesCard: React.FC<MerchantAchievementBadgesCardProps> = ({
  storeName,
  evaluation,
  currency = 'DZD',
  onOpenLogistics,
}) => {
  const { badges, metrics } = evaluation;
  const completedRevenueFormatted = formatCurrencyPrice(
    metrics.completedRevenueDZD,
    currency
  ).formatted;

  return (
    <section
      aria-labelledby="merchant-achievements-heading"
      data-testid="merchant-achievement-badges-card"
      className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 shadow-2xs"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
            <Award className="w-4 h-4 text-amber-700 shrink-0" />
            <span>سجل التميّز الموثق من بيانات الطلبات المكتملة في اللوجستيك</span>
          </div>
          <h2
            id="merchant-achievements-heading"
            className="text-xl sm:text-2xl font-black text-stone-950 mt-1"
          >
            أوسمة الإنجاز لمتجر {storeName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start md:self-center">
          <div className="px-3 py-1.5 rounded-xl bg-stone-100 border border-stone-200 text-xs font-bold text-stone-800 tabular-nums">
            الأوسمة المكتسبة: {metrics.unlockedCount} من {metrics.totalBadgesCount}
          </div>
          {onOpenLogistics && (
            <button
              type="button"
              onClick={onOpenLogistics}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-950 hover:bg-stone-800 text-amber-300 text-xs font-bold transition-colors"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>مراجعة الطلبات المكتملة</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tabular Logistics Order Evidence Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-stone-200 bg-stone-50 rounded-xl border border-stone-200">
        <div className="px-4 py-3">
          <span className="text-[11px] font-bold text-stone-500 block">
            طلبات مكتملة باللوجستيك
          </span>
          <p className="text-base sm:text-lg font-black text-stone-950 tabular-nums mt-0.5">
            {metrics.completedLogisticsOrders.toLocaleString()} طلب
            {metrics.activeInTransitOrders > 0 && (
              <span className="text-[11px] font-semibold text-stone-500 mr-1.5">
                ({metrics.activeInTransitOrders} قيد الشحن)
              </span>
            )}
          </p>
        </div>

        <div className="px-4 py-3">
          <span className="text-[11px] font-bold text-stone-500 block">
            شحنات سريعة مسلّمة
          </span>
          <p className="text-base sm:text-lg font-black text-stone-950 tabular-nums mt-0.5">
            {metrics.expressCourierCompletedOrders.toLocaleString()} شحنة
            <span className="text-[11px] font-semibold text-emerald-700 mr-1.5">
              ({metrics.onTimeRatePct}% التزام)
            </span>
          </p>
        </div>

        <div className="px-4 py-3">
          <span className="text-[11px] font-bold text-stone-500 block">
            تسويات الضمان المحررة
          </span>
          <p className="text-base sm:text-lg font-black text-stone-950 tabular-nums mt-0.5">
            {metrics.settledEscrowOrders.toLocaleString()} تسوية
            <span className="text-[11px] font-semibold text-stone-500 mr-1.5">
              ({metrics.disputedOrders === 0 ? '0 نزاعات' : `${metrics.disputedOrders} نزاع`})
            </span>
          </p>
        </div>

        <div className="px-4 py-3">
          <span className="text-[11px] font-bold text-stone-500 block">
            قيمة الشحنات المكتملة
          </span>
          <p className="text-base sm:text-lg font-black text-stone-950 tabular-nums mt-0.5">
            {completedRevenueFormatted}
          </p>
        </div>
      </div>

      {/* Achievement Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {badges.map((badge) => {
          const IconComponent = getBadgeIcon(badge.id);
          const tone = getToneClasses(badge.accentTone, badge.unlocked);

          return (
            <article
              key={badge.id}
              data-achievement-id={badge.id}
              data-achievement-unlocked={badge.unlocked ? 'true' : 'false'}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${tone.card}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tone.iconBox}`}
                  >
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-stone-500 block">
                      {badge.categoryLabel}
                    </span>
                    <h3 className="text-base font-black text-stone-950 mt-0.5">
                      {badge.title}
                    </h3>
                  </div>
                </div>

                <div
                  className={`inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0 ${tone.tierText}`}
                >
                  {badge.unlocked ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{badge.tierLabel}</span>
                </div>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                {badge.description}
              </p>

              <div className="pt-2.5 border-t border-stone-200/70 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-stone-900 tabular-nums">
                    {badge.evidenceMetric}
                  </span>
                  <span className="text-[11px] font-bold text-stone-500 tabular-nums shrink-0">
                    {badge.progressPct}%
                  </span>
                </div>

                <div
                  className="w-full h-1.5 rounded-full bg-stone-200/80 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={badge.progressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`نسبة استحقاق وسام ${badge.title}`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${tone.progressFill}`}
                    style={{ width: `${badge.progressPct}%` }}
                  />
                </div>

                <p className="text-[11px] text-stone-500">
                  {badge.supportingDetail}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
