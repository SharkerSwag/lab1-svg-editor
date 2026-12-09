import type { TreeDecorator, TreeLine } from '../../commands/TreeDecorator.js';

export class ModifiedStar implements TreeDecorator {
  readonly name = 'modified-star';

  suffix({ id, current, saved }: TreeLine): string | undefined {
    if (saved === undefined) { return '*'; }
    if (id !== undefined) {
      const dirty = !saved.has(id) || current.parentOf(id) !== saved.parentOf(id)
        || current.positionOf(id) !== saved.positionOf(id) || !current.shape(id).equals(saved.shape(id));
      return dirty ? '*' : undefined;
    }

    const roots = current.children;
    const savedRoots = saved.children;
    const dirty = current.width !== saved.width || current.height !== saved.height
      || roots.length !== savedRoots.length
      || roots.some((root, index) => !root.equals(savedRoots[index]!));
    return dirty ? '*' : undefined;
  }
}
