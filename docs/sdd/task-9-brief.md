### Task 9: 最终验证和提交

**Files:**
- All modified files

**Interfaces:**
- Consumes: 所有更新后的文档
- Produces: 完整的文档更新

- [ ] **Step 1: 运行所有测试验证**

Run: `npm test -- --run`

Expected: 所有测试通过

- [ ] **Step 2: 运行后端测试验证**

Run: `cd python-sidecar && python -m pytest -q`

Expected: 110 passed, 2 warnings

- [ ] **Step 3: 验证文档结构**

Run: `find docs -name "*.md" -type f | sort`

Expected: 文档结构完整

- [ ] **Step 4: 最终提交**

```bash
git add .
git commit -m "docs: complete CLAUDE.md and project plan update"
```

- [ ] **Step 5: 推送到远程仓库**

Run: `git push origin master`

Expected: 推送成功