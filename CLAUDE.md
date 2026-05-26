# deepweaver V1.0.0 — AI 写作守护工具

## 项目概述
deepweaver 帮助创作者在 AI 时代守住思想阵地——保留真实经历、独特视角、个人认知体系。
核心差异化：不是 AI 共创（让 AI 替你写），而是 AI 守护（保护你真实的声音）。

详见: docs/requirement.md

## 技术栈
- 前端: React + TypeScript + Vite + TailwindCSS
- 后端: Python FastAPI（API 服务）
- 数据库: SQLite（本地优先，保护用户隐私）
- AI: DeepSeek API（OpenAI 兼容协议，base_url: https://api.deepseek.com/v1）
- 部署目标: 先做本地桌面应用（Web 版），后续扩展到移动端

## 开发原则
- 本地优先（Local-first）：核心功能离线可用
- 隐私优先：用户数据端到端加密，不用于 AI 训练
- 渐进增强：先跑通核心闭环，再扩展功能
- 每个模块独立可测试

## 代码规范
- TypeScript strict mode
- Python 用 type hints
- 函数命名: camelCase (TS), snake_case (Python)
- 组件命名: PascalCase (React)
- 每个模块写测试
