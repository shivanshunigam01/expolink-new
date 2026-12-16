// ADMIN_PASSWORD='...' npm run create-admin -- owner@example.com "Owner name"
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from './config.js';
import { User } from './models.js';

const [email, name = 'Super Admin'] = process.argv.slice(2);
const password = process.env.ADMIN_PASSWORD ?? '';
if (!email?.includes('@') || password.length < 12 || Buffer.byteLength(password) > 72) {
  console.error('Usage: ADMIN_PASSWORD=<12 to 72 characters> npm run create-admin -- email "Name"');
  process.exit(1);
}
await mongoose.connect(config.mongoUri);
const existing = await User.findOne({ email: email.toLowerCase() });
if (existing && existing.role !== 'admin') throw new Error('That email already belongs to a non-admin account');
const passwordHash = await bcrypt.hash(password, 12);
if (existing) { Object.assign(existing, { passwordHash, tokenVersion: existing.tokenVersion + 1 }); await existing.save(); }
else await User.create({ email, name, passwordHash, role: 'admin' });
console.log(existing ? 'Admin password updated' : 'Admin created');
await mongoose.disconnect();
