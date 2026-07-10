# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a pure client-side single-page application using HTML5, CSS3, and vanilla JavaScript with no build tools or backend. The implementation follows the Revealing Module Pattern inside a single `js/app.js` file, with all modules wired in a top-level `init()` call. Chart.js is loaded via CDN.

## Tasks

- [x] 1. Set up project structure and HTML scaffold
  - Create the folder structure: `css/` and `js/` directories at the project root
  - Create `index.html` with semantic HTML5 structure including: Balance Display section, Input Form with name/amount/category fields and submit button, Sort Control dropdown, Spend Limit input, Theme Toggle button, Transaction List container, pie chart `<canvas>`, and storage notification banner (hidden by default)
  - Add Chart.js CDN `<script>` tag before the closing `</body>` tag
  - Add `<script src="js/app.js">` after the Chart.js CDN tag
  - Add `<link rel="stylesheet" href="css/style.css">` in `<head>`
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 2. Implement CSS styling (light and dark mode)
  - Create `css/style.css` with base layout styles for all components (form, list, balance, chart, controls)
  - Style the Transaction List to be scrollable (`overflow-y: auto` with a fixed max-height)
  - Add `[data-theme="dark"]` selector overrides for all page elements including background, text, form, list rows, and chart container
  - Add `.tx-over-limit` class style for highlighted transaction rows (distinct visual treatment such as a warning background or border)
  - Add styles for the storage notification banner (visible/hidden states)
  - Add inline field-level error message styles
  - _Requirements: 2.3, 7.2, 8.2, 8.3, 9.1_

- [x] 3. Implement Store module
  - [x] 3.1 Write the Store module in `js/app.js`
    - Define `transactions` in-memory array and LocalStorage key constants (`ebv_transactions`, `ebv_theme`)
    - Implement `Store.load()`: read and `JSON.parse` from LocalStorage; on any error (unavailable or malformed JSON) set array to `[]` and call `Renderer.showStorageNotification()`
    - Implement `Store.save()`: `JSON.stringify` the array and write to LocalStorage inside a `try/catch`
    - Implement `Store.add(tx)`: push to array and call `save()`
    - Implement `Store.remove(id)`: filter array by id and call `save()`; no-op if id not found
    - Implement `Store.getAll()`: return a shallow copy of the array
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 3.2 Write property test for transaction persistence round-trip
    - **Property 3: Transaction persistence round-trip**
    - Generator: arbitrary valid Transaction objects (random name, positive amount, random category from `["Food","Transport","Fun"]`)
    - Assert: `JSON.parse(JSON.stringify([tx]))[0]` has equal `id`, `name`, `amount`, and `category`
    - Tag comment: `// Feature: expense-budget-visualizer, Property 3: Transaction persistence round-trip`
    - **Validates: Requirements 5.1, 5.2, 5.3**

- [x] 4. Implement Validator module
  - [x] 4.1 Write the Validator module in `js/app.js`
    - Implement `Validator.validate(name, amount, category)` as a pure function with no DOM access
    - Rule — name: reject if empty or whitespace-only after trim
    - Rule — amount: reject if not parseable as a finite number strictly greater than 0
    - Rule — category: reject if not one of `["Food", "Transport", "Fun"]`
    - Return `{ valid: boolean, errors: { name?, amount?, category? } }`
    - _Requirements: 1.1, 1.3, 1.4_

  - [ ]* 4.2 Write property test for Validator amount rejection (Property 1)
    - **Property 1: Validator rejects non-positive amounts**
    - Generator: arbitrary strings that are NOT valid positive-number strings (empty string, `"0"`, negative numbers, `"NaN"`, alphanumeric strings)
    - Assert: `Validator.validate("Item", input, "Food").valid === false` and `errors.amount` is defined
    - Tag comment: `// Feature: expense-budget-visualizer, Property 1: Validator rejects non-positive amounts`
    - **Validates: Requirements 1.4**

  - [ ]* 4.3 Write property test for Validator blank name rejection (Property 2)
    - **Property 2: Validator rejects blank item names**
    - Generator: arbitrary strings composed only of whitespace characters (`fc.stringOf(fc.constantFrom(' ', '\t', '\n'))`)
    - Assert: `Validator.validate(input, "10", "Food").valid === false` and `errors.name` is defined
    - Tag comment: `// Feature: expense-budget-visualizer, Property 2: Validator rejects blank item names`
    - **Validates: Requirements 1.3**

