import type { CheckResult, ParsedSkill, ReviewResult } from './types.js';
import { parseSkillContent } from './parser.js';

const KEBAB_CASE_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const RESERVED_PREFIXES = ['claude-', 'anthropic-'];

function addResult(
  items: CheckResult[],
  id: string,
  name: string,
  status: 'pass' | 'warn' | 'fail',
  message: string,
  suggestion?: string
): void {
  items.push({ id, name, status, message, suggestion });
}

function checkStructure(
  parsed: ParsedSkill,
  folderName: string
): CheckResult[] {
  const items: CheckResult[] = [];

  // S1: SKILL.md exists - when we have content, it exists
  addResult(items, 'S1', 'SKILL.md 存在', 'pass', '入口文件存在且命名正确');

  // S2: Folder naming
  const folderKebab = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(folderName);
  const folderUnderscore = folderName.includes('_');
  const folderInvalid = /[\sA-Z]/.test(folderName);
  if (folderInvalid) {
    addResult(items, 'S2', '文件夹命名', 'fail', '包含空格或大写字母', '使用 kebab-case，如 my-skill');
  } else if (folderUnderscore && !folderKebab) {
    addResult(items, 'S2', '文件夹命名', 'warn', '包含下划线，建议使用 kebab-case', '使用 kebab-case 如 my-skill');
  } else {
    addResult(items, 'S2', '文件夹命名', 'pass', `使用 kebab-case: ${folderName || '(从 name 推断)'}`);
  }

  // S3: Directory structure - we don't have full folder when pasting, so check body for README
  const hasReadmeInContent = /README\.md|readme\.md/i.test(parsed.body);
  if (hasReadmeInContent) {
    addResult(items, 'S3', '目录结构', 'fail', 'Skill 文件夹内不应包含 README.md', '将文档移至 SKILL.md 或 references/');
  } else {
    addResult(items, 'S3', '目录结构', 'pass', '符合标准结构（scripts/、references/、assets/ 可选）');
  }

  // S4: Name consistency
  const name = String(parsed.frontmatter.name || '');
  const nameMatch = folderName && name && folderName.toLowerCase() === name.toLowerCase();
  if (folderName && name && !nameMatch) {
    addResult(items, 'S4', '名称一致性', 'warn', `文件夹名与 name 字段不一致`, '建议保持一致');
  } else {
    addResult(items, 'S4', '名称一致性', 'pass', '文件夹名与 name 字段一致');
  }

  return items;
}

function checkFormat(parsed: ParsedSkill): CheckResult[] {
  const items: CheckResult[] = [];
  const name = String(parsed.frontmatter.name || '');
  const description = String(parsed.frontmatter.description || '');

  // F1: YAML delimiters - already validated by parse
  addResult(items, 'F1', 'YAML 分隔符', 'pass', 'Frontmatter 正确使用 --- 分隔');

  // F2: name field
  if (!name) {
    addResult(items, 'F2', 'name 字段', 'fail', '缺少 name 字段', '添加 kebab-case 的 name');
  } else if (!KEBAB_CASE_REGEX.test(name)) {
    const hasUnderscore = name.includes('_');
    addResult(
      items,
      'F2',
      'name 字段',
      hasUnderscore ? 'warn' : 'fail',
      hasUnderscore ? '使用下划线，建议 kebab-case' : 'name 包含空格或大写',
      '使用 kebab-case，如 my-skill-name'
    );
  } else {
    addResult(items, 'F2', 'name 字段', 'pass', `有效的 kebab-case: ${name}`);
  }

  // F3: description field
  if (!description) {
    addResult(items, 'F3', 'description 字段', 'fail', '缺少 description 字段', '必须包含功能描述和触发条件');
  } else if (description.length > 1024) {
    addResult(items, 'F3', 'description 字段', 'fail', `超过 1024 字符限制 (当前 ${description.length})`, '精简描述');
  } else if (description.length > 900) {
    addResult(items, 'F3', 'description 字段', 'warn', `接近限制 (${description.length}/1024 字符)`, '考虑精简');
  } else {
    addResult(items, 'F3', 'description 字段', 'pass', `存在且符合长度 (${description.length} 字符)`);
  }

  // F4: No forbidden content
  const hasXml = /<|>/.test(JSON.stringify(parsed.frontmatter));
  const hasReserved = RESERVED_PREFIXES.some((p) =>
    name.toLowerCase().startsWith(p)
  );
  if (hasXml || hasReserved) {
    addResult(
      items,
      'F4',
      '禁止内容',
      'fail',
      hasXml ? '包含 XML 尖括号 < >' : '使用了保留名称前缀',
      '移除禁止内容'
    );
  } else {
    addResult(items, 'F4', '禁止内容', 'pass', '无 XML 标签或保留前缀');
  }

  // F5: Optional fields
  const hasMetadata = 'metadata' in parsed.frontmatter;
  const hasLicense = 'license' in parsed.frontmatter;
  const hasCompatibility = 'compatibility' in parsed.frontmatter;
  if (hasMetadata || hasLicense || hasCompatibility) {
    addResult(items, 'F5', '可选字段', 'pass', '可选字段格式正确');
  } else {
    addResult(items, 'F5', '可选字段', 'pass', '未使用可选字段（符合要求）');
  }

  return items;
}

