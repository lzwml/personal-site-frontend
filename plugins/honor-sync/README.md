# 王者营地同步插件

插件自己提供微信或 QQ 扫码绑定、王者营地战绩同步和本站 JSON 快照生成。无需另行部署战绩看板。王者营地接口不是公开开发者 API；营地修改登录或数据协议后可能需要更新插件。

## 直接扫码绑定

在 `plugins/honor-sync` 目录运行：

```powershell
npm install
npm run camp
```

然后在**同一台电脑**打开 <http://127.0.0.1:4175/>，选择“微信扫码”或“QQ 扫码”，用对应的手机应用扫码并确认。QQ 扫码会在本机启动一个后台 Chrome/Edge 浏览器会话；可用 `HONOR_BROWSER_PATH` 指定浏览器可执行文件。管理服务仅监听 `127.0.0.1`。如插件运行在远程服务器，可先建立 SSH 本地端口转发，再访问此地址；QQ 模式还需要服务器上有可运行的 Chrome/Edge。

绑定后，页面里可填写目标营地 ID 并点击“同步到个人站快照”。留空时默认尝试扫码账号的营地 ID。生成的 `honor.data.json` 位于站点根目录，`honor.html` 会自动读取。当前仅同步最多约 100 场对局，不拉取逐场详情。快照一旦发布到网站，任何访客均可读取；请先确认愿意公开其中的昵称、时间与战绩。

扫码登录态保存在插件的 `data/camp-auth.json`，不会写进前端文件。`data/`、`node_modules/` 与 `honor.data.json` 均被 Git 忽略。不要公开管理端口或把登录态复制进仓库。

## 可选：从现有看板同步

如果你已经运行 [Honor-of-Kings-Match-Dashboard](https://github.com/lizupingsama/Honor-of-Kings-Match-Dashboard)，也能使用旧的看板适配命令：

```powershell
$env:HONOR_DASHBOARD_URL = 'http://127.0.0.1:3000/'
$env:HONOR_NICKNAME = '你的游戏昵称'
npm run sync
```

可用 `HONOR_OUTPUT` 指定快照输出路径。 如需在同步后自动发布，可用 `HONOR_PUBLIC_OUTPUT` 指定由网站服务器读取的公开 JSON 路径；未设置时快照仅保存在插件工作区。公开路径必须与登录态目录分开。

## 来源与许可

插件的 `vendor/` 包含从 [lizupingsama/Honor-of-Kings-Match-Dashboard](https://github.com/lizupingsama/Honor-of-Kings-Match-Dashboard) 摘取并适配的营地登录与请求模块，依据其 [木兰宽松许可证 v2](vendor/LICENSE) 使用。修改内容包括：提取本插件所需类型与模式识别逻辑、登录态文件权限设置。`vendor/NOTICE.md` 记录具体来源。QQ 登录流程参考 [GloryOfKings-Plugin](https://gitee.com/longhengmu/GloryOfKings-Plugin) 的 MIT 代码，来源记录见 `vendor/QQ-NOTICE.md`。本站自写的管理页、快照转换和可选看板适配层与上游代码分开。
