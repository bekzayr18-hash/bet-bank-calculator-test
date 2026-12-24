import { Strategy } from '../types';

interface Props {
  strategies: Strategy[];
  selectedId: string;
  onChange: (id: string) => void;
  onDetails: () => void;
}

export function StrategySelector({ strategies, selectedId, onChange, onDetails }: Props) {
  const selected = strategies.find(s => s.id === selectedId);

  return (
    <div className="card">
      <div className="card-title">Финансовая стратегия</div>
      <div className="radio-group">
        {strategies.map(s => (
          <div key={s.id} className="radio-option">
            <input
              type="radio"
              id={`strategy-${s.id}`}
              name="strategy"
              value={s.id}
              checked={selectedId === s.id}
              onChange={() => onChange(s.id)}
            />
            <label htmlFor={`strategy-${s.id}`}>
              <span className="icon">{s.icon}</span>
              <span className="name">{s.name}</span>
            </label>
          </div>
        ))}
      </div>
      <p style={{fontSize: '0.75rem', color: 'var(--tg-theme-hint-color)', marginTop: '8px'}}>
        {selected?.description}
      </p>
      <button
        className="btn btn-secondary"
        style={{marginTop: '10px', padding: '10px', fontSize: '0.88rem'}}
        onClick={onDetails}
        disabled={!selected}
      >
        Подробнее
      </button>
    </div>
  );
}
