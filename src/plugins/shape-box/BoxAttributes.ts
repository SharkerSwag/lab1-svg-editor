import type { AttributeEdit, AttributeFeedback, AttributeHandler, AttributeTarget } from '../../commands/AttributeHandler.js';
import { Box } from './Box.js';

export class BoxAttributes implements AttributeHandler {
  readonly name = 'box-attributes';

  handles(target: AttributeTarget, attribute: string): boolean {
    return target.kind === 'box' && (attribute === 'fill' || attribute === 'label');
  }

  apply(edit: AttributeEdit, target: AttributeTarget, attribute: string, value: string): AttributeFeedback {
    const box = edit.shape(target.id);
    if (!(box instanceof Box)) { throw new Error(`invalid box: ${target.id}`); }
    if (attribute === 'fill') {
      edit.set(box.rectId, 'fill', value);
      return { message: `${box.label} fill propagated to ${box.rectId}` };
    }
    const previous = edit.shape(box.labelId).text;
    edit.set(box.labelId, 'text', value);
    return {
      message: `${box.label} label updated: ${JSON.stringify(value)}`,
      undoMessage: `${box.label} label restored: ${JSON.stringify(previous)}`,
    };
  }
}
