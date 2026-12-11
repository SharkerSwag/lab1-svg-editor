import { NamedRegistry } from '../model/NamedRegistry.js';
import type { Shape } from '../model/Shape.js';
import type { SvgDocument } from '../model/SvgDocument.js';
import type { TreeDecorator, TreeDocument, TreeLine } from './TreeDecorator.js';

export class TreeRenderer {
  constructor(private readonly decorators = new NamedRegistry<TreeDecorator>('decorators')) {}

  render(document: SvgDocument, id?: string, saved?: SvgDocument): string {
    const shape = id === undefined ? undefined : document.shape(id);
    const title = shape?.summary ?? `svg (${document.width}x${document.height})`;
    const children = shape === undefined ? document.children : shape.children;
    const context = { id, shapeKind: shape?.kind, current: this.view(document), saved: saved === undefined ? undefined : this.view(saved) };
    const lines = [title + this.suffix(context)];
    this.appendChildren(children, '', lines, context);
    return lines.join('\n');
  }

  private appendChildren(children: readonly Shape[], prefix: string, lines: string[], context: TreeLine): void {
    children.forEach((child, index) => {
      const last = index === children.length - 1;
      lines.push(`${prefix}${last ? '└── ' : '├── '}${child.summary}${this.suffix({ ...context, id: child.id, shapeKind: child.kind })}`);
      this.appendChildren(child.children, `${prefix}${last ? '    ' : '│   '}`, lines, context);
    });
  }

  private suffix(line: TreeLine): string {
    const labels: string[] = [];
    for (const decorator of this.decorators.values) {
      const suffix = decorator.suffix(line);
      if (suffix === undefined) { continue; }
      if (suffix.trim() === '' || /[\r\n]/u.test(suffix)) {
        throw new Error(`invalid tree suffix: ${decorator.name}`);
      }
      labels.push(suffix.trim());
    }
    return labels.length === 0 ? '' : ` ${labels.join(' ')}`;
  }

  private view(document: SvgDocument): TreeDocument {
    return Object.freeze({
      get width() { return document.width; },
      get height() { return document.height; },
      get children() { return document.children; },
      has: (id: string) => document.has(id),
      shape: (id: string) => document.shape(id),
      parentOf: (id: string) => document.parentOf(id),
      positionOf: (id: string) => document.positionOf(id),
    });
  }
}
