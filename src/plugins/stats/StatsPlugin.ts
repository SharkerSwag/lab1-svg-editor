import type { Plugin } from '../../extensions/Plugin.js';
import type { PluginContext } from '../../extensions/PluginContext.js';
import { StatsCommand } from './StatsCommand.js';

export class StatsPlugin implements Plugin {
  activate(context: PluginContext): void {
    context.registerCommand(new StatsCommand(context.documents));
  }
}
