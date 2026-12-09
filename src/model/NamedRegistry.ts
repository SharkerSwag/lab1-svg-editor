export class NamedRegistry<T extends { readonly name: string }> {
  private entries = new Map<string, T>();

  constructor(private readonly category: string) {}

  get values(): readonly T[] { return [...this.entries.values()]; }
  get names(): readonly string[] { return [...this.entries.keys()]; }
  get(name: string): T | undefined { return this.entries.get(name); }

  register(additions: readonly T[]): void {
    this.prepare(additions)();
  }

  /** Validate a batch now and return its publication step. */
  prepare(additions: readonly T[]): () => void {
    const next = new Map(this.entries);
    for (const item of additions) {
      if (next.has(item.name)) { throw new Error(`duplicate registration: ${this.category}/${item.name}`); }
      next.set(item.name, item);
    }
    return () => { this.entries = next; };
  }
}
