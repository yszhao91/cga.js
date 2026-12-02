import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    root: 'examples',
    server: { host: '127.0.0.1' },
    build: {
        outDir: '../demo-dist',
        emptyOutDir: true,
        rollupOptions: {
            input: ['index', 'modules'].map((name) =>
                fileURLToPath(new URL(`./examples/${name}.html`, import.meta.url)),
            ),
        },
    },
});
