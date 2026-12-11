import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES } from '../constants';
import { currentMonth, formatMoney } from '../utils';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import Summary from '../components/Summary';

export default function Dashboard() {
  const { user, logout } = useAuth();

  const [filters, setFilters] = useState({ month: currentMonth(), category: '' });
  const [expenses, setExpenses] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    // Only send filters that have a value (an empty "month=" would fail validation)
    const params = {};
    if (filters.month) params.month = filters.month;
    if (filters.category) params.category = filters.category;

    try {
      const [list, sum] = await Promise.all([
        api.get('/expenses', { params }),
        api.get('/expenses/summary', { params: filters.month ? { month: filters.month } : {} }),
      ]);
      setExpenses(list.data.expenses);
      setTotal(list.data.total);
      setSummary(sum.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Reload whenever the filters change
  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await api.delete(`/expenses/${id}`);
      if (editing?._id === id) setEditing(null);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSaved = () => {
    setEditing(null);
    loadData();
  };

  return (
    <div className="container">
      <header className="topbar">
        <h2>Expense Tracker</h2>
        <div>
          <span className="muted">Hello, {user.name} </span>
          <button className="secondary" onClick={logout}>Log out</button>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}

      <div className="grid">
        <div>
          <ExpenseForm editing={editing} onSaved={handleSaved} onCancel={() => setEditing(null)} />
          <Summary summary={summary} />
        </div>

        <div className="card">
          <div className="filters">
            <label>
              Month
              <input
                type="month"
                value={filters.month}
                onChange={(e) => setFilters({ ...filters, month: e.target.value })}
              />
            </label>
            <label>
              Category
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="">All</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <button
              className="secondary"
              onClick={() => setFilters({ month: '', category: '' })}
            >
              Show all
            </button>
          </div>

          <p className="muted">
            {expenses.length} expense(s), total <strong>{formatMoney(total)}</strong>
          </p>

          {loading ? (
            <p className="muted">Loading...</p>
          ) : (
            <ExpenseList expenses={expenses} onEdit={setEditing} onDelete={handleDelete} />
          )}
        </div>
      </div>
    </div>
  );
}