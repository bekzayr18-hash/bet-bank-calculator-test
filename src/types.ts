/** Типы для финансовых стратегий ставок */

export type StrategyId =
  | 'martingale'
  | 'antidogon'
  | 'fibonacci'
  | 'dalembert'
  | 'kelly'
  | 'flat';

export type CalculationMode = 'bank' | 'firstBet';

export interface StrategyParams {
  /** Размер банка (режим «от банка» — только для Мартингейла) */
  bank?: number;
  /** Размер первой ставки (режим «от первой ставки») */
  firstBet?: number;
  /** Коэффициент (decimal odds) */
  odds: number;
  /** Глубина догона: максимум шагов (ставок) в одном матче */
  maxSteps: number;
  /** Номер шага, на котором фиксируется выигрыш. 0 — без выигрыша (все шаги проигрышные) */
  winStep?: number;
  /** Включить серию из нескольких матчей подряд */
  seriesEnabled?: boolean;
  /** Количество матчей в серии (1–5) */
  seriesMatches?: number;
  /** В каком матче серии будет выигрыш. 0 — ни в одном (все матчи проигрышные) */
  winningMatch?: number;
  /** Мартингейл: фиксированная прибыль от первой ставки или фиксированный множитель */
  martingaleMode?: 'profit' | 'multiplier';
  /** Мартингейл в режиме множителя: во сколько раз растёт ставка после проигрыша */
  martingaleMultiplier?: number;
  /** Флат: процент от банка или фиксированная ставка */
  flatMode?: 'percent' | 'fixed';
  /** Для Келли: вероятность прохождения (0-1) */
  kellyProbability?: number;
  /** Для Келли: фракция (0-1), обычно 0.25-0.5 */
  kellyFraction?: number;
  /** Для Флат: % от банка */
  flatPercent?: number;
}

export interface StepResult {
  /** Сквозной номер шага во всём расчёте */
  step: number;
  /** Номер матча в серии (с 1) */
  match: number;
  /** Номер шага внутри матча (с 1) */
  stepInMatch: number;
  betAmount: number;
  bankBefore: number;
  bankAfter: number;
  profitLoss: number;
  isWin: boolean;
  cumulativeProfit: number;
}

export interface CalculationResult {
  steps: StepResult[];
  totalBet: number;
  finalBank: number;
  totalProfit: number;
  maxDrawdown: number;
  maxBet: number;
  winRate: number;
  bust: boolean; // банк обнулен до конца шагов
  /** Сколько матчей реально рассчитано */
  matchCount: number;
}

export interface Strategy {
  id: StrategyId;
  name: string;
  description: string;
  icon: string;
  /** Поддерживает ли режим «От банка» (сейчас — Мартингейл и Антидогон) */
  supportsBank?: boolean;
  calculate: (params: StrategyParams) => CalculationResult;
  validateParams: (params: StrategyParams) => string | null; // null = OK, string = error message
  defaultParams: Partial<StrategyParams>;
}
