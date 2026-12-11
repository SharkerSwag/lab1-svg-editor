import { Shape } from './Shape.js';

export class Group extends Shape {
  readonly tag = 'g';
  private readonly items: Shape[] = [];
  private readonly childIds = new Set<string>();

  constructor(id: string) { super(id); }

  override get children(): readonly Shape[] { return [...this.items]; }
  get geometry(): ReadonlyMap<string, number> { return new Map(); }
  get geometrySummary(): string { return ''; }
  override get isContainer(): boolean { return true; }
  get canUngroup(): boolean { return true; }
  override asGroup(): Group { return this; }

  insert(shape: Shape, index = this.items.length): void {
    if (!Number.isInteger(index) || index < 0 || index > this.items.length) {
      throw new Error('invalid child position');
    }
    if (shape.contains(this)) {
      throw new Error(`cannot insert a container into its own descendant: ${shape.id}`);
    }
    if (this.childIds.has(shape.id)) {
      throw new Error(`id already exists: ${shape.id}`);
    }
    this.items.splice(index, 0, shape);
    this.childIds.add(shape.id);
  }

  remove(id: string): void {
    const index = this.items.findIndex((child) => child.id === id);
    if (index === -1) { throw new Error(`no such shape: ${id}`); }
    this.items.splice(index, 1);
    this.childIds.delete(id);
  }

  replaceChild(shape: Shape): void {
    const index = this.items.findIndex((child) => child.id === shape.id);
    if (index === -1) { throw new Error(`no such shape: ${shape.id}`); }
    if (shape.contains(this)) {
      throw new Error(`cannot insert a container into its own descendant: ${shape.id}`);
    }
    this.items[index] = shape;
  }

  protected emptyCopy(): Group { return new Group(this.id); }

  clone(): Group {
    const group = this.emptyCopy();
    for (const child of this.items) { group.insert(child.clone()); }
    return this.copyStyles(group);
  }

  protected moveGeometry(dx: number, dy: number): Group {
    const group = this.emptyCopy();
    for (const child of this.items) { group.insert(child.moved(dx, dy)); }
    return group;
  }

  protected scaleGeometry(factor: number): Group {
    const group = this.emptyCopy();
    for (const child of this.items) { group.insert(child.scaled(factor)); }
    return group;
  }
}
