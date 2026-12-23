/* ==========================================================================
   Navigation Shell — Topbar, Sidebar 13 chương, Drawer mobile, Footer
   ========================================================================== */
(function (global) {
  const { escapeHtml } = global.VLDC2Math;

  function themeIconSvg(theme) {
    if (theme === 'dark') {
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
    }
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  }

  function renderTopbar(activePage) {
    const topbar = document.getElementById('topbar');
    if (!topbar) return;
    const currentTheme = global.VLDC2Theme.getTheme();

    topbar.innerHTML = `
      <div class="topbar-left">
        <button class="menu-toggle" id="menuToggleBtn" type="button" aria-label="Mở danh sách chương" aria-expanded="false">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
        <a class="brand" href="index.html">
          <span class="brand-mark">Φ</span>
          <span>VLĐC2 <span class="brand-title-long">• Vật lý đại cương 2</span></span>
          <span class="brand-code">PH1026</span>
        </a>
      </div>

      <div class="topbar-center">
        <button class="search-trigger" id="openSearchBtn" type="button" aria-label="Tìm kiếm khái niệm, công thức, bài tập">
          <span class="search-trigger-left">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <span class="search-trigger-text">Tìm khái niệm, công thức, bài tập...</span>
          </span>
          <span class="kbd-hint">Ctrl K</span>
        </button>
      </div>

      <nav class="topbar-actions" aria-label="Liên kết chính">
        <a class="topbar-link ${activePage === 'home' ? 'is-active' : ''}" href="index.html" title="Trang chủ & Sơ đồ khái niệm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          <span class="topbar-link-text">Tổng quan</span>
        </a>
        <a class="topbar-link ${activePage === 'exercises' ? 'is-active' : ''}" href="exercises.html" title="Kho bài tập theo chủ đề">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          <span class="topbar-link-text">Bài tập</span>
        </a>
        <a class="topbar-link ${activePage === 'theory' ? 'is-active' : ''}" href="theory.html" title="Lý thuyết ôn thi trọng tâm & đề cương cổ điển">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          <span class="topbar-link-text">Lý thuyết thi</span>
        </a>
        <a class="topbar-link ${activePage === 'exams' ? 'is-active' : ''}" href="exams.html" title="Đề thi mẫu cuối kì (12 TN + 2 TL)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          <span class="topbar-link-text">Đề thi mẫu</span>
        </a>
        <button class="icon-btn" id="themeToggleBtn" type="button" aria-label="Đổi chế độ Sáng / Tối" title="Đổi chế độ Sáng / Tối">
          ${themeIconSvg(currentTheme)}
        </button>
      </nav>
    `;

    const menuBtn = document.getElementById('menuToggleBtn');
    const backdrop = document.getElementById('sidebarBackdrop');
    const closeDrawer = () => {
      document.body.classList.remove('sidebar-open');
      if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    };
    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        const isOpen = document.body.classList.toggle('sidebar-open');
        menuBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('sidebar-open')) {
        closeDrawer();
      }
    });

    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        global.VLDC2Theme.toggleTheme();
      });
    }
    global.addEventListener('vldc2:theme-change', (e) => {
      const btn = document.getElementById('themeToggleBtn');
      if (btn) btn.innerHTML = themeIconSvg(e.detail.theme);
    });
  }

  function renderSidebar(meta, activeChapterId, allExercises) {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar || !meta) return;

    const summary = global.VLDC2Progress.getSummary(meta, allExercises || []);
    const partEm = meta.chapters.filter((c) => c.part === 'em');
    const partTh = meta.chapters.filter((c) => c.part === 'th');

    const renderGroup = (title, list) => `
      <div class="sidebar-group">
        <div class="sidebar-group-title">${escapeHtml(title)}</div>
        <ul class="nav-list">
          ${list
            .map((ch) => {
              const isActive = ch.id === activeChapterId;
              const isRead = global.VLDC2Progress.isChapterRead(ch.id);
              const statusHtml = isRead
                ? '<span class="nav-status is-done" title="Đã học lý thuyết">✓</span>'
                : ch.status === 'ready'
                  ? `<span class="nav-status">${escapeHtml(String(ch.problemCount || ''))}</span>`
                  : '<span class="nav-status" title="Đang cập nhật">Sắp có</span>';
              return `
                <li>
                  <a class="nav-item-link ${isActive ? 'is-active' : ''} ${ch.status !== 'ready' ? 'is-draft' : ''}"
                     href="chapter.html?id=${encodeURIComponent(ch.id)}">
                    <span class="nav-dot" style="background:${escapeHtml(ch.accent)}"></span>
                    <span class="nav-label">Ch.${escapeHtml(ch.number)} ${escapeHtml(ch.shortTitle || ch.title)}</span>
                    ${statusHtml}
                  </a>
                </li>
              `;
            })
            .join('')}
        </ul>
      </div>
    `;

    sidebar.innerHTML = `
      <div class="sidebar-progress">
        <div class="sidebar-progress-head">
          <span>Tiến độ ôn tập</span>
          <span>${summary.percent}%</span>
        </div>
        <div class="progress-track" role="progressbar" aria-valuenow="${summary.percent}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-fill" style="width:${summary.percent}%"></div>
        </div>
        <div class="sidebar-progress-sub">
          Lý thuyết: ${summary.readCount}/${summary.readyChaptersCount} chương sẵn sàng • Bài tập: ${summary.doneExercises}/${summary.totalExercises}
        </div>
      </div>

      ${renderGroup('Phần I • Điện từ học', partEm)}
      ${renderGroup('Phần II • Nhiệt học & NĐLH', partTh)}

      <div class="sidebar-group">
        <div class="sidebar-group-title">Ôn thi cuối kì</div>
        <ul class="nav-list">
          <li>
            <a class="nav-item-link ${activeChapterId === '__theory__' ? 'is-active' : ''}" href="theory.html">
              <span class="nav-dot" style="background:#0D9488"></span>
              <span class="nav-label">Lý thuyết thi</span>
              <span class="nav-status">8 + 20</span>
            </a>
          </li>
          <li>
            <a class="nav-item-link ${activeChapterId === '__exams__' ? 'is-active' : ''}" href="exams.html">
              <span class="nav-dot" style="background:#7C3AED"></span>
              <span class="nav-label">Đề thi mẫu cuối kì</span>
              <span class="nav-status">12 TN + 2 TL</span>
            </a>
          </li>
        </ul>
      </div>
    `;
  }

  function renderLearningPath(meta, chapter) {
    const map = Object.fromEntries(meta.chapters.map((c) => [c.id, c]));
    const prevList = (chapter.learningPath && chapter.learningPath.prev) || [];
    const nextList = (chapter.learningPath && chapter.learningPath.next) || [];

    const chipFor = (id) => {
      const c = map[id];
      if (!c) return '';
      return `<a class="lp-chip" href="chapter.html?id=${encodeURIComponent(c.id)}">Ch.${escapeHtml(c.number)}: ${escapeHtml(c.shortTitle || c.title)}</a>`;
    };

    const prevHtml = prevList.length
      ? prevList.map(chipFor).join('')
      : '<span class="lp-chip">Kiến thức nền Cơ học &amp; Giải tích</span>';

    const nextHtml = nextList.length
      ? nextList.map(chipFor).join('')
      : '<span class="lp-chip">Tổng hợp ôn thi cuối kỳ</span>';

    return `
      <nav class="learning-path-bar" aria-label="Lộ trình học trước và học sau">
        <span class="lp-group">
          <span class="lp-label">Học trước:</span>
          ${prevHtml}
        </span>
        <span class="lp-arrow" aria-hidden="true">→</span>
        <span class="lp-chip is-current">Đang học: Ch.${escapeHtml(chapter.number)}</span>
        <span class="lp-arrow" aria-hidden="true">→</span>
        <span class="lp-group">
          <span class="lp-label">Học sau:</span>
          ${nextHtml}
        </span>
      </nav>
    `;
  }

  function renderFooter(targetEl) {
    const el = targetEl || document.getElementById('siteFooter');
    if (!el) return;
    el.innerHTML = `
      <span>Vật lý đại cương 2 (PH1026) — Học liệu tĩnh tự học &amp; ôn thi</span>
      <span>Công thức: KaTeX • 3D: Three.js • Dữ liệu tách rời JSON</span>
    `;
  }

  async function initShell(options) {
    const opts = options || {};
    renderTopbar(opts.page || 'home');
    const meta = await global.VLDC2Data.loadMeta();
    const allExercises = await global.VLDC2Data.loadAllAvailableExercises(meta);
    renderSidebar(meta, opts.activeChapterId || null, allExercises);
    renderFooter();

    global.addEventListener('vldc2:progress-change', () => {
      renderSidebar(meta, opts.activeChapterId || null, allExercises);
    });

    if (global.VLDC2Search) {
      global.VLDC2Search.init(meta);
    }
    return { meta, allExercises };
  }

  global.VLDC2Nav = {
    initShell,
    renderSidebar,
    renderLearningPath,
    renderFooter
  };
})(window);
