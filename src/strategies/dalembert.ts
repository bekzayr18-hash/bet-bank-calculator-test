import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';

/**
 * Д'Аламбер: увеличиваем ставку на 1 единицу после проигрыша, уменьшаем на 1 после выигрыша.
 * Менее агрессивно, чем Мартингейл.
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
    if (!params.bank && !params.firstBet) return 'Укажите банк или первую ставку';
    if (!params.odds || params.odds < 1.01) return 'Коэффициент должен быть > 1.01';
    if (!params.maxSteps || params.maxSteps < 1) return 'Нужно минимум 1 шаг';
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const baseBet = params.firstBet || params.bank! * 0.02; // 2% банка
    const unit = baseBet; // 1 единица = базовая ставка
    const odds = params.odds;
    const stepsCount = params.maxSteps;

    // Если банк не задан — необходимый банк = сумма ставок на N шагов
    // (шаги 1…N−1 — проигрыши, ставка растёт на unit; шаг N — выигрыш)
    let initialBank: number;
    if (params.bank !== undefined) {
      initialBank = params.bank;
    } else {
      let bet = baseBet;
      initialBank = 0;
      for (let i = 1; i <= stepsCount; i++) {
        initialBank += bet;
        if (i < stepsCount) bet += unit;
      }
    }

    let bank = initialBank;
    let currentBet = baseBet;
    let cumulativeProfit = 0;
    let maxDrawdown = 0;
    let maxBet = 0;
    let wins = 0;
    let bust = false;

    const steps: StepResult[] = [];

    for (let step = 1; step <= stepsCount; step++) {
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
      const betThisStep = currentBet;
      maxBet = Math.max(maxBet, currentBet);

      // Догон: шаги 1…N−1 — проигрыши, шаг N — выигрыш
      const isWin = step === stepsCount;

      let profitLoss = 0;
      if (isWin) {
        profitLoss = currentBet * (odds - 1);
        bank += profitLoss;
        wins++;
        currentBet = Math.max(unit, currentBet - unit);
      } else {
        profitLoss = -currentBet;
        bank -= currentBet;
        currentBet += unit;
      }

      cumulativeProfit += profitLoss;
      maxDrawdown = Math.max(maxDrawdown, initialBank - bank);

      steps.push({
        step,
        betAmount: betThisStep,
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
