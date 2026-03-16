import "./style.css"
import { reviewSkill } from "./reviewer.js"
import type { ReviewResult } from "./types.js"
import { getSelectionRange } from "./position-map.js"

/** 将 textarea 滚动到指定范围，使选中内容可见 */
function scrollTextareaToRange(
    textarea: HTMLTextAreaElement,
    content: string,
    range: { start: number; end: number }
): void {
    if (!content || textarea.scrollHeight <= textarea.clientHeight) return
    const before = content.substring(0, range.start)
    const lineIndex = before.split(/\r?\n/).length - 1
    const style = getComputedStyle(textarea)
    const lineHeight = parseFloat(style.lineHeight) || 22
    const targetScroll = Math.max(0, lineIndex * lineHeight - lineHeight * 2)
    textarea.scrollTop = Math.min(targetScroll, textarea.scrollHeight - textarea.clientHeight)
}

/** 将接口返回的 JSON 规范化为 ReviewResult */
function normalizeApiResult(data: unknown): ReviewResult | null {
    if (!data || typeof data !== "object") return null
    const o = data as Record<string, unknown>
    if (
        !o.skillName ||
        !o.summary ||
        !Array.isArray(o.strengths) ||
        !Array.isArray(o.improvements) ||
        !Array.isArray(o.bestPracticeAlignment)
    ) {
        return null
    }
    const sum = o.summary as Record<string, unknown>
    const categoryNames: Record<string, string> = {
        structure: "Structure",
        format: "Format",
        content: "Content",
        trigger: "Trigger",
    }
    const ensureCategory = (key: string) => {
        const c = sum[key] as Record<string, unknown> | undefined
        if (!c) return { category: categoryNames[key] ?? key, pass: 0, warn: 0, fail: 0, items: [] }
        return {
            category: categoryNames[key] ?? key,
            pass: Number(c.pass) || 0,
            warn: Number(c.warn) || 0,
            fail: Number(c.fail) || 0,
            items: Array.isArray(c.items) ? c.items : [],
        }
    }
    const total = sum.total as Record<string, number> | undefined
    return {
        skillName: String(o.skillName),
        skillPath: String(o.skillPath ?? "./"),
        summary: {
            structure: ensureCategory("structure"),
            format: ensureCategory("format"),
            content: ensureCategory("content"),
            trigger: ensureCategory("trigger"),
            total: {
                pass: Number(total?.pass) || 0,
                warn: Number(total?.warn) || 0,
                fail: Number(total?.fail) || 0,
            },
        },
        strengths: o.strengths as string[],
        improvements: o.improvements as string[],
        bestPracticeAlignment: o.bestPracticeAlignment as string[],
    }
}

const app = document.getElementById("app")!

