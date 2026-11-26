"use strict";
/* Ledgerly — household budget dashboard. Vanilla JS, localStorage only. */

var LS_KEY = "ledgerly.v1";

var EXPENSE_CATS = ["Housing", "Food & Groceries", "Dining Out", "Transport", "Utilities", "Entertainment", "Health", "Shopping", "Other"];
var INCOME_CATS = ["Salary", "Freelance", "Investments", "Other Income"];
var CAT_COLORS = {
  "Housing": "#3b6fe0", "Food & Groceries": "#1d9e75", "Dining Out": "#e8a13a",
  "Transport": "#8b5cf6", "Utilities": "#0ea5b7", "Entertainment": "#ec5f92",
  "Health": "#d64545", "Shopping": "#f0763a", "Other": "#8494ad",
  "Salary": "#1d9e75", "Freelance": "#3b6fe0", "Investments": "#8b5cf6", "Other Income": "#8494ad"
};
var DEFAULT_BUDGETS = {
  "Housing": 1500, "Food & Groceries": 600, "Dining Out": 200, "Transport": 250,
  "Utilities": 300, "Entertainment": 150, "Health": 200, "Shopping": 250, "Other": 150
};

function uid() { return "tx-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function monthKey(y, m) { return y + "-" + pad(m + 1); }
function todayStr() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function money(n) {
  var sign = n < 0 ? "-$" : "$";
  return sign + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/* ---------- Seed data (first load only) ---------- */
function seedData() {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth();
  function d(day, monthsAgo) {
    var dt = new Date(y, m - (monthsAgo || 0), day);
    return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate());
  }
  var txs = [
    ["income", "Salary", 4200, d(1), "Monthly salary"],
    ["expense", "Housing", 1450, d(2), "Rent"],
    ["expense", "Utilities", 168.40, d(4), "Electricity + water"],
    ["expense", "Food & Groceries", 96.25, d(5), "Weekly groceries"],
    ["expense", "Transport", 60, d(6), "Transit pass"],
    ["expense", "Dining Out", 42.80, d(8), "Lunch with friends"],
    ["expense", "Food & Groceries", 118.60, d(12), "Groceries + household items"],
    ["income", "Freelance", 350, d(13), "Freelance project payment"],
    ["expense", "Entertainment", 15.99, d(14), "Streaming subscription"],
    ["expense", "Health", 55, d(15), "Pharmacy"],
    ["expense", "Shopping", 89.99, d(17), "Running shoes"],
    ["expense", "Food & Groceries", 74.30, d(19), "Groceries"],
    ["expense", "Utilities", 45, d(20), "Internet bill"],
    ["expense", "Transport", 28.50, d(21), "Fuel"],
    ["income", "Salary", 4200, d(1, 1), "Monthly salary"],
    ["expense", "Housing", 1450, d(2, 1), "Rent"],
    ["expense", "Food & Groceries", 210.45, d(9, 1), "Groceries"],
    ["expense", "Utilities", 172.10, d(10, 1), "Electricity + water"]
  ].map(function (r) {
    return { id: uid() + Math.random().toString(36).slice(2, 5), type: r[0], category: r[1], amount: r[2], date: r[3], note: r[4], sample: true };
  });
  return {
    transactions: txs,
    budgets: Object.assign({}, DEFAULT_BUDGETS),
    goal: { name: "Emergency fund", target: 10000, saved: 3250 },
    seeded: true
  };
}

/* ---------- State ---------- */
var state;
try {
  var raw = localStorage.getItem(LS_KEY);
  state = raw ? JSON.parse(raw) : seedData();
  if (!state || !Array.isArray(state.transactions)) state = seedData();
} catch (e) { state = seedData(); }

var viewDate = new Date(); viewDate.setDate(1);
var formType = "expense";
var editingId = null;

function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ } }
save();

/* ---------- DOM helpers ---------- */
function $(id) { return document.getElementById(id); }
function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function monthTxs() {
  var key = monthKey(viewDate.getFullYear(), viewDate.getMonth());
  return state.transactions
    .filter(function (t) { return t.date.slice(0, 7) === key; })
    .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
}

