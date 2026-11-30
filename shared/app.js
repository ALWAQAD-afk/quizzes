(function () {
  'use strict';

  var questions = window.QUIZ_QUESTIONS;
  var meta = window.QUIZ_META || {};
  var STORAGE_KEY = meta.storageKey || 'quiz_hadara_midterm_v1';
  var TOTAL = Array.isArray(questions) ? questions.length : 0;

  var quizEl = document.getElementById('quiz');
  var counterEl = document.getElementById('counter');
  var submitBtn = document.getElementById('submitBtn');
  var resetBtn = document.getElementById('resetBtn');
  var resultPanel = document.getElementById('resultPanel');
  var dataError = document.getElementById('dataError');

  var state = {
    answers: {},
    submitted: false
  };
  var showOnlyErrors = false;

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

  function validateQuestions(list) {
    if (!Array.isArray(list) || list.length < 1) {
      return false;
    }

    for (var i = 0; i < list.length; i += 1) {
      var q = list[i];

      if (!q || q.id !== i + 1) {
        return false;
      }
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

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }

      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') {
        return;
      }

      state.submitted = saved.submitted === true;

      if (saved.answers && typeof saved.answers === 'object') {
        Object.keys(saved.answers).forEach(function (key) {
          var id = parseInt(key, 10);
          var value = saved.answers[key];

          if (
            id >= 1 &&
            id <= TOTAL &&
            typeof value === 'number' &&
            Math.floor(value) === value &&
            value >= 0 &&
            value <= 3
          ) {
            state.answers[id] = value;
          }
        });
      }
    } catch (error) {
      state.answers = {};
      state.submitted = false;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // تبقى الإجابات في الذاكرة إذا كان التخزين المحلي غير متاح.
    }
  }

  function hasAnswer(id) {
    return (
      Object.prototype.hasOwnProperty.call(state.answers, id) &&
      typeof state.answers[id] === 'number'
    );
  }

  function getStatus(question) {
    if (!hasAnswer(question.id)) {
      return 'unanswered';
    }

    return state.answers[question.id] === question.answerIndex
      ? 'correct'
      : 'wrong';
  }

  function answeredCount() {
    var count = 0;

    questions.forEach(function (question) {
      if (hasAnswer(question.id)) {
        count += 1;
      }
    });

    return count;
  }

  function updateCounter() {
    counterEl.textContent = answeredCount() + ' / ' + TOTAL;
  }

  function renderQuestion(question) {
    var selected = hasAnswer(question.id) ? state.answers[question.id] : null;
    var status = getStatus(question);
    var locked = state.submitted;
    var optionsHtml = '';

    question.options.forEach(function (option, index) {
      var checked = selected === index ? ' checked' : '';
      var disabled = locked ? ' disabled' : '';

      optionsHtml +=
        '<label class="option' + (locked ? ' locked' : '') + '">' +
          '<input type="radio" name="q_' + question.id + '" value="' + index + '"' +
            ' data-qid="' + question.id + '"' + checked + disabled + '>' +
          '<span>' + escapeHtml(option) + '</span>' +
        '</label>';
    });

    return (
      '<article class="question" data-qid="' + question.id + '" data-status="' + status + '">' +
        '<div class="question-head">' +
          '<span class="q-number" dir="ltr">' + question.id + '.</span>' +
          '<span class="q-text">' + escapeHtml(question.question) + '</span>' +
        '</div>' +
        '<div class="options">' + optionsHtml + '</div>' +
        (locked ? renderFeedback(question, status) : '') +
      '</article>'
    );
  }

  function renderFeedback(question, status) {
    var html = '<div class="feedback ' + status + '">';

    if (status === 'correct') {
      html += '<p class="status correct">الإجابة صحيحة.</p>';
    } else if (status === 'wrong') {
      html += '<p class="status wrong">الإجابة خاطئة.</p>';
      html += '<p>إجابتك: ' + escapeHtml(question.options[state.answers[question.id]]) + '</p>';
    } else {
      html += '<p class="status unanswered">لم تُجب عن هذا السؤال.</p>';
    }

    html += '<p>الإجابة الصحيحة: ' + escapeHtml(question.options[question.answerIndex]) + '</p>';
    html += '<p>التعليل: ' + escapeHtml(question.explanation) + '</p>';
    html += '</div>';

    return html;
  }

  function renderQuestions() {
    var html = '';
    var currentSection = '';
    var sectionNumber = 0;
    var sectionOpen = false;

    questions.forEach(function (question) {
      if (question.section !== currentSection) {
        if (sectionOpen) {
          html += '</section>';
        }

        currentSection = question.section;
        sectionNumber += 1;
        html += '<section class="section">';
        html += '<h2 class="section-title">المحور ' + sectionNumber + ': ' +
          escapeHtml(question.section) + '</h2>';
        sectionOpen = true;
      }

      html += renderQuestion(question);
    });

    if (sectionOpen) {
      html += '</section>';
    }

    quizEl.innerHTML = html;
  }

  function renderResult() {
    if (!state.submitted) {
      resultPanel.classList.add('hidden');
      resultPanel.innerHTML = '';
      return;
    }

    var counts = {
      correct: 0,
      wrong: 0,
      unanswered: 0
    };

    questions.forEach(function (question) {
      counts[getStatus(question)] += 1;
    });

    resultPanel.innerHTML =
      '<h2>النتيجة النهائية</h2>' +
      '<p class="result-score" dir="ltr">' + counts.correct + ' / ' + TOTAL + '</p>' +
      '<div class="result-lines">' +
        '<p>الإجابات الصحيحة: ' + counts.correct + '</p>' +
        '<p>الإجابات الخاطئة: ' + counts.wrong + '</p>' +
        '<p>الأسئلة غير المجابة: ' + counts.unanswered + '</p>' +
      '</div>' +
      '<div class="result-actions">' +
        '<button type="button" class="btn" id="filterBtn">' +
          (showOnlyErrors ? 'عرض الكل' : 'عرض الأخطاء فقط') +
        '</button>' +
      '</div>';

    resultPanel.classList.remove('hidden');
  }

  function applyFilter() {
    var sections = quizEl.querySelectorAll('.section');

    Array.prototype.forEach.call(sections, function (section) {
      var sectionQuestions = section.querySelectorAll('.question');
      var visibleCount = 0;

      Array.prototype.forEach.call(sectionQuestions, function (questionEl) {
        var hide = showOnlyErrors && questionEl.getAttribute('data-status') === 'correct';
        questionEl.classList.toggle('filtered-out', hide);

        if (!hide) {
          visibleCount += 1;
        }
      });

      section.classList.toggle('filtered-out', visibleCount === 0);
    });
  }

  function updateInterface() {
    updateCounter();
    submitBtn.disabled = state.submitted;
    renderResult();
    applyFilter();
  }

  function showDataError() {
    dataError.textContent = 'تعذّر تحميل بيانات الأسئلة بشكل صحيح. تحقّق من ملف questions.js.';
    dataError.classList.remove('hidden');
    submitBtn.disabled = true;
    resetBtn.disabled = true;
    counterEl.textContent = '0 / ' + TOTAL;
    quizEl.innerHTML = '';
  }

  quizEl.addEventListener('change', function (event) {
    var input = event.target;

    if (!input || input.type !== 'radio' || state.submitted) {
      return;
    }

    var questionId = parseInt(input.getAttribute('data-qid'), 10);
    var value = parseInt(input.value, 10);

    if (
      questionId >= 1 &&
      questionId <= TOTAL &&
      value >= 0 &&
      value <= 3
    ) {
      state.answers[questionId] = value;
      saveState();
      updateCounter();
    }
  });

  submitBtn.addEventListener('click', function () {
    if (state.submitted) {
      return;
    }

    var unanswered = TOTAL - answeredCount();

    if (unanswered > 0) {
      var shouldSubmit = window.confirm(
        'عدد الأسئلة غير المجابة: ' + unanswered +
        '. هل تريد تسليم الاختبار رغم ذلك؟'
      );

      if (!shouldSubmit) {
        return;
      }
    }

    state.submitted = true;
    saveState();
    renderQuestions();
    updateInterface();
    window.scrollTo(0, 0);
  });

  resetBtn.addEventListener('click', function () {
    var shouldReset = window.confirm(
      'هل تريد إعادة الاختبار؟ سيتم مسح جميع الإجابات المحفوظة.'
    );

    if (!shouldReset) {
      return;
    }

    state.answers = {};
    state.submitted = false;
    showOnlyErrors = false;

    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // لا يلزم إجراء إضافي إذا كان التخزين المحلي غير متاح.
    }

    renderQuestions();
    updateInterface();
    window.scrollTo(0, 0);
  });

  resultPanel.addEventListener('click', function (event) {
    if (event.target && event.target.id === 'filterBtn') {
      showOnlyErrors = !showOnlyErrors;
      applyFilter();
      renderResult();
    }
  });

  if (!validateQuestions(questions)) {
    showDataError();
    return;
  }

  loadState();
  renderQuestions();
  updateInterface();
})();
