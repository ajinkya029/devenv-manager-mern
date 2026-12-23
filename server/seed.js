import 'dotenv/config';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Project from './models/Project.js';

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/devenv');
await Promise.all([User.deleteMany({}), Project.deleteMany({})]);

const user = await User.create({
  name: 'Demo Developer',
  email: 'demo@devenv.local',
  password: await bcrypt.hash('demo123', 10),
});

const code = p => path.join(os.homedir(), 'code', p);
await Project.create([
  { owner: user._id, name: 'Storefront', cwd: code('storefront'), command: 'npm run dev', port: 3000, color: '#E9A23B', env: [{ key: 'NODE_ENV', value: 'development' }] },
  { owner: user._id, name: 'API Gateway', cwd: code('api'), command: 'npm start', port: 4100, color: '#8DBF7A', env: [{ key: 'LOG_LEVEL', value: 'debug' }] },
  { owner: user._id, name: 'Docs Site', cwd: code('docs'), command: 'npx vite', port: 5050, color: '#7FA7D9' },
]);

console.log('Seeded. Sign in with demo@devenv.local / demo123');
await mongoose.disconnect();