/* ---------- Rendering ---------- */
function render() {
  var y = viewDate.getFullYear(), m = viewDate.getMonth();
  var names = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  $("monthName").textContent = names[m] + " " + y;
  var lastDay = new Date(y, m + 1, 0).getDate();
  $("monthRange").textContent = names[m].slice(0, 3) + " 1 – " + names[m].slice(0, 3) + " " + lastDay;

  var txs = monthTxs();
  var income = 0, expense = 0, inCount = 0, outCount = 0;
  txs.forEach(function (t) {
    if (t.type === "income") { income += t.amount; inCount++; } else { expense += t.amount; outCount++; }
  });
  var balance = income - expense;
  $("sumIncome").textContent = money(income);
  $("sumExpense").textContent = money(expense);
  $("sumIncomeCount").textContent = inCount + (inCount === 1 ? " transaction" : " transactions");
  $("sumExpenseCount").textContent = outCount + (outCount === 1 ? " transaction" : " transactions");
  var balEl = $("sumBalance");
  balEl.textContent = money(balance);
  balEl.className = balance < 0 ? "negative" : "positive";
  $("sumBalanceNote").textContent = balance < 0 ? "Spending exceeded income" : balance > 0 ? "Left to allocate or save" : "Perfectly balanced";
  var rate = income > 0 ? Math.round((balance / income) * 100) : 0;
  $("sumRate").textContent = rate + "%";

  renderList(txs);
  renderCategories(txs);
  renderBudgets(txs);
  renderGoal();
}

function renderList(txs) {
  var list = $("txList");
  list.innerHTML = "";
  $("txEmpty").classList.toggle("hidden", txs.length > 0);
  txs.forEach(function (t) {
    var li = el("li", "tx-item");
    var dot = el("span", "tx-dot");
    dot.style.background = CAT_COLORS[t.category] || "#8494ad";
    var main = el("div", "tx-main");
    main.appendChild(el("strong", null, t.note || t.category));
    main.appendChild(el("small", null, t.date + " · " + t.category + (t.sample ? " · sample" : "")));
    var amt = el("span", "tx-amount " + (t.type === "income" ? "in" : "out"),
      (t.type === "income" ? "+" : "−") + money(t.amount).replace("-", ""));
    var tools = el("div", "tx-tools");
    var editBtn = el("button", "icon-btn", "Edit");
    editBtn.type = "button";
    editBtn.addEventListener("click", function () { startEdit(t.id); });
    var delBtn = el("button", "icon-btn del", "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", function () {
      if (confirm("Delete this transaction?")) {
        state.transactions = state.transactions.filter(function (x) { return x.id !== t.id; });
        if (editingId === t.id) cancelEdit();
        save(); render();
      }
    });
    tools.appendChild(editBtn); tools.appendChild(delBtn);
    li.appendChild(dot); li.appendChild(main); li.appendChild(amt); li.appendChild(tools);
    list.appendChild(li);
  });
}

function categoryTotals(txs) {
  var totals = {};
  txs.forEach(function (t) { if (t.type === "expense") totals[t.category] = (totals[t.category] || 0) + t.amount; });
  return Object.keys(totals).map(function (k) { return { category: k, total: totals[k] }; })
    .sort(function (a, b) { return b.total - a.total; });
}

function renderCategories(txs) {
  var rows = categoryTotals(txs);
  var wrap = $("catBars");
  wrap.innerHTML = "";
  var totalExp = rows.reduce(function (s, r) { return s + r.total; }, 0);
  if (!rows.length) wrap.appendChild(el("p", "none-note", "No expenses recorded this month."));
  var max = rows.length ? rows[0].total : 0;
  rows.forEach(function (r) {
    var row = el("div", "cat-row");
    var head = el("div", "cat-row-head");
    head.appendChild(el("span", null, r.category));
    head.appendChild(el("strong", null, money(r.total) + (totalExp ? " · " + Math.round((r.total / totalExp) * 100) + "%" : "")));
    var bar = el("div", "bar");
    var fill = el("div", "bar-fill");
    fill.style.width = (max ? (r.total / max) * 100 : 0) + "%";
    fill.style.background = CAT_COLORS[r.category] || "#3b6fe0";
    bar.appendChild(fill);
    row.appendChild(head); row.appendChild(bar);
    wrap.appendChild(row);
  });
  drawChart(rows);
}

