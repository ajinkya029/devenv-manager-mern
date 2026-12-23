import mongoose from 'mongoose';

const envSchema = new mongoose.Schema({ key: String, value: String }, { _id: false });

const projectSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    cwd: { type: String, required: true },
    command: { type: String, default: 'npm run dev' },
    port: { type: Number, default: null },
    color: { type: String, default: '#E9A23B' },
    env: { type: [envSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('Project', projectSchema);
