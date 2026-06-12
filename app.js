const STORAGE_KEY = "daily-spending-records-v2";
const LEGACY_STORAGE_KEY = "daily-spending-records-v1";
const BUDGET_KEY = "daily-spending-budgets-v1";
const SETTINGS_KEY = "daily-spending-settings-v1";

const categoryColors = {
  餐饮: "#1769d3",
  交通: "#0891d5",
  购物: "#e45b6d",
  娱乐: "#d98a12",
  住房: "#7b5bb7",
  医疗: "#d14f82",
  学习: "#22b8cf",
  其他: "#6b7280",
};

const state = {
  records: [],
  budgets: {
    daily: "",
    monthly: "",
  },
  settings: {
    theme: "light",
  },
  activeView: "overview",
  trendMode: "week",
  selectedCalendarDate: "",
  editingId: null,
  recentRecordId: null,
  toastTimer: null,
};

const els = {
  currentDateLabel: document.querySelector("#currentDateLabel"),
  navButtons: document.querySelectorAll("[data-nav]"),
  viewPanels: document.querySelectorAll("[data-view-panel]"),
  todayTotal: document.querySelector("#todayTotal"),
  todayCount: document.querySelector("#todayCount"),
  budgetRemaining: document.querySelector("#budgetRemaining"),
  budgetStatus: document.querySelector("#budgetStatus"),
  monthTotal: document.querySelector("#monthTotal"),
  monthBudgetText: document.querySelector("#monthBudgetText"),
  budgetNotice: document.querySelector("#budgetNotice"),
  expenseForm: document.querySelector("#expenseForm"),
  amountInput: document.querySelector("#amountInput"),
  categoryInput: document.querySelector("#categoryInput"),
  paymentInput: document.querySelector("#paymentInput"),
  dateInput: document.querySelector("#dateInput"),
  noteInput: document.querySelector("#noteInput"),
  resetFormBtn: document.querySelector("#resetFormBtn"),
  submitBtn: document.querySelector("#submitBtn"),
  formModeText: document.querySelector("#formModeText"),
  focusAmountBtn: document.querySelector("#focusAmountBtn"),
  recentSummary: document.querySelector("#recentSummary"),
  recentList: document.querySelector("#recentList"),
  weekChart: document.querySelector("#weekChart"),
  categoryBreakdown: document.querySelector("#categoryBreakdown"),
  recordsSummary: document.querySelector("#recordsSummary"),
  recordsList: document.querySelector("#recordsList"),
  startDateFilter: document.querySelector("#startDateFilter"),
  endDateFilter: document.querySelector("#endDateFilter"),
  categoryFilter: document.querySelector("#categoryFilter"),
  paymentFilter: document.querySelector("#paymentFilter"),
  minAmountFilter: document.querySelector("#minAmountFilter"),
  maxAmountFilter: document.querySelector("#maxAmountFilter"),
  searchInput: document.querySelector("#searchInput"),
  calendarMonth: document.querySelector("#calendarMonth"),
  calendarGrid: document.querySelector("#calendarGrid"),
  calendarDetailTitle: document.querySelector("#calendarDetailTitle"),
  calendarRecords: document.querySelector("#calendarRecords"),
  statsMonth: document.querySelector("#statsMonth"),
  trendButtons: document.querySelectorAll("[data-trend]"),
  totalSpent: document.querySelector("#totalSpent"),
  averageDaily: document.querySelector("#averageDaily"),
  highestDay: document.querySelector("#highestDay"),
  trendChart: document.querySelector("#trendChart"),
  pieChart: document.querySelector("#pieChart"),
  categoryRank: document.querySelector("#categoryRank"),
  budgetForm: document.querySelector("#budgetForm"),
  dailyBudgetInput: document.querySelector("#dailyBudgetInput"),
  monthlyBudgetInput: document.querySelector("#monthlyBudgetInput"),
  budgetPercent: document.querySelector("#budgetPercent"),
  budgetFill: document.querySelector("#budgetFill"),
  themeToggleBtn: document.querySelector("#themeToggleBtn"),
  darkModeToggle: document.querySelector("#darkModeToggle"),
  exportCsvBtn: document.querySelector("#exportCsvBtn"),
  exportCsvBtnSettings: document.querySelector("#exportCsvBtnSettings"),
  exportExcelBtn: document.querySelector("#exportExcelBtn"),
  clearAllBtn: document.querySelector("#clearAllBtn"),
  toast: document.querySelector("#toast"),
};

