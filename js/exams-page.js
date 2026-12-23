/* ==========================================================================
   Mock Final Exams Page Controller (exams.html)
   Cấu trúc mới PH1026: 12 câu Trắc nghiệm + 2 câu Tự luận
   (Câu 1: Lý thuyết trọng tâm + Câu 2: Bài tập tự luận giải)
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

  function resolveTheoryQuestion(theoryRef, theoryData) {
    if (!theoryRef || !theoryRef.topicId || !theoryData) return null;
    const topics = theoryData.reducedTopics || [];
    const topic = topics.find((t) => t.id === theoryRef.topicId);
    if (!topic) return { missing: true, topicId: theoryRef.topicId, part: theoryRef.part || 'A' };

    const partKey = String(theoryRef.part || 'A').toUpperCase();
    // Support both array of parts or partA/partB fields gracefully
    let partObj = null;
    if (Array.isArray(topic.parts)) {
      partObj =
        topic.parts.find((p) => String(p.label || p.part || p.key || '').toUpperCase().includes(partKey)) ||
        topic.parts[partKey === 'B' ? 1 : 0] ||
        topic.parts[0];
    } else if (partKey === 'B' && (topic.questionB || topic.partB)) {
      partObj = topic.questionB || topic.partB;
    } else if (topic.questionA || topic.partA) {
      partObj = topic.questionA || topic.partA;
    }

    const promptEn = (partObj && (partObj.promptEn || partObj.questionEn || partObj.en)) || topic.promptEn || '';
    const promptVi = (partObj && (partObj.promptVi || partObj.questionVi || partObj.vi)) || topic.promptVi || topic.summaryVi || topic.title || '';
    const answerVi = (partObj && (partObj.answerVi || partObj.solutionVi || partObj.modelAnswerVi)) || topic.answerVi || '';
    const answerEn = (partObj && (partObj.answerEn || partObj.solutionEn || partObj.modelAnswerEn)) || topic.answerEn || '';
    const formulas = (partObj && partObj.keyFormulas) || topic.keyFormulas || topic.formulas || [];
    const chapterId = topic.chapterId || (Array.isArray(topic.chapterIds) && topic.chapterIds[0]) || '';

    return {
      topic,
      topicId: topic.id,
      part: partKey,
      title: topic.title || topic.titleVi || topic.id,
      titleEn: topic.titleEn || '',
      chapterId,
      promptEn,
      promptVi,
      answerVi,
      answerEn,
      formulas
    };
  }

  function renderTheoryCard(tq) {
    if (!tq) return '';
    if (tq.missing) {
      return `
        <article class="exercise-card">
          <div class="exercise-head">
            <div class="exercise-head-left">
              <span class="exercise-code">Câu Tự luận 1 (Lý thuyết)</span>
              <span class="badge badge-warning">Chủ đề ${escapeHtml(tq.topicId)} • Phần ${escapeHtml(tq.part)}</span>
            </div>
            <a class="btn btn-sm" href="theory.html#${encodeURIComponent(tq.topicId)}">Mở trang Lý thuyết ↗</a>
          </div>
          <p class="formula-notes">Chưa tìm thấy nội dung lý thuyết <code>${escapeHtml(tq.topicId)}</code> trong <code>data/theory.json</code>. Vui lòng kiểm tra trang <a href="theory.html">Lý thuyết thi PH1026</a>.</p>
        </article>
      `;
    }

    const formulasHtml = Array.isArray(tq.formulas) && tq.formulas.length
      ? `<div style="margin-top:0.6rem;">
           <strong>Công thức cốt lõi:</strong>
           <ul style="margin-top:0.3rem;">
             ${tq.formulas
               .map((f) => {
                 if (typeof f === 'string') return `<li>${f}</li>`;
                 const label = f.label ? `<strong>${escapeHtml(f.label)}:</strong> ` : '';
                 const tex = f.latex ? `$$${f.latex}$$` : (f.formula || '');
                 return `<li>${label}${tex}</li>`;
               })
               .join('')}
           </ul>
         </div>`
      : '';

    return `
      <article class="exercise-card">
        <div class="exercise-head">
          <div class="exercise-head-left">
            <span class="exercise-code">Câu Tự luận 1 (Lý thuyết)</span>
            <span class="badge badge-accent">${escapeHtml(tq.topicId.toUpperCase())} • Phần ${escapeHtml(tq.part)}</span>
            ${tq.chapterId ? `<span class="badge badge-neutral">${escapeHtml(tq.chapterId.toUpperCase())}</span>` : ''}
          </div>
          <a class="btn btn-sm" href="theory.html#${encodeURIComponent(tq.topicId)}">Xem trong Lý thuyết ↗</a>
        </div>
        <h3 class="exercise-title">${escapeHtml(tq.title)}${tq.titleEn ? ` <span style="font-weight:400;color:var(--text-muted);">(${escapeHtml(tq.titleEn)})</span>` : ''}</h3>
        ${tq.promptVi ? `<div class="exercise-statement"><strong>Đề bài (VI):</strong> ${tq.promptVi}</div>` : ''}
        ${tq.promptEn ? `<div class="exercise-statement" style="margin-top:0.45rem;color:var(--text-secondary);"><strong>Prompt (EN):</strong> ${tq.promptEn}</div>` : ''}
        <div class="exercise-footer">
          <button type="button" class="btn btn-soft btn-sm" data-toggle-exam-sol="exam-theory-sol">Xem đáp án mẫu song ngữ &amp; công thức</button>
        </div>
        <div class="solution-panel" id="exam-theory-sol" hidden>
          ${tq.answerVi ? `<div class="answer-highlight"><strong>Đáp án mẫu (VI):</strong><div>${tq.answerVi}</div></div>` : ''}
          ${tq.answerEn ? `<div class="exercise-en" style="display:block;margin-top:0.5rem;"><strong>Model Answer (EN):</strong><div>${tq.answerEn}</div></div>` : ''}
          ${formulasHtml}
        </div>
      </article>
    `;
  }

  async function init() {
    const { allExercises } = await global.VLDC2Nav.initShell({
      page: 'exams',
      activeChapterId: '__exams__'
    });
    const root = document.getElementById('examsRoot');
    if (!root) return;

    global.VLDC2Theme.applyChapterAccent('#7C3AED');

    const [examCatalog, theoryData] = await Promise.all([
      global.VLDC2Data.loadExams(),
      global.VLDC2Data.loadTheory
        ? global.VLDC2Data.loadTheory().catch(() => ({ reducedTopics: [], classicTopics: [] }))
        : Promise.resolve({ reducedTopics: [], classicTopics: [] })
    ]);

    const exByKey = Object.fromEntries(allExercises.map((e) => [`${e.chapterId}:${e.id}`, e]));
    const allMcqs = allExercises.filter((e) => e.type === 'mcq');
    const allProblems = allExercises.filter((e) => e.type === 'problem');
    const reducedTopics = (theoryData && theoryData.reducedTopics) || [];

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
      const theoryQuestion = spec.theoryRef ? resolveTheoryQuestion(spec.theoryRef, theoryData) : null;
      return {
        id: spec.id,
        title: spec.title,
        subtitle: spec.subtitle,
        durationMin: spec.durationMin || 90,
        mcqs,
        theoryQuestion,
        essays
      };
    }

    function buildRandomExam() {
      const pickedMcqs = shuffle(allMcqs).slice(0, 12);
      const pickedTopic = reducedTopics.length ? shuffle(reducedTopics)[0] : null;
      const pickedPart = Math.random() < 0.5 ? 'A' : 'B';
      const theoryQuestion = pickedTopic
        ? resolveTheoryQuestion({ topicId: pickedTopic.id, part: pickedPart }, theoryData)
        : null;
      const pickedProblem = shuffle(allProblems)[0];
      return {
        id: 'random-' + Date.now(),
        title: 'Đề thi mẫu ngẫu nhiên (12 TN + 1 TL Lý thuyết + 1 TL Bài tập)',
        subtitle: 'Tự động bốc ngẫu nhiên 12 câu trắc nghiệm + 1 câu lý thuyết trọng tâm + 1 bài tập tự luận giải từ toàn bộ ngân hàng PH1026.',
        durationMin: 90,
        mcqs: pickedMcqs,
        theoryQuestion,
        essays: pickedProblem ? [pickedProblem] : []
      };
    }

    function renderListView() {
      stopTimer();
      const specs = (examCatalog && examCatalog.exams) || [];

      root.innerHTML = `
        <section class="hero-card" style="padding:1.5rem;">
          <div class="hero-eyebrow">
            <span class="badge badge-accent">Mục lớn • Ôn thi cuối kì PH1026</span>
            <span class="badge badge-neutral">Cấu trúc mới: 12 TN + 1 TL Lý thuyết + 1 TL Bài tập</span>
          </div>
          <h1>Đề thi mẫu cuối kì Vật lý đại cương 2</h1>
          <p class="hero-lead" style="margin-top:0.5rem;">
            Mỗi đề tổng hợp kiến thức từ cả Điện từ học &amp; Nhiệt học, gồm <strong>12 câu trắc nghiệm</strong> (chọn A–E, chấm điểm tự động) và <strong>2 câu tự luận</strong> (Câu 1: Lý thuyết trọng tâm + Câu 2: Bài tập tự luận giải chi tiết).
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" id="btnGenRandomExam">Tạo đề ngẫu nhiên mới (12 TN + 2 TL)</button>
            <a class="btn" href="exercises.html">Xem kho bài tập theo chủ đề</a>
            <a class="btn" href="theory.html">Xem đề cương lý thuyết</a>
          </div>
          <div class="stats-row">
            <div class="stat-item">
              <span class="stat-value">${specs.length}</span>
              <span class="stat-label">Đề thi mẫu cấu trúc sẵn</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">${allMcqs.length}</span>
              <span class="stat-label">Câu trắc nghiệm PH1026 đã nạp</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">${allProblems.length}</span>
              <span class="stat-label">Bài tự luận PDF sẵn sàng</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">90 phút</span>
              <span class="stat-label">Đồng hồ bấm giờ mô phỏng thi</span>
            </div>
          </div>
        </section>

        <section class="section-block">
          <div class="section-header">
            <div>
              <h2>Danh sách đề thi mẫu chuẩn cấu trúc</h2>
              <p class="section-subtitle">Mỗi đề gồm 12 câu trắc nghiệm từ đề cương PH1026 + 1 câu tự luận lý thuyết + 1 bài tập tự luận giải.</p>
            </div>
          </div>
          <div class="exam-grid">
            ${specs
              .map((spec) => {
                const resolved = resolveExam(spec);
                const tlCount = (resolved.theoryQuestion ? 1 : 0) + resolved.essays.length;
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
                      <span class="badge badge-success">Tự luận: ${tlCount}/2</span>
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
                  const letter = ['A', 'B', 'C', 'D', 'E'][oi] || String(oi + 1);
                  return `
                    <button type="button" class="mcq-option" data-exam-mcq="${idx}" data-choice="${letter}">
                      <span class="mcq-key">${letter}.</span>
                      <span>${opt}</span>
                    </button>
                  `;
                })
                .join('');
              const stepsHtml = (q.steps || [])
                .map((s, si) => `<li class="solution-step"><span class="solution-step-num">Bước ${si + 1}:</span> <span>${s}</span></li>`)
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
                    ${stepsHtml ? `<ol class="solution-steps">${stepsHtml}</ol>` : ''}
                  </div>
                </article>
              `;
            })
            .join('')
        : `<div class="viz-note-box">
            <strong>Phần I — 12 câu Trắc nghiệm (0/12 đã nạp):</strong>
            Không tìm thấy câu hỏi trắc nghiệm trong dữ liệu hiện tại.
          </div>`;

      const theoryHtml = exam.theoryQuestion ? renderTheoryCard(exam.theoryQuestion) : '';

      const essayHtml = exam.essays
        .map((ex, idx) => {
          const stepsHtml = (ex.steps || [])
            .map(
              (s, si) =>
                `<li class="solution-step"><span class="solution-step-num">Bước ${si + 1}:</span> <span>${s}</span></li>`
            )
            .join('');
          const qNum = exam.theoryQuestion ? idx + 2 : idx + 1;
          return `
            <article class="exercise-card">
              <div class="exercise-head">
                <div class="exercise-head-left">
                  <span class="exercise-code">Câu Tự luận ${qNum} (Bài tập giải)</span>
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

      const tlTotal = (exam.theoryQuestion ? 1 : 0) + exam.essays.length;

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
            <span class="badge badge-accent">Chọn A–E • Tổng hợp từ 13 chương</span>
          </div>
          <div class="exercise-list">${mcqHtml}</div>
        </section>

        <section class="section-block">
          <div class="exercise-subsection-head">
            <h2>Phần II: Tự luận (${tlTotal}/2 câu)</h2>
            <span class="badge badge-neutral">Câu 1: Lý thuyết • Câu 2: Bài tập giải</span>
          </div>
          <div class="exercise-list">${theoryHtml}${essayHtml}</div>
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
