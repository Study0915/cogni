### Task 4: 创建版本更新记录文档

**Files:**
- Create: `docs/changelog/CHANGELOG.md`

**Interfaces:**
- Consumes: 项目版本历史
- Produces: 版本更新记录文档

- [ ] **Step 1: 创建版本更新记录文档**

```markdown
# 更新日志

所有 notable changes 都将记录在此文件中。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
并且本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### 计划中

- 用户体验优化
- 功能扩展
- 性能优化
- 打包与分发完善

## [0.2.0] - 2026-06-18

### 新增

- 统一检索 contract：搜索和聊天共享同一套 source schema
- 移除 mock fallback：图谱只展示真实数据或明确空态
- sidecar 生命周期管理：Tauri 层统一托管 Python sidecar
- Pydantic v2 迁移：完成现代化配置管理
- 项目状态跟踪文档
- 版本更新记录文档
- 开发指南文档

### 改进

- TypeScript 编译修复
- 错误提示改进
- 开发脚本完善
- 测试覆盖提升

### 修复

- Pydantic v2 警告
- SQLAlchemy 弃用警告
- TypeScript 类型错误
- 测试环境权限问题

### 测试

- 后端测试：110 passed, 2 warnings
- 前端测试：22 passed
- 测试覆盖：关键路径都有测试保护

## [0.1.0] - 2026-06-15

### 新增

- 项目初始化
- 基础架构搭建
- 核心功能实现
- 测试框架建立

### 架构

- Tauri 2 桌面壳
- React + TypeScript 前端
- FastAPI Python sidecar
- SQLite + ChromaDB 数据存储

### 功能

- 知识导入与管理
- 搜索与问答
- 知识图谱可视化
- 设置与配置

### 测试

- 后端测试：45 个用例
- 前端测试：基础覆盖
- 集成测试：核心链路

## [0.0.1] - 2026-06-01

### 新增

- 项目概念验证
- 技术栈选型
- 原型开发
```

- [ ] **Step 2: 验证文档创建**

Run: `ls -la docs/changelog/`

Expected: 目录和文件创建成功

- [ ] **Step 3: Commit**

```bash
git add docs/changelog/CHANGELOG.md
git commit -m "docs: create changelog document"
```