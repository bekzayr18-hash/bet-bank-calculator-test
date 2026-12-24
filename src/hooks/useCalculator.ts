import { useState, useCallback, useMemo } from 'react';
import { StrategyParams, CalculationResult, CalculationMode } from '../types';
import { strategies, getStrategy, DEFAULT_STRATEGY_ID } from '../strategies';

export function useCalculator() {
  const [mode, setMode] = useState<CalculationMode>('bank');
  const [bank, setBank] = useState<string>('');
  const [firstBet, setFirstBet] = useState<string>('');
  const [odds, setOdds] = useState<string>('2.0');
  const [maxSteps, setMaxSteps] = useState<string>('10');
  const [strategyId, setStrategyId] = useState<string>(DEFAULT_STRATEGY_ID);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Стратегия-специфичные параметры
  const [martingaleLimit, setMartingaleLimit] = useState<string>('7');
  const [kellyProbability, setKellyProbability] = useState<string>('0.55');
  const [kellyFraction, setKellyFraction] = useState<string>('0.25');
  const [flatPercent, setFlatPercent] = useState<string>('3');

  const strategy = useMemo(() => getStrategy(strategyId), [strategyId]);

  const buildParams = useCallback((): StrategyParams => {
    const base: StrategyParams = {
      odds: parseFloat(odds) || 2.0,
      maxSteps: parseInt(maxSteps) || 10,
    };

    if (mode === 'bank') {
      base.bank = parseFloat(bank) || 0;
    } else {
      base.firstBet = parseFloat(firstBet) || 0;
    }

    // Стратегия-специфичные
    switch (strategyId) {
      case 'martingale':
        base.martingaleLimit = parseInt(martingaleLimit) || 7;
        break;
      case 'kelly':
        base.kellyProbability = parseFloat(kellyProbability) || 0.55;
        base.kellyFraction = parseFloat(kellyFraction) || 0.25;
        break;
      case 'flat':
        base.flatPercent = parseFloat(flatPercent) || 3;
        break;
    }

    return base;
  }, [mode, bank, firstBet, odds, maxSteps, strategyId, martingaleLimit, kellyProbability, kellyFraction, flatPercent]);

  const calculate = useCallback(() => {
    setError(null);
    if (!strategy) {
      setError('Стратегия не найдена');
      return;
    }

    const params = buildParams();
    const validationError = strategy.validateParams(params);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      const calculationResult = strategy.calculate(params);
      setResult(calculationResult);
    } catch (e) {
      setError('Ошибка расчёта: ' + (e instanceof Error ? e.message : String(e)));
    }
  }, [strategy, buildParams]);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  // Смена стратегии или режима сбрасывает результат и прошлую ошибку,
  // иначе сообщение от предыдущей стратегии остаётся на экране.
  const changeStrategy = useCallback((id: string) => {
    setStrategyId(id);
    reset();
  }, [reset]);

  const changeMode = useCallback((next: CalculationMode) => {
    setMode(next);
    reset();
  }, [reset]);

  return {
    // Состояние
    mode,
    setMode: changeMode,
    bank,
    setBank,
    firstBet,
    setFirstBet,
    odds,
    setOdds,
    maxSteps,
    setMaxSteps,
    strategyId,
    setStrategyId: changeStrategy,
    strategy,
    strategies,
    result,
    error,
    // Стратегия-специфичные
    martingaleLimit,
    setMartingaleLimit,
    kellyProbability,
    setKellyProbability,
    kellyFraction,
    setKellyFraction,
    flatPercent,
    setFlatPercent,
    // Действия
    calculate,
    reset,
  };
}