- [x] 5. Implement ChartManager module
  - [x] 5.1 Write the ChartManager module in `js/app.js`
    - Implement `ChartManager.init(canvasId)`: check `typeof Chart === 'undefined'`; if missing, log a warning and set an internal flag to skip updates; otherwise create the Chart.js pie chart instance and store it
    - Implement `ChartManager.update(transactions)`: compute per-category totals (Food, Transport, Fun) from the transactions array; call `chart.data.datasets[0].data = [...]` and `chart.update()` using the stored instance; use fixed colors `#FF6384`, `#36A2EB`, `#FFCE56`
    - When `transactions` is empty, pass zero-filled data arrays so Chart.js renders its built-in "no data" state without error messages
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 5.2 Write property test for category totals partition (Property 5)
    - **Property 5: Category totals partition total spending**
    - Generator: arrays of 0–50 valid transactions with random positive amounts and random categories
    - Assert: sum of all per-category totals equals `transactions.reduce((s, t) => s + t.amount, 0)`
    - Tag comment: `// Feature: expense-budget-visualizer, Property 5: Category totals partition total spending`
    - **Validates: Requirements 4.1, 4.2, 4.3**

- [x] 6. Implement SortManager and SpendLimitManager modules
  - [x] 6.1 Write the SortManager module in `js/app.js`
    - Implement `SortManager.sort(transactions, option)` as a pure function that never mutates the input array
    - Support options: `'amount-asc'` (ascending by amount), `'amount-desc'` (descending by amount), `'category-az'` (alphabetical by category), `'none'` (original insertion order)
    - Return a new sorted array; do not modify `Store` data
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 6.2 Write property test for sort as permutation (Property 6)
    - **Property 6: Sort produces a permutation**
    - Generator: arrays of 0–20 valid transactions, arbitrary `SortOption` from the four valid values
    - Assert: `sorted.length === original.length` and every `id` from original appears in sorted exactly once
    - Tag comment: `// Feature: expense-budget-visualizer, Property 6: Sort produces a permutation`
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4**

  - [x] 6.3 Write the SpendLimitManager module in `js/app.js`
    - Implement `SpendLimitManager.exceeds(transaction, limit)`: return `false` if `limit` is `null` or not a finite number; otherwise return `transaction.amount > limit`
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ]* 6.4 Write property test for spend-limit highlight correctness (Property 7)
    - **Property 7: Spend-limit highlight correctness**
    - Generator: arbitrary transaction with random positive `amount`, arbitrary numeric limit value (including `null`)
    - Assert: `SpendLimitManager.exceeds(tx, limit) === (limit !== null && tx.amount > limit)`
    - Tag comment: `// Feature: expense-budget-visualizer, Property 7: Spend-limit highlight correctness`
    - **Validates: Requirements 7.2, 7.3, 7.4**

- [x] 7. Checkpoint — core logic complete
  - Ensure all property-based tests (Properties 1–7) pass before proceeding.
  - Ensure `Store`, `Validator`, `ChartManager`, `SortManager`, and `SpendLimitManager` are implemented and exported via the Revealing Module Pattern.