/* Hand-drawn horizontal bar chart on canvas — no chart library. */
function drawChart(rows) {
  var canvas = $("catChart");
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.font = "13px 'Segoe UI', system-ui, sans-serif";
  if (!rows.length) {
    ctx.fillStyle = "#6b7690";
    ctx.fillText("No expense data for this month yet.", 16, 30);
    canvas.style.height = "60px";
    return;
  }
  var top = rows.slice(0, 6);
  var rowH = 44, labelW = 130, maxBarW = W - labelW - 90;
  canvas.style.height = (top.length * rowH + 16) + "px";
  var max = top[0].total;
  top.forEach(function (r, i) {
    var y0 = 14 + i * rowH;
    ctx.fillStyle = "#16213a";
    ctx.fillText(r.category.length > 16 ? r.category.slice(0, 15) + "…" : r.category, 4, y0 + 16);
    ctx.fillStyle = CAT_COLORS[r.category] || "#3b6fe0";
    var w = Math.max(3, (r.total / max) * maxBarW);
    var rds = 5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(labelW, y0, w, 20, rds); else ctx.rect(labelW, y0, w, 20);
    ctx.fill();
    ctx.fillStyle = "#16213a";
    ctx.fillText(money(r.total), labelW + w + 10, y0 + 15);
  });
}

function renderBudgets(txs) {
  var spent = {};
  txs.forEach(function (t) { if (t.type === "expense") spent[t.category] = (spent[t.category] || 0) + t.amount; });
  var wrap = $("budgetList");
  wrap.innerHTML = "";
  EXPENSE_CATS.forEach(function (cat) {
    var limit = Number(state.budgets[cat]) || 0;
    var used = spent[cat] || 0;
    var pct = limit > 0 ? (used / limit) * 100 : 0;
    var row = el("div", "budget-row");
    var head = el("div", "budget-row-head");
    head.appendChild(el("span", null, cat));
    var right = el("span");
    var usedEl = el("strong", null, money(used) + " of ");
    var input = document.createElement("input");
    input.type = "number"; input.min = "0"; input.step = "1"; input.value = limit || "";
    input.placeholder = "No limit"; input.setAttribute("aria-label", "Monthly budget for " + cat);
    input.addEventListener("change", function () {
      state.budgets[cat] = Math.max(0, Number(input.value) || 0);
      save(); render();
    });
    right.appendChild(usedEl); right.appendChild(input);
    head.appendChild(right);
    var bar = el("div", "bar");
    var fill = el("div", "bar-fill" + (pct >= 100 ? " over" : pct >= 80 ? " warn" : ""));
    fill.style.width = Math.min(100, pct) + "%";
    fill.style.background = pct >= 80 ? "" : (CAT_COLORS[cat] || "#3b6fe0");
    if (pct >= 80) fill.style.background = pct >= 100 ? "#d64545" : "#e8a13a";
    bar.appendChild(fill);
    row.appendChild(head); row.appendChild(bar);
    var status = el("div", "budget-status" + (pct >= 100 ? " over" : pct >= 80 ? " warn" : ""));
    if (limit <= 0) status.textContent = "No budget set";
    else if (pct >= 100) status.textContent = "Over budget by " + money(used - limit) + " — time to ease off this category.";
    else if (pct >= 80) status.textContent = "Close to the limit: " + money(limit - used) + " left.";
    else status.textContent = money(limit - used) + " left this month.";
    row.appendChild(status);
    wrap.appendChild(row);
  });
}

function renderGoal() {
  var g = state.goal || { name: "", target: 0, saved: 0 };
  if (document.activeElement !== $("goalName")) $("goalName").value = g.name || "";
  if (document.activeElement !== $("goalTarget")) $("goalTarget").value = g.target || "";
  if (document.activeElement !== $("goalSaved")) $("goalSaved").value = g.saved || "";
  var pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
  $("goalLabel").textContent = g.name ? g.name + " — " + money(g.saved || 0) + " of " + money(g.target || 0) : "No goal set";
  $("goalPct").textContent = pct + "%";
  $("goalBar").style.width = pct + "%";
  $("goalRemaining").textContent = g.target > 0
    ? (g.saved >= g.target ? "Goal reached — congratulations!" : money(g.target - g.saved) + " to go. Keep it up.")
    : "Set a target above to start tracking.";
}

