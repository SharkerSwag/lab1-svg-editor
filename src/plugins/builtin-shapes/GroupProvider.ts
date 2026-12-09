import { Group } from '../../model/Group.js';
import type { ShapeInput } from '../../model/ShapeInput.js';
import type { ShapeProvider } from '../../model/ShapeProvider.js';

export class GroupProvider implements ShapeProvider {
  readonly name = 'g';
  readonly syntax = 'g <id>';

  create(id: string, input: ShapeInput): Group {
    input.count(0, 0, `create ${this.syntax}`);
    return new Group(id);
  }
}
