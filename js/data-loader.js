/* ==========================================================================
   Data Loader — Ưu tiên fetch() trực tiếp JSON (npx serve / HTTP),
   tự động fallback sang window.__VLDC2_BUNDLE__ khi mở trực tiếp file://
   ========================================================================== */
(function (global) {
  const cache = {
    meta: null,
    exams: null,
    theory: null,
    chapters: {},
    exercises: {}
  };

  let usedFileFallback = false;

  async function fetchJsonWithFallback(path, fallbackGetter) {
    const isFileProtocol = global.location && global.location.protocol === 'file:';

    if (!isFileProtocol) {
      try {
        const res = await fetch(path, { cache: 'no-cache' });
        if (res.ok) {
          return await res.json();
        }
      } catch (_) {
        // rơi xuống fallback nếu cần
      }
    }

    const bundle = global.__VLDC2_BUNDLE__;
    if (bundle) {
      const data = fallbackGetter(bundle);
      if (data !== undefined) {
        if (isFileProtocol) usedFileFallback = true;
        return data;
      }
    }

    // Thử fetch lần cuối phòng trường hợp trình duyệt cho phép file://
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Không tải được dữ liệu: ${path} (${res.status})`);
    return await res.json();
  }

  async function loadMeta() {
    if (cache.meta) return cache.meta;
    cache.meta = await fetchJsonWithFallback('data/meta.json', (b) => b.meta);
    return cache.meta;
  }

  async function loadChapter(chapterId) {
    if (cache.chapters[chapterId]) return cache.chapters[chapterId];
    try {
      const data = await fetchJsonWithFallback(
        `data/chapters/${chapterId}.json`,
        (b) => (b.chapters ? b.chapters[chapterId] : undefined)
      );
      cache.chapters[chapterId] = data;
      return data;
    } catch (_) {
      return null;
    }
  }

  async function loadExercises(chapterId) {
    if (cache.exercises[chapterId]) return cache.exercises[chapterId];
    try {
      const data = await fetchJsonWithFallback(
        `data/exercises/${chapterId}.json`,
        (b) => (b.exercises ? b.exercises[chapterId] : undefined)
      );
      cache.exercises[chapterId] = data;
      return data;
    } catch (_) {
      return null;
    }
  }

  async function loadAllAvailableExercises(meta) {
    const m = meta || (await loadMeta());
    const results = [];
    for (const ch of m.chapters) {
      if (ch.status !== 'ready') continue;
      const exFile = await loadExercises(ch.id);
      if (exFile && Array.isArray(exFile.exercises)) {
        for (const item of exFile.exercises) {
          results.push(Object.assign({}, item, {
            chapterId: ch.id,
            chapterNumber: ch.number,
            chapterTitle: ch.title,
            chapterAccent: ch.accent
          }));
        }
      }
    }
    return results;
  }

  async function loadAllAvailableChapters(meta) {
    const m = meta || (await loadMeta());
    const list = [];
    for (const ch of m.chapters) {
      if (ch.status !== 'ready') continue;
      const detail = await loadChapter(ch.id);
      if (detail) list.push(detail);
    }
    return list;
  }

  async function loadExams() {
    if (cache.exams) return cache.exams;
    try {
      cache.exams = await fetchJsonWithFallback('data/exams.json', (b) => b.exams);
      return cache.exams;
    } catch (_) {
      return { exams: [] };
    }
  }

  async function loadTheory() {
    if (cache.theory) return cache.theory;
    try {
      cache.theory = await fetchJsonWithFallback('data/theory.json', (b) => b.theory);
      return cache.theory;
    } catch (_) {
      return { reducedTopics: [], classicTopics: [] };
    }
  }

  global.VLDC2Data = {
    loadMeta,
    loadExams,
    loadTheory,
    loadChapter,
    loadExercises,
    loadAllAvailableExercises,
    loadAllAvailableChapters,
    isUsingFileFallback: () => usedFileFallback
  };
})(window);
