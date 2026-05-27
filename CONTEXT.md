# WeChat Core Extraction

用于将本机微信单聊记录导出为明文 txt 的最小桌面工具上下文。

## Language

### Core Concepts

**Data Root**:
微信数据根目录，通常为 Windows 下的 `xwechat_files`，它是账号目录扫描的起点。
_Avoid_: WeChat DB root, 原始库路径

**Account Directory**:
单个微信账号的数据目录，包含 `db_storage`，并与一个 `wxid` 关联。
_Avoid_: User folder, profile

**Session ID**:
会话唯一标识，MVP 以它作为导出的唯一主键。
_Avoid_: 聊天对象名称, 昵称键

**Private Session**:
单聊会话，MVP 唯一允许导出的会话类型。
_Avoid_: Group session, chatroom

**Decrypt Key**:
用于打开微信数据库的 64 位十六进制密钥，仅允许内存态使用。
_Avoid_: token, password

**TXT Export**:
将指定 `Session ID` 的聊天记录导出为 UTF-8 明文文本文件。
_Avoid_: Full backup, sync payload

### Operational Terms

**Auto Key Acquire**:
调用 `wx_key.dll` 自动提取数据库密钥的过程，可能超时。
_Avoid_: key sync

**Manual Key Fallback**:
自动取 key 失败后，用户手动输入 64 位 hex key 并进行连接校验。
_Avoid_: bypass mode

**Packaged Resource Root**:
打包模式下原生依赖加载根目录，约定为 `process.resourcesPath/resources`。
_Avoid_: dev resources

**Resource Self-check**:
应用启动时仅检查关键原生文件存在性，不做解密业务操作。
_Avoid_: health sync

## Flagged ambiguities

- “导出聊天记录”在本项目中明确为“导出单个 `Session ID` 的单聊记录”，不是全账号全量导出。
- “微信用户ID”在 UI 层可展示为账号名，但系统内部决策主键是 `Session ID`。

## Example dialogue

Dev: 这次导出要按昵称选吗？

Domain Expert: 选择时可以看昵称，但真正执行必须用 `Session ID`。

Dev: 如果自动取 key 超时怎么办？

Domain Expert: 走 `Manual Key Fallback`，但 key 不能写日志。

Dev: 会导出群聊吗？

Domain Expert: MVP 不导出，只做 `Private Session`。
