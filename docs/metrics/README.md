# CLI 重构指标

基线 `final` 对应 `ce6650bfb750ee435a175ba92799d6802c46e7d6`。目标提交的 CLI 源码树为 `1d42ba05334031c42487786496af1ea26c3e97b7`。

数据来自指定 Git 提交中的源文件。行数统计非空物理行，包含注释。圈复杂度给每个文件和每个有方法体或函数体的可执行单元各计 1，在此基础上按条件、循环、非 default case、catch、三元和短路运算各加 1。依赖、构建产物、测试和文档不计入 CLI。

| 类别 | 基线行数 | 目标行数 | 行数增量 | 基线圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 内核 | 1995 | 2210 | +215 | 651 | 745 | +94 |
| 装配处 | 85 | 348 | +263 | 17 | 118 | +101 |
| 插件 | 0 | 348 | +348 | 0 | 120 | +120 |

## CLI 文件与职责

| 文件 | 类别 | 职责 | 基线行数 | 目标行数 | 圈复杂度增量 |
| --- | --- | --- | ---: | ---: | ---: |
| `src/application/CommandRegistry.ts` | 内核 | 命令注册或编辑会话（CommandRegistry） | 24 | 32 | +2 |
| `src/application/EditorApplication.ts` | 内核 | 命令注册或编辑会话（EditorApplication） | 12 | 12 | 0 |
| `src/application/EditorSession.ts` | 内核 | 命令注册或编辑会话（EditorSession） | 67 | 68 | +1 |
| `src/assembly/BuiltinShapes.ts` | 装配处 | 启动装配、插件激活或配置解析（BuiltinShapes） | 0 | 21 | +2 |
| `src/assembly/CodePlugins.ts` | 装配处 | 启动装配、插件激活或配置解析（CodePlugins） | 0 | 9 | +5 |
| `src/assembly/PluginActivator.ts` | 装配处 | 启动装配、插件激活或配置解析（PluginActivator） | 0 | 64 | +21 |
| `src/assembly/PluginLoader.ts` | 装配处 | 启动装配、插件激活或配置解析（PluginLoader） | 0 | 121 | +47 |
| `src/assembly/PluginManifest.ts` | 装配处 | 启动装配、插件激活或配置解析（PluginManifest） | 0 | 36 | +21 |
| `src/cli/Cli.ts` | 内核 | 终端输入与启动参数（Cli） | 64 | 64 | 0 |
| `src/cli/CliOptions.ts` | 内核 | 终端输入与启动参数（CliOptions） | 44 | 57 | +7 |
| `src/cli/CommandParser.ts` | 内核 | 终端输入与启动参数（CommandParser） | 44 | 44 | 0 |
| `src/commands/AddToCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（AddToCommand） | 14 | 14 | 0 |
| `src/commands/AddToEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（AddToEdit） | 11 | 11 | 0 |
| `src/commands/AttributeHandler.ts` | 内核 | CLI 命令及编辑和渲染流程（AttributeHandler） | 0 | 17 | +1 |
| `src/commands/BackCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（BackCommand） | 14 | 14 | 0 |
| `src/commands/CanvasCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（CanvasCommand） | 19 | 19 | 0 |
| `src/commands/Command.ts` | 内核 | CLI 命令及编辑和渲染流程（Command） | 6 | 7 | 0 |
| `src/commands/CommandArguments.ts` | 内核 | CLI 命令及编辑和渲染流程（CommandArguments） | 7 | 7 | 0 |
| `src/commands/CommandContext.ts` | 内核 | CLI 命令及编辑和渲染流程（CommandContext） | 13 | 14 | 0 |
| `src/commands/CreateCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（CreateCommand） | 22 | 23 | +1 |
| `src/commands/CreateShapeEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（CreateShapeEdit） | 18 | 19 | +1 |
| `src/commands/DeleteCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（DeleteCommand） | 14 | 14 | 0 |
| `src/commands/DeleteEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（DeleteEdit） | 10 | 10 | 0 |
| `src/commands/FrontCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（FrontCommand） | 14 | 14 | 0 |
| `src/commands/GroupCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（GroupCommand） | 14 | 14 | 0 |
| `src/commands/GroupEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（GroupEdit） | 10 | 10 | 0 |
| `src/commands/HelpCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（HelpCommand） | 43 | 20 | +1 |
| `src/commands/History.ts` | 内核 | CLI 命令及编辑和渲染流程（History） | 39 | 39 | 0 |
| `src/commands/InitCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（InitCommand） | 18 | 18 | 0 |
| `src/commands/MoveCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（MoveCommand） | 15 | 15 | 0 |
| `src/commands/MoveEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（MoveEdit） | 12 | 17 | +2 |
| `src/commands/ReadCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（ReadCommand） | 14 | 14 | 0 |
| `src/commands/RedoCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（RedoCommand） | 13 | 13 | 0 |
| `src/commands/ReorderEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（ReorderEdit） | 11 | 11 | 0 |
| `src/commands/SaveCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（SaveCommand） | 14 | 14 | 0 |
| `src/commands/ScaleCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（ScaleCommand） | 15 | 15 | 0 |
| `src/commands/ScaleEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（ScaleEdit） | 10 | 10 | 0 |
| `src/commands/SetCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（SetCommand） | 14 | 19 | 0 |
| `src/commands/SetEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（SetEdit） | 12 | 47 | +9 |
| `src/commands/ShowCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（ShowCommand） | 24 | 24 | 0 |
| `src/commands/SnapshotEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（SnapshotEdit） | 29 | 30 | +1 |
| `src/commands/TreeCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（TreeCommand） | 15 | 14 | 0 |
| `src/commands/TreeDecorator.ts` | 内核 | CLI 命令及编辑和渲染流程（TreeDecorator） | 0 | 14 | +1 |
| `src/commands/TreeRenderer.ts` | 内核 | CLI 命令及编辑和渲染流程（TreeRenderer） | 19 | 46 | +16 |
| `src/commands/UndoCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（UndoCommand） | 13 | 13 | 0 |
| `src/commands/UndoableEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（UndoableEdit） | 4 | 4 | 0 |
| `src/commands/UngroupCommand.ts` | 内核 | CLI 命令及编辑和渲染流程（UngroupCommand） | 14 | 14 | 0 |
| `src/commands/UngroupEdit.ts` | 内核 | CLI 命令及编辑和渲染流程（UngroupEdit） | 10 | 10 | 0 |
| `src/extensions/Plugin.ts` | 内核 | 插件公开接口（Plugin） | 0 | 4 | +1 |
| `src/extensions/PluginContext.ts` | 内核 | 插件公开接口（PluginContext） | 0 | 12 | +1 |
| `src/io/BrowserLauncher.ts` | 内核 | SVG 和命令文件读写或浏览器预览（BrowserLauncher） | 15 | 15 | 0 |
| `src/io/CommandFile.ts` | 内核 | SVG 和命令文件读写或浏览器预览（CommandFile） | 8 | 8 | 0 |
| `src/io/FileDocumentStorage.ts` | 内核 | SVG 和命令文件读写或浏览器预览（FileDocumentStorage） | 47 | 47 | 0 |
| `src/io/LivePreview.ts` | 内核 | SVG 和命令文件读写或浏览器预览（LivePreview） | 90 | 90 | 0 |
| `src/io/PreviewPage.ts` | 内核 | SVG 和命令文件读写或浏览器预览（PreviewPage） | 23 | 23 | 0 |
| `src/io/PreviewScript.ts` | 内核 | SVG 和命令文件读写或浏览器预览（PreviewScript） | 130 | 130 | 0 |
| `src/io/PreviewSnapshot.ts` | 内核 | SVG 和命令文件读写或浏览器预览（PreviewSnapshot） | 26 | 26 | 0 |
| `src/io/SvgReader.ts` | 内核 | SVG 和命令文件读写或浏览器预览（SvgReader） | 132 | 141 | +6 |
| `src/io/SvgSerializer.ts` | 内核 | SVG 和命令文件读写或浏览器预览（SvgSerializer） | 33 | 34 | +1 |
| `src/io/Translation.ts` | 内核 | SVG 和命令文件读写或浏览器预览（Translation） | 26 | 26 | 0 |
| `src/io/XmlEscaper.ts` | 内核 | SVG 和命令文件读写或浏览器预览（XmlEscaper） | 15 | 15 | 0 |
| `src/io/XmlValidator.ts` | 内核 | SVG 和命令文件读写或浏览器预览（XmlValidator） | 40 | 40 | 0 |
| `src/main.ts` | 装配处 | CLI 程序入口（main） | 85 | 97 | +5 |
| `src/model/Circle.ts` | 内核 | SVG 领域模型及注册接口（Circle） | 27 | 27 | 0 |
| `src/model/CliShapeInput.ts` | 内核 | SVG 领域模型及注册接口（CliShapeInput） | 13 | 13 | 0 |
| `src/model/DocumentStorage.ts` | 内核 | SVG 领域模型及注册接口（DocumentStorage） | 6 | 6 | 0 |
| `src/model/DocumentView.ts` | 内核 | SVG 领域模型及注册接口（DocumentView） | 7 | 7 | 0 |
| `src/model/Ellipse.ts` | 内核 | SVG 领域模型及注册接口（Ellipse） | 35 | 35 | 0 |
| `src/model/Group.ts` | 内核 | SVG 领域模型及注册接口（Group） | 42 | 56 | +6 |
| `src/model/Line.ts` | 内核 | SVG 领域模型及注册接口（Line） | 35 | 35 | 0 |
| `src/model/LoadedDocument.ts` | 内核 | SVG 领域模型及注册接口（LoadedDocument） | 5 | 5 | 0 |
| `src/model/NamedRegistry.ts` | 内核 | SVG 领域模型及注册接口（NamedRegistry） | 0 | 19 | +10 |
| `src/model/Numbers.ts` | 内核 | SVG 领域模型及注册接口（Numbers） | 28 | 28 | 0 |
| `src/model/Rect.ts` | 内核 | SVG 领域模型及注册接口（Rect） | 37 | 37 | 0 |
| `src/model/Shape.ts` | 内核 | SVG 领域模型及注册接口（Shape） | 92 | 99 | +6 |
| `src/model/ShapeFactory.ts` | 内核 | SVG 领域模型及注册接口（ShapeFactory） | 49 | 65 | +11 |
| `src/model/ShapeInput.ts` | 内核 | SVG 领域模型及注册接口（ShapeInput） | 6 | 6 | 0 |
| `src/model/ShapeProvider.ts` | 内核 | SVG 领域模型及注册接口（ShapeProvider） | 0 | 12 | +1 |
| `src/model/StructureEditor.ts` | 内核 | SVG 领域模型及注册接口（StructureEditor） | 75 | 76 | +1 |
| `src/model/SvgDocument.ts` | 内核 | SVG 领域模型及注册接口（SvgDocument） | 114 | 128 | +7 |
| `src/model/SvgShapeInput.ts` | 内核 | SVG 领域模型及注册接口（SvgShapeInput） | 12 | 12 | 0 |
| `src/model/Text.ts` | 内核 | SVG 领域模型及注册接口（Text） | 28 | 28 | 0 |
| `src/plugins/builtin-shapes/CircleProvider.ts` | 插件 | 独立插件实现（CircleProvider） | 0 | 12 | +3 |
| `src/plugins/builtin-shapes/EllipseProvider.ts` | 插件 | 独立插件实现（EllipseProvider） | 0 | 12 | +3 |
| `src/plugins/builtin-shapes/GroupProvider.ts` | 插件 | 独立插件实现（GroupProvider） | 0 | 11 | +2 |
| `src/plugins/builtin-shapes/LineProvider.ts` | 插件 | 独立插件实现（LineProvider） | 0 | 12 | +3 |
| `src/plugins/builtin-shapes/RectProvider.ts` | 插件 | 独立插件实现（RectProvider） | 0 | 12 | +3 |
| `src/plugins/builtin-shapes/TextProvider.ts` | 插件 | 独立插件实现（TextProvider） | 0 | 12 | +3 |
| `src/plugins/dir/DirCommand.ts` | 插件 | 独立插件实现（DirCommand） | 0 | 25 | +13 |
| `src/plugins/dir/DirPlugin.ts` | 插件 | 独立插件实现（DirPlugin） | 0 | 9 | +2 |
| `src/plugins/dir/DirectoryAccess.ts` | 插件 | 独立插件实现（DirectoryAccess） | 0 | 8 | +1 |
| `src/plugins/dir/NodeDirectoryAccess.ts` | 插件 | 独立插件实现（NodeDirectoryAccess） | 0 | 11 | +4 |
| `src/plugins/dir/index.ts` | 插件 | 独立插件实现（index） | 0 | 4 | +1 |
| `src/plugins/shape-box/Box.ts` | 插件 | 独立插件实现（Box） | 0 | 45 | +25 |
| `src/plugins/shape-box/BoxAttributes.ts` | 插件 | 独立插件实现（BoxAttributes） | 0 | 22 | +7 |
| `src/plugins/shape-box/BoxPlugin.ts` | 插件 | 独立插件实现（BoxPlugin） | 0 | 12 | +2 |
| `src/plugins/shape-box/BoxProvider.ts` | 插件 | 独立插件实现（BoxProvider） | 0 | 25 | +3 |
| `src/plugins/shape-box/BoxTypeLabel.ts` | 插件 | 独立插件实现（BoxTypeLabel） | 0 | 7 | +3 |
| `src/plugins/shape-box/index.ts` | 插件 | 独立插件实现（index） | 0 | 4 | +1 |
| `src/plugins/stats/StatsCommand.ts` | 插件 | 独立插件实现（StatsCommand） | 0 | 29 | +10 |
| `src/plugins/stats/StatsPlugin.ts` | 插件 | 独立插件实现（StatsPlugin） | 0 | 8 | +2 |
| `src/plugins/stats/index.ts` | 插件 | 独立插件实现（index） | 0 | 4 | +1 |
| `src/plugins/tree-star/ModifiedStar.ts` | 插件 | 独立插件实现（ModifiedStar） | 0 | 52 | +25 |
| `src/plugins/tree-star/TreeStarPlugin.ts` | 插件 | 独立插件实现（TreeStarPlugin） | 0 | 8 | +2 |
| `src/plugins/tree-star/index.ts` | 插件 | 独立插件实现（index） | 0 | 4 | +1 |

## VSCode 扩展（独立统计）

| 文件 | 非空物理行 |
| --- | ---: |
| `vscode-extension/src/SvgBadge.ts` | 13 |
| `vscode-extension/src/SvgOutline.ts` | 39 |
| `vscode-extension/src/SvgSymbolProvider.ts` | 18 |
| `vscode-extension/src/extension.ts` | 9 |
| `vscode-extension/src/test/SvgOutline.test.ts` | 30 |
| `vscode-extension/src/test/WorkbenchCapture.ts` | 71 |
| `vscode-extension/src/test/host.ts` | 87 |
