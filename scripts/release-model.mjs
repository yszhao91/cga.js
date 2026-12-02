import fs from 'node:fs';
import path from 'node:path';

export function nextVersion(version) {
    if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))
        throw new RangeError('Expected a canonical x.y.z version');
    let [major, minor, patch] = version.split('.').map(Number);
    if (![major, minor, patch].every(Number.isSafeInteger) || minor > 99 || patch > 99)
        throw new RangeError('Minor and patch must be between 0 and 99');
    patch++;
    if (patch === 100) {
        patch = 0;
        minor++;
    }
    if (minor === 100) {
        minor = 0;
        major++;
    }
    if (!Number.isSafeInteger(major)) throw new RangeError('Version overflow');
    return `${major}.${minor}.${patch}`;
}

export function releaseErrors(root, complete = false) {
    const read = (name) => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
    const plan = read('.release/plan.json'),
        pkg = read('package.json'),
        lock = read('package-lock.json');
    const errors = [];
    if (plan.version !== nextVersion(plan.previousVersion))
        errors.push('计划版本不符合每次 +1、满 100 进位的规则');
    if (
        pkg.version !== plan.version ||
        lock.version !== plan.version ||
        lock.packages?.['']?.version !== plan.version
    )
        errors.push('package.json / lockfile / 计划版本不一致');
    for (const file of [
        'readme.md',
        'CHANGELOG.md',
        'docs/release-status.md',
        'docs/guide/gaps.md',
        'docs/guide/releasing.md',
        `docs/guide/migration-${plan.version}.md`,
    ]) {
        if (
            !fs.existsSync(path.join(root, file)) ||
            !fs.readFileSync(path.join(root, file), 'utf8').includes(plan.version)
        )
            errors.push(`${file} 未同步计划版本`);
    }
    const ids = plan.gaps.map((gap) => gap.id);
    if (!ids.length) errors.push('缺口清单不得为空');
    if (new Set(ids).size !== ids.length) errors.push('缺口编号重复');
    if (plan.gaps.some((gap) => !['open', 'in_progress', 'done'].includes(gap.status)))
        errors.push('缺口状态无效');
    if (complete && (plan.status !== 'ready' || plan.gaps.some((gap) => gap.status !== 'done')))
        errors.push('尚有缺口或计划未就绪，禁止提交推送与发布');
    if (complete)
        for (const gap of plan.gaps) {
            if (!Array.isArray(gap.evidence) || !gap.evidence.length)
                errors.push(`${gap.id} 缺少验收证据`);
            else
                for (const file of gap.evidence) {
                    const target = path.resolve(root, file);
                    if (!target.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(target))
                        errors.push(`${gap.id} 的验收证据不存在: ${file}`);
                }
        }
    return errors;
}
