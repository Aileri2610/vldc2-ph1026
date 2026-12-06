/* ==========================================================================
   Chapter 21 — 2D Interactive Electric Field Lines & Superposition (Canvas)
   Kéo thả điện tích q1, q2 và điểm khảo sát P; đổi độ lớn/dấu q1, q2
   ========================================================================== */
(function (global) {
  function mountCh212D(container) {
    if (!container) return;

    container.innerHTML = `
      <div class="viz-stage">
        <canvas id="ch21Canvas2D" aria-label="Mô phỏng 2D đường sức điện và vectơ cường độ điện trường"></canvas>
        <div class="viz-readout" id="ch21Readout2D"></div>
        <div class="viz-overlay-hint">Kéo điện tích q₁, q₂ hoặc điểm thử P trực tiếp trên khung hình</div>
      </div>
      <div class="viz-controls">
        <div class="control-group">
          <label class="control-label" for="c2dPreset">Cấu hình mẫu</label>
          <select id="c2dPreset">
            <option value="dipole">Lưỡng cực điện (+3 nC, −3 nC)</option>
            <option value="same">Hai điện tích dương (+3 nC, +3 nC)</option>
            <option value="asym">Bất đối xứng (+4 nC, −1 nC)</option>
            <option value="single">Một điện tích điểm (+4 nC)</option>
          </select>
        </div>

        <div class="control-group">
          <div class="control-label">
            <span>Điện tích q₁</span>
            <span class="control-val" id="c2dQ1Val">+3.0 nC</span>
          </div>
          <input type="range" id="c2dQ1" min="-5" max="5" step="0.5" value="3">
        </div>

        <div class="control-group">
          <div class="control-label">
            <span>Điện tích q₂</span>
            <span class="control-val" id="c2dQ2Val">-3.0 nC</span>
          </div>
          <input type="range" id="c2dQ2" min="-5" max="5" step="0.5" value="-3">
        </div>

        <div class="control-group">
          <div class="control-label">
            <span>Mật độ đường sức</span>
            <span class="control-val" id="c2dLinesVal">16 đường</span>
          </div>
          <input type="range" id="c2dLines" min="8" max="24" step="2" value="16">
        </div>

        <label class="control-check">
          <input type="checkbox" id="c2dShowComponents" checked>
          <span>Hiện vectơ thành phần E₁, E₂ tại P</span>
        </label>

        <label class="control-check">
          <input type="checkbox" id="c2dShowGrid">
          <span>Hiện lưới hướng vectơ nền</span>
        </label>

        <div class="viz-actions">
          <button type="button" class="btn btn-sm" id="c2dResetBtn">Đặt lại vị trí</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#ch21Canvas2D');
    const ctx = canvas.getContext('2d');
    const readout = container.querySelector('#ch21Readout2D');
    const presetSel = container.querySelector('#c2dPreset');
    const q1Input = container.querySelector('#c2dQ1');
    const q2Input = container.querySelector('#c2dQ2');
    const linesInput = container.querySelector('#c2dLines');
    const q1Val = container.querySelector('#c2dQ1Val');
    const q2Val = container.querySelector('#c2dQ2Val');
    const linesVal = container.querySelector('#c2dLinesVal');
    const showCompCb = container.querySelector('#c2dShowComponents');
    const showGridCb = container.querySelector('#c2dShowGrid');
    const resetBtn = container.querySelector('#c2dResetBtn');

    // Tọa độ chuẩn hóa trong thế giới [-5, 5] m theo chiều ngang
    const state = {
      charges: [
        { id: 'q1', x: -1.8, y: 0.0, q: 3.0 },
        { id: 'q2', x: 1.8, y: 0.0, q: -3.0 }
      ],
      probe: { x: 0.0, y: 1.55 },
      linesPerUnit: 16,
      showComponents: true,
      showGrid: false,
      dragging: null
    };

    const KE = 8.988; // N·m^2/(nC * C) -> với q tính bằng nC, r tính bằng m, E ra N/C!

    let width = 600;
    let height = 400;
    let scale = 60; // px per meter

    function worldToScreen(wx, wy) {
      return {
        x: width / 2 + wx * scale,
        y: height / 2 - wy * scale
      };
    }

    function screenToWorld(sx, sy) {
      return {
        x: (sx - width / 2) / scale,
        y: (height / 2 - sy) / scale
      };
    }

    function fieldFromCharge(c, wx, wy) {
      if (Math.abs(c.q) < 1e-6) return { ex: 0, ey: 0 };
      const dx = wx - c.x;
      const dy = wy - c.y;
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2);
      if (r < 0.14) return { ex: 0, ey: 0 };
      const factor = (KE * c.q) / (r2 * r);
      return { ex: factor * dx, ey: factor * dy };
    }

    function netField(wx, wy) {
      let ex = 0;
      let ey = 0;
      for (const c of state.charges) {
        const f = fieldFromCharge(c, wx, wy);
        ex += f.ex;
        ey += f.ey;
      }
      return { ex, ey };
    }

    function drawArrow(x1, y1, x2, y2, color, lineWidth, dashed) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 3) return;
      const ux = dx / len;
      const uy = dy / len;
      const head = Math.min(11, Math.max(6, len * 0.28));

      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 - ux * head * 0.6, y2 - uy * head * 0.6);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - ux * head - uy * head * 0.48, y2 - uy * head + ux * head * 0.48);
      ctx.lineTo(x2 - ux * head + uy * head * 0.48, y2 - uy * head - ux * head * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function traceFieldLine(startX, startY, dirSign) {
      const pts = [];
      let wx = startX;
      let wy = startY;
      const ds = 0.08;
      const maxSteps = 260;

      for (let step = 0; step < maxSteps; step++) {
        pts.push(worldToScreen(wx, wy));

        const f1 = netField(wx, wy);
        const m1 = Math.hypot(f1.ex, f1.ey);
        if (m1 < 1e-4) break;
        const ux1 = (f1.ex / m1) * dirSign;
        const uy1 = (f1.ey / m1) * dirSign;

        // RK2 midpoint step
        const mx = wx + ux1 * ds * 0.5;
        const my = wy + uy1 * ds * 0.5;
        const f2 = netField(mx, my);
        const m2 = Math.hypot(f2.ex, f2.ey);
        if (m2 < 1e-4) break;
        const ux2 = (f2.ex / m2) * dirSign;
        const uy2 = (f2.ey / m2) * dirSign;

        wx += ux2 * ds;
        wy += uy2 * ds;

        // Dừng nếu ra xa khung hình
        if (Math.abs(wx) > (width / scale) * 0.72 || Math.abs(wy) > (height / scale) * 0.72) {
          pts.push(worldToScreen(wx, wy));
          break;
        }

        // Dừng nếu chạm vào điện tích khác
        let hit = false;
        for (const c of state.charges) {
          if (Math.abs(c.q) < 1e-6) continue;
          if (Math.hypot(wx - c.x, wy - c.y) < 0.22 && step > 3) {
            pts.push(worldToScreen(c.x, c.y));
            hit = true;
            break;
          }
        }
        if (hit) break;
      }

      if (pts.length < 3) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();

      // Vẽ mũi tên chỉ chiều đường sức (luôn từ + sang -)
      const midIdx = Math.floor(pts.length * 0.45);
      if (midIdx > 1 && midIdx < pts.length - 1) {
        const pA = dirSign > 0 ? pts[midIdx - 1] : pts[midIdx + 1];
        const pB = pts[midIdx];
        const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
        const ah = 6.5;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        ctx.beginPath();
        ctx.moveTo(pB.x, pB.y);
        ctx.lineTo(pB.x - ah * Math.cos(ang - 0.5), pB.y - ah * Math.sin(ang - 0.5));
        ctx.lineTo(pB.x - ah * Math.cos(ang + 0.5), pB.y - ah * Math.sin(ang + 0.5));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      // Nền tối công nghệ & lưới tọa độ mảnh
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (let wx = -8; wx <= 8; wx++) {
        const s = worldToScreen(wx, 0);
        ctx.beginPath();
        ctx.moveTo(s.x, 0);
        ctx.lineTo(s.x, height);
        ctx.stroke();
      }
      for (let wy = -6; wy <= 6; wy++) {
        const s = worldToScreen(0, wy);
        ctx.beginPath();
        ctx.moveTo(0, s.y);
        ctx.lineTo(width, s.y);
        ctx.stroke();
      }
      // Trục Ox, Oy
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      const origin = worldToScreen(0, 0);
      ctx.beginPath();
      ctx.moveTo(0, origin.y);
      ctx.lineTo(width, origin.y);
      ctx.moveTo(origin.x, 0);
      ctx.lineTo(origin.x, height);
      ctx.stroke();
      ctx.restore();

      // Lưới hướng vectơ nền (tùy chọn)
      if (state.showGrid) {
        const stepPx = 38;
        for (let sx = 24; sx < width - 16; sx += stepPx) {
          for (let sy = 24; sy < height - 16; sy += stepPx) {
            const w = screenToWorld(sx, sy);
            const f = netField(w.x, w.y);
            const mag = Math.hypot(f.ex, f.ey);
            if (mag < 0.05) continue;
            const len = Math.min(20, 6 + Math.log1p(mag) * 4.5);
            const ux = f.ex / mag;
            const uy = -f.ey / mag; // screen y inverted
            const alpha = Math.min(0.75, 0.2 + Math.log1p(mag) * 0.14);
            drawArrow(sx - ux * len * 0.4, sy - uy * len * 0.4, sx + ux * len * 0.6, sy + uy * len * 0.6, `rgba(56, 189, 248, ${alpha.toFixed(2)})`, 1.2, false);
          }
        }
      }

      // Vẽ đường sức điện xuất phát từ điện tích dương (và điện tích âm nếu cần)
      const activeCharges = state.charges.filter((c) => Math.abs(c.q) >= 0.1);
      const maxAbsQ = Math.max(1, ...activeCharges.map((c) => Math.abs(c.q)));
      const hasPos = activeCharges.some((c) => c.q > 0);
      const hasNeg = activeCharges.some((c) => c.q < 0);

      for (const c of activeCharges) {
        const count = Math.max(6, Math.round((Math.abs(c.q) / maxAbsQ) * state.linesPerUnit));
        const shouldTrace = c.q > 0 || !hasPos || (hasNeg && Math.abs(c.q) > 0.5 && c.q < 0);
        if (!shouldTrace) continue;
        // Nếu cả + và - đều có, vẽ đường sức từ + ra, và thêm từ - nếu |q-| lớn hơn để không thiếu đường
        if (hasPos && c.q < 0) {
          const sumPos = activeCharges.filter((x) => x.q > 0).reduce((a, b) => a + b.q, 0);
          if (Math.abs(c.q) <= sumPos + 0.01) continue;
        }
        const dirSign = c.q > 0 ? 1 : -1;
        for (let i = 0; i < count; i++) {
          const ang = (2 * Math.PI * i) / count + 0.13;
          traceFieldLine(c.x + 0.24 * Math.cos(ang), c.y + 0.24 * Math.sin(ang), dirSign);
        }
      }

      // Tính và vẽ vectơ tại điểm khảo sát P
      const pScr = worldToScreen(state.probe.x, state.probe.y);
      const f1 = fieldFromCharge(state.charges[0], state.probe.x, state.probe.y);
      const f2 = fieldFromCharge(state.charges[1], state.probe.x, state.probe.y);
      const fNet = { ex: f1.ex + f2.ex, ey: f1.ey + f2.ey };
      const magNet = Math.hypot(fNet.ex, fNet.ey);

      const vecScale = (mag) => Math.min(115, 22 + Math.log1p(mag) * 24);
      const drawFieldVec = (f, color, lw, dashed, label) => {
        const m = Math.hypot(f.ex, f.ey);
        if (m < 0.02) return;
        const len = vecScale(m);
        const ex2 = pScr.x + (f.ex / m) * len;
        const ey2 = pScr.y - (f.ey / m) * len;
        drawArrow(pScr.x, pScr.y, ex2, ey2, color, lw, dashed);
        ctx.save();
        ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(label, ex2 + 6, ey2 - 4);
        ctx.restore();
      };

      if (state.showComponents) {
        drawFieldVec(f1, '#F87171', 2, true, 'E₁');
        drawFieldVec(f2, '#38BDF8', 2, true, 'E₂');
      }
      drawFieldVec(fNet, '#34D399', 3.2, false, 'E');

      // Điểm thử P
      ctx.save();
      ctx.beginPath();
      ctx.arc(pScr.x, pScr.y, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#34D399';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText('P', pScr.x - 16, pScr.y - 10);
      ctx.restore();

      // Vẽ hai điện tích nguồn q1, q2
      state.charges.forEach((c, idx) => {
        const s = worldToScreen(c.x, c.y);
        const isZero = Math.abs(c.q) < 0.1;
        const color = isZero ? '#64748B' : c.q > 0 ? '#EF4444' : '#3B82F6';
        const glow = isZero ? 'rgba(100,116,139,0.25)' : c.q > 0 ? 'rgba(239,68,68,0.34)' : 'rgba(59,130,246,0.34)';

        ctx.save();
        ctx.beginPath();
        ctx.arc(s.x, s.y, 22, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(s.x, s.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 16px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isZero ? '0' : c.q > 0 ? '+' : '−', s.x, s.y + 0.5);

        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#E2E8F0';
        const signStr = c.q > 0 ? `+${c.q.toFixed(1)}` : c.q.toFixed(1);
        ctx.fillText(`q${idx + 1}=${signStr} nC`, s.x, s.y + 28);
        ctx.restore();
      });

      // Cập nhật bảng thông số
      const angDeg = ((Math.atan2(fNet.ey, fNet.ex) * 180) / Math.PI).toFixed(1);
      readout.innerHTML =
        `P(${state.probe.x.toFixed(2)} m, ${state.probe.y.toFixed(2)} m)<br>` +
        `|E| = ${magNet.toFixed(2)} N/C • góc ${angDeg}°<br>` +
        `Ex = ${fNet.ex.toFixed(2)}, Ey = ${fNet.ey.toFixed(2)} N/C`;
    }

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = Math.max(280, Math.floor(rect.width));
      height = Math.max(320, Math.floor(rect.height));
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scale = Math.max(38, Math.min(width / 9.2, height / 6.2));
      draw();
    }

    function getPointerPos(evt) {
      const rect = canvas.getBoundingClientRect();
      return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', (e) => {
      const pt = getPointerPos(e);
      const targets = [
        { type: 'probe', obj: state.probe, r: 18 },
        { type: 'q1', obj: state.charges[0], r: 24 },
        { type: 'q2', obj: state.charges[1], r: 24 }
      ];
      for (const t of targets) {
        const s = worldToScreen(t.obj.x, t.obj.y);
        if (Math.hypot(pt.x - s.x, pt.y - s.y) <= t.r) {
          state.dragging = t.obj;
          canvas.setPointerCapture(e.pointerId);
          break;
        }
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!state.dragging) return;
      const pt = getPointerPos(e);
      const w = screenToWorld(pt.x, pt.y);
      const maxX = width / (2 * scale) - 0.35;
      const maxY = height / (2 * scale) - 0.35;
      state.dragging.x = Math.max(-maxX, Math.min(maxX, w.x));
      state.dragging.y = Math.max(-maxY, Math.min(maxY, w.y));
      draw();
    });

    const endDrag = () => { state.dragging = null; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    function syncLabels() {
      const f = (v) => (v > 0 ? `+${v.toFixed(1)} nC` : `${v.toFixed(1)} nC`);
      q1Val.textContent = f(state.charges[0].q);
      q2Val.textContent = f(state.charges[1].q);
      linesVal.textContent = `${state.linesPerUnit} đường`;
    }

    q1Input.addEventListener('input', () => {
      state.charges[0].q = parseFloat(q1Input.value);
      syncLabels();
      draw();
    });
    q2Input.addEventListener('input', () => {
      state.charges[1].q = parseFloat(q2Input.value);
      syncLabels();
      draw();
    });
    linesInput.addEventListener('input', () => {
      state.linesPerUnit = parseInt(linesInput.value, 10);
      syncLabels();
      draw();
    });
    showCompCb.addEventListener('change', () => {
      state.showComponents = showCompCb.checked;
      draw();
    });
    showGridCb.addEventListener('change', () => {
      state.showGrid = showGridCb.checked;
      draw();
    });

    presetSel.addEventListener('change', () => {
      const v = presetSel.value;
      if (v === 'dipole') {
        state.charges[0] = { id: 'q1', x: -1.8, y: 0, q: 3 };
        state.charges[1] = { id: 'q2', x: 1.8, y: 0, q: -3 };
      } else if (v === 'same') {
        state.charges[0] = { id: 'q1', x: -1.8, y: 0, q: 3 };
        state.charges[1] = { id: 'q2', x: 1.8, y: 0, q: 3 };
      } else if (v === 'asym') {
        state.charges[0] = { id: 'q1', x: -1.8, y: 0, q: 4 };
        state.charges[1] = { id: 'q2', x: 1.8, y: 0, q: -1 };
      } else if (v === 'single') {
        state.charges[0] = { id: 'q1', x: 0, y: 0, q: 4 };
        state.charges[1] = { id: 'q2', x: 2.2, y: 0, q: 0 };
      }
      q1Input.value = String(state.charges[0].q);
      q2Input.value = String(state.charges[1].q);
      syncLabels();
      draw();
    });

    resetBtn.addEventListener('click', () => {
      presetSel.value = 'dipole';
      state.charges[0] = { id: 'q1', x: -1.8, y: 0, q: 3 };
      state.charges[1] = { id: 'q2', x: 1.8, y: 0, q: -3 };
      state.probe = { x: 0, y: 1.55 };
      q1Input.value = '3';
      q2Input.value = '-3';
      syncLabels();
      draw();
    });

    syncLabels();
    resize();
    if (typeof ResizeObserver !== 'undefined') {
      let rafResize = 0;
      new ResizeObserver(() => {
        if (rafResize) global.cancelAnimationFrame(rafResize);
        rafResize = global.requestAnimationFrame(resize);
      }).observe(canvas.parentElement);
    } else {
      global.addEventListener('resize', resize);
    }
  }

  if (global.VLDC2Viz) {
    global.VLDC2Viz.register('ch21-2d', mountCh212D);
  }
})(window);
