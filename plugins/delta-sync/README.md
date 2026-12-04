# 三角洲行动战绩适配（PC 国服）

状态：**QQ 扫码入口已接入受保护设置页，尚未用真实账号完成绑定或发布战绩**。

本模块面向 [EmoXW/delta_force_api](https://github.com/EmoXW/delta_force_api) 1.1.0 的本机接口。上游为非官方集成；账号通过 QQ 扫码登录，凭证保存在接口服务的服务器私有数据目录。本站只读取角色、指定赛季汇总和一页近期战绩，再由 `adapter.py` 按白名单转换，不把上游完整响应写入公开文件。

## 当前边界

- `binding.ts` 由现有管理服务调用，仅将二维码和状态传给受 Basic Auth 保护的浏览器；接口密钥从服务器私有文件读取，绑定成功的会话 ID 写到被 Git 忽略的 `data/session.json`。本机接口服务保持在回环地址。服务部署与版本见[运维说明](../../docs/05-development/operations.md)。
- `fetch.py` 是下一阶段的签名查询脚本，需要另行创建 `DELTA_API_KEY`、`DELTA_API_SECRET`、`DELTA_USER_ID`；目前扫码绑定使用本机私有 Bearer 密钥，尚未配置该脚本的签名凭证。脚本只取指定赛季、指定模式及最多 20 场记录；未实现分页、自动重新登录或发布。
- `adapter.py` 也可读取私有 JSON 包，键为 `role`、`report`、`records`。其输出仅含更新时间、模式、赛季、昵称、有限的汇总数值和有限的逐场展示字段。未知字段一律丢弃。
- 已针对虚构响应检查字段脱敏、空列表和失败响应。`delta.html` 可展示虚构样本与本机导入；真实账号的非空战绩字段尚未验证，公开 Nginx 快照路径尚未接入。

## 本地验证

在服务器仓库的此目录运行 `python3 -m unittest -v test_adapter.py`、`python3 -m py_compile adapter.py fetch.py`。不要把真实原始响应、扫码凭证、Key/Secret 或快照加入 Git。

## 下一阶段

在受保护管理页完成 QQ 扫码并取得真实响应后，对照实际字段修正白名单与测试。随后确认快照内容无账号标识和凭证，再增加发布路径及部署验证。同步失败时保留上次成功快照。
