[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/lailaiya-wq/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/lailaiya-wq/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# Hearth — Household Budget

Hearth is a small, offline household budget book for the Rivera household. Plan the month, write down what you spend, watch the bills, and save toward goals — all in the browser, with nothing sent anywhere and no network requests at all.

## What it does

- **Dashboard** — left-to-spend for the month, daily pace, income / spent / saved, a spending donut, a twelve-month income-vs-spent chart, budgets to watch, upcoming bills, recent transactions, and savings goals.
- **Transactions** — add income or expenses, filter by category, search notes, delete entries; totals update everywhere.
- **Budgets** — a monthly plan per category with progress bars, over-budget warnings, and editable budgets.
- **Goals** — four savings goals with progress, add-funds, and a new-goal form.
- **Bills** — eleven recurring bills in due-date order, with mark-paid toggles and an add-bill form.
- **Reports** — twelve-month chart, spending by category with shares, a 50/30/20 check that splits the month's real spending into needs / wants / saved against the rule, a what-if calculator (cut a category by $X a month and see the new spend, savings rate, and yearly saving, live as you type), and plain-language insights.
- **Settings** — household facts, export data as JSON, import it back, and reset to the demo month.

All data persists in `localStorage`. The demo month is November 2026: $10,450 income, $3,769.31 spent, $6,680.69 saved across 39 transactions in 12 categories.

## Run it

Serve `app/` with any static server and open `index.html` — no build step, no dependencies:

```sh
cd app
python3 -m http.server 8080
# open http://localhost:8080
```

Or with Node:

```sh
npx --yes serve app
```

Desktop and phone layouts both work; the site makes zero network requests.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## License

MIT — see [LICENSE](LICENSE).
