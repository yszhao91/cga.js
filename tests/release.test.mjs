import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { nextVersion, releaseErrors } from '../scripts/release-model.mjs';

test('release counter carries at 100 and rejects ambiguous versions', () => {
    for (const [from, to] of [
        ['0.1.0', '0.1.1'],
        ['0.1.98', '0.1.99'],
        ['0.1.99', '0.2.0'],
        ['0.99.99', '1.0.0'],
    ])
        assert.equal(nextVersion(from), to);
    for (const value of [
        '01.1.0',
        '0.100.0',
        '0.1.100',
        '1.2',
        '1.2.3-beta',
        '9007199254740992.0.0',
        '9007199254740991.99.99',
    ])
        assert.throws(() => nextVersion(value), RangeError);
});

test('release gate blocks unfinished work and inconsistent package or documentation', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cga-release-'));
    const write = (file, value) => {
        fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        fs.writeFileSync(
            path.join(root, file),
            typeof value === 'string' ? value : JSON.stringify(value),
        );
    };
    const plan = {
        previousVersion: '0.1.0',
        version: '0.1.1',
        status: 'planned',
        gaps: [{ id: 'work', status: 'open', evidence: ['readme.md'] }],
    };
    try {
        write('.release/plan.json', plan);
        write('package.json', { version: plan.version });
        write('package-lock.json', {
            version: plan.version,
            packages: { '': { version: plan.version } },
        });
        for (const file of [
            'readme.md',
            'CHANGELOG.md',
            'docs/release-status.md',
            'docs/guide/gaps.md',
            'docs/guide/releasing.md',
            'docs/guide/migration-0.1.1.md',
        ])
            write(file, 'Planned 0.1.1');
        assert.deepEqual(releaseErrors(root), []);
        assert.ok(releaseErrors(root, true).length);
        plan.status = 'ready';
        plan.gaps[0].status = 'done';
        write('.release/plan.json', plan);
        assert.deepEqual(releaseErrors(root, true), []);
        write('readme.md', 'Outdated 0.1.0');
        assert.ok(releaseErrors(root).some((error) => error.includes('readme.md')));
        write('package.json', { version: '0.1.0' });
        assert.ok(releaseErrors(root).some((error) => error.includes('lockfile')));
    } finally {
        if (path.dirname(root) !== path.resolve(os.tmpdir()))
            throw new Error('Unsafe temporary directory');
        fs.rmSync(root, { recursive: true, force: true });
    }
});
