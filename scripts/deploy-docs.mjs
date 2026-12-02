import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = process.cwd(),
    output = path.join(root, 'docs/.vitepress/dist');
const manifest = JSON.parse(fs.readFileSync(path.join(output, 'deployment.json'), 'utf8'));
const git = (args, cwd = root) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sha = git(['rev-parse', 'HEAD']);
if (manifest.source !== sha) throw new Error('Docs artifact does not match current source commit');
if (
    !fs.existsSync(path.join(output, 'guide/playground.html')) ||
    !fs.existsSync(path.join(output, '.nojekyll'))
)
    throw new Error('Incomplete docs artifact');
if (manifest.cases < 1 || manifest.geometryCombinations !== 225)
    throw new Error('Missing algorithm coverage');
if (!process.argv.includes('--push')) {
    console.log('Deployment artifact verified; pass --push to update existing gh-pages branch.');
    process.exit(0);
}
const remote = process.env.GITHUB_ACTIONS
    ? 'origin'
    : git(['remote', 'get-url', '--push', 'origin']);
const remoteMaster = git(['ls-remote', remote, 'refs/heads/master']).split(/\s/)[0];
if (remoteMaster !== sha)
    throw new Error('Refusing stale deployment: remote master differs from the artifact');
git(['fetch', remote, 'gh-pages']);
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'cga-pages-'));
const absolute = path.resolve(temporary),
    parent = path.resolve(os.tmpdir());
if (path.dirname(absolute) !== parent || !path.basename(absolute).startsWith('cga-pages-'))
    throw new Error('Unsafe deployment directory');
let attached = false;
try {
    git(['worktree', 'add', '--detach', absolute, 'FETCH_HEAD']);
    attached = true;
    for (const entry of fs.readdirSync(absolute)) {
        if (entry === '.git') continue;
        const target = path.resolve(absolute, entry);
        if (path.dirname(target) !== absolute) throw new Error('Unsafe deployment entry');
        fs.rmSync(target, { recursive: true, force: true });
    }
    fs.cpSync(output, absolute, { recursive: true });
    git(['add', '--all'], absolute);
    if (!git(['diff', '--cached', '--name-only'], absolute)) {
        console.log('Pages already up to date');
        process.exitCode = 0;
    } else {
        git(
            [
                '-c',
                'user.name=yszhao91',
                '-c',
                'user.email=18748498+yszhao91@users.noreply.github.com',
                'commit',
                '-m',
                `docs: deploy ${manifest.version} (${sha.slice(0, 7)})`,
            ],
            absolute,
        );
        git(['push', remote, 'HEAD:gh-pages'], absolute);
        console.log('Published Pages artifact', JSON.stringify(manifest));
    }
} finally {
    if (attached) git(['worktree', 'remove', '--force', absolute]);
    else fs.rmSync(absolute, { recursive: true, force: true });
}
