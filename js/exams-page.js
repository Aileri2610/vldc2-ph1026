/* ==========================================================================
   Mock Final Exams Page Controller (exams.html)
   Mỗi đề gồm 12 câu trắc nghiệm + 2 câu tự luận (gom từ tất cả các chương)
   ========================================================================== */
(function (global) {
  const { escapeHtml, renderMathIn } = global.VLDC2Math;

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async function init() {
    const { meta, allExercises } = await global.VLDC2Nav.initShell({
      page: 'exams',
      activeChapterId: '__exams__'
    });
    const root = document.getElementById('examsRoot');
    if (!root) return;

    global.VLDC2Theme.applyChapterAccent('#7C3AED');

    const examCatalog = await global.VLDC2Data.loadExams();
    const exByKey = Object.fromEntries(allExercises.map((e) => [`${e.chapterId}:${e.id}`, e]));
    const allMcqs = allExercises.filter((e) => e.type === 'mcq');
    const emProblems = allExercises.filter((e) => e.type === 'problem' && !['ch18', 'ch19', 'ch20'].includes(e.chapterId));
    const thProblems = allExercises.filter((e) => e.type === 'problem' && ['ch18', 'ch19', 'ch20'].includes(e.chapterId));

    let currentExam = null;
    let timerId = null;
    let remainingSec = 90 * 60;
    let timerRunning = false;

    function formatTime(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function stopTimer() {
      if (timerId) {
        global.clearInterval(timerId);
        timerId = null;
      }
      timerRunning = false;
    }

    function resolveExam(spec) {
      const mcqs = (spec.mcqRefs || []).map((ref) => exByKey[ref]).filter(Boolean);
      const essays = (spec.essayRefs || []).map((ref) => exByKey[ref]).filter(Boolean);
      return {
        id: spec.id,
        title: spec.title,
        subtitle: spec.subtitle,
        durationMin: spec.durationMin || 90,
        mcqs,
        essays
      };
    }

    function buildRandomExam() {
      const pickedMcqs = shuffle(allMcqs).slice(0, 12);
      const pickedEm = shuffle(emProblems)[0];
      const pickedTh = shuffle(thProblems)[0];
      const essays = [pickedEm, pickedTh].filter(Boolean);
      return {
        id: 'random-' + Date.now(),
        title: 'Đề thi mẫu ngẫu nhiên (12 TN + 2 TL)',
        subtitle: 'Tự động bốc ngẫu nhiên từ toàn bộ ngân hàng 13 chương (1 câu Tự luận Điện từ học + 1 câu Tự luận Nhiệt học).',
        durationMin: 90,
        mcqs: pickedMcqs,
        essays
      };
    }

    function renderListView() {
      stopTimer();
      const specs = (examCatalog && examCatalog.exams) || [];

      root.innerHTML = `
        <section class="hero-card" style="padding:1.5rem;">
          <div class="hero-eyebrow">
            <span class="badge badge-accent">Mục lớn • Ôn thi cuối kì PH1026</span>
            <span class="badge badge-neutral">Cấu trúc: 12 câu Trắc nghiệm + 2 câu Tự luận</span>
          </div>
          <h1>Đề thi mẫu cuối kì Vật lý đại cương 2</h1>
          <p class="hero-lead" style="margin-top:0.5rem;">
            Mỗi đề tổng hợp kiến thức từ tất cả 13 chương (Điện từ học &amp; Nhiệt học), gồm <strong>12 câu trắc nghiệm</strong> và <strong>2 câu tự luận</strong> trích từ ngân hàng dữ liệu JSON của môn học.
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" id="btnGenRandomExam">Tạo đề ngẫu nhiên mới (12 TN + 2 TL)</button>
            <a class="btn" href="exercises.html">Xem kho bài tập theo chủ đề</a>
          </div>
          <div class="stats-row">
            <div class="stat-item">
              <span class="stat-value">${specs.length}</span>
              <span class="stat-label">Đề thi mẫu cấu trúc sẵn</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">${allMcqs.length}</span>
              <span class="stat-label">Câu trắc nghiệm đã nạp</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">${emProblems.length + thProblems.length}</span>
              <span class="stat-label">Bài tự luận PDF sẵn sàng</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">90 phút</span>
              <span class="stat-label">Đồng hồ bấm giờ mô phỏng thi</span>
            </div>
          </div>
        </section>

        ${
          allMcqs.length < 12
            ? `<div class="notice-banner notice-banner-warn" style="margin-top:1.15rem;">
                <strong>Trạng thái ngân hàng trắc nghiệm:</strong> Hiện có <strong>${allMcqs.length}</strong> câu trắc nghiệm trong hệ thống (không tự bịa câu hỏi trắc nghiệm). Phần <strong>2 câu tự luận</strong> của mỗi đề đã sẵn sàng đầy đủ từ file PDF PH1026; ngay khi bạn gửi bộ đề trắc nghiệm, 12 câu trắc nghiệm/đề sẽ tự động lấp đầy.
              </div>`
            : ''
        }

        <section class="section-block">
          <div class="section-header">
            <div>
              <h2>Danh sách đề thi mẫu chuẩn cấu trúc</h2>
              <p class="section-subtitle">Mỗi đề kết hợp 1 bài tự luận Điện từ học + 1 bài tự luận Nhiệt học và 12 vị trí câu trắc nghiệm bao phủ đều các chương.</p>
            </div>
          </div>
          <div class="exam-grid">
            ${specs
              .map((spec) => {
                const resolved = resolveExam(spec);
                return `
                  <article class="exam-card">
                    <div class="chapter-card-top">
                      <span class="badge badge-accent">${escapeHtml(spec.code || spec.id)}</span>
                      <span class="badge badge-neutral">${resolved.durationMin} phút</span>
                    </div>
                    <h3>${escapeHtml(spec.title)}</h3>
                    <p style="font-size:0.87rem;">${escapeHtml(spec.subtitle)}</p>
                    <div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-top:auto;">
                      <span class="badge ${resolved.mcqs.length >= 12 ? 'badge-success' : 'badge-warning'}">Trắc nghiệm: ${resolved.mcqs.length}/12</span>
                      <span class="badge badge-success">Tự luận: ${resolved.essays.length}/2</span>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" data-open-exam="${escapeHtml(spec.id)}" style="margin-top:0.4rem;">Mở đề thi này →</button>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>

        <footer class="site-footer" id="examsFooter"></footer>
      `;

      global.VLDC2Nav.renderFooter(document.getElementById('examsFooter'));

      document.getElementById('btnGenRandomExam').addEventListener('click', () => {
        currentExam = buildRandomExam();
        renderExamView(currentExam);
      });

      root.querySelectorAll('[data-open-exam]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const spec = specs.find((s) => s.id === btn.getAttribute('data-open-exam'));
          if (spec) {
            currentExam = resolveExam(spec);
            renderExamView(currentExam);
          }
        });
      });
    }

    function renderExamView(exam) {
      stopTimer();
      remainingSec = (exam.durationMin || 90) * 60;
      const userChoices = {};

      const mcqHtml = exam.mcqs.length
        ? exam.mcqs
            .map((q, idx) => {
              const opts = (q.options || [])
                .map((opt, oi) => {
                  const letter = ['A', 'B', 'C', 'D'][oi] || String(oi + 1);
                  return `
                    <button type="button" class="mcq-option" data-exam-mcq="${idx}" data-choice="${letter}">
                      <span class="mcq-key">${letter}.</span>
                      <span>${opt}</span>
                    </button>
                  `;
                })
                .join('');
              return `
                <article class="exercise-card" id="exam-mcq-${idx}">
                  <div class="exercise-head">
                    <div class="exercise-head-left">
                      <span class="exercise-code">Câu ${idx + 1}</span>
                      <span class="badge badge-neutral">Ch.${escapeHtml(q.chapterNumber)}</span>
                    </div>
                  </div>
                  <div class="exercise-statement">${q.statementVi}</div>
                  <div class="mcq-options">${opts}</div>
                  <div class="solution-panel" id="exam-mcq-sol-${idx}" hidden>
                    <div class="answer-highlight"><strong>Đáp án đúng:</strong> ${escapeHtml(q.correctOption || '')} — ${q.answer || ''}</div>
                  </div>
                </article>
              `;
            })
            .join('')
        : `<div class="viz-note-box">
            <strong>Phần I — 12 câu Trắc nghiệm (0/12 đã nạp):</strong>
            Khung đề đã sẵn sàng chấm điểm tự động cho 12 câu trắc nghiệm. Khi bạn gửi bộ đề trắc nghiệm PH1026, các câu hỏi sẽ được phân loại về từng chương và tự động nạp đủ 12 câu vào phần này.
          </div>`;

      const essayHtml = exam.essays
        .map((ex, idx) => {
          const stepsHtml = (ex.steps || [])
            .map(
              (s, si) =>
                `<li class="solution-step"><span class="solution-step-num">Bước ${si + 1}:</span> <span>${s}</span></li>`
            )
            .join('');
          return `
            <article class="exercise-card">
              <div class="exercise-head">
                <div class="exercise-head-left">
                  <span class="exercise-code">Câu Tự luận ${idx + 1}</span>
                  <span class="badge badge-accent">Ch.${escapeHtml(ex.chapterNumber)} • Bài ${escapeHtml(ex.code)}</span>
                </div>
                <a class="btn btn-sm" href="chapter.html?id=${encodeURIComponent(ex.chapterId)}#ex-${encodeURIComponent(ex.id)}">Về Chương ${escapeHtml(ex.chapterNumber)} ↗</a>
              </div>
              <h3 class="exercise-title">${escapeHtml(ex.title)}</h3>
              <div class="exercise-statement">${ex.statementVi}</div>
              ${ex.figure && ex.figure.svg ? `<figure class="exercise-figure">${ex.figure.svg}</figure>` : ''}
              <div class="exercise-footer">
                <button type="button" class="btn btn-soft btn-sm" data-toggle-exam-sol="exam-essay-sol-${idx}">Xem đáp án &amp; lời giải từng bước</button>
              </div>
              <div class="solution-panel" id="exam-essay-sol-${idx}" hidden>
                <div class="answer-highlight"><strong>Đáp án:</strong> ${ex.answer}</div>
                <ol class="solution-steps">${stepsHtml}</ol>
              </div>
            </article>
          `;
        })
        .join('');

      root.innerHTML = `
        <div class="exam-timer-bar">
          <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="btnBackToExamList">← Danh sách đề</button>
            <strong>${escapeHtml(exam.title)}</strong>
          </div>
          <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
            <span class="badge badge-accent" id="examTimerDisplay" style="font-family:var(--font-mono);font-size:0.86rem;">⏱ ${formatTime(remainingSec)}</span>
            <button type="button" class="btn btn-sm" id="btnToggleTimer">Bắt đầu bấm giờ</button>
            ${exam.mcqs.length ? '<button type="button" class="btn btn-primary btn-sm" id="btnGradeExam">Chấm điểm TN</button>' : ''}
          </div>
        </div>

        <div id="examGradeSummary"></div>

        <section class="section-block" style="margin-top:0.5rem;">
          <div class="exercise-subsection-head">
            <h2>Phần I: Trắc nghiệm (${exam.mcqs.length}/12 câu)</h2>
            <span class="badge badge-accent">Tổng hợp từ 13 chương</span>
          </div>
          <div class="exercise-list">${mcqHtml}</div>
        </section>

        <section class="section-block">
          <div class="exercise-subsection-head">
            <h2>Phần II: Tự luận (${exam.essays.length}/2 câu)</h2>
            <span class="badge badge-neutral">1 câu Điện từ học + 1 câu Nhiệt học</span>
          </div>
          <div class="exercise-list">${essayHtml}</div>
        </section>

        <footer class="site-footer" id="examsFooter"></footer>
      `;

      global.VLDC2Nav.renderFooter(document.getElementById('examsFooter'));
      renderMathIn(root);

      document.getElementById('btnBackToExamList').addEventListener('click', renderListView);

      const timerDisplay = document.getElementById('examTimerDisplay');
      const timerBtn = document.getElementById('btnToggleTimer');
      timerBtn.addEventListener('click', () => {
        if (timerRunning) {
          stopTimer();
          timerBtn.textContent = 'Tiếp tục';
        } else {
          timerRunning = true;
          timerBtn.textContent = 'Tạm dừng';
          timerId = global.setInterval(() => {
            if (remainingSec > 0) {
              remainingSec--;
              timerDisplay.textContent = `⏱ ${formatTime(remainingSec)}`;
            } else {
              stopTimer();
              timerDisplay.textContent = '⏱ Hết giờ!';
            }
          }, 1000);
        }
      });

      root.querySelectorAll('[data-exam-mcq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = btn.getAttribute('data-exam-mcq');
          const ch = btn.getAttribute('data-choice');
          userChoices[idx] = ch;
          root.querySelectorAll(`[data-exam-mcq="${idx}"]`).forEach((b) => b.classList.remove('is-selected'));
          btn.classList.add('is-selected');
        });
      });

      const gradeBtn = document.getElementById('btnGradeExam');
      if (gradeBtn) {
        gradeBtn.addEventListener('click', () => {
          let score = 0;
          exam.mcqs.forEach((q, idx) => {
            const chosen = userChoices[idx];
            const correct = q.correctOption;
            if (chosen && chosen === correct) score++;
            root.querySelectorAll(`[data-exam-mcq="${idx}"]`).forEach((b) => {
              const c = b.getAttribute('data-choice');
              b.classList.remove('is-selected', 'is-correct', 'is-wrong');
              if (c === correct) b.classList.add('is-correct');
              else if (c === chosen) b.classList.add('is-wrong');
            });
            const sol = document.getElementById(`exam-mcq-sol-${idx}`);
            if (sol) {
              sol.hidden = false;
              renderMathIn(sol);
            }
          });
          document.getElementById('examGradeSummary').innerHTML = `
            <div class="answer-highlight">
              <strong>Kết quả phần Trắc nghiệm:</strong> Bạn trả lời đúng <strong>${score}/${exam.mcqs.length}</strong> câu. Hãy đối chiếu tiếp lời giải phần Tự luận bên dưới!
            </div>
          `;
        });
      }

      root.querySelectorAll('[data-toggle-exam-sol]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const panel = document.getElementById(btn.getAttribute('data-toggle-exam-sol'));
          if (!panel) return;
          const willShow = panel.hidden;
          panel.hidden = !willShow;
          btn.textContent = willShow ? 'Ẩn đáp án & lời giải' : 'Xem đáp án & lời giải từng bước';
          if (willShow) renderMathIn(panel);
        });
      });
    }

    renderListView();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
