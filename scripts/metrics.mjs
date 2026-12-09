import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { SyntaxKind } from 'typescript/unstable/ast';
import { visitEachChild } from 'typescript/unstable/ast/visitor';
import { createVirtualFileSystem } from 'typescript/unstable/fs';
import { API } from 'typescript/unstable/sync';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
const sourceFiles = (revision) => git('ls-tree', '-rz', '--name-only', revision).split('\0')
  .filter((path) => /\.(?:ts|tsx|mjs|js)$/u.test(path) && !path.endsWith('.d.ts'));

const groups = ['内核', '装配处', '插件'];
const scope = (path) => path.startsWith('src/plugins/') ? '插件'
  : path === 'src/main.ts' || path.startsWith('src/assembly/') ? '装配处'
  : path.startsWith('src/') ? '内核'
  : undefined;

const roles = {
  application: '命令注册或编辑会话',
  assembly: '启动装配、插件激活或配置解析',
  cli: '终端输入与启动参数',
  commands: 'CLI 命令及编辑和渲染流程',
  extensions: '插件公开接口',
  io: 'SVG 和命令文件读写或浏览器预览',
  model: 'SVG 领域模型及注册接口',
  plugins: '独立插件实现',
};

const callable = new Set([
  SyntaxKind.FunctionDeclaration, SyntaxKind.FunctionExpression, SyntaxKind.ArrowFunction,
  SyntaxKind.MethodDeclaration, SyntaxKind.Constructor, SyntaxKind.GetAccessor, SyntaxKind.SetAccessor,
]);
const decisions = new Set([
  SyntaxKind.IfStatement, SyntaxKind.ConditionalExpression, SyntaxKind.CaseClause, SyntaxKind.CatchClause,
  SyntaxKind.ForStatement, SyntaxKind.ForInStatement, SyntaxKind.ForOfStatement,
  SyntaxKind.WhileStatement, SyntaxKind.DoStatement,
]);
const shortCircuit = new Set([SyntaxKind.AmpersandAmpersandToken, SyntaxKind.BarBarToken, SyntaxKind.QuestionQuestionToken]);

function complexity(ast) {
  let total = 1;
  const visit = (node) => {
    if ((callable.has(node.kind) && node.body) || decisions.has(node.kind)
      || (node.kind === SyntaxKind.BinaryExpression && shortCircuit.has(node.operatorToken.kind))) {
      total += 1;
    }
    visitEachChild(node, visit);
    return node;
  };
  visit(ast);
  return total;
}

function measure(revision) {
  const paths = sourceFiles(revision);
  const sources = paths.filter((path) => scope(path) !== undefined);
  const root = resolve('.metrics-virtual').replaceAll('\\', '/');
  const config = root + '/tsconfig.json';
  const files = Object.fromEntries(sources.map((path) => [root + '/' + path, git('show', `${revision}:${path}`)]));
  files[config] = JSON.stringify({ files: sources, compilerOptions: { noLib: true, types: [], allowJs: true } });
  const api = new API({ fs: createVirtualFileSystem(files) });
  let snapshot;
  try {
    snapshot = api.updateSnapshot({ openProjects: [config] });
    const program = snapshot.getProject(config)?.program;
    if (program === undefined) { throw new Error(`Cannot open metrics project for ${revision}`); }
    const cli = new Map(sources.map((path) => {
      const absolute = root + '/' + path;
      const ast = program.getSourceFile(absolute);
      if (ast === undefined) { throw new Error(`No AST for ${revision}:${path}`); }
      return [path, { lines: lines(files[absolute]), cc: complexity(ast) }];
    }));
    const vscode = paths.filter((path) => path.startsWith('vscode-extension/'))
      .map((path) => [path, lines(git('show', `${revision}:${path}`))]);
    return { cli, vscode };
  } finally {
    snapshot?.dispose();
    api.close();
  }
}

function lines(source) {
  return source.split(/\r?\n/u).filter((line) => line.trim() !== '').length;
}

function sum(files, group, metric) {
  return [...files.entries()].filter(([path]) => scope(path) === group)
    .reduce((total, [, values]) => total + values[metric], 0);
}

const [baseRef = 'final', targetRef = 'p2', destination] = process.argv.slice(2);
const commit = (ref) => git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim();
const base = commit(baseRef);
const target = commit(targetRef);
const targetTree = git('rev-parse', target + ':src').trim();
const before = measure(base);
const after = measure(target);
const delta = (value) => value > 0 ? `+${value}` : String(value);
const report = [
  '# CLI 重构指标', '',
  `基线 \`${baseRef}\` 对应 \`${base}\`。目标提交的 CLI 源码树为 \`${targetTree}\`。`, '',
  '数据来自指定 Git 提交中的源文件。行数统计非空物理行，包含注释。圈复杂度给每个文件和每个有方法体或函数体的可执行单元各计 1，在此基础上按条件、循环、非 default case、catch、三元和短路运算各加 1。依赖、构建产物、测试和文档不计入 CLI。', '',
  '| 类别 | 基线行数 | 目标行数 | 行数增量 | 基线圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
];
for (const group of groups) {
  const oldLines = sum(before.cli, group, 'lines');
  const newLines = sum(after.cli, group, 'lines');
  const oldCc = sum(before.cli, group, 'cc');
  const newCc = sum(after.cli, group, 'cc');
  report.push(`| ${group} | ${oldLines} | ${newLines} | ${delta(newLines - oldLines)} | ${oldCc} | ${newCc} | ${delta(newCc - oldCc)} |`);
}
report.push('', '## CLI 文件与职责', '',
  '| 文件 | 类别 | 职责 | 基线行数 | 目标行数 | 圈复杂度增量 |', '| --- | --- | --- | ---: | ---: | ---: |');
for (const path of [...new Set([...before.cli.keys(), ...after.cli.keys()])].sort()) {
  const old = before.cli.get(path) ?? { lines: 0, cc: 0 };
  const current = after.cli.get(path) ?? { lines: 0, cc: 0 };
  const role = roles[path.split('/')[1]] ?? 'CLI 程序入口';
  report.push(`| \`${path}\` | ${scope(path)} | ${role}（${basename(path).replace(/\.[^.]+$/u, '')}） | ${old.lines} | ${current.lines} | ${delta(current.cc - old.cc)} |`);
}
report.push('', '## VSCode 扩展（独立统计）', '');
if (after.vscode.length === 0) { report.push('目标提交尚无 VSCode 扩展源码。'); }
else {
  report.push('| 文件 | 非空物理行 |', '| --- | ---: |');
  for (const [path, count] of after.vscode) { report.push(`| \`${path}\` | ${count} |`); }
}
const output = report.join('\n') + '\n';
if (destination === undefined) { process.stdout.write(output); }
else {
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, output);
}