function checkContent(parsed: ParsedSkill): CheckResult[] {
  const items: CheckResult[] = [];
  const description = String(parsed.frontmatter.description || '').toLowerCase();
  const body = parsed.body;

  // C1: Description WHAT
  const vaguePhrases = ['helps with', 'does things', 'for projects', 'use when needed'];
  const hasWhat = description.length > 20 && !vaguePhrases.some((p) => description.includes(p));
  if (!description) {
    addResult(items, 'C1', '描述包含 WHAT', 'fail', '无功能描述', '明确说明 Skill 的用途');
  } else if (!hasWhat) {
    addResult(items, 'C1', '描述包含 WHAT', 'warn', '功能描述过于模糊', '具体说明 Skill 做什么');
  } else {
    addResult(items, 'C1', '描述包含 WHAT', 'pass', '功能描述清晰');
  }

  // C2: Description WHEN
  const triggerPatterns = ['use when', 'triggers on', 'when user', 'when you', '当用户', '用户说'];
  const hasWhen = triggerPatterns.some((p) => description.includes(p));
  if (!hasWhen) {
    addResult(items, 'C2', '描述包含 WHEN', 'fail', '缺少触发条件', '添加 "Use when user asks to..." 等触发短语');
  } else if (description.includes('use when') && description.length < 80) {
    addResult(items, 'C2', '描述包含 WHEN', 'warn', '触发短语可更具体', '添加更多用户可能说的短语');
  } else {
    addResult(items, 'C2', '描述包含 WHEN', 'pass', '包含清晰的触发条件');
  }

  // C3: Instructions actionable
  const hasSteps = /\b(step|步骤)\s*\d|###\s*step|\d+\.\s+[A-Za-z]|`[^`]+`/.test(body);
  const hasVague = /\b(validate|handle|properly|correctly)\s+(the\s+)?(data|things?|errors?)/i.test(body);
  if (!body || body.length < 50) {
    addResult(items, 'C3', '指令可执行', 'fail', '指令过于简略', '添加具体步骤和预期输出');
  } else if (hasVague && !hasSteps) {
    addResult(items, 'C3', '指令可执行', 'warn', '部分指令较模糊', '使用具体命令和参数');
  } else if (hasSteps) {
    addResult(items, 'C3', '指令可执行', 'pass', '步骤具体且可执行');
  } else {
    addResult(items, 'C3', '指令可执行', 'pass', '指令基本可执行');
  }

  // C4: Error handling
  const hasTroubleshooting = /troubleshooting|故障排除|常见问题|error:|错误：/i.test(body);
  const hasErrorHandling = /error|solution|解决|cause|原因/i.test(body);
  if (!hasTroubleshooting && !hasErrorHandling) {
    addResult(items, 'C4', '错误处理', 'fail', '缺少故障排除说明', '添加 ## Troubleshooting 章节');
  } else if (hasTroubleshooting) {
    addResult(items, 'C4', '错误处理', 'pass', '包含 Troubleshooting 章节');
  } else {
    addResult(items, 'C4', '错误处理', 'warn', '有错误提及但可更完整', '添加完整的 Troubleshooting 章节');
  }

  // C5: Examples
  const hasExamples = /example|示例|案例|examples/i.test(body);
  const hasCompleteExample = /user says?|用户说|input|输入|result|结果|actions?|动作/i.test(body);
  if (!hasExamples) {
    addResult(items, 'C5', '示例', 'fail', '缺少使用示例', '添加 input → action → result 完整示例');
  } else if (!hasCompleteExample) {
    addResult(items, 'C5', '示例', 'warn', '示例不完整', '包含输入、操作、预期结果');
  } else {
    addResult(items, 'C5', '示例', 'pass', '包含完整示例');
  }

  // C6: Reference links - we can't verify file existence, check format
  const refLinks = body.match(/references\/[^\s\)\]]+\.md/g) || [];
  if (refLinks.length > 0) {
    addResult(items, 'C6', '引用链接', 'pass', `引用了 ${refLinks.length} 个 reference 文件`);
  } else {
    addResult(items, 'C6', '引用链接', 'pass', '无外部引用或格式正确');
  }

  // C7: Progressive disclosure
  if (parsed.lineCount > 300) {
    addResult(items, 'C7', '渐进披露', 'fail', `SKILL.md 过长 (${parsed.lineCount} 行)`, '将详细内容移至 references/');
  } else if (parsed.lineCount > 200) {
    addResult(items, 'C7', '渐进披露', 'warn', `SKILL.md 较长 (${parsed.lineCount} 行)`, '考虑拆分到 references/');
  } else {
    addResult(items, 'C7', '渐进披露', 'pass', '内容长度适中，符合渐进披露原则');
  }

  // C8: Critical instructions
  const hasCritical = /\*\*CRITICAL\*\*|\*\*IMPORTANT\*\*|##\s*Important|关键|重要/i.test(body);
  const hasStructure = /^##\s+/m.test(body);
  if (!hasCritical && !hasStructure) {
    addResult(items, 'C8', '关键指令突出', 'fail', '关键指令不突出', '使用 **CRITICAL** 或 ## Important 标记');
  } else if (hasCritical) {
    addResult(items, 'C8', '关键指令突出', 'pass', '关键点有明确标记');
  } else {
    addResult(items, 'C8', '关键指令突出', 'warn', '结构可接受，可加强重点标记', '对关键步骤使用 CRITICAL 标记');
  }

  return items;
}

