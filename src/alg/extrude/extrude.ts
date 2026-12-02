import { extrude, type IExtrudeOptionsEx } from '../extrude';
import { BufferGeometry } from '../../render/geometry';
/** Object-oriented facade over the maintained sweep implementation. */
export class Extrude {
    constructor(public options: IExtrudeOptionsEx) {}
    toGeometry() {
        return extrude(this.options);
    }
    toBufferGeometry() {
        return new BufferGeometry().setFromGeometry(this.toGeometry());
    }
}
