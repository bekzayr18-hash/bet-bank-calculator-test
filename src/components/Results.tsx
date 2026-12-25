import { useMemo } from 'react';
import { CalculationResult } from '../types';
import { buildStepRows } from '../utils/stepRows';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Props {
  result: CalculationResult | null;
  odds: number;
}

function formatMoney(n: number): string {
  return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 }).format(n);
}

function formatMoneySigned(n: number): string {
  const sign = n >= 0 ? '+' : '';
  return sign + formatMoney(n);
}

function formatPercent(n: number): string {
  return (n * 100).toFixed(1) + '%';
}

export function Results({ result, odds }: Props) {
  const chartData = useMemo(() =>
    (result?.steps ?? []).map(s => ({
      step: s.step,
      bank: s.bankAfter,
      profit: s.cumulativeProfit,
    })),
    [result?.steps]
  );

  // Строки таблицы: накопленный расход и доход при выигрыше на этом шаге
  const rows = useMemo(
    () => buildStepRows(result?.steps ?? [], odds),
    [result?.steps, odds]
  );

  if (!result) return null;

  const isProfitable = result.totalProfit >= 0;
  const hasMatches = result.matchCount > 1;

  const rowClass = (step: typeof rows[number]) =>
    [
      step.isWin ? 'row-win' : step.betAmount > 0 ? 'row-loss' : '',
      hasMatches ? (step.match % 2 === 1 ? 'match-odd' : 'match-even') : '',
      hasMatches && step.stepInMatch === 1 && step.match > 1 ? 'match-start' : '',
    ].filter(Boolean).join(' ');

  return (
    <div className="results">
      {/* Детализация по шагам — сразу после кнопки «Рассчитать» */}
      <div className="card">
        <div className="card-title">Детализация по шагам</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                {hasMatches && <th>Матч</th>}
                <th>Шаг</th>
                <th>Ставка</th>
                <th>Расход</th>
                <th>Банк до</th>
                <th>Банк после</th>
                <th>Доход</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(step => (
                <tr key={step.step} className={rowClass(step)}>
                  {hasMatches && <td>{step.match}</td>}
                  <td>{step.stepInMatch}</td>
                  <td>{formatMoney(step.betAmount)}</td>
                  <td>{formatMoney(step.spent)}</td>
                  <td>{formatMoney(step.bankBefore)}</td>
                  <td>{formatMoney(step.bankAfter)}</td>
                  <td style={{color: step.income >= 0 ? '#00d084' : '#ff4757'}}>
                    {step.income >= 0 ? '+' : ''}{formatMoney(step.income)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{fontSize: '0.72rem', color: 'var(--tg-theme-hint-color)', marginTop: '8px'}}>
          Выигрыш отмечается только на выбранном шаге в выигрышном матче; матч завершается на выигрышном шаге.
          «Расход» — сумма ставок нарастающим итогом.
          «Доход» — результат, если выигрыш наступит на этом шаге, с учётом прошлых расходов:
          ставка × (kf − 1) − расход до шага. На выигрышном шаге совпадает с итоговым доходом.
        </p>
      </div>

      {/* Результаты расчёта */}
      <div className="results-header">
        <div className="results-title">Результаты расчёта</div>
      </div>

      <div className="summary-cards">
        <div className="summary-card">
          <div className="label">Итоговый банк</div>
          <div className="value">{formatMoney(result.finalBank)}</div>
        </div>
        <div className="summary-card">
          <div className="label">Прибыль / Убыток</div>
          <div className={`value ${isProfitable ? 'positive' : 'negative'}`}>
            {formatMoneySigned(result.totalProfit)}
          </div>
        </div>
        {hasMatches && (
          <div className="summary-card">
            <div className="label">Матчей в серии</div>
            <div className="value">{result.matchCount}</div>
          </div>
        )}
        <div className="summary-card">
          <div className="label">Макс. просадка</div>
          <div className="value negative">{formatMoney(result.maxDrawdown)}</div>
        </div>
        <div className="summary-card">
          <div className="label">Макс. ставка</div>
          <div className="value">{formatMoney(result.maxBet)}</div>
        </div>
        <div className="summary-card">
          <div className="label">Win Rate</div>
          <div className="value">{formatPercent(result.winRate)}</div>
        </div>
        <div className="summary-card">
          <div className="label">Всего поставлено</div>
          <div className="value">{formatMoney(result.totalBet)}</div>
        </div>
        {result.bust && (
          <div className="summary-card" style={{gridColumn: 'span 2'}}>
            <div className="label" style={{color: '#ff4757'}}>⚠ Банк исчерпан (BUST)</div>
            <div className="value negative">Расчёт остановлен</div>
          </div>
        )}
      </div>

      {/* График банка */}
      <div className="card">
        <div className="card-title">Динамика банка</div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
              <XAxis
                dataKey="step"
                tick={{ fill: 'var(--tg-theme-hint-color)', fontSize: 10 }}
                axisLine={{ stroke: '#2a2a4a' }}
                tickLine={{ stroke: '#2a2a4a' }}
              />
              <YAxis
                tick={{ fill: 'var(--tg-theme-hint-color)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => formatMoney(v).replace('₽', '').trim()}
              />
              <Tooltip
                contentStyle={{
                  background: 'var(--tg-theme-secondary-bg-color)',
                  border: '1px solid #2a2a4a',
                  borderRadius: '8px',
                  color: 'var(--tg-theme-text-color)',
                }}
                formatter={(value: number) => [formatMoney(value), 'Банк']}
                labelFormatter={(step: number) => `Шаг ${step}`}
              />
              <Line
                type="monotone"
                dataKey="bank"
                stroke="var(--tg-theme-button-color)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="profit"
                stroke="#00d084"
                strokeWidth={1.5}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div style={{display: 'flex', gap: '16px', marginTop: '8px', fontSize: '0.7rem', color: 'var(--tg-theme-hint-color)'}}>
          <span style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
            <span style={{width: '16px', height: '2px', background: 'var(--tg-theme-button-color)'}}></span>
            Банк
          </span>
          <span style={{display: 'flex', alignItems: 'center', gap: '4px'}}>
            <span style={{width: '16px', height: '2px', background: '#00d084', borderTop: '2px dashed #00d084'}}></span>
            Прибыль
          </span>
        </div>
      </div>
    </div>
  );
}
