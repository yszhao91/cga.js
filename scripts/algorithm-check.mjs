import fs from 'node:fs';
import ts from 'typescript';
import { sourceAlgorithmErrors } from './algorithm-policy.mjs';
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const errors = [];
if (
    Object.keys(pkg.dependencies ?? {}).length ||
    Object.keys(lock.packages[''].dependencies ?? {}).length
)
    errors.push('The core package must have zero runtime dependencies');
if (
    Object.keys(pkg.optionalDependencies ?? {}).length ||
    Object.keys(pkg.bundledDependencies ?? {}).length
)
    errors.push('Algorithms cannot be hidden in optional/bundled runtime dependencies');
for (const peer of Object.keys(pkg.peerDependencies ?? {}))
    if (peer !== 'three' || !pkg.peerDependenciesMeta?.three?.optional)
        errors.push('Only the optional Three.js display peer is allowed');
const files = ['src', 'src-gis'].flatMap((d) =>
    ts.sys.readDirectory(d, ['.ts', '.js', '.mjs', '.cjs', '.wasm']),
);
for (const file of files) {
    if (!file.endsWith('.ts')) errors.push('Algorithm source must be TypeScript: ' + file);
    else errors.push(...sourceAlgorithmErrors(file, fs.readFileSync(file, 'utf8')));
}
if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else
    console.log(
        `Internal algorithms: ${files.length} TS files; zero runtime dependencies; imports and adapters verified`,
    );
