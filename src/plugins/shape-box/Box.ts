import { Group } from '../../model/Group.js';
import type { Shape } from '../../model/Shape.js';

export class Box extends Group {
  private constructor(id: string) { super(id); }

  static fromParts(id: string, children: readonly Shape[]): Box {
    const box = new Box(id);
    for (const child of children) { box.insert(child); }
    if (!children.some((child) => child.id === box.rectId)
      || !children.some((child) => child.id === box.labelId)) {
      throw new Error(`box ${id} requires ${box.rectId} and ${box.labelId}`);
    }
    return box;
  }

  override get kind(): string { return 'box'; }
  override get canUngroup(): boolean { return false; }
  get rectId(): string { return `${this.id}-rect`; }
  get labelId(): string { return `${this.id}-label`; }

  override get creationDetail(): string {
    return `g#${this.id} + rect#${this.rectId} + text#${this.labelId}`;
  }

  override moveUndoMessage(dx: number, dy: number): string {
    return `${this.label} moved back by (${-dx},${-dy})`;
  }

  protected override emptyCopy(): Box { return new Box(this.id); }

  override insert(shape: Shape, index?: number): void {
    this.validatePart(shape);
    super.insert(shape, index);
  }

  override replaceChild(shape: Shape): void {
    this.validatePart(shape);
    super.replaceChild(shape);
  }

  override remove(id: string): void {
    if (id === this.rectId || id === this.labelId) {
      throw new Error(`cannot detach required part of box ${this.id}: ${id}`);
    }
    super.remove(id);
  }

  private validatePart(shape: Shape): void {
    if ((shape.id === this.rectId && shape.kind !== 'rect')
      || (shape.id === this.labelId && shape.kind !== 'text')) {
      throw new Error(`invalid required part of box ${this.id}: ${shape.id}`);
    }
  }
}
