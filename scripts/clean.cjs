const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
for (const name of ['dist', '.build']) {
    const target = path.resolve(root, name);
    if (target !== path.join(root, name) || path.dirname(target) !== root) {
        throw new Error('Refusing to clean outside the build directory');
    }
    fs.rmSync(target, { recursive: true, force: true });
}
