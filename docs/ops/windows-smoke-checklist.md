# Windows Smoke Checklist

## 前置条件

- Python 3.9+ 已安装
- Node.js 18+ 已安装
- Rust toolchain 已安装 (用于 Tauri 构建)

## 1. 启动开发环境

```bat
dev.bat
```

预期: sidecar 和前端均启动，浏览器打开 `http://localhost:1420`

## 2. 验证 sidecar 健康

```bash
curl http://127.0.0.1:8000/health
```

预期: 返回 `{"status":"healthy",...}`

## 3. 运行后端测试

```bash
cd python-sidecar
python -m pytest -q
```

预期: 全部通过，无 Pydantic/SQLAlchemy 弃用警告

## 4. 运行前端测试

```bash
npm test -- --run
```

预期: 全部通过

## 5. 导入知识文件

1. 点击界面中的"导入"按钮
2. 选择一个 Markdown 或 PDF 文件
3. 确认文件出现在知识列表中

## 6. 搜索验证

1. 按 `Ctrl+K` 打开搜索
2. 输入已导入文件中的关键词
3. 确认搜索结果来自真实数据（有 score 和 source）

## 7. 聊天验证

1. 按 `Ctrl+/` 打开聊天面板
2. 提问与已导入内容相关的问题
3. 确认回复附带 sources 列表

## 8. 图谱与实体验证

1. 切换到"图谱"视图
2. 如果有已索引数据且配置了 LLM API key：
   - 确认显示从真实数据库抽取的节点和关系
   - 节点应包含实体名称和类型
   - 边应显示关系类型
3. 如果无数据或未配置 LLM：
   - 确认显示"暂无图谱数据"空态（而非 demo 图）
4. 数据库验证（可选）：
   ```bash
   cd python-sidecar
   python -c "from src.db.database import SessionLocal; from src.db.models import Entity, Relation, ItemEntityMention; db = SessionLocal(); print(f'Entities: {db.query(Entity).count()}, Relations: {db.query(Relation).count()}, Mentions: {db.query(ItemEntityMention).count()}')"
   ```

## 9. Sidecar 状态验证

1. 观察页面顶部是否有 sidecar 状态栏
2. 如果 sidecar 在线，不应显示状态栏
3. 如果 sidecar 离线，应显示离线提示和重试按钮

## 10. 打包验证（可选）

```bash
npm run tauri build
```

预期: 构建成功，生成安装包