function todayISO() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function monthISO(date = todayISO()) {
  return date.slice(0, 7);
}

function currency(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));
}

function shortCurrency(value) {
  const amount = Number(value || 0);
  if (amount >= 10000) return `${(amount / 10000).toFixed(1)}万`;
  if (amount >= 1000) return `${Math.round(amount)}`;
  return amount.toFixed(amount % 1 === 0 ? 0 : 1);
}

function formatDate(dateString, options = {}) {
  const date = new Date(`${dateString}T00:00:00`);
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: options.weekday === false ? undefined : "short",
  }).format(date);
}

function daysInMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber, 0).getDate();
}

function daysElapsedForMonth(month) {
  return month === monthISO() ? Number(todayISO().slice(8, 10)) : daysInMonth(month);
}

function dateAfter(dateString, offsetDays) {
  const date = new Date(`${dateString}T00:00:00`);
  date.setDate(date.getDate() + offsetDays);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function loadJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function loadData() {
  const stored = loadJson(STORAGE_KEY, null);
  const legacy = loadJson(LEGACY_STORAGE_KEY, []);
  state.records = (stored || legacy).map((record) => ({
    id: record.id || crypto.randomUUID(),
    date: record.date || todayISO(),
    amount: Number(record.amount || 0).toFixed(2),
    category: record.category || "餐饮",
    payment: record.payment || "微信",
    note: record.note || "",
    createdAt: record.createdAt || Date.now(),
  }));

  state.budgets = {
    ...state.budgets,
    ...loadJson(BUDGET_KEY, {}),
  };
  state.settings = {
    ...state.settings,
    ...loadJson(SETTINGS_KEY, {}),
  };
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
}

function saveBudgets() {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(state.budgets));
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
}

function sum(records) {
  return records.reduce((total, record) => total + Number(record.amount), 0);
}

function groupedByDate(records) {
  return records.reduce((groups, record) => {
    groups[record.date] = groups[record.date] || [];
    groups[record.date].push(record);
    return groups;
  }, {});
}

function totalsByCategory(records) {
  return records.reduce((groups, record) => {
    groups[record.category] = (groups[record.category] || 0) + Number(record.amount);
    return groups;
  }, {});
}

function totalsByDate(records) {
  return records.reduce((groups, record) => {
    groups[record.date] = (groups[record.date] || 0) + Number(record.amount);
    return groups;
  }, {});
}

function recordsForMonth(month) {
  return state.records.filter((record) => record.date.startsWith(month));
}

function getFilteredRecords() {
  const start = els.startDateFilter.value;
  const end = els.endDateFilter.value;
  const category = els.categoryFilter.value;
  const payment = els.paymentFilter.value;
  const min = Number(els.minAmountFilter.value);
  const max = Number(els.maxAmountFilter.value);
  const hasMin = els.minAmountFilter.value !== "";
  const hasMax = els.maxAmountFilter.value !== "";
  const query = els.searchInput.value.trim().toLowerCase();

  return state.records
    .filter((record) => !start || record.date >= start)
    .filter((record) => !end || record.date <= end)
    .filter((record) => category === "全部" || record.category === category)
    .filter((record) => payment === "全部" || record.payment === payment)
    .filter((record) => !hasMin || Number(record.amount) >= min)
    .filter((record) => !hasMax || Number(record.amount) <= max)
    .filter((record) => !query || record.note.toLowerCase().includes(query))
    .sort(sortByDateDesc);
}

