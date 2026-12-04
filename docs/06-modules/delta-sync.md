# 三角洲行动战绩模块

状态：**PC 国服 QQ 绑定已验证；第 12 赛季烽火地带汇总与近期对局公开展示**。上游是非官方接口，协议和登录态可能变化。站长已确认公开赛季汇总和逐场战绩；本模块按最小字段白名单发布。

## 数据流与入口

1. 站长在受 Nginx Basic Auth 保护的 `/personal/settings/` 用手机 QQ 扫码。`honor-sync.service` 代理二维码和状态；`delta-force-api.service` 仅监听 `127.0.0.1:8765` 并保存上游登录态。本站私有目录只保存会话 ID。
2. 管理页选择赛季并手动同步。`plugins/delta-sync/sync_live.py` 查询角色、烽火地带赛季汇总和最多 20 场近期对局。`adapter.py` 检查响应并只生成以下公开字段。
3. 先原子写入服务器私有 `delta.data.json`，成功后原子发布 `/var/www/personal-data/delta.data.json`。失败不删除上次有效快照。`delta.html` 仅读公开快照。

## 公开字段

- 顶层：`schemaVersion`、`updatedAt`、`source`、`queue`、`season`；`player` 固定为空对象，不公开游戏昵称。
- 赛季汇总：`matches`（总对局）、`extractions`（撤离次数）、`extractionRate`（由前两者计算）、`kills`（击杀数）。
- 每场：`map`（上游地图编号的显示文本）、`time`、`kills`、`operatorKills`（上游 `killPlayer`，击杀干员数）、`assists`、`profitLoss`（损益）。地图 3901 按公开映射显示“航天基地 · 机密”，未知编号仍显示编号；逐场伤害不在当前接口返回中。结果代码含义未核实，当前不猜测。

原始响应中的 `playerId`、`roomId`、`teamId`、账号标识、装备及资产细节不进入快照。真实快照和登录凭证不提交 Git。

## 限制与恢复

- 2026-12-04 首次验收时第 12 赛季有汇总，近期列表返回 8 场；这不代表完整历史。分页、全面战场及地图名称尚未接入。
- 上游会话最长保留 7 天，也可能提前失效。同步失败时检查两个服务和绑定状态；必要时在管理页重扫。
- 站长要求公开更详细的逐场战绩，明确包括地图、击杀干员与伤害。2026-12-04 核对当前真实返回，新增公开 `operatorKills`，地图名称来自 [公开 ID 映射](https://github.com/luoy-oss/deltaforce_id/blob/main/map_id.json)，未知编号不猜测；伤害字段当前不可得。每次新增公开字段或更换数据源都须核对授权和公开范围。管理命令及路径见[插件说明](../../plugins/delta-sync/README.md)和[运维说明](../05-development/operations.md)。
