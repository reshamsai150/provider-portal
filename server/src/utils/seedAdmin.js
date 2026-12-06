import { env } from '../config/env.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';

export async function seedAdmin() {
  if (env.nodeEnv === 'production' && process.env.SEED_DEMO_ADMIN !== 'true') return;
  const { email, password, name } = env.admin;
  if (!email || !password) return console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin seed');
  if (await User.exists({ email: email.toLowerCase() })) return;
  await User.create({ name, email, password, role: ROLES.ADMIN });
  console.log(`Admin account created: ${email}`);
}
