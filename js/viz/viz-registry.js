/* ==========================================================================
   Visualization Registry — Đăng ký các mô-đun minh họa 2D / 3D theo chương
   ========================================================================== */
(function (global) {
  const registry = {};

  function register(name, mountFn) {
    registry[name] = mountFn;
  }

  function mount(name, container) {
    if (!container) return;
    const fn = registry[name];
    if (typeof fn !== 'function') {
      container.innerHTML = `<div class="viz-note-box">Mô-đun minh họa <code>${name}</code> chưa được đăng ký.</div>`;
      return;
    }
    fn(container);
  }

  global.VLDC2Viz = { register, mount };
})(window);
