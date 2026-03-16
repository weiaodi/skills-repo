/**
 * 根据检查项 ID 在 SKILL.md 内容中定位对应位置，用于点击跳转和选中
 */
export function getSelectionRange(checkId: string, content: string): { start: number; end: number } | null {
  if (!content) return null

  const lines = content.split(/\r?\n/)
  const lineStarts: number[] = []
  let pos = 0
  for (const line of lines) {
    lineStarts.push(pos)
    pos += line.length + 1 // +1 for newline
  }

  const getLineRange = (lineIndex: number): { start: number; end: number } => {
    const start = lineStarts[lineIndex]
    const end = lineIndex < lines.length - 1 ? lineStarts[lineIndex + 1] - 1 : content.length
    return { start, end }
  }

  const matchLine = (pattern: RegExp): number => {
    for (let i = 0; i < lines.length; i++) {
      if (pattern.test(lines[i])) return i
    }
    return -1
  }

  const getFrontmatterBlock = (): { start: number; end: number } | null => {
    const firstDash = content.indexOf('---')
    if (firstDash < 0) return null
    const secondDash = content.indexOf('---', firstDash + 3)
    if (secondDash < 0) return null
    return { start: firstDash, end: secondDash + 3 }
  }

  const getLineRangeForKey = (key: string): { start: number; end: number } | null => {
    const re = new RegExp(`^${key}:\\s*`)
    const idx = matchLine(re)
    if (idx < 0) return null
    return getLineRange(idx)
  }

  const getDescriptionRange = (): { start: number; end: number } | null => {
    const descLineIdx = matchLine(/^description:\s*/)
    if (descLineIdx < 0) return null
    const start = lineStarts[descLineIdx]
    let end: number
    const value = lines[descLineIdx].replace(/^description:\s*/, '').trim()
    if (value === '' || value === '|' || value === '>') {
      let lastIdx = descLineIdx + 1
      while (lastIdx < lines.length && /^\s/.test(lines[lastIdx])) lastIdx++
      end = lastIdx < lines.length ? lineStarts[lastIdx] - 1 : content.length
    } else {
      end = lineStarts[descLineIdx] + lines[descLineIdx].length
    }
    return { start, end }
  }

  const getBodyRange = (): { start: number; end: number } | null => {
    const secondDash = content.indexOf('---', 3)
    if (secondDash < 0) return null
    return { start: secondDash + 4, end: content.length }
  }

  const getSectionRange = (patterns: RegExp[]): { start: number; end: number } | null => {
    for (const pattern of patterns) {
      for (let i = 0; i < lines.length; i++) {
        if (pattern.test(lines[i])) {
          const start = lineStarts[i]
          let endIdx = lines.length
          for (let j = i + 1; j < lines.length; j++) {
            if (/^##\s+/.test(lines[j]) || (i > 0 && /^#\s+/.test(lines[j]))) {
              endIdx = j
              break
            }
          }
          const end = endIdx < lines.length ? lineStarts[endIdx] - 1 : content.length
          return { start, end }
        }
      }
    }
    return null
  }

  const getFirstBodySection = (): { start: number; end: number } | null => {
    const secondDash = content.indexOf('---', 3)
    if (secondDash < 0) return null
    const bodyStart = secondDash + 4
    const bodyStartLineIdx = lines.findIndex((_, i) => lineStarts[i] >= bodyStart)
    if (bodyStartLineIdx < 0) return getBodyRange()
    for (let i = bodyStartLineIdx; i < lines.length; i++) {
      if (/^##\s+/.test(lines[i])) {
        const start = lineStarts[i]
        let endIdx = lines.length
        for (let j = i + 1; j < lines.length; j++) {
          if (/^##\s+/.test(lines[j])) {
            endIdx = j
            break
          }
        }
        const end = endIdx < lines.length ? lineStarts[endIdx] - 1 : content.length
        return { start, end }
      }
    }
    return getBodyRange()
  }

  const getDocumentEnd = (): { start: number; end: number } => {
    const len = content.length
    const lastNewline = content.lastIndexOf('\n')
    const insertPos = lastNewline > 0 ? lastNewline : len
    return { start: insertPos, end: len }
  }

  switch (checkId) {
    case 'S1':
    case 'S2':
    case 'S3':
      return getFrontmatterBlock()
    case 'S4':
      return getLineRangeForKey('name')
    case 'F1':
    case 'F2':
      return getLineRangeForKey('name')
    case 'F3':
    case 'F4':
    case 'F5':
    case 'C1':
    case 'C2':
    case 'T1':
    case 'T2':
    case 'T3':
      return getDescriptionRange()
    case 'C3':
      return getSectionRange([/^##\s+Instructions/i, /^##\s+指令/i, /^##\s+使用说明/i, /^##\s+核心原则/i, /^##\s+用户作息/i, /^##\s+输出格式/i]) ?? getFirstBodySection()
    case 'C4':
      return getSectionRange([/^##\s+Troubleshooting/i, /^##\s+故障排除/i, /^##\s+常见问题/i]) ?? getDocumentEnd()
    case 'C5':
      return getSectionRange([/^##\s+Examples/i, /^##\s+示例/i, /^##\s+案例/i])
    case 'C6':
      return getSectionRange([/^##\s+References/i, /^##\s+引用/i, /^##\s+参考/i]) ?? getDocumentEnd()
    case 'C7':
    case 'C8':
      return { start: 0, end: content.length }
    default:
      return getFrontmatterBlock()
  }
}
