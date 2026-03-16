---
name: work-assistant
description: 汇总本周工作内容（Kdev 代码 + Docs 文档），整合后填写周报 C14。Use when user says 本周周报、本周工作汇总、周五工作整理、周报、帮我整理本周工作。
---

# 工作助手

汇总本周 Kdev 代码产出与 Docs 文档变更，整合后通过 write-doc / write-sheet 写入。**浏览器仅可查看，写入须通过 docs-skills-assistant API。**

**目标链接（使用时替换为实际 URL）：**

- Kdev：https://kdev.corp.kuaishou.com/web/workbench/personalView
- Docs：https://docs.corp.kuaishou.com
- 工作汇总文档（write-doc 目标）：https://docs.corp.kuaishou.com/k/home/VB75R9wYbtCs/fcABN-of5kdVlMpi3KTFZguN3
- 周报表格（write-sheet 目标）：https://docs.corp.kuaishou.com/t/home/VNC_jWuh0Lnw/fcACLohqWf_xkw1ceprLjp1Fr?section=460187619

## 核心原则

- **禁止旧数据**：所有查询、整合、填写均基于本周（周一到今天）实时数据
- **写入方式**：任务 3 用 `write-doc` 追加到文档末尾；任务 4 用 `write-sheet` 写入 C14

---

## Instructions

### Step 1: 代码产出查询（Kdev）

1. 访问 Kdev 个人工作台，查看近期活动
2. **时间筛选**：仅本周（本周一至今天）的代码提交，禁止使用旧数据或缓

### Step 3: 工作内容整合

合并任务 1、2 的**实时查询结果**，使用 **write-doc** **追加**到目标文档**末尾**，**禁止覆盖**。

**整合格式（严格遵守）**：

- **大标题**：`## 本周 YYYY-MM-DD ~ YYYY-MM-DD`（本周一至今天）
- **顺序**：Kdev 全部在前、Docs 全部在后，不可颠倒
- **时间列**：格式 `周X HH:mm`
- **提交链接**：每行填写该次提交对应的具体链接
- **文档链接**：使用 docs-skills-assistant search 命令获取的真实可访问链接，每行填写该文档对应的真实可访问链接

```markdown
## 本周 YYYY-MM-DD ~ YYYY-MM-DD

| 提交名称 | 时间      | 提交链接           |
| -------- | --------- | ------------------ |
| xxx      | 周X HH:mm |    该次提交的具体链接    |

本周工作汇总：

工作内容：

- 功能点1
- 功能点2

| 文档名称 | 更新时间  | 文档链接（超链接） |
| -------- | --------- | ------------------ |
| xxx      | 周X HH:mm |    该文档的具体链接    |

本周总计：N 个文档

主要围绕 XXX 主题，包括 xxx、xxx 等技术记录。
```

### Step 4: 周报填写

- 使用 **write-sheet** 向 C14 单元格写入
- 内容基于任务 3 整合结果，**禁止填写旧周报或历史数据**

**输出格式（严格遵守）**：

```markdown
1. xxx
2. xxx
3. xxx
   https://docs.corp.kuaishou.com/k/home/VB75R9wYbtCs/fcABN-of5kdVlMpi3KTFZguN3   
```

- 工作内容以 `1.` `2.` `3.` 编号；最后一行 `周报链接：` 与链接之间空两个字符

---

## Examples

### 案例：用户说「本周周报」

**执行步骤：**

1. 查询 Kdev 本周代码提交 → 输出表格 + 功能点
2. 查询 Docs 本周编辑文档（search 获取真实链接）→ 输出表格 + 汇总
3. 合并后 write-doc 追加到工作汇总文档末尾
4. 精简为编号列表，write-sheet 写入周报 C14

**结果：** 周报 C14 已填写，附带工作汇总文档链接

---

### write-doc 写入案例

追加到工作汇总文档末尾的内容，须符合 Step 3 整合格式：

```markdown
## 本周 2025-03-10 ~ 2025-03-14

| 提交名称             | 时间       | 提交链接           |
| -------------------- | ---------- | ------------------ |
| feat: 白板工具栏优化 | 周一 14:30 | 该次提交的具体链接 |
| fix: 颜色选择器样式  | 周三 10:15 | 该次提交的具体链接 |

本周工作汇总：

工作内容：

- 白板工具栏交互优化
- 颜色选择器样式修复

| 文档名称     | 更新时间   | 文档链接（超链接） |
| ------------ | ---------- | ------------------ |
| 白板设计规范 | 周二 16:20 | 该文档的具体链接   |
| 周报填写说明 | 周四 09:00 | 该文档的具体链接   |

本周总计：2 个文档

主要围绕白板功能与设计规范，包括工具栏、颜色选择等记录。
```

> 说明：表格中的「该次提交的具体链接」「该文档的具体链接」为占位，实际写入时替换为 Kdev 提交链接、Docs search 获取的真实可访问链接。

---
