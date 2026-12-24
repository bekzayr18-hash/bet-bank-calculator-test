import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';

/**
 * Мартингейл: удвоение ставки после каждого проигрыша до выигрыша или лимита.
 * После выигрыша — возврат к базовой ставке.
 */
export const martingaleStrategy: Strategy = {
  id: 'martingale',
  name: 'Мартингейл',
  description: 'Удвоение ставки после проигрыша. Возврат к базовой после выигрыша.',
  icon: '📈',
  defaultParams: {
    maxSteps: 10,
    martingaleLimit: 7,
    odds: 2.0,
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.bank && !params.firstBet) return 'Укажите банк или первую ставку';
    if (!params.odds || params.odds < 1.01) return 'Коэффициент должен быть > 1.01';
    if (!params.maxSteps || params.maxSteps < 1) return 'Нужно минимум 1 шаг';
    if (params.martingaleLimit !== undefined && params.martingaleLimit < 1) return 'Лимит удвоений должен быть ≥ 1';
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const baseBet = params.firstBet || params.bank! * 0.01; // 1% банка по умолчанию
    const limit = params.martingaleLimit ?? 7;
    const odds = params.odds;
    const stepsCount = params.maxSteps;
    const initialBank = params.bank ?? baseBet * Math.pow(2, limit + 1); // оценка нужного банка

    let bank = initialBank;
    let currentBet = baseBet;
    let consecutiveLosses = 0;
    let cumulativeProfit = 0;
    let maxDrawdown = 0;
    let maxBet = 0;
    let wins = 0;
    let bust = false;

    const steps: StepResult[] = [];

    for (let step = 1; step <= stepsCount; step++) {
      if (bank < currentBet) {
        bust = true;
        // Заполняем оставшиеся шаги нулями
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

      // Симуляция: чередуем проигрыш/выигрыш для демонстрации
      // В реальности это случайно, но для калькулятора показываем "худший/лучший сценарий"
      // Здесь делаем: проигрываем до лимита, потом выигрываем
      const isWin = consecutiveLosses >= limit;

      let profitLoss = 0;
      if (isWin) {
        profitLoss = currentBet * (odds - 1);
        bank += profitLoss;
        wins++;
        consecutiveLosses = 0;
        currentBet = baseBet;
      } else {
        profitLoss = -currentBet;
        bank -= currentBet;
        consecutiveLosses++;
        currentBet = Math.min(baseBet * Math.pow(2, consecutiveLosses), baseBet * Math.pow(2, limit));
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