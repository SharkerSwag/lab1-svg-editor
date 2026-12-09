import type { Shape } from '../model/Shape.js';

export type AttributeTarget = Pick<Shape, 'id' | 'kind' | 'tag'>;

export interface AttributeEdit {
  /** Returns a detached shape from the candidate document. */
  shape(id: string): Shape;
  /** Apply a regular shape attribute to the candidate without redispatch. */
  set(id: string, attribute: string, value: string): void;
}

export interface AttributeFeedback {
  readonly message: string;
  readonly undoMessage?: string;
}

export interface AttributeHandler {
  readonly name: string;
  handles(target: AttributeTarget, attribute: string): boolean;
  apply(edit: AttributeEdit, target: AttributeTarget, attribute: string, value: string): AttributeFeedback;
}
