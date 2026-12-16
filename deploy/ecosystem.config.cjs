// Backend-only PM2 config. Frontend runs on Vercel.
// From the repo root:
//   pm2 start deploy/ecosystem.config.cjs
//   pm2 save
//   pm2 startup
// Useful later:
//   pm2 status
//   pm2 logs expolink-api
//   pm2 restart expolink-api
const path = require('node:path');
const root = path.join(__dirname, '..');

module.exports = {
  apps: [
    // Single fork process: booking-expiration timers and in-memory rate limits
    // must not be split across cluster workers.
    {
      name: 'expolink-api',
      cwd: path.join(root, 'server'),
      script: 'src/index.js',
      // Loads production secrets from server/.env (never commit that file).
      node_args: '--env-file=.env',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
      autorestart: true,
      max_memory_restart: '400M',
      max_restarts: 20,
      min_uptime: '10s',
      restart_delay: 4000,
      exp_backoff_restart_delay: 100,
    },
  ],
};