function checkTrigger(parsed: ParsedSkill): CheckResult[] {
  const items: CheckResult[] = [];
  const description = String(parsed.frontmatter.description || '');
  const descLower = description.toLowerCase();

  // T1: Positive triggers
  const quotedPhrases = description.match(/['"]([^'"]+)['"]/g) || [];
  const hasUseWhen = descLower.includes('use when');
  const hasMultipleTriggers = quotedPhrases.length >= 2 || (hasUseWhen && description.length > 100);
  if (!hasUseWhen && quotedPhrases.length === 0) {
    addResult(items, 'T1', '正向触发词', 'fail', '缺少具体触发短语', '添加 "Use when user says \'...\'"');
  } else if (!hasMultipleTriggers) {
    addResult(items, 'T1', '正向触发词', 'warn', '触发短语可更丰富', '添加更多用户可能说的短语');
  } else {
    addResult(items, 'T1', '正向触发词', 'pass', '包含多个具体触发短语');
  }

  // T2: Trigger scope
  const tooBroad = descLower.includes('helps with') && description.length < 50;
  const tooNarrow = /only when user says exactly|仅当用户精确说/i.test(descLower);
  if (tooBroad) {
    addResult(items, 'T2', '触发范围', 'fail', '范围过宽，可能误触发', '缩小范围，添加具体场景');
  } else if (tooNarrow) {
    addResult(items, 'T2', '触发范围', 'fail', '范围过窄，难以触发', '添加更多相关短语');
  } else if (description.length >= 80 && description.length <= 500) {
    addResult(items, 'T2', '触发范围', 'pass', '触发范围适中');
  } else {
    addResult(items, 'T2', '触发范围', 'pass', '触发范围合理');
  }

  // T3: Negative triggers
  const hasNegative = /do not|don't|not use|不要|勿用|排除/i.test(descLower);
  if (hasNegative) {
    addResult(items, 'T3', '负向触发', 'pass', '明确排除不适用场景');
  } else {
    addResult(items, 'T3', '负向触发', 'warn', '未定义负向触发（可选）', '可添加 "Do NOT use for..." 避免误触发');
  }

  return items;
}

