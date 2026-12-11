import type { SvgDocument } from '../model/SvgDocument.js';

export type TreeDocument = Pick<SvgDocument, 'width' | 'height' | 'children' | 'has' | 'shape' | 'parentOf' | 'positionOf'>;

export interface TreeLine {
  /** Undefined for the canvas line. */
  readonly id: string | undefined;
  readonly shapeKind: string | undefined;
  /** The same read view is shared by all lines of a single render. */
  readonly current: TreeDocument;
  readonly saved: TreeDocument | undefined;
}

export interface TreeDecorator {
  readonly name: string;
  suffix(line: TreeLine): string | undefined;
}
