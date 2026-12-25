import { Strategy } from '../types';

interface Props {
  strategies: Strategy[];
  selectedId: string;
  onChange: (id: string) => void;
  onDetails: () => void;
}

const PRIMARY_IDS = new Set(['martingale', 'flat', 'antidogon']);
const SECONDARY_IDS = new Set(['fibonacci', 'dalembert', 'kelly']);

export function StrategySelector({ strategies, selectedId, onChange, onDetails }: Props) {
  const selected = strategies.find(s => s.id === selectedId);
  const primary = strategies.filter(s => PRIMARY_IDS.has(s.id));
  const secondary = strategies.filter(s => SECONDARY_IDS.has(s.id));

  const renderOption = (s: Strategy, compact: boolean) => (
    <div key={s.id} className={`radio-option${compact ? ' compact' : ''}`}>
      <input
        type="radio"
        id={`strategy-${s.id}`}
        name="strategy"
        value={s.id}
        checked={selectedId === s.id}
        onChange={() => onChange(s.id)}
      />
      <label htmlFor={`strategy-${s.id}`}>
        {!compact && <span className="icon">{s.icon}</span>}
        <span className="name">{s.name}</span>
      </label>
    </div>
  );

  return (
    <div className="card">
      <div className="card-title">Финансовая стратегия</div>
      <div className="radio-group strategy-row">
        {primary.map(s => renderOption(s, false))}
      </div>
      {secondary.length > 0 && (
        <div className="radio-group strategy-row strategy-row-secondary">
          {secondary.map(s => renderOption(s, true))}
        </div>
      )}
      <p style={{fontSize: '0.75rem', color: 'var(--tg-theme-hint-color)', marginTop: '8px'}}>
        {selected?.description}
      </p>
      <button
        className="btn btn-primary"
        style={{marginTop: '10px', padding: '10px', fontSize: '0.88rem'}}
        onClick={onDetails}
        disabled={!selected}
      >
        Подробнее
      </button>
    </div>
  );
}
