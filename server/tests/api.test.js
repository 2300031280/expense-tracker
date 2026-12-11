require('dotenv').config({ quiet: true });
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const Expense = require('../src/models/Expense');

// ---------- helpers ----------
const sample = { title: 'Lunch', amount: 150, category: 'Food', date: '2026-12-10' };

const register = (email = 'a@test.com') =>
  request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'secret123' });

const getToken = async (email) => (await register(email)).body.token;

const withAuth = (req, token) => req.set('Authorization', `Bearer ${token}`);

// ---------- setup ----------
beforeAll(async () => {
  // Safety: never run tests against the real database
  if (!process.env.MONGO_URI_TEST || process.env.MONGO_URI_TEST === process.env.MONGO_URI) {
    throw new Error('Set MONGO_URI_TEST in .env to a different database than MONGO_URI');
  }
  await mongoose.connect(process.env.MONGO_URI_TEST);
});

beforeEach(async () => {
  await User.deleteMany({});
  await Expense.deleteMany({});
});

afterAll(async () => {
  await User.deleteMany({});
  await Expense.deleteMany({});
  await mongoose.disconnect();
});

// ---------- tests ----------
describe('Health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Auth', () => {
  it('registers a user and returns a token without the password', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('a@test.com');
    expect(res.body.user.password).toBeUndefined();
  });

  it('stores the password hashed, not as plain text', async () => {
    await register();
    const user = await User.findOne({ email: 'a@test.com' }).select('+password');
    expect(user.password).not.toBe('secret123');
    expect(user.password.length).toBeGreaterThan(20);
  });

  it('rejects a duplicate email with 409', async () => {
    await register();
    const res = await register();
    expect(res.status).toBe(409);
  });

  it('rejects a short password with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'X', email: 'x@test.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('logs in with correct credentials', async () => {
    await register();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@test.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects a wrong password with 401', async () => {
    await register();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@test.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  it('blocks /me without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns the current user from /me with a token', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).get('/api/auth/me'), token);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('a@test.com');
  });
});

