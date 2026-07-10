# Design Document — Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a pure client-side single-page application (SPA) built with HTML5, CSS3, and vanilla JavaScript. There is no build step, no framework, and no backend. The entire application is delivered as three files: `index.html`, `css/style.css`, and `js/app.js`, with Chart.js loaded from a CDN.

The core data flow is:
1. User fills in the Input Form and submits.
2. The Validator checks fields; on success, a Transaction object is created and appended to an in-memory array.
3. The in-memory array is serialized and written to LocalStorage.
4. All four reactive UI components (Transaction List, Balance Display, Chart, Spend-Limit highlights) re-render from the in-memory array.

On every page load the app reads LocalStorage, hydrates the in-memory array, and renders all components. Theme preference is also read from LocalStorage and applied before the first paint to prevent flash-of-wrong-theme (FOWT).

---

## Architecture

### High-Level Module Diagram

```mermaid
graph TD
    subgraph index.html
        DOM[DOM Elements]
    end

    subgraph js/app.js
        STORE[Store\nIn-memory array + LocalStorage I/O]
        VALIDATOR[Validator\nInput validation logic]
        RENDERER[Renderer\nDOM update functions]
        CHART_MOD[ChartManager\nChart.js wrapper]
        THEME[ThemeManager\nDark/light toggle]
        SORT[SortManager\nSorting logic]
        SPEND[SpendLimitManager\nHighlight logic]
        EVENTS[EventBus\nUser interaction listeners]
    end

    subgraph External
        CDN[Chart.js CDN]
        LS[Browser LocalStorage]
    end

    DOM --> EVENTS
    EVENTS --> VALIDATOR
    EVENTS --> STORE
    STORE --> LS
    STORE --> RENDERER
    RENDERER --> DOM
    RENDERER --> CHART_MOD
    CHART_MOD --> CDN
    EVENTS --> THEME
    THEME --> LS
    EVENTS --> SORT
    SORT --> RENDERER
    EVENTS --> SPEND
    SPEND --> RENDERER
```

### Single-File JS Strategy

All modules live inside `js/app.js` as plain functions and one top-level state object. No ES modules are used (so the file works when opened with `file://`). The structure uses the Revealing Module Pattern: each logical concern is an IIFE or a clearly named group of functions, all wired together in a single `init()` call at the bottom of the file.

---

## Components and Interfaces

### 1. Store

Owns the canonical in-memory list and all LocalStorage I/O.

```js
// Pseudo-interface
Store = {
  transactions: Transaction[],   // mutable in-memory array
  load(): void,                  // read + parse LocalStorage → transactions[]
  save(): void,                  // JSON.stringify(transactions) → LocalStorage
  add(tx: Transaction): void,    // push + save
  remove(id: string): void,      // filter by id + save
  getAll(): Transaction[],       // returns copy of array
}
```

Errors during `load()` (unavailable storage, JSON parse failure) are caught; the array is set to `[]` and a user notification is displayed.

### 2. Validator

Pure functions — no side-effects, no DOM access. Returns a result object.

```js
// Pseudo-interface
Validator = {
  validate(name: string, amount: string, category: string): ValidationResult
}

ValidationResult = {
  valid: boolean,
  errors: { name?: string, amount?: string, category?: string }
}
```

Rules:
- `name`: non-empty after trim
- `amount`: parseable as a finite number greater than 0
- `category`: one of `["Food", "Transport", "Fun"]`

### 3. Renderer

Stateless functions that write to the DOM. Always called with the current transaction array and current state values.

```js
Renderer = {
  renderList(transactions: Transaction[], spendLimit: number | null, sortOption: SortOption): void,
  renderBalance(transactions: Transaction[]): void,
  renderChart(transactions: Transaction[]): void,   // delegates to ChartManager
  showFormErrors(errors: ValidationResult['errors']): void,
  clearFormErrors(): void,
  showStorageNotification(message: string): void,
}
```

### 4. ChartManager

Wraps the Chart.js instance. Handles create-or-update to avoid canvas re-creation on every data change.

```js
ChartManager = {
  init(canvasId: string): void,     // create Chart instance
  update(transactions: Transaction[]): void,  // compute category totals → chart.data → chart.update()
}
```

