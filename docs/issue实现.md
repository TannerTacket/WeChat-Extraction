下面是按 `REBUILD_PLAN` 的 Stage A-E 严格排序的 8 个垂直切片 issue（6-10 范围内）。

### 1) [Stage A] 最小单页向导可打包启动
- 类型：`AFK`
- 依赖：`None`
- 用户故事：启动 EXE 后可进入最小流程入口
- 目标：交付可启动的 Windows packaged 应用，显示单页向导骨架（路径、账号、密钥、导出）。
- 涉及文件：
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)（待创建）
  - [electron/preload.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/preload.ts)（待创建）
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)（待创建）
  - [src/main.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/main.tsx)（待创建）
  - [package.json](e:/F/研究生资料/项目/WeChat-Core-Extraction/package.json)（待创建）
- 验收标准：
  - 可生成 `win-unpacked` 并启动 EXE。
  - 仅单页向导，无多路由业务页。
- 不允许做的事：
  - 引入云同步/HTTP/报告/朋友圈入口。
  - 提前实现复杂业务逻辑。
- 如何测试：
  - 执行打包命令，运行 EXE，确认界面可用且只有单页向导。

### 2) [Stage A] 原生资源自检闭环（含错误码）
- 类型：`AFK`
- 依赖：`1`
- 用户故事：启动时立刻知道 native 依赖是否可用
- 目标：启动时检查关键原生文件存在性，并在 UI 回显结构化错误码。
- 涉及文件：
  - [electron/services/resourceCheckService.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/services/resourceCheckService.ts)（待创建）
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)
  - [electron/preload.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/preload.ts)
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)
- 验收标准：
  - 可检查 `wx_key.dll`、`wcdb_api.dll`、`WCDB.dll`、`SDL2.dll`、`msvcp140.dll`、`vcruntime140.dll`。
  - 缺失时返回 `E_WCDB_DLL_MISSING`/`E_RUNTIME_DLL_MISSING` 等明确错误码。
- 不允许做的事：
  - 自检阶段调用解密/导出。
  - 自动下载或替换 DLL。
- 如何测试：
  - 人为改名一个 DLL 后启动 EXE，验证错误码；恢复后通过。

### 3) [Stage B] Data Root 与 Account Directory 选择闭环
- 类型：`AFK`
- 依赖：`1`
- 用户故事：我可以选对微信数据目录和账号
- 目标：实现 `dbpath:autoDetect` + `dbpath:scanWxids` 的端到端流程，完成账号选择。
- 涉及文件：
  - [electron/services/dbPathService.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/services/dbPathService.ts)（待创建/移植）
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)
  - [electron/preload.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/preload.ts)
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)
- 验收标准：
  - 可自动识别或手动指定 `Data Root`。
  - 可列出可用账号目录并完成单账号选择。
- 不允许做的事：
  - 多账号批量处理。
  - 使用昵称替代账号目录作为底层选择主键。
- 如何测试：
  - 用真实 `xwechat_files` 验证能列账号；用空目录验证 `E_ACCOUNT_NOT_FOUND`。

### 4) [Stage B] Auto Key Acquire + Manual Key Fallback + 连库准入
- 类型：`AFK`
- 依赖：`2,3`
- 用户故事：自动取 key 失败时我仍可手动继续
- 目标：打通自动取 key、手动 key 输入、`wcdb:testConnection` 准入。
- 涉及文件：
  - [electron/services/keyService.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/services/keyService.ts)（待创建/移植）
  - [electron/services/wcdbService.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/services/wcdbService.ts)（待创建/移植）
  - [electron/wcdbWorker.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/wcdbWorker.ts)（待创建/移植）
  - [electron/services/wcdbCore.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/services/wcdbCore.ts)（待创建/移植）
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)
- 验收标准：
  - `key:dbKeyStatus` 可实时回显状态。
  - 自动超时返回 `E_KEY_ACQUIRE_TIMEOUT`。
  - 手动 64 位 hex key 校验通过后可连库。
- 不允许做的事：
  - 打印/保存/上传 key。
  - key 写日志。
  - 修改 `wx_key.dll`。
  - 主动结束微信进程。
