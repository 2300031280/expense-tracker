import { formatMoney } from '../utils';

export default function Summary({ summary }) {
  if (!summary) return null;

  const max = Math.max(...summary.byCategory.map((c) => c.total), 1);

  return (
    <div className="card">
      <h3>Summary for {summary.month}</h3>
      <p className="big">{formatMoney(summary.total)}</p>

      {summary.byCategory.length === 0 && <p className="muted">No spending this month.</p>}

      {summary.byCategory.map((c) => (
        <div key={c.category} className="bar-row">
          <div className="bar-label">
            <span>{c.category} ({c.count})</span>
            <span>{formatMoney(c.total)}</span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(c.total / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}