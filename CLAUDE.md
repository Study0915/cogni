# CLAUDE.md

本仓库的目标不是继续堆 demo 功能，而是把 `Cogni` 收紧成一个稳定、可信、可打包交付的本地知识中枢 MVP。

## 你开始工作前必须先读

1. `README.md`
2. `docs/superpowers/specs/2026-06-15-cogni-productization-design.md`
3. `docs/superpowers/plans/2026-06-15-cogni-productization.md`
4. `docs/superpowers/specs/2026-06-18-claude-md-update-design.md`
5. `docs/superpowers/plans/2026-06-18-claude-md-update.md`
6. 你要改动的入口文件和对应测试

如果设计文档、实施计划和代码现状冲突，以代码现状为准，但必须先把冲突记录到你的回复里，再动手实现。

## 项目定位

Cogni 是一个稳定、可信、可打包交付的本地知识中枢 MVP：

- 壳层：`Tauri 2`
- 前端：`React + TypeScript + Vite + Zustand`
- AI sidecar：`FastAPI + SQLite + ChromaDB / SimpleVectorStore`
- 目标体验：导入知识、建立索引、搜索问答、图谱联想、洞察总结
- 当前状态：已完成产品化改造，具备完整的测试覆盖和现代化的架构

## 当前阶段状态

### 已完成的工作 ✅

1. 稳定 sidecar 生命周期与运行时状态
2. 统一搜索 / 聊天 / 图谱的后端 contract
3. 去掉生产链路里的静默 mock/fallback
4. 修复测试基线与依赖声明
5. 测试覆盖：后端 110 passed，前端 22 passed

### 下一阶段重点

1. 用户体验优化
2. 功能扩展
3. 性能与稳定性提升
4. 打包与分发完善

### 不要把主要时间花在

- 重新设计视觉风格
- 引入云同步、多用户、账号体系
- 换技术栈
- 做”大而全”的功能扩张

## 架构原则

### 1. 保留现有栈，优先小步收紧 ✅ 已完成

不要把 `Tauri + React + FastAPI sidecar` 重写成别的形态。优先在现有边界上收口。

### 2. 真实数据优先 ✅ 已完成

用户能看到的结果必须优先来自真实后端数据。开发期 mock 只能存在于：

- 测试代码
- 显式的开发开关

不要在生产链路中静默返回”看起来像真的”的 demo 数据。

### 3. contract 先于展示 ✅ 已完成

开始改 UI 前，先检查对应 API 是否满足：

- 类型一致
- 状态明确
- 错误可解释
- 降级可感知

如果 contract 不稳，先修 contract。

### 4. 一次只打通一个垂直切片 ✅ 已验证

优先做”从 API 到界面到测试都闭环”的改动，不要同时铺很多不闭环的点。

### 5. 测试驱动开发

先补或先更新测试，再写实现。每个改动都要说明它解决的是哪条真实问题。

### 6. 用户可感知状态

所有状态变化都要有明确提示，让用户知道系统在做什么。

### 7. 运行python等工具时候不要污染我的main python，使用局部python来运行

### 8. 不要删/改 除了这个工作区以外的所有文件

### 9. 时刻注意数据安全

### 10. 每当完成一部分之后，可以使用github提交修改

## 代码地图

- `src/`
  - 前端页面、组件、hooks、状态管理
- `src-tauri/`
  - 桌面壳与 Rust 命令
- `python-sidecar/src/api/`
  - FastAPI 路由
- `python-sidecar/src/rag/`
  - 检索、embedding、vector store
- `python-sidecar/src/kg/`
  - 实体与关系抽取
- `python-sidecar/src/db/`
  - SQLite / SQLAlchemy 模型
- `python-sidecar/tests/`
  - 后端主测试目录

## 修改前必查

如果你要改搜索、聊天、图谱或设置，请先读这些文件：

- 搜索：`python-sidecar/src/api/search.py`、`src/hooks/useSearchManager.ts`、`src/components/search/SearchModal.tsx`
- 聊天：`python-sidecar/src/api/chat.py`、`src/components/layout/ChatPanel.tsx`
- 图谱：`python-sidecar/src/api/graph.py`、`python-sidecar/src/kg/extractor.py`、`src/components/graph/GraphView.tsx`
- 设置：`python-sidecar/src/api/settings.py`、`python-sidecar/src/core/config.py`、`src/components/settings/SettingsView.tsx`
- sidecar：`src-tauri/src/lib.rs`、后续若新增则包括 `src-tauri/src/sidecar.rs`

## 数据与环境约束

1. 不要随意改动以下本地数据产物，除非任务明确要求：
   - `python-sidecar/cogni.db`
   - `python-sidecar/chroma_db/`
2. 不要把用户本地数据库变更当作源码格式化或重构的一部分。
3. 新增配置时，优先走：
   - `.env.example`
   - `python-sidecar/src/core/config.py`
   - `src/config/api.ts`

## 实施要求

1. 先补或先更新测试，再写实现。
2. 每个改动都要说明它解决的是哪条真实问题。
3. 改完后必须运行与改动最接近的测试。
4. 如果受当前环境限制无法验证，必须明确写出：
   - 哪条命令没跑成
   - 是仓库问题还是环境权限问题
   - 用户应如何在正常环境复验

## 常用验证命令

### 前端

```bash
npm test -- --run
```

### 后端

```bash
cd python-sidecar
python -m pytest -q
```

### 开发启动

```bash
dev.bat
```

### 打包

```bash
npm run tauri build
```

## Definition of Done

只有同时满足以下条件，才可以说“完成”：

1. 代码改动与目标阶段一致
2. 相关测试通过，或明确说明当前环境阻塞
3. 没有引入新的静默 mock/fallback
4. 用户可见状态有清晰提示
5. 必要文档已同步更新

## 相关文档

- 设计文档：`docs/superpowers/specs/2026-06-15-cogni-productization-design.md`
- 实施计划：`docs/superpowers/plans/2026-06-15-cogni-productization.md`
- 进度账本：`docs/sdd/progress.md`
- 项目状态：`docs/status/project-status.md`
- 版本更新记录：`docs/changelog/CHANGELOG.md`
- 开发指南：`docs/development/development-guide.md`
- 运维文档：`docs/ops/`
- CLAUDE.md 更新设计：`docs/superpowers/specs/2026-06-18-claude-md-update-design.md`
- CLAUDE.md 更新计划：`docs/superpowers/plans/2026-06-18-claude-md-update.md`

## 回复风格

- 默认使用中文
- 结论先行
- 明确指出风险和未验证项
- 不要把猜测包装成事实
