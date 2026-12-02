import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseErrors } from './release-model.mjs';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const errors = releaseErrors(root, process.argv.includes('--complete'));
if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else console.log('版本规划、包版本及文档一致性检查通过');
