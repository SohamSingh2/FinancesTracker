import { useCallback, useEffect, useMemo, useState } from "react";
import { AreaChart, Area, BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Brain, LogOut, Plus, RefreshCw, Search, TrendingUp, WalletCards } from "lucide-react";
import api from "./services/api.js";

const categories = ["Food", "Housing", "Transport", "Investments", "Utilities", "Healthcare", "Shopping", "Travel"];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value || 0);
}

function AuthPanel({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/signup";
      const { data } = await api.post(endpoint, form);
      localStorage.setItem("finance-token", data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-copy">
        <WalletCards size={42} />
        <h1>Personal Finance + Investment Analyzer</h1>
        <p>Track spending, forecast category behavior, and turn your transaction history into focused AI insights.</p>
      </section>
      <form className="auth-form" onSubmit={submit}>
        <div className="segmented">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Login</button>
          <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>Signup</button>
        </div>
        {mode === "signup" && (
          <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
        )}
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
        <label>Password<input type="password" minLength="8" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
        {error && <p className="error">{error}</p>}
        <button className="primary" type="submit">{mode === "login" ? "Login" : "Create account"}</button>
      </form>
    </main>
  );
}

function TransactionForm({ onCreated }) {
  const [form, setForm] = useState({ amount: "", category: "Food", merchant: "", date: new Date().toISOString().slice(0, 10) });

  async function submit(event) {
    event.preventDefault();
    await api.post("/transactions", form);
    setForm({ amount: "", category: form.category, merchant: "", date: new Date().toISOString().slice(0, 10) });
    onCreated();
  }

  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2>Add Transaction</h2>
      <label>Amount<input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required /></label>
      <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <label>Merchant<input value={form.merchant} onChange={(e) => setForm({ ...form, merchant: e.target.value })} required /></label>
      <label>Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></label>
      <button className="primary icon-button" type="submit"><Plus size={18} /> Add</button>
    </form>
  );
}

function Dashboard({ user, onLogout }) {
  const [summary, setSummary] = useState({ totalSpending: 0, categoryBreakdown: [], recentTransactions: [] });
  const [transactions, setTransactions] = useState([]);
  const [filters, setFilters] = useState({ category: "", startDate: "", endDate: "" });
  const [forecastCategory, setForecastCategory] = useState("Food");
  const [forecast, setForecast] = useState(null);
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
    const [summaryResponse, transactionResponse] = await Promise.all([
      api.get("/transactions/summary"),
      api.get("/transactions", { params })
    ]);
    setSummary(summaryResponse.data);
    setTransactions(transactionResponse.data.transactions);
  }, [filters]);

  useEffect(() => {
    loadData().catch((err) => setError(err.response?.data?.message || "Could not load dashboard"));
  }, [loadData]);

  async function runForecast() {
    setLoadingForecast(true);
    setError("");
    try {
      const { data } = await api.post("/forecast", { category: forecastCategory });
      setForecast(data);
    } catch (err) {
      setError(err.response?.data?.message || "Forecast failed");
    } finally {
      setLoadingForecast(false);
    }
  }

  const trendData = useMemo(
    () => transactions.slice().reverse().map((tx) => ({ date: new Date(tx.date).toLocaleDateString(), amount: tx.amount })),
    [transactions]
  );

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Welcome back, {user.name}</p>
          <h1>Finance Analyzer</h1>
        </div>
        <button className="ghost icon-button" onClick={onLogout}><LogOut size={18} /> Logout</button>
      </header>

      {error && <p className="error banner">{error}</p>}

      <section className="metrics">
        <div className="metric"><span>Total Spending</span><strong>{formatCurrency(summary.totalSpending)}</strong></div>
        <div className="metric"><span>Categories</span><strong>{summary.categoryBreakdown.length}</strong></div>
        <div className="metric"><span>Transactions</span><strong>{transactions.length}</strong></div>
      </section>

      <section className="dashboard-grid">
        <TransactionForm onCreated={loadData} />
        <div className="panel chart-panel">
          <h2>Category Breakdown</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={summary.categoryBreakdown.map((item) => ({ category: item._id, total: item.total }))}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Bar dataKey="total" fill="#1f7a8c" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="panel chart-panel">
          <h2>Filtered Trend</h2>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Area dataKey="amount" stroke="#bf4342" fill="#f7b267" fillOpacity={0.45} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="panel forecast-panel">
          <h2><Brain size={20} /> Forecast + AI Insights</h2>
          <div className="inline-controls">
            <select value={forecastCategory} onChange={(e) => setForecastCategory(e.target.value)}>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <button className="primary icon-button" onClick={runForecast} disabled={loadingForecast}>
              <TrendingUp size={18} /> {loadingForecast ? "Running" : "Forecast"}
            </button>
          </div>
          {forecast ? (
            <div className="forecast-result">
              <div><span>Selected Category</span><strong>{forecast.category}</strong></div>
              <div><span>Predicted Spending</span><strong>{formatCurrency(forecast.predictedSpending)}</strong></div>
              <div><span>Historical Average</span><strong>{formatCurrency(forecast.averageSpending)}</strong></div>
              <div><span>Trend</span><strong>{forecast.trend}</strong></div>
              <pre>{forecast.insights}</pre>
            </div>
          ) : (
            <p className="muted">Select a category with at least two transactions to generate a forecast.</p>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="section-header">
          <h2>Transaction History</h2>
          <button className="ghost icon-button" onClick={loadData}><RefreshCw size={16} /> Refresh</button>
        </div>
        <div className="filters">
          <Search size={18} />
          <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
          <input type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
          <input type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
          <button className="ghost" onClick={loadData}>Apply</button>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Amount</th></tr></thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx._id}>
                  <td>{new Date(tx.date).toLocaleDateString()}</td>
                  <td>{tx.merchant}</td>
                  <td>{tx.category}</td>
                  <td>{formatCurrency(tx.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    api.get("/auth/me").then(({ data }) => setUser(data.user)).catch(() => localStorage.removeItem("finance-token"));
  }, []);

  function logout() {
    localStorage.removeItem("finance-token");
    setUser(null);
  }

  return user ? <Dashboard user={user} onLogout={logout} /> : <AuthPanel onAuth={setUser} />;
}
