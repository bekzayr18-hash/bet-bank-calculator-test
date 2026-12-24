import { useEffect } from 'react';
import { useCalculator } from './hooks/useCalculator';
import { useTelegram } from './hooks/useTelegram';
import { ModeSelector } from './components/ModeSelector';
import { StrategySelector } from './components/StrategySelector';
import { InputFields } from './components/InputFields';
import { Results } from './components/Results';

export default function App() {
  const {
    isReady,
    theme,
    hapticImpact,
    hapticNotification,
    showMainButton,
    hideMainButton,
    expand,
  } = useTelegram();

  const {
    mode,
    setMode,
    bank,
    setBank,
    firstBet,
    setFirstBet,
    odds,
    setOdds,
    maxSteps,
    setMaxSteps,
    strategyId,
    setStrategyId,
    strategy,
    strategies,
    result,
    error,
    martingaleLimit,
    setMartingaleLimit,
    kellyProbability,
    setKellyProbability,
    kellyFraction,
    setKellyFraction,
    flatPercent,
    setFlatPercent,
    calculate,
    reset,
  } = useCalculator();

  // Показываем Main Button когда есть данные для расчёта
  useEffect(() => {
    if (!isReady) return;
    const canCalculate = mode === 'bank'
      ? (bank && odds && maxSteps)
      : (firstBet && odds && maxSteps);
    if (canCalculate) {
      showMainButton(() => {
        hapticImpact('medium');
        calculate();
      });
    } else {
      hideMainButton();
    }
  }, [isReady, mode, bank, firstBet, odds, maxSteps, showMainButton, hideMainButton, hapticImpact, calculate]);

  // Расширяем на весь экран при загрузке
  useEffect(() => {
    if (isReady) expand();
  }, [isReady, expand]);

  const handleInputChange = (field: string, value: string) => {
    switch (field) {
      case 'bank': setBank(value); break;
      case 'firstBet': setFirstBet(value); break;
      case 'odds': setOdds(value); break;
      case 'maxSteps': setMaxSteps(value); break;
      case 'martingaleLimit': setMartingaleLimit(value); break;
      case 'kellyProbability': setKellyProbability(value); break;
      case 'kellyFraction': setKellyFraction(value); break;
      case 'flatPercent': setFlatPercent(value); break;
    }
    reset(); // сбрасываем результат при изменении параметров
  };

  const handleCalculate = () => {
    hapticImpact('medium');
    calculate();
    if (result) hapticNotification('success');
    if (error) hapticNotification('error');
  };

  if (!isReady) {
    return (
      <div className="app" style={{justifyContent: 'center', alignItems: 'center'}}>
        <div style={{color: 'var(--tg-theme-hint-color)'}}>Загрузка…</div>
      </div>
    );
  }

  return (
    <div className="app" data-theme={theme}>
      <header>
        <h1>Bet Bank Calculator</h1>
        <p className="subtitle">Расчёт банка по финансовым стратегиям</p>
      </header>

      <main style={{flex: 1}}>
        <ModeSelector mode={mode} onChange={setMode} />

        <StrategySelector
          strategies={strategies}
          selectedId={strategyId}
          onChange={setStrategyId}
        />

        <InputFields
          mode={mode}
          strategy={strategy}
          values={{
            bank,
            firstBet,
            odds,
            maxSteps,
            martingaleLimit,
            kellyProbability,
            kellyFraction,
            flatPercent,
          }}
          onChange={handleInputChange}
          error={error}
        />

        <button
          className="btn btn-primary"
          onClick={handleCalculate}
          disabled={error !== null || (mode === 'bank' ? !bank : !firstBet) || !odds || !maxSteps}
        >
          Рассчитать
        </button>

        <Results result={result} />
      </main>

      <footer className="disclaimer">
        ⚠ <strong>Важно:</strong> Этот калькулятор — учебный инструмент для понимания математики стратегий.
        Ставки несут высокий риск потери денег. Никогда не ставьте больше, чем готовы потерять.
        Стратегии вроде Мартингейла <strong>гарантированно ведут к потере банка</strong> на длинной дистанции.
      </footer>
    </div>
  );
}