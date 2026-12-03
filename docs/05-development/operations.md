# 服务器与发布

本文件只记录非密钥操作信息。任何账号密码、Cookie、扫码凭证和服务密钥都不得写入仓库。

## 位置

- 阿里云轻量应用服务器：华东 1（杭州），公网地址 `121.43.229.40`，实例 ID `eb93644dfcb9404a9f1b5c30beb732cc`。
- 连接方式：本机已配置阿里云 Workbench CLI，产品 `swas`、区域 `cn-hangzhou`。使用现有登录配置，不在仓库保存认证信息。
- 服务器工作仓库：`/home/admin/personal-site`，发布分支 `main`；每项任务使用短期 `codex/` 分支。
- 静态发布脚本：`/home/admin/personal-site/deploy/site.sh`（旧路径为兼容软链接）；发布目录 `/var/www/personal-releases/`，当前站点软链接 `/var/www/personal`。
- 公开站点：`https://121.43.229.40/personal/`；战绩页 `/personal/honor.html`；公开数据 `/personal/honor.data.json`。
- 独立设计预览：`/personal/design-preview/` 与 `/personal/design-preview/honor.html`；从仓库 `design-preview/` 随静态发布脚本发布，不替代正式页面。
- 管理页：`/personal/settings/`，受 Nginx Basic Auth 保护；私有预览 `/personal/settings/preview/`。
- 插件服务：`honor-sync.service`，仅监听服务器本机 `127.0.0.1:4175`，由 Nginx 转发管理路径。
- 插件登录态：`/home/admin/personal-site/plugins/honor-sync/data/camp-auth.json`；私有快照：`/home/admin/personal-site/honor.data.json`；公开快照：`/var/www/personal-data/honor.data.json`。

## 常用检查与发布

在 Workbench 连接到服务器后执行：

```sh
git -C /home/admin/personal-site status --short
git -C /home/admin/personal-site diff --check
/home/admin/.local/node-v26.14.0-linux-x64/bin/node --check /home/admin/personal-site/honor.js
bash /home/admin/personal-site/deploy/site.sh --check
bash /home/admin/personal-site/deploy/site.sh
systemctl is-active honor-sync.service
```

发布脚本先运行 `nginx -t`，再创建时间戳目录并原子切换 `/var/www/personal` 软链接，最后重载 Nginx；它不改写 Nginx 配置。配置参考见 `deploy/`。公开战绩 JSON 存放在独立目录，不随静态发布覆盖。

## 回滚与同步

- 静态页面回滚：确认目标目录存在，再把 `/var/www/personal` 软链接切回 `/var/www/personal-releases/` 中的上一个有效版本，执行 `nginx -t` 并重载 Nginx。战绩 JSON 与插件服务需单独检查。
- 功能代码先在服务器仓库提交，再同步到 GitHub。若服务器不能直接推送，可在服务器运行 `git bundle create /home/admin/personal-site.bundle <task-branch>`，通过 Workbench 下载，在本机镜像仓库 `git fetch <bundle> <task-branch>`、`git merge --ff-only FETCH_HEAD`、`git push origin <task-branch>`。本机镜像只用于同步。
- 同步战绩通过管理页的按钮触发；若失效，先检查管理页登录状态和 `honor-sync.service`，再判断是否需要重新扫码。不要打印登录态文件。
