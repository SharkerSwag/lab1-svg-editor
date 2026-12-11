import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test, type TestContext } from 'node:test';
import { EditorSession } from '../src/application/EditorSession.js';
import { PluginActivator } from '../src/assembly/PluginActivator.js';
import { PluginLoader } from '../src/assembly/PluginLoader.js';
import type { Command } from '../src/commands/Command.js';
import type { Plugin } from '../src/extensions/Plugin.js';
import type { PluginContext } from '../src/extensions/PluginContext.js';

class Echo implements Command {
  readonly name = 'echo';
  readonly syntax = 'echo';
  constructor(private readonly value: string) {}
  execute(): string { return this.value; }
}

class EchoPlugin implements Plugin {
  activate(context: PluginContext, options?: unknown): void {
    context.registerCommand(new Echo(String(options)));
  }
}

function fixture(test: TestContext): string {
  const directory = mkdtempSync(join(tmpdir(), 'svg-p2-plugins-'));
  test.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function plugin(directory: string, name: string, code: string, contributes: object = {}): void {
  const module = join(directory, name);
  mkdirSync(module, { recursive: true });
  writeFileSync(join(module, 'package.json'), JSON.stringify({
    name, type: 'module', main: './index.js', contributes,
  }));
  writeFileSync(join(module, 'index.js'), code);
}

const dynamicEcho = `
  class Echo {
    name = 'echo';
    syntax = 'echo';
    constructor(value) { this.value = String(value); }
    execute() { return this.value; }
  }
  export default { activate(context, options) { context.registerCommand(new Echo(options)); } };
`;

test('code and config activation publish the same command and pass options unchanged', async (test) => {
  const directory = fixture(test);
  const manifest = { name: 'echo', contributes: { commands: ['echo'] } };
  plugin(directory, 'echo', dynamicEcho, manifest.contributes);
  const config = join(directory, 'plugins.json');
  writeFileSync(config, JSON.stringify({ plugins: [{ module: './echo', options: 'ready' }] }));
  const diagnostics: string[] = [];
  const byCode = new PluginActivator(() => new EditorSession());
  const byConfig = new PluginActivator(() => new EditorSession());
  await new PluginLoader(byCode, (line) => diagnostics.push(line)).loadCode([
    { module: './broken', load: () => Promise.reject(new Error('evaluation failed')) },
    { module: './echo', load: () => Promise.resolve({ manifest, default: new EchoPlugin() }), options: 'ready' },
  ]);
  await new PluginLoader(byConfig, (line) => diagnostics.push(line)).loadConfig(config);
  assert.deepEqual(diagnostics, ['error: plugin failed to load: ./broken (evaluation failed)']);
  assert.deepEqual(byCode.commands.names, ['echo']);
  assert.deepEqual(byConfig.commands.names, byCode.commands.names);
  assert.equal(byConfig.commands.get('echo')?.execute([]), byCode.commands.get('echo')?.execute([]));
  assert.equal(byConfig.commands.get('echo')?.execute([]), 'ready');
});

test('configuration reports each load failure, discards all staged contributions and continues', (test) => {
  const directory = fixture(test);
  plugin(directory, 'no-default', 'export const other = true;');
  plugin(directory, 'broken-dependency', "import './absent.js'; export default {};");
  plugin(directory, 'mismatch', dynamicEcho, { commands: ['different'] });
  plugin(directory, 'throwing', `
    export default { activate(context) {
      context.registerDecorator({name: 'ghost', suffix() { return '[unexpected]' }});
      throw new Error('boom');
    } };
  `, { decorators: ['ghost'] });
  plugin(directory, 'duplicate', `
    export default { activate(context) {
      context.registerDecorator({name: 'ghost', suffix() { return '[unexpected]' }});
      context.registerCommand({name: 'help', syntax: 'help', execute() { return 'bad' }});
    } };
  `, { commands: ['help'], decorators: ['ghost'] });
  plugin(directory, 'echo', dynamicEcho, { commands: ['echo'] });
  const config = join(directory, 'plugins.json');
  writeFileSync(config, JSON.stringify({
    plugins: [
      { module: './disabled', enabled: false }, { module: './absent' },
      ...['no-default', 'broken-dependency', 'mismatch', 'throwing', 'duplicate'].map((name) => ({ module: `./${name}` })),
      { module: './echo', options: 'loaded afterward' },
    ],
  }));

  const result = spawnSync(process.execPath, [resolve('dist/src/main.js'), '--config', config], {
    input: 'init\ntree\nhelp\necho\n', encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  const messages = result.stderr.trim().split(/\r?\n/u);
  assert.equal(messages.length, 6);
  assert.equal(messages[0], 'error: plugin not found: ./absent');
  assert.equal(messages[1], 'error: plugin has no default export: ./no-default');
  assert.match(messages[2]!, /^error: plugin failed to load: \.\/broken-dependency \(/u);
  assert.match(messages[3]!, /^error: plugin manifest mismatch: mismatch \(declared: .*commands=\[different\].*registered: .*commands=\[echo\]/u);
  assert.equal(messages[4], 'error: plugin failed to activate: throwing (boom)');
  assert.equal(messages[5], 'error: duplicate registration: commands/help');
  assert.match(result.stdout, /^svg \(800x600\)$/mu);
  assert.doesNotMatch(result.stdout, /\[unexpected\]/u);
  assert.match(result.stdout, /^ {2}echo$/mu);
  assert.match(result.stdout, /^loaded afterward$/mu);
});

test('invalid config falls back to built-in CLI behavior', (test) => {
  const directory = fixture(test);
  const config = join(directory, 'plugins.json');
  for (const contents of ['{', '{"plugins":[{"module":"./anything","enabled":"false"}]}']) {
    writeFileSync(config, contents);
    const result = spawnSync(process.execPath, [resolve('dist/src/main.js'), '--config', config], {
      input: 'init\ncreate rect r 0 0 2 3\ntree\n', encoding: 'utf8',
    });
    assert.equal(result.status, 0);
    assert.equal(result.stderr.trim(), 'error: invalid plugin config');
    assert.match(result.stdout, /^└── rect#r x=0 y=0 w=2 h=3$/mu);
  }
});

test('configuration resolves a bare package using its ESM export from the config directory', (test) => {
  const directory = fixture(test);
  const installed = join(directory, 'node_modules', 'only-esm');
  mkdirSync(installed, { recursive: true });
  writeFileSync(join(installed, 'package.json'), JSON.stringify({
    name: 'only-esm', type: 'module', exports: { '.': { import: './index.js' } },
    contributes: { commands: ['echo'] },
  }));
  writeFileSync(join(installed, 'index.js'), dynamicEcho);
  const config = join(directory, 'plugins.json');
  writeFileSync(config, JSON.stringify({ plugins: [{ module: 'only-esm', options: 'esm ready' }] }));
  const result = spawnSync(process.execPath, [resolve('dist/src/main.js'), '--config', config], {
    input: 'echo\n', encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /^esm ready$/mu);
});
