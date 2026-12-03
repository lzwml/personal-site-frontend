# DESIGN-001：迁移前端设计预览

- 日期：2026-12-03
- 范围：首页和王者战绩页的视觉与响应式预览；其余页面沿用当前网站。
- 状态：预览已发布并完成线上检查；通过 [PR #6](https://github.com/lzwml/personal-site-frontend/pull/6) 合并到 main。
- 关联：[NEXT-001 基线](NEXT-001-baseline.md)、[ADR-0003](../07-decisions/ADR-0003-nextjs-heroui.md)、[Issue #4](https://github.com/lzwml/personal-site-frontend/issues/4)。

## 设计目标

首页面向初次来访者，先说明这是记录技术、项目和生活数据的个人站，再让访客进入五个主栏目。王者页服务于想看战绩的人：先确认玩家和快照范围，再看趋势，最后筛选对局。它读取现有公开 JSON；不显示私有登录信息。

## 导航与扩展

顶部保留首页、内容、项目、实验、近况五个清晰的 Tab，当前项有选中态。王者作为实验下的数据专题；未来 QQ 音乐或其他数据源可以作为新的专题加入，不必挤进主导航。桌面和手机保持同一信息架构，手机 Tab 横排显示，不能溢出。

## 视觉规则

沿用夜空 `#080e22`、深蓝 `#111c3b`、亮蓝 `#4777ff`、紫 `#a56dff`、青 `#7be0e3`、纸白 `#f5f7fb`。首页的视觉焦点是有层级的内容轨道，卡片用四种颜色区分栏目；其他区域保持清晰。王者页减少装饰，把胜率、对局数、逐场记录和筛选放在稳定位置。技术文章仍按原浅色阅读基线处理。

字体以中文无衬线为主，数字采用等宽数字形态。桌面正文控制行长，手机单列排布；键盘焦点可见，减少动态效果偏好会停止非必要过渡。姓名和未正式发布的内容仍是占位，不把它们伪装成事实。

## 预览与实现边界

[首页预览](../../design-preview/index.html)和[王者页预览](../../design-preview/honor.html)使用独立 CSS/JS。王者预览读取 `../honor.data.json`，筛选和分页可操作；公开 JSON 缺失时显示错误提示。预览不接入私有管理 API，也不替代现有六页。正式 Next.js 实现时可复用设计意图，不应直接搬运预览 DOM 作为组件结构。

后续验收：在 390px 和 1440px 视口检查无横向溢出、导航状态、王者正常/错误与筛选状态；阶段 NEXT-003 修复原实验页手机溢出，NEXT-004 完成王者完整状态矩阵。

## 发布结果

- [首页在线预览](https://121.43.229.40/personal/design-preview/)
- [王者战绩在线预览](https://121.43.229.40/personal/design-preview/honor.html)
- 服务器 main 合并提交：`57fa0b35ec67bf55c5b1ce6ed2b190a427869c8d`；发布目录：`/var/www/personal-releases/20261203-173051`。
- 线上 Chrome 在 1440px 和 390px 检查两页均 200、无 pageerror、无横向溢出；王者页正常显示 20 条。原站首页、王者页和公开 JSON 均 200，未认证管理入口仍为 401。独立同步服务为 active。
- 回滚可切回上一静态发布目录 `/var/www/personal-releases/20261203-113812`，按[运维说明](../05-development/operations.md)检查 Nginx 和公开路由。

## 截图和实际检查

- [首页桌面 1440px](assets/DESIGN-001/index-1440.png) / [手机 390px](assets/DESIGN-001/index-390.png)
- [王者桌面 1440px](assets/DESIGN-001/honor-1440.png) / [手机 390px](assets/DESIGN-001/honor-390.png)

服务器本机以临时 HTTP 服务提供仓库文件，用 Chrome 检查四个页面：HTTP 200、无 pageerror、无横向溢出。王者预览读取当前公开的 100 场快照，初始显示 20 场；点击胜利筛选后可见记录均为胜利，点击显示更多后显示 40 场。已运行 JS 语法检查、81 个相对文档链接检查、git diff --check 与 deploy/site.sh --check（含 nginx -t），均通过。截图检查时发现服务器缺少中文字体，安装 fonts-noto-cjk 后重新截图；初稿 CSS 开头误留无效导入片段，修正后颜色变量恢复，重新检查通过。

预览尚未做真实设备和跨浏览器验收；王者登录、同步和私有管理不在预览范围。正式 Next.js 实现前，需补加载、空、网络错误状态的完整交互验收。
