import { defaults, type DemoDefinition, type Parameters } from './model';
import { legacyOptionValues } from '../translations';
export function demoHash(id: string, parameters: Parameters) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(parameters)) query.set(key, String(value));
    return '#' + id + (query.size ? '?' + query.toString() : '');
}
export function readDemoState(hash: string, definitions: readonly DemoDefinition[]) {
    const [encodedId, query = ''] = hash.replace(/^#/, '').split('?');
    let id;
    try {
        id = decodeURIComponent(encodedId);
    } catch {
        return undefined;
    }
    const definition = definitions.find((d) => d.id === id);
    if (!definition) return undefined;
    const parameters = defaults(definition),
        input = new URLSearchParams(query);
    let invalid = false;
    for (const control of definition.controls) {
        const raw = input.get(control.key);
        if (raw === null) continue;
        if (control.options) {
            const value = control.options.some((option) => option.value === raw)
                ? raw
                : legacyOptionValues[raw];
            if (control.options.some((option) => option.value === value))
                parameters[control.key] = value;
            else invalid = true;
        } else {
            const value = Number(raw);
            if (
                raw.trim() === '' ||
                !Number.isFinite(value) ||
                value < control.min! ||
                value > control.max!
            ) {
                invalid = true;
                continue;
            }
            const steps = (value - control.min!) / (control.step ?? 0.1);
            if (Math.abs(steps - Math.round(steps)) > 1e-6) {
                invalid = true;
                continue;
            }
            parameters[control.key] = value;
        }
    }
    return { definition, parameters, invalid };
}