function sortByDateDesc(a, b) {
  if (a.date === b.date) return b.createdAt - a.createdAt;
  return b.date.localeCompare(a.date);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setActiveView(view) {
  state.activeView = view;
  els.viewPanels.forEach((panel) => panel.classList.toggle("active", panel.dataset.viewPanel === view));
  els.navButtons.forEach((button) => button.classList.toggle("active", button.dataset.nav === view));

  if (view === "add") {
    window.setTimeout(() => els.amountInput.focus(), 150);
  }
}

function setFormMode(record = null) {
  if (record) {
    state.editingId = record.id;
    els.dateInput.value = record.date;
    els.amountInput.value = record.amount;
    els.categoryInput.value = record.category;
    els.paymentInput.value = record.payment;
    els.noteInput.value = record.note;
    els.submitBtn.innerHTML = '<span aria-hidden="true">✓</span> 更新';
    els.formModeText.textContent = "正在编辑这笔支出";
    setActiveView("overview");
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => els.amountInput.focus(), 160);
    return;
  }

  state.editingId = null;
  els.expenseForm.reset();
  els.dateInput.value = todayISO();
  els.categoryInput.value = "餐饮";
  els.paymentInput.value = "微信";
  els.submitBtn.innerHTML = '<span aria-hidden="true">＋</span> 保存';
  els.formModeText.textContent = "输入金额后可以一步保存";
}

function renderStats() {
  const today = todayISO();
  const currentMonth = monthISO();
  const todayRecords = state.records.filter((record) => record.date === today);
  const monthRecords = recordsForMonth(currentMonth);
  const todayTotal = sum(todayRecords);
  const monthTotal = sum(monthRecords);
  const dailyBudget = Number(state.budgets.daily);
  const monthlyBudget = Number(state.budgets.monthly);
  const dailyRemaining = dailyBudget > 0 ? dailyBudget - todayTotal : null;
  const monthlyRemaining = monthlyBudget > 0 ? monthlyBudget - monthTotal : null;

  els.todayTotal.textContent = currency(todayTotal);
  els.todayCount.textContent = `${todayRecords.length} 笔`;
  els.monthTotal.textContent = currency(monthTotal);

  if (dailyRemaining !== null) {
    els.budgetRemaining.textContent = currency(dailyRemaining);
    els.budgetStatus.textContent = dailyRemaining >= 0 ? "今日预算剩余" : "今日预算已超出";
  } else if (monthlyRemaining !== null) {
    els.budgetRemaining.textContent = currency(monthlyRemaining);
    els.budgetStatus.textContent = monthlyRemaining >= 0 ? "本月预算剩余" : "本月预算已超出";
  } else {
    els.budgetRemaining.textContent = "未设置";
    els.budgetStatus.textContent = "设置预算后自动计算";
  }

  if (monthlyBudget > 0) {
    els.monthBudgetText.textContent = monthlyRemaining >= 0 ? `剩余 ${currency(monthlyRemaining)}` : `超出 ${currency(Math.abs(monthlyRemaining))}`;
  } else {
    els.monthBudgetText.textContent = dailyBudget > 0 ? `每日预算 ${currency(dailyBudget)}` : "未设置预算";
  }

  const alerts = [];
  if (dailyBudget > 0 && todayTotal > dailyBudget) alerts.push(`今日已超出预算 ${currency(todayTotal - dailyBudget)}`);
  if (monthlyBudget > 0 && monthTotal > monthlyBudget) alerts.push(`本月已超出预算 ${currency(monthTotal - monthlyBudget)}`);

  els.budgetNotice.className = "notice";
  if (alerts.length) {
    els.budgetNotice.textContent = alerts.join("，");
  } else if (dailyBudget > 0 || monthlyBudget > 0) {
    els.budgetNotice.textContent = "预算状态正常";
    els.budgetNotice.classList.add("safe");
  } else {
    els.budgetNotice.classList.add("is-hidden");
  }

  const percent = monthlyBudget > 0 ? Math.min((monthTotal / monthlyBudget) * 100, 999) : 0;
  els.budgetPercent.textContent = `${Math.round(percent)}%`;
  els.budgetFill.style.width = `${Math.min(percent, 100)}%`;
  els.budgetFill.style.background = percent > 100 ? "var(--danger)" : percent > 80 ? "var(--amber)" : "var(--primary)";
}

