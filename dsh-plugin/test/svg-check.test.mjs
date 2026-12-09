import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, inject } from '../dist/index.js';

const command = (() => {
  let registered;
  apply({ commands: { register(definition) { registered = definition; } } });
  return registered;
})();

test('the Cordis plugin registers a human command with a model-free, read-only handler', () => {
  assert.deepEqual(inject, ['commands']);
  assert.equal(command.name, 'svg-check');
  assert.equal(command.recordInput, false);
  assert.deepEqual(command.handler({ rawInput: ' <svg><g><rect id="one"/><text>标题</text></g></svg>' }), {
    kind: 'success',
    text: 'Elements below root: 3\nMaximum depth (root = 1): 3\nTypes: g: 1, rect: 1, text: 1\nDuplicate IDs: (none)',
  });
});

test('duplicate IDs, invalid XML, inappropriate roots and oversized input are explicit errors', () => {
  const check = (rawInput) => command.handler({ rawInput });
  assert.match(check('<svg id="a"><g id="a"/></svg>').text, /Duplicate IDs: a/u);
  assert.equal(check('<svg id="a"><g id="a"/></svg>').kind, 'error');
  assert.match(check('<svg><g></svg>').text, /Invalid SVG/u);
  assert.match(check('<svg xmlns="https://example.test"/>').text, /Root is not in the SVG namespace/u);
  assert.match(check('<html/>').text, /Expected an <svg> root/u);
  assert.match(check('<!DOCTYPE svg><svg/>').text, /DOCTYPE/u);
  assert.match(check('<svg>' + 'x'.repeat(262144) + '</svg>').text, /256 KiB/u);
});
