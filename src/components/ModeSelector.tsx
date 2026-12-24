import { CalculationMode } from '../types';

interface Props {
  mode: CalculationMode;
  onChange: (mode: CalculationMode) => void;
}

export function ModeSelector({ mode, onChange }: Props) {
  return (
    <div className="card">
      <div className="card-title">Режим расчёта</div>
      <div className="radio-group">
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
      </div>
    </div>
  );
}