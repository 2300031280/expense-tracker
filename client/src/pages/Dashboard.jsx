import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="container">
      <header className="topbar">
        <h2>Expense Tracker</h2>
        <div>
          <span className="muted">Hello, {user.name} </span>
          <button className="secondary" onClick={logout}>Log out</button>
        </div>
      </header>
      <p>You are logged in. Expenses come in Step 3B.</p>
    </div>
  );
}