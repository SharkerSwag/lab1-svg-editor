import type { AttributeHandler } from '../commands/AttributeHandler.js';
import type { Command } from '../commands/Command.js';
import type { TreeDecorator } from '../commands/TreeDecorator.js';
import type { DocumentView } from '../model/DocumentView.js';
import type { ShapeProvider } from '../model/ShapeProvider.js';

export interface PluginContext {
  readonly documents: DocumentView;
  registerShape(provider: ShapeProvider): void;
  registerCommand(command: Command): void;
  registerDecorator(decorator: TreeDecorator): void;
  registerAttribute(handler: AttributeHandler): void;
}
