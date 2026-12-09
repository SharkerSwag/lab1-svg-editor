import type { CodePlugin } from './PluginLoader.js';
import stats, { manifest as statsManifest } from '../plugins/stats/index.js';
import dir, { manifest as dirManifest } from '../plugins/dir/index.js';

export class CodePlugins {
  static readonly list: readonly CodePlugin[] = [
    { module: statsManifest.name, implementation: stats, manifest: statsManifest },
    { module: dirManifest.name, implementation: dir, manifest: dirManifest },
  ];
}
