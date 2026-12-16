import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const api = process.env.API_URL || 'http://127.0.0.1:4000';
export default {
  poweredByHeader: false,
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  // The browser only ever talks to one origin, so the session cookie stays first-party.
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/api/:path*` }],
  // Inside the Median app, skip the marketing page and open the marketplace.
  redirects: async () => [{ source: '/', has: [{ type: 'header', key: 'user-agent', value: '.*(?:[Mm]edian|[Gg]o[Nn]ative).*' }], destination: '/app', permanent: false }],
};
