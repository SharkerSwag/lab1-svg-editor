# SVG 编辑器 · Lab2 插件实践

高级软件课程第 26 组的小组 Lab。项目包含 SVG 命令行编辑器的插件式重构、VSCode 扩展和 DeepSeek Harness 插件。

**[Lab2 提交版本 `p2`](https://github.com/SharkerSwag/lab1-svg-editor/tree/p2)** · [第 26 组讨论文档](https://github.com/SharkerSwag/lab1-svg-editor/blob/p2/doc/discussion-26.md)

| 部分 | 可以体验什么 | 入口 |
| --- | --- | --- |
| VSCode 扩展 | Explorer 给 SVG 文件加 `[]`，原生大纲可展开并跳转源码 | [安装与演示](https://github.com/SharkerSwag/lab1-svg-editor/tree/p2/vscode-extension) · [运行截图](https://github.com/SharkerSwag/lab1-svg-editor/blob/p2/docs/images/vscode-svg-outline.png) |
| SVG CLI 重构 | 通过插件增加 `box`、`stats`、`dir`、属性处理和结构树标签 | [架构与验收](https://github.com/SharkerSwag/lab1-svg-editor/blob/p2/doc/README.md) |
| DeepSeek Harness 插件 | `/svg-check` 检查粘贴的 SVG，统计元素和嵌套深度，报告重复 ID | [安装说明](https://github.com/SharkerSwag/lab1-svg-editor/tree/p2/dsh-plugin) · [运行记录](https://github.com/SharkerSwag/lab1-svg-editor/blob/p2/doc/dsh-runtime-demo.txt) |

## 运行 Lab2 命令行编辑器

在已克隆的仓库中使用 Node.js 24，检出课程提交版本并启用代码装配。

```powershell
git switch --detach p2
npm ci
npm run build
node dist/src/main.js --code-plugins
```

进入 `svg>` 后可以体验创建复合图形、统计和撤销。

```text
init
create box n1 120 100 160 60 "开始"
set n1 fill #f5a623
set n1 label "处理数据"
tree
stats
undo
tree
```

配置装配使用 `node dist/src/main.js --config plugins.config.json`。在 `p2` 运行 `npm test` 检查 CLI，运行 `npm run verify:transcripts` 对照两种装配的会话输出。设计取舍、Git 差异和代码指标见 [CLI 验收文档](https://github.com/SharkerSwag/lab1-svg-editor/blob/p2/doc/README.md)。

## Lab1 个人作业

原始 SVG 命令行编辑器与浏览器预览的提交版本是 [`final`](https://github.com/SharkerSwag/lab1-svg-editor/tree/final)。运行命令、示例和实验报告见 [Lab1 README](https://github.com/SharkerSwag/lab1-svg-editor/blob/final/README.md)。
