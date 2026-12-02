import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = process.cwd(),
    text = fs.readFileSync('readme.md', 'utf8').replaceAll('\r\n', '\n'),
    directory = fs.mkdtempSync(path.join(root, '.build/readme-'));
let count = 0;
try {
    for (const match of text.matchAll(/```js\n\/\/ example:([\w-]+)\n([\s\S]*?)```/g)) {
        const [, name, code] = match;
        if (name === 'browser') continue;
        const file = path.join(directory, name + (name === 'commonjs' ? '.cjs' : '.mjs'));
        fs.writeFileSync(file, code);
        execFileSync(process.execPath, [file], { cwd: root, stdio: 'pipe' });
        count++;
    }
    if (count < 5) throw new Error('Expected all runnable README examples');
    console.log(
        `README examples: ${count} Node.js ESM/CJS snippets executed against package exports`,
    );
} finally {
    const resolved = path.resolve(directory);
    if (
        path.dirname(resolved) !== path.resolve('.build') ||
        !path.basename(resolved).startsWith('readme-')
    )
        throw new Error('Unsafe README temporary directory');
    fs.rmSync(resolved, { recursive: true, force: true });
}
