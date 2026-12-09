import { RectProvider } from '../plugins/builtin-shapes/RectProvider.js';
import { CircleProvider } from '../plugins/builtin-shapes/CircleProvider.js';
import { EllipseProvider } from '../plugins/builtin-shapes/EllipseProvider.js';
import { LineProvider } from '../plugins/builtin-shapes/LineProvider.js';
import { TextProvider } from '../plugins/builtin-shapes/TextProvider.js';
import { GroupProvider } from '../plugins/builtin-shapes/GroupProvider.js';
import { ShapeFactory } from '../model/ShapeFactory.js';
import type { NamedRegistry } from '../model/NamedRegistry.js';
import type { ShapeProvider } from '../model/ShapeProvider.js';

export class BuiltinShapes {
  static createFactory(registry?: NamedRegistry<ShapeProvider>): ShapeFactory {
    return new ShapeFactory([
      new RectProvider(),
      new CircleProvider(),
      new EllipseProvider(),
      new LineProvider(),
      new TextProvider(),
      new GroupProvider(),
    ], registry);
  }
}
