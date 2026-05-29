﻿# WeFlow MVP TXT Export Fork

这是一个基于官方 [WeFlow](https://github.com/hicccc77/WeFlow) 可用源码做 subtractive fork 的 Windows 本地桌面工具。当前目标很窄：读取本机微信单聊聊天记录，并导出为 UTF-8 TXT 文件。

当前版本不是完整 WeFlow 重构，也不追求保留官方 WeFlow 的全部功能。现阶段优先保证官方可用的本地 key 获取、WCDB 初始化、数据库读取和 TXT 导出链路稳定可用。

## MVP 支持范围

当前 MVP 支持：

- 本地读取微信聊天记录。
- 在导出页选择单聊会话。
- 选择导出目录。
- 可选导出时间范围。
- 导出 UTF-8 TXT。
- 显示必要的任务进度和错误提示。

## 当前不做

当前版本明确不做以下功能：

- 云同步。
- HTTP API。
- 年度报告。
- 朋友圈。
- 聊天分析/画像。
- 群聊分析。
- 多格式导出。
- Excel / HTML / JSON / CSV / PGSQL / ChatLab 导出。
- 媒体高级导出。
- 多会话批量导出。
- 登录账号系统。
- 完整 WeFlow 重构。

## 安全说明

- 不打印数据库 key。
- 不保存数据库 key。
- 不上传数据库 key。
- key 只在本地内存态短期使用。
- 不主动结束微信进程。
- 所有读取与导出流程都应在本机完成。

## 使用说明

推荐先使用 portable 版本进行验证：

```bash
release/win-unpacked/WeFlow.exe
```

也可以使用 NSIS 安装包：

```bash
release/WeFlow-4.3.0-Setup.exe
```

基本使用流程：

1. 启动应用。
2. 打开导出页。
3. 选择一个单聊会话。
4. 选择导出目录。
5. 可选设置时间范围。
6. 点击导出。
7. 在导出目录检查生成的 TXT 文件。

## 开发说明

```bash
npm install
npm run typecheck
npm run dev
npm run build
```

说明：

- `npm run typecheck` 用于 TypeScript 门禁。
- `npm run dev` 用于开发模式启动。
- `npm run build` 用于生成 `release/win-unpacked` 和安装包产物。

## 已知限制

- 当前应用名、EXE 名和安装包名仍可能保留 `WeFlow`。
- 当前重点是最小 TXT 导出，不保证旧 WeFlow 的全部功能可见或可用。
- 当前仅以 Windows 本地桌面使用为目标。
- Windows 打包如遇 `winCodeSign` 下载或符号链接权限问题，建议使用管理员终端或启用 Windows 开发者模式后重试。
- 如果安装包尚未生成，可先使用 `release/win-unpacked/WeFlow.exe` 做 portable 验证。

## Smoke Test 清单
1. 应用可以启动。
2. 导出页可以显示单聊会话列表。
3. 聊天记录数量显示正常。
4. 可以选择导出目录。
5. 可以选择或跳过时间范围。
6. 单会话可以导出为 UTF-8 TXT。
7. TXT 内容正常可读。
8. 导出目录不生成额外媒体文件。
9. 任务中心进度和错误提示正常。
10. 无新增 key / WCDB / native 报错。
11. `release/win-unpacked/WeFlow.exe` portable 版本可运行。
12. `release/WeFlow-4.3.0-Setup.exe` 安装包可安装、启动和卸载。
