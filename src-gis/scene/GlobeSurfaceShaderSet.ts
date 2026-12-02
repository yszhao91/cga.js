export interface SurfaceShader {
    vertex: string;
    fragment: string;
}
/** GLSL ES 1.00 source; the host renderer owns compilation and GPU resources. */
export class GlobeSurfaceShaderSet {
    baseVertexShaderSource =
        'attribute vec3 position; attribute vec2 uv; uniform mat4 modelViewProjection; varying vec2 vUv; void main(){vUv=uv;gl_Position=modelViewProjection*vec4(position,1.0);}';
    baseFragmentShaderSource = 'precision mediump float; varying vec2 vUv; uniform vec4 baseColor;';
    private cache = new Map<number, SurfaceShader>();
    getShader(textureCount = 0) {
        if (!Number.isInteger(textureCount) || textureCount < 0 || textureCount > 16)
            throw new RangeError('Texture count must be 0 to 16');
        let shader = this.cache.get(textureCount);
        if (!shader) {
            const declarations = Array.from(
                { length: textureCount },
                (_, i) => `uniform sampler2D imagery${i}; uniform float alpha${i};`,
            ).join('\n');
            const blend = Array.from(
                { length: textureCount },
                (_, i) =>
                    `vec4 t${i}=texture2D(imagery${i},vUv); color=mix(color,vec4(t${i}.rgb,1.0),t${i}.a*alpha${i});`,
            ).join('\n');
            shader = {
                vertex: this.baseVertexShaderSource,
                fragment: `${this.baseFragmentShaderSource}\n${declarations}\nvoid main(){vec4 color=baseColor;${blend}gl_FragColor=color;}`,
            };
            this.cache.set(textureCount, shader);
        }
        return shader;
    }
    clear() {
        this.cache.clear();
    }
    destroy() {
        this.clear();
    }
}
