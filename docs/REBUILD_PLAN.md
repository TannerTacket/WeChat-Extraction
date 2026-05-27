# REBUILD_PLAN

## 1. Scope Baseline

本重建计划只覆盖以下边界：

1. Windows packaged EXE
2. 单页向导 UI
3. 单聊会话（sessionId）txt 导出
4. 复用 WeFlow-main 的路径检测、账号检测、key 获取、WCDB 解密、导出能力

明确排除：云同步、HTTP POST、年度报告、朋友圈、媒体高级解析、登录系统、多余 UI。

## 2. Why this plan

1. 已知错误 `retry-sync` 属于旧同步流程，不是核心导出链路，先剥离可立即降低复杂度。
2. 核心能力在 WeFlow-main 已存在，最小移植可显著降低重写风险。
3. packaged-only 能聚焦你最关心的原生资源路径问题。

## 3. Incremental Delivery Plan

### Stage A: Minimal shell + resource diagnostics

目标：先跑起来并可诊断 native 依赖。

任务：

1. 创建最小 Electron 窗口和单页 UI（参考 `设计参考.png`）。
2. 仅接入基础 IPC：`dbpath:autoDetect`、`dbpath:scanWxids`、`key:autoGetDbKey`、`wcdb:testConnection`。
3. 增加启动资源自检：
- `wx_key.dll`
- `wcdb_api.dll`
- `WCDB.dll`
- `SDL2.dll`
- `msvcp140.dll`
- `vcruntime140.dll`

交付物：

- 可运行 EXE
- 资源检查结果（成功/错误码）

### Stage B: Path/account/key/connect pipeline

目标：打通“目录->账号->密钥->连库”

任务：

1. 复用 `dbPathService` 自动检测与账号扫描。
2. 复用 `keyService.autoGetDbKey` 状态流。
3. 增加手动 key 输入兜底与 64 位 hex 校验。
4. 复用 `wcdb:testConnection` 做唯一连库准入。

交付物：

- 自动 key 成功路径
- 自动 key 超时时手动兜底路径

### Stage C: Session selection (private only)

目标：支持选择导出对象（单会话）

任务：

1. 复用 `chat:getSessions` 拉取会话。
2. 前端过滤：
- 排除 `@chatroom`
- 排除 `gh_` 公众号
3. UI 使用昵称/备注展示，提交时只传 `sessionId`。

交付物：

- 单聊会话列表
- 会话选择态

### Stage D: Single-session txt export

目标：完成单聊导出闭环。

任务：

1. 复用 `export:exportSession`（`format: 'txt'`）。
2. 默认输出列：时间、发送者、消息类型、内容。
3. 媒体按占位文本输出，不导出媒体实体。
4. 监听 `export:progress` 更新 UI。

交付物：

- 单会话 txt 文件
- 导出进度提示

### Stage E: Strip non-goals

目标：保证产品最小且无同步遗留。

任务：

1. 删除/禁用同步与 HTTP 入口。
2. 删除/禁用 `retry-sync` 相关调用和 UI 按钮。
3. 移除年度报告/朋友圈/多页导航。

交付物：

- 无同步逻辑路径
- UI 只保留最小流程

## 4. IPC Contract (MVP)

invoke:

1. `dbpath:autoDetect`
2. `dbpath:scanWxids`
3. `key:autoGetDbKey`
4. `wcdb:testConnection`
5. `chat:getSessions`
6. `export:exportSession`

event:

1. `key:dbKeyStatus`
2. `export:progress`

## 5. Error model

统一结构：`{ success:false, code, message, detail? }`

重点错误码：

1. `E_KEY_ACQUIRE_TIMEOUT`
2. `E_KEY_INVALID`
3. `E_WCDB_OPEN_FAILED`
4. `E_SESSION_NOT_FOUND`
5. `E_EXPORT_WRITE_FAILED`
6. `E_RUNTIME_DLL_MISSING`

## 6. Acceptance Criteria (MVP-1)

1. packaged EXE 可启动并显示最小向导。
2. 自动识别微信目录与账号。
3. 自动取 key 成功可继续；失败可手动兜底。
4. 可选择单聊 `sessionId`。
5. 导出产生 UTF-8 txt 文件。
6. 日志不包含 key。
7. 系统中不存在 `retry-sync` 调用路径。

## 7. Implementation sequence control

执行原则：

1. 每个 stage 开工前先说明“为什么改这一步”。
2. 每个 stage 只改最少文件并确保可回归。
3. 若发现与既有代码矛盾，先停下更新文档再继续。
