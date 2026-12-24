import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';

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
    if (!params.bank && !params.firstBet) return 'Укажите банк или первую ставку';
    if (!params.odds || params.odds < 1.01) return 'Коэффициент должен быть > 1.01';
    if (!params.maxSteps || params.maxSteps < 1) return 'Нужно минимум 1 шаг';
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
    const stepsCount = params.maxSteps;
    const b = odds - 1;
    const q = 1 - p;
    const kellyFraction = (p * b - q) / b; // полный Келли
    const betFraction = kellyFraction * fraction; // фракционный

    // Если задана «первая ставка», выводим из неё банк:
    // первая ставка = betFraction от банка  →  банк = ставка / betFraction
    const bank0 = params.bank ?? params.firstBet! / betFraction;

    let bank = bank0;
    let cumulativeProfit = 0;
    let maxDrawdown = 0;
    let maxBet = 0;
    let wins = 0;
    let bust = false;

    const steps: StepResult[] = [];

    for (let step = 1; step <= stepsCount; step++) {
      const currentBet = bank * betFraction;

      if (bank < currentBet || currentBet < 0.01) {
        bust = true;
        for (let s = step; s <= stepsCount; s++) {
          steps.push({
            step: s,
            betAmount: 0,
            bankBefore: bank,
            bankAfter: bank,
            profitLoss: 0,
            isWin: false,
            cumulativeProfit,
          });
        }
        break;
      }

      const bankBefore = bank;
      maxBet = Math.max(maxBet, currentBet);

      // Симуляция: выигрываем с заданной вероятностью (детерминированно для демо)
      // Чередуем так, чтобы winRate ≈ p
      const isWin = (step - 1) % Math.round(1 / p) !== 0;

      let profitLoss = 0;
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

      steps.push({
        step,
        betAmount: currentBet,
        bankBefore,
        bankAfter: bank,
        profitLoss,
        isWin,
        cumulativeProfit,
      });
    }

    return {
      steps,
      totalBet: steps.reduce((sum, s) => sum + s.betAmount, 0),
      finalBank: bank,
      totalProfit: cumulativeProfit,
      maxDrawdown,
      maxBet,
      winRate: stepsCount > 0 ? wins / stepsCount : 0,
      bust,
    };
  },
};
