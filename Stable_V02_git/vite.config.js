import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const devWithoutCsp = {
  name: 'dev-without-csp',
  apply: 'serve',
  transformIndexHtml: (html) => html.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, ''),
};

export default defineConfig({
  plugins: [react(), devWithoutCsp],
  build: { assetsInlineLimit: 0 },
});
