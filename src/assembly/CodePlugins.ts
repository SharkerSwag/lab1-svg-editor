import type { CodePlugin } from './PluginLoader.js';

export class CodePlugins {
  static readonly list: readonly CodePlugin[] = [
    { module: '@svgframe/plugin-stats', load: () => import('../plugins/stats/index.js') },
    { module: '@svgframe/plugin-dir', load: () => import('../plugins/dir/index.js') },
    { module: '@svgframe/plugin-shape-box', load: () => import('../plugins/shape-box/index.js') },
    { module: '@svgframe/plugin-tree-star', load: () => import('../plugins/tree-star/index.js') },
  ];
}