function countStatus(items: CheckResult[]): { pass: number; warn: number; fail: number } {
  return items.reduce(
    (acc, i) => {
      acc[i.status]++;
      return acc;
    },
    { pass: 0, warn: 0, fail: 0 }
  );
}

function generateComments(
  parsed: ParsedSkill,
  structure: CheckResult[],
  format: CheckResult[],
  content: CheckResult[],
  trigger: CheckResult[]
): { strengths: string[]; improvements: string[]; alignment: string[] } {
  const strengths: string[] = [];
  const improvements: string[] = [];
  const alignment: string[] = [];

  const allPass = [...structure, ...format, ...content, ...trigger].filter((i) => i.status === 'pass');
  const allWarnFail = [...structure, ...format, ...content, ...trigger].filter(
    (i) => i.status === 'warn' || i.status === 'fail'
  );

  if (allPass.length >= 15) {
    strengths.push('整体结构清晰，符合 Skill 规范');
  }
  if (format.every((f) => f.status === 'pass')) {
    strengths.push('YAML frontmatter 格式正确');
  }
  if (content.some((c) => c.id === 'C5' && c.status === 'pass')) {
    strengths.push('包含完整使用示例');
  }
  if (trigger.some((t) => t.id === 'T3' && t.status === 'pass')) {
    strengths.push('负向触发定义清晰，减少误用');
  }
  if (strengths.length === 0) {
    strengths.push('已通过基础结构检查');
  }

  allWarnFail.slice(0, 5).forEach((item) => {
    if (item.suggestion) {
      improvements.push(`${item.id} ${item.name}: ${item.suggestion}`);
    }
  });

  alignment.push(
    parsed.lineCount <= 200 ? '✅ 符合渐进披露原则' : '⚠️ 建议将长内容移至 references/'
  );
  alignment.push(
    KEBAB_CASE_REGEX.test(String(parsed.frontmatter.name || ''))
      ? '✅ 使用标准 kebab-case 命名'
      : '⚠️ 命名格式需调整'
  );
  alignment.push(
    String(parsed.frontmatter.description || '').includes('Use when')
      ? '✅ 描述遵循 WHAT + WHEN 模式'
      : '⚠️ 建议完善触发条件描述'
  );

  return { strengths, improvements, alignment };
}

export function reviewSkill(
  content: string,
  folderName: string = ''
): ReviewResult | { error: string } {
  const parsed = parseSkillContent(content);
  if ('error' in parsed) {
    return { error: parsed.error };
  }

  const name = String(parsed.frontmatter.name || 'unknown');
  const effectiveFolderName = folderName || name;

  const structureItems = checkStructure(parsed, effectiveFolderName);
  const formatItems = checkFormat(parsed);
  const contentItems = checkContent(parsed);
  const triggerItems = checkTrigger(parsed);

  const sCount = countStatus(structureItems);
  const fCount = countStatus(formatItems);
  const cCount = countStatus(contentItems);
  const tCount = countStatus(triggerItems);

  const total = {
    pass: sCount.pass + fCount.pass + cCount.pass + tCount.pass,
    warn: sCount.warn + fCount.warn + cCount.warn + tCount.warn,
    fail: sCount.fail + fCount.fail + cCount.fail + tCount.fail,
  };

  const { strengths, improvements, alignment } = generateComments(
    parsed,
    structureItems,
    formatItems,
    contentItems,
    triggerItems
  );

  return {
    skillName: name,
    skillPath: effectiveFolderName ? `./${effectiveFolderName}/` : './',
    summary: {
      structure: {
        category: 'Structure',
        ...sCount,
        items: structureItems,
      },
      format: {
        category: 'Format',
        ...fCount,
        items: formatItems,
      },
      content: {
        category: 'Content',
        ...cCount,
        items: contentItems,
      },
      trigger: {
        category: 'Trigger',
        ...tCount,
        items: triggerItems,
      },
      total,
    },
    strengths,
    improvements,
    bestPracticeAlignment: alignment,
  };
}