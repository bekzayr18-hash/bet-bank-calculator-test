import { StrategyParams, CalculationResult, StepResult } from '../types';

export interface SeriesPlan {
  /** Сколько матчей будет рассчитано. При выигрышном матче серия заканчивается на нём. */
  matches: number;
  /** Номер матча с выигрышем; 0 — выигрышного матча нет. */
  winningMatch: number;
  /** Номер шага с выигрышем внутри выигрышного матча; 0 — выигрыша нет. */
  winStep: number;
}

/**
 * Разворачивает настройки «Выигрыш на шаге» и «Серия» в план расчёта.
 * - Без серии: один матч; выигрыш на шаге winStep, если winStep > 0.
 * - С серией: матчи 1..seriesMatches; если задан winningMatch и winStep > 0,
 *   серия заканчивается на выигрышном матче. Если winningMatch = 0 или winStep = 0,
 *   все матчи серии проигрышные.
 */
export function getSeriesPlan(params: StrategyParams): SeriesPlan {
  const winStepRaw = params.winStep ?? 0;
  const winStep = winStepRaw > 0 ? Math.min(Math.floor(winStepRaw), params.maxSteps) : 0;

  if (!params.seriesEnabled) {
    return { matches: 1, winningMatch: winStep > 0 ? 1 : 0, winStep };
  }

  const requested = Math.min(Math.max(Math.floor(params.seriesMatches ?? 1), 1), 5);
  let winningMatch = Math.floor(params.winningMatch ?? 0);
  if (winningMatch < 0 || winningMatch > requested) winningMatch = 0;

  if (winStep === 0 || winningMatch === 0) {
    return { matches: requested, winningMatch: 0, winStep };
  }

  return { matches: winningMatch, winningMatch, winStep };
}

export function isWinAt(plan: SeriesPlan, match: number, stepInMatch: number): boolean {
  return plan.winningMatch === match && plan.winStep === stepInMatch;
}

/** Общая валидация параметров, не зависящих от стратегии. */
export function validateCommon(params: StrategyParams): string | null {
  if (!params.odds || params.odds < 1.01) return 'Коэффициент должен быть > 1.01';
  if (!params.maxSteps || params.maxSteps < 1) return 'Нужно минимум 1 шаг';
  if (params.maxSteps > 100) return 'Максимум 100 шагов в матче';

  if (params.winStep !== undefined) {
    if (!Number.isInteger(params.winStep) || params.winStep < 0 || params.winStep > params.maxSteps) {
      return `Выигрыш на шаге: 0 (без выигрыша) или от 1 до ${params.maxSteps}`;
    }
  }

  if (params.seriesEnabled) {
    if (
      params.seriesMatches === undefined ||
      !Number.isInteger(params.seriesMatches) ||
      params.seriesMatches < 1 ||
      params.seriesMatches > 5
    ) {
      return 'В серии может быть от 1 до 5 матчей';
    }
    if (params.winningMatch !== undefined) {
      if (!Number.isInteger(params.winningMatch) || params.winningMatch < 0) {
        return 'Матч с выигрышем: «—» (нет) или номер матча в серии';
      }
      if (params.winningMatch > params.seriesMatches) {
        return `Матч с выигрышем: «—» (нет) или от 1 до ${params.seriesMatches}`;
      }
    }
  }

  return null;
}

export interface RawStep {
  match: number;
  stepInMatch: number;
  betAmount: number;
  isWin: boolean;
  profitLoss: number;
}

/**
 * Собирает результат по готовой последовательности ставок и исходов.
 * Банк трактуется так: проигрыш уменьшает банк на ставку,
 * выигрыш добавляет чистую прибыль ставка × (kf − 1).
 */
export function buildResultFromRaw(
  raw: RawStep[],
  initialBank: number,
  matchCount: number
): CalculationResult {
  let bank = initialBank;
  let cumulativeProfit = 0;
  let maxDrawdown = 0;
  let maxBet = 0;
  let wins = 0;
  const steps: StepResult[] = [];

  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    const bankBefore = bank;
    if (r.isWin) {
      bank += r.profitLoss;
      wins++;
    } else {
      bank -= r.betAmount;
    }
    // убираем малый вычислительный «мусор» плавающей точки
    if (Math.abs(bank) < 1e-8 * Math.max(1, initialBank)) bank = 0;

    cumulativeProfit += r.profitLoss;
    maxDrawdown = Math.max(maxDrawdown, initialBank - bank);
    maxBet = Math.max(maxBet, r.betAmount);

    steps.push({
      step: i + 1,
      match: r.match,
      stepInMatch: r.stepInMatch,
      betAmount: r.betAmount,
      bankBefore,
      bankAfter: bank,
      profitLoss: r.profitLoss,
      isWin: r.isWin,
      cumulativeProfit,
    });
  }

  const actualMatches = steps.length > 0 ? steps[steps.length - 1].match : 0;

  return {
    steps,
    totalBet: steps.reduce((sum, s) => sum + s.betAmount, 0),
    finalBank: bank,
    totalProfit: cumulativeProfit,
    maxDrawdown,
    maxBet,
    winRate: steps.length > 0 ? wins / steps.length : 0,
    bust: bank <= 1e-9,
    matchCount: Math.max(matchCount, actualMatches),
  };
}
