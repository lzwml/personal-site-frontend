# VALHEIM-001 · 现有世界首次上线

2026-12-14 在阿里云服务器上完成现有世界迁入后的首次启动。此记录不包含世界名、房间密码、加入码或真实存档。

## 检查与结果

- 设置页已保存房间配置；导入器将 1.0 世界文件夹放入 `-savedir` 下的 `worlds_local`，主存档与区块文件均存在，运行用户为 `valheim`。
- 启动前对当前世界做独立私有备份，并用 `diff -qr` 对照原目录，结果一致。备份保存在 `/var/backups/valheim`，不提交 Git。
- `systemctl enable --now valheim.service` 后，服务为 enabled/active；启动日志报告加载 9 个区块、约 8.6 万个世界对象，并出现 `Game server connected`。
- 状态接口确认 `running=true`、`worldReady=true`、备份数量 2；同机 Nginx 与 `honor-sync.service` 均为 active。启动后游戏服务内存约 1.5 GB，主机可用内存约 5.0 GiB。

## 待验证

- 尚未由玩家客户端连接、进入世界并核对出生点、建筑、地图与进度；此项不能用服务端日志替代。
- 加入方式和网络质量需以实际客户端连接为准。联机模式为跨平台中继，公开服务器列表未启用。
