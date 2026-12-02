export type V = [number, number, number];
export interface Drawing {
    kind: 'points' | 'line' | 'mesh' | 'sphere' | 'arrow' | 'shader' | 'image' | 'object';
    object?: any;
    points?: V[];
    indices?: number[];
    center?: V;
    radius?: number;
    color?: string;
    opacity?: number;
    label?: string;
    closed?: boolean;
    size?: number;
    fragment?: string;
    uniforms?: Record<string, number>;
    image?: string;
}
export interface DemoScene {
    drawings: Drawing[];
    planar?: boolean;
}
export interface Control {
    key: string;
    label: string;
    value: number | string;
    min?: number;
    max?: number;
    step?: number;
    options?: Array<{ label: string; value: string }>;
}
export type Parameters = Record<string, number | string>;
export interface DemoDefinition {
    id: string;
    title: string;
    category: string;
    description: string;
    apis: string[];
    controls: Control[];
    /** This exact code is executed and also displayed to the reader. */
    code: (parameters: Parameters) => string;
    expose?: string[];
    scene: (state: any, parameters: Parameters) => DemoScene;
    metrics?: (state: any) => Record<string, unknown>;
    three?: boolean;
    shader?: boolean;
    browserOnly?: boolean;
    /** A deliberate invariant, e.g. a normalized view; parameters must still change the result. */
    visualInvariant?: string;
    /** Reframe when the geometry type changes, while preserving the view during numeric edits. */
    frameKey?: (parameters: Parameters) => string;
}
export const colors = {
    a: '#6366f1',
    b: '#ef8b36',
    result: '#06b6a2',
    muted: '#94a3b8',
    danger: '#e85d75',
};
export const n = (p: Parameters, key: string) => Number(p[key]);
export const numeric = (
    key: string,
    label: string,
    value: number,
    min: number,
    max: number,
    step = 0.1,
): Control => ({ key, label, value, min, max, step });
export const select = (key: string, label: string, value: string, values: string[]): Control => ({
    key,
    label,
    value,
    options: values.map((value) => ({ value, label: value })),
});
export const defaults = (definition: DemoDefinition): Parameters =>
    Object.fromEntries(definition.controls.map((control) => [control.key, control.value]));
export function serializable(value: unknown): unknown {
    const seen = new WeakSet<object>();
    return JSON.parse(
        JSON.stringify(value, (_key, v) => {
            if (typeof v === 'number')
                return Number.isFinite(v) ? Number(v.toPrecision(10)) : String(v);
            if (typeof v === 'bigint') return v.toString();
            if (v instanceof Map) return Object.fromEntries(v);
            if (ArrayBuffer.isView(v)) return Array.from(v as unknown as ArrayLike<number>);
            if (v && typeof v === 'object') {
                if (seen.has(v)) return '[shared reference]';
                seen.add(v);
            }
            return v;
        }) ?? 'null',
    );
}
