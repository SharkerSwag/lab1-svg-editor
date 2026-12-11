import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { test } from 'node:test';

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.ts')).map((name) => join('src', name));

test('production imports follow the documented package dependency directions', () => {
  const allowed: Readonly<Record<string, ReadonlySet<string>>> = {
    cli: new Set(['cli', 'application']),
    application: new Set(['application', 'commands', 'model']),
    commands: new Set(['commands', 'model']),
    io: new Set(['io', 'model']),
    model: new Set(['model']),
    assembly: new Set(['assembly', 'extensions', 'plugins', 'model', 'commands']),
    extensions: new Set(['extensions', 'model', 'commands']),
    plugins: new Set(['extensions', 'model', 'commands', 'plugins']),
  };
  for (const path of sources) {
    const module = relative('src', path).replaceAll('\\', '/').split('/')[0]!;
    if (module === 'main.ts') { continue; }
    const source = readFileSync(path, 'utf8');
    for (const match of source.matchAll(/^import\s+(?:type\s+)?[\s\S]*?\sfrom\s+['"]([^'"]+)['"]/gmu)) {
      const dependency = match[1]!;
      if (dependency.startsWith('.')) {
        const target = relative(resolve('src'), resolve(dirname(path), dependency)).replaceAll('\\', '/').split('/')[0]!;
        assert.ok(allowed[module]!.has(target), `${path} may not depend on ${target}`);
      } else {
        const isModuleResolver = module === 'assembly' && dependency === 'import-meta-resolve';
        assert.ok(isModuleResolver || module === 'io' || (['cli', 'assembly', 'plugins'].includes(module) && dependency.startsWith('node:')), `${path} has unexpected external dependency ${dependency}`);
      }
    }
  }
});

test('production classes are one per matching file, with dispatch supplied by registries', () => {
  for (const path of sources) {
    const source = readFileSync(path, 'utf8');
    const classes = [...source.matchAll(/^(?:export\s+)?(?:abstract\s+)?class\s+(\w+)/gmu)];
    assert.ok(classes.length <= 1, `${path} contains multiple classes`);
    for (const declaration of classes) { assert.equal(declaration[1], basename(path, '.ts')); }
    assert.doesNotMatch(source, /^(?:export\s+)?(?:async\s+)?function\s+/mu, `${path} contains a free top-level function`);
    assert.doesNotMatch(source, /\bswitch\s*\(/u, `${path} uses a fixed dispatch switch`);
  }
});

test('all nineteen required CLI commands are registered and documented in help', () => {
  const required = ['help', 'init', 'read', 'save', 'canvas', 'create', 'delete', 'move', 'scale', 'set', 'group', 'ungroup', 'addto', 'front', 'back', 'tree', 'show', 'undo', 'redo'];
  const output = execFileSync(process.execPath, ['dist/src/main.js'], {
    input: 'help\n', encoding: 'utf8',
  });
  const help = [...output.matchAll(/^ {2}([a-z]+)(?:\s|$)/gmu)].map((match) => match[1]!);
  assert.deepEqual(new Set(help), new Set(required));
  assert.equal(help.length, required.length);
});
