### Task 5: 创建开发指南文档

**Files:**
- Create: `docs/development/development-guide.md`

**Interfaces:**
- Consumes: 开发流程和最佳实践
- Produces: 开发指南文档

- [ ] **Step 1: 创建开发指南文档**

```markdown
# 开发指南

## 环境配置

### 系统要求

- Node.js >= 18
- Python >= 3.9
- Rust (via [rustup](https://rustup.rs/))
- Git

### Windows 环境

```bash
# 安装 Node.js
# 下载并安装 Node.js 18+：https://nodejs.org/

# 安装 Python
# 下载并安装 Python 3.9+：https://www.python.org/

# 安装 Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# 安装 Git
# 下载并安装 Git：https://git-scm.com/
```

### 项目配置

```bash
# 克隆项目
git clone https://github.com/yourusername/cogni.git
cd cogni

# 安装前端依赖
npm install

# 配置 Python sidecar
cd python-sidecar
python -m venv venv
.\venv\Scripts\activate  # Windows
pip install -r requirements.txt
cd ..

# 配置环境变量
cp python-sidecar/.env.example python-sidecar/.env
# 编辑 .env 文件，添加 API keys
```

## 开发流程

### 1. 代码规范

#### TypeScript/React

- 使用 ESLint 进行代码检查
- 使用 Prettier 进行代码格式化
- 遵循 React Hooks 规则
- 使用 TypeScript 严格模式

#### Python

- 使用 Black 进行代码格式化
- 使用 Flake8 进行代码检查
- 遵循 PEP 8 规范
- 使用类型注解

### 2. 测试要求

#### 前端测试

```bash
# 运行所有前端测试
npm test -- --run

# 运行特定测试文件
npm test -- src/components/search/__tests__/SearchModal.test.tsx --run

# 运行测试并生成覆盖率报告
npm test -- --coverage
```

#### 后端测试

```bash
cd python-sidecar

# 运行所有后端测试
python -m pytest -q

# 运行特定测试文件
python -m pytest tests/test_search_integration.py -v

# 运行测试并生成覆盖率报告
python -m pytest --cov=src
```

#### 测试覆盖率要求

- 新增功能：100% 测试覆盖
- 关键路径：100% 测试覆盖
- 整体覆盖率：> 80%

### 3. 提交规范

#### 提交信息格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

#### 类型说明

- `feat`: 新功能
- `fix`: 修复 bug
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 代码重构
- `test`: 测试相关
- `chore`: 构建/工具相关

#### 示例

```bash
git commit -m "feat(search): add search history feature"
git commit -m "fix(chat): resolve streaming response delay"
git commit -m "docs: update development guide"
```

### 4. 代码审查

#### 审查要点

- 代码质量：是否符合规范
- 测试覆盖：是否有充分测试
- 性能影响：是否影响性能
- 安全性：是否存在安全隐患
- 文档更新：是否需要更新文档

#### 审查流程

1. 创建 Pull Request
2. 自动运行测试
3. 人工代码审查
4. 修复审查意见
5. 合并代码

## 最佳实践

### 1. 测试驱动开发

```python
# 1. 先写失败的测试
def test_new_feature():
    result = new_function(input)
    assert result == expected

# 2. 运行测试确认失败
# pytest tests/test_new_feature.py -v

# 3. 写最小实现让测试通过
def new_function(input):
    return expected

# 4. 运行测试确认通过
# pytest tests/test_new_feature.py -v

# 5. 重构代码
# 6. 运行测试确认仍然通过
```

### 2. 代码复用原则

- DRY（Don't Repeat Yourself）
- 单一职责原则
- 开闭原则
- 依赖倒置原则

### 3. 性能优化技巧

- 使用缓存减少重复计算
- 优化数据库查询
- 减少网络请求
- 使用懒加载

### 4. 错误处理规范

```python
# 使用明确的错误类型
class CustomError(Exception):
    pass

# 提供有用的错误信息
def process_data(data):
    if not data:
        raise ValueError("Data cannot be empty")

    try:
        # 处理逻辑
        pass
    except SpecificError as e:
        # 记录错误日志
        logger.error(f"Processing failed: {e}")
        # 提供用户友好的错误信息
        raise CustomError("Processing failed, please check your input") from e
```

## 常见问题

### 1. 环境配置问题

#### Q: Python 虚拟环境激活失败

```bash
# Windows
.\venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

#### Q: Node.js 版本不兼容

```bash
# 使用 nvm 管理 Node.js 版本
nvm install 18
nvm use 18
```

### 2. 测试失败排查

#### Q: 前端测试失败

```bash
# 清除缓存
npm test -- --clearCache

# 重新安装依赖
rm -rf node_modules
npm install
```

#### Q: 后端测试失败

```bash
# 检查 Python 环境
python --version
pip list

# 重新安装依赖
pip install -r requirements.txt
```

### 3. 性能问题诊断

#### Q: 搜索响应慢

1. 检查向量索引是否加载
2. 检查数据库查询性能
3. 检查网络延迟

#### Q: 内存占用高

1. 检查是否有内存泄漏
2. 优化数据结构
3. 使用缓存策略

## 工具推荐

### 代码编辑器

- VS Code（推荐）
- WebStorm
- PyCharm

### 调试工具

- Chrome DevTools
- Python Debugger
- React Developer Tools

### 性能分析

- Chrome Performance Tab
- Python cProfile
- Node.js --inspect

## 参考资源

### 官方文档

- [Tauri 文档](https://tauri.app/)
- [React 文档](https://react.dev/)
- [FastAPI 文档](https://fastapi.tiangolo.com/)
- [TypeScript 文档](https://www.typescriptlang.org/)

### 社区资源

- [Stack Overflow](https://stackoverflow.com/)
- [GitHub Discussions](https://github.com/features/discussions)
- [Reddit](https://www.reddit.com/)
```

- [ ] **Step 2: 验证文档创建**

Run: `ls -la docs/development/`

Expected: 目录和文件创建成功

- [ ] **Step 3: Commit**

```bash
git add docs/development/development-guide.md
git commit -m "docs: create development guide document"
```