import type { ParsedSkill } from './types.js';

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

/** 严格解析 YAML frontmatter，仅允许 key: value 及合法的嵌套结构 */
function parseSimpleYaml(str: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const lines = str.split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const keyMatch = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (keyMatch) {
      const [, key, value] = keyMatch;
      let val: unknown = value;

      if (key === 'metadata' && (value === '' || value.trim() === '')) {
        const block: string[] = [];
        i++;
        while (i < lines.length && /^\s/.test(lines[i])) {
          block.push(lines[i]);
          i++;
        }
        i--;
        val = block.length > 0 ? parseSimpleYaml(block.map((l) => l.replace(/^\s{2,}/, '')).join('\n')) : {};
      } else if (value === '' || value === '|' || value === '>') {
        const multi: string[] = [];
        i++;
        while (i < lines.length && /^\s/.test(lines[i])) {
          multi.push(lines[i].replace(/^\s+/, ''));
          i++;
        }
        val = multi.join('\n').trim();
        i--;
      } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        val = value.slice(1, -1);
      } else if (value === 'true') val = true;
      else if (value === 'false') val = false;
      else if (value === 'null') val = null;
      else if (/^\d+$/.test(value.trim())) val = parseInt(value, 10);
      else if (value.startsWith('[')) {
        try {
          val = JSON.parse(value.replace(/'/g, '"'));
        } catch {
          val = value;
        }
      } else {
        val = value.trim();
      }

      result[key] = val;
    } else {
      const trimmed = line.trim();
      if (trimmed !== '') {
        throw new Error(`Frontmatter 格式无效：第 ${i + 1} 行 "${trimmed.slice(0, 50)}${trimmed.length > 50 ? '...' : ''}" 不符合 key: value 规则`);
      }
    }
    i++;
  }
  return result;
}

export function parseSkillContent(content: string): ParsedSkill | { error: string } {
  const match = content.match(FRONTMATTER_REGEX);
  if (!match) {
    return { error: '缺少有效的 YAML frontmatter，需以 --- 开头和结尾' };
  }

  const [, frontmatterStr, body] = match;
  if (!frontmatterStr || body === undefined) {
    return { error: 'Frontmatter 或正文为空' };
  }

  try {
    const frontmatter = parseSimpleYaml(frontmatterStr);
    if (!frontmatter || typeof frontmatter !== 'object') {
      return { error: 'Frontmatter 解析结果无效' };
    }

    const name = String(frontmatter.name ?? '').trim();
    const description = String(frontmatter.description ?? '').trim();
    if (!name) return { error: '缺少必填字段 name' };
    if (!description) return { error: '缺少必填字段 description' };

    const lineCount = content.split(/\r?\n/).length;

    return {
      frontmatter,
      body: body.trim(),
      rawContent: content,
      lineCount,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Frontmatter 解析失败' };
  }
}
