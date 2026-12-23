import { Router } from 'express';
import { spawn } from 'child_process';
import Project from '../models/Project.js';
import auth from '../middleware/auth.js';

const r = Router();
r.use(auth);

// Process table lives in memory while the API runs: project id -> child process.
// Output buffers are kept per project so the panel still has logs after a crash.
const procs = new Map();
const logs = new Map();

const pick = b => ({
  name: b.name,
  cwd: b.cwd,
  command: b.command,
  color: b.color,
  port: b.port ?? null,
  env: (b.env || [])
    .filter(e => e.key?.trim())
    .map(e => ({ key: e.key.trim(), value: e.value ?? '' })),
});
const view = p => ({ ...p.toObject(), status: procs.has(String(p._id)) ? 'running' : 'stopped' });
const findMine = req => Project.findOne({ _id: req.params.id, owner: req.userId });

function stop(id) {
  const entry = procs.get(id);
  if (!entry) return;
  // Kill the whole process group so npm's child servers die too (POSIX).
  if (process.platform === 'win32') entry.proc.kill('SIGTERM');
  else { try { process.kill(-entry.proc.pid, 'SIGTERM'); } catch {} }
  procs.delete(id);
}

r.get('/', async (req, res) => {
  const list = await Project.find({ owner: req.userId }).sort({ updatedAt: -1 });
  res.json(list.map(view));
});

r.post('/', async (req, res) => {
  const p = await Project.create({ ...pick(req.body), owner: req.userId });
  res.status(201).json(view(p));
});

r.put('/:id', async (req, res) => {
  const p = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.userId },
    pick(req.body),
    { new: true, runValidators: true }
  );
  if (!p) return res.status(404).json({ error: 'Project not found' });
  res.json(view(p));
});

r.delete('/:id', async (req, res) => {
  const p = await Project.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!p) return res.status(404).json({ error: 'Project not found' });
  stop(String(p._id));
  logs.delete(String(p._id));
  res.json({ ok: true });
});

r.post('/:id/start', async (req, res) => {
  const p = await findMine(req);
  if (!p) return res.status(404).json({ error: 'Project not found' });
  const id = String(p._id);
  if (procs.has(id)) return res.json(view(p));

  const env = { ...process.env, ...Object.fromEntries(p.env.map(e => [e.key, e.value])) };
  if (p.port) env.PORT = String(p.port);

  const buf = [];
  logs.set(id, buf);
  const push = d => {
    buf.push(...String(d).split('\n').filter(Boolean));
    if (buf.length > 500) buf.splice(0, buf.length - 500);
  };

  const proc = spawn(p.command, {
    cwd: p.cwd,
    env,
    shell: true,
    detached: process.platform !== 'win32',
  });
  proc.stdout.on('data', push);
  proc.stderr.on('data', push);
  proc.on('error', e => push(`[error] ${e.message}`));
  proc.on('exit', code => {
    push(`[exited with code ${code}]`);
    procs.delete(id);
  });
  procs.set(id, { proc });
  res.json(view(p));
});

r.post('/:id/stop', async (req, res) => {
  const p = await findMine(req);
  if (!p) return res.status(404).json({ error: 'Project not found' });
  stop(String(p._id));
  res.json(view(p));
});

r.get('/:id/logs', async (req, res) => {
  const p = await findMine(req);
  if (!p) return res.status(404).json({ error: 'Project not found' });
  res.json({ logs: logs.get(String(p._id)) ?? [] });
});

// Don't leave orphaned dev servers behind when the API exits.
const shutdown = () => { for (const id of procs.keys()) stop(id); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export default r;
