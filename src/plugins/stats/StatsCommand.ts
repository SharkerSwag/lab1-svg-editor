import type { Command } from '../../commands/Command.js';
import type { DocumentView } from '../../model/DocumentView.js';
import type { Shape } from '../../model/Shape.js';

export class StatsCommand implements Command {
  readonly name = 'stats';
  readonly syntax = 'stats';

  constructor(private readonly documents: DocumentView) {}

  execute(parameters: readonly string[]): string {
    if (parameters.length !== 0) { throw new Error('usage: stats'); }
    const document = this.documents.currentDocument;
    if (document === undefined) { throw new Error("no document. use 'init' or 'read' first"); }

    const counts = new Map<string, number>();
    let containers = 0;
    let total = 0;
    const walk = (children: readonly Shape[]): void => {
      for (const child of children) {
        if (child.isContainer) {
          containers += 1;
          walk(child.children);
        } else {
          counts.set(child.kind, (counts.get(child.kind) ?? 0) + 1);
          total += 1;
        }
      }
    };
    walk(document.children);
    return [...Array.from(counts, ([type, count]) => `${type}: ${count}`), `(total ${total}, containers ${containers})`].join('  ');
  }
}
