/* ==========================================================================
   Chapter 21 — 3D Interactive Electric Field Visualizer (Three.js + OrbitControls)
   Hỗ trợ xoay 360°, phóng to/thu nhỏ và thanh trượt đổi tham số vật lý
   4 cấu hình: Lưỡng cực, Tứ cực (21.77), Hai điện tích dương (21.69), Thanh tích điện (21.87)
   ========================================================================== */
(function (global) {
  function mountCh213D(container) {
    if (!container) return;

    if (!global.THREE) {
      container.innerHTML = `<div class="viz-note-box">Không tải được thư viện Three.js. Vui lòng kiểm tra kết nối mạng để tải CDN Three.js.</div>`;
      return;
    }

    container.innerHTML = `
      <div class="viz-stage" id="ch21Stage3D">
        <div class="viz-readout" id="ch21Readout3D">Cấu hình: Lưỡng cực điện 3D</div>
        <div class="viz-overlay-hint">Kéo để xoay 3D • Cuộn chuột để phóng to/thu nhỏ</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c3dMode">Cấu hình phân bố điện tích</label>
          <select id="c3dMode">
            <option value="dipole">Lưỡng cực điện (+q, −q)</option>
            <option value="quadrupole">Tứ cực điện (+q, −2q, +q • Bài 21.77)</option>
            <option value="twoPos">Hai điện tích dương (+Q, +Q • Bài 21.69)</option>
            <option value="rod">Thanh tích điện hữu hạn (+Q • Bài 21.87)</option>
          </select>
        </div>

        <div class="control-group">
          <div class="control-label">
            <span>Khoảng cách / Chiều dài a</span>
            <span class="control-val" id="c3dAVal">1.6 m</span>
          </div>
          <input type="range" id="c3dA" min="0.8" max="2.6" step="0.2" value="1.6">
        </div>

        <div class="control-group">
          <div class="control-label">
            <span>Độ lớn điện tích |q|</span>
            <span class="control-val" id="c3dQVal">2.0 nC</span>
          </div>
          <input type="range" id="c3dQ" min="0.5" max="4.0" step="0.5" value="2.0">
        </div>

        <div class="control-group">
          <div class="control-label">
            <span>Mật độ lưới mũi tên</span>
            <span class="control-val" id="c3dGridVal">Vừa</span>
          </div>
          <input type="range" id="c3dGrid" min="1" max="3" step="1" value="2">
        </div>

        <label class="control-check">
          <input type="checkbox" id="c3dShowLines" checked>
          <span>Hiện đường sức không gian 3D</span>
        </label>

        <label class="control-check">
          <input type="checkbox" id="c3dAutoRotate">
          <span>Tự xoay nhẹ khung cảnh</span>
        </label>

        <div class="viz-actions">
          <button type="button" class="btn btn-sm" id="c3dResetCamBtn">Đặt lại góc nhìn</button>
        </div>
      </div>
    `;

    const stage = container.querySelector('#ch21Stage3D');
    const readout = container.querySelector('#ch21Readout3D');
    const modeSel = container.querySelector('#c3dMode');
    const aInput = container.querySelector('#c3dA');
    const qInput = container.querySelector('#c3dQ');
    const gridInput = container.querySelector('#c3dGrid');
    const aVal = container.querySelector('#c3dAVal');
    const qVal = container.querySelector('#c3dQVal');
    const gridVal = container.querySelector('#c3dGridVal');
    const showLinesCb = container.querySelector('#c3dShowLines');
    const autoRotateCb = container.querySelector('#c3dAutoRotate');
    const resetCamBtn = container.querySelector('#c3dResetCamBtn');

    const THREE = global.THREE;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (_) {
      stage.innerHTML = `<div class="viz-note-box" style="margin:1rem;color:#E2E8F0;background:transparent;">Trình duyệt hiện tại không hỗ trợ WebGL để hiển thị 3D.</div>`;
      return;
    }

    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x070d19, 1);
    stage.insertBefore(renderer.domElement, stage.firstChild);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, 1.4, 0.1, 100);
    const DEFAULT_CAM = new THREE.Vector3(6.2, 4.4, 6.8);
    camera.position.copy(DEFAULT_CAM);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 18;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.1;

    // Ánh sáng & lưới nền tham chiếu
    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(6, 10, 8);
    scene.add(dirLight);

    const gridHelper = new THREE.GridHelper(10, 10, 0x334155, 0x1e293b);
    gridHelper.position.y = -3.2;
    scene.add(gridHelper);

    const axesHelper = new THREE.AxesHelper(3.8);
    scene.add(axesHelper);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const state = {
      mode: 'dipole',
      a: 1.6,
      q: 2.0,
      density: 2,
      showLines: true
    };

    function getSourceCharges() {
      const a = state.a;
      const q = state.q;
      if (state.mode === 'dipole') {
        return [
          { x: -a, y: 0, z: 0, q: +q },
          { x: +a, y: 0, z: 0, q: -q }
        ];
      }
      if (state.mode === 'quadrupole') {
        return [
          { x: 0, y: +a, z: 0, q: +q },
          { x: 0, y: 0, z: 0, q: -2 * q },
          { x: 0, y: -a, z: 0, q: +q }
        ];
      }
      if (state.mode === 'twoPos') {
        return [
          { x: -a, y: 0, z: 0, q: +q },
          { x: +a, y: 0, z: 0, q: +q }
        ];
      }
      // Thanh tích điện hữu hạn nằm trên trục Oy từ y = 0 đến y = 2a (mô phỏng bài 21.87)
      const list = [];
      const N = 12;
      const len = a * 1.6;
      for (let i = 0; i < N; i++) {
        list.push({
          x: 0,
          y: -len / 2 + ((i + 0.5) / N) * len,
          z: 0,
          q: q / N
        });
      }
      return list;
    }

    function evalField3D(sources, x, y, z) {
      let ex = 0, ey = 0, ez = 0;
      for (const s of sources) {
        const dx = x - s.x;
        const dy = y - s.y;
        const dz = z - s.z;
        const r2 = dx * dx + dy * dy + dz * dz;
        const r = Math.sqrt(r2);
        if (r < 0.32) return null;
        const f = s.q / (r2 * r);
        ex += f * dx;
        ey += f * dy;
        ez += f * dz;
      }
      return new THREE.Vector3(ex, ey, ez);
    }

    function magnitudeToColor(mag) {
      // Ánh xạ màu từ xanh lam (yếu) -> cyan -> vàng -> đỏ san hô (mạnh)
      const t = Math.min(1, Math.log1p(mag * 1.8) / 2.6);
      const color = new THREE.Color();
      color.setHSL(0.58 - t * 0.56, 0.88, 0.56);
      return color;
    }

    function disposeGroup(group) {
      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material.dispose();
        }
      }
    }

    function rebuildScene() {
      disposeGroup(dynamicGroup);
      const sources = getSourceCharges();

      // 1. Vẽ vật thể điện tích nguồn
      if (state.mode === 'rod') {
        const len = state.a * 1.6;
        const rodGeo = new THREE.CylinderGeometry(0.14, 0.14, len, 20);
        const rodMat = new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0x7f1d1d,
          roughness: 0.35,
          metalness: 0.2
        });
        dynamicGroup.add(new THREE.Mesh(rodGeo, rodMat));
      } else {
        const sphereGeo = new THREE.SphereGeometry(0.28, 24, 24);
        for (const s of sources) {
          const isPos = s.q > 0;
          const mat = new THREE.MeshStandardMaterial({
            color: isPos ? 0xef4444 : 0x3b82f6,
            emissive: isPos ? 0x7f1d1d : 0x1e3a8a,
            roughness: 0.28,
            metalness: 0.18
          });
          const mesh = new THREE.Mesh(sphereGeo, mat);
          const radiusScale = Math.abs(s.q) > state.q * 1.4 ? 1.25 : 1.0;
          mesh.scale.setScalar(radiusScale);
          mesh.position.set(s.x, s.y, s.z);
          dynamicGroup.add(mesh);
        }
      }

      // 2. Vẽ lưới vectơ mũi tên 3D
      const coordsMap = {
        1: [-2.4, -0.8, 0.8, 2.4],
        2: [-2.8, -1.4, 0, 1.4, 2.8],
        3: [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0]
      };
      const coords = coordsMap[state.density] || coordsMap[2];

      for (const x of coords) {
        for (const y of coords) {
          for (const z of coords) {
            const vec = evalField3D(sources, x, y, z);
            if (!vec) continue;
            const mag = vec.length();
            if (mag < 0.03) continue;
            const dir = vec.clone().normalize();
            const arrowLen = Math.min(0.92, 0.26 + Math.log1p(mag) * 0.34);
            const col = magnitudeToColor(mag);
            const arrow = new THREE.ArrowHelper(
              dir,
              new THREE.Vector3(x, y, z),
              arrowLen,
              col.getHex(),
              arrowLen * 0.34,
              arrowLen * 0.2
            );
            dynamicGroup.add(arrow);
          }
        }
      }

      // 3. Vẽ các đường sức 3D (nếu bật)
      if (state.showLines) {
        const lineMat = new THREE.LineBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.42
        });

        const seeds = [];
        const seedSources = state.mode === 'rod'
          ? [sources[2], sources[5], sources[9]]
          : sources.filter((s) => s.q > 0);

        const phiList = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];
        const thetaList = [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4];

        for (const s of seedSources) {
          for (const th of thetaList) {
            for (const ph of phiList) {
              seeds.push(
                new THREE.Vector3(
                  s.x + 0.36 * Math.sin(th) * Math.cos(ph),
                  s.y + 0.36 * Math.cos(th),
                  s.z + 0.36 * Math.sin(th) * Math.sin(ph)
                )
              );
            }
          }
        }

        for (const seed of seeds) {
          const pts = [seed.clone()];
          const cur = seed.clone();
          for (let step = 0; step < 65; step++) {
            const vec = evalField3D(sources, cur.x, cur.y, cur.z);
            if (!vec) break;
            const mag = vec.length();
            if (mag < 0.01) break;
            cur.addScaledVector(vec.normalize(), 0.14);
            pts.push(cur.clone());
            if (cur.length() > 4.6) break;
          }
          if (pts.length >= 4) {
            const geo = new THREE.BufferGeometry().setFromPoints(pts);
            dynamicGroup.add(new THREE.Line(geo, lineMat));
          }
        }
      }

      // Cập nhật thông tin readout
      const modeNames = {
        dipole: `Lưỡng cực (+q, −q) • E ∝ 1/r³ ở xa`,
        quadrupole: `Tứ cực (+q, −2q, +q • Bài 21.77) • E ∝ 1/r⁴ ở xa`,
        twoPos: `Hai điện tích dương (+Q, +Q • Bài 21.69) • E = 0 tại gốc O`,
        rod: `Thanh tích điện hữu hạn (+Q • Bài 21.87) • L = ${(state.a * 1.6).toFixed(1)} m`
      };
      readout.innerHTML =
        `${modeNames[state.mode]}<br>` +
        `a = ${state.a.toFixed(1)} m • |q| = ${state.q.toFixed(1)} nC`;
    }

    function resize() {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    function animate() {
      global.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }

    // Gắn sự kiện điều khiển
    const gridNames = { 1: 'Thấp', 2: 'Vừa', 3: 'Cao' };
    modeSel.addEventListener('change', () => {
      state.mode = modeSel.value;
      rebuildScene();
    });
    aInput.addEventListener('input', () => {
      state.a = parseFloat(aInput.value);
      aVal.textContent = `${state.a.toFixed(1)} m`;
      rebuildScene();
    });
    qInput.addEventListener('input', () => {
      state.q = parseFloat(qInput.value);
      qVal.textContent = `${state.q.toFixed(1)} nC`;
      rebuildScene();
    });
    gridInput.addEventListener('input', () => {
      state.density = parseInt(gridInput.value, 10);
      gridVal.textContent = gridNames[state.density];
      rebuildScene();
    });
    showLinesCb.addEventListener('change', () => {
      state.showLines = showLinesCb.checked;
      rebuildScene();
    });
    autoRotateCb.addEventListener('change', () => {
      controls.autoRotate = autoRotateCb.checked;
    });
    resetCamBtn.addEventListener('click', () => {
      camera.position.copy(DEFAULT_CAM);
      controls.target.set(0, 0, 0);
      controls.update();
    });

    rebuildScene();
    resize();
    animate();

    if (typeof ResizeObserver !== 'undefined') {
      let rafResize = 0;
      new ResizeObserver(() => {
        if (rafResize) global.cancelAnimationFrame(rafResize);
        rafResize = global.requestAnimationFrame(resize);
      }).observe(stage);
    } else {
      global.addEventListener('resize', resize);
    }
  }

  if (global.VLDC2Viz) {
    global.VLDC2Viz.register('ch21-3d', mountCh213D);
  }
})(window);
