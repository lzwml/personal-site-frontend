# NEXT-001：迁移基线与框架决策

- 日期：2026-12-03
- 范围：Issue #4 第一阶段；基线盘点及 ADR，不含框架安装、页面重写或生产切换。
- 状态：基线采集与验证完成；交付以对应 PR 的合并状态为准。
- 源码基线：`5ff86b37d8f87f4282341d6a8972e3b8518285cd`。
- 线上发布目录：`/var/www/personal-releases/20261203-113812`。
- 决策：[ADR-0003](../07-decisions/ADR-0003-nextjs-heroui.md)。
- 跟踪：[Issue #4](https://github.com/lzwml/personal-site-frontend/issues/4)。

## 六页清单

以下路径均以 `https://121.43.229.40/personal/` 为前缀。导航保留首页、内容、项目、实验、近况，王者页由实验入口访问；保留各页当前高亮和跳到正文入口。

| 页面 / 路径 | 需要保留的行为与内容 | 桌面 / 手机截图 |
| --- | --- | --- |
| 首页 / index.html，另有目录首页 | 栏目入口、鼠标倾斜效果、减少动态效果偏好 | [1440](assets/NEXT-001/index-1440.png) / [390](assets/NEXT-001/index-390.png) |
| 内容 / content.html | 全部、Android、音频、图形筛选；示例内容标识 | [1440](assets/NEXT-001/content-1440.png) / [390](assets/NEXT-001/content-390.png) |
| 项目 / projects.html | Audio 学习站入口、Android 系统笔记占位卡片 | [1440](assets/NEXT-001/projects-1440.png) / [390](assets/NEXT-001/projects-390.png) |
| 实验 / lab.html | 42 条声音动画、启停、王者入口 | [1440](assets/NEXT-001/lab-1440.png) / [390](assets/NEXT-001/lab-390.png) |
| 近况 / now.html | 尚待用户确认的公开内容占位 | [1440](assets/NEXT-001/now-1440.png) / [390](assets/NEXT-001/now-390.png) |
| 王者 / honor.html | 自动公开快照、统计/走势/英雄/模式、结果/英雄/模式筛选、20 条分页、JSON 导入与示例、绑定入口 | [1440](assets/NEXT-001/honor-1440.png) / [390](assets/NEXT-001/honor-390.png) |

完整链接、控件、页面标题和响应记录见 [baseline.json](assets/NEXT-001/baseline.json)。这些是当前公开页面的观察值，不是承诺所有占位内容已经实现。截图仅含已经公开的页面；未采集凭证或私有管理界面。

## 路由与数据边界

| 路径 | 当前验证 | 迁移要求 |
| --- | --- | --- |
| /personal/ 与六页 | 200，12 次桌面/手机访问未捕获 pageerror | 旧网址、导航和直接刷新继续可用 |
| /personal/honor.data.json | 200 application/json，当前 100 场 | 继续读取公开 alias，不将真实 JSON 提交 Git |
| /personal/settings/ | 未认证 401 | Basic Auth 保护，代理到 127.0.0.1:4175 |
| /personal/settings/preview/ | 未认证 401 | 保留私有预览，不由公开 Next 路由覆盖 |

凭证持久化与人工刷新由独立 honor-sync 服务承担，现有边界见[模块文档](../06-modules/honor-sync.md)。本阶段只检查未认证保护和服务 active，未重新扫码、更新凭证或生成/发布新快照。

## 实际检查与已知问题

采集于服务器 Chrome，桌面 1440×900、手机视口 390×844，DPR 1。已查看十二张截图的对照缩略图；不等同于真实手机或跨浏览器测试。

[interactions.json](assets/NEXT-001/interactions.json) 记录 19 项通过：首页指针倾斜/复位/减少动态偏好，四个内容筛选，42 条动画生成和启停，王者初始 20 条及追加至 40 条，胜败/英雄/模式筛选，虚构示例标识，错误 JSON 隐藏面板并提示，以及 12 个线上静态文件与源码 SHA-256 一致。

首次检查脚本错误地将内容的多标签属性按单值比较；核对源码后改为按空格分词，重新检查通过。这是检查器修正，没有修改网站。

**已知缺陷 NEXT-003 必修：实验页在 390px 视口的 scrollWidth 为 587px。** 截图可见动画卡片和文字越界，DOM 记录指向 lab-copy / lab-stage 的宽度。其余 11 次页面尺寸检查未发现横向溢出。本阶段保留缺陷作为迁移验收依据，不冒充手机布局全部通过。

未覆盖：真实触屏、键盘完整巡检、跨浏览器、网络失败/空数据完整矩阵、扫码登录完整链路、并发和构建资源测量、实际生产回滚切换。后续迁移必须补齐相关检查。

## 可复现证据

在服务器仓库中执行：

```sh
/home/admin/.local/node-v26.14.0-linux-x64/bin/node docs/08-task-records/assets/NEXT-001/capture.mjs
/home/admin/.local/node-v26.14.0-linux-x64/bin/node docs/08-task-records/assets/NEXT-001/interactions.mjs
python3 scripts/check-docs.py
git diff --check
bash deploy/site.sh --check
```

[capture.mjs](assets/NEXT-001/capture.mjs) 和 [interactions.mjs](assets/NEXT-001/interactions.mjs) 是该服务器的基线采集脚本，依赖已有 Chrome 和 honor-sync 的 puppeteer-core，并写入本任务证据目录。重跑会覆盖证据，更新前应保留历史提交；公开数据变化可能使原有固定数量断言不再适用。未配置 CI，结果为服务器实际执行。文档检查实际通过 70 个相对链接；git diff --cached --check 无错误；deploy/site.sh --check 确认静态文件与 Nginx 配置有效。

## 回滚依据

`baseline.json` 保存了发布目录与源码十二个文件的 SHA-256，已确认逐一一致。当前正式入口仍指向上述目录。本阶段仅增加文档、截图和采集脚本，无需部署，也未改 Nginx 或服务配置。

后续切换前保留该发布目录，并备份切换前 Nginx 配置。若仅静态发布回退，可先确认目录存在及哈希，再使用临时软链接原子替换 `/var/www/personal`，执行 `nginx -t` 并 reload，随后检查首页、王者 JSON 和管理入口保护。若已改为 Next 代理，必须先恢复切换前静态路由配置，仅改软链接不足以回退。具体可执行回滚脚本与演练属于 NEXT-005，本阶段未执行生产切换。

## 下一阶段接手条件

从合并后的 main 创建 NEXT-002 分支，在服务器独立目录与端口建立预览；锁定兼容版本，验证共享布局、主题、基础 HeroUI 组件、类型检查和生产构建，记录资源测量。保留旧站及独立扫码服务；不要以此任务完成为由直接替换生产入口。
