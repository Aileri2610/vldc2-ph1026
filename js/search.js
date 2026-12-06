/* ==========================================================================
   Global Search Modal — Tìm kiếm khái niệm, công thức, chương và bài tập
   ========================================================================== */
(function (global) {
  const { escapeHtml, normalizeVietnamese } = global.VLDC2Math;

  let searchIndex = [];
  let initialized = false;

  async function buildIndex(meta) {
    const items = [];
    for (const ch of meta.chapters) {
      items.push({
        kind: 'Chương',
        title: `Chương ${ch.number}: ${ch.title}`,
        subtitle: `${ch.titleEn} — ${ch.summary}`,
        url: `chapter.html?id=${encodeURIComponent(ch.id)}`,
        keywords: `${ch.number} ${ch.title} ${ch.titleEn} ${ch.summary}`
      });
    }

    const readyChapters = await global.VLDC2Data.loadAllAvailableChapters(meta);
    for (const detail of readyChapters) {
      for (const concept of detail.concepts || []) {
        items.push({
          kind: 'Khái niệm',
          title: concept.title,
          subtitle: `Chương ${detail.number}: ${detail.title}`,
          url: `chapter.html?id=${encodeURIComponent(detail.id)}#concept-${encodeURIComponent(concept.id)}`,
          keywords: `${concept.title} ${concept.summary || ''}`
        });
        for (const f of concept.formulas || []) {
          items.push({
            kind: 'Công thức',
            title: f.label,
            subtitle: `Chương ${detail.number} • ${concept.title}`,
            url: `chapter.html?id=${encodeURIComponent(detail.id)}#formula-${encodeURIComponent(f.id)}`,
            keywords: `${f.label} ${f.latex || ''} ${f.notes || ''}`
          });
        }
      }
    }

    const allExercises = await global.VLDC2Data.loadAllAvailableExercises(meta);
    for (const ex of allExercises) {
      items.push({
        kind: ex.type === 'question' ? 'Câu hỏi LT' : 'Bài tập',
        title: `${ex.code} — ${ex.title}`,
        subtitle: `Chương ${ex.chapterNumber} • Nhãn: ${(ex.tags || []).join(', ')}`,
        url: `chapter.html?id=${encodeURIComponent(ex.chapterId)}#ex-${encodeURIComponent(ex.id)}`,
        keywords: `${ex.code} ${ex.title} ${ex.statementVi || ''} ${(ex.tags || []).join(' ')}`
      });
    }

    for (const [slug, label] of Object.entries(meta.tagLabels || {})) {
      items.push({
        kind: 'Chủ đề',
        title: `#${label}`,
        subtitle: 'Lọc toàn bộ bài tập thuộc chủ đề này trên mọi chương',
        url: `exercises.html?tag=${encodeURIComponent(slug)}`,
        keywords: `${slug} ${label}`
      });
    }

    searchIndex = items.map((it) => ({
      ...it,
      searchKey: normalizeVietnamese(`${it.kind} ${it.title} ${it.subtitle} ${it.keywords}`)
    }));
  }

  function renderModal(modal) {
    modal.innerHTML = `
      <div class="search-modal">
        <div class="search-input-wrap">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input class="search-input" id="globalSearchInput" type="search" placeholder="Nhập tên khái niệm, định luật, công thức hoặc mã bài (vd: Coulomb, 21.71, Gauss)..." autocomplete="off">
          <button class="btn btn-sm" id="closeSearchBtn" type="button">Esc</button>
        </div>
        <div class="search-results" id="globalSearchResults"></div>
      </div>
    `;
  }

  function updateResults(query) {
    const resultsEl = document.getElementById('globalSearchResults');
    if (!resultsEl) return;

    const q = normalizeVietnamese(query).trim();
    const matched = q
      ? searchIndex.filter((item) => item.searchKey.includes(q)).slice(0, 18)
      : searchIndex.slice(0, 10);

    if (!matched.length) {
      resultsEl.innerHTML = `<div class="search-empty">Không tìm thấy kết quả cho "<strong>${escapeHtml(query)}</strong>". Thử từ khóa khác như <em>Coulomb</em>, <em>điện trường</em>, <em>21.71</em>...</div>`;
      return;
    }

    resultsEl.innerHTML = matched
      .map(
        (item) => `
          <a class="search-result-item" href="${escapeHtml(item.url)}">
            <div class="search-result-meta">
              <span class="badge badge-accent">${escapeHtml(item.kind)}</span>
              <span>${escapeHtml(item.subtitle)}</span>
            </div>
            <strong>${escapeHtml(item.title)}</strong>
          </a>
        `
      )
      .join('');
  }

  function openModal() {
    const modal = document.getElementById('searchModal');
    if (!modal) return;
    modal.hidden = false;
    const input = document.getElementById('globalSearchInput');
    if (input) {
      input.value = '';
      updateResults('');
      setTimeout(() => input.focus(), 10);
    }
  }

  function closeModal() {
    const modal = document.getElementById('searchModal');
    if (modal) modal.hidden = true;
  }

  async function init(meta) {
    if (initialized) return;
    initialized = true;
    const modal = document.getElementById('searchModal');
    if (!modal) return;
    renderModal(modal);
    await buildIndex(meta);

    const openBtn = document.getElementById('openSearchBtn');
    const closeBtn = document.getElementById('closeSearchBtn');
    const input = document.getElementById('globalSearchInput');

    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    if (input) {
      input.addEventListener('input', (e) => updateResults(e.target.value));
    }

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openModal();
      } else if (e.key === 'Escape' && !modal.hidden) {
        closeModal();
      }
    });
  }

  global.VLDC2Search = { init, openModal, closeModal };
})(window);