function render() {
    app.innerHTML = `
    <div class="container">
      <header class="header">
        <h1>🔍 Skill 审查工具</h1>
        <p class="subtitle">基于Anthropic Skill 构建指南和官方优秀案例</p>
      </header>

      <div class="split-layout">
        <aside class="left-panel">
          <div class="panel skill-panel">
            <h3>Skill 内容</h3>
            <p class="area-desc">粘贴 SKILL.md 或上传文件</p>
            <div class="skill-input-wrap">
              <textarea id="skill-content" placeholder="将 SKILL.md 内容粘贴到这里..."></textarea>
              <div class="upload-zone compact" id="upload-zone">
                <span class="upload-icon">📄</span>
                <p>拖拽/选择文件</p>
                <input type="file" id="file-input" accept=".md,.markdown" hidden />
              </div>
            </div>
          </div>
        </aside>

        <main class="right-panel">
          <div class="panel api-panel" id="api-panel">
            <h3>接口返回结果</h3>
            <p class="area-desc">调用 API 后将 JSON 粘贴到下方</p>
            <textarea id="api-result" placeholder='粘贴接口返回的 JSON...'></textarea>
            <div class="panel-actions">
              <button class="review-btn primary" id="parse-result-btn">解析并显示</button>
              <button class="review-btn secondary" id="rule-review-btn">规则审查</button>
            </div>
            <div class="folder-name">
              <label for="folder-name">文件夹名称（可选）：</label>
              <input type="text" id="folder-name" placeholder="如 my-skill" />
            </div>
          </div>

          <section class="error-section hidden" id="error-section">
            <div class="error-box" id="error-content"></div>
          </section>

          <section class="result-section hidden" id="result-section">
            <div id="result-content"></div>
          </section>
        </main>
      </div>
    </div>
  `

    // File upload
    const uploadZone = document.getElementById("upload-zone")!
    const fileInput = document.getElementById("file-input") as HTMLInputElement

    uploadZone.addEventListener("click", () => fileInput.click())
    uploadZone.addEventListener("dragover", e => {
        e.preventDefault()
        uploadZone.classList.add("dragover")
    })
    uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("dragover"))
    uploadZone.addEventListener("drop", e => {
        e.preventDefault()
        uploadZone.classList.remove("dragover")
        const file = e.dataTransfer?.files[0]
        if (file && (file.name.endsWith(".md") || file.name.endsWith(".markdown"))) {
            readFile(file)
        } else {
            alert("请上传 .md 或 .markdown 文件")
        }
    })

    fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0]
        if (file) readFile(file)
    })

    function readFile(file: File) {
        const reader = new FileReader()
        reader.onload = () => {
            ;(document.getElementById("skill-content") as HTMLTextAreaElement).value = String(reader.result)
        }
        reader.readAsText(file, "UTF-8")
    }

    // 解析接口返回的 JSON 并显示
    document.getElementById("parse-result-btn")!.addEventListener("click", () => {
        const raw = (document.getElementById("api-result") as HTMLTextAreaElement).value.trim()
        if (!raw) {
            alert("请先粘贴接口返回的 JSON 结果")
            return
        }

        const jsonStr = raw.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "")
        let data: unknown
        try {
            data = JSON.parse(jsonStr)
        } catch (e) {
            document.getElementById("error-content")!.textContent = `JSON 解析失败：${(e as Error).message}`
            document.getElementById("error-section")!.classList.remove("hidden")
            document.getElementById("result-section")!.classList.add("hidden")
            return
        }

        const result = normalizeApiResult(data)
        if (!result) {
            document.getElementById("error-content")!.textContent =
                "JSON 格式不符合预期，需包含 skillName、skillPath、summary、strengths、improvements、bestPracticeAlignment"
            document.getElementById("error-section")!.classList.remove("hidden")
            document.getElementById("result-section")!.classList.add("hidden")
            return
        }

        document.getElementById("error-section")!.classList.add("hidden")
        document.getElementById("api-panel")!.classList.add("hidden")
        renderResult(result, () => (document.getElementById("skill-content") as HTMLTextAreaElement).value)
        document.getElementById("result-section")!.classList.remove("hidden")
        document.getElementById("result-section")!.scrollIntoView({ behavior: "smooth" })
    })

    // 规则审查：本地规则检查
    document.getElementById("rule-review-btn")!.addEventListener("click", () => {
        const content = (document.getElementById("skill-content") as HTMLTextAreaElement).value.trim()
        const folderName = (document.getElementById("folder-name") as HTMLInputElement).value.trim()

        if (!content) {
            alert("请先粘贴或上传 SKILL.md 内容")
            return
        }

        const result = reviewSkill(content, folderName)

        document.getElementById("error-section")!.classList.add("hidden")
        document.getElementById("result-section")!.classList.add("hidden")
        document.getElementById("review-hint")?.classList.add("hidden")

        if ("error" in result) {
            document.getElementById("error-content")!.textContent = result.error
            document.getElementById("error-section")!.classList.remove("hidden")
        } else {
            document.getElementById("api-panel")!.classList.add("hidden")
            renderResult(
                result as ReviewResult,
                () => (document.getElementById("skill-content") as HTMLTextAreaElement).value
            )
            document.getElementById("result-section")!.classList.remove("hidden")
            document.getElementById("result-section")!.scrollIntoView({ behavior: "smooth" })
        }
    })
}

function statusIcon(status: string): string {
    switch (status) {
        case "pass":
            return "✅"
        case "warn":
            return "⚠️"
        case "fail":
            return "❌"
        default:
            return "•"
    }
}

