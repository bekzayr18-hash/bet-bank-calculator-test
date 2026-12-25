import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';
import { getSeriesPlan, isWinAt, validateCommon } from './common';

/**
 * Критерий Келли (фракционный): f* = (p*b - q) / b
 * p = вероятность выигрыша, q = 1-p, b = odds-1 (чистая прибыль на 1 единицу)
 * Фракционный Келли: ставка = f* * fraction * bank (обычно fraction = 0.25-0.5)
 */
export const kellyStrategy: Strategy = {
  id: 'kelly',
  name: 'Келли (фракционный)',
  description: 'Математический оптимум размера ставки. Требует оценку вероятности.',
  icon: '🎯',
  defaultParams: {
    maxSteps: 20,
    odds: 2.0,
    kellyProbability: 0.55,
    kellyFraction: 0.25,
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.firstBet || params.firstBet <= 0) return 'Укажите первую ставку';
    const common = validateCommon(params);
    if (common) return common;
    if (!params.kellyProbability || params.kellyProbability <= 0 || params.kellyProbability >= 1) {
      return 'Вероятность должна быть от 0 до 1 (например, 0.55)';
    }
    if (!params.kellyFraction || params.kellyFraction <= 0 || params.kellyFraction > 1) {
      return 'Фракция Келли должна быть от 0 до 1 (обычно 0.25-0.5)';
    }
    // Проверка положительной ожидаемости
    const b = params.odds - 1;
    const p = params.kellyProbability;
    const q = 1 - p;
    const edge = p * b - q;
    if (edge <= 0) return 'Отрицательная ожидаемость: p*(odds-1) должно быть > 1-p';
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const odds = params.odds;
    const p = params.kellyProbability!;
    const fraction = params.kellyFraction!;
    const stepsPerMatch = params.maxSteps;
    const plan = getSeriesPlan(params);
    const b = odds - 1;
    const q = 1 - p;
    const kellyFraction = (p * b - q) / b; // полный Келли
    const betFraction = kellyFraction * fraction; // фракционный

    // Первая ставка = betFraction от банка  →  банк = первая ставка / betFraction
    const bank0 = params.firstBet! / betFraction;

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
        const currentBet = bank * betFraction;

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
          profitLoss = currentBet * b;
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

        if (isWin) break;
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
