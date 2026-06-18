# Cogni

> Your AI-powered second brain — turn scattered knowledge into connected insights

Cogni 是一个稳定、可信、可打包交付的本地知识中枢 MVP。已完成产品化改造，具备完整的测试覆盖和现代化的架构。

## 项目状态

- **当前版本**：v0.2.0
- **测试覆盖**：后端 110 passed，前端 22 passed
- **架构状态**：产品化完成，准备下一阶段

## 核心功能

- 📚 **多模态知识导入**：支持 PDF、Markdown、代码、网页、音频、图片
- 🔍 **AI 驱动搜索**：自然语言查询，结果可追溯
- 🕸️ **知识图谱**：交互式知识关系可视化
- ⏱️ **时间线视图**：跟踪知识获取过程
- 🔒 **本地优先**：数据保留在本地设备
- 🤖 **DeepSeek AI**：由 DeepSeek LLM 提供智能响应
- 📊 **知识洞察**：发现知识模式和空白

## 技术栈

- **桌面应用**：Tauri 2.0 (Rust + Web)
- **前端**：React 18 + TypeScript + TailwindCSS
- **后端**：Python FastAPI (Sidecar)
- **AI**：DeepSeek (primary) / OpenAI / Claude via LiteLLM
- **向量化**：Sentence Transformers (local) or OpenAI
- **向量数据库**：ChromaDB
- **关系数据库**：SQLite
- **OCR**：PaddleOCR
- **网页抓取**：Trafilatura + BeautifulSoup

## 快速开始

### 环境要求

- Node.js >= 18
- Python >= 3.9
- Rust (via [rustup](https://rustup.rs/))

### 安装步骤

1. 克隆仓库：
   ```bash
   git clone https://github.com/Study0915/cogni.git
   cd cogni
   ```

2. 安装前端依赖：
   ```bash
   npm install
   ```

3. 配置 Python sidecar：
   ```bash
   cd python-sidecar
   python -m venv venv
   .\venv\Scripts\activate  # Windows
   # source venv/bin/activate  # macOS/Linux
   pip install -r requirements.txt
   cd ..
   ```

4. 配置 API 密钥：
   - 复制 `python-sidecar/.env.example` 到 `python-sidecar/.env`
   - 添加 DeepSeek API 密钥：`DEEPSEEK_API_KEY=your_key_here`
   - （可选）添加 OpenAI API 密钥用于向量化：`OPENAI_API_KEY=your_key_here`

5. 启动开发服务器：
   ```bash
   # Windows
   dev.bat

   # 或手动启动
   npm run tauri dev
   ```

## 开发验证

### 测试运行

```bash
# 后端测试
cd python-sidecar
python -m pytest -q

# 前端测试
npm test -- --run

# Smoke 测试
# 参考 docs/ops/windows-smoke-checklist.md
```

### 性能指标（目标）

- 搜索响应时间：< 500ms（目标）
- 聊天流式响应延迟：< 100ms（目标）
- 图谱加载时间：< 2s（目标）
- 启动时间：< 5s（目标）

## 项目结构

```
cogni/
├── src/                    # React 前端
│   ├── components/         # UI 组件
│   ├── stores/             # Zustand 状态管理
│   ├── hooks/              # 自定义 Hooks
│   ├── utils/              # 工具函数
│   └── styles/             # CSS 样式
├── src-tauri/              # Tauri Rust 后端
│   └── src/                # Rust 源代码
├── python-sidecar/         # Python AI 后端
│   ├── src/                # Python 源代码
│   │   ├── api/            # FastAPI 路由
│   │   ├── db/             # 数据库模型
│   │   ├── kg/             # 知识图谱
│   │   ├── llm/            # LLM 客户端
│   │   ├── parsers/        # 文件解析器
│   │   └── rag/            # RAG 组件
│   └── requirements.txt    # Python 依赖
├── docs/                   # 项目文档
│   ├── superpowers/        # 设计文档和实施计划
│   ├── status/             # 项目状态跟踪
│   ├── changelog/          # 版本更新记录
│   ├── development/        # 开发指南
│   └── ops/                # 运维文档
├── package.json
├── dev.bat                 # 开发脚本 (Windows)
├── build.bat               # 构建脚本 (Windows)
└── README.md
```

## 文档

- [项目状态跟踪](docs/status/project-status.md) - 当前项目状态和关键指标
- [版本更新记录](docs/changelog/CHANGELOG.md) - 版本历史和变更记录
- [开发指南](docs/development/development-guide.md) - 开发环境配置和最佳实践
- [设计文档](docs/superpowers/specs/) - 系统设计和架构决策
- [实施计划](docs/superpowers/plans/) - 任务分解和执行计划
- [运维文档](docs/ops/) - 部署、监控和故障排查

## 构建生产版本

### Windows
```bash
# 使用构建脚本
build.bat

# 或手动构建
npm run tauri build
```

### 输出文件
构建完成后，应用文件位于：
- `src-tauri/target/release/` - 可执行文件
- `src-tauri/target/release/bundle/` - 安装包

## 许可证

MIT

## 致谢

- [Tauri](https://tauri.app/) - 桌面应用框架
- [FastAPI](https://fastapi.tiangolo.com/) - Python Web 框架
- [DeepSeek](https://deepseek.com/) - AI 语言模型
- [Sentence Transformers](https://www.sbert.net/) - 文本向量化
- [Cytoscape.js](https://js.cytoscape.org/) - 图谱可视化
