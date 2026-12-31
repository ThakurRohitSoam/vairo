import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const apiProxy = process.env.VITE_API_PROXY;
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_HAS_API_PROXY': JSON.stringify(Boolean(apiProxy)),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // Proxy backend API requests only when VITE_API_PROXY is configured
      proxy: apiProxy
        ? {
            '/api': {
              target: apiProxy,
              changeOrigin: true,
              secure: false,
            },
          }
        : undefined,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
