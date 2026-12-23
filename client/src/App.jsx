import { useEffect, useState, useCallback } from 'react';
import { api } from './api.js';
import AuthScreen from './AuthScreen.jsx';
import ProjectForm from './ProjectForm.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('devenv_token')) return setReady(true);
    api('/auth/me')
      .then(d => setUser(d.user))
      .catch(() => localStorage.removeItem('devenv_token'))
      .finally(() => setReady(true));
  }, []);

  if (!ready) return null;
  if (!user) return <AuthScreen onAuth={setUser} />;
  return <Dashboard user={user} onLogout={() => { localStorage.removeItem('devenv_token'); setUser(null); }} />;
}

function Dashboard({ user, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [selId, setSelId] = useState(null);
  const [editing, setEditing] = useState(null); // null | {} (new) | project (edit)
  const [q, setQ] = useState('');
  const [logs, setLogs] = useState([]);
  const [err, setErr] = useState('');

  const load = useCallback(() => api('/projects').then(setProjects).catch(e => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  // Poll the selected project's output while it is open.
  useEffect(() => {
    if (!selId) return;
    let alive = true;
    const tick = () => api(`/projects/${selId}/logs`).then(d => alive && setLogs(d.logs)).catch(() => {});
    setLogs([]);
    tick();
    const t = setInterval(tick, 1500);
    return () => { alive = false; clearInterval(t); };
  }, [selId]);

  const sel = projects.find(p => p._id === selId);
  const shown = projects.filter(p => p.name.toLowerCase().includes(q.toLowerCase()));
  const runningCount = projects.filter(p => p.status === 'running').length;

  const act = async fn => {
    try { setErr(''); await fn(); await load(); }
    catch (e) { setErr(e.message); }
  };
  const toggle = p => act(() => api(`/projects/${p._id}/${p.status === 'running' ? 'stop' : 'start'}`, { method: 'POST' }));
  const remove = p => {
    if (!confirm(`Delete "${p.name}"? Its running process will be stopped.`)) return;
    act(async () => { await api(`/projects/${p._id}`, { method: 'DELETE' }); if (selId === p._id) setSelId(null); });
  };
  const save = data => act(async () => {
    if (editing._id) await api(`/projects/${editing._id}`, { method: 'PUT', body: data });
    else await api('/projects', { method: 'POST', body: data });
    setEditing(null);
  });

  return (
    <div className="app">
      <aside className="rail">
        <div className="brand">
          <span className="mark">⚡</span>
          <div><h1>DevEnv</h1><p>{user.name}</p></div>
        </div>
        <input className="search" placeholder="Filter projects" value={q} onChange={e => setQ(e.target.value)} aria-label="Filter projects" />
        <div className="list">
          {shown.map(p => (
            <button key={p._id} className={`row ${p._id === selId ? 'active' : ''}`} onClick={() => setSelId(p._id)}>
              <span className="swatch" style={{ background: p.color }} />
              <span className="grow">
                <b>{p.name}</b>
                <small>{p.port ? `:${p.port}` : 'no port'} · {p.command}</small>
              </span>
              <span className={`dot ${p.status}`} aria-label={p.status} />
            </button>
          ))}
          {!shown.length && (
            <p className="empty">{projects.length ? 'No matches.' : 'No projects yet. Add one to get started.'}</p>
          )}
        </div>
        <button className="primary" onClick={() => setEditing({})}>New project</button>
        <div className="foot">
          <span>{runningCount} of {projects.length} running</span>
          <button className="ghost small" onClick={onLogout}>Sign out</button>
        </div>
      </aside>

      <main className="stage">
        {err && <div className="toast" role="alert" onClick={() => setErr('')}>{err}</div>}
        {sel ? (
          <section className="detail">
            <header>
              <div>
                <h2>{sel.name}</h2>
                <p className="mono">{sel.cwd}</p>
              </div>
              <div className="actions">
                <button className={sel.status === 'running' ? 'danger' : 'primary'} onClick={() => toggle(sel)}>
                  {sel.status === 'running' ? 'Stop' : 'Start'}
                </button>
                <button className="ghost" onClick={() => setEditing(sel)}>Edit</button>
                <button className="ghost" onClick={() => remove(sel)}>Delete</button>
              </div>
            </header>
            <dl className="facts">
              <div><dt>Command</dt><dd className="mono">{sel.command}</dd></div>
              <div><dt>Port</dt><dd className="mono">{sel.port || '—'}</dd></div>
              <div><dt>Env vars</dt><dd>{sel.env?.length || 0}</dd></div>
              <div><dt>Status</dt><dd className={sel.status}>{sel.status}</dd></div>
            </dl>
            {sel.port && sel.status === 'running' && (
              <a className="open" href={`http://localhost:${sel.port}`} target="_blank" rel="noreferrer">
                Open localhost:{sel.port}
              </a>
            )}
            <div className="logs">
              <div className="logbar">
                <span>Output</span>
                <button className="ghost small" onClick={() => setLogs([])}>Clear view</button>
              </div>
              <pre>{logs.length ? logs.join('\n') : 'No output yet. Start the project to see its logs here.'}</pre>
            </div>
          </section>
        ) : (
          <section className="welcome">
            <h2>Pick a project to see what it is doing.</h2>
            <p>Each project runs from its own folder with its own environment variables. Everything stays on this machine.</p>
          </section>
        )}
      </main>

      {editing && <ProjectForm initial={editing} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}
