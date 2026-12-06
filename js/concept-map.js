/* ==========================================================================
   Interactive Concept Map (SVG) — Sơ đồ liên kết kiến thức 13 chương PH1026
   Hỗ trợ lọc theo loại quan hệ (tiên quyết / mở rộng / ứng dụng chung),
   làm nổi bật kết nối khi chọn nút và mở trực tiếp trang chương.
   ========================================================================== */
(function (global) {
  const { escapeHtml } = global.VLDC2Math;

  const EDGE_META = {
    prereq: { label: 'Kiến thức tiên quyết', colorVar: 'var(--edge-prereq)', dash: '' },
    extend: { label: 'Mở rộng / Tương tự', colorVar: 'var(--edge-extend)', dash: '' },
    shared: { label: 'Ứng dụng chung', colorVar: 'var(--edge-shared)', dash: '6 4' }
  };

  function render(container, meta) {
    if (!container || !meta || !meta.conceptMap) return;

    const chaptersById = Object.fromEntries(meta.chapters.map((c) => [c.id, c]));
    const nodes = meta.conceptMap.nodes || [];
    const edges = meta.conceptMap.edges || [];

    const activeTypes = new Set(['prereq', 'extend', 'shared']);
    let selectedId = 'ch21';

    container.innerHTML = `
      <div class="concept-map-toolbar">
        <div class="edge-filters" role="group" aria-label="Lọc loại mối quan hệ">
          <button type="button" class="edge-chip is-active" data-edge-type="prereq">
            <span class="edge-swatch prereq"></span> Kiến thức tiên quyết
          </button>
          <button type="button" class="edge-chip is-active" data-edge-type="extend">
            <span class="edge-swatch extend"></span> Mở rộng / Tương tự
          </button>
          <button type="button" class="edge-chip is-active" data-edge-type="shared">
            <span class="edge-swatch shared"></span> Ứng dụng chung
          </button>
        </div>
        <button type="button" class="btn btn-sm" id="cmResetBtn">Hiện tất cả liên kết</button>
      </div>
      <div class="concept-map-stage">
        <svg class="concept-map-svg" id="conceptMapSvg" viewBox="0 0 980 510" role="img" aria-label="Sơ đồ khái niệm liên kết 13 chương Vật lý đại cương 2"></svg>
      </div>
      <div class="concept-map-detail" id="cmDetailPanel"></div>
    `;

    const svg = container.querySelector('#conceptMapSvg');
    const detailPanel = container.querySelector('#cmDetailPanel');

    function curvePath(n1, n2) {
      const dx = n2.x - n1.x;
      const dy = n2.y - n1.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Rút ngắn điểm đầu/cuối để chạm mép hộp nút
      const padStart = 58;
      const padEnd = 62;
      const sx = n1.x + (dx / dist) * padStart;
      const sy = n1.y + (dy / dist) * Math.min(26, Math.abs(dy) * 0.4 + 14);
      const ex = n2.x - (dx / dist) * padEnd;
      const ey = n2.y - (dy / dist) * Math.min(26, Math.abs(dy) * 0.4 + 14);
      // Độ cong nhẹ tránh chồng lên nút trung gian
      const nx = -dy / dist;
      const ny = dx / dist;
      const bend = dist > 260 ? 34 : 16;
      const cx = (sx + ex) / 2 + nx * bend;
      const cy = (sy + ey) / 2 + ny * bend;
      return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    }

    function updateDetail(id) {
      const ch = chaptersById[id];
      if (!ch) {
        detailPanel.innerHTML = `
          <div class="concept-map-detail-info">
            <div class="concept-map-detail-title">Chọn một nút chương trên sơ đồ</div>
            <div class="concept-map-detail-desc">Bấm vào bất kỳ chương nào để xem các liên kết tiên quyết, mở rộng và ứng dụng chung.</div>
          </div>
        `;
        return;
      }

      const incoming = edges.filter((e) => e.to === id && activeTypes.has(e.type));
      const outgoing = edges.filter((e) => e.from === id && activeTypes.has(e.type));

      const formatList = (arr, dir) =>
        arr
          .map((e) => {
            const other = chaptersById[dir === 'in' ? e.from : e.to];
            if (!other) return '';
            return `<span class="badge badge-neutral">Ch.${escapeHtml(other.number)}: ${escapeHtml(e.label)}</span>`;
          })
          .join(' ');

      detailPanel.innerHTML = `
        <div class="concept-map-detail-info">
          <div class="concept-map-detail-title" style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
            <span class="nav-dot" style="background:${escapeHtml(ch.accent)};width:11px;height:11px;"></span>
            <span>Chương ${escapeHtml(ch.number)}: ${escapeHtml(ch.title)}</span>
            ${ch.status === 'ready' ? '<span class="badge badge-success">Đã hoàn thiện (Mẫu)</span>' : '<span class="badge badge-neutral">Giai đoạn 3</span>'}
          </div>
          <div class="concept-map-detail-desc">${escapeHtml(ch.summary)}</div>
          <div style="margin-top:0.55rem;display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;">
            ${incoming.length ? `<span style="font-size:0.76rem;font-weight:700;color:var(--text-muted);">Cần từ:</span> ${formatList(incoming, 'in')}` : ''}
            ${outgoing.length ? `<span style="font-size:0.76rem;font-weight:700;color:var(--text-muted);margin-left:0.35rem;">Dẫn tới:</span> ${formatList(outgoing, 'out')}` : ''}
          </div>
        </div>
        <a class="btn btn-primary btn-sm" href="chapter.html?id=${encodeURIComponent(ch.id)}">
          Mở Chương ${escapeHtml(ch.number)} →
        </a>
      `;
    }

    function draw() {
      const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
      const visibleEdges = edges.filter((e) => activeTypes.has(e.type));

      const connectedNodes = new Set();
      if (selectedId) {
        connectedNodes.add(selectedId);
        for (const e of visibleEdges) {
          if (e.from === selectedId) connectedNodes.add(e.to);
          if (e.to === selectedId) connectedNodes.add(e.from);
        }
      }

      const defs = `
        <defs>
          <marker id="arrow-prereq" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--edge-prereq)" />
          </marker>
          <marker id="arrow-extend" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--edge-extend)" />
          </marker>
          <marker id="arrow-shared" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="var(--edge-shared)" />
          </marker>
        </defs>
      `;

      const groupsBg = `
        <rect x="16" y="16" width="668" height="478" rx="14" fill="var(--bg-surface)" opacity="0.55" stroke="var(--border-subtle)" stroke-dasharray="4 4"/>
        <text x="32" y="39" font-family="var(--font-display)" font-size="12" font-weight="700" fill="var(--text-muted)">PHẦN I • ĐIỆN TỪ HỌC (CH.21–25, CH.27–32)</text>
        <rect x="704" y="16" width="260" height="478" rx="14" fill="var(--bg-surface)" opacity="0.55" stroke="var(--border-subtle)" stroke-dasharray="4 4"/>
        <text x="720" y="39" font-family="var(--font-display)" font-size="12" font-weight="700" fill="var(--text-muted)">PHẦN II • NHIỆT HỌC (CH.18–20)</text>
      `;

      const edgesHtml = visibleEdges
        .map((e) => {
          const n1 = nodeMap[e.from];
          const n2 = nodeMap[e.to];
          if (!n1 || !n2) return '';
          const style = EDGE_META[e.type] || EDGE_META.prereq;
          const isHighlighted = !selectedId || e.from === selectedId || e.to === selectedId;
          const width = e.type === 'extend' ? 2.6 : 1.9;
          return `
            <path class="cm-edge ${isHighlighted ? '' : 'is-dimmed'}"
              d="${curvePath(n1, n2)}"
              fill="none"
              stroke="${style.colorVar}"
              stroke-width="${isHighlighted && selectedId ? width + 0.7 : width}"
              ${style.dash ? `stroke-dasharray="${style.dash}"` : ''}
              marker-end="url(#arrow-${e.type})">
              <title>${escapeHtml(style.label)}: ${escapeHtml(e.label)}</title>
            </path>
          `;
        })
        .join('');

      const nodesHtml = nodes
        .map((n) => {
          const ch = chaptersById[n.id];
          if (!ch) return '';
          const isSelected = n.id === selectedId;
          const isDimmed = selectedId && !connectedNodes.has(n.id);
          const w = 148;
          const h = 52;
          const rx = n.x - w / 2;
          const ry = n.y - h / 2;
          const readyDot =
            ch.status === 'ready'
              ? `<circle cx="${rx + w - 12}" cy="${ry + 12}" r="4.5" fill="var(--success)"/>`
              : '';
          return `
            <g class="cm-node ${isDimmed ? 'is-dimmed' : ''}" data-node-id="${escapeHtml(ch.id)}" tabindex="0" role="button" aria-label="Chương ${escapeHtml(ch.number)}: ${escapeHtml(ch.title)}">
              <rect x="${rx}" y="${ry}" width="${w}" height="${h}" rx="10"
                fill="var(--bg-surface)"
                stroke="${isSelected ? ch.accent : 'var(--border-strong)'}"
                stroke-width="${isSelected ? 3 : 1.5}" />
              <rect x="${rx}" y="${ry}" width="6" height="${h}" rx="3" fill="${escapeHtml(ch.accent)}" />
              ${readyDot}
              <text x="${rx + 15}" y="${ry + 20}" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="${escapeHtml(ch.accent)}">Ch.${escapeHtml(ch.number)}</text>
              <text x="${rx + 15}" y="${ry + 38}" font-family="var(--font-display)" font-size="11.5" font-weight="600" fill="var(--text-primary)">${escapeHtml(n.shortLabel || ch.shortTitle)}</text>
            </g>
          `;
        })
        .join('');

      svg.innerHTML = defs + groupsBg + edgesHtml + nodesHtml;

      svg.querySelectorAll('.cm-node').forEach((g) => {
        const id = g.getAttribute('data-node-id');
        g.addEventListener('click', () => {
          if (selectedId === id) {
            global.location.href = `chapter.html?id=${encodeURIComponent(id)}`;
            return;
          }
          selectedId = id;
          draw();
          updateDetail(selectedId);
        });
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (selectedId === id) {
              global.location.href = `chapter.html?id=${encodeURIComponent(id)}`;
            } else {
              selectedId = id;
              draw();
              updateDetail(selectedId);
            }
          }
        });
      });
    }

    container.querySelectorAll('.edge-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-edge-type');
        if (activeTypes.has(type)) {
          if (activeTypes.size > 1) {
            activeTypes.delete(type);
            btn.classList.remove('is-active');
          }
        } else {
          activeTypes.add(type);
          btn.classList.add('is-active');
        }
        draw();
        updateDetail(selectedId);
      });
    });

    const resetBtn = container.querySelector('#cmResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        selectedId = null;
        activeTypes.add('prereq');
        activeTypes.add('extend');
        activeTypes.add('shared');
        container.querySelectorAll('.edge-chip').forEach((b) => b.classList.add('is-active'));
        draw();
        updateDetail(null);
      });
    }

    draw();
    updateDetail(selectedId);
  }

  global.VLDC2ConceptMap = { render };
})(window);