Category color map (fixed, consistent):
| Category  | Color       |
|-----------|-------------|
| Food      | `#FF6384`   |
| Transport | `#36A2EB`   |
| Fun       | `#FFCE56`   |

Empty state: when `transactions` is empty, `update()` passes zero-data to Chart.js so it renders its built-in "no data" state without error messages.

### 5. ThemeManager

```js
ThemeManager = {
  load(): void,   // read LS → apply class to <html> element before render
  toggle(): void, // flip class + write to LS
  getCurrent(): 'dark' | 'light',
}
```

Theme is implemented via a `data-theme="dark"` attribute on `<html>`. CSS uses `[data-theme="dark"]` selector overrides. This avoids FOWT because `ThemeManager.load()` is called synchronously at the top of `app.js` before any DOM rendering.

### 6. SortManager

Pure functions only — never mutates the Store.

```js
SortManager = {
  sort(transactions: Transaction[], option: SortOption): Transaction[]
}

type SortOption = 'amount-asc' | 'amount-desc' | 'category-az' | 'none'
```

Returns a new sorted array; Store data order is never changed.

### 7. SpendLimitManager

```js
SpendLimitManager = {
  exceeds(transaction: Transaction, limit: number | null): boolean
}
```

The `Renderer.renderList()` calls `exceeds()` per row and applies CSS class `tx-over-limit` if true.

### 8. EventBus (DOM event wiring)

Wires all DOM event listeners. Calls into other modules. Entry point is `init()`.

---

## Data Models

### Transaction

```js
/**
 * @typedef {Object} Transaction
 * @property {string} id        - UUID v4, generated at creation time
 * @property {string} name      - Item name (non-empty string)
 * @property {number} amount    - Positive finite number
 * @property {string} category  - One of: "Food" | "Transport" | "Fun"
 * @property {number} timestamp - Date.now() at creation time
 */
```

Stored in LocalStorage as a JSON array of Transaction objects under the key `"ebv_transactions"`.

### Theme Preference

Stored in LocalStorage under key `"ebv_theme"` as the string `"dark"` or `"light"`.

### Sort State

Held in an in-memory variable (not persisted). Default: `"none"` (insertion order).

### Spend Limit State

Held in an in-memory variable (not persisted). Default: `null` (no limit set).

### LocalStorage Key Registry

| Key               | Type       | Description                        |
|-------------------|------------|------------------------------------|
| `ebv_transactions`| JSON string | Array of Transaction objects       |
| `ebv_theme`       | string     | `"dark"` or `"light"`              |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validator rejects non-positive amounts

*For any* amount string that, when parsed, is not a finite number strictly greater than zero (including empty strings, zero, negative numbers, NaN, and non-numeric strings), the Validator SHALL return `valid: false` and include an error for the `amount` field.

**Validates: Requirements 1.4**

---

### Property 2: Validator rejects blank item names

*For any* string composed entirely of whitespace characters (including the empty string), the Validator SHALL return `valid: false` and include an error for the `name` field.

**Validates: Requirements 1.3**

---

### Property 3: Transaction persistence round-trip

*For any* valid Transaction object written to the Store, serializing the Store to LocalStorage and then reading and parsing it back SHALL yield a transaction list that contains an entry with identical `id`, `name`, `amount`, and `category` values.

**Validates: Requirements 5.1, 5.2, 5.3**

---

### Property 4: Balance equals sum of all amounts

*For any* non-empty list of transactions, the value rendered in the Balance Display SHALL equal the arithmetic sum of the `amount` field of every transaction in the list.

**Validates: Requirements 3.1, 3.2, 3.3**

---

### Property 5: Category totals partition total spending

*For any* list of transactions, the sum of all per-category totals used to render the Chart SHALL equal the total balance — i.e., the category totals form a complete, non-overlapping partition of total spending with no amounts lost or double-counted.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 6: Sort produces a permutation

*For any* list of transactions and any sort option, `SortManager.sort()` SHALL return a list that is a permutation of the input — same elements, no additions or removals — with only the order changed.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4**

---

### Property 7: Spend-limit highlight correctness

*For any* transaction and any numeric spend limit, `SpendLimitManager.exceeds()` SHALL return `true` if and only if the transaction's `amount` is strictly greater than the limit, and `false` for all other cases (including when limit is `null`).

