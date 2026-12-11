import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { CATEGORIES } from '../constants';
import { today } from '../utils';

const emptyForm = () => ({
  title: '',
  amount: '',
  category: CATEGORIES[0],
  date: today(),
  note: '',
});

export default function ExpenseForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // When "Edit" is clicked, fill the form with that expense
  useEffect(() => {
    if (editing) {
      setForm({
        title: editing.title,
        amount: editing.amount,
        category: editing.category,
        date: editing.date.slice(0, 10),
        note: editing.note || '',
      });
    } else {
      setForm(emptyForm());
    }
    setError('');
  }, [editing]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim()) return setError('Title is required');
    if (!(Number(form.amount) > 0)) return setError('Amount must be greater than 0');

    const payload = { ...form, amount: Number(form.amount) };

    setSaving(true);
    try {
      if (editing) await api.put(`/expenses/${editing._id}`, payload);
      else await api.post('/expenses', payload);
      setForm(emptyForm());
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h3>{editing ? 'Edit expense' : 'Add expense'}</h3>
      {error && <div className="alert">{error}</div>}

      <label>
        Title
        <input name="title" value={form.title} onChange={handleChange} maxLength={100} />
      </label>

      <div className="row">
        <label>
          Amount (₹)
          <input name="amount" type="number" step="0.01" min="0" value={form.amount} onChange={handleChange} />
        </label>
        <label>
          Date
          <input name="date" type="date" value={form.date} onChange={handleChange} />
        </label>
      </div>

      <label>
        Category
        <select name="category" value={form.category} onChange={handleChange}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>

      <label>
        Note (optional)
        <input name="note" value={form.note} onChange={handleChange} maxLength={200} />
      </label>

      <div className="actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : editing ? 'Update' : 'Add expense'}
        </button>
        {editing && (
          <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}