import { Quat } from '../math/Quat';
import { Vec3 } from '../math/Vec3';
import { Bone } from './Bone';
import { Skeleton } from './skeleton';
import type { ISolver, SolveOptions, SolveResult } from './isolver';
import { HingeConstraint } from './constaint/hinge';
import { SliderConstraint } from './constaint/slider';
import type { TypedConstraint } from './constaint/constraint';

export class CCDSolver implements ISolver {
    target = new Vec3();
    constructor(target = new Vec3()) {
        this.updateTarget(target);
    }
    updateTarget(target: Vec3) {
        if (![target.x, target.y, target.z].every(Number.isFinite))
            throw new RangeError('Target must be finite');
        this.target.copy(target);
        return this;
    }
    projectPlane(v: Vec3, normal: Vec3) {
        return v.clone().projectOnPlaneNormal(normal);
    }
    calcAngle(a: Vec3, b: Vec3, axis: Vec3) {
        const x = a.clone().normalize(),
            y = b.clone().normalize();
        return Math.atan2(x.clone().cross(y).dot(axis), Math.max(-1, Math.min(1, x.dot(y))));
    }
    solveTranslate(target: Vec3, zeroPos: Vec3, effector: Vec3) {
        return zeroPos.clone().add(target).sub(effector);
    }
    solveRotation(
        target: Vec3,
        origin: Vec3,
        effector: Vec3,
        constraints: TypedConstraint[] = [],
        bone = new Bone(),
    ) {
        const a = effector.clone().sub(origin),
            b = target.clone().sub(origin);
        if (a.lengthSq() === 0 || b.lengthSq() === 0) return new Quat();
        const hinge = constraints.find((c) => c instanceof HingeConstraint) as
            HingeConstraint | undefined;
        if (hinge) {
            const axis = hinge.worldAxis(bone);
            a.projectOnPlaneNormal(axis);
            b.projectOnPlaneNormal(axis);
            if (a.lengthSq() < 1e-24 || b.lengthSq() < 1e-24) return new Quat();
            return new Quat().setFromAxisAngle(axis, hinge.clampDelta(this.calcAngle(a, b, axis)));
        }
        return new Quat().setFromUnitVecs(a.normalize(), b.normalize());
    }
    solveIK(skeleton: Skeleton, target = this.target, options: SolveOptions = {}): SolveResult {
        this.updateTarget(target);
        const max = options.iterations ?? 100,
            tolerance = options.tolerance ?? 1e-5;
        if (!Number.isSafeInteger(max) || max < 0 || !Number.isFinite(tolerance) || tolerance < 0)
            throw new RangeError('Invalid solver options');
        const bones = skeleton.chain;
        if (!bones.length) throw new RangeError('An IK chain needs at least one bone');
        const points = [bones[0].start.position, ...bones.map((b) => b.end.position)];
        if (points.some((p) => ![p.x, p.y, p.z].every(Number.isFinite)))
            throw new RangeError('Joints must be finite');
        if (bones.some((b) => b.constraints.length > 1))
            throw new RangeError(
                'Use one hinge or slider per joint; model combined degrees of freedom as separate joints',
            );
        let iterations = 0;
        const end = points[points.length - 1];
        for (; iterations < max && end.distanceTo(this.target) > tolerance; iterations++) {
            const previousDistance = end.distanceTo(this.target);
            for (let i = bones.length - 1; i >= 0; i--) {
                const bone = bones[i],
                    origin = points[i];
                const slider = bone.constraints.find((c) => c instanceof SliderConstraint) as
                    SliderConstraint | undefined;
                if (slider) {
                    const axis = slider.worldAxis(bone),
                        delta = axis.multiplyScalar(
                            slider.clampDelta(this.target.clone().sub(end).dot(axis)),
                        );
                    for (let j = i + 1; j < points.length; j++) points[j].add(delta);
                } else {
                    const q = this.solveRotation(this.target, origin, end, bone.constraints, bone);
                    for (let j = i + 1; j < points.length; j++)
                        points[j].sub(origin).applyQuat(q).add(origin);
                    for (let j = i; j < bones.length; j++)
                        bones[j].rotation.premultiply(q).normalize();
                }
                if (end.distanceTo(this.target) <= tolerance) break;
            }
            // CCD has no gradient on a perfectly straight chain aimed through a nearer target.
            if (
                iterations + 1 < max &&
                previousDistance - end.distanceTo(this.target) <
                    1e-12 * Math.max(1, previousDistance) &&
                end.distanceTo(this.target) > tolerance &&
                points[0].distanceTo(this.target) <
                    bones.reduce((sum, b) => sum + b.length, 0) - tolerance
            ) {
                for (let i = bones.length - 1; i > 0; i--) {
                    const bone = bones[i];
                    if (bone.constraints[0] instanceof SliderConstraint) continue;
                    const hinge = bone.constraints[0] as HingeConstraint | undefined,
                        direction = end.clone().sub(points[i]);
                    if (!direction.lengthSq()) continue;
                    const axis = hinge
                        ? hinge.worldAxis(bone)
                        : direction
                              .clone()
                              .normalize()
                              .cross(
                                  Math.abs(direction.z / direction.length()) < 0.9
                                      ? Vec3.UnitZ
                                      : Vec3.UnitY,
                              )
                              .normalize();
                    let angle = hinge ? hinge.clampDelta(0.15) : 0.15;
                    if (!angle && hinge) angle = hinge.clampDelta(-0.15);
                    if (!angle) continue;
                    const q = new Quat().setFromAxisAngle(axis, angle);
                    for (let j = i + 1; j < points.length; j++)
                        points[j].sub(points[i]).applyQuat(q).add(points[i]);
                    for (let j = i; j < bones.length; j++)
                        bones[j].rotation.premultiply(q).normalize();
                    break;
                }
            }
        }
        bones.forEach((b) => {
            b.start.rotation.copy(b.rotation);
            b.updateMatrix();
        });
        const distance = end.distanceTo(this.target);
        return { converged: distance <= tolerance, iterations, distance };
    }
    solve(bones: Skeleton | readonly Bone[], target = this.target, options: SolveOptions = {}) {
        return this.solveIK(
            bones instanceof Skeleton ? bones : new Skeleton(bones),
            target,
            options,
        );
    }
}
