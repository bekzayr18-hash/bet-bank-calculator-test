import { useEffect, useState } from 'react';
import { useCalculator } from './hooks/useCalculator';
import { useTelegram } from './hooks/useTelegram';
import { ModeSelector } from './components/ModeSelector';
import { StrategySelector } from './components/StrategySelector';
import { InputFields } from './components/InputFields';
import { Results } from './components/Results';
import { StrategyDetailScreen } from './components/StrategyDetailScreen';
import { PromoFooter } from './components/PromoFooter';

export default function App() {
  const {
    isReady,
    theme,
    hapticImpact,
    hapticNotification,
    showMainButton,
    hideMainButton,
    showBackButton,
    hideBackButton,
    expand,
  } = useTelegram();

  const [detailOpen, setDetailOpen] = useState(false);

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
    setStrategyId,
    strategy,
    strategies,
    result,
    error,
    kellyProbability,
    setKellyProbability,
    kellyFraction,
    setKellyFraction,
    calculate,
    reset,
  } = useCalculator();

  // Показываем Main Button когда есть данные для расчёта
  useEffect(() => {
    if (!isReady) return;
    if (detailOpen) {
      hideMainButton();
      return;
    }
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
  }, [isReady, detailOpen, mode, bank, firstBet, odds, maxSteps, showMainButton, hideMainButton, hapticImpact, calculate]);

  // Кнопка «Назад» Telegram: на экране «Подробнее» — возврат к калькулятору
  useEffect(() => {
    if (!isReady) return;
    if (detailOpen) {
      showBackButton(() => setDetailOpen(false));
    } else {
      hideBackButton();
    }
  }, [isReady, detailOpen, showBackButton, hideBackButton]);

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
      case 'winStep': setWinStep(value); break;
      case 'seriesEnabled': setSeriesEnabled(value === 'true'); break;
      case 'seriesMatches': setSeriesMatches(value); break;
      case 'winningMatch': setWinningMatch(value); break;
      case 'martingaleMode': setMartingaleMode(value === 'multiplier' ? 'multiplier' : 'profit'); break;
      case 'martingaleMultiplier': setMartingaleMultiplier(value); break;
      case 'flatMode': setFlatMode(value === 'fixed' ? 'fixed' : 'percent'); break;
      case 'kellyProbability': setKellyProbability(value); break;
      case 'kellyFraction': setKellyFraction(value); break;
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
      {detailOpen && strategy ? (
        <StrategyDetailScreen strategy={strategy} onBack={() => setDetailOpen(false)} />
      ) : (
        <>
          <header>
            <h1>Bet Bank Calculator</h1>
            <p className="subtitle">Расчёт банка по финансовым стратегиям</p>
          </header>

          <main style={{flex: 1}}>
            <ModeSelector
              mode={mode}
              onChange={setMode}
              allowBank={strategy?.supportsBank === true}
            />

            <StrategySelector
              strategies={strategies}
              selectedId={strategyId}
              onChange={setStrategyId}
              onDetails={() => {
                hapticImpact('light');
                setDetailOpen(true);
              }}
            />

            <InputFields
              mode={mode}
              strategy={strategy}
              values={{
                bank,
                firstBet,
                odds,
                maxSteps,
                winStep,
                seriesEnabled,
                seriesMatches,
                winningMatch,
                martingaleMode,
                martingaleMultiplier,
                flatMode,
                kellyProbability,
                kellyFraction,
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

            <Results result={result} odds={parseFloat(odds) || 2.0} />
          </main>

          <footer className="disclaimer">
            ⚠ <strong>Важно:</strong> Этот калькулятор — учебный инструмент для понимания математики стратегий.
            Ставки несут высокий риск потери денег. Никогда не ставьте больше, чем готовы потерять.
            Стратегии вроде Мартингейла <strong>гарантированно ведут к потере банка</strong> на длинной дистанции.
          </footer>
          <PromoFooter />
        </>
      )}
    </div>
  );
}
