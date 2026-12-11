# Lab2 插件实践与插件式重构

Phase 2 包含 [VSCode 扩展](https://github.com/SharkerSwag/lab2-vscode-svg-outline)、本仓库的 SVG CLI 重构，以及 [DSH SVG 检查插件](https://github.com/SharkerSwag/lab2-dsh-svg-check)。讨论材料和复核过程见 [第 26 组讨论文档](discussion-26.md) 与 [工程复核记录](quality-review.md)。[Phase 1 说明和实现](https://github.com/SharkerSwag/lab1-svg-editor/tree/final) 保留在 `final` 标签。

## 启动与验收

使用 Node.js 24，先在仓库根执行 `npm ci` 和 `npm run build`。

| 启动方式 | 命令 | 插件选择 |
| --- | --- | --- |
| Phase 1 兼容模式 | `node dist/src/main.js` 或追加 `--builtin-only` | 19 条命令和六种图形 |
| A 代码装配 | `node dist/src/main.js --code-plugins` | `src/assembly/CodePlugins.ts` |
| B 配置装配 | `node dist/src/main.js --config plugins.config.json` | 配置中的有序模块列表 |

代码装配显式选定插件对象、清单和 options；包的索引文件导出同一个实现用于配置装配。配置装配在编译后使用 `dist/src/plugins`。每个可选插件可在配置中单独启用或禁用。

```json
{
  "plugins": [
    { "module": "./dist/src/plugins/stats" },
    { "module": "./dist/src/plugins/dir", "enabled": false }
  ]
}
```

相对路径以配置文件所在目录为准，也可使用已安装包名。配置加载按 Node ESM 条件解析，包括只有 `exports.import` 的包，同时兼容相对目录入口。每行支持可选布尔值 `enabled` 和原样传给 `activate` 的 JSON `options`。跳过的行不解析模块，缺省 `enabled` 为启用。包清单中 `contributes` 的 `shapes`、`commands`、`decorators` 和 `attributes` 分别声明名称集合，缺省为空。插件诊断写到标准错误，主 CLI 继续启动。错误格式、失败回滚和内部依赖求值失败由 `tests/PluginLoader.test.ts` 覆盖。

执行 `npm test` 运行 CLI 测试。执行 `npm run verify:transcripts` 回放基础、box 和新增命令会话，比较代码装配和配置装配的实际字节。输入在 `examples/` 与 `doc/transcript/`，固定输出与 SVG 在 [expected](transcript/expected/)。基础 golden 由独立的 `final` 检出生成。dir 回放在同一个内容固定的临时目录进行，日志由父进程捕获。

## 扩展点清单

| 内核接口 | 调用位置 | 实现 | 缺省 | 契约错误 |
| --- | --- | --- | --- | --- |
| `ShapeProvider` | `src/model/ShapeFactory.ts` 的 `create`、`fromSvg`；`src/io/SvgReader.ts` 的 `readShape` | 六种内置提供者和 `BoxProvider` | 六种内置图形可用；创建未知类型报错；未安装 box 读回普通 g 并警告 | 参数或结构错误拒绝本次操作；错误 id、kind 或标签报 `invalid result from shape provider` |
| `Command` | `src/application/CommandRegistry.ts` 的 `execute`、`complete` 和 `helpLines` | 19 条内置命令及 `StatsCommand`、`DirCommand` | 缺失时不列出帮助和补全，调用报 `error: unknown command: <name>` | 重名拒绝整个插件，参数错误由命令报告 `usage` |
| `TreeDecorator` | `src/commands/TreeRenderer.ts` 的 `suffix` | `BoxTypeLabel`、`ModifiedStar` | 树文本保持 Phase 1 字节输出 | 空或跨行标签报 `error: invalid tree suffix: <name>` |
| `AttributeHandler` | `src/commands/SetEdit.ts` 的 `apply` | `BoxAttributes` 的 `fill` 和 `label` | 使用 `withAttribute` 按原白名单处理 | 多命中拒绝；处理异常丢弃候选文档，保留 undo/redo |

内核依赖上述接口或模型抽象。可选插件依赖公开接口与形状模型。配置文件读取、动态导入和装配位于 `src/assembly/`。装配层是唯一直接选取具体插件的运行代码。

## 架构对照与验收证据

- [Phase 1 PlantUML](architecture.puml) · [Phase 1 图](architecture.svg) · [Phase 2 PlantUML](architecture-phase2.puml) · [Phase 2 图](architecture-phase2.svg)。原来的类型 switch 和固定帮助清单被注册目录替代。Command 和 Composite 延续，新增提供者、树装饰以及文件系统适配器。
- `dir` 的客户端 `DirCommand` 依赖目标接口 `DirectoryAccess`，`NodeDirectoryAccess` 适配 Node 的 `process.cwd` 和 `readdirSync`，测试替身实现同一接口。目录先于其他项目，两组内各按确定的字符串次序排序，标记和名字以两个空格分隔。隐藏项正常列出。符号链接及其他非目录直接项显示为 `[FILE]`，不会跟随链接或递归。目录访问与文档会话独立。
- A 接入 box 的提交为 `68043c8`，B 接入为 `4923856`（分支 `phase2-box-config-demo`）。两者从同一接入前提交 `763c1ba` 开始。用下述命令核对整体差异和既有运行代码。
- [指标](../docs/metrics/README.md) 由 `node scripts/metrics.mjs final p2` 从 Git 历史生成。VSCode 扩展独立列出。
- [VSCode 安装与扩展分析](../vscode-extension/README.md) · [实际 Explorer 截图](../docs/images/vscode-svg-badge.png) · [大纲定位截图](../docs/images/vscode-svg-outline.png) · [不完整 XML 时的实际大纲](../docs/images/vscode-svg-incomplete.png)。

```bash
git diff --name-status 68043c8^ 68043c8
git diff --name-status 4923856^ 4923856
git diff 68043c8^ 68043c8 -- src/application src/cli src/commands src/model src/io src/extensions src/plugins ':(exclude)src/plugins/shape-box'
git diff 4923856^ 4923856 -- src ':(exclude)src/plugins/shape-box'
```

A 的运行代码变更是新增 box 包与修改 `src/assembly/CodePlugins.ts`。B 的变更是新增同一个包并修改 `plugins.config.json`。两次还新增相同的 box 测试和输入会话。新增名称及入口均未进入加载器。

## 设计决策记录

1. [属性处理和快照事务](adr/01-attribute-transaction.md)
2. [复合类型读回和不变量](adr/02-box-persistence.md)
3. [保存点和树标签](adr/03-tree-dirty.md)
4. [清单校验与原子发布](adr/04-plugin-publication.md)
