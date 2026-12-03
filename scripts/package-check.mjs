import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('..', import.meta.url)),
    pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run through npm run package:check');
// Use the publishing CLI's own preparation logic: multiple README.* files can
// cause npm to publish a locale copy as the default introduction.
const PackageJson = createRequire(npm)('@npmcli/package-json');
const prepared = (await PackageJson.prepare(root)).content;
assert.equal(prepared.readmeFilename, 'readme.md', 'npm must select the English README');
assert.equal(prepared.readme, fs.readFileSync(path.join(root, 'readme.md'), 'utf8'));
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'cga-consumer-'));
const run = (args, cwd = directory) =>
    execFileSync(process.execPath, [npm, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' });
try {
    const packed = JSON.parse(run(['pack', '--json', '--pack-destination', directory], root)),
        pack = Array.isArray(packed) ? packed[0] : packed[pkg.name];
    for (const file of [
        'dist/index.js',
        'dist/index.cjs',
        'dist/index.d.ts',
        'dist/index.d.cts',
        'dist/three.js',
        'dist/three.d.ts',
        'dist/shaders.js',
        'build/shaders/noise/LICENSE',
        'readme.md',
        'README_zh-CN.md',
    ])
        if (!pack.files.some((entry) => entry.path === file))
            throw new Error('Missing package file: ' + file);
    if (
        pack.files.some((file) =>
            /^(src\/|src-gis\/|tests\/|\.release\/)|(?:^|\/)\.npmrc$/.test(file.path),
        )
    )
        throw new Error('Unexpected development/config files in package');
    fs.writeFileSync(
        path.join(directory, 'package.json'),
        JSON.stringify({ private: true, type: 'module' }),
    );
    run([
        'install',
        path.join(directory, pack.filename),
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--registry=https://registry.npmjs.org/',
    ]);
    if (fs.existsSync(path.join(directory, 'node_modules/three')))
        throw new Error('Core unexpectedly installed optional Three.js');
    const installedLock = JSON.parse(
        fs.readFileSync(path.join(directory, 'package-lock.json'), 'utf8'),
    );
    const runtimePackages = Object.keys(installedLock.packages).filter((key) =>
        key.startsWith('node_modules/'),
    );
    if (runtimePackages.length !== 1 || runtimePackages[0] !== 'node_modules/@xort/cga')
        throw new Error(
            'Core installation pulled external runtime packages: ' + runtimePackages.join(', '),
        );
    const smoke = `const {v3,Segment,distance,HVec3,IK,GIS,Shape,geometryFromJSON}=c;if(distance(v3(1,2,0),new Segment(v3(),v3(4,0,0))).distance!==2)throw Error('Distance failed');if(new HVec3('0.1',0,0).add(new HVec3('0.2',0,0)).x.toString()!=='0.3')throw Error('Decimal failed');if(!new IK.CCDSolver().solve(IK.Skeleton.fromPoints([v3(),v3(1,0,0),v3(2,0,0)]),v3(1,1,0)).converged)throw Error('IK failed');if(Math.abs(GIS.GVec3.fromDegrees(90,0).y-6378137)>1e-8)throw Error('GIS failed');`;
    fs.writeFileSync(
        path.join(directory, 'consumer.mjs'),
        `import * as c from '@xort/cga';import {shaders} from '@xort/cga/shaders';${smoke}if(Object.keys(shaders.noise).length!==12)throw Error('Shaders failed');`,
    );
    fs.writeFileSync(path.join(directory, 'consumer.cjs'), `const c=require('@xort/cga');${smoke}`);
    for (const file of ['consumer.mjs', 'consumer.cjs'])
        execFileSync(process.execPath, [file], { cwd: directory, stdio: 'pipe' });
    fs.writeFileSync(
        path.join(directory, 'consumer.mts'),
        `import {GIS,IK,HVec3,v3} from '@xort/cga';const coordinate:GIS.Cartographic|undefined=GIS.GVec3.fromDegrees(0,0).toCartographic();const vector=new HVec3('0.1');const result:IK.SolveResult=new IK.CCDSolver().solve(IK.Skeleton.fromPoints([v3(),v3(1,0,0)]),v3(0,1,0));void [coordinate,vector,result];`,
    );
    execFileSync(
        process.execPath,
        [
            path.join(root, 'node_modules/@typescript/native/bin/tsc'),
            '--noEmit',
            '--strict',
            '--skipLibCheck',
            '--target',
            'ES2022',
            '--module',
            'NodeNext',
            '--moduleResolution',
            'NodeNext',
            'consumer.mts',
        ],
        { cwd: directory, stdio: 'pipe' },
    );
    run([
        'install',
        'three@' + pkg.devDependencies.three,
        '--ignore-scripts',
        '--no-audit',
        '--no-fund',
        '--registry=https://registry.npmjs.org/',
    ]);
    fs.writeFileSync(
        path.join(directory, 'three.mjs'),
        `import {BoxGeometry} from 'three';import {ThreeBSP} from '@xort/cga/three';const input=new BoxGeometry();const a=new ThreeBSP(input);const result=a.intersect(a).toGeometry();if(!result.getAttribute('position').count)throw Error('Three adapter failed');input.dispose();result.dispose();`,
    );
    execFileSync(process.execPath, ['three.mjs'], { cwd: directory, stdio: 'pipe' });
    console.log(
        JSON.stringify({
            version: pkg.version,
            compressedBytes: pack.size,
            files: pack.files.length,
            isolated: 'ESM/CJS, types, domains, shaders, optional peer and Three adapter passed',
        }),
    );
} finally {
    if (
        path.dirname(directory) !== path.resolve(os.tmpdir()) ||
        !path.basename(directory).startsWith('cga-consumer-')
    )
        throw new Error('Unsafe consumer directory');
    fs.rmSync(directory, { recursive: true, force: true });
}
