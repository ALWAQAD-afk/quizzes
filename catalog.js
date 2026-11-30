(function () {
  'use strict';

  var searchInput = document.getElementById('quizSearch');
  var catalogCount = document.getElementById('catalogCount');
  var footCount = document.getElementById('catalogFootCount');
  var emptyState = document.getElementById('emptyState');
  var items = Array.prototype.slice.call(document.querySelectorAll('.quiz-item'));

  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function readSaved(key) {
    var raw = safeGet(key);
    if (!raw) {
      return null;
    }
    try {
      var saved = JSON.parse(raw);
      return saved && typeof saved === 'object' ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function setBadge(slot, text, className) {
    if (!slot) {
      return;
    }
    slot.textContent = '';
    if (!text) {
      return;
    }
    var badge = document.createElement('span');
    badge.className = 'quiz-badge ' + className;
    badge.textContent = text;
    slot.appendChild(badge);
  }

  function updateResumeBadges() {
    items.forEach(function (item) {
      var slot = item.querySelector('[data-resume]');
      var key = item.getAttribute('data-storage-key');
      if (!slot || !key) {
        return;
      }
      var saved = readSaved(key);
      if (!saved) {
        setBadge(slot, '', '');
        return;
      }

      var total = parseInt(item.getAttribute('data-total'), 10) || 0;
      var orderTotal = Array.isArray(saved.order) ? saved.order.length : total;
      var answered = saved.answers && typeof saved.answers === 'object'
        ? Object.keys(saved.answers).length
        : 0;

      if (saved.submitted) {
        if (saved.lastResult && saved.lastResult.counts && saved.lastResult.total) {
          var correct = saved.lastResult.counts.correct;
          var resultTotal = saved.lastResult.total;
          var percentage = typeof saved.lastResult.percentage === 'number'
            ? ' (' + saved.lastResult.percentage + '%)'
            : '';
          setBadge(slot, 'آخر نتيجة: ' + correct + ' / ' + resultTotal + percentage, 'done');
        } else {
          setBadge(slot, 'محاولة مكتملة', 'done');
        }
        return;
      }

      if (answered > 0) {
        setBadge(slot, 'متابعة: ' + answered + ' / ' + orderTotal, 'progress');
      } else {
        setBadge(slot, '', '');
      }
    });
  }

  function applySearch() {
    var term = searchInput ? searchInput.value.trim() : '';
    var visible = 0;

    items.forEach(function (item) {
      var matches = !term || item.textContent.indexOf(term) !== -1;
      item.classList.toggle('hidden', !matches);
      if (matches) {
        visible += 1;
      }
    });

    if (emptyState) {
      emptyState.classList.toggle('hidden', visible !== 0);
    }
    if (catalogCount) {
      catalogCount.textContent = term
        ? 'المعروض: ' + visible + ' من ' + items.length
        : items.length + ' اختبارات';
    }
  }

  if (searchInput) {
    searchInput.addEventListener('input', applySearch);
    searchInput.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        searchInput.value = '';
        applySearch();
        searchInput.blur();
      }
    });
  }

  if (footCount) {
    footCount.textContent = 'عدد الاختبارات المتاحة: ' + items.length;
  }

  updateResumeBadges();
  applySearch();
})();
