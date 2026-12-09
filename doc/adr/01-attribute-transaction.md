# ADR 01 属性处理器与快照事务

**问题。** 同一个属性对不同图形可以有不同含义，且一次设置可能修改多个节点。Phase 1 的白名单、错误和 undo/redo 都要继续工作。

**决策。** `SetEdit.apply` 把冻结后的 `id`、`kind`、`tag` 交给各处理器的 `handles`。零命中使用原有 `withAttribute`。多命中报 `multiple attribute handlers for <id>/<attribute>: <names>`，在候选文档修改前停止。唯一命中者获得 `AttributeEdit.shape` 和 `AttributeEdit.set`，通过这些方法读副本、修改候选文档中的属性。编辑接口在调用返回时失效。

`SnapshotEdit` 成功后才提交候选文档，`History.perform` 成功后才压栈和清空 redo。抛错不会回退到默认处理。重做直接使用成功快照，避免再次触发处理器。

**取舍。** 快照复制耗费内存，但复用 Phase 1 的验证和撤销语义，且能同时覆盖多个子部件的修改。当前图形规模可接受；达到更大文档规模后再测量是否需要增量事务。

**验证。** `ExtensionPoints.test.ts` 覆盖多节点一次撤销、重做不再次调用、冲突及部分修改后异常。`BoxPlugin.test.ts` 覆盖两个实际属性。
