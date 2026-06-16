# Cogni Productization Design

## 1. 背景

Cogni 当前已经具备一个可演示的完整雏形：

- 桌面壳：`Tauri 2 + React + TypeScript`
- AI sidecar：`FastAPI + SQLite + ChromaDB / SimpleVectorStore`
- 关键视图：知识库、搜索、聊天、图谱、时间线、洞察、设置
- 已有测试：前端 Vitest 测试若干，后端 pytest 45 个用例

但从真实代码和当前测试结果看，它更接近“功能拼起来的原型”，还没有进入“可稳定迭代、可真正交付”的状态。

## 2. 当前状态判断

### 已经具备的能力

- 文件导入、知识项列表、详情查看、删除、导入导出已经贯通。
- 搜索、聊天、图谱、设置都已有基础 API 和前端入口。
- sidecar 与前端已有明确分层，后端目录结构也比较清晰。
- 测试意识已经建立，最近提交集中在搜索相关测试与交互增强。

### 当前关键短板

1. sidecar 生命周期没有真正产品化
   - 当前主要依赖 `dev.bat` 手动起 `uvicorn`。
   - 前端大量直接请求 `http://127.0.0.1:8000`，桌面壳并没有真正托管 sidecar。

2. 搜索、聊天、图谱之间的数据语义还不一致
   - `chat.py` 直接用 retriever，但没有像搜索接口那样显式 `ensure_loaded`。
   - `search.py` 的 `total_results` 只是当前页长度，不是真实总量。
   - `UnifiedRetriever.get_related_entities()` 目前只是按 `content_type` 猜“相关实体”，不是真正知识图谱关联。
   - 图谱前后端对节点类型的理解并不统一，前端也保留了明显 demo fallback。

3. 测试基线没有完全稳定
   - `python -m pytest` 当前是 `42 passed, 3 failed`。
   - 一个失败来自 `pdfplumber` 缺失，说明 parser 依赖声明不完整。
   - 两个失败来自 `TemporaryDirectory` / 持久化路径权限问题，说明测试环境与实现边界没有收紧。
   - 前端 `npm test -- --run` 在当前受限环境里因 `esbuild spawn EPERM` 无法完成，至少需要把“仓库问题”和“环境限制”明确区分。

4. 运行时 fallback 过于“静默”
   - 图谱失败时前端会直接回退到 mock 数据。
   - embedding / entity extractor / chat client 有多处“失败就 mock”的逻辑。
   - 这对 demo 友好，但会削弱产品可信度，也会让 Claude Code 后续实现时误判真实完成度。

## 3. 目标态

本项目下一阶段不应再以“继续堆功能”为主，而应收敛为一个明确的桌面知识中枢 MVP：

> 用户可以在本地稳定启动 Cogni，导入常见知识文件，完成可靠索引，使用搜索和问答获得一致且可追溯的结果，在图谱中看到真实抽取的关系，并且整个系统具备可重复验证、可继续迭代、可打包交付的工程基线。

## 4. 设计原则

1. 保留现有技术栈，不做大迁移
   - 继续使用 `Tauri + React + FastAPI sidecar`。
   - 不引入 Electron、远程云服务、复杂微服务拆分。

2. 优先收紧 contract，再谈 UI 增强
   - 先解决 sidecar 启动、API contract、一致性和可验证性。
   - 再做图谱体验、搜索体验和 onboarding 打磨。

3. 所有用户可见结果都应优先来自真实数据
   - 开发期 mock 只能保留在测试中，或明确的 dev-only 开关里。
   - 生产运行时禁止静默 fallback 到“看起来很像真的”的假数据。

4. 以垂直切片推进，而不是横向堆模块
   - 每一阶段都要形成完整可验证成果。
   - Claude Code 后续执行时，应优先选择“一个链路打通并站稳”而不是同时铺很多面。

## 5. 推荐架构方向

### 5.1 Runtime 层

- 由 Tauri 统一托管 Python sidecar 的启动、健康检查、退出。
- 前端只关心“sidecar 是否可用”和统一 API base，不直接假设 `127.0.0.1:8000` 永远存在。
- 将“开发启动方式”和“打包启动方式”区分清楚。

### 5.2 Retrieval 层

- 建立一个真正统一的“知识检索服务”作为 chat / search / graph 的共同基础。
- sidecar 启动后负责决定：
  - 索引是否已加载
  - 当前使用的向量后端
  - 当前结果是否真实可用或处于降级模式
- 搜索与聊天共享同一套 source schema 和 score 语义。

### 5.3 Graph 层

- 图谱必须来源于真实 `Entity / Relation / KnowledgeItem` 数据。
- 节点类型要统一成前后端都能解释的有限集合。
- 若没有数据，显示空状态；不要默认显示 demo 图。

### 5.4 UX 层

- 将“系统状态”变成一等公民：
  - sidecar 未连接
  - 索引未构建 / 构建中
  - parser 不支持
  - 当前结果来自 text fallback
- 让用户知道系统在做什么，而不是只看到“有一个结果”。

## 6. 范围边界

### 本轮应该做

- sidecar 生命周期产品化
- 搜索 / 聊天 / 图谱 contract 一致化
- 测试与依赖基线收口
- 去掉生产态静默 mock/fallback
- 完善文档与 Claude Code 协作约束

### 本轮不建议做

- 云同步 / 多端同步
- 多用户 / 协作
- 在线账号体系
- 大规模模型策略实验
- 重新设计整套视觉风格

## 7. 分阶段目标

### Phase 1: 工程基线稳定

- 修复后端现有测试失败。
- 明确 sidecar 配置、依赖、数据目录和启动方式。
- 给前后端补齐真实 contract 类型。

### Phase 2: 检索链路一致

- 搜索、聊天共用统一索引加载与 source schema。
- 消除“搜索可用但聊天没加载”“页面显示总数不真实”这类一致性问题。

### Phase 3: 图谱真实化

- 图谱从真实数据库和抽取结果渲染。
- 前端不再静默显示 demo 数据。

### Phase 4: 可交付化

- 开发、测试、打包、排障文档齐全。
- 在一台新的 Windows 机器上，按文档能完成安装、启动和基础 smoke test。

## 8. 验收标准

满足以下条件时，可以认为这一轮目标达成：

- `python-sidecar` 测试全部通过。
- 前端测试可在正常权限环境下稳定运行，并且关键交互有覆盖。
- Tauri 启动后，sidecar 状态可观测，失败可提示。
- 搜索和聊天对同一查询的索引状态、source schema、降级模式描述一致。
- 图谱只展示真实数据或明确空态，不展示默认 demo 图。
- README、运行说明、`CLAUDE.md`、实施计划同步更新。

## 9. 已知风险

- 本地模型、OCR、parser 依赖在不同 Windows 环境下差异较大，需要用 capability flags 管理。
- Tauri 打包 Python sidecar 会引入路径、进程和资源打包复杂度，应优先先做开发态托管，再做生产态 bundle。
- 当前仓库里存在本地数据库与 `chroma_db` 的变更，后续实现时必须避免把用户数据当作源码一起改动。

## 10. 推荐执行顺序

推荐先做工程基线和检索 contract，再做图谱真实化，最后做体验和打包。这样 Claude Code 在后续执行时，能基于稳定地基推进，而不是一边写功能一边猜系统是不是正常工作。
