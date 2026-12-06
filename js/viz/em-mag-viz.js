/* ==========================================================================
   Visualizations 2D & 3D — Chapters 27, 28, 29, 30, 31-32 (Từ trường & Sóng ĐT)
   ========================================================================== */
(function (global) {
  function util() { return global.VLDC2VizUtil; }

  /* ==================== CH.27 — 2D: Quỹ đạo Cyclotron ==================== */
  function mountCh272D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c27Canvas"></canvas>
        <div class="viz-readout" id="c27Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Cảm ứng từ B</span><span class="control-val" id="c27BVal">0.85 T</span></div>
          <input type="range" id="c27B" min="0.3" max="1.6" step="0.05" value="0.85">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Bán kính cực R_max</span><span class="control-val" id="c27RVal">0.40 m</span></div>
          <input type="range" id="c27R" min="0.2" max="0.6" step="0.05" value="0.40">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c27Canvas');
    const readout = container.querySelector('#c27Readout');
    const bIn = container.querySelector('#c27B');
    const rIn = container.querySelector('#c27R');

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const B = parseFloat(bIn.value);
      const R = parseFloat(rIn.value);
      container.querySelector('#c27BVal').textContent = `${B.toFixed(2)} T`;
      container.querySelector('#c27RVal').textContent = `${R.toFixed(2)} m`;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2, cy = h / 2 + 12;
      const maxPx = Math.min(w, h) * 0.38;
      const rPx = (R / 0.6) * maxPx;

      // Hai hộp chữ D (Dees)
      ctx.fillStyle = 'rgba(124, 58, 237, 0.16)';
      ctx.strokeStyle = '#A78BFA';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx - 5, cy, rPx, Math.PI / 2, (3 * Math.PI) / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 5, cy, rPx, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.stroke();

      // Đường xoắn ốc tăng tốc
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const turns = 7;
      for (let i = 0; i <= 260; i++) {
        const t = (i / 260) * turns * Math.PI * 2;
        const rad = (i / 260) * rPx * 0.96;
        const x = cx + rad * Math.cos(t);
        const y = cy + rad * Math.sin(t);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const Kmev = ((1.602e-19 ** 2) * B * B * R * R) / (2 * 1.673e-27 * 1.602e-13);
      const Tns = (2 * Math.PI * 1.673e-27 / (1.602e-19 * B)) * 1e9;
      readout.innerHTML = `Cyclotron Proton (Bài 27.57):<br>K_max = ${Kmev.toFixed(2)} MeV • Chu kỳ T = ${Tns.toFixed(1)} ns`;
    }

    bIn.addEventListener('input', draw);
    rIn.addEventListener('input', draw);
    util().attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.27 — 3D: Quỹ đạo xoắn ốc 3D (Bài 27.61) ==================== */
  function mountCh273D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c27Stage3D">
        <div class="viz-readout" id="c27Read3D"></div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Hạt quay tròn quanh trục B đồng thời trôi dọc B</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Cảm ứng từ B</span><span class="control-val" id="c27B3Val">1.0 T</span></div>
          <input type="range" id="c27B3" min="0.4" max="2.2" step="0.1" value="1.0">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Góc phóng θ so với B</span><span class="control-val" id="c27AngVal">60°</span></div>
          <input type="range" id="c27Ang" min="15" max="90" step="5" value="60">
        </div>
      </div>
    `;
    const stage = container.querySelector('#c27Stage3D');
    const readout = container.querySelector('#c27Read3D');
    const bIn = container.querySelector('#c27B3');
    const angIn = container.querySelector('#c27Ang');
    const ctx3 = util().createThreeStage(stage, [5.4, 3.6, 5.8]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -2.6, 0), 5.4, 0x38bdf8, 0.35, 0.2));
    const grp = new THREE.Group();
    scene.add(grp);

    function rebuild() {
      while (grp.children.length) grp.remove(grp.children[0]);
      const B = parseFloat(bIn.value);
      const ang = (parseFloat(angIn.value) * Math.PI) / 180;
      container.querySelector('#c27B3Val').textContent = `${B.toFixed(1)} T`;
      container.querySelector('#c27AngVal').textContent = `${Math.round(ang * 180 / Math.PI)}°`;

      const R = (1.4 * Math.sin(ang)) / B;
      const pitch = 2.6 * Math.cos(ang) / B;
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const t = (i / 240) * Math.PI * 6;
        pts.push(new THREE.Vector3(R * Math.cos(t), -2.2 + (i / 240) * Math.min(4.4, 3 * pitch + 0.01), R * Math.sin(t)));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xfacc15 })
      );
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d }));
      dot.position.copy(pts[pts.length - 1]);
      grp.add(line, dot);
      readout.innerHTML = `Quỹ đạo xoắn ốc 3D: R = mv⊥/(|q|B) = ${R.toFixed(2)} đv<br>Bước xoắn h = v∥·T = ${pitch.toFixed(2)} đv`;
    }

    bIn.addEventListener('input', rebuild);
    angIn.addEventListener('input', rebuild);
    rebuild();
  }

  /* ==================== CH.28 — 2D: Đồ thị B(r) Định luật Ampère ==================== */
  function mountCh282D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c28Canvas"></canvas>
        <div class="viz-readout" id="c28Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c28Prof">Phân bố mật độ dòng J(r)</label>
          <select id="c28Prof">
            <option value="uniform">Dây trụ đặc dòng đều (J = const)</option>
            <option value="linear">Mật độ tuyến tính J = αr (Bài 28.69)</option>
            <option value="parabolic">Mật độ parabol J ∝ 1−(r/R)² (Bài 28.75)</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Vị trí khảo sát r / R</span><span class="control-val" id="c28RVal">0.80 R</span></div>
          <input type="range" id="c28R" min="0.05" max="2.5" step="0.05" value="0.8">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c28Canvas');
    const readout = container.querySelector('#c28Readout');
    const profSel = container.querySelector('#c28Prof');
    const rIn = container.querySelector('#c28R');

    function evalB(prof, u) {
      if (u >= 1) return 1 / u;
      if (prof === 'uniform') return u;
      if (prof === 'linear') return u * u;
      return 2 * u - u * u * u; // parabolic: B/B(R) = 2u - u^3
    }

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const prof = profSel.value;
      const r = parseFloat(rIn.value);
      container.querySelector('#c28RVal').textContent = `${r.toFixed(2)} R`;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 54, padR = 24, padT = 56, padB = 44;
      const gw = w - padL - padR, gh = h - padT - padB;
      const toX = (u) => padL + (u / 2.5) * gw;
      const toY = (b) => padT + gh - (b / 1.35) * gh;

      ctx.fillStyle = 'rgba(147, 51, 234, 0.16)';
      ctx.fillRect(toX(0), padT, toX(1) - toX(0), gh);

      ctx.strokeStyle = '#64748B';
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(padL + gw, padT + gh); ctx.stroke();

      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const u = (i / 200) * 2.5;
        const b = evalB(prof, Math.max(0.01, u));
        if (i === 0) ctx.moveTo(toX(u), toY(b)); else ctx.lineTo(toX(u), toY(b));
      }
      ctx.stroke();

      const curB = evalB(prof, r);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(toX(r), toY(curB), 6, 0, Math.PI * 2); ctx.fill();

      readout.innerHTML = `Định luật Ampère: r = ${r.toFixed(2)} R<br>B(r) / B(R) = ${curB.toFixed(3)}`;
    }

    profSel.addEventListener('change', draw);
    rIn.addEventListener('input', draw);
    util().attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.28 — 3D: Đường sức ống Solenoid 3D ==================== */
  function mountCh283D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c28Stage3D">
        <div class="viz-readout" id="c28Read3D">Ống dây Solenoid 3D • B = μ₀nI</div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Đường sức đều bên trong lõi ống</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Số vòng dây N</span><span class="control-val" id="c28NVal">12 vòng</span></div>
          <input type="range" id="c28N" min="6" max="20" step="2" value="12">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Dòng điện I</span><span class="control-val" id="c28IVal">5.0 A</span></div>
          <input type="range" id="c28I" min="1" max="10" step="1" value="5">
        </div>
      </div>
    `;
    const stage = container.querySelector('#c28Stage3D');
    const readout = container.querySelector('#c28Read3D');
    const nIn = container.querySelector('#c28N');
    const iIn = container.querySelector('#c28I');
    const ctx3 = util().createThreeStage(stage, [4.8, 3.2, 5.6]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    const grp = new THREE.Group();
    scene.add(grp);

    function rebuild() {
      while (grp.children.length) grp.remove(grp.children[0]);
      const N = parseInt(nIn.value, 10);
      const I = parseFloat(iIn.value);
      container.querySelector('#c28NVal').textContent = `${N} vòng`;
      container.querySelector('#c28IVal').textContent = `${I.toFixed(1)} A`;

      // Vẽ cuộn dây xoắn ốc
      const pts = [];
      for (let k = 0; k <= N * 24; k++) {
        const t = k / (N * 24);
        const ang = t * N * Math.PI * 2;
        pts.push(new THREE.Vector3(-2.6 + t * 5.2, 1.05 * Math.cos(ang), 1.05 * Math.sin(ang)));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const coil = new THREE.Mesh(
        new THREE.TubeGeometry(curve, N * 16, 0.055, 8, false),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 })
      );
      grp.add(coil);

      // Mũi tên từ trường đều bên trong lõi
      const offsets = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]];
      offsets.forEach(([oy, oz]) => {
        grp.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.4, oy, oz), 4.8, 0x38bdf8, 0.42, 0.2));
      });
      const B = 4 * Math.PI * 1e-7 * (N / 0.1) * I * 1e3; // mT (giả sử dài 10 cm)
      readout.innerHTML = `Solenoid dài 10 cm, N = ${N} vòng, I = ${I.toFixed(1)} A<br>B_lõi = μ₀nI = ${B.toFixed(2)} mT`;
    }

    nIn.addEventListener('input', rebuild);
    iIn.addEventListener('input', rebuild);
    rebuild();
  }

  /* ==================== CH.29 — 2D: Thanh trượt vận tốc giới hạn (Bài 29.55) ==================== */
  function mountCh292D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c29Canvas"></canvas>
        <div class="viz-readout" id="c29Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Ngoại lực kéo F</span><span class="control-val" id="c29FVal">2.0 N</span></div>
          <input type="range" id="c29F" min="0.5" max="5.0" step="0.5" value="2.0">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Cảm ứng từ B</span><span class="control-val" id="c29BVal">0.8 T</span></div>
          <input type="range" id="c29B" min="0.3" max="1.6" step="0.1" value="0.8">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Điện trở R</span><span class="control-val" id="c29RVal">2.0 Ω</span></div>
          <input type="range" id="c29R" min="0.5" max="5.0" step="0.5" value="2.0">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c29Canvas');
    const readout = container.querySelector('#c29Readout');
    const fIn = container.querySelector('#c29F');
    const bIn = container.querySelector('#c29B');
    const rIn = container.querySelector('#c29R');

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const F = parseFloat(fIn.value);
      const B = parseFloat(bIn.value);
      const R = parseFloat(rIn.value);
      const L = 1.0, m = 0.5;
      container.querySelector('#c29FVal').textContent = `${F.toFixed(1)} N`;
      container.querySelector('#c29BVal').textContent = `${B.toFixed(1)} T`;
      container.querySelector('#c29RVal').textContent = `${R.toFixed(1)} Ω`;

      const vt = (F * R) / (B * B * L * L);
      const tau = (m * R) / (B * B * L * L);

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 56, padR = 24, padT = 56, padB = 44;
      const gw = w - padL - padR, gh = h - padT - padB;
      const maxT = Math.max(4, tau * 4.5);
      const maxV = Math.max(10, vt * 1.25);
      const toX = (t) => padL + (t / maxT) * gw;
      const toY = (v) => padT + gh - (v / maxV) * gh;

      ctx.strokeStyle = '#64748B';
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(padL + gw, padT + gh); ctx.stroke();

      // Tiệm cận v_t
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(padL, toY(vt)); ctx.lineTo(padL + gw, toY(vt)); ctx.stroke();
      ctx.setLineDash([]);

      // Đường cong v(t)
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const t = (i / 160) * maxT;
        const v = vt * (1 - Math.exp(-t / tau));
        if (i === 0) ctx.moveTo(toX(t), toY(v)); else ctx.lineTo(toX(t), toY(v));
      }
      ctx.stroke();

      readout.innerHTML = `Vận tốc giới hạn v_t = FR/(B²L²) = ${vt.toFixed(2)} m/s<br>Hằng số thời gian τ = mR/(B²L²) = ${tau.toFixed(2)} s`;
    }

    [fIn, bIn, rIn].forEach((el) => el.addEventListener('input', draw));
    util().attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.29 — 3D: Khung dây quay trong từ trường ==================== */
  function mountCh293D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c29Stage3D">
        <div class="viz-readout" id="c29Read3D"></div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Thanh trượt xoay góc θ của khung dây</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Góc quay θ</span><span class="control-val" id="c29AngVal">45°</span></div>
          <input type="range" id="c29Ang" min="0" max="360" step="5" value="45">
        </div>
        <label class="control-check"><input type="checkbox" id="c29Auto" checked><span>Quay liên tục (ω = const)</span></label>
      </div>
    `;
    const stage = container.querySelector('#c29Stage3D');
    const readout = container.querySelector('#c29Read3D');
    const angIn = container.querySelector('#c29Ang');
    const autoCb = container.querySelector('#c29Auto');
    const ctx3 = util().createThreeStage(stage, [4.8, 3.2, 5.4]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    // Đường sức B dọc +X
    for (let y = -1.2; y <= 1.2; y += 0.8) {
      scene.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.6, y, 0), 5.2, 0x38bdf8, 0.35, 0.16));
    }

    const pivot = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.07, 12, 4),
      new THREE.MeshStandardMaterial({ color: 0xe879f9, metalness: 0.4, roughness: 0.3 })
    );
    frame.rotation.z = Math.PI / 4;
    const normArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0), 1.6, 0xfacc15, 0.3, 0.16);
    pivot.add(frame, normArrow);
    scene.add(pivot);

    let deg = 45;
    function syncAngle() {
      const rad = (deg * Math.PI) / 180;
      pivot.rotation.y = rad;
      container.querySelector('#c29AngVal').textContent = `${Math.round(deg % 360)}°`;
      const phi = Math.cos(rad);
      const emf = Math.sin(rad);
      readout.innerHTML = `Φ_B / Φ_max = cos θ = ${phi.toFixed(2)}<br>ε / ε_max = sin θ = ${emf.toFixed(2)}`;
    }

    angIn.addEventListener('input', () => {
      autoCb.checked = false;
      deg = parseFloat(angIn.value);
      syncAngle();
    });

    (function spin() {
      global.requestAnimationFrame(spin);
      if (autoCb.checked) {
        deg = (deg + 0.9) % 360;
        angIn.value = String(Math.round(deg));
        syncAngle();
      }
    })();
    syncAngle();
  }

  /* ==================== CH.30 — 2D: Mạch R–L quá độ ==================== */
  function mountCh302D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c30Canvas"></canvas>
        <div class="viz-readout" id="c30Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Độ tự cảm L</span><span class="control-val" id="c30LVal">0.40 H</span></div>
          <input type="range" id="c30L" min="0.1" max="1.2" step="0.05" value="0.4">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Điện trở R</span><span class="control-val" id="c30RVal">20 Ω</span></div>
          <input type="range" id="c30R" min="5" max="60" step="5" value="20">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Nguồn ε</span><span class="control-val" id="c30EVal">24 V</span></div>
          <input type="range" id="c30E" min="6" max="60" step="6" value="24">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c30Canvas');
    const readout = container.querySelector('#c30Readout');
    const lIn = container.querySelector('#c30L');
    const rIn = container.querySelector('#c30R');
    const eIn = container.querySelector('#c30E');

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const L = parseFloat(lIn.value), R = parseFloat(rIn.value), E = parseFloat(eIn.value);
      container.querySelector('#c30LVal').textContent = `${L.toFixed(2)} H`;
      container.querySelector('#c30RVal').textContent = `${R} Ω`;
      container.querySelector('#c30EVal').textContent = `${E} V`;

      const tau = L / R;
      const imax = E / R;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 52, padR = 24, padT = 56, padB = 44;
      const gw = w - padL - padR, gh = h - padT - padB;
      const maxT = 0.12;
      const toX = (t) => padL + (t / maxT) * gw;
      const toY = (frac) => padT + gh - frac * gh;

      ctx.strokeStyle = '#64748B';
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(padL + gw, padT + gh); ctx.stroke();

      // Đường tăng dòng i(t)/Imax (xanh) & giảm dòng xả (vàng)
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * maxT;
        const f = 1 - Math.exp(-t / tau);
        if (i === 0) ctx.moveTo(toX(t), toY(f)); else ctx.lineTo(toX(t), toY(f));
      }
      ctx.stroke();

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * maxT;
        const f = Math.exp(-t / tau);
        if (i === 0) ctx.moveTo(toX(t), toY(f)); else ctx.lineTo(toX(t), toY(f));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      readout.innerHTML = `τ = L/R = ${(tau * 1000).toFixed(1)} ms • I_max = ${imax.toFixed(2)} A<br>Xanh: Đóng khóa i(t) • Vàng: Ngắt xả V_L(t)/ε`;
    }

    [lIn, rIn, eIn].forEach((el) => el.addEventListener('input', draw));
    util().attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.30 — 3D: Cáp đồng trục năng lượng từ trường (Bài 30.51) ==================== */
  function mountCh303D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c30Stage3D">
        <div class="viz-readout" id="c30Read3D"></div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Vỏ trụ vàng là lớp tích phân r → r + dr</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Tỷ số bán kính b / a</span><span class="control-val" id="c30BAVal">3.0</span></div>
          <input type="range" id="c30BA" min="1.5" max="5.0" step="0.25" value="3.0">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Vị trí vỏ tích phân r</span><span class="control-val" id="c30ShellVal">50%</span></div>
          <input type="range" id="c30Shell" min="10" max="90" step="5" value="50">
        </div>
      </div>
    `;
    const stage = container.querySelector('#c30Stage3D');
    const readout = container.querySelector('#c30Read3D');
    const baIn = container.querySelector('#c30BA');
    const shIn = container.querySelector('#c30Shell');
    const ctx3 = util().createThreeStage(stage, [4.4, 3.0, 4.8]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;
    const grp = new THREE.Group();
    scene.add(grp);

    function rebuild() {
      while (grp.children.length) grp.remove(grp.children[0]);
      const ratio = parseFloat(baIn.value);
      const frac = parseFloat(shIn.value) / 100;
      const a = 0.45, b = a * ratio, r = a + frac * (b - a);
      container.querySelector('#c30BAVal').textContent = ratio.toFixed(2);
      container.querySelector('#c30ShellVal').textContent = `${Math.round(frac * 100)}%`;

      grp.add(
        new THREE.Mesh(new THREE.CylinderGeometry(a, a, 3.6, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5 })),
        new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.4, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x34d399, transparent: true, opacity: 0.45, side: THREE.DoubleSide })),
        new THREE.Mesh(new THREE.CylinderGeometry(b, b, 3.6, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.45 }))
      );
      const LperM = (2e-7 * Math.log(ratio)) * 1e6; // uH/m
      readout.innerHTML = `Cáp đồng trục b/a = ${ratio.toFixed(2)}<br>L / l = (μ₀/2π) ln(b/a) = ${LperM.toFixed(3)} μH/m`;
    }

    baIn.addEventListener('input', rebuild);
    shIn.addEventListener('input', rebuild);
    rebuild();
  }

  /* ==================== CH.31-32 — 2D: Mạch RLC & Bộ lọc thông cao ==================== */
  function mountCh312D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c31Canvas"></canvas>
        <div class="viz-readout" id="c31Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Tỷ số tần số ω / ω₀</span><span class="control-val" id="c31WVal">1.00</span></div>
          <input type="range" id="c31W" min="0.2" max="2.5" step="0.05" value="1.0">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Điện trở R (Ω)</span><span class="control-val" id="c31RVal">80 Ω</span></div>
          <input type="range" id="c31R" min="20" max="200" step="10" value="80">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c31Canvas');
    const readout = container.querySelector('#c31Readout');
    const wIn = container.querySelector('#c31W');
    const rIn = container.querySelector('#c31R');

    function draw() {
      const { ctx, w, h } = util().setup2DCanvas(canvas);
      const wr = parseFloat(wIn.value);
      const R = parseFloat(rIn.value);
      container.querySelector('#c31WVal').textContent = wr.toFixed(2);
      container.querySelector('#c31RVal').textContent = `${R} Ω`;

      const X0 = 200; // X_L = X_C = 200 ohm at resonance
      const XL = X0 * wr, XC = X0 / wr;
      const Z = Math.sqrt(R * R + (XL - XC) ** 2);
      const phi = (Math.atan2(XL - XC, R) * 180) / Math.PI;
      const hpRatio = Math.sqrt(R * R + XL * XL) / Z;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 52, padR = 24, padT = 56, padB = 44;
      const gw = w - padL - padR, gh = h - padT - padB;
      const toX = (u) => padL + ((u - 0.2) / 2.3) * gw;
      const toY = (v) => padT + gh - v * gh;

      ctx.strokeStyle = '#64748B';
      ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(padL + gw, padT + gh); ctx.stroke();

      // Đường cong cộng hưởng dòng I/I_max
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const u = 0.2 + (i / 160) * 2.3;
        const zi = Math.sqrt(R * R + (X0 * u - X0 / u) ** 2);
        const y = R / zi;
        if (i === 0) ctx.moveTo(toX(u), toY(y)); else ctx.lineTo(toX(u), toY(y));
      }
      ctx.stroke();

      // Điểm hiện tại
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(toX(wr), toY(R / Z), 6.5, 0, Math.PI * 2); ctx.fill();

      readout.innerHTML = `Z = ${Z.toFixed(1)} Ω • φ = ${phi.toFixed(1)}° (${phi > 0.5 ? 'Cảm kháng' : phi < -0.5 ? 'Dung kháng' : 'Cộng hưởng!'})<br>Lọc thông cao V_out/V_s = ${hpRatio.toFixed(2)}`;
    }

    wIn.addEventListener('input', draw);
    rIn.addEventListener('input', draw);
    util().attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.31-32 — 3D: Sóng Điện từ phẳng 3D ==================== */
  function mountCh313D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c31Stage3D">
        <div class="viz-readout" id="c31Read3D">Đỏ: E(x,t) dọc Oy • Xanh: B(x,t) dọc Oz • Truyền dọc +Ox</div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Quan sát E ⊥ B ⊥ S dao động cùng pha</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Bước sóng λ</span><span class="control-val" id="c31LVal">3.0 đv</span></div>
          <input type="range" id="c31L" min="1.6" max="5.0" step="0.2" value="3.0">
        </div>
        <label class="control-check"><input type="checkbox" id="c31Play" checked><span>Chạy hoạt ảnh truyền sóng</span></label>
      </div>
    `;
    const stage = container.querySelector('#c31Stage3D');
    const lIn = container.querySelector('#c31L');
    const playCb = container.querySelector('#c31Play');
    const ctx3 = util().createThreeStage(stage, [5.4, 3.4, 6.4]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    scene.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-4.2, 0, 0), 8.6, 0x94a3b8, 0.35, 0.16));

    const N = 48;
    const eGeo = new THREE.BufferGeometry();
    const bGeo = new THREE.BufferGeometry();
    const ePos = new Float32Array((N + 1) * 3);
    const bPos = new Float32Array((N + 1) * 3);
    eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    scene.add(
      new THREE.Line(eGeo, new THREE.LineBasicMaterial({ color: 0xf43f5e })),
      new THREE.Line(bGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }))
    );

    const eBarsGeo = new THREE.BufferGeometry();
    const bBarsGeo = new THREE.BufferGeometry();
    const eBars = new Float32Array((N + 1) * 6);
    const bBars = new Float32Array((N + 1) * 6);
    eBarsGeo.setAttribute('position', new THREE.BufferAttribute(eBars, 3));
    bBarsGeo.setAttribute('position', new THREE.BufferAttribute(bBars, 3));
    scene.add(
      new THREE.LineSegments(eBarsGeo, new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.55 })),
      new THREE.LineSegments(bBarsGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }))
    );

    let phase = 0;
    function tick() {
      global.requestAnimationFrame(tick);
      const lam = parseFloat(lIn.value);
      container.querySelector('#c31LVal').textContent = `${lam.toFixed(1)} đv`;
      if (playCb.checked) phase += 0.055;

      const k = (2 * Math.PI) / lam;
      for (let i = 0; i <= N; i++) {
        const x = -4.0 + (i / N) * 8.0;
        const val = 1.45 * Math.sin(k * x - phase);
        ePos[i * 3] = x; ePos[i * 3 + 1] = val; ePos[i * 3 + 2] = 0;
        bPos[i * 3] = x; bPos[i * 3 + 1] = 0; bPos[i * 3 + 2] = val;
        eBars[i * 6] = x; eBars[i * 6 + 1] = 0; eBars[i * 6 + 2] = 0;
        eBars[i * 6 + 3] = x; eBars[i * 6 + 4] = val; eBars[i * 6 + 5] = 0;
        bBars[i * 6] = x; bBars[i * 6 + 1] = 0; bBars[i * 6 + 2] = 0;
        bBars[i * 6 + 3] = x; bBars[i * 6 + 4] = 0; bBars[i * 6 + 5] = val;
      }
      eGeo.attributes.position.needsUpdate = true;
      bGeo.attributes.position.needsUpdate = true;
      eBarsGeo.attributes.position.needsUpdate = true;
      bBarsGeo.attributes.position.needsUpdate = true;
    }
    tick();
  }

  if (global.VLDC2Viz) {
    global.VLDC2Viz.register('ch27-2d', mountCh272D);
    global.VLDC2Viz.register('ch27-3d', mountCh273D);
    global.VLDC2Viz.register('ch28-2d', mountCh282D);
    global.VLDC2Viz.register('ch28-3d', mountCh283D);
    global.VLDC2Viz.register('ch29-2d', mountCh292D);
    global.VLDC2Viz.register('ch29-3d', mountCh293D);
    global.VLDC2Viz.register('ch30-2d', mountCh302D);
    global.VLDC2Viz.register('ch30-3d', mountCh303D);
    global.VLDC2Viz.register('ch31-2d', mountCh312D);
    global.VLDC2Viz.register('ch31-3d', mountCh313D);
  }
})(window);
