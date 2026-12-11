# Expense Tracker

A full-stack MERN application that helps people record their spending, filter it by month and category, and see a monthly summary.

## Problem it solves

People lose track of where their money goes. This app lets a user register, log in, record expenses in seconds, and see how much they spent in each category each month.

## Features

- Register and log in with JWT authentication (passwords are hashed with bcrypt)
- Add, edit and delete expenses (title, amount, category, date, optional note)
- Filter by month and category, with a running total
- Monthly summary with spending per category
- Each user only ever sees their own data
- Input validation on both the frontend and the backend, with clear error messages

## Technologies

- **MongoDB** (Atlas) with Mongoose
- **Express.js** and **Node.js**
- **React** (Vite), React Router, Axios
- **Testing:** Jest and Supertest
- **Security and validation:** bcryptjs, jsonwebtoken, express-validator

## Screenshots

![Login](screenshots/login.png)
![Dashboard](screenshots/dashboard.png)
![Validation error](screenshots/validation.png)

## Architecture

```
expense-tracker/
├── client/                 React frontend (Vite)
│   └── src/
│       ├── api.js          Axios instance + error helper
│       ├── context/        AuthContext (login state)
│       ├── components/     ExpenseForm, ExpenseList, Summary, ProtectedRoute
│       └── pages/          AuthPage, Dashboard
└── server/                 Express backend
    ├── src/
    │   ├── config/         Database connection
    │   ├── models/         User, Expense (Mongoose)
    │   ├── controllers/    Business logic
    │   ├── routes/         URL mapping and validation rules
    │   ├── middleware/     Auth, validation, error handling
    │   └── utils/          asyncHandler
    └── tests/              Jest + Supertest API tests
```

The browser talks to React, which calls the Express API (`/api/...`). Express validates each request, checks the JWT where required, and reads or writes MongoDB through Mongoose. During development, Vite proxies `/api` requests to the Express server.

## API endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | No | Create an account |
| POST | `/api/auth/login` | No | Log in and receive a token |
| GET | `/api/auth/me` | Yes | Get the current user |
| GET | `/api/expenses` | Yes | List expenses (`?month=YYYY-MM&category=Food`) |
| POST | `/api/expenses` | Yes | Create an expense |
| GET | `/api/expenses/summary` | Yes | Monthly totals by category (`?month=YYYY-MM`) |
| GET | `/api/expenses/:id` | Yes | Get one expense |
| PUT | `/api/expenses/:id` | Yes | Update an expense |
| DELETE | `/api/expenses/:id` | Yes | Delete an expense |

## Setup and installation

**Requirements:** Node.js 18 or newer, and a MongoDB database (a free MongoDB Atlas cluster works).

1. Clone the repository
   ```bash
   git clone https://github.com/2300031280/expense-tracker.git
   cd expense-tracker
   ```
2. Set up the backend
   ```bash
   cd server
   npm install
   ```
   Create `server/.env` from `server/.env.example` and fill in your values:
   ```
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   MONGO_URI_TEST=your_test_database_connection_string
   JWT_SECRET=a_long_random_string
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```
   `MONGO_URI_TEST` must point to a **different** database name from `MONGO_URI`.
3. Set up the frontend
   ```bash
   cd ../client
   npm install
   ```

## Running the application

Use two terminals:

```bash
# Terminal 1 - backend (http://localhost:5000)
cd server
npm run dev

# Terminal 2 - frontend (http://localhost:5173)
cd client
npm run dev
```

Open http://localhost:5173, register an account and start adding expenses.

## Running the tests

```bash
cd server
npm test
```

The 21 automated tests run against a separate test database and cover authentication, expense CRUD, validation, filters, the monthly summary and data isolation between users.

## Testing and debugging

- **Automated:** 21 Jest and Supertest tests, all passing.
- **Manual:** I tested register, login, refresh while logged in, logout, add, edit, delete, filters, validation errors and server-down behaviour in the browser.
- **Bugs found and fixed:**
  - A missing comma in `package.json` stopped the server from starting (`EJSONPARSE`); fixed by correcting the JSON.
  - The backend could not reach MongoDB Atlas after my network changed, because Atlas only allowed my old IP address; fixed by updating the Network Access list.
  - The "wrong password" test timed out because bcrypt plus the network round trip to Atlas exceeded Jest's default 5 s limit; fixed by raising `testTimeout`.
  - Mongoose warned that the `new` option of `findOneAndUpdate` is deprecated; replaced it with `returnDocument: 'after'`.

## Known limitations

- The login token is stored in `localStorage`, which is simple but exposed if the site has an XSS flaw. An httpOnly cookie would be safer.
- A date sent with a time and timezone offset is grouped by its UTC date, so it can land in a neighbouring month near month boundaries.
- The expense list is not paginated, so it would slow down with thousands of records.
- No password reset or email verification.
- The currency is fixed to INR (₹).

## AI development experience (Code0)

I used the Code0 VS Code extension during development. For each task I record what I asked, what it suggested, what I verified myself and the outcome.

### 1. Reviewing the expense controller
- **What I asked:** "review expenseController.js for bugs or missing edge cases"
- **How Code0 helped:** it read the controller and model and listed possible issues (month parsing, missing validation, Mongoose errors, timezone, id validation) and proposed a fix plan.
- **What I verified myself:** I tested each claim against the running API and read my route and error-handler files. Most issues were already handled by express-validator in the routes and by the global error handler, so I rejected its plan instead of adding duplicate code.
- **Outcome:** no change to the controller from that plan. The timezone point was partly valid, so I documented it under known limitations.

### 2. (task 2: write it after you do it)
- **What I asked:**
- **How Code0 helped:**
- **What I verified myself:**
- **Outcome:**

### 3. (task 3: write it after you do it)
- **What I asked:**
- **How Code0 helped:**
- **What I verified myself:**
- **Outcome:**