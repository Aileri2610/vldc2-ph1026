/* ==========================================================================
   Cross-Chapter Exercises Page Controller (exercises.html)
   Lọc bài tập theo nhãn chủ đề xuyên chương, theo chương, mức độ và trạng thái
   ========================================================================== */
(function (global) {
  const { escapeHtml, renderMathIn, normalizeVietnamese } = global.VLDC2Math;

  const DIFF_LABELS = {
    'co-ban': { label: 'Cơ bản', cls: 'badge-success' },
    'trung-binh': { label: 'Trung bình', cls: 'badge-warning' },
    'nang-cao': { label: 'Nâng cao', cls: 'badge-danger' },
    'ly-thuyet': { label: 'Câu hỏi lý thuyết', cls: 'badge-info' }
  };

  function renderExerciseFigures(ex) {
    const list =
      Array.isArray(ex.figures) && ex.figures.length
        ? ex.figures
        : ex.figure
          ? [ex.figure]
          : [];
    if (!list.length) return '';

    const itemsHtml = list
      .map((fig) => {
        if (!fig) return '';
        if (fig.src) {
          const isSvg = fig.kind === 'svg' || /\.svg(\?.*)?$/i.test(fig.src);
          const figCls = isSvg ? 'exercise-figure--svg' : 'exercise-figure--raster';
          const imgCls = isSvg ? 'exercise-figure-img--svg' : 'exercise-figure-img--raster';
          const altText = fig.alt || fig.caption || ex.title || 'Hình minh họa';
          return `
            <figure class="exercise-figure ${figCls}">
              <img class="exercise-figure-img ${imgCls}" src="${escapeHtml(fig.src)}" alt="${escapeHtml(altText)}" loading="lazy">
              ${fig.caption ? `<figcaption class="exercise-figure-caption">${escapeHtml(fig.caption)}</figcaption>` : ''}
            </figure>
          `;
        }
        if (fig.svg) {
          return `
            <figure class="exercise-figure exercise-figure--inline-svg">
              ${fig.svg}
              ${fig.caption ? `<figcaption class="exercise-figure-caption">${escapeHtml(fig.caption)}</figcaption>` : ''}
            </figure>
          `;
        }
        return '';
      })
      .filter(Boolean)
      .join('');

    return itemsHtml ? `<div class="exercise-figures">${itemsHtml}</div>` : '';
  }

  async function init() {
    const { meta, allExercises } = await global.VLDC2Nav.initShell({ page: 'exercises' });
    const root = document.getElementById('exercisesRoot');
    if (!root) return;

    const params = new URLSearchParams(global.location.search);
    const state = {
      tag: params.get('tag') || 'all',
      chapter: params.get('chapter') || 'all',
      difficulty: params.get('difficulty') || 'all',
      status: 'all',
      keyword: ''
    };

    const tagLabels = meta.tagLabels || {};
    const tagCounts = {};
    for (const ex of allExercises) {
      for (const t of ex.tags || []) {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      }
    }
    const sortedTags = Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a]);

    root.innerHTML = `
      <section class="hero-card" style="padding:1.4rem;">
        <div class="hero-eyebrow">
          <span class="badge badge-accent">Kho bài tập xuyên chương</span>
          <span class="badge badge-neutral">Đọc trực tiếp từ <code>data/exercises/*.json</code></span>
        </div>
        <h1>Lọc bài tập theo chủ đề &amp; mức độ</h1>
        <p class="hero-lead" style="margin-top:0.45rem;">
          Chọn một nhãn chủ đề bên dưới để gom toàn bộ các bài tập liên quan trên mọi chương.
          Thêm bài tập mới chỉ cần chỉnh file JSON mà không cần sửa giao diện.
        </p>
      </section>

      <section class="section-block">
        <div class="card">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:0.75rem;">
            <div class="control-group">
              <label class="control-label" for="exFilterChapter">Chương</label>
              <select id="exFilterChapter">
                <option value="all">Tất cả chương đã mở</option>
                ${meta.chapters
                  .filter((c) => c.status === 'ready')
                  .map(
                    (c) =>
                      `<option value="${escapeHtml(c.id)}" ${state.chapter === c.id ? 'selected' : ''}>Ch.${escapeHtml(c.number)}: ${escapeHtml(c.title)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="control-group">
              <label class="control-label" for="exFilterDiff">Mức độ</label>
              <select id="exFilterDiff">
                <option value="all">Mọi mức độ</option>
                <option value="co-ban">Cơ bản</option>
                <option value="trung-binh">Trung bình</option>
                <option value="nang-cao">Nâng cao</option>
                <option value="ly-thuyet">Câu hỏi lý thuyết</option>
              </select>
            </div>
            <div class="control-group">
              <label class="control-label" for="exFilterStatus">Trạng thái</label>
              <select id="exFilterStatus">
                <option value="all">Tất cả</option>
                <option value="todo">Chưa làm</option>
                <option value="done">Đã làm</option>
              </select>
            </div>
            <div class="control-group">
              <label class="control-label" for="exFilterKeyword">Từ khóa nhanh</label>
              <input id="exFilterKeyword" type="search" placeholder="Mã bài, tứ cực, proton..." style="padding:0.42rem 0.65rem;border-radius:var(--radius-sm);border:1px solid var(--border-strong);background:var(--bg-subtle);">
            </div>
          </div>

          <div style="margin-top:0.95rem;">
            <div class="control-label" style="margin-bottom:0.45rem;">Nhãn chủ đề (bấm để lọc xuyên chương):</div>
            <div class="filter-bar" id="exTagBar" style="margin-bottom:0;">
              <button type="button" class="tag-pill ${state.tag === 'all' ? 'is-selected' : ''}" data-tag="all">Tất cả (${allExercises.length})</button>
              ${sortedTags
                .map(
                  (slug) =>
                    `<button type="button" class="tag-pill ${state.tag === slug ? 'is-selected' : ''}" data-tag="${escapeHtml(slug)}">#${escapeHtml(tagLabels[slug] || slug)} (${tagCounts[slug]})</button>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>

      <section class="section-block">
        <div class="section-header">
          <div>
            <h2 id="exResultHeading">Danh sách bài tập</h2>
            <p class="section-subtitle" id="exResultSub"></p>
          </div>
          <button type="button" class="btn btn-sm" id="exResetFiltersBtn">Đặt lại bộ lọc</button>
        </div>
        <div class="exercise-list" id="exBankList"></div>
      </section>

      <footer class="site-footer" id="exFooter"></footer>
    `;

    global.VLDC2Nav.renderFooter(document.getElementById('exFooter'));

    const chapterSel = document.getElementById('exFilterChapter');
    const diffSel = document.getElementById('exFilterDiff');
    const statusSel = document.getElementById('exFilterStatus');
    const keywordInput = document.getElementById('exFilterKeyword');
    const tagBar = document.getElementById('exTagBar');
    const listEl = document.getElementById('exBankList');
    const headingEl = document.getElementById('exResultHeading');
    const subEl = document.getElementById('exResultSub');

    if (diffSel) diffSel.value = state.difficulty;

    function syncUrl() {
      const nextParams = new URLSearchParams();
      if (state.tag !== 'all') nextParams.set('tag', state.tag);
      if (state.chapter !== 'all') nextParams.set('chapter', state.chapter);
      if (state.difficulty !== 'all') nextParams.set('difficulty', state.difficulty);
      const q = nextParams.toString();
      const newUrl = q ? `exercises.html?${q}` : 'exercises.html';
      try {
        global.history.replaceState(null, '', newUrl);
      } catch (_) {}
    }

    function renderList() {
      const kw = normalizeVietnamese(state.keyword).trim();
      const filtered = allExercises.filter((ex) => {
        if (state.chapter !== 'all' && ex.chapterId !== state.chapter) return false;
        if (state.difficulty !== 'all' && ex.difficulty !== state.difficulty) return false;
        if (state.tag !== 'all' && !(ex.tags || []).includes(state.tag)) return false;
        const done = global.VLDC2Progress.isExerciseDone(`${ex.chapterId}:${ex.id}`);
        if (state.status === 'done' && !done) return false;
        if (state.status === 'todo' && done) return false;
        if (kw) {
          const hay = normalizeVietnamese(`${ex.code} ${ex.title} ${ex.statementVi} ${(ex.tags || []).join(' ')}`);
          if (!hay.includes(kw)) return false;
        }
        return true;
      });

      headingEl.textContent =
        state.tag === 'all'
          ? `Tìm thấy ${filtered.length} bài tập`
          : `Chủ đề #${tagLabels[state.tag] || state.tag} (${filtered.length} bài)`;
      subEl.textContent = `Tổng số bài tập hiện có trong kho dữ liệu JSON: ${allExercises.length}.`;

      if (!filtered.length) {
        listEl.innerHTML = `<div class="card">Không có bài tập nào khớp bộ lọc hiện tại. Hãy thử đổi nhãn chủ đề hoặc đặt lại bộ lọc.</div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((ex) => {
          const diff = DIFF_LABELS[ex.difficulty] || { label: ex.difficulty, cls: 'badge-neutral' };
          const exKey = `${ex.chapterId}:${ex.id}`;
          const isDone = global.VLDC2Progress.isExerciseDone(exKey);
          const stepsHtml = (ex.steps || [])
            .map(
              (s, i) =>
                `<li class="solution-step"><span class="solution-step-num">Bước ${i + 1}:</span> <span>${s}</span></li>`
            )
            .join('');

          const isMcq = ex.type === 'mcq';
          const mcqOptionsHtml = isMcq
            ? `<div class="mcq-options">${(ex.options || [])
                .map((opt, idx) => {
                  const letter = ['A', 'B', 'C', 'D', 'E'][idx] || String(idx + 1);
                  return `
                    <button type="button" class="mcq-option" data-mcq-id="${escapeHtml(ex.chapterId)}-${escapeHtml(ex.id)}" data-choice="${letter}" data-correct="${escapeHtml(ex.correctOption || '')}">
                      <span class="mcq-key">${letter}.</span>
                      <span>${opt}</span>
                    </button>
                  `;
                })
                .join('')}</div>`
            : '';

          return `
            <article class="exercise-card ${isDone ? 'is-solved' : ''}" data-type="${escapeHtml(ex.type || 'problem')}">
              <div class="exercise-head">
                <div class="exercise-head-left">
                  <a class="badge badge-neutral" href="chapter.html?id=${encodeURIComponent(ex.chapterId)}#ex-${encodeURIComponent(ex.id)}" style="border-left:3px solid ${escapeHtml(ex.chapterAccent)}">Ch.${escapeHtml(ex.chapterNumber)}</a>
                  <span class="exercise-code">${escapeHtml(ex.code)}</span>
                  ${isMcq ? '<span class="badge badge-accent">Trắc nghiệm</span>' : ''}
                  <span class="badge ${diff.cls}">${escapeHtml(diff.label)}</span>
                </div>
                <label class="done-toggle">
                  <input type="checkbox" data-done-key="${escapeHtml(exKey)}" ${isDone ? 'checked' : ''}>
                  <span>Đã làm</span>
                </label>
              </div>
              <h3 class="exercise-title">${escapeHtml(ex.title)}</h3>
              <div class="exercise-statement">${ex.statementVi}</div>
              ${ex.pdfNote ? `<p class="formula-notes"><strong>Lưu ý đề PDF:</strong> ${ex.pdfNote}</p>` : ''}
              ${renderExerciseFigures(ex)}
              ${mcqOptionsHtml}
              <div class="exercise-tags">
                ${(ex.tags || [])
                  .map(
                    (slug) =>
                      `<button type="button" class="tag-pill ${state.tag === slug ? 'is-selected' : ''}" data-pick-tag="${escapeHtml(slug)}">#${escapeHtml(tagLabels[slug] || slug)}</button>`
                  )
                  .join('')}
              </div>
              <div class="exercise-footer">
                <div class="exercise-footer-actions">
                  <button type="button" class="btn btn-soft btn-sm" data-toggle-sol="bank-sol-${escapeHtml(ex.chapterId)}-${escapeHtml(ex.id)}">Xem đáp án &amp; lời giải</button>
                  <a class="btn btn-sm" href="chapter.html?id=${encodeURIComponent(ex.chapterId)}#ex-${encodeURIComponent(ex.id)}">Mở trong Chương ${escapeHtml(ex.chapterNumber)} →</a>
                </div>
              </div>
              <div class="solution-panel" id="bank-sol-${escapeHtml(ex.chapterId)}-${escapeHtml(ex.id)}" hidden>
                <div class="answer-highlight"><strong>Đáp án${isMcq ? ' đúng' : ''}:</strong> ${isMcq ? `${escapeHtml(ex.correctOption || '')} — ` : ''}${ex.answer}</div>
                <ol class="solution-steps">${stepsHtml}</ol>
              </div>
            </article>
          `;
        })
        .join('');

      renderMathIn(listEl);

      listEl.querySelectorAll('.mcq-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mcqId = btn.getAttribute('data-mcq-id');
          const choice = btn.getAttribute('data-choice');
          const correct = btn.getAttribute('data-correct');
          const siblings = listEl.querySelectorAll(`.mcq-option[data-mcq-id="${mcqId}"]`);
          siblings.forEach((b) => b.classList.remove('is-selected', 'is-correct', 'is-wrong'));
          if (correct) {
            btn.classList.add(choice === correct ? 'is-correct' : 'is-wrong');
            if (choice !== correct) {
              siblings.forEach((b) => {
                if (b.getAttribute('data-choice') === correct) b.classList.add('is-correct');
              });
            }
          } else {
            btn.classList.add('is-selected');
          }
        });
      });

      listEl.querySelectorAll('[data-toggle-sol]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const panel = document.getElementById(btn.getAttribute('data-toggle-sol'));
          if (!panel) return;
          const willShow = panel.hidden;
          panel.hidden = !willShow;
          btn.textContent = willShow ? 'Ẩn lời giải' : 'Xem đáp án & lời giải';
          if (willShow) renderMathIn(panel);
        });
      });

      listEl.querySelectorAll('[data-done-key]').forEach((cb) => {
        cb.addEventListener('change', () => {
          global.VLDC2Progress.setExerciseDone(cb.getAttribute('data-done-key'), cb.checked);
          cb.closest('.exercise-card').classList.toggle('is-solved', cb.checked);
        });
      });

      listEl.querySelectorAll('[data-pick-tag]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.tag = btn.getAttribute('data-pick-tag');
          updateTagBarSelection();
          syncUrl();
          renderList();
        });
      });
    }

    function updateTagBarSelection() {
      tagBar.querySelectorAll('[data-tag]').forEach((b) => {
        b.classList.toggle('is-selected', b.getAttribute('data-tag') === state.tag);
      });
    }

    tagBar.querySelectorAll('[data-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tag = btn.getAttribute('data-tag');
        updateTagBarSelection();
        syncUrl();
        renderList();
      });
    });

    chapterSel.addEventListener('change', () => {
      state.chapter = chapterSel.value;
      syncUrl();
      renderList();
    });
    diffSel.addEventListener('change', () => {
      state.difficulty = diffSel.value;
      syncUrl();
      renderList();
    });
    statusSel.addEventListener('change', () => {
      state.status = statusSel.value;
      renderList();
    });
    keywordInput.addEventListener('input', () => {
      state.keyword = keywordInput.value;
      renderList();
    });
    document.getElementById('exResetFiltersBtn').addEventListener('click', () => {
      state.tag = 'all';
      state.chapter = 'all';
      state.difficulty = 'all';
      state.status = 'all';
      state.keyword = '';
      chapterSel.value = 'all';
      diffSel.value = 'all';
      statusSel.value = 'all';
      keywordInput.value = '';
      updateTagBarSelection();
      syncUrl();
      renderList();
    });

    renderList();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
