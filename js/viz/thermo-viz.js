/* ==========================================================================
   Visualizations 2D & 3D — Chapters 18, 19, 20 (Nhiệt học & Nhiệt động lực học)
   ========================================================================== */
(function (global) {
  function util() { return global.VLDC2VizUtil; }

  /* ==================== CH.18 — 2D: Thế năng Lennard-Jones & Maxwell ==================== */
  function mountCh182D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c18Canvas"></canvas>
        <div class="viz-readout" id="c18Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c18Mode">Biểu đồ khảo sát</label>
          <select id="c18Mode">
            <option value="lj">Thế năng Lennard-Jones U(r) (Bài 18.69)</option>
            <option value="mb">Phân bố tốc độ Maxwell–Boltzmann</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Nhiệt độ T (cho Maxwell)</span><span class="control-val" id="c18TVal">300 K</span></div>
          <input type="range" id="c18T" min="150" max="900" step="30" value="300">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c18Canvas');
    const readout = container.querySelector('#c18Readout');
    const modeSel = container.querySelector('#c18Mode');
    const tIn = container.querySelector('#c18T');

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const mode = modeSel.value;
      const T = parseFloat(tIn.value);
      container.querySelector('#c18TVal').textContent = `${T} K`;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 52, padR = 24, padT = 56, padB = 44;
      const gw = w - padL - padR, gh = h - padT - padB;

      if (mode === 'lj') {
        const yZero = padT + gh * 0.45;
        const toX = (r) => padL + ((r - 0.75) / 1.75) * gw;
        const toY = (u) => yZero - (u / 1.8) * (gh * 0.45);

        ctx.strokeStyle = '#64748B';
        ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.moveTo(padL, yZero); ctx.lineTo(padL + gw, yZero); ctx.stroke();

        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 200; i++) {
          const r = 0.8 + (i / 200) * 1.65;
          const u = Math.pow(1 / r, 12) - 2 * Math.pow(1 / r, 6);
          if (u > 1.8) continue;
          if (!started) { ctx.moveTo(toX(r), toY(u)); started = true; }
          else ctx.lineTo(toX(r), toY(u));
        }
        ctx.stroke();

        // Đánh dấu r1 = 0.891 R0 và r2 = R0
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.arc(toX(0.891), toY(0), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#34D399';
        ctx.beginPath(); ctx.arc(toX(1.0), toY(-1.0), 6, 0, Math.PI * 2); ctx.fill();

        readout.innerHTML = `Lennard-Jones 6–12 (Bài 18.69):<br>r₁ = 0.891 R₀ (U=0) • r₂ = R₀ (cân bằng bền, U = −U₀)`;
      } else {
        // Maxwell-Boltzmann cho N2 (M=28 g/mol)
        const M = 0.028, R = 8.314;
        const vrms = Math.sqrt((3 * R * T) / M);
        const toX = (v) => padL + (v / 1600) * gw;
        const toY = (f) => padT + gh - f * gh;

        ctx.strokeStyle = '#64748B';
        ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(padL + gw, padT + gh); ctx.stroke();

        const a = M / (2 * R * T);
        const vp = Math.sqrt(1 / a);
        const fmax = vp * vp * Math.exp(-1);

        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const v = (i / 160) * 1600;
          const f = (v * v * Math.exp(-a * v * v)) / (fmax * 1.15);
          if (i === 0) ctx.moveTo(toX(v), toY(f)); else ctx.lineTo(toX(v), toY(f));
        }
        ctx.stroke();

        readout.innerHTML = `Khí N₂ ở T = ${T} K:<br>v_rms = ${vrms.toFixed(0)} m/s • v_p = ${vp.toFixed(0)} m/s`;
      }
    }

    modeSel.addEventListener('change', draw);
    tIn.addEventListener('input', draw);
    util().attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.18 — 3D: Hộp khí lý tưởng 3D có piston ==================== */
  function mountCh183D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c18Stage3D">
        <div class="viz-readout" id="c18Read3D"></div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Chỉnh T và V xem chuyển động nhiệt phân tử</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Nhiệt độ T</span><span class="control-val" id="c18T3Val">300 K</span></div>
          <input type="range" id="c18T3" min="150" max="900" step="50" value="300">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Thể tích V (vị trí piston)</span><span class="control-val" id="c18V3Val">1.00 V₀</span></div>
          <input type="range" id="c18V3" min="0.4" max="1.4" step="0.1" value="1.0">
        </div>
      </div>
    `;
    const stage = container.querySelector('#c18Stage3D');
    const readout = container.querySelector('#c18Read3D');
    const tIn = container.querySelector('#c18T3');
    const vIn = container.querySelector('#c18V3');
    const ctx3 = util().createThreeStage(stage, [4.6, 3.2, 5.2]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    const boxWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.8, 3.2, 2.8)),
      new THREE.LineBasicMaterial({ color: 0x64748b })
    );
    const piston = new THREE.Mesh(
      new THREE.BoxGeometry(2.76, 0.14, 2.76),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.4, roughness: 0.3 })
    );
    scene.add(boxWire, piston);

    const N = 36;
    const spheres = [];
    const sGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const sMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1 });
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(sGeo, sMat);
      m.position.set((Math.random() - 0.5) * 2.2, -1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 2.2);
      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      spheres.push({ mesh: m, dir });
      scene.add(m);
    }

    function tick() {
      global.requestAnimationFrame(tick);
      const T = parseFloat(tIn.value);
      const V = parseFloat(vIn.value);
      container.querySelector('#c18T3Val').textContent = `${T} K`;
      container.querySelector('#c18V3Val').textContent = `${V.toFixed(2)} V₀`;

      const topY = -1.6 + V * 2.2;
      piston.position.y = topY + 0.08;
      const spd = 0.025 * Math.sqrt(T / 300);

      for (const s of spheres) {
        s.mesh.position.addScaledVector(s.dir, spd);
        if (Math.abs(s.mesh.position.x) > 1.25) s.dir.x *= -1;
        if (Math.abs(s.mesh.position.z) > 1.25) s.dir.z *= -1;
        if (s.mesh.position.y < -1.45) { s.mesh.position.y = -1.45; s.dir.y = Math.abs(s.dir.y); }
        if (s.mesh.position.y > topY - 0.12) { s.mesh.position.y = topY - 0.12; s.dir.y = -Math.abs(s.dir.y); }
      }
      const pRel = (T / 300) / V;
      readout.innerHTML = `p / p₀ = (T/T₀)/(V/V₀) = ${pRel.toFixed(2)}<br>v_rms / v₀ = ${Math.sqrt(T / 300).toFixed(2)}`;
    }
    tick();
  }

  /* ==================== CH.19 — 2D: 4 Đẳng quá trình p–V ==================== */
  function mountCh192D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c19Canvas"></canvas>
        <div class="viz-readout" id="c19Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c19Proc">Quá trình (n = 1 mol, γ = 1.4)</label>
          <select id="c19Proc">
            <option value="isobaric">Đẳng áp (p = const)</option>
            <option value="isothermal">Đẳng nhiệt (T = const)</option>
            <option value="adiabatic">Đoạn nhiệt (Q = 0)</option>
            <option value="isochoric">Đẳng tích (V = const)</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Tỷ số thể tích V₂ / V₁</span><span class="control-val" id="c19VVal">2.00</span></div>
          <input type="range" id="c19V" min="0.5" max="3.0" step="0.1" value="2.0">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c19Canvas');
    const readout = container.querySelector('#c19Readout');
    const procSel = container.querySelector('#c19Proc');
    const vIn = container.querySelector('#c19V');

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const proc = procSel.value;
      const vr = parseFloat(vIn.value);
      container.querySelector('#c19VVal').textContent = vr.toFixed(2);

      const R = 8.314, T1 = 300, g = 1.4, Cv = 2.5 * R;
      let W = 0, dU = 0, Q = 0;
      if (proc === 'isobaric') { W = R * T1 * (vr - 1); dU = Cv * T1 * (vr - 1); Q = W + dU; }
      else if (proc === 'isothermal') { W = R * T1 * Math.log(vr); dU = 0; Q = W; }
      else if (proc === 'adiabatic') { const T2 = T1 * Math.pow(vr, 1 - g); dU = Cv * (T2 - T1); W = -dU; Q = 0; }
      else { W = 0; dU = Cv * T1 * 0.5; Q = dU; }

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 52, padR = 24, padT = 56, padB = 44;
      const gw = w - padL - padR, gh = h - padT - padB;
      const toX = (v) => padL + (v / 3.4) * gw;
      const toY = (p) => padT + gh - (p / 2.6) * gh;

      ctx.strokeStyle = '#64748B';
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(padL + gw, padT + gh); ctx.stroke();

      // Vẽ đường quá trình & tô diện tích công W
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const f = i / 80;
        const v = proc === 'isochoric' ? 1.0 : 1.0 + f * (vr - 1.0);
        let p = 1.0;
        if (proc === 'isobaric') p = 1.0;
        else if (proc === 'isothermal') p = 1.0 / v;
        else if (proc === 'adiabatic') p = Math.pow(1 / v, g);
        else p = 1.0 + 0.5 * f;
        pts.push([toX(v), toY(Math.min(2.5, p))]);
      }

      if (proc !== 'isochoric') {
        ctx.fillStyle = W >= 0 ? 'rgba(234, 88, 12, 0.28)' : 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath();
        ctx.moveTo(pts[0][0], padT + gh);
        pts.forEach((pt) => ctx.lineTo(pt[0], pt[1]));
        ctx.lineTo(pts[pts.length - 1][0], padT + gh);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
      ctx.stroke();

      readout.innerHTML = `W = ${W.toFixed(0)} J • ΔU = ${dU.toFixed(0)} J • Q = ${Q.toFixed(0)} J<br>Nguyên lý I: ΔU = Q − W luôn nghiệm đúng`;
    }

    procSel.addEventListener('change', draw);
    vIn.addEventListener('input', draw);
    util().attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.19 — 3D: Mặt trạng thái p–V–T 3D ==================== */
  function mountCh193D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c19Stage3D">
        <div class="viz-readout" id="c19Read3D">Mặt trạng thái p = nRT / V (3D)</div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Đường trắng là đường đẳng nhiệt T = const</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Đường đẳng nhiệt nổi bật T</span><span class="control-val" id="c19TVal">450 K</span></div>
          <input type="range" id="c19T" min="200" max="700" step="50" value="450">
        </div>
      </div>
    `;
    const stage = container.querySelector('#c19Stage3D');
    const tIn = container.querySelector('#c19T');
    const ctx3 = util().createThreeStage(stage, [5.6, 4.4, 5.8]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    const geo = new THREE.PlaneGeometry(4.4, 4.4, 34, 34);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const cols = [];
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const V = (pos.getX(i) + 2.8) / 1.4; // 0.43..3.57
      const T = (pos.getZ(i) + 2.8) / 1.4;
      const p = Math.min(3.2, (0.65 * T) / Math.max(0.45, V));
      pos.setY(i, p - 1.2);
      c.setHSL(0.08 + (1 - p / 3.2) * 0.5, 0.85, 0.52);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })));

    let isoLine = null;
    function updateIso() {
      if (isoLine) scene.remove(isoLine);
      const Tval = parseFloat(tIn.value);
      container.querySelector('#c19TVal').textContent = `${Tval} K`;
      const z = ((Tval - 200) / 500) * 4.0 - 2.0;
      const Tnorm = (z + 2.8) / 1.4;
      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const x = -2.2 + (i / 50) * 4.4;
        const V = (x + 2.8) / 1.4;
        const p = Math.min(3.2, (0.65 * Tnorm) / Math.max(0.45, V));
        pts.push(new THREE.Vector3(x, p - 1.15, z));
      }
      isoLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff }));
      scene.add(isoLine);
    }
    tIn.addEventListener('input', updateIso);
    updateIso();
  }

  /* ==================== CH.20 — 2D: Song song p–V & T–S (4 Chu trình) ==================== */
  function mountCh202D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c20Canvas"></canvas>
        <div class="viz-readout" id="c20Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c20Cycle">Chu trình nhiệt động</label>
          <select id="c20Cycle">
            <option value="carnot">Chu trình Carnot (2 đẳng nhiệt + 2 đoạn nhiệt)</option>
            <option value="otto">Chu trình Otto — Động cơ xăng (Bài 20.53)</option>
            <option value="stirling">Chu trình Stirling — Tái sinh nhiệt (Bài 20.49)</option>
            <option value="diesel">Chu trình Diesel (Bài 20.63)</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Tỷ số nhiệt độ T_H / T_C</span><span class="control-val" id="c20TRVal">2.50</span></div>
          <input type="range" id="c20TR" min="1.4" max="4.0" step="0.1" value="2.5">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Tỷ số nén r</span><span class="control-val" id="c20RVal">8.0</span></div>
          <input type="range" id="c20R" min="3" max="20" step="1" value="8">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c20Canvas');
    const readout = container.querySelector('#c20Readout');
    const cycSel = container.querySelector('#c20Cycle');
    const trIn = container.querySelector('#c20TR');
    const rIn = container.querySelector('#c20R');

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const cyc = cycSel.value;
      const tr = parseFloat(trIn.value);
      const r = parseFloat(rIn.value);
      const g = 1.4;
      container.querySelector('#c20TRVal').textContent = tr.toFixed(2);
      container.querySelector('#c20RVal').textContent = r.toFixed(1);

      let eff = 1 - 1 / tr;
      if (cyc === 'otto') eff = 1 - Math.pow(r, 1 - g);
      else if (cyc === 'diesel') {
        const rc = 1.8;
        eff = 1 - (1 / (g * Math.pow(r, g - 1))) * ((Math.pow(rc, g) - 1) / (rc - 1));
      }

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      // Hai khung vẽ song song: Trái = p-V, Phải = T-S
      const midX = w / 2;
      const drawPanel = (ox, pw, title, xLbl, yLbl, poly, color) => {
        const x0 = ox + 36, y0 = 64, gw = pw - 52, gh = h - 108;
        ctx.strokeStyle = '#64748B';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + gh); ctx.lineTo(x0 + gw, y0 + gh); ctx.stroke();

        ctx.fillStyle = 'rgba(220, 38, 38, 0.24)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        poly.forEach(([px, py], i) => {
          const sx = x0 + px * gw;
          const sy = y0 + gh - py * gh;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
        ctx.fillText(title, x0 + 8, y0 + 14);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText(yLbl, x0 - 24, y0 + 10);
        ctx.fillText(xLbl, x0 + gw - 16, y0 + gh + 20);
      };

      const pvCarnot = [[0.18, 0.85], [0.46, 0.56], [0.85, 0.16], [0.42, 0.28]];
      const tsCarnot = [[0.22, 0.82], [0.78, 0.82], [0.78, 0.82 / tr], [0.22, 0.82 / tr]];
      const pvOtto = [[0.22, 0.45], [0.22, 0.88], [0.82, 0.34], [0.82, 0.15]];
      const tsOtto = [[0.25, 0.22], [0.25, 0.45], [0.78, 0.86], [0.78, 0.42]];
      const pvStir = [[0.22, 0.42], [0.22, 0.85], [0.80, 0.46], [0.80, 0.18]];
      const tsStir = [[0.18, 0.25], [0.38, 0.82], [0.82, 0.82], [0.62, 0.25]];
      const pvDies = [[0.20, 0.84], [0.44, 0.84], [0.84, 0.32], [0.84, 0.15]];
      const tsDies = [[0.24, 0.22], [0.24, 0.52], [0.78, 0.86], [0.78, 0.40]];

      const map = { carnot: [pvCarnot, tsCarnot], otto: [pvOtto, tsOtto], stirling: [pvStir, tsStir], diesel: [pvDies, tsDies] };
      const [pv, ts] = map[cyc];
      drawPanel(0, midX, 'Giản đồ p–V (W = ∮p dV)', 'V', 'p', pv, '#F87171');
      drawPanel(midX, midX, 'Giản đồ T–S (Q = ∫T dS)', 'S', 'T', ts, '#38BDF8');

      readout.innerHTML = `Hiệu suất nhiệt η = ${(eff * 100).toFixed(1)}% • Carnot giới hạn: ${((1 - 1 / tr) * 100).toFixed(1)}%`;
    }

    [cycSel, trIn, rIn].forEach((el) => el.addEventListener('input', draw));
    util().attachSafeResize(canvas.parentElement, draw);
  }

  if (global.VLDC2Viz) {
    global.VLDC2Viz.register('ch18-2d', mountCh182D);
    global.VLDC2Viz.register('ch18-3d', mountCh183D);
    global.VLDC2Viz.register('ch19-2d', mountCh192D);
    global.VLDC2Viz.register('ch19-3d', mountCh193D);
    global.VLDC2Viz.register('ch20-2d', mountCh202D);
  }
})(window);
