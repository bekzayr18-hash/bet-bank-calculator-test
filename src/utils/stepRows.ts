import { StepResult } from '../types';

export interface StepRow extends StepResult {
  /** Накопленный расход (сумма ставок нарастающим итогом, включая текущую) */
  spent: number;
  /**
   * Доход, если бы выигрыш наступил на этом шаге, с учётом предыдущих расходов:
   * ставка × (kf − 1) − расход до этого шага.
   * На шаге N (фактический выигрыш) совпадает с итоговым доходом серии.
   */
  income: number;
}

export function buildStepRows(steps: StepResult[], odds: number): StepRow[] {
  let spent = 0;
  return steps.map(s => {
    const spentBefore = spent;
    spent += s.betAmount;
    const income = s.betAmount > 0 ? s.betAmount * (odds - 1) - spentBefore : 0;
    return { ...s, spent, income };
  });
}
