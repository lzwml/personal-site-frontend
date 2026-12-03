# 文档索引

这里是个人站的持久项目上下文。聊天用于讨论；代码、配置、决策和验证结果以仓库为准。文档描述意图和操作，实际行为仍应与代码及运行状态核对。

## AI 开始任务时

1. 读根目录 `AGENTS.md` 和 [项目规则](00-project-rules.md)。
2. 读 [当前状态](01-product/current-status.md)、[路线图](02-planning/roadmap.md)，确定任务范围。
3. 只读与任务有关的架构、模块、开发文档和源码；服务器操作读 [运维说明](05-development/operations.md)。
4. 按 [开发流程](05-development/workflow.md)记录目标、验证和交付；重大选择写 ADR。

## 文档地图

| 位置 | 唯一职责 |
| --- | --- |
| [项目规则](00-project-rules.md) | 不随任务改变的边界和约束 |
| [01-product](01-product/current-status.md) | 目标、已实现功能、对外承诺和限制 |
| [02-planning](02-planning/roadmap.md) | 当前优先级、候选工作和未决问题 |
| [03-architecture](03-architecture/overview.md) | 运行结构、数据流和模块边界 |
| [04-design](04-design/foundation.md) | 视觉与交互基线 |
| [05-development](05-development/workflow.md) | 开发、检查、发布及恢复步骤 |
| [06-modules](06-modules/honor-sync.md) | 各功能模块的输入、输出、状态和失败方式 |
| [07-decisions](07-decisions/README.md) | 有长期影响的决定及其理由 |
| [08-task-records](08-task-records/README.md) | 复杂任务的方案、实际检查和交付证据 |

## 维护规则

新功能改对应模块文档；优先级变化改路线图；长期约束变化改规则或 ADR；运行路径变化改架构与运维说明。不要把同一事实复制到多个文件。根目录 `PROJECT.md`、`DESIGN.md`、`OPERATIONS.md` 是兼容入口，指向这里的权威文件。
