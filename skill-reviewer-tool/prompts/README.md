# Skill 审查 API 提示词

本目录提供**单文件**提示词，直接复制到接口的 system message 即可。

## 使用方式

1. 打开 `prompt.md`
2. 复制「System Message」部分到接口的 system message
3. 用户消息中放入待审查的 SKILL.md 内容（将 `{{SKILL_CONTENT}}` 替换为实际内容）
4. 设置 `response_format: { "type": "json_object" }`（OpenAI 兼容）

## 参考规范

- [Anthropic: The Complete Guide to Building Skills for Claude](https://resources.anthropic.com/hubfs/The-Complete-Guide-to-Building-Skill-for-Claude.pdf)
- [Anthropic Best Practices](https://console.anthropic.com/docs/agents-and-tools/agent-skills/best-practices)
- [Cursor Skills Docs](https://cursor.com/docs/skills)