describe('Expenses', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/expenses');
    expect(res.status).toBe(401);
  });

  it('creates an expense', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).post('/api/expenses'), token).send(sample);
    expect(res.status).toBe(201);
    expect(res.body.expense.title).toBe('Lunch');
    expect(res.body.expense.amount).toBe(150);
  });

  it('rejects an amount of 0', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).post('/api/expenses'), token).send({ ...sample, amount: 0 });
    expect(res.status).toBe(400);
  });

  it('rejects an unknown category', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).post('/api/expenses'), token).send({ ...sample, category: 'Pizza' });
    expect(res.status).toBe(400);
  });

  it('lists expenses with a correct total', async () => {
    const token = await getToken();
    await withAuth(request(app).post('/api/expenses'), token).send(sample);
    await withAuth(request(app).post('/api/expenses'), token).send({ ...sample, title: 'Bus', amount: 50, category: 'Transport' });

    const res = await withAuth(request(app).get('/api/expenses'), token);
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.total).toBe(200);
  });

  it('filters by category and by month', async () => {
    const token = await getToken();
    await withAuth(request(app).post('/api/expenses'), token).send(sample); // Food, Dec
    await withAuth(request(app).post('/api/expenses'), token).send({ ...sample, title: 'Old dinner', date: '2026-11-20' }); // Food, Nov
    await withAuth(request(app).post('/api/expenses'), token).send({ ...sample, title: 'Bus', category: 'Transport' }); // Transport, Dec

    const byCategory = await withAuth(request(app).get('/api/expenses?category=Transport'), token);
    expect(byCategory.body.count).toBe(1);

    const byMonth = await withAuth(request(app).get('/api/expenses?month=2026-12'), token);
    expect(byMonth.body.count).toBe(2);
  });

  it('rejects a badly formatted month filter', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).get('/api/expenses?month=2026-13'), token);
    expect(res.status).toBe(400);
  });

  it('returns a monthly summary grouped by category', async () => {
    const token = await getToken();
    await withAuth(request(app).post('/api/expenses'), token).send(sample); // Food 150
    await withAuth(request(app).post('/api/expenses'), token).send({ ...sample, title: 'Bus', amount: 500, category: 'Transport' });

    const res = await withAuth(request(app).get('/api/expenses/summary?month=2026-12'), token);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(650);
    expect(res.body.byCategory[0].category).toBe('Transport');
  });

  it('updates an expense', async () => {
    const token = await getToken();
    const created = await withAuth(request(app).post('/api/expenses'), token).send(sample);
    const id = created.body.expense._id;

    const res = await withAuth(request(app).put(`/api/expenses/${id}`), token).send({ ...sample, amount: 200 });
    expect(res.status).toBe(200);
    expect(res.body.expense.amount).toBe(200);
  });

  it('deletes an expense, then returns 404 for it', async () => {
    const token = await getToken();
    const created = await withAuth(request(app).post('/api/expenses'), token).send(sample);
    const id = created.body.expense._id;

    const del = await withAuth(request(app).delete(`/api/expenses/${id}`), token);
    expect(del.status).toBe(200);

    const again = await withAuth(request(app).get(`/api/expenses/${id}`), token);
    expect(again.status).toBe(404);
  });

  it('rejects an invalid id with 400', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).get('/api/expenses/123'), token);
    expect(res.status).toBe(400);
  });

  it("does not let one user see or change another user's expense", async () => {
    const tokenA = await getToken('a@test.com');
    const tokenB = await getToken('b@test.com');

    const created = await withAuth(request(app).post('/api/expenses'), tokenA).send(sample);
    const id = created.body.expense._id;

    const list = await withAuth(request(app).get('/api/expenses'), tokenB);
    expect(list.body.count).toBe(0);

    const read = await withAuth(request(app).get(`/api/expenses/${id}`), tokenB);
    expect(read.status).toBe(404);

    const del = await withAuth(request(app).delete(`/api/expenses/${id}`), tokenB);
    expect(del.status).toBe(404);
  });
});

// ---------- extra validation cases (suggested by Code0, checked by me) ----------
describe('Extra validation cases', () => {
  it.each(['2026', '2026-', '2026-1', '2026-13', '2026-01-01', 'abc'])(
    'rejects month filter "%s" on /summary',
    async (month) => {
      const token = await getToken();
      const res = await withAuth(request(app).get(`/api/expenses/summary?month=${month}`), token);
      expect(res.status).toBe(400);
    }
  );

  it.each(['Foodz', 'food'])('rejects category filter "%s"', async (category) => {
    const token = await getToken();
    const res = await withAuth(request(app).get(`/api/expenses?category=${category}`), token);
    expect(res.status).toBe(400);
  });

  it('returns 404 for a well-formed id that does not exist', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).get('/api/expenses/507f1f77bcf86cd799439011'), token);
    expect(res.status).toBe(404);
  });

  it('rejects an invalid date in the body', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).post('/api/expenses'), token).send({ ...sample, date: '2026-13-45' });
    expect(res.status).toBe(400);
  });

  it('rejects PUT with an invalid id', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).put('/api/expenses/123'), token).send(sample);
    expect(res.status).toBe(400);
  });

  it('rejects PUT with a negative amount', async () => {
    const token = await getToken();
    const created = await withAuth(request(app).post('/api/expenses'), token).send(sample);
    const id = created.body.expense._id;

    const res = await withAuth(request(app).put(`/api/expenses/${id}`), token).send({ ...sample, amount: -5 });
    expect(res.status).toBe(400);
  });

  it('returns 404 when deleting an id that does not exist', async () => {
    const token = await getToken();
    const res = await withAuth(request(app).delete('/api/expenses/507f1f77bcf86cd799439011'), token);
    expect(res.status).toBe(404);
  });
});