- [x] 8. Implement ThemeManager module
  - [x] 8.1 Write the ThemeManager module in `js/app.js`
    - Implement `ThemeManager.load()`: read `ebv_theme` from LocalStorage; if value is `"dark"` set `document.documentElement.setAttribute('data-theme', 'dark')`, otherwise set `'light'` (or remove the attribute); this call MUST execute synchronously at the very top of `app.js` before any rendering logic
    - Implement `ThemeManager.toggle()`: read current `data-theme` attribute, flip to the opposite value, write the new value to LocalStorage under `ebv_theme`, and apply the attribute immediately
    - Implement `ThemeManager.getCurrent()`: return the current value of `data-theme` attribute as `'dark'` or `'light'`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 9. Implement Renderer module
  - [x] 9.1 Write the Renderer module in `js/app.js`
    - Implement `Renderer.renderList(transactions, spendLimit, sortOption)`: sort using `SortManager.sort()`, then build and replace the Transaction List DOM with one row per transaction showing name, amount, and category; apply `tx-over-limit` CSS class via `SpendLimitManager.exceeds()` on each row; each row includes a delete button with the transaction `id` as a `data-id` attribute
    - Implement `Renderer.renderBalance(transactions)`: compute the sum of all `amount` fields and update the Balance Display DOM element
    - Implement `Renderer.renderChart(transactions)`: delegate to `ChartManager.update(transactions)`
    - Implement `Renderer.showFormErrors(errors)`: display inline error messages next to the relevant fields (name, amount, category)
    - Implement `Renderer.clearFormErrors()`: remove all inline error messages
    - Implement `Renderer.showStorageNotification(message)`: make the notification banner visible with the given message
    - _Requirements: 1.3, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 4.1, 4.5, 5.4, 7.2, 7.3, 7.4_

  - [ ]* 9.2 Write property test for balance equals sum of amounts (Property 4)
    - **Property 4: Balance equals sum of all amounts**
    - Generator: arrays of 0–50 valid transactions with random positive amounts
    - Assert: `computeBalance(txList) === txList.reduce((s, t) => s + t.amount, 0)`
    - Tag comment: `// Feature: expense-budget-visualizer, Property 4: Balance equals sum of all amounts`
    - **Validates: Requirements 3.1, 3.2, 3.3**

- [x] 10. Implement EventBus and wire everything together
  - [x] 10.1 Write the EventBus module and `init()` function in `js/app.js`
    - In `init()`, call `ThemeManager.load()` synchronously as the very first statement
    - Call `Store.load()` to hydrate the in-memory array on page load
    - Call `Renderer.renderList()`, `Renderer.renderBalance()`, and `Renderer.renderChart()` with the initial data to render all components on first load
    - Call `ChartManager.init('chart-canvas')` to initialize the Chart.js instance
    - Wire the Input Form submit event: call `Validator.validate()`, if invalid call `Renderer.showFormErrors()` and return; if valid call `Renderer.clearFormErrors()`, create a Transaction object with `crypto.randomUUID()` (or a UUID v4 fallback), call `Store.add()`, re-render all components, and reset the form
    - Wire each transaction row's delete button (via event delegation on the list container): call `Store.remove(id)`, re-render all components
    - Wire the Sort Control `change` event: update the in-memory `sortOption` variable, call `Renderer.renderList()` with the new option
    - Wire the Spend Limit input `input` event: parse the value as a number, update the in-memory `spendLimit` variable, call `Renderer.renderList()` to re-evaluate highlights
    - Wire the Theme Toggle `click` event: call `ThemeManager.toggle()`
    - Call `init()` as the last statement in `app.js`
    - _Requirements: 1.2, 1.5, 2.4, 2.5, 3.2, 3.3, 4.2, 4.3, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 7.1, 7.3, 8.1, 8.4, 8.5_

- [-] 11. Final checkpoint — full integration
  - Open `index.html` directly in a browser (via `file://`) and verify:
    - Adding a transaction updates the list, balance, and chart
    - Deleting a transaction updates the list, balance, and chart
    - Data persists after a page reload
    - Dark mode persists after a page reload with no flash of wrong theme
    - Sort control reorders the list without changing LocalStorage
    - Spend Limit highlights rows correctly, including re-evaluation when the limit changes
    - Chart renders an empty/placeholder state when no transactions exist
    - Ensure all automated tests pass.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Property-based tests require **fast-check** as a dev dependency; unit tests can use **Vitest** or **Jest** with **jsdom**
- The project itself has no test framework per NFR-1 — the test files live outside the deliverable app files
- `ThemeManager.load()` MUST be the first call in `init()` to satisfy the no-FOWT requirement (Req 8.5)
- All sort and spend-limit state is in-memory only — never persisted to LocalStorage (Req 6.4)
- `Store.remove()` with an unknown ID is a safe no-op — no error handling needed in the caller
- UUID generation should use `crypto.randomUUID()` with a fallback for older browsers (Math.random-based v4)
- Each task references specific requirements sub-clauses for full traceability

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["3.1"] },
    { "id": 1, "tasks": ["4.1", "3.2"] },
    { "id": 2, "tasks": ["5.1", "6.1", "6.3", "4.2", "4.3"] },
    { "id": 3, "tasks": ["5.2", "6.2", "6.4", "8.1"] },
    { "id": 4, "tasks": ["9.1"] },
    { "id": 5, "tasks": ["9.2", "10.1"] }
  ]
}
```