function animateStats() {
  document.querySelectorAll(".stat-card").forEach((panel) => {
    panel.classList.remove("is-refreshing");
    void panel.offsetWidth;
    panel.classList.add("is-refreshing");
  });
}

function renderWeekChart() {
  const days = Array.from({ length: 7 }, (_, index) => {
    const iso = dateAfter(todayISO(), index - 6);
    const total = sum(state.records.filter((record) => record.date === iso));
    return { iso, total };
  });

  const max = Math.max(...days.map((day) => day.total), 1);
  els.weekChart.innerHTML = days
    .map((day) => {
      const height = Math.max((day.total / max) * 100, day.total ? 8 : 0);
      return `
        <div class="bar-item">
          <div class="bar-value">${shortCurrency(day.total)}</div>
          <div class="bar-track">
            <span class="bar-fill" style="height:${height}%"></span>
          </div>
          <div class="bar-day">${formatDate(day.iso, { weekday: false }).replace("日", "")}</div>
        </div>
      `;
    })
    .join("");
}

function renderCategoryBreakdown(container, records, emptyText = "当前月份还没有分类数据") {
  const totals = totalsByCategory(records);
  const total = sum(records);
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  if (!rows.length) {
    container.innerHTML = `<div class="empty-state">${emptyText}</div>`;
    return;
  }

  container.innerHTML = rows
    .map(([category, amount]) => {
      const color = categoryColors[category] || categoryColors.其他;
      const percent = total > 0 ? (amount / total) * 100 : 0;
      return `
        <div class="category-row">
          <div class="category-name">
            <span class="category-dot" style="background:${color}"></span>
            <span>${category}</span>
          </div>
          <div class="category-track">
            <span class="category-fill" style="width:${percent}%;background:${color}"></span>
          </div>
          <div class="category-amount">${currency(amount)}</div>
        </div>
      `;
    })
    .join("");
}

function recordMarkup(record) {
  const color = categoryColors[record.category] || categoryColors.其他;
  const note = record.note || "无备注";
  return `
    <div class="record-item ${record.id === state.recentRecordId ? "is-new" : ""}">
      <div class="record-chip" style="background:${color}18;color:${color}">
        <span class="category-dot" style="background:${color}"></span>
        ${record.category}
      </div>
      <div class="record-payment">${record.payment || "微信"}</div>
      <div class="record-note">
        ${escapeHtml(note)}
        <small>${record.date}</small>
      </div>
      <div class="record-amount">${currency(record.amount)}</div>
      <div class="record-actions">
        <button class="mini-button" type="button" data-action="edit" data-id="${record.id}" title="编辑" aria-label="编辑">✎</button>
        <button class="mini-button delete" type="button" data-action="delete" data-id="${record.id}" title="删除" aria-label="删除">×</button>
      </div>
    </div>
  `;
}

function renderRecordList(container, records, emptyText, limit = Infinity) {
  const selected = records.slice(0, limit);
  if (!selected.length) {
    container.innerHTML = `<div class="empty-state">${emptyText}</div>`;
    return;
  }

  const groups = groupedByDate(selected);
  container.innerHTML = Object.entries(groups)
    .map(([date, dayRecords]) => {
      const items = dayRecords.map(recordMarkup).join("");
      return `
        <div class="day-group">
          <div class="day-heading">
            <strong>${formatDate(date)}</strong>
            <span>${currency(sum(dayRecords))}</span>
          </div>
          ${items}
        </div>
      `;
    })
    .join("");
}

function renderRecords() {
  const sorted = [...state.records].sort(sortByDateDesc);
  const filtered = getFilteredRecords();
  els.recentSummary.textContent = `${state.records.length} 笔记录`;
  renderRecordList(els.recentList, sorted, "还没有记录，先记下今天第一笔花费", 5);

  els.recordsSummary.textContent = `${filtered.length} 笔记录 · 合计 ${currency(sum(filtered))}`;
  renderRecordList(els.recordsList, filtered, "没有符合条件的记录");
}

