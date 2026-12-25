import { Strategy, StrategyParams, CalculationResult } from '../types';
import { getSeriesPlan, isWinAt, validateCommon, buildResultFromRaw, RawStep } from './common';

/**
 * Д'Аламбер: +1 единица после проигрыша, -1 единица после выигрыша.
 * Прогрессия продолжается и между матчами серии.
 */
export const dalembertStrategy: Strategy = {
  id: 'dalembert',
  name: "Д'Аламбер",
  description: '+1 единицу после проигрыша, -1 после выигрыша. Плавная прогрессия.',
  icon: '⚖️',
  defaultParams: {
    maxSteps: 20,
    odds: 2.0,
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.firstBet || params.firstBet <= 0) return 'Укажите первую ставку';
    return validateCommon(params);
  },
  calculate(params: StrategyParams): CalculationResult {
    const baseBet = params.firstBet!;
    const unit = baseBet;
    const odds = params.odds;
    const stepsPerMatch = params.maxSteps;
    const plan = getSeriesPlan(params);

    let currentBet = baseBet;
    const raw: RawStep[] = [];

    for (let match = 1; match <= plan.matches; match++) {
      for (let stepInMatch = 1; stepInMatch <= stepsPerMatch; stepInMatch++) {
        const bet = currentBet;
        const isWin = isWinAt(plan, match, stepInMatch);

        let profitLoss: number;
        if (isWin) {
          profitLoss = bet * (odds - 1);
          currentBet = Math.max(unit, currentBet - unit);
        } else {
          profitLoss = -bet;
          currentBet += unit;
        }

        raw.push({ match, stepInMatch, betAmount: bet, isWin, profitLoss });
        if (isWin) break; // матч завершается на выигрышном шаге
      }
    }

    // В режиме «от первой ставки» банк = суммарные затраты на рассчитанную серию
    const initialBank = raw.reduce((sum, r) => sum + r.betAmount, 0);
    return buildResultFromRaw(raw, initialBank, plan.matches);
  },
};
