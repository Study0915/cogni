### Task 2: 更新 CLAUDE.md 架构原则

**Files:**
- Modify: `CLAUDE.md:38-75`

**Interfaces:**
- Consumes: 已完成的架构改进工作
- Produces: 更新后的架构原则部分

- [ ] **Step 1: 更新架构原则部分**

```markdown
## 架构原则

### 1. 保留现有栈，优先小步收紧 ✅ 已完成

不要把 `Tauri + React + FastAPI sidecar` 重写成别的形态。优先在现有边界上收口。

### 2. 真实数据优先 ✅ 已完成

用户能看到的结果必须优先来自真实后端数据。开发期 mock 只能存在于：

- 测试代码
- 显式的开发开关

不要在生产链路中静默返回"看起来像真的"的 demo 数据。

### 3. contract 先于展示 ✅ 已完成

开始改 UI 前，先检查对应 API 是否满足：

- 类型一致
- 状态明确
- 错误可解释
- 降级可感知

如果 contract 不稳，先修 contract。

### 4. 一次只打通一个垂直切片 ✅ 已验证

优先做"从 API 到界面到测试都闭环"的改动，不要同时铺很多不闭环的点。

### 5. 测试驱动开发

先补或先更新测试，再写实现。每个改动都要说明它解决的是哪条真实问题。

### 6. 用户可感知状态

所有状态变化都要有明确提示，让用户知道系统在做什么。

### 7. 运行python等工具时候不要污染我的main python，使用局部python来运行

### 8. 不要删/改 除了这个工作区以外的所有文件

### 9. 时刻注意数据安全

### 10. 每当完成一部分之后，可以使用github提交修改
```

- [ ] **Step 2: 运行后端测试验证**

Run: `cd python-sidecar && python -m pytest -q`

Expected: 110 passed, 2 warnings

- [ ] **Step 3: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update architecture principles with completion status"
```