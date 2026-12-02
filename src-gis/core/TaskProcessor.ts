export interface TaskMessage<Result = unknown> {
    id: number;
    result?: Result;
    error?: { name?: string; message?: string; stack?: string } | string;
}
export interface TaskWorker {
    postMessage(message: unknown, transfer: Transferable[]): void;
    addEventListener(type: 'message' | 'error', listener: (event: any) => void): void;
    removeEventListener(type: 'message' | 'error', listener: (event: any) => void): void;
    terminate(): unknown;
}
export type TaskExecutor<Input, Output> = (input: Input) => Output | Promise<Output>;
export class TaskProcessor<Input = unknown, Output = unknown> {
    private nextID = 0;
    private worker?: TaskWorker;
    private destroyed = false;
    private pending = new Map<
        number,
        { resolve: (value: Output) => void; reject: (reason: unknown) => void }
    >();
    constructor(
        private executor: string | URL | TaskExecutor<Input, Output> | TaskWorker,
        private maximumActiveTasks = 5,
        private workerFactory: (url: string | URL) => TaskWorker = (url) =>
            new Worker(url, { type: 'module' }),
    ) {
        if (!Number.isSafeInteger(maximumActiveTasks) || maximumActiveTasks < 1)
            throw new RangeError('Maximum tasks must be a positive integer');
    }
    get activeTasks() {
        return this.pending.size;
    }
    private complete = (event: { data: TaskMessage<Output> }) => {
        const data = event.data,
            task = this.pending.get(data.id);
        if (!task) return;
        this.pending.delete(data.id);
        if (data.error !== undefined) {
            const error = new Error(
                typeof data.error === 'string'
                    ? data.error
                    : (data.error.message ?? 'Worker task failed'),
            );
            if (typeof data.error === 'object') {
                error.name = data.error.name ?? 'Error';
                if (data.error.stack) error.stack = data.error.stack;
            }
            task.reject(error);
        } else task.resolve(data.result as Output);
    };
    private fail = (event: { message?: string }) => {
        const error = new Error(event.message ?? 'Worker failed');
        for (const task of this.pending.values()) task.reject(error);
        this.pending.clear();
        this.detachWorker();
    };
    private detachWorker() {
        if (this.worker) {
            this.worker.removeEventListener('message', this.complete);
            this.worker.removeEventListener('error', this.fail);
            this.worker.terminate();
            this.worker = undefined;
        }
    }
    scheduleTask(
        parameters: Input,
        transferableObjects: Transferable[] = [],
    ): Promise<Output> | undefined {
        if (this.destroyed) return Promise.reject(new Error('TaskProcessor has been destroyed'));
        if (this.pending.size >= this.maximumActiveTasks) return undefined;
        const id = this.nextID++;
        return new Promise<Output>((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            if (typeof this.executor === 'function') {
                Promise.resolve()
                    .then(() => {
                        if (this.destroyed) throw new Error('TaskProcessor has been destroyed');
                        return (this.executor as TaskExecutor<Input, Output>)(parameters);
                    })
                    .then(
                        (result) => this.complete({ data: { id, result } }),
                        (error) => {
                            const task = this.pending.get(id);
                            this.pending.delete(id);
                            task?.reject(error);
                        },
                    );
            } else
                try {
                    if (!this.worker) {
                        this.worker =
                            typeof this.executor === 'string' || this.executor instanceof URL
                                ? this.workerFactory(this.executor)
                                : this.executor;
                        this.worker.addEventListener('message', this.complete);
                        this.worker.addEventListener('error', this.fail);
                    }
                    this.worker.postMessage({ id, parameters }, transferableObjects);
                } catch (error) {
                    this.pending.delete(id);
                    reject(error);
                }
        });
    }
    isDestroyed() {
        return this.destroyed;
    }
    destroy() {
        if (this.destroyed) return;
        this.destroyed = true;
        for (const task of this.pending.values())
            task.reject(new Error('TaskProcessor has been destroyed'));
        this.pending.clear();
        this.detachWorker();
    }
}
