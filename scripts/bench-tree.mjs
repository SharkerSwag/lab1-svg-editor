import { performance } from 'node:perf_hooks';
import { Group } from '../dist/src/model/Group.js';
import { SvgDocument } from '../dist/src/model/SvgDocument.js';
import { Rect } from '../dist/src/model/Rect.js';
import { NamedRegistry } from '../dist/src/model/NamedRegistry.js';
import { TreeRenderer } from '../dist/src/commands/TreeRenderer.js';
import { ModifiedStar } from '../dist/src/plugins/tree-star/ModifiedStar.js';

const sizes = process.argv.length === 2 ? [400, 2400, 6000] : process.argv.slice(2).map(Number);
if (sizes.some((size) => !Number.isSafeInteger(size) || size < 1)) {
  throw new Error('Usage: node scripts/bench-tree.mjs [positive leaf counts...]');
}

const labels = new NamedRegistry('decorators');
labels.register([new ModifiedStar()]);
const tree = new TreeRenderer(labels);

for (const size of sizes) {
  const group = new Group('diagram');
  for (let i = 0; i < size; i += 1) { group.insert(new Rect(`r${i}`, i, 0, 1, 1)); }
  const saved = new SvgDocument();
  saved.add(group);
  const current = saved.clone();
  const target = `r${Math.floor(size / 2)}`;
  current.replace(target, current.shape(target).withAttribute('fill', 'red'));

  for (let attempt = 0; attempt < 3; attempt += 1) { tree.render(current, undefined, saved); }
  const samples = [];
  for (let attempt = 0; attempt < 9; attempt += 1) {
    const start = performance.now();
    const result = tree.render(current, undefined, saved);
    samples.push(performance.now() - start);
    if (result.split('\n').filter((line) => line.endsWith(' *')).length !== 3) {
      throw new Error('Expected one changed leaf, one changed group, and a changed canvas.');
    }
  }
  samples.sort((a, b) => a - b);
  console.log(`${size} leaves: median ${samples[4].toFixed(2)} ms, max ${samples.at(-1).toFixed(2)} ms`);
}
