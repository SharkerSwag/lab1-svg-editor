import { Text } from '../../model/Text.js';
import type { ShapeInput } from '../../model/ShapeInput.js';
import type { ShapeProvider } from '../../model/ShapeProvider.js';

export class TextProvider implements ShapeProvider {
  readonly name = 'text';
  readonly syntax = 'text <id> <x> <y> "content"';

  create(id: string, input: ShapeInput): Text {
    input.count(3, 3, `create ${this.syntax}`);
    const number = (index: number, name: string): number => input.number(index, name);
    return new Text(id, number(0, 'x'), number(1, 'y'), input.content(2));
  }
}