- 如何测试：
  - 微信已登录验证自动成功；模拟超时后手动 key 验证；非法 key 触发 `E_KEY_INVALID`。

### 5) [Stage C] Private Session 选择（sessionId 唯一主键）
- 类型：`AFK`
- 依赖：`4`
- 用户故事：我只选择一个单聊对象导出
- 目标：加载会话列表并仅允许选择 `Private Session`，内部只提交 `sessionId`。
- 涉及文件：
  - [electron/services/chatService.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/services/chatService.ts)（待创建/移植）
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)
  - [electron/preload.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/preload.ts)
  - [src/components/SessionPicker.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/components/SessionPicker.tsx)（待创建）
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)
- 验收标准：
  - 使用 `chat:getSessions` 拉取列表。
  - 过滤 `@chatroom` 与 `gh_`。
  - 只允许单选并输出一个 `sessionId`。
- 不允许做的事：
  - 群聊支持。
  - 会话多选。
  - 用昵称作为导出主键。
- 如何测试：
  - 数据中包含群聊/公众号时验证过滤正确；抓取请求参数确认仅 `sessionId`。

### 6) [Stage D] 单会话 TXT 导出端到端
- 类型：`AFK`
- 依赖：`5`
- 用户故事：导出与某个 XXX（sessionId）的明文聊天记录
- 目标：调用 `export:exportSession`（`format: 'txt'`）完成单会话导出。
- 涉及文件：
  - [electron/services/exportService.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/services/exportService.ts)（待创建/移植）
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)
  - [electron/preload.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/preload.ts)
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)
- 验收标准：
  - 生成 UTF-8 txt 文件。
  - 内容包含时间、发送者、消息类型、内容。
  - 媒体消息按占位符输出（如 `[图片]`）。
- 不允许做的事：
  - 导出全账号全部会话。
  - 导出媒体实体文件。
  - 引入图片/视频高级解析。
- 如何测试：
  - 选择单聊导出后，用文本编辑器检查编码与字段；确认未生成媒体文件树。

### 7) [Stage D] 导出进度与结构化失败回显
- 类型：`AFK`
- 依赖：`6`
- 用户故事：导出时我能看到进度，失败时能定位原因
- 目标：连通 `export:progress` 事件、错误码映射与安全日志约束。
- 涉及文件：
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)
  - [electron/preload.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/preload.ts)
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)
  - [src/shared/errors.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/shared/errors.ts)（待创建）
- 验收标准：
  - UI 能显示导出阶段/进度。
  - 写入失败可返回 `E_EXPORT_WRITE_FAILED` 等错误码。
  - 日志与 UI 不泄露 key。
- 不允许做的事：
  - 增加 `retry-sync` 同步式重试流程。
  - 显示包含敏感信息的 detail。
- 如何测试：
  - 正常导出观察进度更新；设置不可写目录触发失败码并核对展示文本。

### 8) [Stage E] 非目标能力剥离与回归门禁
- 类型：`AFK`
- 依赖：`7`
- 用户故事：最终产品只保留“单聊明文导出”主能力
- 目标：删除/禁用非目标入口，确保无同步遗留与无多余页面。
- 涉及文件：
  - [electron/main.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/main.ts)
  - [electron/preload.ts](e:/F/研究生资料/项目/WeChat-Core-Extraction/electron/preload.ts)
  - [src/App.tsx](e:/F/研究生资料/项目/WeChat-Core-Extraction/src/App.tsx)
  - [README.md](e:/F/研究生资料/项目/WeChat-Core-Extraction/README.md)
- 验收标准：
  - 代码与 UI 中无云同步/HTTP/年度报告/朋友圈/`retry-sync` 入口。
  - MVP 主流程（路径->账号->key->session->txt）完整可跑通。
- 不允许做的事：
  - 仅隐藏按钮但保留可调用 IPC。
  - 保留未使用的旧同步调用链。
- 如何测试：
  - 全仓检索关键字（`retry-sync`、`http:start`、`annual`、`sns` 等）应无有效入口；手工完整走一遍 MVP。

如果你同意这版，我下一步可以把它改成“可直接贴到 GitHub/Jira 的 issue 模板文本”。