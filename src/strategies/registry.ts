import { Strategy } from '../types';
import { martingaleStrategy } from './martingale';
import { fibonacciStrategy } from './fibonacci';
import { dalembertStrategy } from './dalembert';
import { kellyStrategy } from './kelly';
import { flatStrategy } from './flat';

/** Все доступные стратегии в порядке отображения */
export const strategies: Strategy[] = [
  flatStrategy,
  dalembertStrategy,
  fibonacciStrategy,
  martingaleStrategy,
  kellyStrategy,
];

/** Найти стратегию по ID */
export function getStrategy(id: string): Strategy | undefined {
  return strategies.find(s => s.id === id);
}

/** ID стратегии по умолчанию */
export const DEFAULT_STRATEGY_ID = 'martingale';
