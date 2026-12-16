# SVG 编辑器的插件化重构

高级软件课程 · Lab2 讨论报告 · 第 26 组 · [PDF 版](discussion-26.pdf)

用第一阶段的命令行编辑器画流程图时，我们先画矩形，写上标题，再把两者编成一组。移动整个框只要记住组名，换底色和改标题却得分别找到矩形和文字的 ID。

第二阶段把这种带标题的框做成了 `box` 插件。下面节选了流程图中右侧节点的编辑记录。换底色和改标题用的是同一个名字 `n2`。

```text
create box n2 520 100 160 60 "处理数据"
set n2 fill #f5a623
set n2 label "处理数据 v2"
undo
```

最后一次 `undo` 撤销了改标题的操作。保存后打开 SVG 文件，可以看到标题已经恢复为“处理数据”，矩形仍保留橙色的填充属性。

```xml
<g id="n2" data-kind="box">
  <rect id="n2-rect" x="520" y="100" width="160" height="60" fill="#f5a623"/>
  <text id="n2-label" x="540" y="135">处理数据</text>
</g>
```

## 给分组加上约束

编辑器原本就用组合模式（Composite）组织图形。`Box` 继承 `Group` 后，沿用分组的移动、缩放和嵌套操作。不过，普通分组允许移走任意子图形。如果把 `n2-label` 移走，下一次执行 `set n2 label` 就找不到标题了。因此 `Box` 允许修改标题和删除整个框，但会拒绝单独移走标题或底框。

保存时仍然写出标准的 `g`、`rect` 和 `text`。普通查看器凭这三个元素就能画出流程框。编辑器再通过 `data-kind="box"` 识别它，恢复对标题和底色的操作。

插件未安装时，编辑器给出提示，把框当作普通分组读入。插件已安装、文件却缺少必需的标题时，编辑器会拒绝读入，保留当前文档。后一种情况下若悄悄降级，使用者很可能到下一次改标题时才发现部件缺失。

[流程图编辑记录](transcript/box.txt) · [保存的 SVG](transcript/expected/box.svg) · [复合图形的读回规则](adr/02-box-persistence.md)

---

## 两个阶段的模块依赖

第一阶段，终端读入命令，应用会话负责调度，命令对象修改图形模型。文件读写和浏览器预览也使用这个模型。例如，矩形只负责计算移动后的坐标，命令由终端读入，坐标如何写成 XML 则由读写模块决定。

![图 1　第一阶段的模块依赖](architecture.svg)

*图 1　第一阶段。main 负责组装对象，箭头指向所依赖的模块。*

![图 2　第二阶段的模块依赖](architecture-phase2.svg)

*图 2　第二阶段。左侧的组合根负责选择和加载插件。上方的插件依赖下方的内核接口与图形模型。*

重构保留了从命令到模型的依赖。变化集中在启动阶段。原来创建命令和 SVG 读入器各自新建一个工厂。现在 `main.ts` 把同一个工厂交给两者。`box` 只需注册一次，创建和读回就都能找到它。

[重构前 PlantUML](architecture.puml) · [重构后 PlantUML](architecture-phase2.puml) · [启动入口](../src/main.ts)

---

## 图形工厂的依赖变化

从命令行创建一个矩形，输入的是一串位置参数。从 SVG 读回同一个矩形，输入的是 `x`、`y`、`width`、`height` 等具名属性。第一阶段的两个工厂实例使用同一套构造逻辑。当时只有六种图形，一个 `switch` 就能列出全部构造方法。

![图 3　两版编辑器中创建命令、SVG 读入器与图形工厂的依赖关系](../docs/images/architecture-comparison.svg)

*图 3　图形创建与读回。实线箭头指向所依赖的类或接口，虚线箭头指向所实现的接口。右图以矩形和流程框为例。*

### 从工厂中移出的代码

原来，新增一种图形就要给工厂添一个分支。`box` 还带来一个额外要求。新建时要按宽高生成矩形、计算标题位置，读回时却要保留文件里已有的两个子元素。如果读回时也用新建流程框的默认颜色，刚保存的橙色就会变回蓝色。

