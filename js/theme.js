/* ==========================================================================
   Theme Manager & Per-Chapter Accent Color
   ========================================================================== */
(function (global) {
  const THEME_KEY = 'vldc2_ph1026_theme';

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {}
    if (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_) {}
    global.dispatchEvent(new CustomEvent('vldc2:theme-change', { detail: { theme } }));
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function darkenHex(hex, amount) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const num = parseInt(clean, 16);
    const r = Math.max(0, ((num >> 16) & 255) - amount);
    const g = Math.max(0, ((num >> 8) & 255) - amount);
    const b = Math.max(0, (num & 255) - amount);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function applyChapterAccent(hex) {
    if (!hex) return;
    const root = document.documentElement;
    root.style.setProperty('--accent', hex);
    root.style.setProperty('--accent-hover', darkenHex(hex, 22));
    root.style.setProperty('--accent-soft', hexToRgba(hex, 0.11));
    root.style.setProperty('--accent-soft-strong', hexToRgba(hex, 0.19));
    root.style.setProperty('--accent-border', hexToRgba(hex, 0.30));
  }

  // Áp dụng ngay lập tức khi nạp script để hạn chế nháy sáng/tối
  applyTheme(getPreferredTheme());

  global.VLDC2Theme = {
    getTheme: () => document.documentElement.getAttribute('data-theme') || 'light',
    applyTheme,
    toggleTheme,
    applyChapterAccent
  };
})(window);
