import type { UserSettings } from "./types";

/** Quick choices for "entrada em % da banca". */
export const STAKE_PCT_PRESETS = [1, 2, 3, 5, 10] as const;

/** Every whole percentage from 1% to 100%. */
export const ALL_PCTS = Array.from({ length: 100 }, (_, i) => i + 1);

/** Visual tone for a stake percentage: above 5% is aggressive, above 20% is extreme. */
export const pctTone = (pct: number): "normal" | "warn" | "danger" => (pct > 20 ? "danger" : pct > 5 ? "warn" : "normal");

/** Stake (cents) for a percentage of the balance; 0 when there is no balance. */
export function stakeFromPct(balanceCents: number, pct: number): number {
  if (!(balanceCents > 0) || !(pct > 0)) return 0;
  return Math.round((balanceCents * pct) / 100);
}

/**
 * Turns limits defined as % of the bankroll into money for today. The base is
 * the balance at the start of the day, so the goal and the stop do not move
 * while the day's results come in. Without a positive base the limit is off.
 */
export function withPercentLimits(settings: UserSettings, dayStartBalanceCents: number): UserSettings {
  const fromPct = (pct: number | null, fallback: number | null) => {
    if (pct === null) return fallback;
    const v = Math.round((Math.max(0, dayStartBalanceCents) * pct) / 100);
    return v > 0 ? v : null;
  };
  return {
    ...settings,
    dailyLossLimitCents: fromPct(settings.dailyLossLimitPct, settings.dailyLossLimitCents),
    dailyProfitGoalCents: fromPct(settings.dailyProfitGoalPct, settings.dailyProfitGoalCents),
  };
}

/**
 * How much of the bankroll is gone after `losses` losses in a row when every
 * entry is `pct`% of the balance at that moment (in %).
 */
export function drawdownAfterLosses(pct: number, losses: number): number {
  return (1 - (1 - pct / 100) ** losses) * 100;
}
