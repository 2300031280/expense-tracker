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

The 34 automated tests run against a separate test database and cover authentication, expense CRUD, validation, filters, the monthly summary and data isolation between users.

## Testing and debugging

- **Automated:** 34 Jest and Supertest tests, all passing.
- **Manual:** I tested register, login, refresh while logged in, logout, add, edit, delete, filters, validation errors and server-down behaviour in the browser.
- **Bugs found and fixed:**
  - A missing comma in `package.json` stopped the server from starting (`EJSONPARSE`); fixed by correcting the JSON.
  - The backend could not reach MongoDB Atlas after my network changed, because Atlas only allowed my old IP address; fixed by updating the Network Access list.
  - The "wrong password" test timed out because bcrypt plus the network round trip to Atlas exceeded Jest's default 5 s limit; fixed by raising `testTimeout`.
  - Mongoose warned that the `new` option of `findOneAndUpdate` is deprecated; replaced it with `returnDocument: 'after'`.

## Known limitations

- The login token is stored in `localStorage`, which is simple but exposed if the site has an XSS flaw. An httpOnly cookie would be safer.
- There is no token refresh: the token expires after 7 days and the user has to log in again.
- A date sent with a time and timezone offset is grouped by its UTC date, so it can land in a neighbouring month near month boundaries.
- The expense list is not paginated, so it would slow down with thousands of records.
- The dashboard does not cancel in-flight requests, so quickly changing the filters could briefly show out-of-order results.
- No password reset or email verification.
- The currency is fixed to INR (₹).

## AI development experience (Code0)

I used the Code0 VS Code extension during development. For each task I record what I asked, what it suggested, what I verified myself and the outcome.

### 1. Reviewing the expense controller
- **What I asked:** "review expenseController.js for bugs or missing edge cases"
- **How Code0 helped:** it searched my project, read the controller, the Expense model and the categories file, and listed six possible problems. They were about month parsing, missing validation, Mongoose errors, timezones, the total calculation and id checking. It also wrote a plan to fix them.
- **What I verified myself:** I did not trust the list. I read my routes file and my error handler, and found that most of these problems were already handled there: express-validator checks the month format, the required fields and the ids, and the error handler turns Mongoose errors into 400 responses. My Jest tests also showed this, because an amount of 0, an invalid id and a month like 2026-13 all return 400.
- **Outcome:** I did not approve its plan, because it would have added duplicate code. The timezone point was partly right, so I wrote it under Known limitations.

### 2. Reviewing the React auth context and the dashboard
- **What I asked:** "review AuthContext.jsx or Dashboard.jsx"
- **How Code0 helped:** it read both files and gave a list of about nine possible issues, such as error handling, race conditions, token storage, token refresh and the empty state.
- **What I verified myself:** I checked each point against my code. Some were wrong. Login errors are already caught in AuthPage, the loading state is reset with `.finally`, and the list already shows a "No expenses found" message. Three points were correct: the token is stored in localStorage, there is no token refresh, and requests are not cancelled when the filters change quickly.
- **Outcome:** I did not change the code. I added these limits to the Known limitations section so they are documented.

### 3. Suggesting extra test cases for the expense routes
- **What I asked:** "suggest extra test cases for expenseRoutes.js"
- **How Code0 helped:** it read the routes file and suggested cases for bad month and category filters, ids that do not exist, invalid dates, and update and delete errors. It only answered the test part of my prompt and did not explain AuthContext. One of its findings also contradicted itself, because it said "2026-13" passes validation while my regex already rejects it.
- **What I verified myself:** I turned the useful suggestions into 13 new Jest tests and ran them against my API.
- **Outcome:** the test suite grew from 21 to 34 tests and all of them pass.

I also used a general AI chat assistant (Claude) to plan the project, generate and explain code, and debug setup errors. I ran, tested and reviewed the code myself, and I checked Code0's suggestions against my own code.