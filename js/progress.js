/* ==========================================================================
   Progress Tracker — Lưu tiến độ học tập vào localStorage
   ========================================================================== */
(function (global) {
  const PROGRESS_KEY = 'vldc2_ph1026_progress_v1';

  function loadState() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          chaptersRead: parsed.chaptersRead || {},
          exercisesDone: parsed.exercisesDone || {}
        };
      }
    } catch (_) {}
    return { chaptersRead: {}, exercisesDone: {} };
  }

  function saveState(state) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
    } catch (_) {}
    global.dispatchEvent(new CustomEvent('vldc2:progress-change', { detail: state }));
  }

  function isChapterRead(chapterId) {
    return Boolean(loadState().chaptersRead[chapterId]);
  }

  function toggleChapterRead(chapterId) {
    const state = loadState();
    state.chaptersRead[chapterId] = !state.chaptersRead[chapterId];
    if (!state.chaptersRead[chapterId]) delete state.chaptersRead[chapterId];
    saveState(state);
    return Boolean(state.chaptersRead[chapterId]);
  }

  function isExerciseDone(exerciseKey) {
    return Boolean(loadState().exercisesDone[exerciseKey]);
  }

  function setExerciseDone(exerciseKey, done) {
    const state = loadState();
    if (done) state.exercisesDone[exerciseKey] = true;
    else delete state.exercisesDone[exerciseKey];
    saveState(state);
  }

  function getSummary(meta, allExercises) {
    const state = loadState();
    const readyChapters = (meta.chapters || []).filter((c) => c.status === 'ready');
    const totalChapters = (meta.chapters || []).length;
    const readCount = Object.keys(state.chaptersRead).length;
    const totalExercises = Array.isArray(allExercises) ? allExercises.length : 0;
    const doneExercises = Array.isArray(allExercises)
      ? allExercises.filter((ex) => state.exercisesDone[`${ex.chapterId}:${ex.id}`]).length
      : Object.keys(state.exercisesDone).length;

    const totalUnits = Math.max(1, readyChapters.length + totalExercises);
    const completedUnits = Math.min(totalUnits, readCount + doneExercises);
    const percent = Math.round((completedUnits / totalUnits) * 100);

    return {
      totalChapters,
      readyChaptersCount: readyChapters.length,
      readCount,
      totalExercises,
      doneExercises,
      percent
    };
  }

  global.VLDC2Progress = {
    isChapterRead,
    toggleChapterRead,
    isExerciseDone,
    setExerciseDone,
    getSummary
  };
})(window);
