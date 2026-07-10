// ============================================================
// CONSTANTS
// ============================================================
var STORAGE_KEY = 'ebv_transactions';
var THEME_KEY = 'ebv_theme';
var VERSION_KEY = 'ebv_version';
var APP_VERSION = '1.0.0';

// ============================================================
// STORE MODULE
// ============================================================
var Store = (function () {
  var transactions = [];

  function load() {
    try {
      // Version guard: clear any data written before this app version
      // This ensures demo/dev data from previous sessions does not appear
      var storedVersion = localStorage.getItem(VERSION_KEY);
      if (storedVersion !== APP_VERSION) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.setItem(VERSION_KEY, APP_VERSION);
      }

      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = JSON.parse(raw);
      transactions = Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      transactions = [];
      Renderer.showStorageNotification(
        'Your saved data could not be loaded. Starting with an empty list.'
      );
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch (e) {
      // Silent fail — notification was already shown during load()
    }
  }

  function add(tx) {
    transactions.push(tx);
    save();
  }

  function remove(id) {
    transactions = transactions.filter(function (tx) {
      return tx.id !== id;
    });
    save();
  }

  function getAll() {
    return transactions.slice();
  }

  return { load: load, save: save, add: add, remove: remove, getAll: getAll };
})();

// ============================================================
// VALIDATOR MODULE
// ============================================================
var Validator = (function () {
  var VALID_CATEGORIES = ['Food', 'Transport', 'Fun'];

  function validate(name, amount, category) {
    var errors = {};

    // name: reject if empty or whitespace-only after trim
    if (!name || name.trim() === '') {
      errors.name = 'Item name is required.';
    }

    // amount: reject if not parseable as finite number strictly > 0
    var parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || !isFinite(parsedAmount) || parsedAmount <= 0) {
      errors.amount = 'Amount must be a positive number.';
    }

    // category: reject if not one of the valid options
    if (!category || VALID_CATEGORIES.indexOf(category) === -1) {
      errors.category = 'Please select a valid category.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors
    };
  }

  return { validate };
})();

// ============================================================
// CHART MANAGER MODULE
// ============================================================
var ChartManager = (function () {
  var chartInstance = null;
  var chartAvailable = false;

  var CATEGORY_COLORS = {
    'Food': '#FF6384',
    'Transport': '#36A2EB',
    'Fun': '#FFCE56'
  };
  var CATEGORIES = ['Food', 'Transport', 'Fun'];

  function init(canvasId) {
    // Check if Chart.js loaded from CDN
    if (typeof Chart === 'undefined') {
      console.warn('ChartManager: Chart.js not loaded. Chart will be disabled.');
      chartAvailable = false;
      return;
    }
    chartAvailable = true;
    var canvas = document.getElementById(canvasId);
    if (!canvas) {
      console.warn('ChartManager: canvas element not found:', canvasId);
      chartAvailable = false;
      return;
    }
    chartInstance = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: CATEGORIES,
        datasets: [{
          data: [0, 0, 0],
          backgroundColor: CATEGORIES.map(function(c) { return CATEGORY_COLORS[c]; }),
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }

  function update(transactions) {
    if (!chartAvailable || !chartInstance) return;

    // Compute per-category totals
    var totals = { 'Food': 0, 'Transport': 0, 'Fun': 0 };
    transactions.forEach(function(tx) {
      if (totals.hasOwnProperty(tx.category)) {
        totals[tx.category] += tx.amount;
      }
    });

    // Update chart data
    chartInstance.data.datasets[0].data = CATEGORIES.map(function(c) { return totals[c]; });
    chartInstance.update();
  }

  return { init: init, update: update };
})();

// ============================================================
// SORT MANAGER MODULE
// ============================================================
var SortManager = (function () {

  function sort(transactions, option) {
    // Return a new sorted array — never mutate the input
    var sorted = transactions.slice();

    switch (option) {
      case 'amount-asc':
        sorted.sort(function (a, b) { return a.amount - b.amount; });
        break;
      case 'amount-desc':
        sorted.sort(function (a, b) { return b.amount - a.amount; });
        break;
      case 'category-az':
        sorted.sort(function (a, b) {
          return a.category.localeCompare(b.category);
        });
        break;
      case 'none':
      default:
        // Return in original insertion order (already a copy)
        break;
    }

    return sorted;
  }

  return { sort: sort };
})();

// ============================================================
// SPEND LIMIT MANAGER MODULE
// ============================================================
var SpendLimitManager = (function () {

  function exceeds(transaction, limit) {
    // Return false if limit is null, undefined, or not a finite number
    if (limit === null || limit === undefined || !isFinite(limit)) {
      return false;
    }
    // Return true only if transaction amount is STRICTLY greater than limit
    return transaction.amount > limit;
  }

  return { exceeds: exceeds };
})();

// ============================================================
// THEME MANAGER MODULE
// ============================================================
var ThemeManager = (function () {

  function load() {
    // Read stored preference from LocalStorage
    var stored;
    try {
      stored = localStorage.getItem(THEME_KEY);
    } catch (e) {
      stored = null;
    }
    // Apply to <html> element synchronously — prevents flash of wrong theme
    var theme = stored === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    // Sync button label once DOM is available
    var btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    }
  }

  function toggle() {
    // Read current theme from the attribute
    var current = document.documentElement.getAttribute('data-theme');
    var next = current === 'dark' ? 'light' : 'dark';
    // Apply immediately — no transition gap
    document.documentElement.setAttribute('data-theme', next);
    // Persist to LocalStorage
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {
      // silent fail
    }
    // Update toggle button label
    var btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      btn.textContent = next === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    }
  }

  function getCurrent() {
    var attr = document.documentElement.getAttribute('data-theme');
    return attr === 'dark' ? 'dark' : 'light';
  }

  return { load: load, toggle: toggle, getCurrent: getCurrent };
})();

