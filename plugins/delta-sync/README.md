# 三角洲行动战绩同步（PC 国服 QQ）

上游为固定版本的非官方 [EmoXW/delta_force_api](https://github.com/EmoXW/delta_force_api) 1.1.0。服务仅监听本机；站长通过受保护的 `/personal/settings/` 扫码并手动更新第 12 赛季烽火地带战绩。登录态、接口密钥、私有快照和真实原始响应不得提交 Git。

## 文件与数据边界

- `binding.ts`：代理 QQ 扫码、二维码与状态，绑定成功后只把会话 ID 存入被 Git 忽略的 `data/session.json`。
- `sync_live.py`：读取服务器私有会话和本机服务密钥，查询角色、指定赛季汇总与最多 20 场近期对局。不保存完整原始响应；按 `adapter.py` 白名单先写私有快照，传入 `--publish` 才写公开快照。
- `adapter.py`：只保留赛季对局、撤离、撤离率、击杀，以及逐场地图编号、时间、击杀、助攻、损益。不公开昵称、玩家 ID、房间/队伍 ID、登录凭证或资产细节。
- `fetch.py` 已移除；旧签名查询实验未接入运行路径。两个本机服务使用服务器私有 Bearer 密钥；该选择及未来迁移条件见 [ADR-0004](../../docs/07-decisions/ADR-0004-delta-binding.md)。

## 检查与操作

在服务器仓库执行 `python3 -m unittest discover -s plugins/delta-sync -v` 和 `python3 -m py_compile plugins/delta-sync/adapter.py plugins/delta-sync/sync_live.py`。已绑定账号时可用 `python3 plugins/delta-sync/sync_live.py --season 12` 生成私有快照；确认白名单后才用 `--publish`，或在受保护设置页点击更新。公开地址与服务位置见[运维说明](../../docs/05-development/operations.md)。

同步失败不覆盖上次公开快照。当前只支持烽火地带；地图只显示编号，结果代码含义、分页和全面战场仍待核对。上游会话可能失效，届时重新扫码。