function renderResult(result: ReviewResult, getSkillContent?: () => string) {
    const { summary } = result
    const container = document.getElementById("result-content")!

    container.innerHTML = `
    <div class="report">
      <div class="report-header">
        <div>
          <h2>🔍 Skill Review: ${escapeHtml(result.skillName)}</h2>
          <p class="path">路径: <code>${escapeHtml(result.skillPath)}</code></p>
        </div>
        <button type="button" class="reparse-btn" id="reparse-btn">重新解析</button>
      </div>

      <div class="summary-table">
        <h3>📊 汇总</h3>
        <table>
          <thead>
            <tr>
              <th>类别</th>
              <th>✅ 通过</th>
              <th>⚠️ 警告</th>
              <th>❌ 失败</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>📁 Structure</td>
              <td>${summary.structure.pass}</td>
              <td>${summary.structure.warn}</td>
              <td>${summary.structure.fail}</td>
            </tr>
            <tr>
              <td>📋 Format</td>
              <td>${summary.format.pass}</td>
              <td>${summary.format.warn}</td>
              <td>${summary.format.fail}</td>
            </tr>
            <tr>
              <td>📝 Content</td>
              <td>${summary.content.pass}</td>
              <td>${summary.content.warn}</td>
              <td>${summary.content.fail}</td>
            </tr>
            <tr>
              <td>🎯 Trigger</td>
              <td>${summary.trigger.pass}</td>
              <td>${summary.trigger.warn}</td>
              <td>${summary.trigger.fail}</td>
            </tr>
            <tr class="total-row">
              <td><strong>总计</strong></td>
              <td><strong>${summary.total.pass}</strong></td>
              <td><strong>${summary.total.warn}</strong></td>
              <td><strong>${summary.total.fail}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="details">
        ${renderCategory("📁 Structure", summary.structure.items, getSkillContent)}
        ${renderCategory("📋 Format", summary.format.items, getSkillContent)}
        ${renderCategory("📝 Content", summary.content.items, getSkillContent)}
        ${renderCategory("🎯 Trigger", summary.trigger.items, getSkillContent)}
      </div>

      <div class="comments">
        <h3>💡 审查意见</h3>
        <div class="comment-block">
          <h4>优点</h4>
          <ul>${result.strengths.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
        </div>
        ${
            result.improvements.length > 0
                ? `
        <div class="comment-block">
          <h4>改进建议</h4>
          <ul>${result.improvements.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
        </div>
        `
                : ""
        }
        <div class="comment-block">
          <h4>最佳实践</h4>
          <ul>${result.bestPracticeAlignment.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
        </div>
      </div>
    </div>
  `

    document.getElementById("reparse-btn")?.addEventListener("click", () => {
        document.getElementById("api-panel")!.classList.remove("hidden")
        document.getElementById("result-section")!.classList.add("hidden")
    })

    if (getSkillContent) {
        container.querySelectorAll(".check-item[data-check-id]").forEach(el => {
            el.addEventListener("click", () => {
                const checkId = (el as HTMLElement).dataset.checkId
                if (!checkId) return
                const content = getSkillContent()
                const range = getSelectionRange(checkId, content)
                const textarea = document.getElementById("skill-content") as HTMLTextAreaElement
                const leftPanel = textarea?.closest(".left-panel")
                if (!textarea || !range || !leftPanel) return

                textarea.focus()
                textarea.setSelectionRange(range.start, range.end)
                scrollTextareaToRange(textarea, content, range)
                leftPanel.scrollTop = 0
                leftPanel.scrollLeft = 0

                textarea.classList.remove("skill-highlight")
                void textarea.offsetWidth
                textarea.classList.add("skill-highlight")
                setTimeout(() => textarea.classList.remove("skill-highlight"), 1500)
            })
        })
    }
}

function renderCategory(
    title: string,
    items: { id: string; name: string; status: string; message: string; suggestion?: string }[],
    getSkillContent?: () => string
): string {
    const clickable = !!getSkillContent
    const failWarn = items.filter(i => i.status === "fail" || i.status === "warn")
    const pass = items.filter(i => i.status === "pass")

    const renderItem = (item: { id: string; name: string; status: string; message: string; suggestion?: string }) => `
      <li class="check-item ${item.status} ${
        clickable && (item.status === "warn" || item.status === "fail") ? "clickable" : ""
    }"
          ${
              clickable && (item.status === "warn" || item.status === "fail")
                  ? `data-check-id="${escapeHtml(item.id)}"`
                  : ""
          }
          title="${clickable && (item.status === "warn" || item.status === "fail") ? "点击跳转到文档对应位置" : ""}">
        <span class="icon">${statusIcon(item.status)}</span>
        <span class="id">${item.id}</span>
        <span class="name">${item.name}</span>
        <span class="message">— ${escapeHtml(item.message)}</span>
        ${item.suggestion ? `<blockquote class="suggestion">💡 ${escapeHtml(item.suggestion)}</blockquote>` : ""}
      </li>
    `

    return `
    <div class="category">
      <h4>${title}</h4>
      ${failWarn.length > 0 ? `<ul class="check-list issues-list">${failWarn.map(renderItem).join("")}</ul>` : ""}
      ${
          pass.length > 0
              ? `
      <details class="pass-collapse">
        <summary>✅ 通过 ${pass.length} 项</summary>
        <ul class="check-list">${pass.map(renderItem).join("")}</ul>
      </details>
      `
              : ""
      }
    </div>
  `
}

function escapeHtml(s: string): string {
    const div = document.createElement("div")
    div.textContent = s
    return div.innerHTML
}

render()
