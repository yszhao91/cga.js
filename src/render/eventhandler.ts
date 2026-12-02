export type EventListener<T = unknown> = (data: T) => void;
export class EventHandler<Events extends object = Record<string, unknown>> {
    private listeners = new Map<keyof Events, Set<EventListener<any>>>();
    on<K extends keyof Events>(type: K, listener: EventListener<Events[K]>) {
        let set = this.listeners.get(type);
        if (!set) this.listeners.set(type, (set = new Set()));
        set.add(listener);
        return () => this.off(type, listener);
    }
    off<K extends keyof Events>(type: K, listener: EventListener<Events[K]>) {
        const set = this.listeners.get(type);
        set?.delete(listener);
        if (!set?.size) this.listeners.delete(type);
        return this;
    }
    once<K extends keyof Events>(type: K, listener: EventListener<Events[K]>) {
        const off = this.on(type, (data) => {
            off();
            listener(data);
        });
        return off;
    }
    fire<K extends keyof Events>(type: K, data: Events[K]) {
        for (const listener of [...(this.listeners.get(type) ?? [])]) listener(data);
        return this;
    }
    removeAllListeners() {
        this.listeners.clear();
    }
}
