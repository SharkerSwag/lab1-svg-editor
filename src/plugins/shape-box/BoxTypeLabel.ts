import type { TreeDecorator, TreeLine } from '../../commands/TreeDecorator.js';

export class BoxTypeLabel implements TreeDecorator {
  readonly name = 'box-type-label';

  suffix(line: TreeLine): string | undefined {
    return line.id !== undefined && line.current.shape(line.id).kind === 'box' ? '(box)' : undefined;
  }
}
