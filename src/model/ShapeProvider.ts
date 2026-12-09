import type { Shape } from './Shape.js';
import type { ShapeInput } from './ShapeInput.js';

/** Shape construction supplied by a registered plugin. */
export interface ShapeProvider {
  readonly name: string;
  readonly syntax: string;
  /** Required when the persisted SVG tag differs from the registered type. */
  readonly svgTag?: string;
  create(id: string, input: ShapeInput): Shape;
  /** Composite types can construct and validate their complete parsed subtree. */
  read?(id: string, input: ShapeInput, children: readonly Shape[]): Shape;
}
