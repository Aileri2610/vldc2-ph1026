/* ==========================================================================
   Home Page Controller (index.html)
   ========================================================================== */
(function (global) {
  const { escapeHtml } = global.VLDC2Math;

  function renderChapterCard(ch) {
    const isRead = global.VLDC2Progress.isChapterRead(ch.id);
    const statusBadge = isRead
      ? '<span class="badge badge-success">✓ Đã học</span>'
      : ch.status === 'ready'
        ? '<span class="badge badge-accent">Đầy đủ lý thuyết &amp; BT</span>'
        : '<span class="badge badge-neutral">Đang cập nhật</span>';

    return `
      <a class="chapter-card" href="chapter.html?id=${encodeURIComponent(ch.id)}" style="--card-accent:${escapeHtml(ch.accent)}">
        <div class="chapter-card-top">
          <span class="chapter-num">Chương ${escapeHtml(ch.number)}</span>
          ${statusBadge}
        </div>
        <div class="chapter-card-title">${escapeHtml(ch.title)}</div>
        <div class="chapter-card-en">${escapeHtml(ch.titleEn)}</div>
        <div class="chapter-card-summary">${escapeHtml(ch.summary)}</div>
        <div class="chapter-card-meta">
          <span>${ch.pdfStats ? escapeHtml(ch.pdfStats) : ''}</span>
          <span>${ch.has3D ? '2D + 3D tương tác' : '2D chuyên sâu'}</span>
        </div>
      </a>
    `;
  }

  function renderStats(meta, allExercises) {
    const el = document.getElementById('homeStats');
    if (!el) return;
    const summary = global.VLDC2Progress.getSummary(meta, allExercises);
    const totalPdfProblems = meta.chapters.reduce((acc, c) => acc + (c.problemCount || 0), 0);

    el.innerHTML = `
      <div class="stat-item">
        <span class="stat-value">${meta.chapters.length}</span>
        <span class="stat-label">Chương học (theo PDF PH1026)</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">${totalPdfProblems}+</span>
        <span class="stat-label">Bài tập &amp; câu hỏi từ PDF</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">${summary.doneExercises}/${summary.totalExercises}</span>
        <span class="stat-label">Bài tập đã hoàn thành</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">${summary.percent}%</span>
        <span class="stat-label">Tiến độ phần đã mở</span>
      </div>
    `;
  }

  async function init() {
    const { meta, allExercises } = await global.VLDC2Nav.initShell({ page: 'home' });

    if (global.VLDC2Data.isUsingFileFallback()) {
      const notice = document.getElementById('fileProtocolNotice');
      if (notice) {
        notice.innerHTML = `
          <div class="notice-banner">
            <strong>Đang mở trực tiếp bằng giao thức <code>file://</code>:</strong>
            Trang đang dùng bản dữ liệu dự phòng tích hợp để hoạt động offline. Khi chỉnh sửa trực tiếp các file <code>data/chapters/*.json</code> hoặc <code>data/exercises/*.json</code>, hãy chạy <code>npx serve</code> trong thư mục <code>vldc2-ph1026</code> để nạp JSON trực tiếp.
          </div>
        `;
      }
    }

    renderStats(meta, allExercises);
    global.VLDC2ConceptMap.render(document.getElementById('conceptMapRoot'), meta);

    const gridEm = document.getElementById('gridPartEm');
    const gridTh = document.getElementById('gridPartTh');
    if (gridEm) {
      gridEm.innerHTML = meta.chapters
        .filter((c) => c.part === 'em')
        .map(renderChapterCard)
        .join('');
    }
    if (gridTh) {
      gridTh.innerHTML = meta.chapters
        .filter((c) => c.part === 'th')
        .map(renderChapterCard)
        .join('');
    }

    global.addEventListener('vldc2:progress-change', () => {
      renderStats(meta, allExercises);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
