import type { Plugin } from '../../extensions/Plugin.js';
import type { PluginContext } from '../../extensions/PluginContext.js';
import { ModifiedStar } from './ModifiedStar.js';

export class TreeStarPlugin implements Plugin {
  activate(context: PluginContext): void {
    context.registerDecorator(new ModifiedStar());
  }
}
