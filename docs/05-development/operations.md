# 服务器与发布

本文件只记录非密钥操作信息。任何账号密码、Cookie、扫码凭证和服务密钥都不得写入仓库。

## 位置

- 阿里云轻量应用服务器：华东 1（杭州），公网地址 `121.43.229.40`，实例 ID `eb93644dfcb9404a9f1b5c30beb732cc`。
- 连接方式：本机已配置阿里云 Workbench CLI，产品 `swas`、区域 `cn-hangzhou`。使用现有登录配置，不在仓库保存认证信息。
- 服务器工作仓库：`/home/admin/personal-site`，发布分支 `main`；每项任务使用短期 `codex/` 分支。
- 静态发布脚本：`/home/admin/personal-site/deploy/site.sh`（旧路径为兼容软链接）；发布目录 `/var/www/personal-releases/`，当前站点软链接 `/var/www/personal`。
- 公开站点：`https://121.43.229.40/personal/`；王者页 `/personal/honor.html` 与数据 `/personal/honor.data.json`；三角洲页 `/personal/delta.html` 与数据 `/personal/delta.data.json`。
- 独立设计预览：`/personal/design-preview/` 与 `/personal/design-preview/honor.html`；从仓库 `design-preview/` 随静态发布脚本发布，不替代正式页面。
- 管理页：`/personal/settings/`，受 Nginx Basic Auth 保护；私有预览 `/personal/settings/preview/`。
- 插件服务：`honor-sync.service`，仅监听服务器本机 `127.0.0.1:4175`，由 Nginx 转发管理路径。
- 三角洲登录服务：`delta-force-api.service`，源码固定于 [EmoXW/delta_force_api](https://github.com/EmoXW/delta_force_api/commit/816755f30c8bf916cdbb28a89323392dcbe589ea) 的服务器私有目录 `/home/admin/delta-force-api-source`，仅监听 `127.0.0.1:8765`。服务单元参考 `deploy/delta-force-api.service`；其 `.env` 和 `data/` 不提交仓库。
- 三角洲扫码入口与王者共用 `/personal/settings/` 的 Basic Auth。站点绑定会话位于 `plugins/delta-sync/data/session.json`，本机服务间密钥位于 `/home/admin/.config/personal-site/delta-api-key`；这两个文件及上游 `.env` 均只许服务器管理员读取。不要打印内容。
- 插件登录态：`/home/admin/personal-site/plugins/honor-sync/data/camp-auth.json`；私有快照：`/home/admin/personal-site/honor.data.json`；公开快照：`/var/www/personal-data/honor.data.json`。
- 三角洲私有快照：`/home/admin/personal-site/delta.data.json`；公开快照：`/var/www/personal-data/delta.data.json`。公开文件只含[模块文档](../06-modules/delta-sync.md)列出的白名单字段；同步失败时保留上次快照。

## 常用检查与发布

在 Workbench 连接到服务器后执行：

```sh
git -C /home/admin/personal-site status --short
git -C /home/admin/personal-site diff --check
/home/admin/.local/node-v26.14.0-linux-x64/bin/node --check /home/admin/personal-site/honor.js
bash /home/admin/personal-site/deploy/site.sh --check
bash /home/admin/personal-site/deploy/site.sh
systemctl is-active honor-sync.service
systemctl is-active delta-force-api.service
curl -fsS http://127.0.0.1:8765/health/ready
python3 /home/admin/personal-site/plugins/delta-sync/sync_live.py --season 12
```

发布脚本先运行 `nginx -t`，再创建时间戳目录并原子切换 `/var/www/personal` 软链接，最后重载 Nginx；它不改写 Nginx 配置。配置参考见 `deploy/`。公开战绩 JSON 存放在独立目录，不随静态发布覆盖。

## 回滚与同步

- 静态页面回滚：确认目标目录存在，再把 `/var/www/personal` 软链接切回 `/var/www/personal-releases/` 中的上一个有效版本，执行 `nginx -t` 并重载 Nginx。战绩 JSON 与插件服务需单独检查。
- 功能代码先在服务器仓库提交，再同步到 GitHub。若服务器不能直接推送，可在服务器运行 `git bundle create /home/admin/personal-site.bundle <task-branch>`，通过 Workbench 下载，在本机镜像仓库 `git fetch <bundle> <task-branch>`、`git merge --ff-only FETCH_HEAD`、`git push origin <task-branch>`。本机镜像只用于同步。
- 同步战绩通过管理页的按钮触发；若失效，先检查管理页登录状态和 `honor-sync.service`，再判断是否需要重新扫码。不要打印登录态文件。
- 三角洲绑定失败时检查两个服务状态、回环健康检查和管理页提示。扫码会话最长保留 7 天，上游授权可能提前失效；失效后在受保护设置页重扫。不要把接口服务的 `8765` 端口暴露公网。
- 三角洲公开更新由管理页按钮触发，也可在核对私有快照后执行 `python3 plugins/delta-sync/sync_live.py --season 12 --publish`。更新后检查公开 JSON 和页面；不要打印私有会话或密钥。当前只查询烽火地带近期最多 20 场。

## 英灵神殿专用服务器（基础配置）

- 与个人站隔离：系统用户 `valheim`，程序 `/var/lib/valheim/server`，SteamCMD `/var/lib/valheim/steamcmd`，世界存档 `/var/lib/valheim/worlds`，备份目录 `/var/backups/valheim`。
- `valheim.service` 位于 `/etc/systemd/system/`，启动脚本为 `/usr/local/bin/valheim-run`，私有配置为 `/etc/valheim/server.env`。配置样本在 `/etc/valheim/server.env.example`；真实密码只允许在服务器私有配置中，不能入 Git。
- 迁入世界前保持服务 disabled/inactive，且不创建 `server.env`。迁入时先确认世界名称与存档格式，把世界文件放入 `worlds`，再填写私有配置、设置 `0600` 权限并启用服务。启用前确认游戏版本兼容、备份和阿里云防火墙规则。
- Steam 后端对外联机需开放 UDP 2456–2457；跨平台后端加 `VALHEIM_CROSSPLAY=1`，按官方指南通过中继连接。仅在正式开服时调整端口规则。
- 查询：`systemctl status valheim.service`、`journalctl -u valheim.service -n 100 --no-pager`。更新前正常停止服务并备份世界，再以 `valheim` 用户运行 SteamCMD 的 `+app_update 896660 validate`，更新完成后启动并验证加入。
- 官方参考：https://www.valheimgame.com/support/a-guide-to-dedicated-servers/