**Validates: Requirements 7.2, 7.3, 7.4**

---

## Error Handling

| Scenario | Detection | Response |
|---|---|---|
| LocalStorage unavailable (private browsing, storage quota exceeded) | `try/catch` around `localStorage.setItem` / `getItem` | Initialize with `[]`; show persistent notification banner |
| LocalStorage contains malformed JSON | `try/catch` around `JSON.parse` | Initialize with `[]`; show notification |
| Chart.js CDN fails to load | Check `typeof Chart === 'undefined'` inside `ChartManager.init()` | Skip chart initialization; log warning; do not crash |
| Form submitted with invalid data | Validator returns `valid: false` | Display inline field-level error messages; do not create transaction |
| Delete called with unknown transaction ID | `Store.remove()` filters by ID — no match is a no-op | Silent no-op; no crash |
| `SpendLimitManager.exceeds()` called with `null` limit | Explicit null-check at top of function | Always returns `false` |

---

## Testing Strategy

### Unit Tests

Use a minimal JavaScript test runner (e.g., **Vitest** or **Jest**) with jsdom for DOM-dependent tests.

Focus areas for unit/example-based tests:
- `Validator.validate()` — specific valid and invalid input combinations
- `SortManager.sort()` — concrete sort examples for each option
- `ChartManager.update()` — verify category totals computed correctly for a fixed input set
- `Store.load()` / `Store.save()` — happy-path read/write with a mocked LocalStorage
- `ThemeManager` — verify correct `data-theme` attribute is set after `toggle()`
- Error path: malformed JSON in LocalStorage shows notification

### Property-Based Tests

Use **fast-check** (JavaScript PBT library) for property tests. Each test runs a minimum of 100 iterations.

Each test is tagged with a comment in the format:
```
// Feature: expense-budget-visualizer, Property N: <property text>
```

**Property 1 test** — `Validator` amount rejection:
- Generator: arbitrary strings that are NOT valid positive-number strings (empty, zero, negative, NaN, alphanumeric)
- Assert: `validate("Item", input, "Food").valid === false` and `errors.amount` is defined

**Property 2 test** — `Validator` blank name rejection:
- Generator: arbitrary strings composed only of whitespace (`fc.stringOf(fc.constantFrom(' ', '\t', '\n'))`)
- Assert: `validate(input, "10", "Food").valid === false` and `errors.name` is defined

**Property 3 test** — Transaction persistence round-trip:
- Generator: arbitrary valid Transaction objects (random name, positive amount, random category)
- Assert: `JSON.parse(JSON.stringify([tx]))[0]` has equal `id`, `name`, `amount`, `category`

**Property 4 test** — Balance sum:
- Generator: arrays of 0–50 valid transactions with random positive amounts
- Assert: `computeBalance(txList) === txList.reduce((s, t) => s + t.amount, 0)`

**Property 5 test** — Category totals partition:
- Generator: arrays of 0–50 valid transactions
- Assert: `sum(computeCategoryTotals(txList)) === computeBalance(txList)`

**Property 6 test** — Sort as permutation:
- Generator: arrays of 0–20 valid transactions, arbitrary `SortOption`
- Assert: `sorted.length === original.length` and every `id` from original appears in sorted exactly once

**Property 7 test** — Spend-limit correctness:
- Generator: arbitrary transaction with random positive `amount`, arbitrary numeric limit (including `null`)
- Assert: `exceeds(tx, limit) === (limit !== null && tx.amount > limit)`

### Integration / Smoke Tests

These are example-based and run against a real browser environment (Playwright or manual):
- Page loads without errors in Chrome, Firefox, Edge, Safari
- End-to-end add → list appears → chart updates → balance updates
- End-to-end delete → list updates → chart updates → balance updates
- LocalStorage survives page refresh
- Dark mode persists across page reload (no FOWT)
- Chart.js renders correctly when loaded from CDN

### What is NOT property-tested

- **DOM rendering** (Transaction List HTML structure, theme CSS application) — use snapshot tests or manual visual checks
- **Chart.js rendering** — tested via integration tests; Chart.js itself is already tested by its authors
- **LocalStorage availability** — SMOKE test: verify the error notification appears when storage is mocked as unavailable
