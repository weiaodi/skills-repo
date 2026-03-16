---
name: skill-reviewer
description: 审查 SKILL.md 文档质量。Use when user says 审查 skill、审查这个文档、review skill、check skill quality、帮我审查传入的 SKILL 文档、这份文档是否合理、生成审查 API 的 prompt、准备 skill 审查的接口请求。
---

# Skill 审查

根据 Anthropic、skill-reviewer 及业界最佳实践，对用户传入的 SKILL.md 内容进行系统性审查。

## 触发条件

当用户说「审查」「review」「check skill」「这份文档是否合理」「生成审查 API 的 prompt」并**提供 SKILL.md 内容**（粘贴、@ 引用文件、或附带在消息中）时，执行审查。

## 两种使用场景

| 场景 | 输出格式 | 说明 |
|------|----------|------|
| **Cursor 内直接审查** | Markdown | 在对话中直接输出可读的审查报告 |
| **skill-reviewer-tool 网页** | JSON | 用户需调用 API 获取 JSON，粘贴到 `skill-reviewer-tool` 网页解析；此时使用 `prompts/prompt.md` 作为 API 提示词，并设置 `response_format: { type: "json_object" }`，且 items 的 id 必须为 S1-S4、F1-F5、C1-C8、T1-T3 |

## 审查规范

参考项目内 `skill-reviewer-tool/prompts/prompt.md`，重点包括：

### 1. Anthropic 官方规范
- 文件结构：SKILL.md 存在、kebab-case 命名、不含 README.md
- YAML frontmatter：name（kebab-case）、description（≤1024 字符）、无 XML、无保留前缀
- description 格式：[What it does] + [When to use it] + [触发短语]
- 指令：具体可执行、有错误处理、有完整示例、渐进披露

### 2. skill-reviewer 20 项检查
- Structure (S1-S4)、Format (F1-F5)、Content (C1-C8)、Trigger (T1-T3)

### 3. 其他最佳实践
- 简洁、第三人称、动名词命名

## 输出格式

输出 **Markdown** 格式的审查报告，结构如下：

```markdown
# 🔍 Skill Review: {skillName}

> 路径: `{skillPath}`

## 📊 汇总

| 类别 | ✅ 通过 | ⚠️ 警告 | ❌ 失败 |
|------|---------|---------|---------|
| Structure | n | n | n |
| Format | n | n | n |
| Content | n | n | n |
| Trigger | n | n | n |
| **总计** | **n** | **n** | **n** |

---

## 📁 Structure
- ✅/⚠️/❌ **S1 检查项名** — 描述
  > 💡 建议（若有）

## 📋 Format / 📝 Content / 🎯 Trigger
（同上格式）

---

## 💡 审查意见

### 优点
### 改进建议
### 最佳实践
```

## 执行步骤

1. **判断场景**：若用户说「生成 API prompt」「准备接口请求」「要用 skill-reviewer-tool 网页」→ 提供 `skill-reviewer-tool/prompts/prompt.md` 的用法说明及 API 调用示例；否则进入步骤 2。
2. 读取用户提供的 SKILL.md 内容（粘贴、@ 引用、或消息中的代码块）
3. 解析 YAML frontmatter 与正文
4. 按 20 项检查清单逐项评估（pass/warn/fail）
5. 汇总并输出 **Markdown** 报告（Cursor 内直接审查时）
