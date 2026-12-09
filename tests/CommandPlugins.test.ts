import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { EditorSession } from '../src/application/EditorSession.js';
import { CommandRegistry } from '../src/application/CommandRegistry.js';
import { CreateCommand } from '../src/commands/CreateCommand.js';
import { BuiltinShapes } from '../src/assembly/BuiltinShapes.js';
import { SvgDocument } from '../src/model/SvgDocument.js';
import { DirCommand } from '../src/plugins/dir/DirCommand.js';
import type { DirectoryAccess, DirectoryEntry } from '../src/plugins/dir/DirectoryAccess.js';
import { NodeDirectoryAccess } from '../src/plugins/dir/NodeDirectoryAccess.js';
import { StatsCommand } from '../src/plugins/stats/StatsCommand.js';

class DirectoryFixture implements DirectoryAccess {
  constructor(private readonly data: readonly DirectoryEntry[] | Error) {}
  cwd(): string { return '/sample'; }
  entries(path: string): readonly DirectoryEntry[] {
    assert.equal(path, this.cwd());
    if (this.data instanceof Error) { throw this.data; }
    return this.data;
  }
}

test('dir handles grouping, stable sorting, hidden names, empty listings and failed reads', () => {
  const data = [
    { name: 'z.svg', directory: false }, { name: '.hidden', directory: false },
    { name: 'tools', directory: true }, { name: 'docs', directory: true },
    { name: '.', directory: true }, { name: '..', directory: true },
  ];
  const expected = '[DIR]  docs\n[DIR]  tools\n[FILE]  .hidden\n[FILE]  z.svg';
  assert.equal(new DirCommand(new DirectoryFixture(data)).execute([]), expected);
  assert.equal(new DirCommand(new DirectoryFixture([...data].reverse())).execute([]), expected);
  assert.equal(new DirCommand(new DirectoryFixture([])).execute([]), '(empty directory)');
  assert.throws(() => new DirCommand(new DirectoryFixture(data)).execute(['.']), /usage: dir/u);
  assert.throws(() => new DirCommand(new DirectoryFixture(new Error('unreadable'))).execute([]), /^Error: cannot read directory: \/sample$/u);
});

test('dir works with the real adapter and both modes produce identical bytes in a fixed cwd', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'svg-dir-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'docs'));
  mkdirSync(join(cwd, 'plugins'));
  writeFileSync(join(cwd, '.hidden'), '');
  writeFileSync(join(cwd, 'sample.svg'), '');
  const access = new NodeDirectoryAccess();
  assert.ok(access.entries(cwd).some((item) => item.directory && item.name === 'docs'));
  const entry = resolve('dist/src/main.js');
  const input = 'dir\ninit\ncreate rect r 0 0 3 4\nundo\ndir\nredo\nstats\n';
  const byCode = spawnSync(process.execPath, [entry, '--code-plugins'], { cwd, input });
  const byConfig = spawnSync(process.execPath, [entry, '--config', resolve('plugins.config.json')], { cwd, input });
  assert.equal(byCode.status, 0, byCode.stderr.toString());
  assert.equal(byConfig.status, 0, byConfig.stderr.toString());
  assert.equal(byCode.stderr.length, 0);
  assert.equal(byConfig.stderr.length, 0);
  assert.deepEqual(byCode.stdout, byConfig.stdout);
  assert.match(byCode.stdout.toString(), /\[DIR\]  docs\n\[DIR\]  plugins\n\[FILE\]  \.hidden\n\[FILE\]  sample.svg\ncanvas/u);
  assert.match(byCode.stdout.toString(), /rect#r created\nrect: 1  \(total 1, containers 0\)/u);
});

test('dir success and failure leave an initialized SVG, its dirty state and history alone', () => {
  const session = new EditorSession();
  session.initialize(new SvgDocument());
  const create = new CreateCommand(session, BuiltinShapes.createFactory());
  create.execute(['g', 'first']);
  create.execute(['g', 'second']);
  session.undo();
  const before = session.document.clone();
  const dirty = session.hasUnsavedChanges;
  new CommandRegistry([new DirCommand(new DirectoryFixture([]))]).execute('dir', []);
  assert.throws(() => new CommandRegistry([new DirCommand(new DirectoryFixture(new Error()))]).execute('dir', []), /cannot read directory/u);
  assert.ok(session.document.equals(before));
  assert.equal(session.hasUnsavedChanges, dirty);
  session.redo();
  assert.equal(session.document.has('second'), true);
  session.undo();
  session.undo();
  assert.equal(session.document.size, 0);
});

test('stats counts leaves in preorder and includes empty containers without altering edits', () => {
  const session = new EditorSession();
  const stats = new StatsCommand(session);
  assert.throws(() => stats.execute([]), /no document/u);
  session.initialize(new SvgDocument());
  assert.equal(stats.execute([]), '(total 0, containers 0)');
  const create = new CreateCommand(session, BuiltinShapes.createFactory());
  create.execute(['g', 'outer']);
  create.execute(['circle', 'c', '0', '0', '1', 'in', 'outer']);
  create.execute(['g', 'inner', 'in', 'outer']);
  create.execute(['rect', 'r', '0', '0', '1', '1']);
  create.execute(['circle', 'c2', '0', '0', '2']);
  assert.equal(stats.execute([]), 'circle: 2  rect: 1  (total 3, containers 2)');
  assert.throws(() => stats.execute(['unexpected']), /usage: stats/u);
  session.undo();
  assert.equal(stats.execute([]), 'circle: 1  rect: 1  (total 2, containers 2)');
  session.redo();
  assert.equal(session.document.has('c2'), true);
});
