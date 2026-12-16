// pm2 start deploy/ecosystem.config.cjs   (run from the expolink folder)
const path = require('node:path');
const root = path.join(__dirname, '..');
module.exports = {
  apps: [
    // One API process: it runs the timer that releases unpaid bookings, and keeps rate limits in memory.
    { name: 'expolink-api', cwd: path.join(root, 'server'), script: 'src/index.js', node_args: '--env-file=.env', env: { NODE_ENV: 'production' }, max_memory_restart: '400M' },
    { name: 'expolink-web', cwd: path.join(root, 'web'), script: 'node_modules/next/dist/bin/next', args: 'start -p 3000 -H 127.0.0.1', env: { NODE_ENV: 'production' }, max_memory_restart: '500M' },
  ],
};
