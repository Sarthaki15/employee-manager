import { useEffect, useState } from "react";
import { getEmployees, createEmployee, updateEmployee, deleteEmployee } from "./api.js";

const EMPTY = { firstName: "", lastName: "", email: "", department: "", position: "", salary: "", joinDate: "" };
const money = (n) =>
  n == null ? "–" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function App() {
  const [employees, setEmployees] = useState([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Re-fetch (debounced) whenever the search text changes
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setEmployees(await getEmployees(query));
        setError("");
      } catch {
        setError("Can't reach the server. Check that the backend is running on port 8080.");
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const reload = async () => setEmployees(await getEmployees(query));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      salary: form.salary === "" ? null : Number(form.salary),
      joinDate: form.joinDate || null,
    };
    try {
      editingId ? await updateEmployee(editingId, payload) : await createEmployee(payload);
      setForm(EMPTY);
      setEditingId(null);
      setError("");
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (emp) => {
    setEditingId(emp.id);
    setForm({ ...EMPTY, ...Object.fromEntries(Object.entries(emp).map(([k, v]) => [k, v ?? ""])) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancel = () => { setEditingId(null); setForm(EMPTY); setError(""); };

  const remove = async (emp) => {
    if (!window.confirm(`Delete ${emp.firstName} ${emp.lastName}?`)) return;
    try {
      await deleteEmployee(emp.id);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page">
      <header>
        <h1>Employee Directory</h1>
        <p className="muted">{employees.length} {employees.length === 1 ? "person" : "people"} listed</p>
      </header>

      <form className="panel" onSubmit={submit}>
        <h2>{editingId ? "Edit employee" : "Add employee"}</h2>
        <div className="grid">
          <label>First name<input value={form.firstName} onChange={set("firstName")} /></label>
          <label>Last name<input value={form.lastName} onChange={set("lastName")} /></label>
          <label>Email<input type="email" value={form.email} onChange={set("email")} /></label>
          <label>Department<input value={form.department} onChange={set("department")} /></label>
          <label>Position<input value={form.position} onChange={set("position")} /></label>
          <label>Salary (INR)<input type="number" min="0" value={form.salary} onChange={set("salary")} /></label>
          <label>Join date<input type="date" value={form.joinDate} onChange={set("joinDate")} /></label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button type="submit">{editingId ? "Save changes" : "Add employee"}</button>
          {editingId && <button type="button" className="ghost" onClick={cancel}>Cancel</button>}
        </div>
      </form>

      <input
        className="search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name, email or department"
        aria-label="Search employees"
      />

      {loading ? (
        <p className="muted">Loading employees…</p>
      ) : employees.length === 0 ? (
        <p className="muted empty">{query ? "No one matches that search." : "No employees yet. Add the first one above."}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Department</th><th>Position</th><th>Salary</th><th>Joined</th><th></th></tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td>
                    <strong>{emp.firstName} {emp.lastName}</strong>
                    <div className="muted small">{emp.email}</div>
                  </td>
                  <td>{emp.department}</td>
                  <td>{emp.position || "–"}</td>
                  <td>{money(emp.salary)}</td>
                  <td>{emp.joinDate || "–"}</td>
                  <td className="actions">
                    <button className="ghost" onClick={() => edit(emp)}>Edit</button>
                    <button className="ghost danger" onClick={() => remove(emp)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
