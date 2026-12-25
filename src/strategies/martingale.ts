import { Strategy, StrategyParams, CalculationResult } from '../types';
import { getSeriesPlan, isWinAt, validateCommon, buildResultFromRaw, RawStep } from './common';

/**
 * Мартингейл (догон) — формула из DogonBot:
 *   цель     = (kf − 1) × первая ставка
 *   ставка_i = (цель + расход_{i-1}) / (kf − 1)
 * Выигрыш на выбранном шаге перекрывает прошлые проигрыши матча и даёт прибыль «цель».
 * При kf = 2 это классическое удвоение: 1, 2, 4, 8…
 *
 * Режим «От банка» доступен только для этой стратегии:
 * банк распределяется на plannedMatches × maxSteps шагов догона.
 */
export const martingaleStrategy: Strategy = {
  id: 'martingale',
  name: 'Мартингейл (догон)',
  description: 'Догон: фиксированная прибыль от первой ставки или фиксированный множитель.',
  icon: '📈',
  supportsBank: true,
  defaultParams: {
    maxSteps: 10,
    odds: 2.0,
  },
  validateParams(params: StrategyParams): string | null {
    const hasBank = params.bank !== undefined && params.bank > 0;
    const hasFirstBet = params.firstBet !== undefined && params.firstBet > 0;
    if (!hasBank && !hasFirstBet) return 'Укажите банк или первую ставку';
    const common = validateCommon(params);
    if (common) return common;
    if (params.martingaleMode === 'multiplier') {
      const m = params.martingaleMultiplier ?? 2;
      if (!Number.isFinite(m) || m <= 1) return 'Множитель должен быть больше 1 (например, 2)';
    }
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const odds = params.odds;
    const k = odds - 1;
    const stepsPerMatch = params.maxSteps;
    const plan = getSeriesPlan(params);
    const isMultiplier = params.martingaleMode === 'multiplier';

    // Коэффициенты ставок при первой ставке = 1:
    // - «фиксированная прибыль»: c_i = (k + расход_{i-1}) / k
    // - «фиксированный множитель»: 1, m, m², m³…
    const coeffs: number[] = [];
    if (isMultiplier) {
      const m = params.martingaleMultiplier ?? 2;
      let c = 1;
      for (let i = 0; i < stepsPerMatch; i++) {
        coeffs.push(c);
        c *= m;
      }
    } else {
      let spentCoeff = 0;
      for (let i = 0; i < stepsPerMatch; i++) {
        const c = (k + spentCoeff) / k;
        coeffs.push(c);
        spentCoeff += c;
      }
    }
    const K = coeffs.reduce((sum, c) => sum + c, 0);

    const bankMode = params.bank !== undefined && params.bank > 0;
    const plannedMatches = params.seriesEnabled
      ? Math.min(Math.max(Math.floor(params.seriesMatches ?? 1), 1), 5)
      : 1;

    // В режиме «от банка» делим банк на все планируемые матчи серии и шаги догона.
    // В режиме «от первой ставки» первая ставка фиксирована, а банк = сумма всех ставок.
    const initialBankFromUser = bankMode ? params.bank! : 0;
    const st1 = bankMode ? initialBankFromUser / (K * plannedMatches) : params.firstBet!;

    const raw: RawStep[] = [];

    for (let match = 1; match <= plan.matches; match++) {
      for (let stepInMatch = 1; stepInMatch <= stepsPerMatch; stepInMatch++) {
        const bet = st1 * coeffs[stepInMatch - 1];
        const isWin = isWinAt(plan, match, stepInMatch);
        const profitLoss = isWin ? bet * k : -bet;

        raw.push({ match, stepInMatch, betAmount: bet, isWin, profitLoss });
        if (isWin) break; // матч завершается на выигрышном шаге
      }
    }

    const initialBank = bankMode
      ? initialBankFromUser
      : raw.reduce((sum, r) => sum + r.betAmount, 0);

    return buildResultFromRaw(raw, initialBank, plan.matches);
  },
};
