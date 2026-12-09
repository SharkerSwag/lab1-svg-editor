import { Line } from '../../model/Line.js';
import type { ShapeInput } from '../../model/ShapeInput.js';
import type { ShapeProvider } from '../../model/ShapeProvider.js';

export class LineProvider implements ShapeProvider {
  readonly name = 'line';
  readonly syntax = 'line <id> <x1> <y1> <x2> <y2> [stroke]';

  create(id: string, input: ShapeInput): Line {
    input.count(4, 5, `create ${this.syntax}`);
    const number = (index: number, name: string): number => input.number(index, name);
    return new Line(id, number(0, 'x1'), number(1, 'y1'), number(2, 'x2'), number(3, 'y2'), input.optional(4, 'stroke'));
  }
}
