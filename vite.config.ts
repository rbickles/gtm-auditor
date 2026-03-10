import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
  // Setting root to 'src' means HTML entry paths are relative to src/,
  // and HTML files will be emitted at the correct paths (sidepanel/, popup/)
  root: resolve(__dirname, 'src'),
  plugins: [
    react(),
    viteStaticCopy({
      targets: [
        { src: resolve(__dirname, 'src/manifest.json'), dest: '.' },
        { src: resolve(__dirname, 'public/icons'), dest: '.' },
      ],
    }),
  ],
  build: {
    // Output dir is relative to root (src/), so go up one level
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    target: 'chrome120',
    rollupOptions: {
      input: {
        // Paths relative to root (src/)
        sidepanel: resolve(__dirname, 'src/sidepanel/index.html'),
        popup: resolve(__dirname, 'src/popup/index.html'),
        background: resolve(__dirname, 'src/background/service-worker.ts'),
        'content-script': resolve(__dirname, 'src/content/content-script.ts'),
        injected: resolve(__dirname, 'src/content/injected.ts'),
      },
      output: {
        // Place JS bundles for extension scripts at root of dist/
        entryFileNames: (chunk) => {
          if (['background', 'content-script', 'injected'].includes(chunk.name)) {
            return `${chunk.name}.js`;
          }
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
