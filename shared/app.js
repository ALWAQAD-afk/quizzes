(function () {
  'use strict';

  var LETTERS = ['أ', 'ب', 'ج', 'د'];
  var questions = window.QUIZ_QUESTIONS;
  var meta = window.QUIZ_META || {};
  var STORAGE_KEY = meta.storageKey || 'quiz_v2';
  var DATA_VERSION = meta.dataVersion || 1;
  var THEME_KEY = 'quiz_theme';
  var FONT_KEY = 'quiz_font_scale';
  var ALL_TOTAL = Array.isArray(questions) ? questions.length : 0;
  var DEFAULT_COUNT = Math.min(100, ALL_TOTAL);
  var QUESTION_BY_ID = {};

  var state = null;
  var savedAttempt = null;
  var currentQid = null;
  var mapFilter = 'all';
  var showOnlyErrors = false;
  var saveTimer = null;
  var toastTimer = null;
  var observer = null;
  var fontScale = 1;

  var setupPanel = document.getElementById('setupPanel');
  var pageTitle = document.getElementById('pageTitle');
  var setupSubject = document.getElementById('setupSubject');
  var setupTotal = document.getElementById('setupTotal');
  var setupUnits = document.getElementById('setupUnits');
  var startForm = document.getElementById('startForm');
  var resumeCard = document.getElementById('resumeCard');
  var resumeInfo = document.getElementById('resumeInfo');
  var resumeBtn = document.getElementById('resumeBtn');
  var newFromResumeBtn = document.getElementById('newFromResumeBtn');
  var shuffleToggle = document.getElementById('shuffleToggle');
  var examHead = document.getElementById('examHead');
  var examTitle = document.getElementById('examTitle');
  var metaMode = document.getElementById('metaMode');
  var metaCount = document.getElementById('metaCount');
  var metaUnits = document.getElementById('metaUnits');
  var quizEl = document.getElementById('quiz');
  var counterEl = document.getElementById('counter');
  var progressBar = document.getElementById('progressBar');
  var progressFill = document.getElementById('progressFill');
  var submitBtn = document.getElementById('submitBtn');
  var resetBtn = document.getElementById('resetBtn');
  var mapBtn = document.getElementById('mapBtn');
  var themeBtn = document.getElementById('themeBtn');
  var fontMinus = document.getElementById('fontMinus');
  var fontPlus = document.getElementById('fontPlus');
  var resultPanel = document.getElementById('resultPanel');
  var dataError = document.getElementById('dataError');
  var saveStatus = document.getElementById('saveStatus');
  var mapDialog = document.getElementById('mapDialog');
  var mapClose = document.getElementById('mapClose');
  var mapGrid = document.getElementById('mapGrid');
  var mapFilters = document.querySelector('.map-filters');
  var nextUnansweredBtn = document.getElementById('nextUnansweredBtn');
  var wrongFilter = document.getElementById('wrongFilter');
  var legendResult = document.getElementById('legendResult');
  var submitDialog = document.getElementById('submitDialog');
  var submitDialogTitle = document.getElementById('submitDialogTitle');
  var submitDialogBody = document.getElementById('submitDialogBody');
  var goFirstUnanswered = document.getElementById('goFirstUnanswered');
  var confirmSubmit = document.getElementById('confirmSubmit');
  var cancelSubmit = document.getElementById('cancelSubmit');
  var toastEl = document.getElementById('toast');

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[character];
    });
  }

  function has(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function hasAnswer(id) {
    return !!state && has(state.answers, id) && typeof state.answers[id] === 'number';
  }

  function getStatus(q) {
    if (!hasAnswer(q.id)) {
      return 'unanswered';
    }
    return state.answers[q.id] === q.answerIndex ? 'correct' : 'wrong';
  }

  function displayStatus(q) {
    if (!hasAnswer(q.id)) {
      return 'unanswered';
    }
    if (state.submitted || state.mode === 'practice') {
      return getStatus(q);
    }
    return 'answered';
  }

  function statusLabel(status) {
    return {
      unanswered: 'غير مجاب',
      answered: 'مجاب',
      correct: 'صحيح',
      wrong: 'خطأ'
    }[status] || status;
  }

  function answeredCount() {
    if (!state) {
      return 0;
    }
    var count = 0;
    state.order.forEach(function (id) {
      if (hasAnswer(id)) {
        count += 1;
      }
    });
    return count;
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function scrollToEl(el, focus) {
    if (!el) {
      return;
    }
    try {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    } catch (error) {
      el.scrollIntoView();
    }
    if (focus) {
      window.setTimeout(function () {
        try {
          el.focus({ preventScroll: true });
        } catch (error) {
          el.focus();
        }
      }, prefersReducedMotion() ? 0 : 350);
    }
  }

  function showToast(message) {
    if (!toastEl) {
      return;
    }
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function closeDialog(dialog) {
    if (!dialog) {
      return;
    }
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function validateQuestions(list) {
    if (!Array.isArray(list) || list.length < 1) {
      return false;
    }
    var seen = {};
    for (var i = 0; i < list.length; i += 1) {
      var q = list[i];
      if (!q || typeof q.id !== 'number' || seen[q.id]) {
        return false;
      }
      seen[q.id] = true;
      if (typeof q.section !== 'string' || !q.section) {
        return false;
      }
      if (typeof q.question !== 'string' || !q.question) {
        return false;
      }
      if (!Array.isArray(q.options) || q.options.length !== 4) {
        return false;
      }
      for (var j = 0; j < q.options.length; j += 1) {
        if (typeof q.options[j] !== 'string' || !q.options[j]) {
          return false;
        }
      }
      if (
        typeof q.answerIndex !== 'number' ||
        Math.floor(q.answerIndex) !== q.answerIndex ||
        q.answerIndex < 0 ||
        q.answerIndex > 3
      ) {
        return false;
      }
      if (typeof q.explanation !== 'string' || !q.explanation) {
        return false;
      }
    }
    return true;
  }

  function migrateLegacyState(saved) {
    var order = questions.map(function (q) { return q.id; });
    var answers = {};
    if (saved.answers && typeof saved.answers === 'object') {
      Object.keys(saved.answers).forEach(function (key) {
        var id = parseInt(key, 10);
        var value = saved.answers[key];
        if (
          QUESTION_BY_ID[id] &&
          typeof value === 'number' &&
          Math.floor(value) === value &&
          value >= 0 &&
          value <= 3
        ) {
          answers[id] = value;
        }
      });
    }
    var submitted = saved.submitted === true;
    if (!submitted && !Object.keys(answers).length) {
      return null;
    }
    return {
      version: 2,
      dataVersion: DATA_VERSION,
      started: true,
      submitted: submitted,
      mode: 'exam',
      count: order.length,
      shuffle: false,
      order: order,
      answers: answers,
      flags: {},
      startedAt: Date.now(),
      submittedAt: submitted ? Date.now() : null,
      lastResult: null
    };
  }

  function loadSavedState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') {
        return null;
      }
      if (saved.version !== 2) {
        return migrateLegacyState(saved);
      }
      if (saved.dataVersion !== DATA_VERSION || !Array.isArray(saved.order)) {
        return null;
      }
      var order = [];
      saved.order.forEach(function (id) {
        if (QUESTION_BY_ID[id] && order.indexOf(id) === -1) {
          order.push(id);
        }
      });
      if (!order.length) {
        return null;
      }
      var answers = {};
      if (saved.answers && typeof saved.answers === 'object') {
        Object.keys(saved.answers).forEach(function (key) {
          var id = parseInt(key, 10);
          var value = saved.answers[key];
          if (
            QUESTION_BY_ID[id] &&
            order.indexOf(id) !== -1 &&
            typeof value === 'number' &&
            Math.floor(value) === value &&
            value >= 0 &&
            value <= 3
          ) {
            answers[id] = value;
          }
        });
      }
      var flags = {};
      if (saved.flags && typeof saved.flags === 'object') {
        Object.keys(saved.flags).forEach(function (key) {
          var id = parseInt(key, 10);
          if (QUESTION_BY_ID[id] && order.indexOf(id) !== -1 && saved.flags[key]) {
            flags[id] = true;
          }
        });
      }
      return {
        version: 2,
        dataVersion: DATA_VERSION,
        started: true,
        submitted: saved.submitted === true,
        mode: saved.mode === 'practice' ? 'practice' : 'exam',
        count: order.length,
        shuffle: saved.shuffle === true,
        order: order,
        answers: answers,
        flags: flags,
        startedAt: typeof saved.startedAt === 'number' ? saved.startedAt : Date.now(),
        submittedAt: typeof saved.submittedAt === 'number' ? saved.submittedAt : null,
        lastResult: saved.lastResult && typeof saved.lastResult === 'object' ? saved.lastResult : null
      };
    } catch (error) {
      return null;
    }
  }

  function saveState() {
    if (!state) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // تبقى الإجابات في الذاكرة إذا كان التخزين المحلي غير متاح.
    }
    showSaved();
  }

  function clearSavedState() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // لا يلزم إجراء إضافي.
    }
  }

  function showSaved() {
    if (!saveStatus) {
      return;
    }
    saveStatus.textContent = 'تم الحفظ تلقائيًا';
    saveStatus.classList.add('visible');
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      saveStatus.classList.remove('visible');
    }, 2200);
  }

  function mulberry32(seed) {
    return function () {
      var t = seed += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleArray(list, seed) {
    var rand = mulberry32(seed);
    for (var i = list.length - 1; i > 0; i -= 1) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function applyTheme(theme) {
    var next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    if (themeBtn) {
      themeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
      themeBtn.setAttribute('aria-label', next === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
      themeBtn.setAttribute('title', next === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي');
    }
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', next === 'dark' ? '#121212' : '#f3f3f3');
    }
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      // لا يلزم إجراء إضافي.
    }
  }

  function initTheme() {
    var saved = null;
    try {
      saved = window.localStorage.getItem(THEME_KEY);
    } catch (error) {
      saved = null;
    }
    var theme = saved === 'dark' || saved === 'light'
      ? saved
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    applyTheme(theme);
  }

  function applyFont(scale, silent) {
    var next = Math.max(0.9, Math.min(1.3, Math.round(scale * 10) / 10));
    fontScale = next;
    document.documentElement.style.setProperty('--font-scale', String(next));
    try {
      window.localStorage.setItem(FONT_KEY, String(next));
    } catch (error) {
      // لا يلزم إجراء إضافي.
    }
    if (!silent) {
      showToast('حجم الخط: ' + Math.round(next * 100) + '%');
    }
  }

  function initFont() {
    var saved = null;
    try {
      saved = window.localStorage.getItem(FONT_KEY);
    } catch (error) {
      saved = null;
    }
    var parsed = parseFloat(saved);
    applyFont(isNaN(parsed) ? 1 : parsed, true);
  }

  function setFormValue(name, value) {
    var input = startForm.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (input && !input.disabled) {
      input.checked = true;
      return true;
    }
    return false;
  }

  function readSettings() {
    var modeEl = startForm.querySelector('input[name="mode"]:checked');
    var countEl = startForm.querySelector('input[name="count"]:checked');
    return {
      mode: modeEl ? modeEl.value : 'exam',
      count: countEl ? parseInt(countEl.value, 10) : DEFAULT_COUNT,
      shuffle: shuffleToggle ? shuffleToggle.checked : true
    };
  }

  function uniqueUnitCount() {
    var units = {};
    if (!Array.isArray(questions)) {
      return 0;
    }
    questions.forEach(function (q) {
      units[q.unitLabel || q.section] = true;
    });
    return Object.keys(units).length;
  }

  function renderSetupMeta() {
    if (pageTitle) {
      pageTitle.textContent = meta.title || 'اختبار';
    }
    if (setupSubject) {
      setupSubject.textContent = meta.subject ? 'المادة: ' + meta.subject : '';
      setupSubject.classList.toggle('hidden', !meta.subject);
    }
    if (setupTotal) {
      setupTotal.textContent = 'بنك الأسئلة: ' + ALL_TOTAL;
    }
    if (setupUnits) {
      setupUnits.textContent = uniqueUnitCount() + ' وحدات';
    }
  }

  function showSetup(saved) {
    state = null;
    currentQid = null;
    showOnlyErrors = false;
    mapFilter = 'all';
    setupPanel.classList.remove('hidden');
    renderSetupMeta();
    examHead.classList.add('hidden');
    resultPanel.classList.add('hidden');
    resultPanel.innerHTML = '';
    quizEl.innerHTML = '';
    dataError.classList.add('hidden');
    saveStatus.classList.remove('visible');

    if (saved && saved.started && !saved.submitted) {
      savedAttempt = saved;
      resumeCard.classList.remove('hidden');
      var answered = Object.keys(saved.answers).length;
      resumeInfo.textContent = 'أجبت عن ' + answered + ' من ' + saved.order.length +
        ' سؤالًا في نمط ' + (saved.mode === 'practice' ? 'التدريب' : 'الاختبار') + '.';
      setFormValue('mode', saved.mode);
      if (!setFormValue('count', String(saved.order.length))) {
        setFormValue('count', String(DEFAULT_COUNT));
      }
      shuffleToggle.checked = saved.shuffle;
    } else {
      savedAttempt = null;
      resumeCard.classList.add('hidden');
    }
    updateTopbar();
  }

  function startAttempt(settings) {
    savedAttempt = null;
    var mode = settings.mode === 'practice' ? 'practice' : 'exam';
    var shuffled = settings.order ? false : settings.shuffle !== false;
    var ids;

    if (settings.order && settings.order.length) {
      ids = settings.order.slice();
    } else {
      ids = questions.map(function (q) { return q.id; });
      if (shuffled) {
        ids = shuffleArray(ids, Date.now());
      }
      var count = Math.max(1, Math.min(settings.count || DEFAULT_COUNT, ids.length));
      ids = ids.slice(0, count);
    }

    state = {
      version: 2,
      dataVersion: DATA_VERSION,
      started: true,
      submitted: false,
      mode: mode,
      count: ids.length,
      shuffle: shuffled,
      order: ids,
      answers: {},
      flags: {},
      startedAt: Date.now(),
      submittedAt: null,
      lastResult: null
    };
    currentQid = ids[0];
    mapFilter = 'all';
    showOnlyErrors = false;
    saveState();
    renderAll();
    scrollToEl(examHead, false);
  }

  function renderAll() {
    if (!state) {
      return;
    }
    setupPanel.classList.add('hidden');
    examHead.classList.remove('hidden');
    dataError.classList.add('hidden');
    if (!currentQid && state.order.length) {
      currentQid = state.order[0];
    }
    renderExamHead();
    renderQuiz();
    renderResult();
    updateTopbar();
    updateMap();
    setupObserver();
  }

  function renderExamHead() {
    examTitle.textContent = meta.title || 'اختبار';
    metaMode.textContent = 'النمط: ' + (state.mode === 'practice' ? 'تدريب' : 'اختبار');
    metaCount.textContent = 'عدد الأسئلة: ' + state.order.length;
    var units = {};
    state.order.forEach(function (id) {
      var q = QUESTION_BY_ID[id];
      units[q.unitLabel || q.section] = true;
    });
    metaUnits.textContent = 'الوحدات: ' + Object.keys(units).length;
  }

  function updateTopbar() {
    var total = state ? state.order.length : ALL_TOTAL;
    var answered = state ? answeredCount() : 0;
    var percent = total ? Math.round((answered / total) * 100) : 0;
    counterEl.textContent = answered + ' / ' + total;
    progressFill.style.width = percent + '%';
    progressBar.setAttribute('aria-valuenow', String(percent));
    progressBar.setAttribute('aria-valuetext', answered + ' من ' + total + ' سؤالًا');
    document.title = state
      ? answered + '/' + total + ' — ' + (meta.title || 'اختبار')
      : (meta.title || 'اختبار');
    submitBtn.disabled = !state || state.submitted;
    resetBtn.disabled = !state;
    mapBtn.disabled = !state;
    submitBtn.textContent = state && state.mode === 'practice' ? 'إنهاء' : 'تسليم';
  }

  function setupObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (!('IntersectionObserver' in window) || !quizEl) {
      return;
    }
    observer = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (entry) { return entry.isIntersecting; });
      if (!visible.length) {
        return;
      }
      visible.sort(function (a, b) {
        return Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top);
      });
      var id = parseInt(visible[0].target.getAttribute('data-qid'), 10);
      if (id && id !== currentQid) {
        currentQid = id;
        if (!mapDialog.open) {
          updateMap();
        }
      }
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });

    var els = quizEl.querySelectorAll('.question');
    Array.prototype.forEach.call(els, function (el) {
      observer.observe(el);
    });
  }
  function renderQuiz() {
    var html = '';
    state.order.forEach(function (id, index) {
      html += renderQuestion(QUESTION_BY_ID[id], index);
    });
    quizEl.innerHTML = html;
  }

  function renderQuestion(q, index) {
    var selected = hasAnswer(q.id) ? state.answers[q.id] : null;
    var status = displayStatus(q);
    var actual = getStatus(q);
    var reveal = state.submitted || (state.mode === 'practice' && hasAnswer(q.id));
    var locked = reveal;
    var flagged = !!state.flags[q.id];
    var optionsHtml = '';

    q.options.forEach(function (option, optionIndex) {
      var checked = selected === optionIndex ? ' checked' : '';
      var disabled = locked ? ' disabled' : '';
      var extra = '';
      if (reveal) {
        if (optionIndex === q.answerIndex) {
          extra += ' correct-answer';
        } else if (selected === optionIndex) {
          extra += ' wrong-answer';
        }
      }
      optionsHtml +=
        '<label class="option' + (selected === optionIndex ? ' selected' : '') + (locked ? ' locked' : '') + extra + '">' +
          '<input type="radio" name="q_' + q.id + '" value="' + optionIndex + '" data-qid="' + q.id + '"' + checked + disabled + '>' +
          '<span class="option-letter" aria-hidden="true">' + LETTERS[optionIndex] + '</span>' +
          '<span class="option-text">' + escapeHtml(option) + '</span>' +
        '</label>';
    });

    var unit = q.unitLabel || q.section;
    return '<article class="question" id="q-' + q.id + '" data-qid="' + q.id + '" data-status="' + status +
      '" data-flagged="' + (flagged ? 'true' : 'false') + '" tabindex="-1">' +
        '<div class="question-head">' +
          '<span class="q-number" dir="ltr">' + (index + 1) + '.</span>' +
          '<div class="q-main">' +
            '<span class="q-unit">' + escapeHtml(unit) + '</span>' +
            '<span class="q-text" id="q-' + q.id + '-text">' + escapeHtml(q.question) + '</span>' +
          '</div>' +
          '<button type="button" class="flag-btn" data-flag="' + q.id + '" aria-pressed="' + (flagged ? 'true' : 'false') +
            '" aria-label="تعليم السؤال للمراجعة" title="تعليم للمراجعة">' + (flagged ? '★' : '☆') + '</button>' +
        '</div>' +
        '<div class="options" role="radiogroup" aria-labelledby="q-' + q.id + '-text">' + optionsHtml + '</div>' +
        (reveal ? renderFeedback(q, actual) : '') +
      '</article>';
  }

  function renderFeedback(q, status) {
    var html = '<div class="feedback ' + status + '" id="feedback-' + q.id + '" tabindex="-1">';
    if (status === 'correct') {
      html += '<p class="status correct">✓ الإجابة صحيحة.</p>';
    } else if (status === 'wrong') {
      html += '<p class="status wrong">✗ الإجابة خاطئة.</p>';
      html += '<p>إجابتك: ' + escapeHtml(q.options[state.answers[q.id]]) + '</p>';
    } else {
      html += '<p class="status unanswered">— لم تُجب عن هذا السؤال.</p>';
    }
    html += '<p>الإجابة الصحيحة: ' + escapeHtml(q.options[q.answerIndex]) + '</p>';
    html += '<p>التعليل: ' + escapeHtml(q.explanation) + '</p>';
    html += '<p class="feedback-meta"><a class="report-link" href="' + reportUrl(q) +
      '" target="_blank" rel="noopener">أبلغ عن خطأ في هذا السؤال</a></p>';
    html += '</div>';
    return html;
  }

  function currentExamPath() {
    if (meta.examPath) {
      return String(meta.examPath).replace(/^\/+|\/+$/g, '');
    }
    var path = window.location && window.location.pathname ? window.location.pathname : '';
    return path.replace(/^\/+|\/+$/g, '').replace(/\/index\.html$/, '');
  }

  function reportUrl(q) {
    var repo = meta.repo || 'ALWAQAD-afk/quizzes';
    var path = currentExamPath();
    var title = '[خطأ سؤال] ' + (meta.title || 'اختبار') + ' — سؤال ' + q.id;
    var lines = [
      '**الاختبار:** ' + (meta.title || ''),
      '**الرابط:** https://alwaqad-afk.github.io/quizzes/' + path + '/',
      '**رقم السؤال:** ' + q.id,
      '**الوحدة:** ' + (q.unitLabel || q.section),
      '**الموضوع:** ' + (q.topic || ''),
      '**نص السؤال:** ' + q.question,
      '**الخيارات:**'
    ];
    q.options.forEach(function (option, index) {
      lines.push('- ' + LETTERS[index] + ') ' + option);
    });
    lines.push('**الإجابة المعتمدة حاليًا:** ' + LETTERS[q.answerIndex] + ') ' + q.options[q.answerIndex]);
    lines.push('**التعليل الحالي:** ' + q.explanation);
    lines.push('');
    lines.push('**التصحيح المقترح:**');
    lines.push('');
    lines.push('**الدليل أو المصدر:**');
    return 'https://github.com/' + repo + '/issues/new?title=' +
      encodeURIComponent(title) + '&body=' + encodeURIComponent(lines.join('\n'));
  }

  function updateQuestionState(qid) {
    var el = document.getElementById('q-' + qid);
    if (el) {
      el.setAttribute('data-status', displayStatus(QUESTION_BY_ID[qid]));
    }
  }

  function rerenderQuestion(qid) {
    var el = document.getElementById('q-' + qid);
    if (!el) {
      return;
    }
    var index = state.order.indexOf(qid);
    var wrapper = document.createElement('div');
    wrapper.innerHTML = renderQuestion(QUESTION_BY_ID[qid], index);
    var newEl = wrapper.firstElementChild;
    el.parentNode.replaceChild(newEl, el);
    var feedback = newEl.querySelector('.feedback');
    if (feedback) {
      window.setTimeout(function () {
        try {
          feedback.focus({ preventScroll: true });
        } catch (error) {
          feedback.focus();
        }
      }, 0);
    }
    updateTopbar();
    updateMap();
  }

  function updateMap() {
    if (!state) {
      mapGrid.innerHTML = '';
      return;
    }
    var resultMode = state.submitted || state.mode === 'practice';
    if (!resultMode && mapFilter === 'wrong') {
      mapFilter = 'all';
    }
    wrongFilter.classList.toggle('hidden', !resultMode);
    legendResult.classList.toggle('hidden', !resultMode);

    var chips = mapFilters.querySelectorAll('.chip');
    Array.prototype.forEach.call(chips, function (chip) {
      chip.classList.toggle('active', chip.getAttribute('data-filter') === mapFilter);
    });

    var html = '';
    state.order.forEach(function (id, index) {
      var q = QUESTION_BY_ID[id];
      var status = displayStatus(q);
      var flagged = !!state.flags[id];
      if (
        (mapFilter === 'unanswered' && status !== 'unanswered') ||
        (mapFilter === 'flagged' && !flagged) ||
        (mapFilter === 'wrong' && status !== 'wrong')
      ) {
        return;
      }
      var classes = 'map-cell ' + status + (flagged ? ' flagged' : '') + (id === currentQid ? ' current' : '');
      var label = 'السؤال ' + (index + 1) + ': ' + statusLabel(status) + (flagged ? '، معلّم للمراجعة' : '');
      html += '<button type="button" class="' + classes + '" data-map-id="' + id + '" aria-label="' +
        escapeHtml(label) + '"' + (id === currentQid ? ' aria-current="true"' : '') + '>' + (index + 1) + '</button>';
    });

    if (!html) {
      html = '<p class="map-empty">لا توجد أسئلة تطابق هذا التصفية.</p>';
    }
    mapGrid.innerHTML = html;
  }

  function goToQuestion(id) {
    var el = document.getElementById('q-' + id);
    if (!el) {
      return;
    }
    currentQid = id;
    scrollToEl(el, true);
    updateMap();
  }

  function goNextUnanswered() {
    if (!state) {
      return;
    }
    var start = currentQid ? state.order.indexOf(currentQid) : -1;
    for (var step = 1; step <= state.order.length; step += 1) {
      var index = (start + step) % state.order.length;
      if (index < 0) {
        index += state.order.length;
      }
      var id = state.order[index];
      if (!hasAnswer(id)) {
        goToQuestion(id);
        return;
      }
    }
    showToast('لا توجد أسئلة غير مجابة.');
  }

  function firstUnanswered() {
    if (!state) {
      return null;
    }
    for (var i = 0; i < state.order.length; i += 1) {
      if (!hasAnswer(state.order[i])) {
        return state.order[i];
      }
    }
    return null;
  }

  function openMap() {
    if (!state) {
      return;
    }
    updateMap();
    if (typeof mapDialog.showModal === 'function') {
      if (!mapDialog.open) {
        mapDialog.showModal();
      }
    } else {
      mapDialog.setAttribute('open', '');
    }
    var first = mapGrid.querySelector('button');
    if (first) {
      first.focus();
    } else {
      mapClose.focus();
    }
  }

  function toggleFlag(qid) {
    if (!state || !qid) {
      return;
    }
    state.flags[qid] = !state.flags[qid];
    saveState();
    var flagged = !!state.flags[qid];
    var article = document.getElementById('q-' + qid);
    var btn = article ? article.querySelector('[data-flag]') : null;
    if (article) {
      article.setAttribute('data-flagged', flagged ? 'true' : 'false');
    }
    if (btn) {
      btn.setAttribute('aria-pressed', flagged ? 'true' : 'false');
      btn.textContent = flagged ? '★' : '☆';
    }
    updateMap();
    showToast(flagged ? 'تم تعليم السؤال للمراجعة.' : 'تم إلغاء تعليم السؤال.');
  }
  function openSubmitDialog() {
    if (!state || state.submitted) {
      return;
    }
    var total = state.order.length;
    var answered = answeredCount();
    var unanswered = total - answered;
    var flagged = 0;
    Object.keys(state.flags).forEach(function (id) {
      if (state.flags[id]) {
        flagged += 1;
      }
    });

    var html = '<p>أجبت عن <strong>' + answered + '</strong> من <strong>' + total + '</strong> سؤالًا.</p>';
    if (unanswered > 0) {
      html += '<p class="warn">غير مجاب: <strong>' + unanswered + '</strong> سؤالًا.</p>';
    }
    if (flagged > 0) {
      html += '<p>معلّم للمراجعة: <strong>' + flagged + '</strong> سؤالًا.</p>';
    }
    if (unanswered === 0) {
      html += '<p class="ok">كل الأسئلة مجابة. أنت جاهز للتسليم.</p>';
    }
    submitDialogBody.innerHTML = html;
    submitDialogTitle.textContent = state.mode === 'practice' ? 'إنهاء جلسة التدريب' : 'تسليم الاختبار';
    confirmSubmit.textContent = state.mode === 'practice' ? 'إنهاء وعرض النتيجة' : 'تسليم';
    goFirstUnanswered.disabled = unanswered === 0;

    if (typeof submitDialog.showModal === 'function') {
      if (!submitDialog.open) {
        submitDialog.showModal();
      }
    } else {
      submitDialog.setAttribute('open', '');
    }
    confirmSubmit.focus();
  }

  function submitAttempt() {
    if (!state || state.submitted) {
      return;
    }
    state.submitted = true;
    state.submittedAt = Date.now();
    state.lastResult = computeResult();
    saveState();
    renderAll();
    window.setTimeout(function () {
      var heading = resultPanel.querySelector('h2');
      if (heading) {
        try {
          heading.focus({ preventScroll: true });
        } catch (error) {
          heading.focus();
        }
      }
      scrollToEl(resultPanel, false);
    }, 80);
  }

  function computeResult() {
    var counts = { correct: 0, wrong: 0, unanswered: 0 };
    var units = [];
    var unitMap = {};

    state.order.forEach(function (id) {
      var q = QUESTION_BY_ID[id];
      var status = getStatus(q);
      counts[status] += 1;
      var key = q.unitLabel || q.section;
      if (!unitMap[key]) {
        unitMap[key] = { name: key, correct: 0, total: 0 };
        units.push(unitMap[key]);
      }
      unitMap[key].total += 1;
      if (status === 'correct') {
        unitMap[key].correct += 1;
      }
    });

    var total = state.order.length;
    var percentage = total ? Math.round((counts.correct / total) * 100) : 0;
    return {
      counts: counts,
      units: units,
      total: total,
      percentage: percentage,
      grade: gradeFor(percentage),
      elapsedMs: Math.max(0, (state.submittedAt || Date.now()) - state.startedAt)
    };
  }

  function gradeFor(percentage) {
    if (percentage >= 90) {
      return 'ممتاز';
    }
    if (percentage >= 80) {
      return 'جيد جدًا';
    }
    if (percentage >= 70) {
      return 'جيد';
    }
    if (percentage >= 60) {
      return 'مقبول';
    }
    return 'يحتاج مراجعة';
  }

  function formatDuration(ms) {
    var total = Math.floor((ms || 0) / 1000);
    var hours = Math.floor(total / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var seconds = total % 60;
    function pad(number) {
      return number < 10 ? '0' + number : String(number);
    }
    return hours > 0
      ? hours + ':' + pad(minutes) + ':' + pad(seconds)
      : minutes + ':' + pad(seconds);
  }

  function renderResult() {
    if (!state || !state.submitted) {
      resultPanel.classList.add('hidden');
      resultPanel.innerHTML = '';
      return;
    }

    var result = state.lastResult;
    if (!result || !result.counts || !Array.isArray(result.units)) {
      result = computeResult();
    }
    var counts = result.counts;
    var total = result.total || state.order.length;
    var percentage = typeof result.percentage === 'number'
      ? result.percentage
      : (total ? Math.round((counts.correct / total) * 100) : 0);
    var grade = result.grade || gradeFor(percentage);

    var unitsHtml = '';
    result.units.forEach(function (unit) {
      var unitPercentage = unit.total ? Math.round((unit.correct / unit.total) * 100) : 0;
      unitsHtml += '<tr><td>' + escapeHtml(unit.name) + '</td>' +
        '<td dir="ltr">' + unit.correct + ' / ' + unit.total + '</td>' +
        '<td dir="ltr">' + unitPercentage + '%</td></tr>';
    });
    if (!unitsHtml) {
      unitsHtml = '<tr><td colspan="3">لا توجد بيانات.</td></tr>';
    }

    var noWrong = counts.wrong === 0;
    var html = '<h2 tabindex="-1">النتيجة النهائية</h2>' +
      '<p class="result-score" dir="ltr">' + counts.correct + ' / ' + total + '</p>' +
      '<p class="result-percent">' + percentage + '% — ' + escapeHtml(grade) + '</p>' +
      '<div class="result-lines">' +
        '<p>الإجابات الصحيحة: ' + counts.correct + '</p>' +
        '<p>الإجابات الخاطئة: ' + counts.wrong + '</p>' +
        '<p>الأسئلة غير المجابة: ' + counts.unanswered + '</p>' +
        '<p>المدة: ' + formatDuration(result.elapsedMs) + '</p>' +
      '</div>' +
      '<div class="unit-breakdown">' +
        '<h3>الأداء حسب الوحدة</h3>' +
        '<table><thead><tr><th>الوحدة</th><th>الصحيح</th><th>النسبة</th></tr></thead>' +
        '<tbody>' + unitsHtml + '</tbody></table>' +
      '</div>' +
      (showOnlyErrors && noWrong && counts.unanswered === 0
        ? '<p class="ok">لا توجد أخطاء لعرضها.</p>'
        : '') +
      '<div class="result-actions">' +
        '<button type="button" class="btn" data-action="filter">' +
          (showOnlyErrors ? 'عرض الكل' : 'عرض الأخطاء فقط') +
        '</button>' +
        '<button type="button" class="btn" data-action="first-wrong"' + (noWrong ? ' disabled' : '') +
          '>انتقل لأول خطأ</button>' +
        '<button type="button" class="btn" data-action="retry-wrong"' + (noWrong ? ' disabled' : '') +
          '>أعد الأخطاء فقط</button>' +
        '<button type="button" class="btn" data-action="copy">نسخ النتيجة</button>' +
        '<button type="button" class="btn" data-action="download">تنزيل النتيجة</button>' +
        '<button type="button" class="btn" data-action="print">طباعة</button>' +
        '<button type="button" class="btn btn-primary" data-action="new">محاولة جديدة</button>' +
      '</div>';

    resultPanel.innerHTML = html;
    resultPanel.classList.remove('hidden');
    applyFilter();
  }

  function applyFilter() {
    if (!state || !state.submitted) {
      return;
    }
    var els = quizEl.querySelectorAll('.question');
    Array.prototype.forEach.call(els, function (el) {
      var hide = showOnlyErrors && el.getAttribute('data-status') === 'correct';
      el.classList.toggle('filtered-out', hide);
    });
  }

  function firstWrong() {
    if (!state) {
      return null;
    }
    for (var i = 0; i < state.order.length; i += 1) {
      var q = QUESTION_BY_ID[state.order[i]];
      if (getStatus(q) === 'wrong') {
        return q.id;
      }
    }
    return null;
  }

  function retryWrong() {
    if (!state) {
      return;
    }
    var wrongIds = [];
    state.order.forEach(function (id) {
      if (getStatus(QUESTION_BY_ID[id]) === 'wrong') {
        wrongIds.push(id);
      }
    });
    if (!wrongIds.length) {
      showToast('لا توجد أخطاء لإعادة المحاولة.');
      return;
    }
    if (!window.confirm('سيتم بدء محاولة جديدة بالأسئلة الخاطئة فقط (' + wrongIds.length +
      ' سؤالًا). هل تريد المتابعة؟')) {
      return;
    }
    startAttempt({ mode: state.mode, order: wrongIds, shuffle: false, count: wrongIds.length });
  }

  function resetAttempt() {
    if (!state) {
      return;
    }
    if (!window.confirm('هل تريد إعادة الاختبار؟ ستُمسح جميع الإجابات المحفوظة.')) {
      return;
    }
    clearSavedState();
    savedAttempt = null;
    state = null;
    showSetup(null);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function newAttempt() {
    if (!window.confirm('هل تريد بدء محاولة جديدة؟ ستُمسح المحاولة الحالية.')) {
      return;
    }
    clearSavedState();
    savedAttempt = null;
    state = null;
    showSetup(null);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function resultText() {
    var result = state.lastResult;
    if (!result || !result.counts || !Array.isArray(result.units)) {
      result = computeResult();
    }
    var lines = [
      meta.title || 'اختبار',
      'النتيجة: ' + result.counts.correct + ' / ' + result.total +
        ' (' + result.percentage + '%) — ' + result.grade,
      'الصحيحة: ' + result.counts.correct +
        '، الخاطئة: ' + result.counts.wrong +
        '، غير المجابة: ' + result.counts.unanswered,
      'المدة: ' + formatDuration(result.elapsedMs),
      'النمط: ' + (state.mode === 'practice' ? 'تدريب' : 'اختبار'),
      '',
      'الأداء حسب الوحدة:'
    ];
    result.units.forEach(function (unit) {
      lines.push('- ' + unit.name + ': ' + unit.correct + ' / ' + unit.total);
    });
    return lines.join('\n');
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      showToast('تم نسخ النتيجة.');
    } catch (error) {
      showToast('تعذّر نسخ النتيجة.');
    }
    document.body.removeChild(area);
  }

  function copyResult() {
    var text = resultText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast('تم نسخ النتيجة.');
      }, function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function downloadResult() {
    var text = resultText();
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    var date = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = 'natijat-fiqh-muawadat-' + date + '.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    showToast('تم تنزيل النتيجة.');
  }

  function showDataError() {
    dataError.textContent = 'تعذّر تحميل بيانات الأسئلة بشكل صحيح. تحقّق من ملف questions.js.';
    dataError.classList.remove('hidden');
    setupPanel.classList.add('hidden');
    examHead.classList.add('hidden');
    resultPanel.classList.add('hidden');
    submitBtn.disabled = true;
    resetBtn.disabled = true;
    mapBtn.disabled = true;
    counterEl.textContent = '0 / ' + ALL_TOTAL;
    quizEl.innerHTML = '';
  }

  function init() {
    initTheme();
    initFont();

    if (!validateQuestions(questions)) {
      showDataError();
      return;
    }

    questions.forEach(function (q) {
      QUESTION_BY_ID[q.id] = q;
    });

    renderSetupMeta();

    var countInputs = startForm.querySelectorAll('input[name="count"]');
    Array.prototype.forEach.call(countInputs, function (input) {
      var value = parseInt(input.value, 10);
      if (value > ALL_TOTAL) {
        input.disabled = true;
        if (input.parentNode) {
          input.parentNode.classList.add('disabled');
        }
      }
    });
    var defaultInput = startForm.querySelector('input[name="count"][value="' + DEFAULT_COUNT + '"]');
    if (defaultInput && !defaultInput.disabled) {
      defaultInput.checked = true;
    } else {
      var firstEnabled = startForm.querySelector('input[name="count"]:not(:disabled)');
      if (firstEnabled) {
        firstEnabled.checked = true;
      }
    }

    startForm.addEventListener('submit', function (event) {
      event.preventDefault();
      startAttempt(readSettings());
    });

    resumeBtn.addEventListener('click', function () {
      if (!savedAttempt) {
        return;
      }
      state = savedAttempt;
      savedAttempt = null;
      renderAll();
      scrollToEl(examHead, false);
    });

    newFromResumeBtn.addEventListener('click', function () {
      if (!savedAttempt) {
        return;
      }
      if (!window.confirm('هل تريد بدء محاولة جديدة؟ ستُمسح المحاولة السابقة.')) {
        return;
      }
      clearSavedState();
      savedAttempt = null;
      state = null;
      showSetup(null);
    });

    submitBtn.addEventListener('click', openSubmitDialog);
    resetBtn.addEventListener('click', resetAttempt);
    mapBtn.addEventListener('click', openMap);
    mapClose.addEventListener('click', function () {
      closeDialog(mapDialog);
    });
    mapDialog.addEventListener('click', function (event) {
      if (event.target === mapDialog) {
        closeDialog(mapDialog);
      }
    });
    nextUnansweredBtn.addEventListener('click', function () {
      closeDialog(mapDialog);
      goNextUnanswered();
    });
    mapFilters.addEventListener('click', function (event) {
      var chip = event.target.closest ? event.target.closest('[data-filter]') : null;
      if (!chip) {
        return;
      }
      mapFilter = chip.getAttribute('data-filter');
      updateMap();
    });
    mapGrid.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('[data-map-id]') : null;
      if (!btn) {
        return;
      }
      var id = parseInt(btn.getAttribute('data-map-id'), 10);
      closeDialog(mapDialog);
      goToQuestion(id);
    });

    goFirstUnanswered.addEventListener('click', function () {
      closeDialog(submitDialog);
      var id = firstUnanswered();
      if (id) {
        goToQuestion(id);
      } else {
        showToast('كل الأسئلة مجابة.');
      }
    });
    confirmSubmit.addEventListener('click', function () {
      closeDialog(submitDialog);
      submitAttempt();
    });
    cancelSubmit.addEventListener('click', function () {
      closeDialog(submitDialog);
    });
    submitDialog.addEventListener('click', function (event) {
      if (event.target === submitDialog) {
        closeDialog(submitDialog);
      }
    });

    themeBtn.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
    fontMinus.addEventListener('click', function () {
      applyFont(fontScale - 0.1);
    });
    fontPlus.addEventListener('click', function () {
      applyFont(fontScale + 0.1);
    });

    quizEl.addEventListener('change', function (event) {
      var input = event.target;
      if (!input || input.type !== 'radio' || !state || state.submitted) {
        return;
      }
      var qid = parseInt(input.getAttribute('data-qid'), 10);
      var value = parseInt(input.value, 10);
      if (!QUESTION_BY_ID[qid] || value < 0 || value > 3) {
        return;
      }
      if (state.mode === 'practice' && hasAnswer(qid)) {
        return;
      }
      state.answers[qid] = value;
      currentQid = qid;
      saveState();
      if (state.mode === 'practice') {
        rerenderQuestion(qid);
      } else {
        updateQuestionState(qid);
        updateTopbar();
        updateMap();
      }
      if (answeredCount() === state.order.length) {
        showToast('أجبت عن جميع الأسئلة. يمكنك ' +
          (state.mode === 'practice' ? 'إنهاء الجلسة' : 'التسليم') + ' الآن.');
      }
    });

    quizEl.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('[data-flag]') : null;
      if (!btn) {
        return;
      }
      toggleFlag(parseInt(btn.getAttribute('data-flag'), 10));
    });

    quizEl.addEventListener('focusin', function (event) {
      var article = event.target.closest ? event.target.closest('.question') : null;
      if (!article) {
        return;
      }
      var id = parseInt(article.getAttribute('data-qid'), 10);
      if (id && id !== currentQid) {
        currentQid = id;
        if (!mapDialog.open) {
          updateMap();
        }
      }
    });

    resultPanel.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('[data-action]') : null;
      if (!btn) {
        return;
      }
      var action = btn.getAttribute('data-action');
      if (action === 'filter') {
        showOnlyErrors = !showOnlyErrors;
        renderResult();
      } else if (action === 'first-wrong') {
        var id = firstWrong();
        if (id) {
          goToQuestion(id);
        }
      } else if (action === 'retry-wrong') {
        retryWrong();
      } else if (action === 'copy') {
        copyResult();
      } else if (action === 'download') {
        downloadResult();
      } else if (action === 'print') {
        window.print();
      } else if (action === 'new') {
        newAttempt();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (!state || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (mapDialog.open || submitDialog.open) {
        return;
      }
      var target = event.target;
      var tag = (target.tagName || '').toLowerCase();
      var isRadio = target.type === 'radio';
      if ((tag === 'input' && !isRadio) || tag === 'textarea' || tag === 'select' || target.isContentEditable) {
        return;
      }
      var key = event.key;
      if (key === 'm' || key === 'M') {
        event.preventDefault();
        openMap();
        return;
      }
      if (key === 'f' || key === 'F') {
        if (currentQid) {
          event.preventDefault();
          toggleFlag(currentQid);
        }
        return;
      }
      if (state.submitted) {
        return;
      }
      if (key === 'n' || key === 'N') {
        event.preventDefault();
        goNextUnanswered();
        return;
      }
      if (key >= '1' && key <= '4') {
        var qid = currentQid;
        if (!qid || (state.mode === 'practice' && hasAnswer(qid))) {
          return;
        }
        var optionIndex = parseInt(key, 10) - 1;
        var input = quizEl.querySelector('input[name="q_' + qid + '"][value="' + optionIndex + '"]');
        if (input && !input.disabled) {
          event.preventDefault();
          input.checked = true;
          var changeEvent;
          try {
            changeEvent = new Event('change', { bubbles: true });
          } catch (error) {
            changeEvent = document.createEvent('Event');
            changeEvent.initEvent('change', true, false);
          }
          input.dispatchEvent(changeEvent);
        }
      }
    });

    savedAttempt = loadSavedState();
    if (savedAttempt && savedAttempt.submitted) {
      state = savedAttempt;
      renderAll();
    } else {
      showSetup(savedAttempt);
    }
  }

  init();
})();
