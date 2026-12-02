import { GLView } from './glview';
import { BreathLight } from './effect/breath-light';
/** Optional legacy demo entry, without import-time DOM or animation side effects. */
export function createDemo(container: HTMLElement) {
    const view = new GLView({ container });
    const light = new BreathLight();
    view.add(light);
    view.addUpdates((time) => light.update(time));
    return {
        view,
        start: () => view.run(),
        dispose: () => {
            view.dispose();
            light.dispose();
        },
    };
}
