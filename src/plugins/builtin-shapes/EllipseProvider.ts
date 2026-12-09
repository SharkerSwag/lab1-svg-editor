import { Ellipse } from '../../model/Ellipse.js';
import type { ShapeInput } from '../../model/ShapeInput.js';
import type { ShapeProvider } from '../../model/ShapeProvider.js';

export class EllipseProvider implements ShapeProvider {
  readonly name = 'ellipse';
  readonly syntax = 'ellipse <id> <cx> <cy> <rx> <ry> [fill]';

  create(id: string, input: ShapeInput): Ellipse {
    input.count(4, 5, `create ${this.syntax}`);
    const number = (index: number, name: string): number => input.number(index, name);
    return new Ellipse(id, number(0, 'cx'), number(1, 'cy'), number(2, 'rx'), number(3, 'ry'), input.optional(4, 'fill'));
  }
}
