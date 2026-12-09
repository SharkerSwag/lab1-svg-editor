import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as localPlugin from '../dist/index.js';

const runtime = process.argv[2];
if (runtime === undefined) {
  throw new Error('usage: node scripts/runtime-demo.mjs <npm prefix containing @deepseek-ai/dsh> [installed plugin entry]');
}
const requireFromRuntime = createRequire(join(resolve(runtime), 'package.json'));
const dependency = (name) => import(pathToFileURL(requireFromRuntime.resolve(name)).href);
const { Context } = await dependency('@deepseek-ai/cordis');
const { CommandRuntime } = await dependency('@deepseek-ai/dsh-commands');
const plugin = process.argv[3] === undefined ? localPlugin : await import(pathToFileURL(resolve(process.argv[3])).href);
const ctx = new Context();
await ctx.plugin(CommandRuntime);
const pluginScope = await ctx.plugin(plugin);

const events = [];
const receivingAgent = { session: { append(type, detail) { events.push({ type, detail }); } } };
assert.ok(ctx.commands.list(receivingAgent).some(({ name }) => name === 'svg-check'));
for (const [kind, line] of [
  ['success', '/svg-check <svg><g><rect id="r"/><text>标题</text></g></svg>'],
  ['error', '/svg-check <svg><g id="a"/><path id="a"/></svg>'],
]) {
  const execution = await ctx.commands.execute(receivingAgent, line, [], new AbortController().signal);
  assert.equal(execution?.result.kind, kind);
  console.log(line);
  console.log(`[${kind}] ${execution.result.text}\n`);
}
assert.deepEqual(events.map((event) => event.type), ['command/run', 'command/done', 'command/run', 'command/done']);
assert.ok(events.every((event) => !('args' in event.detail)));
await pluginScope.dispose();
assert.equal(ctx.commands.find(receivingAgent, 'svg-check'), undefined);
console.log('Official command registry verified registration, dispatch, result kinds and unload.');
