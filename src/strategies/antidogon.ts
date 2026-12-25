import { Strategy, StrategyParams, CalculationResult } from '../types';
import { validateCommon, buildResultFromRaw, RawStep } from './common';

const SESSION_STEPS = 3;

/**
 * Антидогон с точкой безубыточности.
 * Сессия = 3 ставки:
 *   1-я = 2-я = база;
 *   3-я = база × 2 / (kf − 1) — чтобы выигрыш на 3-м шаге закрыл убыток в 0.
 * При kf = 2: база, база, 2×база (1-1-2).
 * В каждой следующей сессии (до 5) база удваивается.
 */
export const antidogonStrategy: Strategy = {
  id: 'antidogon',
  name: 'Антидогон',
  description: '3 ставки в сессии: 1-я = 2-я = база, 3-я — для выхода в 0; база удваивается в каждой сессии.',
  icon: '🛡️',
  supportsBank: true,
  defaultParams: {
    maxSteps: SESSION_STEPS,
    odds: 2.0,
  },
  validateParams(params: StrategyParams): string | null {
    const hasBank = params.bank !== undefined && params.bank > 0;
    const hasFirstBet = params.firstBet !== undefined && params.firstBet > 0;
    if (!hasBank && !hasFirstBet) return 'Укажите банк или первую ставку';

    // Сессия всегда состоит из 3 ставок — проверяем выигрышный шаг в пределах 1..3
    const common = validateCommon({ ...params, maxSteps: SESSION_STEPS });
    if (common) return common;
    return null;
  },
  calculate(params: StrategyParams): CalculationResult {
    const odds = params.odds;
    const thirdCoeff = 2 / (odds - 1); // 3-я ставка = база × 2/(kf−1)

    const sessionCount = params.seriesEnabled
      ? Math.min(Math.max(Math.floor(params.seriesMatches ?? 1), 1), 5)
      : 1;

    const winStepRaw = params.winStep ?? 0;
    const winStep = winStepRaw > 0 ? Math.min(Math.floor(winStepRaw), SESSION_STEPS) : 0;

    let winningSession = 0;
    if (winStep > 0) {
      if (params.seriesEnabled) {
        const wm = Math.floor(params.winningMatch ?? 0);
        if (wm >= 1 && wm <= sessionCount) winningSession = wm;
      } else {
        winningSession = 1;
      }
    }

    // Сумма коэффициентов ставок по всем сессиям при базе = 1
    const perSessionCoeff = 2 + thirdCoeff;
    const totalCoeff = perSessionCoeff * (Math.pow(2, sessionCount) - 1);

    const bankMode = params.bank !== undefined && params.bank > 0;
    const initialBankFromUser = bankMode ? params.bank! : 0;
    const baseBet = bankMode ? initialBankFromUser / totalCoeff : params.firstBet!;

    const raw: RawStep[] = [];

    for (let session = 1; session <= sessionCount; session++) {
      const base = baseBet * Math.pow(2, session - 1);
      const bets = [base, base, base * thirdCoeff];

      for (let s = 1; s <= SESSION_STEPS; s++) {
        const bet = bets[s - 1];
        const isWin = winningSession === session && winStep === s;
        const profitLoss = isWin ? bet * (odds - 1) : -bet;

        raw.push({ match: session, stepInMatch: s, betAmount: bet, isWin, profitLoss });
        if (isWin) break; // выигрыш завершает сессию
      }
    }

    const initialBank = bankMode
      ? initialBankFromUser
      : raw.reduce((sum, r) => sum + r.betAmount, 0);

    return buildResultFromRaw(raw, initialBank, sessionCount);
  },
};
