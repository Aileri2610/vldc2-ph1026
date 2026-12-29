/* ==========================================================================
   Theory Hub Page — 8 Reduced Topics (PH1026-20261) & 20 Classic Exam Topics
   Bilingual EN/VI toggle, Memorization mode, Mastered progress in localStorage
   ========================================================================== */
(function (global) {
  const { escapeHtml, renderMathIn } = global.VLDC2Math;
  const STORAGE_KEY = 'vldc2_theory_mastered';
  const LANG_KEY = 'vldc2_theory_lang';

  const state = {
    tab: 'reduced', // 'reduced' | 'classic'
    part: 'all',    // 'all' | 'em' | 'th'
    langMode: loadLangMode(), // 'both' | 'en' | 'vi'
    hideAll: false,
    openAnswers: {}, // key -> boolean (used when hideAll === true)
    mastered: loadMastered()
  };

  function loadMastered() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveMastered() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.mastered));
    } catch (_) {}
  }

  function loadLangMode() {
    try {
      const v = global.localStorage.getItem(LANG_KEY);
      if (v === 'both' || v === 'en' || v === 'vi') return v;
    } catch (_) {}
    return 'both';
  }

  function saveLangMode(mode) {
    try {
      global.localStorage.setItem(LANG_KEY, mode);
    } catch (_) {}
  }

  function formatInline(raw) {
    let html = escapeHtml(raw);
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:]|$)/g, '$1<em>$2</em>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    return html;
  }

  function boldLeadIn(lineHtml) {
    // Bold lead-in label before first ':' if not already wrapped in <strong>
    if (lineHtml.includes('<strong>')) return lineHtml;
    const colonIdx = lineHtml.indexOf(':');
    if (colonIdx > 0 && colonIdx <= 85) {
      const prefix = lineHtml.slice(0, colonIdx + 1);
      // Avoid breaking inside LaTeX ($...$)
      if ((prefix.match(/\$/g) || []).length % 2 === 0) {
        return `<strong class="theory-lead">${prefix}</strong>${lineHtml.slice(colonIdx + 1)}`;
      }
    }
    return lineHtml;
  }

  function parseBullets(text) {
    if (!text) return null;
    const lines = String(text)
      .split('\n')
      .map((l) => l.trimEnd())
      .filter((l) => l.trim().length > 0);
    if (!lines.length || !lines.some((l) => /^-\s+/.test(l.trim()))) return null;

    const items = [];
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (/^-\s+/.test(trimmed)) {
        items.push({ main: trimmed.replace(/^-\s+/, ''), subs: [] });
      } else if (/^\+\s+/.test(trimmed) && items.length) {
        items[items.length - 1].subs.push(trimmed.replace(/^\+\s+/, ''));
      } else if (items.length) {
        items[items.length - 1].main += ' ' + trimmed;
      } else {
        items.push({ main: trimmed, subs: [] });
      }
    });
    return items;
  }

  function renderBulletItemHtml(item) {
    const mainHtml = boldLeadIn(formatInline(item.main));
    const subHtml =
      item.subs && item.subs.length
        ? `<ul class="theory-sub-list">${item.subs.map((s) => `<li>${formatInline(s)}</li>`).join('')}</ul>`
        : '';
    return `${mainHtml}${subHtml}`;
  }

  function formatRichText(text) {
    if (!text) return '';
    const bullets = parseBullets(text);
    if (bullets) {
      return `<ul class="theory-bullet-list">${bullets
        .map((item) => `<li>${renderBulletItemHtml(item)}</li>`)
        .join('')}</ul>`;
    }
    const html = formatInline(text);
    const blocks = html.split(/\n{2,}/);
    return blocks
      .map((blk) => `<p>${blk.replace(/\n/g, '<br>')}</p>`)
      .join('');
  }

  function isAnswerVisible(key) {
    if (!state.hideAll) return state.openAnswers[key] !== false;
    return Boolean(state.openAnswers[key]);
  }

  function renderChapterPills(chapterIds, chapterMap) {
    if (!Array.isArray(chapterIds) || !chapterIds.length) return '';
    return chapterIds
      .map((cid) => {
        const ch = chapterMap[cid];
        const label = ch ? `Ch.${ch.number} ${ch.shortTitle || ch.title}` : cid;
        return `<a class="theory-ch-pill" href="chapter.html?id=${encodeURIComponent(cid)}">${escapeHtml(label)}</a>`;
      })
      .join('');
  }

  function renderKeyFormulas(list) {
    if (!Array.isArray(list) || !list.length) return '';
    return `
      <div class="theory-formulas">
        <span class="theory-formulas-label">Công thức trọng tâm:</span>
        <div class="theory-formula-chips">
          ${list.map((f) => `<span class="theory-formula-chip">${escapeHtml(f)}</span>`).join('')}
        </div>
      </div>
    `;
  }

  function renderBilingualBlock(enText, viText, roleClass) {
    if (roleClass === 'is-answer') {
      const enBullets = parseBullets(enText);
      const viBullets = parseBullets(viText);
      if (enBullets && viBullets && enBullets.length === viBullets.length) {
        const rowsHtml = enBullets
          .map(
            (enItem, idx) => `
              <div class="theory-bilingual-row">
                <div class="theory-lang theory-lang-en">
                  ${idx === 0 ? '<span class="theory-lang-tag">EN</span>' : ''}
                  <div class="theory-lang-body"><div class="theory-point">${renderBulletItemHtml(enItem)}</div></div>
                </div>
                <div class="theory-lang theory-lang-vi">
                  ${idx === 0 ? '<span class="theory-lang-tag">VI</span>' : ''}
                  <div class="theory-lang-body"><div class="theory-point">${renderBulletItemHtml(viBullets[idx])}</div></div>
                </div>
              </div>
            `
          )
          .join('');
        return `<div class="theory-bilingual-rows is-answer">${rowsHtml}</div>`;
      }
    }

    return `
      <div class="theory-bilingual ${roleClass || ''}">
        <div class="theory-lang theory-lang-en">
          <span class="theory-lang-tag">EN</span>
          <div class="theory-lang-body">${formatRichText(enText)}</div>
        </div>
        <div class="theory-lang theory-lang-vi">
          <span class="theory-lang-tag">VI</span>
          <div class="theory-lang-body">${formatRichText(viText)}</div>
        </div>
      </div>
    `;
  }

  function renderSubQuestion(topicId, subKey, labelText, qObj) {
    if (!qObj) return '';
    const answerKey = `${topicId}_${subKey}`;
    const visible = isAnswerVisible(answerKey);

    return `
      <div class="theory-subq">
        <div class="theory-subq-head">
          <span class="badge badge-accent">${escapeHtml(labelText)}</span>
          <button class="btn btn-sm theory-toggle-btn" type="button" data-toggle-answer="${escapeHtml(answerKey)}">
            ${visible ? 'Ẩn đáp án' : 'Hiện đáp án'}
          </button>
        </div>
        ${renderBilingualBlock(qObj.promptEn, qObj.promptVi, 'is-prompt')}
        <div class="theory-answer-panel" ${visible ? '' : 'hidden'} data-answer-panel="${escapeHtml(answerKey)}">
          ${renderBilingualBlock(qObj.answerEn, qObj.answerVi, 'is-answer')}
          ${renderKeyFormulas(qObj.keyFormulas)}
        </div>
      </div>
    `;
  }

  function renderReducedCard(topic, chapterMap) {
    const mastered = Boolean(state.mastered[topic.id]);
    const partLabel = topic.part === 'th' ? 'Nhiệt học' : 'Điện từ học';
    const partBadge = topic.part === 'th' ? 'badge-warning' : 'badge-info';

    const tipsHtml =
      Array.isArray(topic.memorizeTips) && topic.memorizeTips.length
        ? `
          <div class="theory-tips">
            <div class="theory-tips-title">Mẹo ghi nhớ nhanh</div>
            <ul>
              ${topic.memorizeTips.map((tip) => `<li>${boldLeadIn(formatInline(tip))}</li>`).join('')}
            </ul>
          </div>
        `
        : '';

    return `
      <article class="theory-card ${mastered ? 'is-mastered' : ''}" id="${escapeHtml(topic.id)}">
        <div class="theory-card-head">
          <div class="theory-card-meta">
            <span class="theory-num">Chủ đề ${escapeHtml(String(topic.number))}</span>
            <span class="badge ${partBadge}">${escapeHtml(partLabel)}</span>
            ${renderChapterPills(topic.chapterIds, chapterMap)}
          </div>
          <label class="done-toggle theory-mastered-toggle">
            <input type="checkbox" data-mastered="${escapeHtml(topic.id)}" ${mastered ? 'checked' : ''}>
            <span>Đã thuộc</span>
          </label>
        </div>

        <h3 class="theory-title">
          <span class="theory-lang-inline theory-lang-vi">${escapeHtml(topic.titleVi)}</span>
          <span class="theory-lang-inline theory-lang-en">${escapeHtml(topic.titleEn)}</span>
        </h3>

        ${renderSubQuestion(topic.id, 'a', 'Câu A • Lý thuyết nền tảng', topic.questionA)}
        ${renderSubQuestion(topic.id, 'b', 'Câu B • Ứng dụng & liên hệ thực tế', topic.questionB)}
        ${tipsHtml}
      </article>
    `;
  }

  function renderClassicCard(topic, chapterMap) {
    const mastered = Boolean(state.mastered[topic.id]);
    const partLabel = topic.part === 'th' ? 'Nhiệt học' : 'Điện từ học';
    const partBadge = topic.part === 'th' ? 'badge-warning' : 'badge-info';
    const visible = isAnswerVisible(topic.id);

    return `
      <article class="theory-card theory-card-compact ${mastered ? 'is-mastered' : ''}" id="${escapeHtml(topic.id)}">
        <div class="theory-card-head">
          <div class="theory-card-meta">
            <span class="theory-num">#${escapeHtml(String(topic.number).padStart(2, '0'))}</span>
            <span class="badge ${partBadge}">${escapeHtml(partLabel)}</span>
            ${renderChapterPills(topic.chapterIds, chapterMap)}
          </div>
          <div class="theory-card-actions">
            <button class="btn btn-sm theory-toggle-btn" type="button" data-toggle-answer="${escapeHtml(topic.id)}">
              ${visible ? 'Ẩn đáp án' : 'Hiện đáp án'}
            </button>
            <label class="done-toggle theory-mastered-toggle">
              <input type="checkbox" data-mastered="${escapeHtml(topic.id)}" ${mastered ? 'checked' : ''}>
              <span>Đã thuộc</span>
            </label>
          </div>
        </div>

        <h3 class="theory-title">
          <span class="theory-lang-inline theory-lang-vi">${escapeHtml(topic.titleVi)}</span>
          <span class="theory-lang-inline theory-lang-en">${escapeHtml(topic.titleEn)}</span>
        </h3>

        ${renderBilingualBlock(topic.promptEn, topic.promptVi, 'is-prompt')}
        <div class="theory-answer-panel" ${visible ? '' : 'hidden'} data-answer-panel="${escapeHtml(topic.id)}">
          ${renderBilingualBlock(topic.answerEn, topic.answerVi, 'is-answer')}
          ${renderKeyFormulas(topic.keyFormulas)}
        </div>
      </article>
    `;
  }

  function applyHashTarget(data) {
    const raw = (global.location.hash || '').replace(/^#/, '');
    if (!raw) return;
    const isClassic = (data.classicTopics || []).some((t) => t.id === raw);
    const isReduced = (data.reducedTopics || []).some((t) => t.id === raw);
    if (isClassic) state.tab = 'classic';
    else if (isReduced) state.tab = 'reduced';
  }

  function highlightHashIfPresent() {
    const raw = (global.location.hash || '').replace(/^#/, '');
    if (!raw) return;
    const el = document.getElementById(raw);
    if (!el) return;
    el.classList.add('is-highlighted');
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => el.classList.remove('is-highlighted'), 2800);
  }

  async function init() {
    const root = document.getElementById('theoryRoot');
    if (!root) return;

    const { meta } = await global.VLDC2Nav.initShell({
      page: 'theory',
      activeChapterId: '__theory__'
    });
    const theory = await global.VLDC2Data.loadTheory();
    const reduced = Array.isArray(theory.reducedTopics) ? theory.reducedTopics : [];
    const classic = Array.isArray(theory.classicTopics) ? theory.classicTopics : [];
    const chapterMap = Object.fromEntries((meta.chapters || []).map((c) => [c.id, c]));

    applyHashTarget(theory);

    function render(shouldScrollHash) {
      const activeList = state.tab === 'reduced' ? reduced : classic;
      const filtered = activeList.filter((t) => state.part === 'all' || t.part === state.part);
      const totalItems = reduced.length + classic.length;
      const masteredTotal = [...reduced, ...classic].filter((t) => state.mastered[t.id]).length;
      const masteredTab = activeList.filter((t) => state.mastered[t.id]).length;
      const pct = totalItems ? Math.round((masteredTotal / totalItems) * 100) : 0;

      root.innerHTML = `
        <section class="hero-card theory-hero" data-lang-mode="${escapeHtml(state.langMode)}">
          <div class="hero-eyebrow">
            <span class="badge badge-accent">${escapeHtml(theory.courseCode || 'PH1026')} • Học kỳ ${escapeHtml(theory.semester || '20261')}</span>
            <span class="badge badge-neutral">Song ngữ Anh – Việt • KaTeX</span>
          </div>
          <h1>Lý thuyết ôn thi cuối kì (PH1026)</h1>
          <p class="hero-lead">
            Tổng hợp <strong>${reduced.length} chủ đề trọng tâm</strong> (cấu trúc rút gọn PH1026-20261, gồm câu A lý thuyết &amp; câu B ứng dụng)
            và <strong>${classic.length} câu ôn nhanh</strong> từ đề cương cổ điển. Hỗ trợ ẩn đáp án để học thuộc và theo dõi tiến độ.
          </p>

          <div class="theory-progress-wrap">
            <div class="theory-progress-meta">
              <span>Tiến độ học thuộc: <strong>${masteredTotal}/${totalItems}</strong> chủ đề (${pct}%)</span>
              <span class="theory-progress-sub">Mục đang xem: ${masteredTab}/${activeList.length} đã thuộc</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        </section>

        <section class="theory-toolbar card" aria-label="Bộ lọc và chế độ học">
          <div class="theory-tabs" role="tablist">
            <button class="btn ${state.tab === 'reduced' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${state.tab === 'reduced'}" data-tab="reduced">
              ${reduced.length} Chủ đề trọng tâm (PH1026-20261)
            </button>
            <button class="btn ${state.tab === 'classic' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${state.tab === 'classic'}" data-tab="classic">
              ${classic.length} Câu ôn nhanh (Đề cương cổ điển)
            </button>
          </div>

          <div class="theory-controls-row">
            <div class="theory-filter-group" aria-label="Lọc theo phần">
              <button class="tag-pill ${state.part === 'all' ? 'is-selected' : ''}" type="button" data-part="all">Tất cả</button>
              <button class="tag-pill ${state.part === 'em' ? 'is-selected' : ''}" type="button" data-part="em">Điện từ học</button>
              <button class="tag-pill ${state.part === 'th' ? 'is-selected' : ''}" type="button" data-part="th">Nhiệt học</button>
            </div>

            <div class="theory-filter-group" aria-label="Chế độ ngôn ngữ">
              <button class="tag-pill ${state.langMode === 'both' ? 'is-selected' : ''}" type="button" data-lang="both">Song ngữ (EN + VI)</button>
              <button class="tag-pill ${state.langMode === 'en' ? 'is-selected' : ''}" type="button" data-lang="en">Tiếng Anh (EN)</button>
              <button class="tag-pill ${state.langMode === 'vi' ? 'is-selected' : ''}" type="button" data-lang="vi">Tiếng Việt (VI)</button>
            </div>

            <button class="btn btn-sm ${state.hideAll ? 'btn-primary' : 'btn-soft'}" type="button" id="toggleAllAnswersBtn">
              ${state.hideAll ? 'Hiện tất cả đáp án' : 'Ẩn tất cả đáp án (Học thuộc)'}
            </button>
          </div>
        </section>

        <section class="theory-list" id="theoryList" data-lang-mode="${escapeHtml(state.langMode)}">
          ${filtered.length
            ? filtered
                .map((t) =>
                  state.tab === 'reduced'
                    ? renderReducedCard(t, chapterMap)
                    : renderClassicCard(t, chapterMap)
                )
                .join('')
            : '<div class="card">Không có chủ đề nào phù hợp bộ lọc hiện tại.</div>'}
        </section>

        <footer class="site-footer" id="siteFooter"></footer>
      `;

      global.VLDC2Nav.renderFooter();
      renderMathIn(root);
      bindEvents();
      if (shouldScrollHash) highlightHashIfPresent();
    }

    function bindEvents() {
      root.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.tab = btn.getAttribute('data-tab');
          render(false);
        });
      });

      root.querySelectorAll('[data-part]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.part = btn.getAttribute('data-part');
          render(false);
        });
      });

      root.querySelectorAll('[data-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.langMode = btn.getAttribute('data-lang');
          saveLangMode(state.langMode);
          render(false);
        });
      });

      const toggleAllBtn = document.getElementById('toggleAllAnswersBtn');
      if (toggleAllBtn) {
        toggleAllBtn.addEventListener('click', () => {
          state.hideAll = !state.hideAll;
          state.openAnswers = {};
          render(false);
        });
      }

      root.querySelectorAll('[data-toggle-answer]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-toggle-answer');
          const next = !isAnswerVisible(key);
          state.openAnswers[key] = next;
          const panel = root.querySelector(`[data-answer-panel="${CSS.escape(key)}"]`);
          if (panel) panel.hidden = !next;
          btn.textContent = next ? 'Ẩn đáp án' : 'Hiện đáp án';
        });
      });

      root.querySelectorAll('[data-mastered]').forEach((chk) => {
        chk.addEventListener('change', () => {
          const id = chk.getAttribute('data-mastered');
          state.mastered[id] = chk.checked;
          if (!chk.checked) delete state.mastered[id];
          saveMastered();
          const card = chk.closest('.theory-card');
          if (card) card.classList.toggle('is-mastered', chk.checked);
          // Re-render progress bar quickly
          const totalItems = reduced.length + classic.length;
          const masteredTotal = [...reduced, ...classic].filter((t) => state.mastered[t.id]).length;
          const activeList = state.tab === 'reduced' ? reduced : classic;
          const masteredTab = activeList.filter((t) => state.mastered[t.id]).length;
          const pct = totalItems ? Math.round((masteredTotal / totalItems) * 100) : 0;
          const metaEl = root.querySelector('.theory-progress-meta');
          if (metaEl) {
            metaEl.innerHTML = `<span>Tiến độ học thuộc: <strong>${masteredTotal}/${totalItems}</strong> chủ đề (${pct}%)</span><span class="theory-progress-sub">Mục đang xem: ${masteredTab}/${activeList.length} đã thuộc</span>`;
          }
          const bar = root.querySelector('.theory-progress-wrap .progress-fill');
          const track = root.querySelector('.theory-progress-wrap .progress-track');
          if (bar) bar.style.width = `${pct}%`;
          if (track) track.setAttribute('aria-valuenow', String(pct));
        });
      });
    }

    global.addEventListener('hashchange', () => {
      applyHashTarget(theory);
      render(true);
    });

    render(true);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
