import * as cga from '../../../../src/index';
import * as THREE from 'three';
import * as adapters from '../../../../src/three';
import { shaders } from '../../../../src/shader/index';
import type { DemoDefinition, Parameters } from './model';
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
export function releaseUnusedState(state: Record<string, unknown>) {
    for (const value of Object.values(state))
        if (value instanceof THREE.Object3D)
            value.traverse((node) => {
                const mesh = node as THREE.Mesh;
                mesh.geometry?.dispose();
                for (const material of mesh.material
                    ? Array.isArray(mesh.material)
                        ? mesh.material
                        : [mesh.material]
                    : []) {
                    if (material instanceof THREE.ShaderMaterial)
                        for (const uniform of Object.values(material.uniforms))
                            if (uniform.value instanceof THREE.Texture) uniform.value.dispose();
                    (material as THREE.MeshBasicMaterial).map?.dispose();
                    material.dispose();
                }
            });
}
export async function execute(definition: DemoDefinition, parameters: Parameters) {
    const names = ['result', ...(definition.expose ?? [])];
    return new AsyncFunction(
        'cga',
        'THREE',
        'adapters',
        'shaders',
        `"use strict";\n${definition.code(parameters)}\nreturn {${names.join(',')}};`,
    )(cga, THREE, adapters, shaders);
}
export function exampleCode(definition: DemoDefinition, parameters: Parameters) {
    return `import * as cga from '@xort/cga';\n${definition.three ? "import * as THREE from 'three';\nimport * as adapters from '@xort/cga/three';\n" : ''}${definition.shader ? "import {shaders} from '@xort/cga/shaders';\n" : ''}\n${definition.code(parameters)}\nconsole.log(result);`;
}
