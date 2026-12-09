# dsh-svg-check

当智能体生成或修改了 SVG，用户可以把片段粘贴到 `/svg-check`，立即看到元素数量、最大深度、类型和重复 id。命令适合确认手工编辑或智能体输出的基本结构，并能区分无效 XML、非 SVG 根和重复 id。它只处理粘贴的内容，不读工作区文件，不调用模型。输入限制为 256 KiB，不接收 DTD。结果是结构检查，不包含 SVG 渲染、样式或完整规范校验。

## 使用

在本目录运行 `npm ci`、`npm test`，然后运行 `npm pack`。在装有 DeepSeek Harness 0.2.2-rc.5 的机器上，将生成的包加入 Web profile。

```powershell
dsh plugin --profile web add ./dsh-svg-check-0.1.0.tgz
dsh web
```

在对话的命令输入处演示。

```text
/svg-check <svg><g><rect id="r"/><text>标题</text></g></svg>
/svg-check <svg><g id="a"/><path id="a"/></svg>
```

第一条返回 3 个子元素、深度 3 和无重复 id。第二条报告重复 id `a`。安装包通过 `dsh.bundle.patch` 声明 Cordis 层，插件的 `apply` 在 `commands` 可用后注册直接面向用户的命令。`SvgCheck` 单独负责解析和统计，宿主适配仅转换文本并返回 success 或 error。

可用 `node scripts/runtime-demo.mjs <安装了 @deepseek-ai/dsh 的 npm prefix>` 运行不消耗模型额度的复现。它用官方 Cordis 和命令服务挂载插件，再通过真实命令注册表调用，通过会话替身接收生命周期事件。见 [实际运行记录](../doc/dsh-runtime-demo.txt)。

官方资料：[DSH 命令注册](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/interaction/commands/README.md) · [插件打包和安装](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md)
