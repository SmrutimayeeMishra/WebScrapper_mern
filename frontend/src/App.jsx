import { useEffect, useState } from "react";
const API = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

export default function App() {
  const [mode, setMode] = useState("register");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [url, setUrl] = useState("");
  const [records, setRecords] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function request(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && token && path !== "/auth/login") {
      localStorage.removeItem("token");
      setToken("");
      setRecords([]);
    }
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
  }
  async function loadRecords() {
    try { setRecords(await request("/scrape")); } catch (e) { setMessage(e.message); }
  }
  useEffect(() => { if (token) loadRecords(); }, [token]);

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      if (mode === "register") {
        await request("/auth/register", { method: "POST", body: JSON.stringify(form) });
        setMessage("Registration successful. Please log in.");
        setMode("login");
      } else {
        const data = await request("/auth/login", { method: "POST", body: JSON.stringify(form) });
        localStorage.setItem("token", data.token); setToken(data.token); setMessage(`Welcome, ${data.user.name}!`);
      }
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }
  async function scrape(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try { const result = await request("/scrape", { method: "POST", body: JSON.stringify({ url }) }); setMessage(result.message); setUrl(""); await loadRecords(); }
    catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }
  async function removeRecord(id) {
    try { await request(`/scrape/${id}`, { method: "DELETE" }); setMessage("Record deleted"); await loadRecords(); }
    catch (e) { setMessage(e.message); }
  }
  function logout() { localStorage.removeItem("token"); setToken(""); setRecords([]); setMessage("Logged out"); }

  return <main className="shell">
    <header><div className="logo">WS</div><div><h1>Web Scraper</h1><p>MERN mini project · Scrape, save and manage website data</p></div></header>
    {message && <div className="notice">{message}</div>}
    {!token ? <section className="panel auth">
      <div className="tabs"><button className={mode==="register"?"active":""} onClick={()=>setMode("register")}>Register</button><button className={mode==="login"?"active":""} onClick={()=>setMode("login")}>Login</button></div>
      <h2>{mode==="register"?"Create your account":"Welcome back"}</h2>
      <form onSubmit={submitAuth}>
        {mode==="register" && <label>Name<input required minLength="2" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your name"/></label>}
        <label>Email<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label>
        <label>Password<input required minLength="8" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters"/></label>
        <button className="primary" disabled={busy}>{busy?"Please wait…":mode==="register"?"Create account":"Login"}</button>
      </form>
    </section> : <section className="panel">
      <div className="section-heading"><div><h2>Scrape a website</h2><p>Enter a public website URL (HTTP or HTTPS).</p></div><button className="secondary" onClick={logout}>Logout</button></div>
      <form className="scrape-form" onSubmit={scrape}><input type="url" required value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com"/><button className="primary" disabled={busy}>{busy?"Scraping…":"Scrape & Save"}</button></form>
      <div className="section-heading records-heading"><div><h2>Saved records</h2><p>{records.length} record(s) in your account</p></div><button className="secondary" onClick={loadRecords}>Refresh</button></div>
      <div className="records">{records.map(item=><article className="record" key={item._id}>
        <div className="record-top"><h3>{item.title || "Untitled page"}</h3><button className="delete" onClick={()=>removeRecord(item._id)}>Delete</button></div>
        <a href={item.url} target="_blank" rel="noreferrer">{item.url}</a>
        {item.description && <p>{item.description}</p>}
        <p><b>Headings:</b> {item.headings?.slice(0,8).join(" · ") || "None found"}</p>
        <small>{new Date(item.createdAt).toLocaleString()} · {item.links?.length || 0} links found</small>
      </article>)}
      {!records.length && <div className="empty">No scraped records yet. Enter a URL above to get started.</div>}</div>
    </section>}
    <footer>Educational project · Respect website terms and robots.txt when scraping.</footer>
  </main>;
}
