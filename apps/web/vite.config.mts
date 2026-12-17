import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import packageJson from './package.json' with { type: 'json' };

const API_URL = process.env.API_URL ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  define: {
    // Raised with each release, so that anyone can tell which one they are using.
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  server: {
    proxy: {
      // Once deployed, the web and the API share their origin, the only one Better Auth trusts.
      '/api': { target: API_URL, headers: { origin: API_URL } },
    },
  },
});
