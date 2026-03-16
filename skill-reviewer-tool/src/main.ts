import './style.css';
import { reviewSkill } from './reviewer.js';
import type { ReviewResult } from './types.js';

const app = document.getElementById('app')!;

function render() {
  app.innerHTML = `
    <div class="container">
      <header class="header">
        <h1>🔍 Skill 审查工具</h1>
        <p class="subtitle">基于 <a href="https://github.com/alienzhou/skill-reviewer" target="_blank">skill-reviewer</a> 与 Anthropic Skill 构建指南</p>
      </header>

      <section class="input-section">
        <div class="input-tabs">
          <button class="tab active" data-tab="paste">粘贴内容</button>
          <button class="tab" data-tab="upload">上传文件</button>
        </div>

        <div class="input-area" id="paste-area">
          <textarea
            id="skill-content"
            placeholder="将 SKILL.md 内容粘贴到这里...

示例：
---
name: my-skill
description: 描述功能。Use when user says 关键词。
---

# 技能名称
## Instructions
..."
          ></textarea>
        </div>

        <div class="input-area hidden" id="upload-area">
          <div class="upload-zone" id="upload-zone">
            <span class="upload-icon">📄</span>
            <p>拖拽 SKILL.md 到此处，或点击选择文件</p>
            <input type="file" id="file-input" accept=".md,.markdown" hidden />
          </div>
        </div>

        <div class="folder-name">
          <label for="folder-name">文件夹名称（可选，用于 S2/S4 检查）：</label>
          <input type="text" id="folder-name" placeholder="如 my-skill" />
        </div>

        <button class="review-btn" id="review-btn">开始审查</button>
      </section>

      <section class="result-section hidden" id="result-section">
        <div id="result-content"></div>
      </section>

      <section class="error-section hidden" id="error-section">
        <div class="error-box" id="error-content"></div>
      </section>
    </div>
  `;

  // Tab switching
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const t = tab as HTMLElement;
      document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('paste-area')!.classList.toggle('hidden', t.dataset.tab !== 'paste');
      document.getElementById('upload-area')!.classList.toggle('hidden', t.dataset.tab !== 'upload');
    });
  });

  // File upload
  const uploadZone = document.getElementById('upload-zone')!;
  const fileInput = document.getElementById('file-input') as HTMLInputElement;

  uploadZone.addEventListener('click', () => fileInput.click());
  uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
  });
  uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    const file = e.dataTransfer?.files[0];
    if (file && (file.name.endsWith('.md') || file.name.endsWith('.markdown'))) {
      readFile(file);
    } else {
      alert('请上传 .md 或 .markdown 文件');
    }
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) readFile(file);
  });

  function readFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      (document.getElementById('skill-content') as HTMLTextAreaElement).value =
        String(reader.result);
      document.querySelector('.tab[data-tab="paste"]')?.classList.add('active');
      document.querySelector('.tab[data-tab="upload"]')?.classList.remove('active');
      document.getElementById('paste-area')!.classList.remove('hidden');
      document.getElementById('upload-area')!.classList.add('hidden');
    };
    reader.readAsText(file, 'UTF-8');
  }

  // Review button
  document.getElementById('review-btn')!.addEventListener('click', () => {
    const content = (document.getElementById('skill-content') as HTMLTextAreaElement).value.trim();
    const folderName = (document.getElementById('folder-name') as HTMLInputElement).value.trim();

    if (!content) {
      alert('请先粘贴或上传 SKILL.md 内容');
      return;
    }

    const result = reviewSkill(content, folderName);

    document.getElementById('error-section')!.classList.add('hidden');
    document.getElementById('result-section')!.classList.add('hidden');

    if ('error' in result) {
      document.getElementById('error-content')!.textContent = result.error;
      document.getElementById('error-section')!.classList.remove('hidden');
    } else {
      renderResult(result as ReviewResult);
      document.getElementById('result-section')!.classList.remove('hidden');
      document.getElementById('result-section')!.scrollIntoView({ behavior: 'smooth' });
    }
  });
}

function statusIcon(status: string): string {
  switch (status) {
    case 'pass':
      return '✅';
    case 'warn':
      return '⚠️';
    case 'fail':
      return '❌';
    default:
      return '•';
  }
}

function renderResult(result: ReviewResult) {
  const { summary } = result;
  const container = document.getElementById('result-content')!;

  container.innerHTML = `
    <div class="report">
      <h2>🔍 Skill Review: ${escapeHtml(result.skillName)}</h2>
      <p class="path">路径: <code>${escapeHtml(result.skillPath)}</code></p>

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
        ${renderCategory('📁 Structure', summary.structure.items)}
        ${renderCategory('📋 Format', summary.format.items)}
        ${renderCategory('📝 Content', summary.content.items)}
        ${renderCategory('🎯 Trigger', summary.trigger.items)}
      </div>

      <div class="comments">
        <h3>💡 审查意见</h3>
        <div class="comment-block">
          <h4>优点</h4>
          <ul>${result.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
        </div>
        ${result.improvements.length > 0 ? `
        <div class="comment-block">
          <h4>改进建议</h4>
          <ul>${result.improvements.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
        </div>
        ` : ''}
        <div class="comment-block">
          <h4>最佳实践</h4>
          <ul>${result.bestPracticeAlignment.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
        </div>
      </div>
    </div>
  `;
}

function renderCategory(title: string, items: { id: string; name: string; status: string; message: string; suggestion?: string }[]): string {
  return `
    <div class="category">
      <h4>${title}</h4>
      <ul class="check-list">
        ${items
          .map(
            (item) => `
          <li class="check-item ${item.status}">
            <span class="icon">${statusIcon(item.status)}</span>
            <span class="id">${item.id}</span>
            <span class="name">${item.name}</span>
            <span class="message">— ${escapeHtml(item.message)}</span>
            ${item.suggestion ? `<blockquote class="suggestion">💡 ${escapeHtml(item.suggestion)}</blockquote>` : ''}
          </li>
        `
          )
          .join('')}
      </ul>
    </div>
  `;
}

function escapeHtml(s: string): string {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

render();
