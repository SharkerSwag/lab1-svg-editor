import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from '../extensions/Plugin.js';
import type { PluginActivator } from './PluginActivator.js';

interface PluginInstance {
  readonly module: string;
  readonly implementation: Plugin;
  readonly manifest: unknown;
  readonly options?: unknown;
}

export interface CodePlugin {
  readonly module: string;
  readonly load: () => Promise<{ default: Plugin; manifest: unknown }>;
  readonly options?: unknown;
}

interface ConfigPlugin {
  readonly module: string;
  readonly enabled?: boolean;
  readonly options?: unknown;
}

export class PluginLoader {
  constructor(private readonly host: PluginActivator, private readonly report: (line: string) => void) {}

  async loadCode(plugins: readonly CodePlugin[]): Promise<void> {
    for (const plugin of plugins) {
      let loaded: Awaited<ReturnType<CodePlugin['load']>>;
      try { loaded = await plugin.load(); }
      catch (error: unknown) {
        this.report(`error: plugin failed to load: ${plugin.module} (${this.reason(error)})`);
        continue;
      }
      await this.activate({
        module: plugin.module, implementation: loaded.default, manifest: loaded.manifest, options: plugin.options,
      });
    }
  }

  async loadConfig(file: string): Promise<void> {
    const path = resolve(file);
    let plugins: readonly ConfigPlugin[];
    try {
      const raw: unknown = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/u, ''));
      if (raw === null || typeof raw !== 'object' || !('plugins' in raw) || !Array.isArray(raw.plugins)
        || !raw.plugins.every((entry: unknown) => this.isConfigPlugin(entry))) {
        throw new Error('invalid plugin config');
      }
      plugins = raw.plugins;
    } catch {
      this.report('error: invalid plugin config');
      return;
    }
    const resolver = createRequire(pathToFileURL(path));
    for (const plugin of plugins) {
      if (plugin.enabled === false) { continue; }
      let entry: string;
      try { entry = resolver.resolve(plugin.module); }
      catch (error: unknown) {
        this.report(this.errorCode(error) === 'MODULE_NOT_FOUND'
          ? `error: plugin not found: ${plugin.module}`
          : `error: plugin failed to load: ${plugin.module} (${this.reason(error)})`);
        continue;
      }
      let loaded: { default?: Plugin };
      let manifest: unknown;
      try {
        loaded = await import(pathToFileURL(entry).href) as { default?: Plugin };
        manifest = this.findManifest(entry);
      } catch (error: unknown) {
        this.report(`error: plugin failed to load: ${plugin.module} (${this.reason(error)})`);
        continue;
      }
      if (loaded.default === undefined) {
        this.report(`error: plugin has no default export: ${plugin.module}`);
        continue;
      }
      await this.activate({ module: plugin.module, implementation: loaded.default, manifest, options: plugin.options });
    }
  }

  private async activate(plugin: PluginInstance): Promise<void> {
    try { await this.host.activate(plugin.module, plugin.implementation, plugin.manifest, plugin.options); }
    catch (error: unknown) { this.report(`error: ${this.reason(error)}`); }
  }

  private findManifest(entry: string): unknown {
    let directory = dirname(entry);
    for (;;) {
      try { return JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8')); }
      catch (error: unknown) { if (this.errorCode(error) !== 'ENOENT') { throw error; } }
      const parent = dirname(directory);
      if (parent === directory) { return {}; }
      directory = parent;
    }
  }

  private isConfigPlugin(value: unknown): value is ConfigPlugin {
    return value !== null && typeof value === 'object' && 'module' in value
      && typeof value.module === 'string' && value.module.trim() !== ''
      && (!('enabled' in value) || typeof value.enabled === 'boolean');
  }

  private errorCode(error: unknown): unknown {
    return error !== null && typeof error === 'object' && 'code' in error ? error.code : undefined;
  }

  private reason(error: unknown): string {
    return String(error instanceof Error ? error.message : error).replace(/[\r\n]+/gu, ' ');
  }
}