重构后，工厂按类型名查找 `ShapeProvider`。对流程框来说，新建时由 `BoxProvider.create` 生成底框和标题，读回时由 `BoxProvider.read` 接收文件中已有的子节点。两条路径最后都调用 `Box.fromParts`，按同一套规则检查部件。

工厂仍要核对返回图形的 ID、类型和 SVG 标签。至于标题该放在哪里、哪个矩形属于这个框，只有插件需要知道。

[第一阶段工厂](https://github.com/SharkerSwag/lab1-svg-editor/blob/final/src/model/ShapeFactory.ts) · [第二阶段工厂](../src/model/ShapeFactory.ts) · [BoxProvider](../src/plugins/shape-box/BoxProvider.ts)

---

## 插件如何接入编辑器

`box` 沿用原来的 `create`、`set` 和 `tree` 命令。它向编辑器注册了一个图形提供者、一个属性处理器和一个树标签。第四个接口 `Command` 留给 `stats`、`dir` 这样的新命令。

| 接口 | 内核的职责 | 插件的职责 |
| --- | --- | --- |
| `ShapeProvider` | 按类型查找并校验图形 | 创建流程框，或从子节点恢复它 |
| `AttributeHandler` | 处理 `set`，维护编辑历史 | 把 `fill` 写入矩形，把 `label` 写入文字 |
| `TreeDecorator` | 遍历树，决定行序和缩进 | 在行尾追加 `(box)` 或 `*` |
| `Command` | 分发、帮助和补全 | 统计图形或列出当前目录 |

`dir` 在新建画布前就能运行。它通过 `DirectoryAccess` 访问目录，实际的文件系统调用交给适配器（Adapter）。测试时换成一个总是报告读取失败的实现，就能稳定地复现错误，检查上一笔编辑是否仍可重做。

### 同一份插件，两种装配方式

我们从同一提交 `763c1ba` 分出两个版本，各自加入相同的 `shape-box` 插件、示例和测试。两次接入对已有文件的修改各有一处。

| 装配方式 | 唯一改动的已有文件 | 何时决定加载哪些插件 |
| --- | --- | --- |
| 代码装配 | `src/assembly/CodePlugins.ts` | 编写启动代码时，模块引用可由编译器检查 |
| 配置装配 | `plugins.config.json` | 启动时，换一份配置就能更换插件组合 |

两种方式都由 `PluginLoader` 加载模块，再交给 `PluginActivator` 注册。假如流程框的图形注册成功，属性处理器却重名了，用户就可能创建出一个改不了标题的框。因此，激活时先暂存全部注册项，查重并核对 `contributes` 清单后才一起生效。若插件在激活时自行写入文件，加载器无法替它撤销这次写入。

### 接入成本

两次接入都没改内核、加载器或已有插件。但搭建这套框架有成本。和第一阶段相比，内核的圈复杂度增加了 94，装配代码增加了 101，插件增加了 120。仅配置装配就要处理找不到模块、缺少默认导出、清单不符等情况。如果一直只用六种内置图形，保留原来的工厂会更简单。

最终版本通过了 112 项 CLI 测试。基础编辑、流程图和新增命令三组会话在两种装配方式下的输出逐字节相同。

[代码装配 68043c8](https://github.com/SharkerSwag/lab1-svg-editor/commit/68043c8) · [配置装配 4923856](https://github.com/SharkerSwag/lab1-svg-editor/commit/4923856) · [注册规则](adr/04-plugin-publication.md) · [分模块指标](../docs/metrics/README.md)

---

## 撤销、重做与保存点

给流程框改标题只会改动一个文字节点。为了检查插件在中途出错时会留下什么，我们写了一个测试处理器，让它一次修改两段文字，写完第一段就抛出异常。

### 把一次 set 作为一个撤销单元

编辑器用命令模式（Command）管理编辑历史。`SetEdit` 先按图形类型和属性名查找处理器。没有插件接手时，沿用原有的属性白名单。多个处理器同时命中时，编辑器会报冲突。若取第一个命中者，调换插件顺序就可能改变同一条命令的含义。

处理器在文档副本上操作。只有执行成功，编辑器才替换当前文档、写入历史并清空重做栈。下面的测试特意在出错前留了一次可以重做的操作。

| 操作 | 第一段文字 | 第二段文字 |
| --- | --- | --- |
| 把第二段从 `old` 改为 `pending` | `old` | `pending` |
| 撤销 | `old` | `old` |
| 同时改两段，写完第一段后抛错 | `old` | `old` |
| 重做 | `old` | `pending` |

失败后，两段文字仍是 `old`。再执行 `redo`，只有第二段恢复为 `pending`。这说明失败的操作既没有留下半次修改，也没有挤掉原本可以重做的那次编辑。

### 星号跟着内容变化

保存流程图后再改标题，`g#n2 (box)` 会变成 `g#n2 (box) *`。两个插件分别追加了类型和修改标记。标题、所在的框以及上层分组都会带星号。撤销回保存时的内容，星号消失，`(box)` 仍在。

最初每打印一行都要重复比较子树，复制分组时还会反复扫描同级 ID。后来改为每次渲染只为保存版本建一次索引，遍历当前树时把差异传给祖先。分组另用集合检查直接子节点的 ID。

| 同组矩形数 | 优化前 | 优化后 |
| ---: | ---: | ---: |
| 400 | 8.44 ms | 2.84 ms |
| 2,400 | 106.56 ms | 12.33 ms |
| 6,000 | 620.36 ms | 27.47 ms |

测试只改分组中间一个矩形的填充色。在同一台机器上预热 3 次，取随后 9 次树渲染的中位数。计时从编辑完成后开始，文档快照的复制开销仍然存在。

[属性事务测试](../tests/ExtensionPoints.test.ts) · [保存点语义](adr/03-tree-dirty.md) · [计时脚本](../scripts/bench-tree.mjs)

---

## VS Code 中的文件标记与大纲

打开 `diagram.svg`，点击大纲里的 `rect#start`，光标会跳到第 3 行。另一个分组里有一段没有 ID 的文字，仍然能从大纲里的 `text` 跳到对应的标签。

![VS Code 大纲中的 rect#start 与第 3 行源码](../docs/images/vscode-svg-outline.png)

### 文件名旁的方括号

扩展激活时通过 `registerFileDecorationProvider` 注册 `SvgBadge`。扩展先检查后缀，再用 `workspace.fs.stat` 区分文件和目录。示例里的 `diagram.svg` 和 `folder.svg` 都以相同的后缀结尾，只有前者旁边出现了 `[]`。

徽标借用了装饰器模式（Decorator）附加显示信息的思路。经典装饰器包装同接口对象并转发调用。这里由扩展返回徽标，VS Code 负责把它画在文件名旁。

### 从源码位置生成大纲

CLI 读入时会给无名元素补 ID。大纲如果沿用这个模型，就会显示源码里找不到的名字。遇到不支持编辑的图形，还会丢掉整份文件的大纲。

大纲沿用树遍历的思路，用 SAX 解析当前文本。`SvgOutline` 保留元素层级和 UTF-16 偏移，`SvgSymbolProvider` 作为适配器（Adapter），将其转换为 VS Code 的 `DocumentSymbol` 和选区。扩展通过 `registerDocumentSymbolProvider` 注册它。编辑中缺少闭合标签时先清空大纲，补全后按新文本重建，避免跳到旧位置。

[VS Code 扩展](https://github.com/SharkerSwag/lab2-vscode-svg-outline) · [示例与设计说明](https://github.com/SharkerSwag/lab2-vscode-svg-outline/blob/main/docs/design.md) · [编辑时缺少闭合标签的界面](../docs/images/vscode-svg-incomplete.png)

---

## 在 DSH 对话中检查 SVG

智能体分两次生成的 SVG，单独看都能用，拼到一起却可能有两个元素用同一个 ID。XML 仍然能解析，按 ID 查找或引用图形时就有了歧义。

我们在 DeepSeek Harness 中加了一条 `/svg-check` 命令。用户在 Web 输入框选中这条命令，输入空格后粘贴 SVG 即可。宿主把文本交给 `SvgCheck`，解析器在遍历元素时记录类型、深度和已出现的 ID。它只读取粘贴的内容，整个过程无需调用模型。

### 一个带标题的矩形

```text
/svg-check <svg><g><rect id="r"/><text>标题</text></g></svg>
```

![DSH 返回 3 个根下元素，最大深度为 3，无重复 ID](../docs/images/dsh-web-valid-svg.png)

这里有四个 XML 元素，结果显示的数量是 3，因为命令只统计根以下的元素。深度从根的第 1 层算起，`g` 在第 2 层，`rect` 和 `text` 在第 3 层。

### 两个元素共用 ID

```text
/svg-check <svg><g id="a"/><path id="a"/></svg>
```

![DSH 返回失败，指出重复 ID 为 a](../docs/images/dsh-web-duplicate-ids.png)

这次 `g` 和 `path` 都用了 `a`。命令返回失败，并在统计结果下方列出 `Duplicate IDs: a`。上面两张截图来自 DSH Web 0.2.2-rc.5。两条命令执行期间，模型请求计数均为零。

这项检查限于 XML 结构、SVG 根元素和 ID。片段即使通过检查，也可能画错位置或颜色。输入上限为 256 KiB，含 DTD 的文档会被拒绝。

[DSH 插件](https://github.com/SharkerSwag/lab2-dsh-svg-check) · [命令注册与解析](https://github.com/SharkerSwag/lab2-dsh-svg-check/blob/main/docs/design.md) · [运行记录](dsh-runtime-demo.txt)

---

## 与 Codex 协作时的几次复查

我们把第一阶段的代码和课程要求交给 Codex，由它参与设计、实现、测试和文档整理。最初的流程图示例跑通后，我们又拿了一份平时使用的 SVG 来试。当时给 Codex 的要求很简单，想看看编辑器能不能处理这份复杂的图。

### 把流程图样例换成实际文件

这份图有 41,851 字节，最深 6 层。VS Code 大纲列出 401 个节点，DSH 只报告了 400 个元素。对照两边的计数规则，差的正是最外面的 `svg`。我们还逐一检查了大纲节点的标签位置和父子范围。给文件副本加上两个同名 ID，DSH 也能指出冲突。

CLI 遇到了没有注册图形提供者的元素，拒绝导入。我们又试了一遍，这次先在原文档中画一个矩形、撤销，再读取那份图。读入失败后执行 `redo`，矩形重新出现。现有实现能保住原文档和编辑历史，但仍无法完整编辑这份图。

### 示例里用的是相对路径

配置装配最初能加载仓库里的示例插件。复查时，Codex 在临时目录里安装了一个只提供 ESM 入口的包，把配置里的相对路径换成包名。程序还没进入插件的 `activate` 就报了错。

我们起初只注意到加载器用了动态 `import()`。再往前看，程序在调用它之前就已经按 CommonJS 的规则查找入口。包里只声明了 `exports.import`，这一步就找不到文件。修正后，程序从配置文件所在目录按 ESM 条件解析包名，测试同时保留了这两种写法。

### 两个版本都会拒绝的文件

```xml
<svg><g id="g" weird="x"><unregistered id="u"/></g></svg>
```

第一阶段先报 `unsupported attribute: weird`。为了让 `box` 在读回时拿到全部子节点，重构中一度把普通分组也改成先读子节点。于是同一份文件首先报错的地方变成了 `unregistered`。后来我们把两条路径分开，普通图形先检查自身属性，复合图形按需读取子树。

如果让 Codex 只检查“错误文件是否被拒绝”，这个回归就会漏掉。我们把原来的第一条报错写进断言，并保留第一阶段程序生成的帮助文本、会话输出和 SVG，供后续版本逐字节比对。

[第一阶段 final](https://github.com/SharkerSwag/lab1-svg-editor/tree/final) · [第二阶段 p2](https://github.com/SharkerSwag/lab1-svg-editor/tree/p2) · [读入测试](../tests/Read.test.ts) · [加载测试](../tests/PluginLoader.test.ts) · [复查记录](quality-review.md)
