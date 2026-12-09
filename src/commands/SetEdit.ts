import type { SvgDocument } from '../model/SvgDocument.js';
import type { AttributeEdit, AttributeHandler } from './AttributeHandler.js';
import { SnapshotEdit } from './SnapshotEdit.js';

export class SetEdit extends SnapshotEdit {
  private undoMessage: string | undefined;

  constructor(
    document: SvgDocument,
    private readonly id: string,
    private readonly attribute: string,
    private readonly value: string,
    private readonly handlers: readonly AttributeHandler[],
  ) {
    super(document);
  }

  protected apply(document: SvgDocument): string {
    const shape = document.shape(this.id);
    const target = Object.freeze({ id: shape.id, tag: shape.tag, kind: shape.kind });
    const matches = this.handlers.filter((handler) => handler.handles(target, this.attribute));
    if (matches.length > 1) {
      throw new Error(`multiple attribute handlers for ${this.id}/${this.attribute}: ${matches.map((handler) => handler.name).join(', ')}`);
    }
    const handler = matches[0];
    if (handler !== undefined) {
      let active = true;
      const lookup = (id: string) => {
        if (!active) { throw new Error('attribute edit has ended'); }
        return document.shape(id);
      };
      const edit: AttributeEdit = {
        shape: lookup,
        set: (id, attribute, value) => document.replace(id, lookup(id).withAttribute(attribute, value)),
      };
      try {
        const feedback = handler.apply(edit, target, this.attribute, this.value);
        this.undoMessage = feedback.undoMessage;
        return feedback.message;
      } finally {
        active = false;
      }
    }
    document.replace(this.id, shape.withAttribute(this.attribute, this.value));
    return `${shape.label} updated: ${this.attribute}=${JSON.stringify(this.value)}`;
  }

  protected override undoFeedback(message: string): string {
    return this.undoMessage ?? super.undoFeedback(message);
  }
}
