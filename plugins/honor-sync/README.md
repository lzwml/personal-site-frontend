# 王者战绩同步插件

此插件把自托管 [Honor-of-Kings-Match-Dashboard](https://github.com/lizupingsama/Honor-of-Kings-Match-Dashboard) 的玩家查询 API 转成本站 `honor.html` 可读取的快照。本站没有复制上游代码，也不会在浏览器里保存王者营地登录态。上游项目是非官方工具，营地接口变化时可能停止同步。

## 使用

1. 在自己的机器或服务器上部署上游看板，并在其管理页面完成王者营地扫码登录和玩家同步。登录态只留在上游看板的服务器端。
2. 在本插件目录设置环境变量并执行 `npm run sync`。PowerShell 示例：

   ```powershell
   $env:HONOR_DASHBOARD_URL = 'http://127.0.0.1:3000/'
   $env:HONOR_NICKNAME = '你的游戏昵称'
   npm run sync
   ```

3. 插件默认生成站点根目录的 `honor.data.json`。本地预览时 `honor.html` 自动读取它。部署时只发布这个快照和静态页面，不要发布上游看板的 `data/camp-auth.json`、`.env` 或管理后台。

可用 `HONOR_OUTPUT` 指定输出路径。公开站点上的快照任何访客都能读取；同步前请确认游戏昵称、对局时间与战绩是你愿意公开的信息。`honor.data.json` 已加入 Git 忽略列表，不会随前端代码提交。

接口依据：[上游玩家查询 API 文档](https://github.com/lizupingsama/Honor-of-Kings-Match-Dashboard/blob/master/docs/player-query-api.md)。插件默认取最多 5 页、约 100 场，失败时保留旧快照。
