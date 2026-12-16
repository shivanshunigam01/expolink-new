import mongoose from 'mongoose';
import { app } from './app.js';
import { releaseExpired } from './commerce.js';
import { config, isProd, onlineProvider } from './config.js';

await mongoose.connect(config.mongoUri);
const server = app.listen(config.port, isProd ? '127.0.0.1' : undefined, () => {
  console.log(`ExpoLink API on ${config.port}. Online payment: ${onlineProvider() ?? 'off'}. Image upload: ${config.cloudinary ? 'on' : 'off'}.`);
});
const timer = setInterval(() => releaseExpired().catch((e) => console.error('Release failed', e)), 60_000);

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  clearInterval(timer);
  server.close(() => mongoose.disconnect().then(() => process.exit(0)));
});
