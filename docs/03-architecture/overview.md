# 当前架构

## 运行结构

```text
访客浏览器 -> Nginx -> /var/www/personal (静态发布版本)
                         -> /var/www/personal-data/honor.data.json (公开快照)
                         -> /var/www/personal-data/delta.data.json (三角洲公开快照)
管理员浏览器 -> Nginx Basic Auth -> honor-sync.service (127.0.0.1:4175)
王者营地 <-> honor-sync.service -> 服务器私有登录态与快照 -> 公开快照
管理员浏览器 -> honor-sync.service -> delta-force-api.service (127.0.0.1:8765)
三角洲 QQ / WeGame <-> delta-force-api.service -> 服务器私有登录态
delta-sync/sync_live.py -> 白名单快照 -> 私有与公开 JSON
```

静态页面由根目录 HTML、CSS、JS 构成，`deploy/site.sh` 发布到带时间戳的目录并切换软链接。管理服务位于 `plugins/honor-sync/`，通过独立的 systemd 服务运行。Nginx 同时承载其他站点，不能在发布脚本中随意覆盖它的配置。

## 代码边界

- `honor.html` / `honor.css` / `honor.js`：公开战绩页面；浏览器读取公开 JSON，规范化后计算统计并渲染。
- `plugins/honor-sync/`：扫码登录、营地查询、快照转换和管理接口；第三方改编代码在 `vendor/`。
- `deploy/`：静态发布入口与非密钥运行配置参考。实际服务器路径与恢复操作见 [运维说明](../05-development/operations.md)。
- `honor.sample.json`：虚构示例；真实快照与凭证受 `.gitignore` 排除。
- `plugins/delta-sync/`：三角洲行动 PC 国服的绑定、烽火地带查询和白名单转换；管理页手动同步生成公开快照。
- `delta.html` / `delta.css` / `delta.js`：三角洲独立展示页；优先读取 `delta.data.json`，可临时导入本机文件或查看虚构样本。

## 数据契约

插件从营地取得列表数据，转换为包含 `updatedAt`、`player`、`matches` 的快照。公开页面从快照派生胜率、英雄和模式统计。凭证不进入快照。字段和限制见 [王者模块](../06-modules/honor-sync.md)。未来增加数据源时，每个连接器负责自己的登录和转换，公开字段必须单独确认。

## 当前约束

站点目前没有构建框架、统一内容模型或数据库。公开页面不直接访问营地接口。架构调整以实际需求为依据，并记录在 [ADR](../07-decisions/README.md)。
