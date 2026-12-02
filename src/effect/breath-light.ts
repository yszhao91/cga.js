import { CircleGeometry, Mesh, MeshBasicMaterial, Object3D, type ColorRepresentation } from 'three';
export class BreathLight extends Object3D {
    private geometry = new CircleGeometry(1, 32);
    private rings: Mesh<CircleGeometry, MeshBasicMaterial>[] = [];
    constructor(color: ColorRepresentation = 0x1f9ccf) {
        super();
        this.geometry.rotateX(-Math.PI / 2);
        for (let i = 0; i < 3; i++) {
            const ring = new Mesh(
                this.geometry,
                new MeshBasicMaterial({
                    color,
                    transparent: true,
                    opacity: 1 - i / 3,
                    depthWrite: false,
                }),
            );
            this.rings.push(ring);
            this.add(ring);
        }
        this.update(0);
    }
    update(time: number) {
        this.rings.forEach((ring, i) => {
            const phase = (((time / 2000 + i / 3) % 1) + 1) % 1;
            ring.scale.setScalar(1 + phase * 3);
            ring.material.opacity = 1 - phase;
        });
    }
    dispose() {
        this.geometry.dispose();
        this.rings.forEach((ring) => ring.material.dispose());
        this.clear();
    }
}
