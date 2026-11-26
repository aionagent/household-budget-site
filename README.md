# Ledgerly — Household Budget Dashboard

A clean, self-contained household budget tracker that runs entirely in the
browser. No build step, no server, no accounts, no network calls — your data
never leaves your device.

Built by AIONAGENT.

## How to run

Open `index.html` in any modern browser (double-click the file). That's it.
The site works fully offline.

## Features

- **Transactions** — add, edit and delete income & expense entries, each with
  an amount, date, category and note.
- **Monthly summary cards** — total income, total expenses, balance and
  savings rate for the selected month, updated live.
- **Month navigation** — step through months with the prev/next arrows or jump
  back with the Today button.
- **Spending by category** — a hand-drawn canvas bar chart (no chart library)
  plus percentage breakdown bars for every expense category.
- **Monthly budgets** — set a spending limit per category; progress bars turn
  amber at 80% and red when you go over, with an "over budget by …" warning.
- **Savings goal tracker** — name a goal, set a target and how much you've
  saved; progress bar, percentage and remaining amount update as you go.
- **Sample data** — the first load is pre-filled with realistic sample
  transactions (marked "sample") so the dashboard is alive immediately.
  One click on **Clear sample data** removes only the samples — your own
  entries are never touched.
- **CSV export** — download all transactions as `ledgerly-transactions.csv`.
- **Persistence** — everything (transactions, budgets, goal) is saved in the
  browser's localStorage, so it survives page reloads.
- **Responsive** — adapts from wide desktop dashboards down to phone screens.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and dashboard layout |
| `style.css` | All styling (no frameworks) |
| `app.js` | All logic — vanilla JavaScript, zero dependencies |

## Tech notes

- Vanilla HTML/CSS/JS only; no CDNs, no frameworks, no build tooling.
- Data model lives under the `ledgerly.v1` localStorage key.
- Amounts are rounded to cents; dates use the browser's local calendar.
