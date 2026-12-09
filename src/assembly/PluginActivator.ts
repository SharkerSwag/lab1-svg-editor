import type { AttributeHandler } from '../commands/AttributeHandler.js';
import type { Command } from '../commands/Command.js';
import type { TreeDecorator } from '../commands/TreeDecorator.js';
import type { Plugin } from '../extensions/Plugin.js';
import type { PluginContext } from '../extensions/PluginContext.js';
import type { DocumentView } from '../model/DocumentView.js';
import { NamedRegistry } from '../model/NamedRegistry.js';
import type { ShapeProvider } from '../model/ShapeProvider.js';
import { PluginManifest } from './PluginManifest.js';

export class PluginActivator {
  readonly shapes = new NamedRegistry<ShapeProvider>('shapes');
  readonly commands = new NamedRegistry<Command>('commands');
  readonly decorators = new NamedRegistry<TreeDecorator>('decorators');
  readonly attributes = new NamedRegistry<AttributeHandler>('attributes');

  constructor(private readonly documents: () => DocumentView) {}

  async activate(module: string, implementation: Plugin, rawManifest: unknown, options?: unknown): Promise<void> {
    const { name, declared } = PluginManifest.parse(rawManifest, module);
    const shapes: ShapeProvider[] = [];
    const commands: Command[] = [];
    const decorators: TreeDecorator[] = [];
    const attributes: AttributeHandler[] = [];
    let accepting = true;
    const add = <T>(list: T[], item: T): void => {
      if (!accepting) { throw new Error('plugin activation has ended'); }
      list.push(item);
    };
    const documents = this.documents();
    const context: PluginContext = Object.freeze({
      documents: Object.freeze({
        get currentDocument() { return documents.currentDocument; },
        get associatedPath() { return documents.associatedPath; },
        get hasUnsavedChanges() { return documents.hasUnsavedChanges; },
      }),
      registerShape: (provider: ShapeProvider) => add(shapes, provider),
      registerCommand: (command: Command) => add(commands, command),
      registerDecorator: (decorator: TreeDecorator) => add(decorators, decorator),
      registerAttribute: (handler: AttributeHandler) => add(attributes, handler),
    });
    try {
      await implementation.activate(context, options);
    } catch (error: unknown) {
      throw new Error(`plugin failed to activate: ${name} (${String(error instanceof Error ? error.message : error)})`);
    } finally {
      accepting = false;
    }
    const publish = [
      this.shapes.prepare(shapes), this.commands.prepare(commands),
      this.decorators.prepare(decorators), this.attributes.prepare(attributes),
    ];
    const names = (entries: readonly { readonly name: string }[]) => entries.map((entry) => entry.name).sort();
    const registered = { shapes: names(shapes), commands: names(commands), decorators: names(decorators), attributes: names(attributes) };
    const matches = PluginManifest.categories.every((category) => {
      const expected = declared[category];
      const actual = registered[category];
      return expected.length === actual.length && expected.every((entry, index) => entry === actual[index]);
    });
    if (!matches) {
      const expected = PluginManifest.describe(declared);
      const actual = PluginManifest.describe(registered);
      throw new Error(`plugin manifest mismatch: ${name} (declared: ${expected}, registered: ${actual})`);
    }
    for (const commit of publish) { commit(); }
  }
}
