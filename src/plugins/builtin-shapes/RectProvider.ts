import { Rect } from '../../model/Rect.js';
import type { ShapeInput } from '../../model/ShapeInput.js';
import type { ShapeProvider } from '../../model/ShapeProvider.js';

export class RectProvider implements ShapeProvider {
  readonly name = 'rect';
  readonly syntax = 'rect <id> <x> <y> <w> <h> [fill]';

  create(id: string, input: ShapeInput): Rect {
    input.count(4, 5, `create ${this.syntax}`);
    const number = (index: number, name: string): number => input.number(index, name);
    return new Rect(id, number(0, 'x'), number(1, 'y'), number(2, 'width'), number(3, 'height'), input.optional(4, 'fill'));
  }
}
