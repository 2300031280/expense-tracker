import { formatDate, formatMoney } from '../utils';

export default function ExpenseList({ expenses, onEdit, onDelete }) {
  if (expenses.length === 0) {
    return <p className="muted center-text">No expenses found for these filters.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Title</th>
            <th>Category</th>
            <th className="right">Amount</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e._id}>
              <td>{formatDate(e.date)}</td>
              <td>
                {e.title}
                {e.note && <div className="muted small">{e.note}</div>}
              </td>
              <td><span className="tag">{e.category}</span></td>
              <td className="right">{formatMoney(e.amount)}</td>
              <td className="right">
                <button className="secondary small-btn" onClick={() => onEdit(e)}>Edit</button>{' '}
                <button className="danger small-btn" onClick={() => onDelete(e._id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}