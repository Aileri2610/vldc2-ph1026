/* ==========================================================================
   Visualizations 2D & 3D — Chapters 22, 23, 24, 25 (Điện tĩnh & Dòng điện)
   ========================================================================== */
(function (global) {
  function attachSafeResize(target, fn) {
    fn();
    if (typeof ResizeObserver !== 'undefined') {
      let raf = 0;
      new ResizeObserver(() => {
        if (raf) global.cancelAnimationFrame(raf);
        raf = global.requestAnimationFrame(fn);
      }).observe(target);
    } else {
      global.addEventListener('resize', fn);
    }
  }

  function setup2DCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function createThreeStage(stage, camPos) {
    const THREE = global.THREE;
    if (!THREE) return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch (_) {
      stage.innerHTML = '<div class="viz-note-box" style="margin:1rem;color:#E2E8F0;background:transparent;">Không hỗ trợ WebGL trên trình duyệt này.</div>';
      return null;
    }
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x070d19, 1);
    stage.insertBefore(renderer.domElement, stage.firstChild);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1.4, 0.1, 100);
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.5;
    controls.maxDistance = 18;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dl = new THREE.DirectionalLight(0xffffff, 0.85);
    dl.position.set(6, 9, 7);
    scene.add(dl);

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    attachSafeResize(stage, resize);

    let alive = true;
    (function loop() {
      if (!alive) return;
      global.requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, camera);
    })();

    return { THREE, scene, camera, controls, renderer, stop: () => { alive = false; } };
  }

  /* ==================== CH.22 — 2D: Đồ thị E(r) Gauss ==================== */
  function mountCh222D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c22Canvas"></canvas>
        <div class="viz-readout" id="c22Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c22Type">Phân bố đối xứng</label>
          <select id="c22Type">
            <option value="solid">Quả cầu cách điện đặc đều (R)</option>
            <option value="shell">Vỏ cầu dẫn mỏng (E = 0 trong vỏ)</option>
            <option value="coax">Cáp đồng trục (a, b • Bài 22.45)</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Bán kính khảo sát r</span><span class="control-val" id="c22RVal">1.50 R</span></div>
          <input type="range" id="c22R" min="0.1" max="3.0" step="0.05" value="1.5">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Điện tích Q</span><span class="control-val" id="c22QVal">+4.0 nC</span></div>
          <input type="range" id="c22Q" min="1" max="8" step="0.5" value="4">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c22Canvas');
    const readout = container.querySelector('#c22Readout');
    const typeSel = container.querySelector('#c22Type');
    const rIn = container.querySelector('#c22R');
    const qIn = container.querySelector('#c22Q');
    const rVal = container.querySelector('#c22RVal');
    const qVal = container.querySelector('#c22QVal');

    function evalE(type, r, Q) {
      if (type === 'solid') return r < 1 ? Q * r : Q / (r * r);
      if (type === 'shell') return r < 1 ? 0 : Q / (r * r);
      // coax: a=0.8, b=1.8, c=2.2
      if (r < 0.8) return 0;
      if (r < 1.8) return Q / r;
      if (r < 2.2) return 0;
      return Q / r;
    }

    function draw() {
      const { ctx, w, h } = setup2DCanvas(canvas);
      const type = typeSel.value;
      const r = parseFloat(rIn.value);
      const Q = parseFloat(qIn.value);
      rVal.textContent = `${r.toFixed(2)} R`;
      qVal.textContent = `+${Q.toFixed(1)} nC`;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 56, padR = 24, padT = 56, padB = 46;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const maxR = 3.0;
      const maxE = Q * 1.45;
      const toX = (rv) => padL + (rv / maxR) * gw;
      const toY = (ev) => padT + gh - (ev / maxE) * gh;

      // Vùng vật dẫn/điện môi
      ctx.fillStyle = 'rgba(2, 132, 199, 0.14)';
      if (type === 'coax') {
        ctx.fillRect(toX(0), padT, toX(0.8) - toX(0), gh);
        ctx.fillRect(toX(1.8), padT, toX(2.2) - toX(1.8), gh);
      } else {
        ctx.fillRect(toX(0), padT, toX(1.0) - toX(0), gh);
      }

      // Trục tọa độ
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + gh);
      ctx.lineTo(padL + gw, padT + gh);
      ctx.stroke();

      // Đường cong E(r)
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 1; i <= 240; i++) {
        const rv = (i / 240) * maxR;
        const ev = evalE(type, rv, Q);
        const x = toX(rv);
        const y = Math.max(padT, toY(ev));
        if (i === 1) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Điểm khảo sát hiện tại
      const curE = evalE(type, r, Q);
      const px = toX(r);
      const py = Math.max(padT, toY(curE));
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, padT + gh);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText('E(r)', padL - 40, padT + 10);
      ctx.fillText('r / R', padL + gw - 36, padT + gh + 30);
      ctx.fillText('R', toX(1) - 4, padT + gh + 18);
      ctx.fillText('2R', toX(2) - 8, padT + gh + 18);

      const qEnc = type === 'solid' ? (r < 1 ? Q * r * r * r : Q) : (type === 'shell' ? (r < 1 ? 0 : Q) : (r < 0.8 ? 0 : Q));
      readout.innerHTML = `r = ${r.toFixed(2)} R • Q_enc = ${qEnc.toFixed(2)} nC<br>E(r) = ${(curE * 8.99).toFixed(1)} N/C (tương đối)`;
    }

    typeSel.addEventListener('change', draw);
    rIn.addEventListener('input', draw);
    qIn.addEventListener('input', draw);
    attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.22 — 3D: Mặt Gauss 3D ==================== */
  function mountCh223D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c22Stage3D">
        <div class="viz-readout" id="c22Read3D">Mặt cầu Gauss 3D</div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Cuộn để phóng to/thu nhỏ</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c22Mode3D">Hình học đối xứng</label>
          <select id="c22Mode3D">
            <option value="sphere">Quả cầu tích điện đặc &amp; Mặt cầu Gauss</option>
            <option value="cylinder">Dây trụ tích điện &amp; Mặt trụ Gauss</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Bán kính mặt Gauss r</span><span class="control-val" id="c22R3Val">2.0 m</span></div>
          <input type="range" id="c22R3" min="0.6" max="3.0" step="0.1" value="2.0">
        </div>
        <div class="viz-actions">
          <button type="button" class="btn btn-sm" id="c22Reset3">Đặt lại góc nhìn</button>
        </div>
      </div>
    `;
    const stage = container.querySelector('#c22Stage3D');
    const readout = container.querySelector('#c22Read3D');
    const modeSel = container.querySelector('#c22Mode3D');
    const rIn = container.querySelector('#c22R3');
    const rVal = container.querySelector('#c22R3Val');
    const ctx3 = createThreeStage(stage, [4.6, 3.4, 5.2]);
    if (!ctx3) return;
    const { THREE, scene, camera, controls } = ctx3;

    const grp = new THREE.Group();
    scene.add(grp);

    function rebuild() {
      while (grp.children.length) grp.remove(grp.children[0]);
      const mode = modeSel.value;
      const r = parseFloat(rIn.value);
      const R = 1.4;
      rVal.textContent = `${r.toFixed(1)} m`;

      if (mode === 'sphere') {
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(R, 28, 28),
          new THREE.MeshStandardMaterial({ color: 0xef4444, transparent: true, opacity: 0.45 })
        );
        const gauss = new THREE.Mesh(
          new THREE.SphereGeometry(r, 24, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.55 })
        );
        grp.add(core, gauss);
        // Mũi tên pháp tuyến E trên mặt Gauss
        const dirs = [
          [1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],
          [0.7,0.7,0],[-0.7,0.7,0],[0.7,-0.7,0],[0,0.7,0.7],[0,0.7,-0.7]
        ];
        const eLen = r < R ? 0.35 + (r / R) * 0.65 : Math.max(0.3, 1.0 / (r / R));
        dirs.forEach((d) => {
          const v = new THREE.Vector3(d[0], d[1], d[2]).normalize();
          grp.add(new THREE.ArrowHelper(v, v.clone().multiplyScalar(r), eLen, 0xfacc15, 0.25, 0.14));
        });
        const frac = r < R ? Math.pow(r / R, 3) : 1;
        readout.innerHTML = `Cầu bán kính R = ${R.toFixed(1)} m • Mặt Gauss r = ${r.toFixed(1)} m<br>Q_enc / Q = ${(frac * 100).toFixed(0)}% • Φ_E = Q_enc / ε₀`;
      } else {
        const wire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 5.2, 20),
          new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d })
        );
        const gauss = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, 3.6, 24, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.55 })
        );
        grp.add(wire, gauss);
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          const v = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
          grp.add(new THREE.ArrowHelper(v, v.clone().multiplyScalar(r), Math.max(0.35, 1.2 / r), 0xfacc15, 0.22, 0.13));
        }
        readout.innerHTML = `Mặt trụ Gauss bán kính r = ${r.toFixed(1)} m<br>E = λ / (2πε₀r) — Thông lượng không đổi theo r`;
      }
    }

    modeSel.addEventListener('change', rebuild);
    rIn.addEventListener('input', rebuild);
    container.querySelector('#c22Reset3').addEventListener('click', () => {
      camera.position.set(4.6, 3.4, 5.2);
      controls.target.set(0, 0, 0);
      controls.update();
    });
    rebuild();
  }

  /* ==================== CH.23 — 2D: Đường đẳng thế & Ống CRT ==================== */
  function mountCh232D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c23Canvas"></canvas>
        <div class="viz-readout" id="c23Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Điện trường lái tia E</span><span class="control-val" id="c23EVal">1.10 kV/m</span></div>
          <input type="range" id="c23E" min="0.2" max="2.5" step="0.1" value="1.1">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Tốc độ electron v₀</span><span class="control-val" id="c23VVal">6.5×10⁶ m/s</span></div>
          <input type="range" id="c23V" min="4.0" max="10.0" step="0.5" value="6.5">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c23Canvas');
    const readout = container.querySelector('#c23Readout');
    const eIn = container.querySelector('#c23E');
    const vIn = container.querySelector('#c23V');
    const eVal = container.querySelector('#c23EVal');
    const vVal = container.querySelector('#c23VVal');

    function draw() {
      const { ctx, w, h } = setup2DCanvas(canvas);
      const E = parseFloat(eIn.value) * 1e3;
      const v0 = parseFloat(vIn.value) * 1e6;
      eVal.textContent = `${(E / 1e3).toFixed(2)} kV/m`;
      vVal.textContent = `${(v0 / 1e6).toFixed(1)}×10⁶ m/s`;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const L = 0.06, D = 0.12;
      const a = (1.602e-19 * E) / 9.109e-31;
      const t1 = L / v0;
      const y1 = 0.5 * a * t1 * t1;
      const vy = a * t1;
      const yS = y1 + (vy / v0) * D;

      const midY = h * 0.45;
      const x0 = 42, xPlateEnd = x0 + (w - 95) * (L / (L + D)), xScreen = w - 45;
      const yScale = (h * 0.34) / 0.06;

      // Hai bản tụ CRT & màn huỳnh quang
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(x0, midY - 62, xPlateEnd - x0, 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(x0, midY + 56, xPlateEnd - x0, 6);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(xScreen, 36, 5, h - 72);

      // Trục giữa
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(16, midY);
      ctx.lineTo(xScreen, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Quỹ đạo parabol trong bản + thẳng ngoài bản
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(16, midY);
      ctx.lineTo(x0, midY);
      for (let i = 1; i <= 40; i++) {
        const frac = i / 40;
        const t = frac * t1;
        const px = x0 + frac * (xPlateEnd - x0);
        const py = midY + 0.5 * a * t * t * yScale;
        ctx.lineTo(px, Math.min(h - 20, py));
      }
      ctx.lineTo(xScreen, Math.min(h - 20, midY + yS * yScale));
      ctx.stroke();

      readout.innerHTML = `Ống CRT (Bài 23.59): L = 6 cm, D = 12 cm<br>Độ lệch rời bản y₁ = ${(y1 * 100).toFixed(2)} cm • Trên màn y_S = ${(yS * 100).toFixed(2)} cm`;
    }

    eIn.addEventListener('input', draw);
    vIn.addEventListener('input', draw);
    attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.23 — 3D: Mặt địa hình điện thế V(x,y) ==================== */
  function mountCh233D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c23Stage3D">
        <div class="viz-readout" id="c23Read3D">Địa hình điện thế V(x, y)</div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Đỉnh đỏ: V &gt; 0 • Hố xanh: V &lt; 0</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c23Mode3D">Hệ điện tích</label>
          <select id="c23Mode3D">
            <option value="dipole">Lưỡng cực (+q, −q)</option>
            <option value="twoPos">Hai điện tích dương (+q, +q)</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Khoảng cách 2a</span><span class="control-val" id="c23DVal">3.0 m</span></div>
          <input type="range" id="c23D" min="1.4" max="4.4" step="0.2" value="3.0">
        </div>
        <div class="viz-actions">
          <button type="button" class="btn btn-sm" id="c23Reset3">Đặt lại góc nhìn</button>
        </div>
      </div>
    `;
    const stage = container.querySelector('#c23Stage3D');
    const readout = container.querySelector('#c23Read3D');
    const modeSel = container.querySelector('#c23Mode3D');
    const dIn = container.querySelector('#c23D');
    const dVal = container.querySelector('#c23DVal');
    const ctx3 = createThreeStage(stage, [5.8, 5.2, 6.2]);
    if (!ctx3) return;
    const { THREE, scene, camera, controls } = ctx3;

    let mesh = null;
    function rebuild() {
      if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); }
      const a = parseFloat(dIn.value) / 2;
      const isDipole = modeSel.value === 'dipole';
      dVal.textContent = `${(2 * a).toFixed(1)} m`;

      const geo = new THREE.PlaneGeometry(7.2, 7.2, 56, 56);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = [];
      const col = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const r1 = Math.sqrt((x + a) * (x + a) + z * z + 0.35);
        const r2 = Math.sqrt((x - a) * (x - a) + z * z + 0.35);
        let v = 1.8 / r1 + (isDipole ? -1.8 / r2 : 1.8 / r2);
        v = Math.max(-2.6, Math.min(2.6, v));
        pos.setY(i, v);
        const t = (v + 2.6) / 5.2;
        col.setHSL(0.62 - t * 0.62, 0.85, 0.52);
        colors.push(col.r, col.g, col.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, wireframe: false, roughness: 0.45 }));
      scene.add(mesh);
      readout.innerHTML = `${isDipole ? 'Lưỡng cực (+q, −q): mặt phẳng x=0 đẳng thế V=0' : 'Hai điện tích dương (+q, +q): điểm yên ngựa tại gốc O'}`;
    }

    modeSel.addEventListener('change', rebuild);
    dIn.addEventListener('input', rebuild);
    container.querySelector('#c23Reset3').addEventListener('click', () => {
      camera.position.set(5.8, 5.2, 6.2);
      controls.target.set(0, 0, 0);
      controls.update();
    });
    rebuild();
  }

  /* ==================== CH.24 — 2D: Ghép tụ & Năng lượng ==================== */
  function mountCh242D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c24Canvas"></canvas>
        <div class="viz-readout" id="c24Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c24Mode">Kiểu ghép tụ</label>
          <select id="c24Mode">
            <option value="series">Ghép nối tiếp (cùng Q)</option>
            <option value="parallel">Ghép song song (cùng V)</option>
          </select>
        </div>
        <div class="control-group">
          <div class="control-label"><span>Tụ C₁</span><span class="control-val" id="c24C1Val">4.0 μF</span></div>
          <input type="range" id="c24C1" min="1" max="12" step="0.5" value="4">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Tụ C₂</span><span class="control-val" id="c24C2Val">6.0 μF</span></div>
          <input type="range" id="c24C2" min="1" max="12" step="0.5" value="6">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Nguồn V</span><span class="control-val" id="c24VVal">100 V</span></div>
          <input type="range" id="c24V" min="20" max="200" step="10" value="100">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c24Canvas');
    const readout = container.querySelector('#c24Readout');
    const modeSel = container.querySelector('#c24Mode');
    const c1In = container.querySelector('#c24C1');
    const c2In = container.querySelector('#c24C2');
    const vIn = container.querySelector('#c24V');

    function draw() {
      const { ctx, w, h } = setup2DCanvas(canvas);
      const mode = modeSel.value;
      const c1 = parseFloat(c1In.value);
      const c2 = parseFloat(c2In.value);
      const V = parseFloat(vIn.value);
      container.querySelector('#c24C1Val').textContent = `${c1.toFixed(1)} μF`;
      container.querySelector('#c24C2Val').textContent = `${c2.toFixed(1)} μF`;
      container.querySelector('#c24VVal').textContent = `${V} V`;

      const ceq = mode === 'series' ? (c1 * c2) / (c1 + c2) : c1 + c2;
      const v1 = mode === 'series' ? V * (ceq / c1) : V;
      const v2 = mode === 'series' ? V * (ceq / c2) : V;
      const u1 = 0.5 * c1 * v1 * v1 * 1e-3; // mJ
      const u2 = 0.5 * c2 * v2 * v2 * 1e-3;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      // Vẽ biểu đồ cột năng lượng U1, U2, Utot
      const maxU = Math.max(50, (u1 + u2) * 1.25);
      const base = h - 55;
      const bars = [
        { label: `U₁ (${v1.toFixed(0)}V)`, val: u1, col: '#14B8A6' },
        { label: `U₂ (${v2.toFixed(0)}V)`, val: u2, col: '#38BDF8' },
        { label: 'U_tổng', val: u1 + u2, col: '#F59E0B' }
      ];
      const bw = Math.min(82, (w - 120) / 4);
      const gap = (w - bars.length * bw) / (bars.length + 1);

      bars.forEach((b, i) => {
        const x = gap + i * (bw + gap);
        const bh = Math.max(6, (b.val / maxU) * (h - 155));
        ctx.fillStyle = b.col;
        ctx.fillRect(x, base - bh, bw, bh);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${b.val.toFixed(1)} mJ`, x + bw / 2, base - bh - 8);
        ctx.fillStyle = '#94A3B8';
        ctx.fillText(b.label, x + bw / 2, base + 20);
      });

      readout.innerHTML = `C_tđ = ${ceq.toFixed(2)} μF • Q_tổng = ${(ceq * V).toFixed(0)} μC<br>U_tổng = ${(u1 + u2).toFixed(2)} mJ`;
    }

    [modeSel, c1In, c2In, vIn].forEach((el) => el.addEventListener('input', draw));
    attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.24 — 3D: Tụ phẳng có bản điện môi trượt ==================== */
  function mountCh243D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c24Stage3D">
        <div class="viz-readout" id="c24Read3D"></div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Trượt thanh chèn bản điện môi K</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Độ sâu chèn điện môi</span><span class="control-val" id="c24XVal">60%</span></div>
          <input type="range" id="c24X" min="0" max="100" step="5" value="60">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Hằng số điện môi K</span><span class="control-val" id="c24KVal">4.0</span></div>
          <input type="range" id="c24K" min="1" max="8" step="0.5" value="4">
        </div>
        <label class="control-check"><input type="checkbox" id="c24Iso" checked><span>Đã ngắt nguồn (Q = const)</span></label>
      </div>
    `;
    const stage = container.querySelector('#c24Stage3D');
    const readout = container.querySelector('#c24Read3D');
    const xIn = container.querySelector('#c24X');
    const kIn = container.querySelector('#c24K');
    const isoCb = container.querySelector('#c24Iso');
    const ctx3 = createThreeStage(stage, [4.6, 3.0, 5.4]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    const plateMatTop = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.4, roughness: 0.35 });
    const plateMatBot = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.4, roughness: 0.35 });
    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 2.4), plateMatTop);
    topPlate.position.y = 0.62;
    const botPlate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 2.4), plateMatBot);
    botPlate.position.y = -0.62;
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.96, 2.3),
      new THREE.MeshStandardMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.72, roughness: 0.25 })
    );
    scene.add(topPlate, botPlate, slab);

    function update() {
      const frac = parseFloat(xIn.value) / 100;
      const K = parseFloat(kIn.value);
      const iso = isoCb.checked;
      container.querySelector('#c24XVal').textContent = `${Math.round(frac * 100)}%`;
      container.querySelector('#c24KVal').textContent = K.toFixed(1);

      slab.position.x = (1 - frac) * 3.4;
      const cRatio = (1 - frac) + frac * K;
      const vRatio = iso ? 1 / cRatio : 1;
      const uRatio = iso ? 1 / cRatio : cRatio;
      readout.innerHTML = `C / C₀ = ${cRatio.toFixed(2)} • V / V₀ = ${vRatio.toFixed(2)}<br>Năng lượng U / U₀ = ${uRatio.toFixed(2)} (${iso ? 'Q = const' : 'V = const'})`;
    }

    [xIn, kIn, isoCb].forEach((el) => el.addEventListener('input', update));
    update();
  }

  /* ==================== CH.25 — 2D: Đặc tuyến I–V (Ohm vs Thermistor) ==================== */
  function mountCh252D(container) {
    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="c25Canvas"></canvas>
        <div class="viz-readout" id="c25Readout"></div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Suất điện động nguồn ε</span><span class="control-val" id="c25EVal">12.6 V</span></div>
          <input type="range" id="c25E" min="4" max="24" step="0.6" value="12.6">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Điện trở Ohm R</span><span class="control-val" id="c25RVal">3.2 Ω</span></div>
          <input type="range" id="c25R" min="1" max="10" step="0.2" value="3.2">
        </div>
      </div>
    `;
    const canvas = container.querySelector('#c25Canvas');
    const readout = container.querySelector('#c25Readout');
    const eIn = container.querySelector('#c25E');
    const rIn = container.querySelector('#c25R');

    function draw() {
      const { ctx, w, h } = setup2DCanvas(canvas);
      const emf = parseFloat(eIn.value);
      const R = parseFloat(rIn.value);
      container.querySelector('#c25EVal').textContent = `${emf.toFixed(1)} V`;
      container.querySelector('#c25RVal').textContent = `${R.toFixed(1)} Ω`;

      // Bài 25.69: V_therm = 3.8 I + 1.3 I^2; đường tải: V_therm = emf - R*I
      const Iop = (-(R + 3.8) + Math.sqrt((R + 3.8) ** 2 + 4 * 1.3 * emf)) / 2.6;
      const Vth = 3.8 * Iop + 1.3 * Iop * Iop;

      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, w, h);

      const padL = 52, padR = 24, padT = 56, padB = 44;
      const gw = w - padL - padR, gh = h - padT - padB;
      const maxI = 4.0, maxV = 26;
      const toX = (iv) => padL + (iv / maxI) * gw;
      const toY = (vv) => padT + gh - (vv / maxV) * gh;

      ctx.strokeStyle = '#64748B';
      ctx.beginPath();
      ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + gh); ctx.lineTo(padL + gw, padT + gh);
      ctx.stroke();

      // Đặc tuyến phi tuyến thermistor
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const iv = (i / 100) * maxI;
        const vv = 3.8 * iv + 1.3 * iv * iv;
        if (vv > maxV) break;
        if (i === 0) ctx.moveTo(toX(iv), toY(vv));
        else ctx.lineTo(toX(iv), toY(vv));
      }
      ctx.stroke();

      // Đường tải tuyến tính V = emf - I*R
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(emf));
      ctx.lineTo(toX(Math.min(maxI, emf / R)), toY(Math.max(0, emf - maxI * R)));
      ctx.stroke();

      // Giao điểm làm việc
      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.arc(toX(Iop), toY(Vth), 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText('V (V)', padL - 40, padT + 10);
      ctx.fillText('I (A)', padL + gw - 30, padT + gh + 28);

      readout.innerHTML = `Điểm làm việc (Bài 25.69): I = ${Iop.toFixed(2)} A<br>V_R = ${(Iop * R).toFixed(2)} V • V_thermistor = ${Vth.toFixed(2)} V`;
    }

    eIn.addEventListener('input', draw);
    rIn.addEventListener('input', draw);
    attachSafeResize(canvas.parentElement, draw);
  }

  /* ==================== CH.25 — 3D: Dây dẫn hình nón cụt (Bài 25.59) ==================== */
  function mountCh253D(container) {
    container.innerHTML = `
      <div class="viz-stage" id="c25Stage3D">
        <div class="viz-readout" id="c25Read3D"></div>
        <div class="viz-overlay-hint">Kéo xoay 3D • Quan sát lát cắt dx và R = ρh/(πr₁r₂)</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <div class="control-label"><span>Bán kính đầu trên r₁</span><span class="control-val" id="c25R1Val">0.6 cm</span></div>
          <input type="range" id="c25R1" min="0.3" max="1.6" step="0.1" value="0.6">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Bán kính đầu dưới r₂</span><span class="control-val" id="c25R2Val">1.4 cm</span></div>
          <input type="range" id="c25R2" min="0.3" max="1.8" step="0.1" value="1.4">
        </div>
        <div class="control-group">
          <div class="control-label"><span>Chiều cao h</span><span class="control-val" id="c25HVal">3.0 cm</span></div>
          <input type="range" id="c25H" min="1.5" max="4.5" step="0.2" value="3.0">
        </div>
      </div>
    `;
    const stage = container.querySelector('#c25Stage3D');
    const readout = container.querySelector('#c25Read3D');
    const r1In = container.querySelector('#c25R1');
    const r2In = container.querySelector('#c25R2');
    const hIn = container.querySelector('#c25H');
    const ctx3 = createThreeStage(stage, [4.2, 2.8, 4.8]);
    if (!ctx3) return;
    const { THREE, scene } = ctx3;

    const grp = new THREE.Group();
    scene.add(grp);

    function rebuild() {
      while (grp.children.length) grp.remove(grp.children[0]);
      const r1 = parseFloat(r1In.value);
      const r2 = parseFloat(r2In.value);
      const h = parseFloat(hIn.value);
      container.querySelector('#c25R1Val').textContent = `${r1.toFixed(1)} cm`;
      container.querySelector('#c25R2Val').textContent = `${r2.toFixed(1)} cm`;
      container.querySelector('#c25HVal').textContent = `${h.toFixed(1)} cm`;

      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(r1, r2, h, 32),
        new THREE.MeshStandardMaterial({ color: 0x0891b2, transparent: true, opacity: 0.65, metalness: 0.25 })
      );
      const slice = new THREE.Mesh(
        new THREE.CylinderGeometry((r1 + r2) / 2, (r1 + r2) / 2, 0.12, 32),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e })
      );
      grp.add(cone, slice);

      const geomFactor = h / (Math.PI * r1 * r2);
      const jRatio = (r2 * r2) / (r1 * r1);
      readout.innerHTML = `Hệ số hình học R/ρ = h/(πr₁r₂) = ${geomFactor.toFixed(2)} cm⁻¹<br>Tỷ số mật độ dòng J₁ / J₂ = (r₂/r₁)² = ${jRatio.toFixed(2)}`;
    }

    [r1In, r2In, hIn].forEach((el) => el.addEventListener('input', rebuild));
    rebuild();
  }

  if (global.VLDC2Viz) {
    global.VLDC2Viz.register('ch22-2d', mountCh222D);
    global.VLDC2Viz.register('ch22-3d', mountCh223D);
    global.VLDC2Viz.register('ch23-2d', mountCh232D);
    global.VLDC2Viz.register('ch23-3d', mountCh233D);
    global.VLDC2Viz.register('ch24-2d', mountCh242D);
    global.VLDC2Viz.register('ch24-3d', mountCh243D);
    global.VLDC2Viz.register('ch25-2d', mountCh252D);
    global.VLDC2Viz.register('ch25-3d', mountCh253D);
  }
  global.VLDC2VizUtil = { attachSafeResize, setup2DCanvas, createThreeStage };
})(window);
