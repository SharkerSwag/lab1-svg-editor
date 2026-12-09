import type { Command } from './Command.js';
import { CommandArguments } from './CommandArguments.js';
import type { CommandContext } from './CommandContext.js';
import { TreeRenderer } from './TreeRenderer.js';

export class TreeCommand implements Command {
  readonly name = 'tree';
  readonly syntax = 'tree [id]';
  constructor(private readonly context: CommandContext, private readonly renderer = new TreeRenderer()) {}

  execute(parameters: readonly string[]): string {
    const document = this.context.document;
    CommandArguments.count(parameters, 0, 1, this.syntax);
    return this.renderer.render(document, parameters[0], this.context.savedDocument);
  }
}
