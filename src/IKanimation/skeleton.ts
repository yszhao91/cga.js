import { Bone } from './Bone';
import { Joint } from './Joint';
import type { Vec3 } from '../math/Vec3';

/** One connected chain; distinct branches use distinct Skeleton instances. */
export class Skeleton {
    bones: Bone[][];
    constructor(chain: readonly Bone[] = []) {
        this.bones = [Array.from(chain)];
        for (let i = 1; i < chain.length; i++) {
            if (chain[i - 1].end.position.distanceTo(chain[i].start.position) > 1e-10)
                throw new RangeError('Bones must form a connected chain');
            chain[i].start = chain[i - 1].end;
        }
    }
    static fromPoints(points: readonly Vec3[]) {
        const joints = points.map((p) => new Joint(p));
        return new Skeleton(joints.slice(1).map((end, i) => new Bone(joints[i], end)));
    }
    get chain() {
        return this.bones.flat();
    }
    get rootBone() {
        return this.chain[0];
    }
    get boneNum() {
        return this.chain.length;
    }
    get effector() {
        return this.chain.at(-1)?.end.position;
    }
}
