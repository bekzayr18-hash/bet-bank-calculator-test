import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';

/**
 * Фибоначчи: ставка = сумма двух предыдущих после проигрыша.
 * После выигрыша — отход на 2 шага назад по последовательности.
 * Последовательность: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89...
 */
export const fibonacciStrategy: Strategy = {
  id: 'fibonacci',
  name: 'Фибоначчи',
  description: 'Ставки по ряду Фибоначчи (1, 1, 2, 3, 5…): после проигрыша — шаг вперёд, после выигрыша — на 2 шага назад.',
  icon: '🌀',
  defaultParams: {
    maxSteps: 15,
    odds: 2.618, // золотое сечение ~ идеальный коэф для Фибоначчи
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.bank && !params.firstBet) return 'Укажите банк или первую ставку';
    if (!params.odds || params.odds < 1.01) return 'Коэффициент должен быть > 1.01';
    if (!params.maxSteps || params.maxSteps < 1) return 'Нужно минимум 1 шаг';
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const baseBet = params.firstBet || params.bank! * 0.01;
    const odds = params.odds;
    const stepsCount = params.maxSteps;

    // Последовательность Фибоначчи
    const fib = [1, 1];
    for (let i = 2; i <= stepsCount; i++) {
      fib[i] = fib[i - 1] + fib[i - 2];
    }

    // Если банк не задан — необходимый банк = сумма ставок на N шагов
    let initialBank: number;
    if (params.bank !== undefined) {
      initialBank = params.bank;
    } else {
      initialBank = 0;
      for (let i = 0; i < stepsCount; i++) initialBank += baseBet * fib[i];
    }

    let bank = initialBank;
    let fibIndex = 0;
    let cumulativeProfit = 0;
    let maxDrawdown = 0;
    let maxBet = 0;
    let wins = 0;
    let bust = false;

    const steps: StepResult[] = [];

    for (let step = 1; step <= stepsCount; step++) {
      const currentBet = baseBet * fib[fibIndex];

      if (bank < currentBet) {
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
        fibIndex = Math.max(0, fibIndex - 2);
      } else {
        profitLoss = -currentBet;
        bank -= currentBet;
        fibIndex = Math.min(fibIndex + 1, fib.length - 1);
      }

      cumulativeProfit += profitLoss;
      maxDrawdown = Math.max(maxDrawdown, initialBank - bank);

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
