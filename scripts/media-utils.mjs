import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
export const digest = (data) => createHash('sha256').update(data).digest('hex');
export function sourceFingerprint() {
    const files = [];
    const walk = (directory) => {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const file = path.join(directory, entry.name);
            if (entry.isDirectory()) walk(file);
            else if (/\.(ts|vue|glsl)$/.test(file)) files.push(file);
        }
    };
    for (const directory of ['src', 'src-gis', 'docs/.vitepress/theme']) walk(directory);
    files.push('package-lock.json', 'scripts/capture-demos.mjs', 'scripts/media-utils.mjs');
    const hash = createHash('sha256');
    for (const file of files.map((f) => f.replaceAll('\\', '/')).sort()) {
        hash.update(file.replaceAll('\\', '/'));
        hash.update(fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n'));
    }
    return hash.digest('hex');
}
export function jpegSize(bytes) {
    let offset = 2;
    while (offset < bytes.length) {
        if (bytes[offset] !== 255) throw new Error('Invalid JPEG marker');
        const marker = bytes[offset + 1];
        offset += 2;
        if (marker === 0xd8 || marker === 0xd9) continue;
        const length = bytes.readUInt16BE(offset);
        if ([0xc0, 0xc1, 0xc2].includes(marker))
            return {
                width: bytes.readUInt16BE(offset + 5),
                height: bytes.readUInt16BE(offset + 3),
            };
        offset += length;
    }
    throw new Error('JPEG dimensions missing');
}
