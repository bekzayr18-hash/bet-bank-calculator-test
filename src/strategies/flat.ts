import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';
import { getSeriesPlan, isWinAt, validateCommon, buildResultFromRaw, RawStep } from './common';

/**
 * Флат (Flat): фиксированный процент от текущего банка (по умолчанию 3%).
 * Ставка не зависит от предыдущих исходов напрямую — только от текущего банка.
 */
export const flatStrategy: Strategy = {
  id: 'flat',
  name: 'Флат (фикс %)',
  description: 'Процент от банка (3%) или фиксированная ставка. Консервативно и безопасно.',
  icon: '📏',
  defaultParams: {
    maxSteps: 10,
    odds: 2.0,
    flatPercent: 3,
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.firstBet || params.firstBet <= 0) return 'Укажите первую ставку';
    const common = validateCommon(params);
    if (common) return common;
    if ((params.flatMode ?? 'percent') === 'percent' &&
      params.flatPercent !== undefined && (params.flatPercent <= 0 || params.flatPercent > 100)) {
      return 'Процент должен быть от 0.1 до 100';
    }
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const odds = params.odds;
    const stepsPerMatch = params.maxSteps;
    const plan = getSeriesPlan(params);

    // Фиксированная ставка: размер ставки не меняется (равен первой ставке)
    if (params.flatMode === 'fixed') {
      const fixedBet = params.firstBet!;
      const raw: RawStep[] = [];
      for (let match = 1; match <= plan.matches; match++) {
        for (let stepInMatch = 1; stepInMatch <= stepsPerMatch; stepInMatch++) {
          const isWin = isWinAt(plan, match, stepInMatch);
          const profitLoss = isWin ? fixedBet * (odds - 1) : -fixedBet;
          raw.push({ match, stepInMatch, betAmount: fixedBet, isWin, profitLoss });
          if (isWin) break;
        }
      }
      const initialBank = raw.reduce((sum, r) => sum + r.betAmount, 0);
      return buildResultFromRaw(raw, initialBank, plan.matches);
    }

    // Процент от банка (по умолчанию 3%)
    const percent = (params.flatPercent ?? 3) / 100;

    // Первая ставка = percent от банка  →  банк = первая ставка / percent
    const bank0 = params.firstBet! / percent;

    let bank = bank0;
    let cumulativeProfit = 0;
    let maxDrawdown = 0;
    let maxBet = 0;
    let wins = 0;
    let bust = false;
    let stopped = false;
    let globalStep = 0;
    const steps: StepResult[] = [];

    for (let match = 1; match <= plan.matches && !stopped; match++) {
      for (let stepInMatch = 1; stepInMatch <= stepsPerMatch; stepInMatch++) {
        const currentBet = bank * percent;

        if (bank <= 0 || bank < currentBet - 1e-9 || currentBet < 0.01) {
          bust = true;
          stopped = true;
          break;
        }

        const bankBefore = bank;
        maxBet = Math.max(maxBet, currentBet);
        const isWin = isWinAt(plan, match, stepInMatch);

        let profitLoss: number;
        if (isWin) {
          profitLoss = currentBet * (odds - 1);
          bank += profitLoss;
          wins++;
        } else {
          profitLoss = -currentBet;
          bank -= currentBet;
        }

        cumulativeProfit += profitLoss;
        maxDrawdown = Math.max(maxDrawdown, bank0 - bank);
        globalStep++;

        steps.push({
          step: globalStep,
          match,
          stepInMatch,
          betAmount: currentBet,
          bankBefore,
          bankAfter: bank,
          profitLoss,
          isWin,
          cumulativeProfit,
        });

        if (isWin) break; // матч завершается на выигрышном шаге
      }
    }

    if (bank <= 1e-9) bust = true;
    const actualMatches = steps.length > 0 ? steps[steps.length - 1].match : 0;

    return {
      steps,
      totalBet: steps.reduce((sum, s) => sum + s.betAmount, 0),
      finalBank: bank,
      totalProfit: cumulativeProfit,
      maxDrawdown,
      maxBet,
      winRate: steps.length > 0 ? wins / steps.length : 0,
      bust,
      matchCount: Math.max(plan.matches, actualMatches),
    };
  },
};
