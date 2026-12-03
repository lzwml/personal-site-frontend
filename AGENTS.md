# 个人站 AI 协作入口

每次任务先读 [文档索引](docs/README.md)和[项目规则](docs/00-project-rules.md)，再读相关模块、源码及[开发流程](docs/05-development/workflow.md)。聊天不是项目的唯一记忆；文档与代码冲突时核对实际行为并修正记录。

- 在阿里云服务器 `/home/admin/personal-site` 开发、检查、提交和发布；本机只作 Workbench 或 GitHub 同步中转。
- 新任务使用短期 `codex/` 分支。`main` 是发布基线；推送、PR、检查和部署步骤见开发流程与[运维说明](docs/05-development/operations.md)。
- 登录凭证仅留在服务器私有目录；真实快照不提交 Git。王者战绩快照允许公开，新增公开字段或数据源先核对范围。
- 根据改动更新相应的架构、模块、路线图或 ADR；只报告实际完成的检查与发布验证。
