import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BuiltinShapes } from '../src/assembly/BuiltinShapes.js';
import { SvgReader } from '../src/io/SvgReader.js';
import { SvgSerializer } from '../src/io/SvgSerializer.js';
import { Group } from '../src/model/Group.js';
import type { Shape } from '../src/model/Shape.js';
import type { ShapeInput } from '../src/model/ShapeInput.js';
import type { ShapeProvider } from '../src/model/ShapeProvider.js';
import { SvgDocument } from '../src/model/SvgDocument.js';
import { Text } from '../src/model/Text.js';

class Badge extends Group {
  override get kind(): string { return 'badge'; }
  override get canUngroup(): boolean { return false; }
  protected override emptyCopy(): Badge { return new Badge(this.id); }
}

class BadgeProvider implements ShapeProvider {
  readonly name = 'badge';
  readonly svgTag = 'g';
  readonly syntax = 'badge <id> "<title>"';

  create(id: string, input: ShapeInput): Badge {
    input.count(1, 1, `create ${this.syntax}`);
    return this.read(id, input, [new Text(`${id}-title`, 0, 0, input.content(0))]);
  }

  read(id: string, _input: ShapeInput, children: readonly Shape[]): Badge {
    if (children.length !== 1 || children[0]?.tag !== 'text') {
      throw new Error('badge requires one text child');
    }
    const badge = new Badge(id);
    badge.insert(children[0]);
    return badge;
  }
}

test('one registered provider supports creation, transforms and lossless marked SVG round trips', () => {
  const factory = BuiltinShapes.createFactory();
  factory.register([new BadgeProvider()]);
  const doc = new SvgDocument();
  doc.add(factory.create('badge', 'b', ['中文']).moved(5, 8));
  const xml = new SvgSerializer().serialize(doc);
  assert.match(xml, /<g id="b" data-kind="badge">/u);
  assert.match(xml, /<text id="b-title" x="5" y="8">中文<\/text>/u);
  const loaded = new SvgReader(factory).read(xml);
  assert.deepEqual(loaded.warnings, []);
  assert.ok(loaded.document.equals(doc));
  assert.equal(loaded.document.shape('b').asGroup().canUngroup, false);
  assert.throws(() => new SvgReader(factory).read('<svg><g id="b" data-kind="badge"/></svg>'), /badge requires one text child/u);

  const fallbackFactory = BuiltinShapes.createFactory();
  assert.throws(() => fallbackFactory.create('badge', 'b', []), /unknown shape type: badge/u);
  const fallback = new SvgReader(fallbackFactory).read(xml);
  assert.deepEqual(fallback.warnings, ['warning: g#b data-kind="badge" loaded as ordinary g']);
  assert.equal(fallback.document.shape('b').kind, 'g');
  assert.equal(fallback.document.shape('b-title').text, '中文');
});
