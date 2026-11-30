import { SingleFlight } from "./single-flight";

// Warm-process microcache for explicitly public, non-personalized responses.
// A miss always reads authoritative data. Expired entries are never served,
// and failed loads are never cached. Capacity is bounded under arbitrary keys.
export class PublicReadCache<T> {
  private readonly values = new Map<string, { value: T; expires: number }>();
  private readonly flights: SingleFlight<T>;
  constructor(private readonly maxKeys: number, private readonly ttlMs: number,
    private readonly clock: () => number = Date.now) {
    this.flights = new SingleFlight<T>(maxKeys);
  }
  get(key: string, load: () => Promise<T>): Promise<T> {
    const now = this.clock();
    const cached = this.values.get(key);
    if (cached && cached.expires > now) return Promise.resolve(cached.value);
    if (cached) this.values.delete(key);
    return this.flights.run(key, async () => {
      // Count load time toward freshness, rather than refreshing an old snapshot.
      const started = this.clock();
      const value = await load();
      const expires = started + this.ttlMs;
      if (expires > this.clock()) {
        if (this.values.size >= this.maxKeys && !this.values.has(key)) {
          const oldest = this.values.keys().next();
          if (!oldest.done) this.values.delete(oldest.value);
        }
        this.values.set(key, { value, expires });
      }
      return value;
    });
  }
}
