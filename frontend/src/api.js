const BASE = (import.meta.env.VITE_API_URL || "") + "/api/employees";

async function request(url, options) {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.status === 204 ? null : res.json();
}

export const getEmployees = (q = "") => request(`${BASE}?q=${encodeURIComponent(q)}`);
export const createEmployee = (e) => request(BASE, { method: "POST", body: JSON.stringify(e) });
export const updateEmployee = (id, e) => request(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(e) });
export const deleteEmployee = (id) => request(`${BASE}/${id}`, { method: "DELETE" });
