import { Strategy } from '../types';
import { martingaleStrategy } from './martingale';
import { flatStrategy } from './flat';
import { antidogonStrategy } from './antidogon';
import { fibonacciStrategy } from './fibonacci';
import { dalembertStrategy } from './dalembert';
import { kellyStrategy } from './kelly';

/** Все доступные стратегии в порядке отображения */
export const strategies: Strategy[] = [
  martingaleStrategy,
  flatStrategy,
  antidogonStrategy,
  fibonacciStrategy,
  dalembertStrategy,
  kellyStrategy,
];

/** Найти стратегию по ID */
export function getStrategy(id: string): Strategy | undefined {
  return strategies.find(s => s.id === id);
}

/** ID стратегии по умолчанию */
export const DEFAULT_STRATEGY_ID = 'martingale';
