import type { TreeDecorator, TreeDocument, TreeLine } from '../../commands/TreeDecorator.js';
import type { Shape } from '../../model/Shape.js';

interface Placement {
  readonly parent: string | undefined;
  readonly index: number;
  readonly shape: Shape;
}

export class ModifiedStar implements TreeDecorator {
  readonly name = 'modified-star';
  private readonly comparisons = new WeakMap<TreeDocument, { saved: TreeDocument; ids: ReadonlySet<string | undefined> }>();

  suffix({ id, current, saved }: TreeLine): string | undefined {
    if (saved === undefined) { return '*'; }
    const previous = this.comparisons.get(current);
    if (previous?.saved === saved) { return previous.ids.has(id) ? '*' : undefined; }
    const ids = this.compare(current, saved);
    this.comparisons.set(current, { saved, ids });
    return ids.has(id) ? '*' : undefined;
  }

  private compare(current: TreeDocument, saved: TreeDocument): ReadonlySet<string | undefined> {
    const roots = current.children;
    const savedRoots = saved.children;
    const baseline = new Map<string, Placement>();
    const indexSaved = (children: readonly Shape[], parent?: string): void => {
      children.forEach((shape, index) => {
        baseline.set(shape.id, { parent, index, shape });
        indexSaved(shape.children, shape.id);
      });
    };
    indexSaved(savedRoots);

    const dirty = new Set<string | undefined>();
    const visit = (shape: Shape, index: number, parent?: string): boolean => {
      const before = baseline.get(shape.id);
      const children = shape.children;
      let changed = before === undefined || !shape.hasSameProperties(before.shape)
        || !this.sameOrder(children, before.shape.children);
      children.forEach((child, offset) => {
        if (visit(child, offset, shape.id)) { changed = true; }
      });
      if (changed || before?.parent !== parent || before?.index !== index) { dirty.add(shape.id); }
      return changed;
    };

    let canvasChanged = current.width !== saved.width || current.height !== saved.height || !this.sameOrder(roots, savedRoots);
    roots.forEach((shape, index) => {
      if (visit(shape, index)) { canvasChanged = true; }
    });
    if (canvasChanged) { dirty.add(undefined); }
    return dirty;
  }

  private sameOrder(left: readonly Shape[], right: readonly Shape[]): boolean {
    return left.length === right.length && left.every((shape, index) => shape.id === right[index]?.id);
  }
}
