import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EditorSession } from '../src/application/EditorSession.js';
import type { AttributeEdit, AttributeHandler, AttributeTarget } from '../src/commands/AttributeHandler.js';
import { SetCommand } from '../src/commands/SetCommand.js';
import { TreeCommand } from '../src/commands/TreeCommand.js';
import type { TreeDecorator, TreeLine } from '../src/commands/TreeDecorator.js';
import { TreeRenderer } from '../src/commands/TreeRenderer.js';
import { Group } from '../src/model/Group.js';
import { NamedRegistry } from '../src/model/NamedRegistry.js';
import { SvgDocument } from '../src/model/SvgDocument.js';
import { Text } from '../src/model/Text.js';

class PairHandler implements AttributeHandler {
  calls = 0;

  constructor(readonly name: string, private readonly fail = false) {}

  handles(target: AttributeTarget, attribute: string): boolean {
    return target.kind === 'g' && attribute === 'caption';
  }

  apply(edit: AttributeEdit, target: AttributeTarget, _attribute: string, value: string): { message: string } {
    this.calls += 1;
    const [first, second] = edit.shape(target.id).children;
    edit.set(first!.id, 'text', value);
    if (this.fail) { throw new Error('second update failed'); }
    edit.set(second!.id, 'text', value);
    return { message: 'captions updated' };
  }
}

class Label implements TreeDecorator {
  constructor(readonly name: string, private readonly text: string) {}

  suffix(line: TreeLine): string | undefined { return line.id === 'g' ? this.text : undefined; }
}

function pairSession(): EditorSession {
  const group = new Group('g');
  group.insert(new Text('first', 0, 0, 'old'));
  group.insert(new Text('second', 0, 0, 'old'));
  const doc = new SvgDocument();
  doc.add(group);
  const session = new EditorSession();
  session.initialize(doc);
  return session;
}

test('an attribute handler can edit multiple children in one unit and redo uses the committed result', () => {
  const session = pairSession();
  const handlers = new NamedRegistry<AttributeHandler>('attributes');
  const handler = new PairHandler('pair');
  const command = new SetCommand(session, handlers);
  assert.throws(() => command.execute(['g', 'caption', 'new']), /unknown attribute: caption/u);
  handlers.register([handler]);

  const captions = () => session.document.shape('g').children.map((child) => child.text);
  assert.equal(command.execute(['g', 'caption', 'new']), 'captions updated');
  assert.deepEqual(captions(), ['new', 'new']);
  session.undo();
  assert.deepEqual(captions(), ['old', 'old']);
  session.redo();
  assert.deepEqual(captions(), ['new', 'new']);
  assert.equal(handler.calls, 1);
});

test('partial handler failure and matching conflicts preserve both the document and a pending redo', () => {
  const session = pairSession();
  const handlers = new NamedRegistry<AttributeHandler>('attributes');
  const command = new SetCommand(session, handlers);
  command.execute(['second', 'text', 'pending']);
  session.undo();
  const before = session.document.clone();
  const failed = new PairHandler('failed', true);
  handlers.register([failed]);
  assert.throws(() => command.execute(['g', 'caption', 'new']), /second update failed/u);
  assert.ok(session.document.equals(before));

  const duplicate = new PairHandler('duplicate');
  handlers.register([duplicate]);
  assert.throws(() => command.execute(['g', 'caption', 'new']), /multiple attribute handlers for g\/caption: failed, duplicate/u);
  assert.ok(session.document.equals(before));
  assert.equal(failed.calls, 1);
  assert.equal(duplicate.calls, 0);
  session.redo();
  assert.equal(session.document.shape('second').text, 'pending');
  assert.equal(session.document.shape('first').text, 'old');
});

test('tree decorators compose in registration order on full and scoped trees', () => {
  const session = pairSession();
  const decorators = new NamedRegistry<TreeDecorator>('decorators');
  const tree = new TreeCommand(session, new TreeRenderer(decorators));
  const before = tree.execute([]);
  decorators.register([new Label('tag', '(test)'), new Label('star', '*')]);
  assert.equal(tree.execute([]), before.replace('g#g', 'g#g (test) *'));
  assert.match(tree.execute(['g']), /^g#g \(test\) \*\n/u);
});
