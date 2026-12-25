import { Strategy, CalculationMode } from '../types';

interface Props {
  mode: CalculationMode;
  strategy: Strategy | undefined;
  values: {
    bank: string;
    firstBet: string;
    odds: string;
    maxSteps: string;
    winStep: string;
    seriesEnabled: boolean;
    seriesMatches: string;
    winningMatch: string;
    martingaleMode: 'profit' | 'multiplier';
    martingaleMultiplier: string;
    flatMode: 'percent' | 'fixed';
    kellyProbability: string;
    kellyFraction: string;
  };
  onChange: (field: string, value: string) => void;
  error: string | null;
}

export function InputFields({ mode, strategy, values, onChange, error }: Props) {
  const {
    bank, firstBet, odds, maxSteps, winStep,
    seriesEnabled, seriesMatches, winningMatch,
    martingaleMode, martingaleMultiplier,
    flatMode,
    kellyProbability, kellyFraction,
  } = values;

  const matchesCount = Math.min(Math.max(parseInt(seriesMatches) || 1, 1), 5);
  const wmRaw = parseInt(winningMatch) || 0;
  const winningValue = wmRaw > matchesCount ? 0 : Math.max(wmRaw, 0);
  const stepMax = strategy?.id === 'antidogon' ? 3 : Math.max(parseInt(maxSteps) || 1, 1);

  return (
    <>
      <div className="card">
        <div className="card-title">Параметры</div>

        {mode === 'bank' ? (
          <div className="input-group">
            <label htmlFor="bank">Банк (₽)</label>
            <input
              type="number"
              id="bank"
              inputMode="decimal"
              step="100"
              min="100"
              value={bank}
              onChange={e => onChange('bank', e.target.value)}
              placeholder="10000"
            />
          </div>
        ) : (
          <div className="input-group">
            <label htmlFor="firstBet">Первая ставка (₽)</label>
            <input
              type="number"
              id="firstBet"
              inputMode="decimal"
              step="10"
              min="1"
              value={firstBet}
              onChange={e => onChange('firstBet', e.target.value)}
              placeholder="100"
            />
          </div>
        )}

        <div className="input-group">
          <label htmlFor="odds">Коэффициент (decimal)</label>
          <input
            type="number"
            id="odds"
            inputMode="decimal"
            step="0.01"
            min="1.01"
            max="100"
            value={odds}
            onChange={e => onChange('odds', e.target.value)}
            placeholder="2.00"
          />
        </div>

        {strategy?.id === 'antidogon' ? (
          <div className="input-group">
            <label>Сессия Антидогона</label>
            <div className="formula" style={{padding: '10px 12px'}}>
              3 ставки: 1-я = 2-я = база, 3-я = 2×база/(kf−1) — выход в 0
            </div>
            <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '6px'}}>
              При kf = 2 это база, база, 2×база. В каждой следующей сессии база удваивается (до 5 сессий).
            </p>
          </div>
        ) : (
          <div className="input-group">
            <label htmlFor="maxSteps">Шагов в матче (глубина догона)</label>
            <input
              type="number"
              id="maxSteps"
              inputMode="numeric"
              step="1"
              min="1"
              max="100"
              value={maxSteps}
              onChange={e => onChange('maxSteps', e.target.value)}
              placeholder="10"
            />
            <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '6px'}}>
              Максимум ставок в одном матче.
            </p>
          </div>
        )}

        <div className="input-group">
          <label htmlFor="winStep">Выигрыш на шаге (0 — без выигрыша)</label>
          <input
            type="number"
            id="winStep"
            inputMode="numeric"
            step="1"
            min="0"
            max={stepMax}
            value={winStep}
            onChange={e => onChange('winStep', e.target.value)}
            placeholder="0"
          />
          <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '6px'}}>
            0 — все шаги проигрышные. Иначе укажите номер шага (1…N), на котором фиксируется выигрыш.
          </p>
        </div>

        {/* Стратегия-специфичные поля */}
        {strategy?.id === 'martingale' && (
          <>
            <div className="input-group">
              <label htmlFor="martingaleMode">Прогрессия Мартингейла</label>
              <div className="select-wrapper">
                <select
                  id="martingaleMode"
                  value={martingaleMode}
                  onChange={e => onChange('martingaleMode', e.target.value)}
                >
                  <option value="profit">Фиксированная прибыль от первой ставки</option>
                  <option value="multiplier">Фиксированный множитель</option>
                </select>
              </div>
            </div>
            {martingaleMode === 'multiplier' && (
              <div className="input-group">
                <label htmlFor="martingaleMultiplier">Множитель ставки (больше 1)</label>
                <input
                  type="number"
                  id="martingaleMultiplier"
                  inputMode="decimal"
                  step="0.1"
                  min="1.01"
                  max="100"
                  value={martingaleMultiplier}
                  onChange={e => onChange('martingaleMultiplier', e.target.value)}
                  placeholder="2"
                />
                <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '6px'}}>
                  Каждая следующая ставка = предыдущая × множитель.
                </p>
              </div>
            )}
          </>
        )}

        {strategy?.id === 'kelly' && (
          <>
            <div className="input-group">
              <label htmlFor="kellyProbability">Вероятность прохождения (0-1)</label>
              <input
                type="number"
                id="kellyProbability"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max="0.99"
                value={kellyProbability}
                onChange={e => onChange('kellyProbability', e.target.value)}
                placeholder="0.55"
              />
            </div>
            <div className="input-group">
              <label htmlFor="kellyFraction">Фракция Келли (0-1, обычно 0.25-0.5)</label>
              <input
                type="number"
                id="kellyFraction"
                inputMode="decimal"
                step="0.05"
                min="0.01"
                max="1"
                value={kellyFraction}
                onChange={e => onChange('kellyFraction', e.target.value)}
                placeholder="0.25"
              />
            </div>
          </>
        )}

        {strategy?.id === 'flat' && (
          <div className="input-group">
            <label htmlFor="flatMode">Тип ставки Флата</label>
            <div className="select-wrapper">
              <select
                id="flatMode"
                value={flatMode}
                onChange={e => onChange('flatMode', e.target.value)}
              >
                <option value="percent">Процент от банка (3%)</option>
                <option value="fixed">Фиксированная ставка</option>
              </select>
            </div>
            {flatMode === 'fixed' && (
              <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '6px'}}>
                Размер ставки не меняется — равен первой ставке.
              </p>
            )}
          </div>
        )}

        {/* Серия матчей */}
        <div className="input-group" style={{marginTop: '4px'}}>
          <label style={{display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer'}}>
            <input
              type="checkbox"
              id="seriesEnabled"
              checked={seriesEnabled}
              onChange={e => onChange('seriesEnabled', e.target.checked ? 'true' : 'false')}
              style={{width: '18px', height: '18px', margin: 0, accentColor: 'var(--tg-theme-button-color)'}}
            />
            <span><strong>Серия</strong> — несколько матчей подряд (до 5)</span>
          </label>
        </div>

        {seriesEnabled && (
          <>
            <div className="input-group">
              <label htmlFor="seriesMatches">Матчей в серии (1–5)</label>
              <input
                type="number"
                id="seriesMatches"
                inputMode="numeric"
                step="1"
                min="1"
                max="5"
                value={seriesMatches}
                onChange={e => onChange('seriesMatches', e.target.value)}
                placeholder="3"
              />
            </div>
            <div className="input-group">
              <label htmlFor="winningMatch">На каком матче серии будет выигрышная ставка</label>
              <div className="select-wrapper">
                <select
                  id="winningMatch"
                  value={String(winningValue)}
                  onChange={e => onChange('winningMatch', e.target.value)}
                >
                  <option value="0">— (нет выигрышного матча)</option>
                  {Array.from({ length: matchesCount }, (_, i) => i + 1).map(n => (
                    <option key={n} value={String(n)}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '-4px'}}>
              Выигрыш в серии произойдёт в выбранном матче на шаге из поля «Выигрыш на шаге». Если там 0
              или выбрано «—», все матчи серии проигрышные. Серия заканчивается на выигрышном матче.
            </p>
          </>
        )}
      </div>

      {error && (
        <div className="card" style={{border: '1px solid #ff4757', background: 'rgba(255, 71, 87, 0.1)'}}>
          <div style={{color: '#ff4757', fontSize: '0.85rem', fontWeight: 500}}>⚠ {error}</div>
        </div>
      )}
    </>
  );
}