function renderCalendar() {
  const month = els.calendarMonth.value || monthISO();
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(year, monthNumber - 1, 1);
  const leading = (firstDay.getDay() + 6) % 7;
  const totalDays = daysInMonth(month);
  const monthRecords = recordsForMonth(month);
  const totals = totalsByDate(monthRecords);
  const cells = [];

  for (let index = 0; index < leading; index += 1) {
    cells.push('<div class="calendar-day is-empty"></div>');
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    const total = totals[date] || 0;
    const count = monthRecords.filter((record) => record.date === date).length;
    const classes = ["calendar-day"];
    if (date === todayISO()) classes.push("today");
    if (date === state.selectedCalendarDate) classes.push("active");
    cells.push(`
      <button class="${classes.join(" ")}" type="button" data-calendar-date="${date}">
        <strong>${day}</strong>
        <span>${total ? currency(total) : "¥0"}</span>
        <small>${count} 笔</small>
      </button>
    `);
  }

  els.calendarGrid.innerHTML = cells.join("");
  renderCalendarDetail();
}

function renderCalendarDetail() {
  const date = state.selectedCalendarDate;
  if (!date) {
    els.calendarDetailTitle.textContent = "选择一个日期";
    els.calendarRecords.innerHTML = '<div class="empty-state">点击日历上的日期查看当天记录</div>';
    return;
  }

  const records = state.records.filter((record) => record.date === date).sort(sortByDateDesc);
  els.calendarDetailTitle.textContent = `${formatDate(date)} · ${currency(sum(records))}`;
  renderRecordList(els.calendarRecords, records, "这一天还没有记录");
}

