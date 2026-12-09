import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EditorSession } from '../src/application/EditorSession.js';
import { BuiltinShapes } from '../src/assembly/BuiltinShapes.js';
import { PluginActivator } from '../src/assembly/PluginActivator.js';
import { AddToCommand } from '../src/commands/AddToCommand.js';
import { CreateCommand } from '../src/commands/CreateCommand.js';
import { DeleteCommand } from '../src/commands/DeleteCommand.js';
import { MoveCommand } from '../src/commands/MoveCommand.js';
import { ScaleCommand } from '../src/commands/ScaleCommand.js';
import { SetCommand } from '../src/commands/SetCommand.js';
import { TreeCommand } from '../src/commands/TreeCommand.js';
import { TreeRenderer } from '../src/commands/TreeRenderer.js';
import { UngroupCommand } from '../src/commands/UngroupCommand.js';
import { SvgReader } from '../src/io/SvgReader.js';
import { SvgSerializer } from '../src/io/SvgSerializer.js';
import { SvgDocument } from '../src/model/SvgDocument.js';
import box, { manifest } from '../src/plugins/shape-box/index.js';

async function fixture() {
  const session = new EditorSession();
  session.initialize(new SvgDocument());
  const host = new PluginActivator(() => session);
  const factory = BuiltinShapes.createFactory(host.shapes);
  await host.activate(manifest.name, box, manifest);
  return { session, host, factory, create: new CreateCommand(session, factory) };
}

test('box nests, transforms, updates its parts, undoes and redoes as complete edits', async () => {
  const { session, host, create } = await fixture();
  create.execute(['box', 'n', '120', '100', '160', '60', '开始']);
  create.execute(['box', 'nested', '125', '110', '15', '20', '内层', 'in', 'n']);
  const before = session.document.clone();
  const move = new MoveCommand(session);
  assert.equal(move.execute(['n', '0', '100']), 'box#n moved by (0,100)');
  assert.equal(session.document.shape('nested-label').geometry.get('y'), 225);
  assert.equal(session.undo(), 'box#n moved back by (0,-100)');
  assert.ok(session.document.equals(before));
  new ScaleCommand(session).execute(['n', '2']);
  assert.equal(session.document.shape('nested').kind, 'box');
  session.undo();
  const set = new SetCommand(session, host.attributes);
  assert.equal(set.execute(['n', 'fill', '#f5a623']), 'box#n fill propagated to n-rect');
  assert.equal(session.document.shape('n-rect').styles.get('fill'), '#f5a623');
  session.undo();
  assert.equal(session.document.shape('n-rect').styles.get('fill'), '#4a90d9');
  session.redo();
  assert.equal(session.document.shape('n-rect').styles.get('fill'), '#f5a623');
  set.execute(['n', 'label', '处理数据 v2']);
  assert.equal(session.document.shape('n-label').text, '处理数据 v2');
  assert.equal(session.undo(), 'box#n label restored: "开始"');
  session.redo();
  assert.equal(session.document.shape('n-label').text, '处理数据 v2');
  const tree = new TreeCommand(session, new TreeRenderer(host.decorators));
  assert.match(tree.execute(['n']), /^g#n \(box\)\n/u);
});

test('box required children and global ids survive invalid edits and SVG round trips', async () => {
  const { session, factory, create } = await fixture();
  create.execute(['box', 'n', '1', '2', '3', '4', '标题']);
  create.execute(['g', 'g']);
  const before = session.document.clone();
  assert.throws(() => new DeleteCommand(session).execute(['n-rect']), /cannot detach required part/u);
  assert.throws(() => new AddToCommand(session).execute(['g', 'n-label']), /cannot detach required part/u);
  assert.throws(() => new UngroupCommand(session).execute(['n']), /cannot ungroup composite shape/u);
  create.execute(['g', 'collision-rect']);
  assert.throws(() => create.execute(['box', 'collision', '1', '2', '3', '4', '标题']), /id already exists: collision-rect/u);
  assert.equal(session.document.has('collision'), false);
  session.undo();
  assert.ok(session.document.equals(before));

  const xml = new SvgSerializer().serialize(session.document);
  assert.match(xml, /<g id="n" data-kind="box">/u);
  const reader = new SvgReader(factory);
  assert.ok(reader.read(xml).document.equals(before));
  assert.throws(() => reader.read('<svg><g id="n" data-kind="box"/></svg>'), /requires n-rect and n-label/u);
  assert.throws(() => reader.read('<svg><g id="n" data-kind="box"><circle id="n-rect"/><text id="n-label"/></g></svg>'), /invalid required part/u);
  assert.throws(() => reader.read(xml.replace('id="g"', 'id="n-label"')), /id already exists: n-label/u);
  const downgraded = new SvgReader(BuiltinShapes.createFactory()).read(xml);
  assert.equal(downgraded.document.shape('n').kind, 'g');
  assert.equal(downgraded.document.shape('n-label').text, '标题');
  assert.equal(downgraded.warnings.length, 1);
  new DeleteCommand(session).execute(['n']);
  assert.equal(session.document.has('n-label'), false);
  session.undo();
  assert.equal(session.document.shape('n').kind, 'box');
});
