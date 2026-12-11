import type { TreeDecorator, TreeLine } from '../../commands/TreeDecorator.js';

export class BoxTypeLabel implements TreeDecorator {
  readonly name = 'box-type-label';

  suffix(line: TreeLine): string | undefined {
    return line.shapeKind === 'box' ? '(box)' : undefined;
  }
}
