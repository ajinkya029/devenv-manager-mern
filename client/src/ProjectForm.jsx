import { useState } from 'react';

const COLORS = ['#E9A23B', '#8DBF7A', '#D9674C', '#7FA7D9', '#B78BD6', '#E7D37A'];

export default function ProjectForm({ initial, onSave, onClose }) {
  const [f, setF] = useState({
    name: initial.name || '',
    cwd: initial.cwd || '',
    command: initial.command || 'npm run dev',
    port: initial.port || '',
    color: initial.color || COLORS[0],
    env: initial.env || [],
  });
  const set = (k, v) => setF(s => ({ ...s, [k]: v }));
  const setEnv = (i, k, v) => set('env', f.env.map((e, j) => (j === i ? { ...e, [k]: v } : e)));
  const submit = e => {
    e.preventDefault();
    onSave({ ...f, port: f.port ? Number(f.port) : null });
  };

  return (
    <div className="scrim" onClick={onClose}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <h2>{initial._id ? 'Edit project' : 'New project'}</h2>
        <label>Name<input required value={f.name} onChange={e => set('name', e.target.value)} placeholder="Storefront" /></label>
        <label>Folder<input required value={f.cwd} onChange={e => set('cwd', e.target.value)} placeholder="/Users/you/code/storefront" /></label>
        <div className="two">
          <label>Command<input required value={f.command} onChange={e => set('command', e.target.value)} /></label>
          <label>Port<input type="number" min="1" max="65535" value={f.port} onChange={e => set('port', e.target.value)} /></label>
        </div>
        <div className="swatches" role="radiogroup" aria-label="Accent color">
          {COLORS.map(c => (
            <button
              type="button"
              key={c}
              className={c === f.color ? 'on' : ''}
              style={{ background: c }}
              onClick={() => set('color', c)}
              aria-label={`Color ${c}`}
              aria-checked={c === f.color}
              role="radio"
            />
          ))}
        </div>
        <fieldset>
          <legend>Environment variables</legend>
          {f.env.map((e, i) => (
            <div className="envrow" key={i}>
              <input placeholder="KEY" value={e.key} onChange={ev => setEnv(i, 'key', ev.target.value)} />
              <input placeholder="value" value={e.value} onChange={ev => setEnv(i, 'value', ev.target.value)} />
              <button type="button" className="ghost small" onClick={() => set('env', f.env.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          <button type="button" className="ghost small" onClick={() => set('env', [...f.env, { key: '', value: '' }])}>
            Add variable
          </button>
        </fieldset>
        <footer>
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
          <button className="primary">{initial._id ? 'Save changes' : 'Create project'}</button>
        </footer>
      </form>
    </div>
  );
}
