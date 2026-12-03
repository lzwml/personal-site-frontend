# 王者营地同步插件

本插件提供微信/QQ 扫码绑定、服务器保存登录态、手动同步和本站 JSON 快照。王者营地接口不是公开开发者 API；营地修改登录或数据协议后可能需要更新插件。

## 当前服务器用法

已部署的管理页是 `/personal/settings/`，由 Nginx Basic Auth 保护；私有预览在 `/personal/settings/preview/`。插件服务 `honor-sync.service` 只监听服务器本机 `127.0.0.1:4175`。打开管理页扫码绑定一次，之后可以点击同步按钮使用服务器保存的登录态更新战绩。如果登录态被营地拒绝，再重新扫码。

默认使用扫码账号的营地 ID；也可填写该账号有权查询的目标营地 ID。同步生成服务器私有 `honor.data.json`，并自动发布公开快照到 `/var/www/personal-data/honor.data.json`。当前最多约 100 场对局列表，不包含逐场完整详情。公开快照可被任何访客读取。

扫码登录态位于 `data/camp-auth.json`，不得加入 Git、公开站点或日志。`data/`、`node_modules/` 和 `honor.data.json` 均被 Git 忽略。服务器位置和发布步骤见 [运维说明](../../docs/05-development/operations.md)；模块边界见 [王者模块](../../docs/06-modules/honor-sync.md)。

## 独立运行与测试

需要 Node.js 20 或更新版本。在本插件目录执行 `npm ci`、`npm run camp`，然后从同机打开 `http://127.0.0.1:4175/`。远程运行时须通过受保护的反向代理或端口转发访问；QQ 模式还需要可运行的 Chrome/Edge。运行测试用 `npm test`。

可用 `HONOR_OUTPUT` 指定私有快照路径，`HONOR_PUBLIC_OUTPUT` 指定公开快照路径。公开路径必须与登录态目录分开。`HONOR_PUBLIC_ORIGIN` 用于反向代理访问时校验来源；不要直接暴露本机管理端口。

## 可选：从现有看板同步

已有 [Honor-of-Kings-Match-Dashboard](https://github.com/lizupingsama/Honor-of-Kings-Match-Dashboard) 时，也可设置 `HONOR_DASHBOARD_URL`、`HONOR_NICKNAME` 后运行 `npm run sync`。这是兼容入口，不是本站默认的数据更新方式。

## 来源与许可

`vendor/` 包含从 [lizupingsama/Honor-of-Kings-Match-Dashboard](https://github.com/lizupingsama/Honor-of-Kings-Match-Dashboard) 摘取并适配的营地登录与请求模块，依据其 [木兰宽松许可证 v2](vendor/LICENSE) 使用；修改和来源见 [NOTICE.md](vendor/NOTICE.md)。QQ 登录流程参考 [GloryOfKings-Plugin](https://gitee.com/longhengmu/GloryOfKings-Plugin) 的 MIT 代码，见 [QQ-NOTICE.md](vendor/QQ-NOTICE.md)。
