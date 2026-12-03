# ADR-0003：分阶段采用 Next.js 与 HeroUI

- 日期：2026-12-03
- 状态：接受技术方向；实施按 NEXT-002 至 NEXT-005 分阶段验收
- 关联：[Issue #4](https://github.com/lzwml/personal-site-frontend/issues/4)、[基线盘点](../08-task-records/NEXT-001-baseline.md)

## 决定与理由

采用 Next.js App Router、React 19、TypeScript、Tailwind CSS 4 和开源 HeroUI v3。当前六页共享导航、主题和重复布局，王者页已包含筛选、分页、导入及统计，未来还会扩展个人数据源；统一 React 组件与类型边界有利于持续迭代。选择依据是这些需求，不是仅为复刻 Odyssey。

HeroUI 官方要求 React 19+ 与 Tailwind 4；具体 Next.js、React 和组件库补丁版本在 NEXT-002 验证兼容性后写入 lockfile，不使用浮动版本作为交付依据。[官方安装说明](https://heroui.com/en/docs/react/getting-started/quick-start)

## 替代方案

| 方案 | 收益 | 成本与适用条件 |
| --- | --- | --- |
| 保持 HTML/CSS/JS | 当前零构建、静态部署简单，迁移风险最低 | 六页布局重复；交互增多后手工 DOM 和共享状态维护负担上升 |
| Astro + React islands | 内容页面默认静态，局部交互可独立加载 | 若主要转向博客，优先级很高；当前希望连续扩展交互面板，需要额外管理岛间状态与 React 边界 |
| Next.js + HeroUI | 共享布局、路由、组件和类型统一，后续动态数据能力可渐进引入 | 引入构建、依赖更新、客户端边界和常驻服务运维；不能因使用框架就假定更快 |

Astro 的局部交互模型参考[官方 islands 文档](https://docs.astro.build/en/concepts/islands/)。上表关于本项目的取舍是工程判断，不是性能实测。

## 目标边界

- 网站应用先放独立目录（建议 `apps/web`），旧静态文件保留到切换验收。
- `plugins/honor-sync` 继续独立服务；不把扫码、Cookie、私有快照搬进客户端或公开目录。
- 导航与页面骨架由共享 layout 承担；交互组件局部使用客户端边界。王者数据标准化、统计、展示拆开，公开字段使用明确类型。
- 保留 `/personal/` 及现有六个 HTML URL 的可访问性；NEXT-002 验证 basePath、资源路径，NEXT-005 决定兼容 rewrite/redirect 并检查锚点、查询串与直接刷新。
- Nginx 的管理入口 `/personal/settings/`、私有预览和公开 JSON alias 优先于网站代理，继续分别处理。
- 暂不增加数据库、全局状态库、通用插件框架或 HeroUI Pro。多数据源先按模块边界扩展，出现真实复用再抽象。

## 运行与开发成本

目前静态前端由 Nginx 直接提供。目标部署采用 standalone Node 服务并由 Nginx 代理；这会增加进程守护、健康检查、日志、端口、构建产物和依赖升级工作。standalone 不自动包含 public 与 .next/static，发布流程须显式处理这些资产。[Next.js output 文档](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)

盘点服务器为 4 核、7270 MiB 内存，检查时可用约 6187 MiB，磁盘剩余约 62 GiB，无 swap。这说明可以开展独立预览试验，不构成生产容量承诺。NEXT-002 必须记录安装/构建耗时、构建峰值内存、空闲进程内存与页面资源量；NEXT-005 再检查真实路由与并发负载。数值未测量前不编造性能收益或额外费用。

开发、构建、验证、提交仍在阿里云。AI 每个阶段先读任务记录和模块规范，再改代码，运行相关检查，提交 PR 并更新证据。代码审查关注数据边界、路由兼容及加载/空/错误状态，不能只看正常页面截图。

## 阶段门槛与回退

NEXT-002 只建立独立端口预览和共享布局；不切生产 Nginx。后续先迁五页，再迁王者，再切正式流量。每阶段记录验收、未覆盖项和 PR，线上切换前必须完成回滚演练与端到端检查。若实测维护成本不合理，可保留静态站并重审此 ADR；当前线上无需因本决策重新部署。
