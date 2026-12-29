import React from 'react';

function normalizePercentage(raw?: number, fallback = 98): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, num));
}

function formatPct(val: number): string {
  return Number.isInteger(val) ? `${val}%` : `${val.toFixed(1)}%`;
}

function getTierStyles(pct: number, variant: 'cm' | 'reputation', dark: boolean) {
  if (pct >= 98) {
    return {
      tierLabel: variant === 'cm' ? 'امتثال فائق' : 'ثقة فائقة',
      fillClass: dark ? 'bg-emerald-400' : 'bg-emerald-600',
      trackClass: dark ? 'bg-stone-800' : 'bg-emerald-100',
      textClass: dark ? 'text-emerald-300' : 'text-emerald-800',
    };
  }
  if (pct >= 92) {
    return {
      tierLabel: 'ممتاز',
      fillClass: dark ? 'bg-teal-400' : 'bg-teal-600',
      trackClass: dark ? 'bg-stone-800' : 'bg-teal-100',
      textClass: dark ? 'text-teal-300' : 'text-teal-800',
    };
  }
  return {
    tierLabel: pct >= 80 ? 'جيد' : 'قيد المتابعة',
    fillClass: dark ? 'bg-amber-400' : 'bg-amber-500',
    trackClass: dark ? 'bg-stone-800' : 'bg-amber-100',
    textClass: dark ? 'text-amber-300' : 'text-amber-900',
  };
}

export interface MetricProgressBarProps {
  label: string;
  value?: number;
  fallbackValue?: number;
  variant?: 'cm' | 'reputation';
  dark?: boolean;
  compact?: boolean;
  hideHeader?: boolean;
  showTierText?: boolean;
}

export const MetricProgressBar: React.FC<MetricProgressBarProps> = ({
  label,
  value,
  fallbackValue = 98,
  variant = 'cm',
  dark = false,
  compact = false,
  hideHeader = false,
  showTierText = true,
}) => {
  const pct = normalizePercentage(value, fallbackValue);
  const styles = getTierStyles(pct, variant, dark);

  return (
    <div className="space-y-1 w-full">
      {!hideHeader && (
        <div className={`flex items-center justify-between gap-2 ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
          <span className={`font-bold truncate ${dark ? 'text-stone-300' : 'text-stone-600'}`}>
            {label}
          </span>
          <span className={`font-mono tabular-nums font-black shrink-0 flex items-center gap-1 ${styles.textClass}`}>
            <span>{formatPct(pct)}</span>
            {showTierText && (
              <>
                <span aria-hidden="true" className="opacity-50">·</span>
                <span className="font-sans font-bold">{styles.tierLabel}</span>
              </>
            )}
          </span>
        </div>
      )}

      <div
        role="progressbar"
        aria-label={`${label}: ${formatPct(pct)} (${styles.tierLabel})`}
        aria-valuenow={Math.round(pct * 10) / 10}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full rounded-full overflow-hidden ${compact ? 'h-1.5' : 'h-2'} ${styles.trackClass}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${styles.fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export interface MerchantStoreScoreBarsProps {
  reputationScore?: number;
  cmComplianceRate?: number;
  dark?: boolean;
  compact?: boolean;
  layout?: 'row' | 'stack';
  showTierText?: boolean;
}

export const MerchantStoreScoreBars: React.FC<MerchantStoreScoreBarsProps> = ({
  reputationScore,
  cmComplianceRate,
  dark = false,
  compact = false,
  layout = 'row',
  showTierText = false,
}) => {
  return (
    <div
      className={
        layout === 'stack'
          ? 'space-y-2 w-full'
          : `grid grid-cols-1 sm:grid-cols-2 ${compact ? 'gap-2' : 'gap-3'} w-full`
      }
      data-testid="merchant-compliance-progress-bars"
    >
      <MetricProgressBar
        label="مطابقة السنتيمتر (cm)"
        value={cmComplianceRate}
        fallbackValue={99.4}
        variant="cm"
        dark={dark}
        compact={compact}
        showTierText={showTierText}
      />
      <MetricProgressBar
        label="مؤشر السمعة العامة"
        value={reputationScore}
        fallbackValue={98}
        variant="reputation"
        dark={dark}
        compact={compact}
        showTierText={showTierText}
      />
    </div>
  );
};
