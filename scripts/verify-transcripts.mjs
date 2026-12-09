import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const entry = resolve('dist/src/main.js');
const config = resolve('plugins.config.json');
const options = process.argv.slice(2);
const baselineEntry = options[0] === '--record-phase1' ? resolve(options[1]) : undefined;
const record = options[0] === '--record' || baselineEntry !== undefined;
const outputDir = resolve('doc/transcript/expected');
if (record) { mkdirSync(outputDir, { recursive: true }); }

function run(start, args, cwd, input) {
  const result = spawnSync(process.execPath, [start, ...args], { cwd, input });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr?.toString());
  assert.equal(result.stderr.length, 0, result.stderr.toString());
  return result.stdout;
}

function matchGolden(path, data, write = record) {
  const target = join(outputDir, path);
  if (write) { writeFileSync(target, data); }
  else { assert.deepEqual(data, readFileSync(target), path); }
}

function reset(cwd) {
  for (const path of ['flowchart-box.svg', 'output/demo.svg', 'output/flowchart-full.svg']) {
    if (existsSync(join(cwd, path))) { rmSync(join(cwd, path)); }
  }
}

const cwd = mkdtempSync(join(tmpdir(), 'svg-cli-transcript-'));
try {
  for (const folder of ['docs', 'plugins', 'examples', 'output']) { mkdirSync(join(cwd, folder)); }
  writeFileSync(join(cwd, '.hidden'), '');
  writeFileSync(join(cwd, 'sample.svg'), '<svg/>\n');
  copyFileSync('examples/other.svg', join(cwd, 'examples', 'other.svg'));
  const input = (path) => readFileSync(path);

  const baselineCases = [
    { name: 'help', input: Buffer.from('help\n') },
    { name: 'cli-1', input: input('examples/assignment-session.txt'), svg: 'output/demo.svg' },
    { name: 'flowchart-a', input: input('examples/flowchart-full.txt'), svg: 'output/flowchart-full.svg' },
  ];
  for (const scenario of baselineCases) {
    reset(cwd);
    const stdout = run(baselineEntry ?? entry, baselineEntry ? [] : ['--builtin-only'], cwd, scenario.input);
    matchGolden(`${scenario.name}.stdout.txt`, stdout, baselineEntry !== undefined);
    if (scenario.svg !== undefined) {
      matchGolden(`${scenario.name}.svg`, readFileSync(join(cwd, scenario.svg)), baselineEntry !== undefined);
    }
  }

  if (baselineEntry === undefined) {
    const cases = [
      { name: 'cli-1-plugins', path: 'examples/assignment-session.txt', svg: 'output/demo.svg' },
      { name: 'box', path: 'doc/transcript/box.txt', svg: 'flowchart-box.svg' },
      { name: 'commands', path: 'doc/transcript/commands.txt' },
    ];
    for (const scenario of cases) {
      reset(cwd);
      const contents = readFileSync(scenario.path);
      const filesBefore = readdirSync(cwd, { recursive: true }).sort();
      const byCode = run(entry, ['--code-plugins'], cwd, contents);
      const svgByCode = scenario.svg === undefined ? undefined : readFileSync(join(cwd, scenario.svg));
      reset(cwd);
      assert.deepEqual(readdirSync(cwd, { recursive: true }).sort(), filesBefore);
      const byConfig = run(entry, ['--config', config], cwd, contents);
      assert.deepEqual(byCode, byConfig, scenario.name);
      matchGolden(`${scenario.name}.stdout.txt`, byCode);
      if (svgByCode !== undefined) {
        assert.deepEqual(svgByCode, readFileSync(join(cwd, scenario.svg)), scenario.svg);
        matchGolden(`${scenario.name}.svg`, svgByCode);
      }
      console.log(`${scenario.name}: code and config match byte for byte`);
    }
  }
  console.log('Phase 1 help, transcripts and generated SVG verified.');
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
