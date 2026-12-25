import { useState, useCallback, useMemo } from 'react';
import { StrategyParams, CalculationResult, CalculationMode } from '../types';
import { strategies, getStrategy, DEFAULT_STRATEGY_ID } from '../strategies';

export function useCalculator() {
  const [mode, setMode] = useState<CalculationMode>('firstBet');
  const [bank, setBank] = useState<string>('');
  const [firstBet, setFirstBet] = useState<string>('100');
  const [odds, setOdds] = useState<string>('2.0');
  const [maxSteps, setMaxSteps] = useState<string>('5');
  const [winStep, setWinStep] = useState<string>('0');
  const [seriesEnabled, setSeriesEnabled] = useState<boolean>(false);
  const [seriesMatches, setSeriesMatches] = useState<string>('3');
  const [winningMatch, setWinningMatch] = useState<string>('0');
  const [martingaleMode, setMartingaleMode] = useState<'profit' | 'multiplier'>('profit');
  const [martingaleMultiplier, setMartingaleMultiplier] = useState<string>('2');
  const [flatMode, setFlatMode] = useState<'percent' | 'fixed'>('percent');
  const [strategyId, setStrategyId] = useState<string>(DEFAULT_STRATEGY_ID);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Стратегия-специфичные параметры (Келли)
  const [kellyProbability, setKellyProbability] = useState<string>('0.55');
  const [kellyFraction, setKellyFraction] = useState<string>('0.25');

  const strategy = useMemo(() => getStrategy(strategyId), [strategyId]);

  const buildParams = useCallback((): StrategyParams => {
    const base: StrategyParams = {
      odds: parseFloat(odds) || 2.0,
      maxSteps: strategyId === 'antidogon' ? 3 : (parseInt(maxSteps) || 10),
      winStep: Math.max(0, parseInt(winStep) || 0),
      seriesEnabled,
    };

    // «От банка» доступен только для Мартингейла и Антидогона; для остальных — от первой ставки
    if (mode === 'bank' && (strategyId === 'martingale' || strategyId === 'antidogon')) {
      base.bank = parseFloat(bank) || 0;
    } else {
      base.firstBet = parseFloat(firstBet) || 0;
    }

    if (seriesEnabled) {
      const sm = Math.min(Math.max(parseInt(seriesMatches) || 1, 1), 5);
      base.seriesMatches = sm;
      const wm = parseInt(winningMatch) || 0;
      base.winningMatch = wm > sm ? 0 : Math.max(0, wm);
    }

    if (strategyId === 'martingale') {
      base.martingaleMode = martingaleMode;
      if (martingaleMode === 'multiplier') {
        base.martingaleMultiplier = parseFloat(martingaleMultiplier) || 2;
      }
    }

    if (strategyId === 'flat') {
      base.flatMode = flatMode;
    }

    if (strategyId === 'kelly') {
      base.kellyProbability = parseFloat(kellyProbability) || 0.55;
      base.kellyFraction = parseFloat(kellyFraction) || 0.25;
    }

    return base;
  }, [
    mode, bank, firstBet, odds, maxSteps, winStep,
    seriesEnabled, seriesMatches, winningMatch,
    martingaleMode, martingaleMultiplier,
    strategyId, kellyProbability, kellyFraction, flatMode,
  ]);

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

  // Смена стратегии сбрасывает результат и прошлую ошибку.
  // «От банка» доступен только для Мартингейла — иначе переключаем на первую ставку.
  const changeStrategy = useCallback((id: string) => {
    setStrategyId(id);
    if (id !== 'martingale' && id !== 'antidogon' && mode === 'bank') {
      setMode('firstBet');
    }
    reset();
  }, [mode, reset]);

  const changeMode = useCallback((next: CalculationMode) => {
    if (next === 'bank' && strategyId !== 'martingale' && strategyId !== 'antidogon') {
      setMode('firstBet');
    } else {
      setMode(next);
    }
    reset();
  }, [strategyId, reset]);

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
    winStep,
    setWinStep,
    seriesEnabled,
    setSeriesEnabled,
    seriesMatches,
    setSeriesMatches,
    winningMatch,
    setWinningMatch,
    martingaleMode,
    setMartingaleMode,
    martingaleMultiplier,
    setMartingaleMultiplier,
    flatMode,
    setFlatMode,
    strategyId,
    setStrategyId: changeStrategy,
    strategy,
    strategies,
    result,
    error,
    // Стратегия-специфичные
    kellyProbability,
    setKellyProbability,
    kellyFraction,
    setKellyFraction,
    // Действия
    calculate,
    reset,
  };
}
