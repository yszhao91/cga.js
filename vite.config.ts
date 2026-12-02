import { defineConfig } from 'vite';

export default defineConfig({
    root: 'examples',
    server: { host: '127.0.0.1' },
    build: { outDir: '../demo-dist', emptyOutDir: true },
});
