import { Strategy, StrategyParams, CalculationResult, StepResult } from '../types';

/**
 * Мартингейл (догон) — формула из DogonBot:
 *   цель     = (kf − 1) × первая ставка
 *   ставка_i = (цель + расход_{i-1}) / (kf − 1)
 * Выигрыш на шаге N перекрывает все прошлые проигрыши и даёт прибыль «цель».
 * При kf = 2 это классическое удвоение: 1, 2, 4, 8…
 */
export const martingaleStrategy: Strategy = {
  id: 'martingale',
  name: 'Мартингейл (догон)',
  description: 'Догон: ставка = (цель + расход) / (kf − 1). При kf = 2 — удвоение.',
  icon: '📈',
  defaultParams: {
    maxSteps: 10,
    odds: 2.0,
  },
  validateParams(params: StrategyParams): string | null {
    if (!params.bank && !params.firstBet) return 'Укажите банк или первую ставку';
    if (!params.odds || params.odds < 1.01) return 'Коэффициент должен быть > 1.01';
    if (!params.maxSteps || params.maxSteps < 1) return 'Нужно минимум 1 шаг';
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const odds = params.odds;
    const k = odds - 1;
    const stepsCount = params.maxSteps;

    // Коэффициенты ставок догона при первой ставке = 1:
    // цель = k × 1,  c_i = (k + расход_{i-1}) / k
    const coeffs: number[] = [];
    let spentCoeff = 0;
    for (let i = 0; i < stepsCount; i++) {
      const c = (k + spentCoeff) / k;
      coeffs.push(c);
      spentCoeff += c;
    }
    const K = spentCoeff; // сумма коэффициентов: во сколько раз банк больше первой ставки

    let st1: number;
    let initialBank: number;
    if (params.bank !== undefined) {
      // «От банка» (shagStav): разбиваем весь банк на N шагов догона
      initialBank = params.bank;
      st1 = initialBank / K;
    } else {
      // «От первой ставки» (rass4et): банк = сумма ставок на N шагов
      st1 = params.firstBet!;
      initialBank = st1 * K;
    }
    let bank = initialBank;
    let cumulativeProfit = 0;
    let maxDrawdown = 0;
    let maxBet = 0;
    let wins = 0;
    let bust = false;
    const steps: StepResult[] = [];

    for (let step = 1; step <= stepsCount; step++) {
      const bet = st1 * coeffs[step - 1];

      if (bank + 1e-9 < bet) {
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
      maxBet = Math.max(maxBet, bet);

      // Догон: шаги 1…N−1 — проигрыши, шаг N — выигрыш
      const isWin = step === stepsCount;

      let profitLoss: number;
      if (isWin) {
        profitLoss = bet * k;
        bank += profitLoss;
        wins++;
      } else {
        profitLoss = -bet;
        bank -= bet;
      }

      cumulativeProfit += profitLoss;
      maxDrawdown = Math.max(maxDrawdown, initialBank - bank);

      steps.push({
        step,
        betAmount: bet,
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
