import type { Plugin } from '../../extensions/Plugin.js';
import type { PluginContext } from '../../extensions/PluginContext.js';
import { DirCommand } from './DirCommand.js';
import { NodeDirectoryAccess } from './NodeDirectoryAccess.js';

export class DirPlugin implements Plugin {
  activate(context: PluginContext): void {
    context.registerCommand(new DirCommand(new NodeDirectoryAccess()));
  }
}
