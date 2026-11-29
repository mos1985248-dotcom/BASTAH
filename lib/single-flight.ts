// Share only concurrent identical reads within one process. No completed-value cache.
export class SingleFlight<T> {
  private readonly pending = new Map<string, Promise<T>>();
  constructor(private readonly maxKeys: number) {}
  run(key: string, load: () => Promise<T>): Promise<T> {
    const existing = this.pending.get(key);
    if (existing) return existing;
    if (this.pending.size >= this.maxKeys) return Promise.resolve().then(load);
    const promise = Promise.resolve().then(load);
    this.pending.set(key, promise);
    const clear = () => {
      if (this.pending.get(key) === promise) this.pending.delete(key);
    };
    void promise.then(clear, clear);
    return promise;
  }
}
