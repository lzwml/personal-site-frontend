# 个人站

这是部署在阿里云的个人站，包含内容、项目、实验、近况和王者荣耀战绩页面。视觉方向见 [DESIGN.md](DESIGN.md)，当前功能与待办见 [PROJECT.md](PROJECT.md)，服务器操作见 [OPERATIONS.md](OPERATIONS.md)，版本化发布入口见 [deploy/](deploy/README.md)。协作约定见 [AGENTS.md](AGENTS.md)。

## 页面与数据

公开站点：[个人站](https://121.43.229.40/personal/) · [王者战绩](https://121.43.229.40/personal/honor.html)。站点采用多页静态前端；王者页默认读取服务器公开的 `honor.data.json`，也支持在浏览器中临时导入 JSON。真实数据快照和登录凭证均不进入 Git 仓库。

[王者营地同步插件](plugins/honor-sync/README.md) 提供微信/QQ 扫码绑定、服务器保存登录态、手动同步和管理页。营地接口为非官方接口，当前最多同步约 100 场列表数据。用户已确认战绩快照可以公开；扫码凭证始终只留在服务器私有目录。

## 开发

以阿里云服务器 `/home/admin/personal-site` 为开发与部署工作副本。GitHub 分支 `codex/honor-stats` 保存代码和项目文档。新会话从本仓库的 `AGENTS.md`、`PROJECT.md`、`OPERATIONS.md` 读取上下文，更新功能时同步维护文档。

页面可用静态服务预览；插件要求 Node.js 20 及以上。详细运行说明见插件文档。仓库中的 `honor.sample.json` 是虚构示例数据。
