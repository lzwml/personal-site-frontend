# 项目协作约定

本文件是个人站的持久开发上下文。每次开始工作，先读 `README.md`、`PROJECT.md` 和与任务相关的代码；服务器操作再读 `OPERATIONS.md`。不要把聊天记录当作唯一依据。

## 开发与发布

- 用户要求在阿里云服务器上开发。服务器仓库 `/home/admin/personal-site` 是工作副本；不要在本机仓库直接开发或运行个人站服务。
- 本机可作为 Workbench 文件传输和 GitHub 同步的临时中转，但最终改动必须在服务器仓库中检查、提交和部署。临时传输文件不进入仓库。
- 站点发布前检查代码、运行与改动相关的测试，并验证公开页面。静态站点用 `/home/admin/deploy-personal-site.sh` 发布。
- GitHub 仓库 `lzwml/personal-site-frontend` 的 `codex/honor-stats` 分支保存当前工作。服务器与 GitHub 的提交应保持一致；若服务端无法直接推送，使用 Git bundle 中转并快进同步。
- 改动架构、部署方式、数据公开范围或未完成事项时，同步更新 `PROJECT.md` / `OPERATIONS.md`。不要只在对话里记录。

## 数据边界

- 王者营地凭证只保存在服务器 `plugins/honor-sync/data/camp-auth.json`，不得复制到 Git、公开 JSON、截图或日志。
- 战绩快照可以公开，这是用户已确认的选择。公开文件是 `/var/www/personal-data/honor.data.json`；私有工作文件是服务器仓库根目录的 `honor.data.json`，均不提交 Git。
- 项目仍是独立个人站，栏目与数据插件要便于扩展。非技术页面可大胆实验视觉效果；技术内容优先保证清晰阅读。
