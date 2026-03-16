export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface CheckResult {
  id: string;
  name: string;
  status: CheckStatus;
  message: string;
  suggestion?: string;
}

export interface CategorySummary {
  category: string;
  pass: number;
  warn: number;
  fail: number;
  items: CheckResult[];
}

export interface ReviewResult {
  skillName: string;
  skillPath: string;
  summary: {
    structure: CategorySummary;
    format: CategorySummary;
    content: CategorySummary;
    trigger: CategorySummary;
    total: { pass: number; warn: number; fail: number };
  };
  strengths: string[];
  improvements: string[];
  bestPracticeAlignment: string[];
}

export interface ParsedSkill {
  frontmatter: Record<string, unknown>;
  body: string;
  rawContent: string;
  lineCount: number;
}