function buildTrendData() {
  if (state.trendMode === "week") {
    return Array.from({ length: 7 }, (_, index) => {
      const iso = dateAfter(todayISO(), index - 6);
      return {
        label: formatDate(iso, { weekday: false }).replace("日", ""),
        total: sum(state.records.filter((record) => record.date === iso)),
      };
    });
  }

  const month = els.statsMonth.value || monthISO();
  return Array.from({ length: daysInMonth(month) }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, "0")}`;
    return {
      label: String(index + 1),
      total: sum(state.records.filter((record) => record.date === date)),
    };
  });
}

function renderTrendChart() {
  const data = buildTrendData();
  const width = 720;
  const height = 270;
  const pad = 34;
  const max = Math.max(...data.map((item) => item.total), 1);
  const step = data.length > 1 ? (width - pad * 2) / (data.length - 1) : 0;
  const points = data.map((item, index) => {
    const x = pad + index * step;
    const y = height - pad - (item.total / max) * (height - pad * 2);
    return { ...item, x, y };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${pad},${height - pad} ${line} ${width - pad},${height - pad}`;
  const labelEvery = data.length > 12 ? 5 : 1;

  els.trendChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="花费趋势折线图">
      <line class="axis" x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}"></line>
      <line class="axis" x1="${pad}" y1="${pad}" x2="${pad}" y2="${height - pad}"></line>
      <polygon class="area" points="${area}"></polygon>
      <polyline class="line" points="${line}"></polyline>
      ${points
        .map(
          (point, index) => `
            <circle class="point" cx="${point.x}" cy="${point.y}" r="5"></circle>
            ${index % labelEvery === 0 ? `<text x="${point.x}" y="${height - 8}" text-anchor="middle">${point.label}</text>` : ""}
          `
        )
        .join("")}
      <text x="${pad + 4}" y="${pad - 10}">${currency(max)}</text>
    </svg>
  `;
}

function renderPieChart(records) {
  const totals = Object.entries(totalsByCategory(records)).sort((a, b) => b[1] - a[1]);
  const total = sum(records);
  if (!totals.length || total === 0) {
    els.pieChart.style.background = "conic-gradient(var(--line) 0 100%)";
    return;
  }

  let start = 0;
  const slices = totals.map(([category, amount]) => {
    const percent = (amount / total) * 100;
    const end = start + percent;
    const color = categoryColors[category] || categoryColors.其他;
    const slice = `${color} ${start}% ${end}%`;
    start = end;
    return slice;
  });
  els.pieChart.style.background = `conic-gradient(${slices.join(",")})`;
}

function renderStatistics() {
  const month = els.statsMonth.value || monthISO();
  const monthRecords = recordsForMonth(month);
  const total = sum(monthRecords);
  const dateTotals = Object.entries(totalsByDate(monthRecords)).sort((a, b) => b[1] - a[1]);
  const highest = dateTotals[0];

  els.totalSpent.textContent = currency(total);
  els.averageDaily.textContent = currency(total / Math.max(daysElapsedForMonth(month), 1));
  els.highestDay.textContent = highest ? `${highest[0].slice(5)} · ${currency(highest[1])}` : "暂无";

  renderTrendChart();
  renderPieChart(monthRecords);
  renderCategoryBreakdown(els.categoryRank, monthRecords, "当前月份还没有统计数据");
}

function renderBudgetForm() {
  els.dailyBudgetInput.value = state.budgets.daily;
  els.monthlyBudgetInput.value = state.budgets.monthly;
}

function renderThemeControls() {
  document.body.dataset.theme = state.settings.theme;
  els.themeToggleBtn.textContent = state.settings.theme === "dark" ? "☀" : "☾";
  els.darkModeToggle.checked = state.settings.theme === "dark";
}

function render() {
  renderStats();
  renderWeekChart();
  renderCategoryBreakdown(els.categoryBreakdown, recordsForMonth(monthISO()));
  renderRecords();
  renderCalendar();
  renderStatistics();
  renderThemeControls();
  animateStats();
}

function showToast(message) {
  if (!els.toast) return;
  clearTimeout(state.toastTimer);
  els.toast.textContent = message;
  els.toast.classList.remove("is-visible");
  void els.toast.offsetWidth;
  els.toast.classList.add("is-visible");
  state.toastTimer = window.setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 1800);
}

function pulseSubmitButton() {
  els.submitBtn.classList.remove("is-saving");
  void els.submitBtn.offsetWidth;
  els.submitBtn.classList.add("is-saving");
  window.setTimeout(() => els.submitBtn.classList.remove("is-saving"), 450);
}

function addOrUpdateRecord(event) {
  event.preventDefault();
  const amount = Number(els.amountInput.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    els.amountInput.focus();
    return;
  }

  const payload = {
    date: els.dateInput.value,
    amount: amount.toFixed(2),
    category: els.categoryInput.value,
    payment: els.paymentInput.value,
    note: els.noteInput.value.trim(),
  };

  const isEditing = Boolean(state.editingId);
  if (isEditing) {
    state.records = state.records.map((record) =>
      record.id === state.editingId ? { ...record, ...payload } : record
    );
    state.recentRecordId = state.editingId;
  } else {
    const id = crypto.randomUUID();
    state.records.push({
      id,
      createdAt: Date.now(),
      ...payload,
    });
    state.recentRecordId = id;
  }

  saveRecords();
  setFormMode();
  render();
  pulseSubmitButton();
  showToast(isEditing ? "记录已更新" : "已保存这笔支出");
  window.setTimeout(() => {
    state.recentRecordId = null;
    renderRecords();
    renderCalendarDetail();
  }, 900);
}

function updateBudget(event) {
  event.preventDefault();
  state.budgets = {
    daily: els.dailyBudgetInput.value,
    monthly: els.monthlyBudgetInput.value,
  };
  saveBudgets();
  render();
  showToast("预算已更新");
}

function handleRecordAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const record = state.records.find((item) => item.id === button.dataset.id);
  if (!record) return;

  if (button.dataset.action === "edit") {
    setFormMode(record);
    return;
  }

  if (button.dataset.action === "delete" && confirm("删除这笔记录？")) {
    state.records = state.records.filter((item) => item.id !== record.id);
    saveRecords();
    if (state.editingId === record.id) setFormMode();
    render();
    showToast("记录已删除");
  }
}

function clearAllRecords() {
  if (!state.records.length) return;
  if (!confirm("确定清空所有支出记录？这个操作无法撤销。")) return;

  state.records = [];
  saveRecords();
  setFormMode();
  render();
  showToast("记录已清空");
}

function exportRows() {
  return [...state.records]
    .sort(sortByDateDesc)
    .map((record) => [record.date, record.category, record.payment, record.amount, record.note]);
}

function exportCsv() {
  const header = ["日期", "分类", "支付方式", "金额", "备注"];
  const rows = exportRows();
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  downloadBlob(`每日花费-${todayISO()}.csv`, `\ufeff${csv}`, "text/csv;charset=utf-8");
  showToast("CSV 已导出");
}

function exportExcel() {
  const header = ["日期", "分类", "支付方式", "金额", "备注"];
  const rows = exportRows();
  const table = `
    <table>
      <thead><tr>${header.map((cell) => `<th>${cell}</th>`).join("")}</tr></thead>
      <tbody>
        ${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}
      </tbody>
    </table>
  `;
  downloadBlob(
    `每日花费-${todayISO()}.xls`,
    `\ufeff<html><head><meta charset="utf-8"></head><body>${table}</body></html>`,
    "application/vnd.ms-excel;charset=utf-8"
  );
  showToast("Excel 已导出");
}

function downloadBlob(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function toggleTheme(forceTheme = null) {
  state.settings.theme = forceTheme || (state.settings.theme === "dark" ? "light" : "dark");
  saveSettings();
  renderThemeControls();
}

function handleCalendarClick(event) {
  const button = event.target.closest("[data-calendar-date]");
  if (!button) return;
  state.selectedCalendarDate = button.dataset.calendarDate;
  renderCalendar();
}

function boot() {
  loadData();
  els.currentDateLabel.textContent = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());

  const currentMonth = monthISO();
  els.calendarMonth.value = currentMonth;
  els.statsMonth.value = currentMonth;
  els.startDateFilter.value = `${currentMonth}-01`;
  els.endDateFilter.value = todayISO();
  renderBudgetForm();
  renderThemeControls();
  setFormMode();
  render();

  els.expenseForm.addEventListener("submit", addOrUpdateRecord);
  els.budgetForm.addEventListener("submit", updateBudget);
  els.resetFormBtn.addEventListener("click", () => setFormMode());
  els.focusAmountBtn.addEventListener("click", () => {
    setActiveView("overview");
    window.setTimeout(() => els.amountInput.focus(), 140);
  });
  els.navButtons.forEach((button) => {
    button.addEventListener("click", () => setActiveView(button.dataset.nav));
  });
  [els.recentList, els.recordsList, els.calendarRecords].forEach((list) => {
    list.addEventListener("click", handleRecordAction);
  });
  [
    els.startDateFilter,
    els.endDateFilter,
    els.categoryFilter,
    els.paymentFilter,
    els.minAmountFilter,
    els.maxAmountFilter,
    els.searchInput,
  ].forEach((control) => control.addEventListener("input", renderRecords));
  els.calendarMonth.addEventListener("input", () => {
    state.selectedCalendarDate = "";
    renderCalendar();
  });
  els.calendarGrid.addEventListener("click", handleCalendarClick);
  els.statsMonth.addEventListener("input", renderStatistics);
  els.trendButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.trendMode = button.dataset.trend;
      els.trendButtons.forEach((item) => item.classList.toggle("active", item === button));
      renderStatistics();
    });
  });
  els.themeToggleBtn.addEventListener("click", () => toggleTheme());
  els.darkModeToggle.addEventListener("change", () => toggleTheme(els.darkModeToggle.checked ? "dark" : "light"));
  els.exportCsvBtn.addEventListener("click", exportCsv);
  els.exportCsvBtnSettings.addEventListener("click", exportCsv);
  els.exportExcelBtn.addEventListener("click", exportExcel);
  els.clearAllBtn.addEventListener("click", clearAllRecords);
}

boot();
