# 个人站

部署在阿里云的个人站，包含内容、项目、实验、近况、王者荣耀和三角洲行动战绩页面。公开入口：[个人站](https://121.43.229.40/personal/) · [王者战绩](https://121.43.229.40/personal/honor.html) · [三角洲战绩](https://121.43.229.40/personal/delta.html)。

## 项目知识

从 [docs/README.md](docs/README.md) 查看产品状态、路线图、架构、设计、开发流程、模块和重要决策。AI 协作约定从 [AGENTS.md](AGENTS.md) 开始。部署文件位于 [deploy/](deploy/README.md)。

## 数据与代码

站点目前采用多页静态前端；王者页默认读取服务器公开的战绩 JSON，也支持临时导入文件。[王者同步插件](plugins/honor-sync/README.md) 提供扫码绑定、服务器保留登录态和手动更新。营地接口为非官方接口，当前最多约 100 场列表数据。

三角洲页读取独立的脱敏快照；[三角洲模块](plugins/delta-sync/README.md) 在受保护设置页提供 QQ 扫码绑定和手动同步，仅支持 PC 国服烽火地带第 12 赛季汇总及近期最多 20 场对局。上游接口同样是非官方集成。

仓库中的 `honor.sample.json` 和 `delta.sample.json` 是虚构示例。真实快照和登录凭证不进入 Git。
