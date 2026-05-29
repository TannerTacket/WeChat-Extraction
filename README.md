# WeChat-Core-Extraction

基于 `WeFlow-main` 最小化重建的 Windows 桌面工具，仅保留一个核心能力：
导出本机微信单聊会话为明文 `txt` 文件（按指定会话导出，不做全量导出）。

**前提说明：**本项目是基于[WeFlow](https://github.com/hicccc77/WeFlow)的基础上进行的修改，仅提取并修改了导出功能。

## 0. 当前决策快照（已确认）

- 平台范围：`Windows`（MVP 先锁定 Windows）
- 运行形态：仅保证 `packaged EXE` 可用（`dev` 不纳入验收）
- 数据范围：按单个会话导出，不是当前账号下全部会话
- 会话标识：以 `sessionId` 为唯一主键，UI 只作为展示层
- 会话类型：先只做单聊，不做群聊
- 导出格式：`UTF-8 .txt`
- 密钥策略：自动获取失败时允许手动输入 64 位 hex key 兜底
- 前置条件：自动取 key 前用户需手动打开并登录微信；工具不主动结束微信进程
- 安全约束：不打印、不保存、不上传数据库 key；key 不写日志；不改 `wx_key.dll` 内部逻辑

## 1. 项目目标文档

### 1.1 项目目标

构建一个最小、稳定、可打包运行的 Electron 工具，复用 `WeFlow-main` 已验证链路，完成：

1. 自动检测微信数据目录（Windows）
2. 检测账号目录并让用户选择账号
3. 自动获取数据库 key（失败可手动输入）
4. 复用 WCDB/SQLite 解密读取能力
5. 选择一个单聊会话（`sessionId`）导出为明文 `txt`

### 1.2 设计原则

1. 不从零重写 WeFlow 核心解密逻辑
2. 先复用、再裁剪，避免跨层重构
3. 每一步小改、可运行、可回归
4. 优先 packaged 运行稳定性

### 1.3 已知问题纳入目标

当前已知问题：

- `Failed to acquire database key automatically: Timeout while waiting for db key`
- UI 报：`Error invoking remote method 'retry-sync'`

诊断结论：

- `retry-sync` 来自 `WeChat-Extraction` 旧流程（云同步步骤），不在 `WeFlow-main` 主干 IPC 中。
- 本项目将删除云同步相关流程与 IPC，直接消除此错误源。

## 2. 非目标功能列表

以下功能在 MVP 中明确不做：

1. 云同步
2. HTTP POST
3. 年度报告
4. 朋友圈
5. 图片/视频高级解析
6. 登录账号系统
7. 多余 UI 页面（多路由、统计页、社交页等）
8. 群聊导出
9. 多会话批量导出
10. dev 模式适配与调试体验优化

## 3. 核心调用链图

### 3.1 主链路（MVP）

```text
Renderer(单页向导)
  -> preload IPC bridge
    -> main IPC handlers
      -> dbPathService.autoDetect/scanWxids
      -> keyService.autoGetDbKey
      -> wcdbService(testConnection/open/getSessions/getMessages)
        -> wcdbWorker
          -> wcdbCore (加载 wcdb_api.dll + WCDB.dll/SDL2.dll)
      -> exportService.exportSessionToTxt
        -> 写出 UTF-8 txt
```

### 3.2 关键步骤

1. 目录检测：`dbpath:autoDetect` -> `dbpath:scanWxids`
2. 密钥获取：`key:autoGetDbKey`（状态事件 `key:dbKeyStatus`）
3. 连接校验：`wcdb:testConnection`
4. 会话加载：`chat:getSessions`（UI 过滤单聊）
5. 单会话导出：`export:exportSession`（`format: 'txt'`）

## 4. 原生资源目录规范（packaged）

## 4.1 包内资源根

约定 packaged 时主资源根为：

- `resourcesPath = join(process.resourcesPath, 'resources')`

与 `WeFlow-main` 一致：`extraResources` 将仓库 `resources/` 拷贝到包内 `resources/resources/`。

## 4.2 目录规范

```text
<exe_dir>/resources/
  resources/
    key/win32/x64/wx_key.dll
    wcdb/win32/x64/wcdb_api.dll
    wcdb/win32/x64/WCDB.dll
    wcdb/win32/x64/SDL2.dll
    wedecrypt/win32/x64/weflow-image-native-win32-x64.node
    runtime/win32/msvcp140.dll
    runtime/win32/vcruntime140.dll
```

注：`msvcp140.dll` / `vcruntime140.dll` 在 WeFlow 打包中通过 `win.extraFiles` 额外复制到应用根目录；MVP 继续沿用该策略。

## 4.3 组件加载规则

1. `wx_key.dll`
- 首选：`process.resourcesPath/resources/key/win32/x64/wx_key.dll`
- 环境变量覆盖：`WX_KEY_DLL_PATH`

2. WCDB
- 首选：`<resourcesPath>/wcdb/win32/x64/wcdb_api.dll`
- 同目录预加载依赖：`WCDB.dll`、`SDL2.dll`
- 可通过 `WCDB_RESOURCES_PATH` 指定根路径

3. wedecrypt
- 本 MVP 不走媒体导出链路，默认不启用
- 仅保留目录规范，后续如恢复媒体导出再启用

## 4.4 启动自检建议

主进程启动时执行一次“资源存在性检查”（仅检查存在与可访问）：

- `wx_key.dll` 存在
- `wcdb_api.dll/WCDB.dll/SDL2.dll` 存在
- `msvcp140.dll/vcruntime140.dll` 存在

失败直接返回明确错误码，不进入导出流程。

## 5. IPC 通道设计

## 5.1 Renderer -> Main (`invoke`)

1. `dbpath:autoDetect` -> `{ success, path?, error? }`
2. `dbpath:scanWxids`(rootPath) -> `WxidInfo[]`
3. `key:autoGetDbKey` -> `{ success, key?, error? }`
4. `wcdb:testConnection`(dbPath, hexKey, wxid) -> `{ success, error? }`
5. `chat:getSessions` -> `{ success, sessions?, error? }`
6. `export:exportSession`(sessionId, outputPath, options) -> `{ success, error? }`
7. `dialog:selectOutputFile`（可选）

## 5.2 Main -> Renderer (`event`)

1. `key:dbKeyStatus` -> `{ message, level }`
2. `export:progress` -> `{ phase, current, total, ... }`

## 5.3 约束

1. 不新增 `retry-sync`、`start-sync`、HTTP 相关 IPC
2. key 不通过日志事件回传
3. key 仅在内存中短期使用，连接校验完成后不写持久日志

## 6. 错误码设计

统一返回结构：

```ts
{ success: false, code: string, message: string, detail?: string }
```

建议错误码：

1. `E_PATH_NOT_FOUND`：微信数据目录不存在或不可访问
2. `E_ACCOUNT_NOT_FOUND`：未发现有效账号目录
3. `E_KEY_DLL_MISSING`：`wx_key.dll` 缺失
4. `E_KEY_ACQUIRE_TIMEOUT`：自动取 key 超时
5. `E_KEY_INVALID`：key 非 64 位 hex 或连接校验失败
6. `E_WCDB_DLL_MISSING`：`wcdb_api.dll` 或依赖缺失
7. `E_WCDB_OPEN_FAILED`：WCDB 打开失败
8. `E_SESSION_NOT_FOUND`：指定 `sessionId` 不存在或非单聊
9. `E_EXPORT_WRITE_FAILED`：txt 写出失败
10. `E_RUNTIME_DLL_MISSING`：`msvcp140.dll` / `vcruntime140.dll` 缺失
11. `E_INTERNAL`：未分类内部错误

映射规则：

- 原始异常保留在 `detail`（不含敏感信息）
- UI 展示 `message`，调试模式才显示 `detail`

## 7. 分阶段重建计划

> 每一步修改前先解释原因；每步完成后必须可运行或可回归。

### Phase 0：最小骨架与资源自检

目标：搭建单页壳层和最小 IPC，先确保 packaged 资源路径可诊断。

动作：

1. 建立最小窗口 + 单页 UI（参考 `设计参考.png` 风格）
2. 接入 `dbpath:*`、`key:autoGetDbKey`、`wcdb:testConnection` 最小 IPC
3. 增加资源自检（仅检查存在）

完成判据：

- EXE 启动可见向导页
- 能输出资源自检结果（通过/失败码）

### Phase 1：账号与密钥打通

目标：打通“路径 -> 账号 -> key -> 连接校验”。

动作：

1. 复用 `dbPathService` 自动检测和账号扫描
2. 复用 `keyService.autoGetDbKey`（保留手动输入兜底）
3. 复用 `wcdb:testConnection`

完成判据：

- 自动获取 key 成功可连库
- 自动失败可手动输入后连库
- 全程 key 不写日志

### Phase 2：单聊会话选择

目标：选择 `sessionId`（仅单聊）。

动作：

1. 复用 `chat:getSessions`
2. 前端按规则过滤：非 `@chatroom`、非公众号
3. 以 `sessionId` 作为最终导出参数

完成判据：

- 可见单聊会话列表
- 选中后保存到内存态，不做复杂状态持久化

### Phase 3：TXT 导出最小闭环

目标：完成单会话 `txt` 导出。

动作：

1. 复用 `export:exportSession` + `format: 'txt'`
2. 固定导出列最小集（时间/发送者/类型/内容）
3. 媒体仅占位，不导出媒体实体

完成判据：

- 指定会话导出成功
- 生成 UTF-8 txt，可直接打开阅读

### Phase 4：清理与封板

目标：去除非目标依赖与入口，封板发布首版。

动作：

1. 禁用云同步/HTTP/报告/朋友圈相关路由与 IPC
2. 移除 `retry-sync` 相关 UI 路径
3. 补充错误码映射与异常文案

完成判据：

- UI 不再出现同步相关按钮与报错入口
- 已知 `retry-sync` 报错不再可能触发

## 8. 第一个最小可运行版本（MVP）验收标准

1. Windows packaged EXE 可启动
2. 能自动检测微信目录与账号
3. 能自动获取 key；失败时可手动输入 key 并校验
4. 能列出单聊会话并选择一个 `sessionId`
5. 能导出该会话为 UTF-8 txt
6. 导出文本包含：时间、发送者、消息类型、内容
7. 媒体消息以占位文本呈现（如 `[图片]`）
8. 不存在 `retry-sync` 调用路径
9. 日志中不出现数据库 key 明文
10. 不修改 `wx_key.dll` 二进制或内部逻辑

## 9. 风险与缓解

1. 自动取 key 超时（高频）
- 缓解：保留手动 key 兜底 + 前置状态提示（需已登录微信）

2. packaged 资源路径偏差
- 缓解：Phase 0 做启动自检并给出明确错误码

3. 误引用旧项目 `retry-sync` 流程
- 缓解：明确以 `WeFlow-main` 为核心来源，旧流程仅作 UI 参考

## 10. 安全与合规约束（强制）

1. 禁止打印/保存/上传数据库 key
2. 禁止 key 写入日志
3. 禁止改写 `wx_key.dll` 内部逻辑
4. 只做最小增量修改，不一次性大改
5. 每次修改前先说明原因
