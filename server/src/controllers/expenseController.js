const Expense = require('../models/Expense');
const asyncHandler = require('../utils/asyncHandler');

// "2026-12" -> { $gte: Dec 1 2026, $lt: Jan 1 2027 }
const monthRange = (month) => {
  const [year, mon] = month.split('-').map(Number);
  return {
    $gte: new Date(Date.UTC(year, mon - 1, 1)),
    $lt: new Date(Date.UTC(year, mon, 1)),
  };
};

const round = (n) => Math.round(n * 100) / 100;

// POST /api/expenses
const createExpense = asyncHandler(async (req, res) => {
  const { title, amount, category, date, note } = req.body;

  const expense = await Expense.create({
    user: req.user._id, // taken from the token, never from the request body
    title,
    amount,
    category,
    date,
    note,
  });

  res.status(201).json({ expense });
});

// GET /api/expenses?category=Food&month=2026-12
const getExpenses = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.month) filter.date = monthRange(req.query.month);

  const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
  const total = round(expenses.reduce((sum, e) => sum + e.amount, 0));

  res.json({ count: expenses.length, total, expenses });
});

// GET /api/expenses/summary?month=2026-12
const getSummary = asyncHandler(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);

  const rows = await Expense.aggregate([
    { $match: { user: req.user._id, date: monthRange(month) } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);

  const byCategory = rows.map((r) => ({
    category: r._id,
    total: round(r.total),
    count: r.count,
  }));
  const total = round(byCategory.reduce((sum, r) => sum + r.total, 0));

  res.json({ month, total, byCategory });
});

// GET /api/expenses/:id
const getExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, user: req.user._id });
  if (!expense) return res.status(404).json({ message: 'Expense not found' });
  res.json({ expense });
});

// PUT /api/expenses/:id
const updateExpense = asyncHandler(async (req, res) => {
  const { title, amount, category, date, note } = req.body;

   const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { title, amount, category, date, note },
    { returnDocument: 'after', runValidators: true } // return the updated doc, and re-check the schema rules
  );
  if (!expense) return res.status(404).json({ message: 'Expense not found' });
  res.json({ expense });
});

// DELETE /api/expenses/:id
const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!expense) return res.status(404).json({ message: 'Expense not found' });
  res.json({ message: 'Expense deleted' });
});

module.exports = {
  createExpense,
  getExpenses,
  getSummary,
  getExpense,
  updateExpense,
  deleteExpense,
};