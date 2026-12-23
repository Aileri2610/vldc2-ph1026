/* ==========================================================================
   Chapter Page Controller (chapter.html)
   Render đầy đủ lý thuyết, KaTeX, cross-links, 2D/3D, bài tập & mục Liên quan
   ========================================================================== */
(function (global) {
  const { escapeHtml, renderLatex, renderMathIn } = global.VLDC2Math;

  const DIFF_LABELS = {
    'co-ban': { label: 'Cơ bản', cls: 'badge-success' },
    'trung-binh': { label: 'Trung bình', cls: 'badge-warning' },
    'nang-cao': { label: 'Nâng cao', cls: 'badge-danger' },
    'ly-thuyet': { label: 'Câu hỏi lý thuyết', cls: 'badge-info' }
  };

  function getParam(name, fallback) {
    const params = new URLSearchParams(global.location.search);
    return params.get(name) || fallback;
  }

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

  function renderExerciseCard(ex, chapterId, meta) {
    const diff = DIFF_LABELS[ex.difficulty] || { label: ex.difficulty, cls: 'badge-neutral' };
    const exKey = `${chapterId}:${ex.id}`;
    const isDone = global.VLDC2Progress.isExerciseDone(exKey);
    const tagLabels = meta.tagLabels || {};

    const sourceBadge =
      ex.sourceType === 'self'
        ? '<span class="badge badge-warning">Ví dụ tự soạn</span>'
        : `<span class="badge badge-neutral">${escapeHtml(ex.source || 'PH1026 PDF')}</span>`;

    const verifiedBadge =
      ex.verified === false
        ? '<span class="badge badge-warning">[chưa xác minh]</span>'
        : '';

    const tagsHtml = (ex.tags || [])
      .map(
        (slug) =>
          `<a class="tag-pill" href="exercises.html?tag=${encodeURIComponent(slug)}" title="Xem tất cả bài tập cùng chủ đề trên mọi chương">#${escapeHtml(tagLabels[slug] || slug)}</a>`
      )
      .join('');

    const relatedHtml = (ex.relatedConcepts || [])
      .map((ref) => {
        const [cid, anchor] = ref.split('#');
        const href = `chapter.html?id=${encodeURIComponent(cid)}${anchor ? `#concept-${encodeURIComponent(anchor)}` : ''}`;
        return `<a class="cross-link-chip" href="${href}">Kiến thức: ${escapeHtml(anchor || cid)}</a>`;
      })
      .join('');

    const stepsHtml = (ex.steps || [])
      .map(
        (step, idx) => `
          <li class="solution-step">
            <span class="solution-step-num">Bước ${idx + 1}:</span>
            <span>${step}</span>
          </li>
        `
      )
      .join('');

    return `
      <article class="exercise-card ${isDone ? 'is-solved' : ''}" id="ex-${escapeHtml(ex.id)}" data-difficulty="${escapeHtml(ex.difficulty)}" data-type="${escapeHtml(ex.type || 'problem')}">
        <div class="exercise-head">
          <div class="exercise-head-left">
            <span class="exercise-code">${escapeHtml(ex.code)}</span>
            <span class="badge ${diff.cls}">${escapeHtml(diff.label)}</span>
            ${sourceBadge}
            ${verifiedBadge}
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

        ${
          ex.statementEn
            ? `<div class="exercise-en" id="en-${escapeHtml(ex.id)}" hidden><strong>Đề gốc tiếng Anh (PDF):</strong><br>${escapeHtml(ex.statementEn)}</div>`
            : ''
        }

        <div class="exercise-tags">${tagsHtml}</div>

        <div class="exercise-footer">
          <div class="exercise-footer-actions">
            <button type="button" class="btn btn-soft btn-sm" data-toggle-solution="sol-${escapeHtml(ex.id)}" aria-expanded="false">
              Xem đáp án &amp; lời giải từng bước
            </button>
            ${
              ex.statementEn
                ? `<button type="button" class="btn btn-sm" data-toggle-en="en-${escapeHtml(ex.id)}" aria-expanded="false">Xem đề gốc EN</button>`
                : ''
            }
          </div>
          ${relatedHtml ? `<div style="display:flex;flex-wrap:wrap;gap:0.35rem;">${relatedHtml}</div>` : ''}
        </div>

        <div class="solution-panel" id="sol-${escapeHtml(ex.id)}" hidden>
          <div class="answer-highlight">
            <strong>Đáp án${ex.verified === false ? ' [chưa xác minh]' : ''}:</strong> ${ex.answer}
          </div>
          <ol class="solution-steps">${stepsHtml}</ol>
        </div>
      </article>
    `;
  }

  function renderPlannedChapter(meta, chMeta) {
    const relatedEdges = (meta.conceptMap && meta.conceptMap.edges || []).filter(
      (e) => e.from === chMeta.id || e.to === chMeta.id
    );
    const chById = Object.fromEntries(meta.chapters.map((c) => [c.id, c]));

    const relatedHtml = relatedEdges
      .map((e) => {
        const otherId = e.from === chMeta.id ? e.to : e.from;
        const other = chById[otherId];
        if (!other) return '';
        const dir = e.from === chMeta.id ? 'Dẫn tới' : 'Kế thừa từ';
        return `
          <a class="related-card" href="chapter.html?id=${encodeURIComponent(other.id)}">
            <span class="badge badge-accent">${dir} • Ch.${escapeHtml(other.number)}</span>
            <strong>${escapeHtml(other.title)}</strong>
            <span class="related-card-desc">${escapeHtml(e.label)}</span>
          </a>
        `;
      })
      .join('');

    const mcqList = exercises.filter((e) => e.type === 'mcq');
    const essayList = exercises.filter((e) => e.type !== 'mcq');

    const renderMcqCard = (ex) => {
      const exKey = `${chapter.id}:${ex.id}`;
      const isDone = global.VLDC2Progress.isExerciseDone(exKey);
      const opts = (ex.options || [])
        .map(
          (opt, idx) => {
            const letter = ['A', 'B', 'C', 'D', 'E'][idx] || String(idx + 1);
            return `
              <button type="button" class="mcq-option" data-mcq-id="${escapeHtml(ex.id)}" data-choice="${letter}" data-correct="${escapeHtml(ex.correctOption || '')}">
                <span class="mcq-key">${letter}.</span>
                <span>${opt}</span>
              </button>
            `;
          }
        )
        .join('');

      return `
        <article class="exercise-card ${isDone ? 'is-solved' : ''}" id="ex-${escapeHtml(ex.id)}" data-difficulty="${escapeHtml(ex.difficulty || 'trung-binh')}" data-type="mcq">
          <div class="exercise-head">
            <div class="exercise-head-left">
              <span class="exercise-code">${escapeHtml(ex.code)}</span>
              <span class="badge badge-accent">Trắc nghiệm</span>
              <span class="badge badge-neutral">${escapeHtml(ex.source || 'Bộ đề TN')}</span>
            </div>
            <label class="done-toggle">
              <input type="checkbox" data-done-key="${escapeHtml(exKey)}" ${isDone ? 'checked' : ''}>
              <span>Đã làm</span>
            </label>
          </div>
          <div class="exercise-statement">${ex.statementVi}</div>
          ${renderExerciseFigures(ex)}
          <div class="mcq-options">${opts}</div>
          <div class="exercise-footer">
            <div class="exercise-footer-actions">
              <button type="button" class="btn btn-soft btn-sm" data-toggle-solution="sol-${escapeHtml(ex.id)}" aria-expanded="false">Xem đáp án &amp; giải thích</button>
            </div>
          </div>
          <div class="solution-panel" id="sol-${escapeHtml(ex.id)}" hidden>
            <div class="answer-highlight"><strong>Đáp án đúng:</strong> ${escapeHtml(ex.correctOption || '')} — ${ex.answer || ''}</div>
            ${ex.steps && ex.steps.length ? `<ol class="solution-steps">${ex.steps.map((s, i) => `<li class="solution-step"><span class="solution-step-num">Bước ${i + 1}:</span> <span>${s}</span></li>`).join('')}</ol>` : ''}
          </div>
        </article>
      `;
    };

    const mcqSectionHtml = mcqList.length
      ? `<div class="exercise-list" id="chapterMcqList">${mcqList.map(renderMcqCard).join('')}</div>`
      : `<div class="viz-note-box"><strong>Chưa có câu hỏi trắc nghiệm cho Chương ${escapeHtml(chapter.number)}.</strong> Khi bạn gửi bộ đề trắc nghiệm, các câu hỏi của chương này sẽ được nạp vào <code>data/exercises/${escapeHtml(chapter.id)}.json</code> (với <code>"type": "mcq"</code>) và tự động hiển thị tại đây để làm bài tương tác A/B/C/D/E.</div>`;

    return `
      ${global.VLDC2Nav.renderLearningPath(meta, chMeta)}

      <section class="chapter-hero">
        <div class="chapter-hero-top">
          <span class="badge badge-accent">Chương ${escapeHtml(chMeta.number)} • ${chMeta.part === 'em' ? 'Phần I: Điện từ học' : 'Phần II: Nhiệt học & NĐLH'}</span>
          <span class="badge badge-warning">Đang chờ hoàn thiện ở Giai đoạn 3</span>
        </div>
        <h1>${escapeHtml(chMeta.title)}</h1>
        <div class="chapter-hero-en">${escapeHtml(chMeta.titleEn)}</div>
        <p style="margin-top:0.85rem;">${escapeHtml(chMeta.summary)}</p>
      </section>

      <section class="section-block">
        <div class="card">
          <h2>Kế hoạch nội dung cho Chương ${escapeHtml(chMeta.number)}</h2>
          <ul style="margin-top:0.75rem;">
            <li><strong>Bài tập từ PDF PH1026:</strong> ${escapeHtml(chMeta.pdfStats || '')}</li>
            <li><strong>Minh họa 2D dự kiến:</strong> ${escapeHtml(chMeta.planned2D || 'Đồ thị & sơ đồ tương tác')}</li>
            <li><strong>Minh họa 3D dự kiến:</strong> ${escapeHtml(chMeta.planned3D || 'Đang cập nhật')}</li>
          </ul>
          <div class="hero-actions" style="margin-top:1rem;">
            <a class="btn btn-primary" href="chapter.html?id=ch21">Xem Chương mẫu hoàn chỉnh (Chương 21) →</a>
            <a class="btn" href="index.html#concept-map-section">Về Sơ đồ khái niệm</a>
          </div>
        </div>
      </section>

      ${
        relatedHtml
          ? `<section class="section-block">
              <div class="section-header"><div><h2>Liên kết kiến thức với các chương khác</h2></div></div>
              <div class="related-grid">${relatedHtml}</div>
            </section>`
          : ''
      }
      <footer class="site-footer" id="chapterFooter"></footer>
    `;
  }

  function renderFullChapter(meta, chMeta, chapter, exFile) {
    const isRead = global.VLDC2Progress.isChapterRead(chapter.id);
    const exercises = (exFile && exFile.exercises) || [];
    const chById = Object.fromEntries(meta.chapters.map((c) => [c.id, c]));

    const conceptsHtml = (chapter.concepts || [])
      .map((c) => {
        const formulasHtml = (c.formulas || [])
          .map((f) => {
            const appearsHtml = (f.appearsIn || [])
              .map((link) => {
                const targetCh = chById[link.chapterId];
                const href = `chapter.html?id=${encodeURIComponent(link.chapterId)}${link.anchor ? `#concept-${encodeURIComponent(link.anchor)}` : ''}`;
                return `<a class="cross-link-chip" href="${href}">${escapeHtml(link.label || (targetCh ? `Ch.${targetCh.number}` : link.chapterId))} ↗</a>`;
              })
              .join('');

            return `
              <div class="formula-box" id="formula-${escapeHtml(f.id)}">
                <div class="formula-label">
                  <span>${escapeHtml(f.label)}</span>
                  ${f.unit ? `<span class="badge badge-neutral">Đơn vị: ${escapeHtml(f.unit)}</span>` : ''}
                </div>
                <div class="katex-display">${renderLatex(f.latex, true)}</div>
                ${f.notes ? `<div class="formula-notes">${f.notes}</div>` : ''}
                ${
                  appearsHtml
                    ? `<div class="cross-links"><span class="cross-links-label">Xuất hiện tại:</span> ${appearsHtml}</div>`
                    : ''
                }
              </div>
            `;
          })
          .join('');

        return `
          <article class="concept-card" id="concept-${escapeHtml(c.id)}">
            <div class="concept-card-head">
              <h3>${escapeHtml(c.title)}</h3>
              ${c.badge ? `<span class="badge badge-accent">${escapeHtml(c.badge)}</span>` : ''}
            </div>
            <p>${c.summary}</p>
            ${formulasHtml}
          </article>
        `;
      })
      .join('');

    const explanationHtml = (chapter.explanation || [])
      .map((item) => {
        if (Array.isArray(item.points) && item.points.length) {
          const pts = item.points
            .map(
              (pt, idx) => `
                <li class="explain-point">
                  <span class="explain-bullet">${escapeHtml(pt.label || String(idx + 1))}</span>
                  <div>${pt.text}</div>
                </li>
              `
            )
            .join('');
          return `
            <article class="explain-card">
              <h3>${escapeHtml(item.title)}</h3>
              <ul class="explain-points">${pts}</ul>
            </article>
          `;
        }
        return `
          <article class="explain-card">
            <h3 style="margin-bottom:0.45rem;">${escapeHtml(item.title)}</h3>
            <p>${item.body || ''}</p>
          </article>
        `;
      })
      .join('');

    const examplesHtml = (chapter.workedExamples || [])
      .map(
        (ex) => `
          <article class="example-card">
            <div class="exercise-head">
              <div class="exercise-head-left">
                <span class="badge badge-warning">${escapeHtml(ex.badge || 'Ví dụ tự soạn')}</span>
                <h3>${escapeHtml(ex.title)}</h3>
              </div>
            </div>
            <p>${ex.problem}</p>
            <div class="example-steps">
              <strong>Lời giải minh họa:</strong>
              <ol style="margin-top:0.45rem;">
                ${(ex.steps || []).map((s) => `<li>${s}</li>`).join('')}
              </ol>
              <div class="answer-highlight" style="margin-top:0.65rem;margin-bottom:0;">
                <strong>Kết luận:</strong> ${ex.result}
              </div>
            </div>
          </article>
        `
      )
      .join('');

    const threeDSection =
      chapter.visualizations && chapter.visualizations.threeD && chapter.visualizations.threeD.supported
        ? `
          <div class="viz-card" id="viz3dMount">
            <div class="viz-header">
              <div>
                <h3>${escapeHtml(chapter.visualizations.threeD.title)}</h3>
                <p class="section-subtitle">${escapeHtml(chapter.visualizations.threeD.description)}</p>
              </div>
              <span class="badge badge-accent">3D Three.js • Xoay &amp; Phóng to</span>
            </div>
            <div class="viz-body" id="viz3dBody"></div>
          </div>
        `
        : `
          <div class="viz-note-box">
            <strong>Ghi chú về minh họa 3D:</strong>
            ${escapeHtml((chapter.visualizations && chapter.visualizations.threeD && chapter.visualizations.threeD.reason) || 'Chương này tập trung vào biểu đồ 2D phẳng để đảm bảo độ chính xác khi ôn tập.')}
          </div>
        `;

    const relatedHtml = (chapter.related || [])
      .map((r) => {
        const href = `chapter.html?id=${encodeURIComponent(r.chapterId)}${r.anchor ? `#${encodeURIComponent(r.anchor)}` : ''}`;
        return `
          <a class="related-card" href="${href}">
            <span class="badge badge-accent">${escapeHtml(r.relation || 'Liên quan')}</span>
            <strong>${escapeHtml(r.title)}</strong>
            <span class="related-card-desc">${escapeHtml(r.description)}</span>
          </a>
        `;
      })
      .join('');

    const mcqList = exercises.filter((e) => e.type === 'mcq');
    const essayList = exercises.filter((e) => e.type !== 'mcq');

    const renderMcqCard = (ex) => {
      const exKey = `${chapter.id}:${ex.id}`;
      const isDone = global.VLDC2Progress.isExerciseDone(exKey);
      const opts = (ex.options || [])
        .map(
          (opt, idx) => {
            const letter = ['A', 'B', 'C', 'D', 'E'][idx] || String(idx + 1);
            return `
              <button type="button" class="mcq-option" data-mcq-id="${escapeHtml(ex.id)}" data-choice="${letter}" data-correct="${escapeHtml(ex.correctOption || '')}">
                <span class="mcq-key">${letter}.</span>
                <span>${opt}</span>
              </button>
            `;
          }
        )
        .join('');

      return `
        <article class="exercise-card ${isDone ? 'is-solved' : ''}" id="ex-${escapeHtml(ex.id)}" data-difficulty="${escapeHtml(ex.difficulty || 'trung-binh')}" data-type="mcq">
          <div class="exercise-head">
            <div class="exercise-head-left">
              <span class="exercise-code">${escapeHtml(ex.code)}</span>
              <span class="badge badge-accent">Trắc nghiệm</span>
              <span class="badge badge-neutral">${escapeHtml(ex.source || 'Bộ đề TN')}</span>
            </div>
            <label class="done-toggle">
              <input type="checkbox" data-done-key="${escapeHtml(exKey)}" ${isDone ? 'checked' : ''}>
              <span>Đã làm</span>
            </label>
          </div>
          <div class="exercise-statement">${ex.statementVi}</div>
          ${renderExerciseFigures(ex)}
          <div class="mcq-options">${opts}</div>
          <div class="exercise-footer">
            <div class="exercise-footer-actions">
              <button type="button" class="btn btn-soft btn-sm" data-toggle-solution="sol-${escapeHtml(ex.id)}" aria-expanded="false">Xem đáp án &amp; giải thích</button>
            </div>
          </div>
          <div class="solution-panel" id="sol-${escapeHtml(ex.id)}" hidden>
            <div class="answer-highlight"><strong>Đáp án đúng:</strong> ${escapeHtml(ex.correctOption || '')} — ${ex.answer || ''}</div>
            ${ex.steps && ex.steps.length ? `<ol class="solution-steps">${ex.steps.map((s, i) => `<li class="solution-step"><span class="solution-step-num">Bước ${i + 1}:</span> <span>${s}</span></li>`).join('')}</ol>` : ''}
          </div>
        </article>
      `;
    };

    const mcqSectionHtml = mcqList.length
      ? `<div class="exercise-list" id="chapterMcqList">${mcqList.map(renderMcqCard).join('')}</div>`
      : `<div class="viz-note-box"><strong>Chưa có câu hỏi trắc nghiệm cho Chương ${escapeHtml(chapter.number)}.</strong> Khi bạn gửi bộ đề trắc nghiệm, các câu hỏi của chương này sẽ được nạp vào <code>data/exercises/${escapeHtml(chapter.id)}.json</code> (với <code>"type": "mcq"</code>) và tự động hiển thị tại đây để làm bài tương tác A/B/C/D/E.</div>`;

    return `
      ${global.VLDC2Nav.renderLearningPath(meta, chMeta)}

      <section class="chapter-hero">
        <div class="chapter-hero-top">
          <span class="badge badge-accent">Chương ${escapeHtml(chapter.number)} • ${chapter.part === 'em' ? 'Phần I: Điện từ học' : 'Phần II: Nhiệt học & NĐLH'}</span>
          <button type="button" class="btn btn-sm ${isRead ? 'btn-primary' : ''}" id="toggleChapterReadBtn">
            ${isRead ? '✓ Đã hoàn thành lý thuyết' : 'Đánh dấu đã học xong lý thuyết'}
          </button>
        </div>
        <h1>${escapeHtml(chapter.title)}</h1>
        <div class="chapter-hero-en">${escapeHtml(chapter.titleEn)}</div>
        <p style="margin-top:0.75rem;">${escapeHtml(chapter.overview || chMeta.summary)}</p>

        <nav class="chapter-subnav" aria-label="Mục lục trong chương">
          <a class="subnav-pill" href="#sec-theory">1. Lý thuyết &amp; Công thức</a>
          <a class="subnav-pill" href="#sec-explain">2. Diễn giải &amp; Ví dụ</a>
          <a class="subnav-pill" href="#sec-viz2d">3. Minh họa 2D</a>
          <a class="subnav-pill" href="#sec-viz3d">4. Minh họa 3D</a>
          <a class="subnav-pill" href="#sec-exercises">5. Bài tập (${exercises.length})</a>
          <a class="subnav-pill" href="#sec-related">6. Liên quan</a>
        </nav>
      </section>

      <!-- 1. Khái niệm, định luật, công thức -->
      <section class="section-block" id="sec-theory">
        <div class="section-header">
          <div>
            <h2>1. Tóm tắt khái niệm, định luật &amp; công thức chính</h2>
            <p class="section-subtitle">Mỗi công thức quan trọng đều có liên kết nhảy sang các chương nơi nó tiếp tục được áp dụng.</p>
          </div>
        </div>
        <div class="concept-list">${conceptsHtml}</div>
      </section>

      <!-- 2. Diễn giải ngắn & Ví dụ tự soạn -->
      <section class="section-block" id="sec-explain">
        <div class="section-header">
          <div>
            <h2>2. Diễn giải trọng tâm &amp; Ví dụ minh họa</h2>
            <p class="section-subtitle">Các ví dụ tự soạn được gắn nhãn rõ ràng để tách biệt với đề bài tập PH1026 từ file PDF.</p>
          </div>
        </div>
        <div class="explain-grid">${explanationHtml}</div>
        ${examplesHtml}
      </section>

      <!-- 3. Minh họa 2D -->
      <section class="section-block" id="sec-viz2d">
        <div class="section-header">
          <div>
            <h2>3. Minh họa 2D tương tác</h2>
            <p class="section-subtitle">Thay đổi tham số hoặc kéo trực tiếp các đối tượng trên khung mô phỏng.</p>
          </div>
        </div>
        <div class="viz-card" id="viz2dMount">
          <div class="viz-header">
            <div>
              <h3>${escapeHtml((chapter.visualizations && chapter.visualizations.twoD && chapter.visualizations.twoD.title) || 'Minh họa 2D')}</h3>
              <p class="section-subtitle">${escapeHtml((chapter.visualizations && chapter.visualizations.twoD && chapter.visualizations.twoD.description) || '')}</p>
            </div>
            <span class="badge badge-accent">2D Canvas tương tác</span>
          </div>
          <div class="viz-body" id="viz2dBody"></div>
        </div>
      </section>

      <!-- 4. Minh họa 3D -->
      <section class="section-block" id="sec-viz3d">
        <div class="section-header">
          <div>
            <h2>4. Minh họa 3D tương tác</h2>
            <p class="section-subtitle">Kéo để xoay góc nhìn, cuộn chuột hoặc chụm ngón tay để phóng to/thu nhỏ, dùng thanh trượt để đổi tham số vật lý.</p>
          </div>
        </div>
        ${threeDSection}
      </section>

      <!-- 5. Bài tập của chương (chia 2 mục: 1. Trắc nghiệm, 2. Tự luận) -->
      <section class="section-block" id="sec-exercises">
        <div class="section-header">
          <div>
            <h2>5. Bài tập Chương ${escapeHtml(chapter.number)}</h2>
            <p class="section-subtitle">Tách riêng 2 mục: <strong>Đề trắc nghiệm</strong> và <strong>Đề tự luận</strong>. Bấm nhãn chủ đề (#) để lọc xuyên chương.</p>
          </div>
          <a class="btn btn-sm" href="exercises.html?chapter=${encodeURIComponent(chapter.id)}">Mở trong Kho bài tập ↗</a>
        </div>

        <div class="exercise-subsection" id="sec-mcq">
          <div class="exercise-subsection-head">
            <h3>5.1. Đề trắc nghiệm (${mcqList.length} câu)</h3>
            <span class="badge badge-accent">Chọn A / B / C / D / E</span>
          </div>
          ${mcqSectionHtml}
        </div>

        <div class="exercise-subsection" id="sec-essay">
          <div class="exercise-subsection-head">
            <h3>5.2. Đề tự luận (${essayList.length} bài từ PDF PH1026)</h3>
            <span class="badge badge-neutral">Đáp án &amp; lời giải từng bước</span>
          </div>

          <div class="filter-bar" id="chapterDiffFilters" role="group" aria-label="Lọc bài tập tự luận theo mức độ">
            <button type="button" class="btn btn-sm is-active" data-diff="all">Tất cả (${essayList.length})</button>
            <button type="button" class="btn btn-sm" data-diff="co-ban">Cơ bản</button>
            <button type="button" class="btn btn-sm" data-diff="trung-binh">Trung bình</button>
            <button type="button" class="btn btn-sm" data-diff="nang-cao">Nâng cao</button>
            <button type="button" class="btn btn-sm" data-diff="ly-thuyet">Câu hỏi lý thuyết</button>
          </div>

          <div class="exercise-list" id="chapterExerciseList">
            ${essayList.map((ex) => renderExerciseCard(ex, chapter.id, meta)).join('')}
          </div>
        </div>
      </section>

      <!-- 6. Mục Liên quan -->
      <section class="section-block" id="sec-related">
        <div class="section-header">
          <div>
            <h2>6. Liên quan</h2>
            <p class="section-subtitle">Các chương và khái niệm kết nối trực tiếp với Chương ${escapeHtml(chapter.number)}.</p>
          </div>
        </div>
        <div class="related-grid">${relatedHtml}</div>
      </section>

      <footer class="site-footer" id="chapterFooter"></footer>
    `;
  }

  function wireInteractions(chapter) {
    const readBtn = document.getElementById('toggleChapterReadBtn');
    if (readBtn) {
      readBtn.addEventListener('click', () => {
        const nowRead = global.VLDC2Progress.toggleChapterRead(chapter.id);
        readBtn.classList.toggle('btn-primary', nowRead);
        readBtn.textContent = nowRead ? '✓ Đã hoàn thành lý thuyết' : 'Đánh dấu đã học xong lý thuyết';
      });
    }

    // Toggle lời giải
    document.querySelectorAll('[data-toggle-solution]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-solution');
        const panel = document.getElementById(targetId);
        if (!panel) return;
        const willShow = panel.hidden;
        panel.hidden = !willShow;
        btn.setAttribute('aria-expanded', String(willShow));
        btn.textContent = willShow ? 'Ẩn đáp án & lời giải' : 'Xem đáp án & lời giải từng bước';
        if (willShow) renderMathIn(panel);
      });
    });

    // Toggle đề tiếng Anh gốc
    document.querySelectorAll('[data-toggle-en]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-en');
        const panel = document.getElementById(targetId);
        if (!panel) return;
        const willShow = panel.hidden;
        panel.hidden = !willShow;
        btn.setAttribute('aria-expanded', String(willShow));
        btn.textContent = willShow ? 'Ẩn đề gốc EN' : 'Xem đề gốc EN';
      });
    });

    // Đánh dấu đã làm bài tập
    document.querySelectorAll('[data-done-key]').forEach((input) => {
      input.addEventListener('change', () => {
        const key = input.getAttribute('data-done-key');
        global.VLDC2Progress.setExerciseDone(key, input.checked);
        const card = input.closest('.exercise-card');
        if (card) card.classList.toggle('is-solved', input.checked);
      });
    });

    // Tương tác chọn đáp án trắc nghiệm (A/B/C/D)
    document.querySelectorAll('.mcq-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mcqId = btn.getAttribute('data-mcq-id');
        const choice = btn.getAttribute('data-choice');
        const correct = btn.getAttribute('data-correct');
        const siblings = document.querySelectorAll(`.mcq-option[data-mcq-id="${mcqId}"]`);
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

    // Lọc mức độ bài tập
    const filterBar = document.getElementById('chapterDiffFilters');
    if (filterBar) {
      filterBar.querySelectorAll('[data-diff]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const diff = btn.getAttribute('data-diff');
          filterBar.querySelectorAll('[data-diff]').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          document.querySelectorAll('#chapterExerciseList .exercise-card').forEach((card) => {
            const matches = diff === 'all' || card.getAttribute('data-difficulty') === diff;
            card.style.display = matches ? '' : 'none';
          });
        });
      });
    }
  }

  function handleHashHighlight() {
    const hash = global.location.hash;
    if (!hash || hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (target) {
      setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.add('anchor-highlight');
      }, 120);
    }
  }

  async function init() {
    const chapterId = getParam('id', 'ch21');
    const { meta } = await global.VLDC2Nav.initShell({
      page: 'chapter',
      activeChapterId: chapterId
    });

    const chMeta = meta.chapters.find((c) => c.id === chapterId) || meta.chapters[0];
    global.VLDC2Theme.applyChapterAccent(chMeta.accent);
    document.title = `Chương ${chMeta.number}: ${chMeta.title} — VLĐC2 (PH1026)`;

    const root = document.getElementById('chapterRoot');
    if (!root) return;

    if (chMeta.status !== 'ready') {
      root.innerHTML = renderPlannedChapter(meta, chMeta);
      global.VLDC2Nav.renderFooter(document.getElementById('chapterFooter'));
      return;
    }

    const [chapter, exFile] = await Promise.all([
      global.VLDC2Data.loadChapter(chMeta.id),
      global.VLDC2Data.loadExercises(chMeta.id)
    ]);

    if (!chapter) {
      root.innerHTML = `<div class="card">Không tìm thấy dữ liệu cho chương <code>${escapeHtml(chMeta.id)}</code>.</div>`;
      return;
    }

    root.innerHTML = renderFullChapter(meta, chMeta, chapter, exFile);
    global.VLDC2Nav.renderFooter(document.getElementById('chapterFooter'));
    renderMathIn(root);
    wireInteractions(chapter);

    // Khởi chạy minh họa 2D & 3D
    if (global.VLDC2Viz && chapter.visualizations) {
      if (chapter.visualizations.twoD && chapter.visualizations.twoD.module) {
        global.VLDC2Viz.mount(chapter.visualizations.twoD.module, document.getElementById('viz2dBody'));
      }
      if (
        chapter.visualizations.threeD &&
        chapter.visualizations.threeD.supported &&
        chapter.visualizations.threeD.module
      ) {
        global.VLDC2Viz.mount(chapter.visualizations.threeD.module, document.getElementById('viz3dBody'));
      }
    }

    handleHashHighlight();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