// ============================================================
// RENDERER MODULE
// ============================================================
var Renderer = (function () {

  function renderList(transactions, spendLimit, sortOption) {
    var list = document.getElementById('transaction-list');
    if (!list) return;

    // Sort the display copy — never modifies Store data
    var sorted = SortManager.sort(transactions, sortOption || 'none');

    if (sorted.length === 0) {
      list.innerHTML = '<p class="empty-message">No transactions yet. Add one above!</p>';
      return;
    }

    list.innerHTML = sorted.map(function (tx) {
      var overLimit = SpendLimitManager.exceeds(tx, spendLimit);
      var rowClass = 'transaction-item' + (overLimit ? ' tx-over-limit' : '');
      return (
        '<div class="' + rowClass + '" role="listitem">' +
          '<span class="tx-name">' + escapeHtml(tx.name) + '</span>' +
          '<span class="tx-category" data-category="' + escapeHtml(tx.category) + '">' + escapeHtml(tx.category) + '</span>' +
          '<span class="tx-amount">$' + tx.amount.toFixed(2) + '</span>' +
          '<button class="btn-delete" data-id="' + escapeHtml(tx.id) + '" aria-label="Delete ' + escapeHtml(tx.name) + '">Delete</button>' +
        '</div>'
      );
    }).join('');
  }

  function renderBalance(transactions) {
    var el = document.getElementById('balance-display');
    if (!el) return;
    var total = transactions.reduce(function (sum, tx) { return sum + tx.amount; }, 0);
    el.textContent = '$' + total.toFixed(2);
  }

  function renderChart(transactions) {
    ChartManager.update(transactions);
  }

  function showFormErrors(errors) {
    // Clear previous errors first
    clearFormErrors();
    var fields = ['name', 'amount', 'category'];
    fields.forEach(function (field) {
      if (errors[field]) {
        var errEl = document.getElementById('error-' + field);
        var inputEl = document.getElementById('input-' + field);
        if (errEl) {
          errEl.textContent = errors[field];
          errEl.style.display = 'block';
        }
        if (inputEl) {
          inputEl.classList.add('invalid');
        }
      }
    });
  }

  function clearFormErrors() {
    var fields = ['name', 'amount', 'category'];
    fields.forEach(function (field) {
      var errEl = document.getElementById('error-' + field);
      var inputEl = document.getElementById('input-' + field);
      if (errEl) {
        errEl.textContent = '';
        errEl.style.display = 'none';
      }
      if (inputEl) {
        inputEl.classList.remove('invalid');
      }
    });
  }

  function showStorageNotification(message) {
    var el = document.getElementById('storage-notification');
    if (!el) return;
    el.textContent = message;
    el.style.display = 'block';
    el.classList.add('visible');
  }

  // XSS prevention helper
  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(String(str)));
    return div.innerHTML;
  }

  return {
    renderList: renderList,
    renderBalance: renderBalance,
    renderChart: renderChart,
    showFormErrors: showFormErrors,
    clearFormErrors: clearFormErrors,
    showStorageNotification: showStorageNotification
  };
})();

// ============================================================
// EVENT BUS + INIT
// ============================================================
function init() {
  // 1. Apply theme FIRST — before any rendering (prevents FOWT)
  ThemeManager.load();

  // 2. In-memory UI state
  var sortOption = 'none';
  var spendLimit = null;

  // 3. UUID generator with crypto.randomUUID() + Math.random fallback
  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    // Fallback: Math.random-based UUID v4
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // 4. Helper: re-render all reactive components
  function renderAll() {
    var txs = Store.getAll();
    Renderer.renderList(txs, spendLimit, sortOption);
    Renderer.renderBalance(txs);
    Renderer.renderChart(txs);
  }

  // 5. Load data from LocalStorage and initialize Chart.js
  Store.load();
  ChartManager.init('chart-canvas');

  // 6. Initial render
  renderAll();

  // 7. Wire: Input Form submit
  var form = document.getElementById('expense-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('input-name').value;
      var amount = document.getElementById('input-amount').value;
      var category = document.getElementById('input-category').value;

      var result = Validator.validate(name, amount, category);
      if (!result.valid) {
        Renderer.showFormErrors(result.errors);
        return;
      }

      Renderer.clearFormErrors();

      var tx = {
        id: generateId(),
        name: name.trim(),
        amount: parseFloat(amount),
        category: category,
        timestamp: Date.now()
      };

      Store.add(tx);
      renderAll();
      form.reset();
    });
  }

  // 8. Wire: Delete buttons (event delegation on #transaction-list)
  var listContainer = document.getElementById('transaction-list');
  if (listContainer) {
    listContainer.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-delete');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      if (id) {
        Store.remove(id);
        renderAll();
      }
    });
  }

  // 9. Wire: Sort control
  var sortControl = document.getElementById('sort-control');
  if (sortControl) {
    sortControl.addEventListener('change', function () {
      sortOption = sortControl.value;
      var txs = Store.getAll();
      Renderer.renderList(txs, spendLimit, sortOption);
    });
  }

  // 10. Wire: Spend limit input
  var spendLimitInput = document.getElementById('spend-limit');
  if (spendLimitInput) {
    spendLimitInput.addEventListener('input', function () {
      var val = parseFloat(spendLimitInput.value);
      spendLimit = isNaN(val) || val <= 0 ? null : val;
      var txs = Store.getAll();
      Renderer.renderList(txs, spendLimit, sortOption);
    });
  }

  // 11. Wire: Theme toggle
  var themeBtn = document.getElementById('btn-theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      ThemeManager.toggle();
    });
  }
}

// ============================================================
// BOOT — call init() after DOM is ready
// ============================================================
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
