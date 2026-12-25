import { Strategy, StrategyParams, CalculationResult } from '../types';
import { getSeriesPlan, isWinAt, validateCommon, buildResultFromRaw, RawStep } from './common';

/**
 * Фибоначчи: ряд 1, 1, 2, 3, 5, 8, 13, 21…
 * После проигрыша — шаг вперёд по ряду, после выигрыша — на 2 шага назад.
 * Прогрессия продолжается и между матчами серии.
 */
export const fibonacciStrategy: Strategy = {
  id: 'fibonacci',
  name: 'Фибоначчи',
  description: 'Ставки по ряду Фибоначчи (1, 1, 2, 3, 5…): после проигрыша — шаг вперёд, после выигрыша — на 2 шага назад.',
  icon: '🌀',
  defaultParams: {
    maxSteps: 15,
    odds: 2.618,
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.firstBet || params.firstBet <= 0) return 'Укажите первую ставку';
    return validateCommon(params);
  },
  calculate(params: StrategyParams): CalculationResult {
    const baseBet = params.firstBet!;
    const odds = params.odds;
    const stepsPerMatch = params.maxSteps;
    const plan = getSeriesPlan(params);

    // Последовательность Фибоначчи с запасом на все шаги серии
    const fib = [1, 1];
    const maxIdx = stepsPerMatch * plan.matches + 2;
    for (let i = 2; i <= maxIdx; i++) {
      fib[i] = fib[i - 1] + fib[i - 2];
    }

    let fibIndex = 0;
    const raw: RawStep[] = [];

    for (let match = 1; match <= plan.matches; match++) {
      for (let stepInMatch = 1; stepInMatch <= stepsPerMatch; stepInMatch++) {
        const bet = baseBet * fib[fibIndex];
        const isWin = isWinAt(plan, match, stepInMatch);

        let profitLoss: number;
        if (isWin) {
          profitLoss = bet * (odds - 1);
          fibIndex = Math.max(0, fibIndex - 2);
        } else {
          profitLoss = -bet;
          fibIndex++;
        }

        raw.push({ match, stepInMatch, betAmount: bet, isWin, profitLoss });
        if (isWin) break;
      }
    }

    // В режиме «от первой ставки» банк = суммарные затраты на рассчитанную серию
    const initialBank = raw.reduce((sum, r) => sum + r.betAmount, 0);
    return buildResultFromRaw(raw, initialBank, plan.matches);
  },
};
