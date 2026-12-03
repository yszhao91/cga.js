import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = process.cwd(),
    directory = fs.mkdtempSync(path.join(root, '.build/readme-'));
let count = 0;
try {
    for (const locale of ['en', 'zh']) {
        const text = fs
            .readFileSync(locale === 'en' ? 'readme.md' : 'readme.zh-CN.md', 'utf8')
            .replaceAll('\r\n', '\n');
        const names = [];
        for (const match of text.matchAll(/```js\n\/\/ example:([\w-]+)\n([\s\S]*?)```/g)) {
            const [, name, code] = match;
            if (name === 'browser') continue;
            names.push(name);
            const file = path.join(
                directory,
                locale + '-' + name + (name === 'commonjs' ? '.cjs' : '.mjs'),
            );
            fs.writeFileSync(file, code);
            execFileSync(process.execPath, [file], { cwd: root, stdio: 'pipe' });
            count++;
        }
        if (names.join(',') !== 'distance,commonjs,serialization,polygon,domains,decimal')
            throw new Error('Both README languages must retain all six runnable examples');
    }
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
