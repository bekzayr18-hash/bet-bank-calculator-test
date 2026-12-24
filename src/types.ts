/** Типы для финансовых стратегий ставок */

export type StrategyId =
  | 'martingale'
  | 'fibonacci'
  | 'dalembert'
  | 'kelly'
  | 'flat';

export type CalculationMode = 'bank' | 'firstBet';

export interface StrategyParams {
  /** Размер банка (если режим bank) */
  bank?: number;
  /** Размер первой ставки (если режим firstBet) */
  firstBet?: number;
  /** Коэффициент (decimal odds) */
  odds: number;
  /** Максимальное количество шагов/итераций */
  maxSteps: number;
  /** Для Мартингейла: лимит удвоений */
  martingaleLimit?: number;
  /** Для Келли: вероятность прохождения (0-1) */
  kellyProbability?: number;
  /** Для Келли: фракция (0-1), обычно 0.25-0.5 */
  kellyFraction?: number;
  /** Для Флат: % от банка */
  flatPercent?: number;
}

export interface StepResult {
  step: number;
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
}

export interface Strategy {
  id: StrategyId;
  name: string;
  description: string;
  icon: string;
  calculate: (params: StrategyParams) => CalculationResult;
  validateParams: (params: StrategyParams) => string | null; // null = OK, string = error message
  defaultParams: Partial<StrategyParams>;
}