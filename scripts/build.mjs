import { mkdir, cp, copyFile, readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'vite';
import { rollup } from 'rollup';
import { dts } from 'rollup-plugin-dts';
import './clean.cjs';
import { internalAlgorithmPlugin } from './algorithm-policy.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const entry = path.join(root, 'src/index.ts');
const declaration = spawnSync(
    process.execPath,
    [path.join(root, 'node_modules/@typescript/native/bin/tsc')],
    { cwd: root, stdio: 'inherit' },
);
if (declaration.status !== 0) process.exit(declaration.status || 1);

const shared = {
    configFile: false,
    root,
    logLevel: 'warn',
    plugins: [internalAlgorithmPlugin(root)],
    build: { target: 'es2022', minify: false },
};
await build({
    ...shared,
    build: {
        ...shared.build,
        outDir: 'dist',
        sourcemap: true,
        lib: {
            entry,
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
        },
    },
});
await build({
    ...shared,
    plugins: [], // Optional display adapter keeps Three.js external; source policy restricts imports.
    build: {
        ...shared.build,
        outDir: 'dist',
        emptyOutDir: false,
        sourcemap: true,
        rollupOptions: { external: (id) => id === 'three' || id.startsWith('three/') },
        lib: {
            entry: path.join(root, 'src/three.ts'),
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'es' ? 'three.js' : 'three.cjs'),
        },
    },
});
await build({
    ...shared,
    build: {
        ...shared.build,
        outDir: 'build',
        emptyOutDir: false,
        lib: {
            entry,
            name: 'cga',
            formats: ['es', 'umd'],
            fileName: (format) => (format === 'es' ? 'cga.esm.js' : '@xort_cga.js'),
        },
    },
});

const declarations = await rollup({
    input: path.join(root, '.build/types/src/index.d.ts'),
    plugins: [dts()],
});
await declarations.write({ file: path.join(root, 'dist/index.d.ts'), format: 'es' });
await declarations.write({ file: path.join(root, 'dist/index.d.cts'), format: 'es' });
await declarations.write({ file: path.join(root, 'build/cga.d.ts'), format: 'es' });
await declarations.close();
const threeDeclarations = await rollup({
    input: path.join(root, '.build/types/src/three.d.ts'),
    plugins: [dts()],
    external: (id) => id === 'three' || id.startsWith('three/'),
});
await threeDeclarations.write({ file: path.join(root, 'dist/three.d.ts'), format: 'es' });
await threeDeclarations.write({ file: path.join(root, 'dist/three.d.cts'), format: 'es' });
await threeDeclarations.close();
await build({
    ...shared,
    build: {
        ...shared.build,
        outDir: 'dist',
        emptyOutDir: false,
        lib: {
            entry: path.join(root, 'src/shader/index.ts'),
            formats: ['es', 'cjs'],
            fileName: (format) => (format === 'es' ? 'shaders.js' : 'shaders.cjs'),
        },
    },
});
const shaderDeclarations = await rollup({
    input: path.join(root, '.build/types/src/shader/index.d.ts'),
    plugins: [dts()],
});
await shaderDeclarations.write({ file: path.join(root, 'dist/shaders.d.ts'), format: 'es' });
await shaderDeclarations.write({ file: path.join(root, 'dist/shaders.d.cts'), format: 'es' });
await shaderDeclarations.close();
await cp(path.join(root, 'src/shader'), path.join(root, 'build/shaders'), {
    recursive: true,
    filter: (source) => !/\.(?:ts|d\.ts)$/.test(source),
});
await mkdir(path.join(root, 'dist'), { recursive: true });
await copyFile(
    path.join(root, 'THIRD_PARTY_NOTICES.md'),
    path.join(root, 'dist/THIRD_PARTY_NOTICES.md'),
);
// Normalize comment whitespace in checked-in browser artifacts.
for (const name of ['@xort_cga.js', 'cga.esm.js']) {
    const file = path.join(root, 'build', name);
    const code = await readFile(file, 'utf8');
    await writeFile(file, code.replace(/(^[\t ]*(?:\/\*|\*)[^\r\n]*?)[\t ]+$/gm, '$1'));
}
