# Notion to Obsidian Migrator

> 🛠️ 专治 Notion 第三方导出工具（NoteShift 等）的两大遗留问题：**正文丢失** + **关联乱码**

把 Notion 搬到 Obsidian，你大概率用的是 [NoteShift](https://noteshift.com) 之类的迁移工具。它们能把你的数据库结构和属性导出为 Markdown + YAML，但经常有两个硬伤：

| 问题 | 表现 | 本工具的修复 |
|------|------|-------------|
| 🚫 正文丢失 | 打开笔记只有 YAML 头信息和标题，正文空白 | ✅ 通过 Notion API 自动补全全部正文 |
| 🔗 关联乱码 | 标签和关联字段显示为 `31eccbb5-e0a0-...` UUID | ✅ 自动替换为 `[[笔记标题]]` 双向链接 |
| 📝 冗余字段 | 多出 `创建时间`、`上次编辑时间` 等重复属性 | ✅ 自动清理 |

---

## 使用前提

- 你已经用 NoteShift 或类似工具，从 Notion 导出了 Markdown 文件到本地
- 导出的文件 frontmatter 中包含 `Notion_ID` 字段（NoteShift 默认会带）
- 本机已安装 [Node.js](https://nodejs.org)（v18+）

---

## 快速开始（3 步搞定）

### Step 1：获取 Notion Token

1. 打开 👉 [https://www.notion.so/my-integrations](https://www.notion.so/my-integrations)
2. 点击 **"+ New integration"**
3. 名称随便填（如 `obsidian-export`），选择你的 Workspace
4. **Capabilities** 里只勾选 **Read content**，点 **Save**
5. 复制生成的 **Internal Integration Secret**（以 `ntn_` 开头）
6. ⚠️ **关键一步**：回到 Notion，打开你要导出的**顶层页面**（比如你的「第二大脑」主页），点击右上角 `···` → `Connections` → 添加刚才创建的 integration

### Step 2：配置

```bash
git clone https://github.com/banpie/notion-to-obsidian-migrator.git
cd notion-to-obsidian-migrator
npm install
cp .env.example .env
```

编辑 `.env` 文件：

```env
# 你刚才复制的 Token
NOTION_TOKEN=ntn_xxxxxxxxxxxxxxxxxxxxxxxxx

# 你的 Obsidian Vault 绝对路径
VAULT_PATH=/Users/你的用户名/Documents/我的笔记库

# 要扫描的文件夹（逗号分隔，写你的顶层目录名）
TARGET_DIRS=文件夹A,文件夹B,文件夹C
```

### Step 3：运行

```bash
# 第一步：补全缺失的正文（需要联网，调用 Notion API）
npm run step1

# 第二步：清理数据（纯本地，不联网，几秒完成）
npm run step2
```

搞定！去 Obsidian 里看看你的笔记，正文回来了，关联也能点击跳转了 🎉

---

## 它能做什么？

- ✅ 自动检测哪些文件缺正文，只处理需要补全的文件
- ✅ 5 并发请求，自动限流重试，5 万篇笔记约 20 分钟跑完
- ✅ 将 Notion UUID 关联转为 Obsidian `[[双向链接]]`
- ✅ 将标签 UUID 还原为可读的标签名
- ✅ 清理 `创建时间`、`上次编辑时间` 等冗余字段
- ✅ 可安全重复运行，已有正文的文件会自动跳过

## 它不能做什么？

- ❌ **不能替代 NoteShift**：本工具不负责初始导出，你需要先用 NoteShift 把 Notion 数据库导出为 Markdown
- ❌ **不下载图片**：Notion 图片链接会保留为 URL，但图片文件不会下载到本地（Notion API 图片链接 1 小时后过期）
- ❌ **不处理数据库视图**：Notion 的表格视图、看板视图等需要在 Obsidian 中用 [Bases](https://obsidian.md/bases) 或 Dataview 插件重建
- ❌ **不处理 Notion 公式/汇总列**：Formula 和 Rollup 属性在导出时已经被 NoteShift 展开为静态值

---

## 常见问题

**Q：运行报错 `Unauthorized`？**
→ 检查你的 Token 是否正确，以及是否在 Notion 页面的 Connections 中添加了 integration。

**Q：运行完发现有些文件还是空的？**
→ 这些文件在 Notion 里本身就没有正文内容（比如只有标题的空条目），脚本会自动跳过它们。

**Q：可以只处理某个文件夹吗？**
→ 可以，在 `.env` 的 `TARGET_DIRS` 中只写那个文件夹名即可。

**Q：处理后数据不对，能回滚吗？**
→ 建议运行前先用 Git 提交一次：`git add -A && git commit -m "backup"`，这样随时可以 `git checkout .` 回滚。

---

## License

MIT
