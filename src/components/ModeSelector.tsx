import { CalculationMode } from '../types';

interface Props {
  mode: CalculationMode;
  onChange: (mode: CalculationMode) => void;
  allowBank: boolean;
}

export function ModeSelector({ mode, onChange, allowBank }: Props) {
  return (
    <div className="card">
      <div className="card-title">Режим расчёта</div>
      <div className="radio-group">
        <div className="radio-option">
          <input
            type="radio"
            id="mode-firstbet"
            name="mode"
            value="firstBet"
            checked={mode === 'firstBet'}
            onChange={() => onChange('firstBet')}
          />
          <label htmlFor="mode-firstbet">
            <span className="icon">🎯</span>
            <span className="name">От первой ставки</span>
          </label>
        </div>
        {allowBank && (
          <div className="radio-option">
            <input
              type="radio"
              id="mode-bank"
              name="mode"
              value="bank"
              checked={mode === 'bank'}
              onChange={() => onChange('bank')}
            />
            <label htmlFor="mode-bank">
              <span className="icon">🏦</span>
              <span className="name">От банка</span>
            </label>
          </div>
        )}
      </div>
      {!allowBank && (
        <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '8px'}}>
          Режим «От банка» доступен только для Мартингейла и Антидогона.
        </p>
      )}
    </div>
  );
}
