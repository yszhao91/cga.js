import { GLView, BreathLight, DiamondShader } from '../src/three';
import { shaders } from '../src/shader/index';
import {
    Mesh,
    SphereGeometry,
    ShaderMaterial,
    UniformsUtils,
    BoxGeometry,
    MeshNormalMaterial,
} from 'three';
const status: { done: boolean; errors: string[]; compiled: number; pixel: number[] } = {
    done: false,
    errors: [],
    compiled: 0,
    pixel: [],
};
(globalThis as any).__cgaValidation = status;
const result = document.querySelector('#result')!;
try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL is unavailable');
    const compile = (kind: number, source: string) => {
        const shader = gl.createShader(kind)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
            throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader compile failed');
        return shader;
    };
    const header =
        'precision highp float; precision highp int; uniform float u_time; uniform vec2 u_resolution; uniform vec2 u_mouse;\n';
    for (const [name, source] of Object.entries({
        cga: shaders.cga,
        common: shaders.common,
        combined: shaders.common + '\n' + shaders.cga,
        ...shaders.noise,
    })) {
        try {
            const shader = compile(
                gl.FRAGMENT_SHADER,
                header + source + '\nvoid main(){gl_FragColor=vec4(1.0);}',
            );
            gl.deleteShader(shader);
            status.compiled++;
        } catch (error) {
            status.errors.push(`${name}: ${String(error)}`);
        }
    }
    const vertex = compile(
            gl.VERTEX_SHADER,
            'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}',
        ),
        fragment = compile(
            gl.FRAGMENT_SHADER,
            header +
                shaders.common +
                '\nvoid main(){int endpoint;float d=dssps(vec3(1.0,2.0,0.0),vec3(0.0),vec3(4.0,0.0,0.0),endpoint);gl_FragColor=vec4(d/4.0,0.0,float(endpoint)/2.0,1.0);}',
        ),
        program = gl.createProgram()!;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(program) ?? 'Shader link failed');
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const location = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const pixel = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    status.pixel = Array.from(pixel);
    if (Math.abs(pixel[0] - 128) > 1 || pixel[2] !== 255)
        throw new Error(`GPU distance mismatch: ${pixel}`);
    gl.deleteBuffer(buffer);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.deleteProgram(program);
    const view = new GLView({ container: document.querySelector('#view') as HTMLElement });
    view.renderer.debug.onShaderError = (_gl, _program, _vertex, _fragment) =>
        status.errors.push('Three.js material shader failed to compile');
    const light = new BreathLight(),
        sphere = new SphereGeometry(1, 24, 16),
        material = new ShaderMaterial({
            ...DiamondShader,
            uniforms: UniformsUtils.clone(DiamondShader.uniforms),
        }),
        diamond = new Mesh(sphere, material),
        boxGeometry = new BoxGeometry(),
        normalMaterial = new MeshNormalMaterial();
    view.add(light, diamond, new Mesh(boxGeometry, normalMaterial));
    view.camera.position.set(4, 3, 6);
    view._controls.target.set(0, 0, 0);
    view.render();
    view.enablePostProcessing = true;
    view.render();
    view.run();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    view.stop();
    light.update(1000);
    view.dispose();
    view.dispose();
    light.dispose();
    sphere.dispose();
    material.dispose();
    boxGeometry.dispose();
    normalMaterial.dispose();
    if (document.querySelectorAll('#view canvas').length)
        throw new Error('Viewer canvas leaked after disposal');
} catch (error) {
    status.errors.push(String(error));
}
status.done = true;
result.textContent = JSON.stringify(status, null, 2);
