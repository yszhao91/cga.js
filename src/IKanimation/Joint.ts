import { Vec3 } from '../math/Vec3';
import { Quat } from '../math/Quat';

export class Joint {
    position: Vec3;
    rotation = new Quat();
    constructor(position = new Vec3()) {
        this.position = position.clone();
    }
}
