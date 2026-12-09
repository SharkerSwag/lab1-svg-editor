import type { Plugin } from '../../extensions/Plugin.js';
import type { PluginContext } from '../../extensions/PluginContext.js';
import { BoxAttributes } from './BoxAttributes.js';
import { BoxProvider } from './BoxProvider.js';
import { BoxTypeLabel } from './BoxTypeLabel.js';

export class BoxPlugin implements Plugin {
  activate(context: PluginContext): void {
    context.registerShape(new BoxProvider());
    context.registerAttribute(new BoxAttributes());
    context.registerDecorator(new BoxTypeLabel());
  }
}
