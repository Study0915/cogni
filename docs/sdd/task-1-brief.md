### Task 1: 更新 CLAUDE.md 项目定位和当前阶段

**Files:**
- Modify: `CLAUDE.md:1-30`

**Interfaces:**
- Consumes: 项目当前状态（测试结果、架构改进）
- Produces: 更新后的 CLAUDE.md 项目定位和当前阶段

- [ ] **Step 1: 更新项目定位部分**

```markdown
## 项目定位

Cogni 是一个稳定、可信、可打包交付的本地知识中枢 MVP：

- 壳层：`Tauri 2`
- 前端：`React + TypeScript + Vite + Zustand`
- AI sidecar：`FastAPI + SQLite + ChromaDB / SimpleVectorStore`
- 目标体验：导入知识、建立索引、搜索问答、图谱联想、洞察总结
- 当前状态：已完成产品化改造，具备完整的测试覆盖和现代化的架构
```

- [ ] **Step 2: 更新当前阶段部分**

```markdown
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
- 做"大而全"的功能扩张
```

- [ ] **Step 3: 运行测试验证文档更新**

Run: `npm test -- --run`

Expected: 测试通过，确认文档更新没有破坏任何功能。

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md project positioning and current phase"
```