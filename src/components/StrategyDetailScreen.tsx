import { Strategy, StrategyParams } from '../types';
import { getStrategyDetail } from '../strategyDetails';
import { buildStepRows } from '../utils/stepRows';
import { PromoFooter } from './PromoFooter';

interface Props {
  strategy: Strategy;
  onBack: () => void;
}

function money(n: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  }).format(n);
}

function signedMoney(n: number): string {
  return (n >= 0 ? '+' : '') + money(n);
}

function paramsSummary(p: StrategyParams): string {
  const parts: string[] = [];
  if (p.bank !== undefined) parts.push(`банк ${money(p.bank)}`);
  if (p.firstBet !== undefined) parts.push(`первая ставка ${money(p.firstBet)}`);
  parts.push(`kf = ${p.odds}`);
  parts.push(`шагов: ${p.maxSteps}`);
  if (p.seriesEnabled) {
    parts.push(`серия: ${p.seriesMatches ?? 1}`);
    parts.push(p.winningMatch ? `выигрышный матч: ${p.winningMatch}` : 'нет выигрышного матча');
  }
  if (p.winStep && p.winStep > 0) {
    parts.push(`выигрыш на шаге ${p.winStep}`);
  } else {
    parts.push('без выигрыша');
  }
  if (p.martingaleMode === 'multiplier') {
    parts.push(`множитель ×${p.martingaleMultiplier ?? 2}`);
  }
  if (p.flatMode === 'fixed') parts.push('фиксированная ставка');
  if (p.flatPercent !== undefined) parts.push(`${p.flatPercent}% банка`);
  if (p.kellyProbability !== undefined) parts.push(`p = ${p.kellyProbability}`);
  if (p.kellyFraction !== undefined) parts.push(`фракция ${p.kellyFraction}`);
  return parts.join(' · ');
}

function Example({
  strategy,
  title,
  params,
  note,
}: {
  strategy: Strategy;
  title: string;
  params: StrategyParams;
  note: string;
}) {
  const result = strategy.calculate(params);
  const rows = buildStepRows(result.steps, params.odds);
  const hasMatches = result.matchCount > 1;

  return (
    <div className="detail-example">
      <h3>{title}</h3>
      <p className="example-params">{paramsSummary(params)}</p>
      <div className="example-summary">
        <span>Банк на серию: <b>{money(result.steps[0]?.bankBefore ?? 0)}</b></span>
        <span>Всего поставлено: <b>{money(result.totalBet)}</b></span>
        <span>Макс. ставка: <b>{money(result.maxBet)}</b></span>
        <span>
          Итог: {' '}
          <b style={{ color: result.totalProfit >= 0 ? '#00d084' : '#ff4757' }}>
            {signedMoney(result.totalProfit)}
          </b>
        </span>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              {hasMatches && <th>Матч</th>}
              <th>Шаг</th>
              <th>Ставка</th>
              <th>Расход</th>
              <th>Исход</th>
              <th>Доход</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr
                key={r.step}
                className={[
                  r.isWin ? 'row-win' : r.betAmount > 0 ? 'row-loss' : '',
                  hasMatches ? (r.match % 2 === 1 ? 'match-odd' : 'match-even') : '',
                  hasMatches && r.stepInMatch === 1 && r.match > 1 ? 'match-start' : '',
                ].filter(Boolean).join(' ')}
              >
                {hasMatches && <td>{r.match}</td>}
                <td>{r.stepInMatch}</td>
                <td>{money(r.betAmount)}</td>
                <td>{money(r.spent)}</td>
                <td>{r.isWin ? 'выигрыш' : r.betAmount > 0 ? 'проигрыш' : '—'}</td>
                <td style={{ color: r.income >= 0 ? '#00d084' : '#ff4757' }}>
                  {signedMoney(r.income)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="example-note">
        {note} «Доход» в строке — результат, если выигрыш наступит на этом шаге, с учётом прошлых расходов.
      </p>
    </div>
  );
}

export function StrategyDetailScreen({ strategy, onBack }: Props) {
  const detail = getStrategyDetail(strategy.id);

  return (
    <div className="strategy-detail">
      <button className="btn btn-primary back-btn" onClick={onBack}>
        ← Назад к калькулятору
      </button>

      <div className="detail-header">
        <span className="detail-icon">{strategy.icon}</span>
        <h1>{strategy.name}</h1>
      </div>
      <p className="detail-tagline">{strategy.description}</p>

      <div className="card">
        <div className="card-title">Как это работает</div>
        {detail.essence.map((p, i) => (
          <p key={i} className="detail-text">{p}</p>
        ))}
      </div>

      <div className="card">
        <div className="card-title">Формула</div>
        <pre className="formula">{detail.formula}</pre>
      </div>

      <div className="card">
        <div className="card-title">Примеры с цифрами</div>
        {detail.examples.map((ex, i) => (
          <Example key={i} strategy={strategy} title={ex.title} params={ex.params} note={ex.note} />
        ))}
      </div>

      <div className="card">
        <div className="card-title">Плюсы</div>
        <ul className="detail-list plus">
          {detail.pros.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      </div>

      <div className="card">
        <div className="card-title">Минусы и риски</div>
        <ul className="detail-list minus">
          {detail.cons.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      </div>

      <div className="card">
        <div className="card-title">На что обратить внимание</div>
        <ul className="detail-list">
          {detail.tips.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      </div>

      <button className="btn btn-primary back-btn-bottom" onClick={onBack}>
        ← Назад к калькулятору
      </button>
      <PromoFooter />
    </div>
  );
}
