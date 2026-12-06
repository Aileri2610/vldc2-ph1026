/* ==========================================================================
   Math & Text Rendering Helpers (KaTeX + Escape HTML)
   ========================================================================== */
(function (global) {
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderLatex(latex, displayMode) {
    if (!latex) return '';
    if (global.katex && typeof global.katex.renderToString === 'function') {
      try {
        return global.katex.renderToString(latex, {
          displayMode: Boolean(displayMode),
          throwOnError: false,
          strict: false
        });
      } catch (_) {
        return `<code>${escapeHtml(latex)}</code>`;
      }
    }
    return `<code>${escapeHtml(latex)}</code>`;
  }

  function renderMathIn(element) {
    if (!element) return;
    if (typeof global.renderMathInElement === 'function') {
      try {
        global.renderMathInElement(element, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch (_) {}
    }
  }

  function normalizeVietnamese(text) {
    if (!text) return '';
    return String(text)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  global.VLDC2Math = {
    escapeHtml,
    renderLatex,
    renderMathIn,
    normalizeVietnamese
  };
})(window);
