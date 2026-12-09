import { Circle } from '../../model/Circle.js';
import type { ShapeInput } from '../../model/ShapeInput.js';
import type { ShapeProvider } from '../../model/ShapeProvider.js';

export class CircleProvider implements ShapeProvider {
  readonly name = 'circle';
  readonly syntax = 'circle <id> <cx> <cy> <r> [fill]';

  create(id: string, input: ShapeInput): Circle {
    input.count(3, 4, `create ${this.syntax}`);
    const number = (index: number, name: string): number => input.number(index, name);
    return new Circle(id, number(0, 'cx'), number(1, 'cy'), number(2, 'r'), input.optional(3, 'fill'));
  }
}
