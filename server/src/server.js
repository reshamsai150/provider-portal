import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { seedAdmin } from './utils/seedAdmin.js';
import app from './app.js';

(async () => {
  await connectDB();
  await seedAdmin();
  app.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
})().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
