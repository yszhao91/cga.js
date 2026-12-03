import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as cp from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
(async () => {
    const version = JSON.parse(fs.readFileSync('package.json', 'utf8')).version,
        npm = process.env.npm_execpath;
    if (!npm) throw Error('Run through npm run release:verify');
    const expectedHead =
        process.argv[2] ??
        cp
            .execFileSync('git', ['rev-parse', 'refs/tags/v' + version + '^{}'], {
                encoding: 'utf8',
            })
            .trim();
    const response = await fetch('https://registry.npmjs.org/@xort%2fcga/' + version);
    if (!response.ok) throw new Error('Registry version unavailable: ' + response.status);
    const metadata = await response.json();
    const full = await (await fetch('https://registry.npmjs.org/@xort%2fcga')).json();
    if (full['dist-tags'].latest !== version) throw new Error('latest has not synchronized');
    if (metadata.gitHead !== expectedHead)
        throw new Error('Published gitHead differs from release commit');
    if (
        full.readmeFilename !== 'readme.md' ||
        full.readme?.replaceAll('\r\n', '\n') !==
            fs.readFileSync('readme.md', 'utf8').replaceAll('\r\n', '\n')
    )
        throw Error('Official registry default README is not the complete English copy');
    if (Object.keys(metadata.dependencies ?? {}).length)
        throw new Error('Registry metadata has runtime dependencies');
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'cga-registry-'));
    try {
        fs.writeFileSync(
            path.join(directory, 'package.json'),
            JSON.stringify({ private: true, type: 'module' }),
        );
        cp.execFileSync(
            process.execPath,
            [
                npm,
                'install',
                '@xort/cga@' + version,
                '--ignore-scripts',
                '--no-audit',
                '--no-fund',
                '--prefer-online',
                '--fetch-timeout=20000',
                '--fetch-retries=1',
                '--cache',
                path.join(directory, '.npm-cache'),
                '--registry=https://registry.npmjs.org/',
            ],
            { cwd: directory, stdio: 'pipe' },
        );
        const installed = path.join(directory, 'node_modules/@xort/cga');
        if (!fs.existsSync(path.join(installed, 'README_zh-CN.md')))
            throw Error('Chinese README missing');
        const en = fs.readFileSync(path.join(installed, 'readme.md'), 'utf8'),
            zh = fs.readFileSync(path.join(installed, 'README_zh-CN.md'), 'utf8');
        if (!en.includes('Unified data structures') || !zh.includes('统一数据结构'))
            throw Error('Full bilingual README missing');
        if (!metadata.description.startsWith('TypeScript computational geometry'))
            throw Error('English metadata missing');
        const installedLock = JSON.parse(
            fs.readFileSync(path.join(directory, 'package-lock.json'), 'utf8'),
        );
        const runtime = Object.keys(installedLock.packages).filter((k) =>
            k.startsWith('node_modules/'),
        );
        if (runtime.length !== 1 || runtime[0] !== 'node_modules/@xort/cga')
            throw Error('Install pulled external runtime packages');
        const code = `const {v3,Segment,Circle,Disk,distance,HVec3,GIS,IK,Shape,geometryFromJSON,CSG}=c;if(distance(v3(1,2,0),new Segment(v3(),v3(4,0,0))).distance!==2)throw Error('distance');if(new HVec3('0.1',0,0).add(new HVec3('0.2',0,0)).x.toString()!=='0.3')throw Error('decimal');if(!new IK.CCDSolver().solve(IK.Skeleton.fromPoints([v3(),v3(1,0,0),v3(2,0,0)]),v3(1,1,0)).converged)throw Error('IK');if(Math.abs(GIS.GVec3.fromDegrees(90,0).y-6378137)>1e-8)throw Error('GIS');if(distance(new Circle(v3(),1,0,Math.PI/2,v3(0,0,1)),v3(-1,0,0)).distance<1)throw Error('arc');if(new c.Decimal(2).sqrt().toString()!=='1.4142135623730950488')throw Error('native sqrt');if(!(new HVec3().x instanceof c.Decimal))throw Error('Decimal type');const antipodal=new GIS.EllipsoidGeodesic(undefined,GIS.Cartographic.fromDegrees(0,0),GIS.Cartographic.fromDegrees(180,0));if(Math.abs(antipodal.surfaceDistance-20003931.458625447)>1e-7)throw Error('native antipodal geodesic');if(new CSG.BSP().toPolygons().length)throw Error('CSG');const square=[v3(-2,-2,0),v3(2,-2,0),v3(2,2,0),v3(-2,2,0)],hole=[v3(-.5,-.5,0),v3(.5,-.5,0),v3(.5,.5,0),v3(-.5,.5,0)];if(c.triangulation(square,[hole]).length!==24)throw Error('native triangulation');if(c.clipPolygons([square],[hole],'difference',v3(0,0,1)).length!==2)throw Error('native clipping');if(!new c.Frustum().setFromPerspective(v3(0,0,2),v3(0,0,0),v3(0,1,0),Math.PI/2,1,1,10).containsPoint(v3(0,0,0)))throw Error('frustum');if(c.classify([1,2,3],(a,b)=>a%2===b%2).length!==2)throw Error('classification');const small=square.map(p=>p.clone().multiplyScalar(1e-9));if(c.triangulation(small).length!==6)throw Error('tiny triangulation');const cap=c.offsetPaths([[v3(0,0,0),v3(3,4,0)]],1,v3(0,0,1),c.JoinType.Miter,c.EndType.Square)[0];const area=Math.abs(cap.reduce((s,p,i)=>s+p.x*cap[(i+1)%cap.length].y-cap[(i+1)%cap.length].x*p.y,0)/2);if(Math.abs(area-14)>1e-5)throw Error('square cap');`;
        for (const [file, header] of [
            ['esm.mjs', `import * as c from '@xort/cga';`],
            ['cjs.cjs', `const c=require('@xort/cga');`],
        ]) {
            fs.writeFileSync(path.join(directory, file), header + code);
            cp.execFileSync(process.execPath, [file], { cwd: directory, stdio: 'pipe' });
        }
        fs.writeFileSync(
            path.join(directory, 'shaders.mjs'),
            `import {shaders} from '@xort/cga/shaders';if(Object.keys(shaders.noise).length!==12)throw Error('shaders');`,
        );
        cp.execFileSync(process.execPath, ['shaders.mjs'], { cwd: directory, stdio: 'pipe' });
        console.log(
            JSON.stringify({
                version: metadata.version,
                latest: full['dist-tags'].latest,
                publisher: metadata._npmUser?.name,
                gitHead: metadata.gitHead,
                shasum: metadata.dist.shasum,
                runtimeDependencies: 0,
                bilingualReadme: true,
                defaultReadme: { filename: full.readmeFilename, english: true },
                install:
                    'official registry zero-dependency install, ESM/CJS, native Decimal and antipodal geodesic, polygon kernels, frustum, domains and shaders passed',
            }),
        );
    } finally {
        if (
            path.dirname(directory) !== path.resolve(os.tmpdir()) ||
            !path.basename(directory).startsWith('cga-registry-')
        )
            throw new Error('Unsafe temporary path');
        fs.rmSync(directory, { recursive: true, force: true });
    }
})().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