/* ---------- Form / CRUD ---------- */
function fillCategories() {
  var sel = $("txCategory");
  var cats = formType === "income" ? INCOME_CATS : EXPENSE_CATS;
  var current = sel.value;
  sel.innerHTML = "";
  cats.forEach(function (c) {
    var o = el("option", null, c); o.value = c; sel.appendChild(o);
  });
  if (cats.indexOf(current) >= 0) sel.value = current;
}
function setFormType(t) {
  formType = t;
  $("typeExpense").classList.toggle("active", t === "expense");
  $("typeIncome").classList.toggle("active", t === "income");
  fillCategories();
}
function startEdit(id) {
  var t = state.transactions.filter(function (x) { return x.id === id; })[0];
  if (!t) return;
  editingId = id;
  setFormType(t.type);
  $("txId").value = t.id;
  $("txAmount").value = t.amount;
  $("txDate").value = t.date;
  $("txCategory").value = t.category;
  $("txNote").value = t.note || "";
  $("formTitle").textContent = "Edit Transaction";
  $("submitBtn").textContent = "Save Changes";
  $("cancelEdit").classList.remove("hidden");
  $("txAmount").focus();
}
function cancelEdit() {
  editingId = null;
  $("txForm").reset();
  $("txId").value = "";
  $("txDate").value = todayStr();
  $("formTitle").textContent = "Add Transaction";
  $("submitBtn").textContent = "Add Transaction";
  $("cancelEdit").classList.add("hidden");
}

$("txForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var amount = Number($("txAmount").value);
  var date = $("txDate").value;
  if (!(amount > 0) || !date) return;
  var data = {
    type: formType, category: $("txCategory").value,
    amount: Math.round(amount * 100) / 100, date: date,
    note: $("txNote").value.trim()
  };
  if (editingId) {
    state.transactions = state.transactions.map(function (t) {
      return t.id === editingId ? Object.assign({}, t, data, { sample: false }) : t;
    });
  } else {
    state.transactions.push(Object.assign({ id: uid(), sample: false }, data));
  }
  /* Jump the view to the month of the saved transaction. */
  var parts = date.split("-");
  viewDate = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
  cancelEdit(); save(); render();
});
$("typeExpense").addEventListener("click", function () { setFormType("expense"); });
$("typeIncome").addEventListener("click", function () { setFormType("income"); });
$("cancelEdit").addEventListener("click", cancelEdit);

$("goalForm").addEventListener("submit", function (ev) {
  ev.preventDefault();
  state.goal = {
    name: $("goalName").value.trim(),
    target: Math.max(0, Number($("goalTarget").value) || 0),
    saved: Math.max(0, Number($("goalSaved").value) || 0)
  };
  save(); render();
});

/* ---------- Month navigation ---------- */
$("prevMonth").addEventListener("click", function () { viewDate.setMonth(viewDate.getMonth() - 1); render(); });
$("nextMonth").addEventListener("click", function () { viewDate.setMonth(viewDate.getMonth() + 1); render(); });
$("todayBtn").addEventListener("click", function () { viewDate = new Date(); viewDate.setDate(1); render(); });

/* ---------- Sample data & CSV ---------- */
$("clearSample").addEventListener("click", function () {
  var n = state.transactions.filter(function (t) { return t.sample; }).length;
  if (!n) { alert("No sample data left — everything here is your own data."); return; }
  if (!confirm("Remove the " + n + " sample transactions? Your own entries stay untouched.")) return;
  state.transactions = state.transactions.filter(function (t) { return !t.sample; });
  save(); render();
});

$("exportCsv").addEventListener("click", function () {
  function q(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
  var lines = ["date,type,category,amount,note"];
  state.transactions.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (t) {
    lines.push([t.date, t.type, q(t.category), t.amount.toFixed(2), q(t.note || "")].join(","));
  });
  var blob = new Blob([lines.join("\n")], { type: "text/csv" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ledgerly-transactions.csv";
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
});

/* ---------- Init ---------- */
$("txDate").value = todayStr();
setFormType("expense");
render();
