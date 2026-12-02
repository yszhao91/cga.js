import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const coverage = JSON.parse(fs.readFileSync('.release/demo-coverage.json', 'utf8'));
const manifest = {
    version: pkg.version,
    source: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    cases: coverage.cases,
    exports: coverage.exports,
    geometryCombinations: coverage.geometryCombinations,
};
if (coverage.version !== pkg.version) throw new Error('Rebuild demo coverage before documentation');
fs.writeFileSync('docs/.vitepress/dist/deployment.json', JSON.stringify(manifest, null, 2) + '\n');
fs.writeFileSync('docs/.vitepress/dist/.nojekyll', '');
console.log('Docs artifact:', JSON.stringify(manifest));
