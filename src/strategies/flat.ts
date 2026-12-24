import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';

/**
 * Флат (Flat): фиксированный % от банка на каждой ставке.
 * Самая консервативная стратегия.
 */
export const flatStrategy: Strategy = {
  id: 'flat',
  name: 'Флат (фикс %)',
  description: 'Ставка = фиксированный % от текущего банка. Консервативно и безопасно.',
  icon: '📏',
  defaultParams: {
    maxSteps: 30,
    odds: 2.0,
    flatPercent: 3, // 3%
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.bank && !params.firstBet) return 'Укажите банк или первую ставку';
    if (!params.odds || params.odds < 1.01) return 'Коэффициент должен быть > 1.01';
    if (!params.maxSteps || params.maxSteps < 1) return 'Нужно минимум 1 шаг';
    if (!params.flatPercent || params.flatPercent <= 0 || params.flatPercent > 100) {
      return 'Процент должен быть от 0.1 до 100';
    }
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const odds = params.odds;
    const percent = params.flatPercent! / 100;
    const stepsCount = params.maxSteps;

    // Если задана «первая ставка», выводим из неё банк:
    // первая ставка = percent от банка  →  банк = ставка / percent
    const bank0 = params.bank ?? params.firstBet! / percent;

    let bank = bank0;
    let cumulativeProfit = 0;
    let maxDrawdown = 0;
    let maxBet = 0;
    let wins = 0;
    let bust = false;

    const steps: StepResult[] = [];

    for (let step = 1; step <= stepsCount; step++) {
      const currentBet = bank * percent;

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

      // Догон: шаги 1…N−1 — проигрыши, шаг N — выигрыш
      const isWin = step === stepsCount;

      let profitLoss = 0;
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
