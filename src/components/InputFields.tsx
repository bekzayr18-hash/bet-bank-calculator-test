import { Strategy, CalculationMode } from '../types';

interface Props {
  mode: CalculationMode;
  strategy: Strategy | undefined;
  values: {
    bank: string;
    firstBet: string;
    odds: string;
    maxSteps: string;
    martingaleLimit: string;
    kellyProbability: string;
    kellyFraction: string;
    flatPercent: string;
  };
  onChange: (field: string, value: string) => void;
  error: string | null;
}

export function InputFields({ mode, strategy, values, onChange, error }: Props) {
  const { bank, firstBet, odds, maxSteps, martingaleLimit, kellyProbability, kellyFraction, flatPercent } = values;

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

        <div className="input-group">
          <label htmlFor="maxSteps">Количество шагов</label>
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
        </div>

        {/* Стратегия-специфичные поля */}
        {strategy?.id === 'martingale' && (
          <div className="input-group">
            <label htmlFor="martingaleLimit">Лимит удвоений (макс. шаг прогрессии)</label>
            <input
              type="number"
              id="martingaleLimit"
              inputMode="numeric"
              step="1"
              min="1"
              max="20"
              value={martingaleLimit}
              onChange={e => onChange('martingaleLimit', e.target.value)}
              placeholder="7"
            />
          </div>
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
            <label htmlFor="flatPercent">% от банка на ставку</label>
            <input
              type="number"
              id="flatPercent"
              inputMode="decimal"
              step="0.1"
              min="0.1"
              max="20"
              value={flatPercent}
              onChange={e => onChange('flatPercent', e.target.value)}
              placeholder="3"
            />
          </div>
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