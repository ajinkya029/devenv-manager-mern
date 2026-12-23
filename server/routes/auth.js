import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import auth from '../middleware/auth.js';

const r = Router();
const sign = u => jwt.sign({ sub: u._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = u => ({ id: u._id, name: u.name, email: u.email });

r.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6)
    return res.status(400).json({ error: 'Name, email, and a password of 6+ characters are required' });
  if (await User.exists({ email: email.toLowerCase() }))
    return res.status(409).json({ error: 'That email already has an account' });
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(u), user: pub(u) });
});

r.post('/login', async (req, res) => {
  const u = await User.findOne({ email: req.body.email?.toLowerCase() }).select('+password');
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password)))
    return res.status(401).json({ error: 'Email or password is incorrect' });
  res.json({ token: sign(u), user: pub(u) });
});

r.get('/me', auth, async (req, res) => {
  const u = await User.findById(req.userId);
  if (!u) return res.status(401).json({ error: 'Account not found' });
  res.json({ user: pub(u) });
});

export default r;
