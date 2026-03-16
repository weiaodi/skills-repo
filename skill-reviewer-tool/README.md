# Skill 审查工具

基于 [skill-reviewer](https://github.com/alienzhou/skill-reviewer) 与 [Anthropic Skill 构建指南](https://resources.anthropic.com/hubfs/The-Complete-Guide-to-Building-Skill-for-Claude.pdf) 的 Skill 定义审查工具。

## 功能

- **20 项检查清单**：覆盖 Structure、Format、Content、Trigger 四大类
- **Web 界面**：粘贴或上传 SKILL.md，即时查看审查结果
- **纯前端实现**：TypeScript + Vite，无需后端，数据不离开本地

## 检查项概览

| 类别 | 检查项 | 说明 |
|------|--------|------|
| 📁 Structure | S1-S4 | SKILL.md 存在、文件夹命名、目录结构、名称一致性 |
| 📋 Format | F1-F5 | YAML 分隔符、name/description 字段、禁止内容、可选字段 |
| 📝 Content | C1-C8 | 描述 WHAT/WHEN、指令可执行、错误处理、示例、引用、渐进披露、关键指令 |
| 🎯 Trigger | T1-T3 | 正向触发词、触发范围、负向触发 |

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 预览构建结果
npm run preview
```

## 使用方式

### 方式一：解析接口结果（推荐）

1. 手动调用审查接口（大模型 API），获取 JSON 结果
2. 切换到「解析结果」标签，将 JSON 粘贴到输入框
3. 点击「解析并显示」，在页面查看审查报告

### 方式二：规则审查

1. 切换到「粘贴内容」或「上传文件」标签
2. 粘贴 SKILL.md 内容或上传 .md 文件
3. 点击「规则审查」，在页面内查看本地规则检查结果

## 项目结构

```
skill-reviewer-tool/
├── src/
│   ├── main.ts      # 入口与 UI
│   ├── reviewer.ts  # 20 项审查逻辑
│   ├── parser.ts    # YAML frontmatter 解析
│   ├── types.ts     # 类型定义
│   └── style.css    # 样式
├── index.html
├── package.json
└── README.md
```

## 参考

- [skill-reviewer](https://github.com/alienzhou/skill-reviewer)
- [The Complete Guide to Building Skills for Claude](https://resources.anthropic.com/hubfs/The-Complete-Guide-to-Building-Skill-for-Claude.pdf)
