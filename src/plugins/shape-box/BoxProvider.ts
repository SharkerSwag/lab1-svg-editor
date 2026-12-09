import { Rect } from '../../model/Rect.js';
import type { Shape } from '../../model/Shape.js';
import type { ShapeInput } from '../../model/ShapeInput.js';
import type { ShapeProvider } from '../../model/ShapeProvider.js';
import { Text } from '../../model/Text.js';
import { Box } from './Box.js';

export class BoxProvider implements ShapeProvider {
  readonly name = 'box';
  readonly svgTag = 'g';
  readonly syntax = 'box <id> <x> <y> <w> <h> "<标题>"';

  create(id: string, input: ShapeInput): Box {
    input.count(5, 5, `create ${this.syntax}`);
    const x = input.number(0, 'x');
    const y = input.number(1, 'y');
    const width = input.number(2, 'width');
    const height = input.number(3, 'height');
    return Box.fromParts(id, [
      new Rect(`${id}-rect`, x, y, width, height, '#4a90d9'),
      new Text(`${id}-label`, x + 20, y + height / 2 + 5, input.content(4)),
    ]);
  }

  read(id: string, _input: ShapeInput, children: readonly Shape[]): Box {
    return Box.fromParts(id, children);
  }
}
