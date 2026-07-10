# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application built with HTML, CSS, and vanilla JavaScript. It allows users to track personal expenses by adding transactions with a name, amount, and category. The application displays a running total balance, a scrollable transaction list with delete capability, and a pie chart that visualizes spending distribution by category. All data is persisted in the browser's Local Storage. The app also supports optional features: sorting transactions, highlighting overspending, and a dark/light mode toggle.

## Glossary

- **App**: The Expense & Budget Visualizer web application.
- **Transaction**: A single expense record containing an Item Name, Amount, and Category.
- **Transaction_List**: The scrollable UI component that displays all recorded transactions.
- **Input_Form**: The HTML form used to submit new transactions.
- **Validator**: The client-side logic that checks form field completeness before submission.
- **Balance_Display**: The UI element at the top of the page showing the current total balance.
- **Chart**: The Chart.js-powered pie chart showing spending distribution by category.
- **Local_Storage**: The browser's Local Storage API used to persist transaction data.
- **Category**: A predefined classification for a transaction — one of: Food, Transport, or Fun.
- **Spend_Limit**: A user-configurable threshold amount; spending above this value triggers a highlight.
- **Theme_Toggle**: The UI control that switches between dark mode and light mode.
- **Sort_Control**: The UI control that allows sorting transactions by amount or category.

## Requirements

---

### Requirement 1: Input Form

**User Story:** As a user, I want to fill in a form with an item name, amount, and category so that I can record a new expense transaction.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a text field for Item Name, a numeric field for Amount, and a dropdown selector for Category containing the options Food, Transport, and Fun.
2. WHEN the user submits the Input_Form with all fields filled, THE App SHALL add the transaction to the Transaction_List and persist it to Local_Storage.
3. WHEN the user submits the Input_Form with one or more fields empty, THE Validator SHALL display an error message indicating which fields are required and SHALL NOT add the transaction.
4. WHEN the user submits the Input_Form with an Amount value that is not a positive number, THE Validator SHALL display an error message and SHALL NOT add the transaction.
5. WHEN a transaction is successfully added, THE Input_Form SHALL reset all fields to their default empty state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see a scrollable list of all my transactions so that I can review my expense history at a glance.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all transactions stored in Local_Storage on page load.
2. THE Transaction_List SHALL display the Item Name, Amount, and Category for each transaction entry.
3. THE Transaction_List SHALL be scrollable when the number of entries exceeds the visible area.
4. WHEN the user clicks the delete control on a transaction entry, THE App SHALL remove that transaction from the Transaction_List and from Local_Storage.
5. WHEN a transaction is deleted, THE Transaction_List SHALL update immediately without requiring a page reload.

---

### Requirement 3: Total Balance

**User Story:** As a user, I want to see my total spending balance at the top of the page so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all transaction amounts currently stored in Local_Storage.
2. WHEN a new transaction is added, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
3. WHEN a transaction is deleted, THE Balance_Display SHALL update to reflect the revised total without requiring a page reload.
4. THE Balance_Display SHALL be visible at the top of the page at all times.

---

### Requirement 4: Visual Chart

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can understand how my budget is distributed.

#### Acceptance Criteria

1. THE Chart SHALL render as a pie chart using the Chart.js library showing each Category's share of total spending.
2. WHEN a transaction is added, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload.
3. WHEN a transaction is deleted, THE Chart SHALL update to reflect the revised spending distribution without requiring a page reload.
4. THE Chart SHALL display a distinct color for each Category (Food, Transport, Fun).
5. WHEN no transactions exist, THE Chart SHALL display an empty or placeholder state only — THE Chart SHALL NOT display any error messages.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved locally so that my data is still available when I reopen the app in the same browser.

#### Acceptance Criteria

1. WHEN the user adds a transaction, THE App SHALL write the updated transaction list to Local_Storage immediately.
2. WHEN the user deletes a transaction, THE App SHALL write the updated transaction list to Local_Storage immediately.
3. WHEN the App loads in the browser, THE App SHALL read all existing transactions from Local_Storage and render them in the Transaction_List, Balance_Display, and Chart.
4. IF Local_Storage is unavailable OR Local_Storage returns a parse error (regardless of whether storage itself is accessible), THEN THE App SHALL initialize with an empty transaction list and display a notification to the user.

---

### Requirement 6: Sort Transactions (Optional Challenge 1)

**User Story:** As a user, I want to sort my transaction list by amount or category so that I can find and compare expenses more easily.

#### Acceptance Criteria

1. THE Sort_Control SHALL provide options to sort transactions by Amount (ascending and descending) and by Category (alphabetical).
2. WHEN the user selects a sort option, THE Transaction_List SHALL reorder entries according to the selected sort criterion immediately.
3. WHILE a sort option is active, THE Transaction_List SHALL maintain that sort order when new transactions are added.
4. THE Sort_Control SHALL not affect the data stored in Local_Storage — only the display order SHALL change.

---

### Requirement 7: Spending Limit Highlight (Optional Challenge 2)

**User Story:** As a user, I want transactions that exceed a spending limit to be visually highlighted so that I can quickly identify overspending.

#### Acceptance Criteria

1. THE App SHALL provide a Spend_Limit input field where the user can set a numeric threshold value.
2. WHEN the Amount of a transaction entry exceeds the configured Spend_Limit, THE Transaction_List SHALL apply a distinct visual highlight style to that entry.
3. WHEN the Spend_Limit value changes, THE Transaction_List SHALL immediately re-evaluate and update the highlight state of all entries.
4. WHEN no Spend_Limit has been set, THE Transaction_List SHALL display all entries without any highlight styling.

---

### Requirement 8: Dark/Light Mode Toggle (Optional Challenge 3)

**User Story:** As a user, I want to switch between dark mode and light mode so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Theme_Toggle SHALL be visible on the page at all times and allow the user to switch between dark mode and light mode. THE theme state (dark or light) SHALL always match the visual display immediately — no temporary mismatch is permitted between the stored/active theme and what is rendered on screen.
2. WHEN the user activates dark mode, THE App SHALL apply a dark color scheme to ALL page elements including the Transaction_List, Balance_Display, Input_Form, and Chart background instantly — no brief period of unstyled or mismatched elements is permitted during the theme transition.
3. WHEN the user activates light mode, THE App SHALL apply a light color scheme to all page elements.
4. THE App SHALL store the user's theme preference in Local_Storage so that the preferred theme is applied on the next page load.
5. WHEN the App loads, THE App SHALL read the stored theme preference from Local_Storage and apply it before rendering content.

---

### Requirement 9: Project Structure and Code Quality

**User Story:** As a developer, I want a clean, maintainable folder structure so that the codebase is easy to navigate and extend.

#### Acceptance Criteria

1. THE App SHALL use exactly one CSS file located inside a `css/` directory.
2. THE App SHALL use exactly one JavaScript file located inside a `js/` directory.
3. THE App SHALL use a single `index.html` file at the project root as the entry point.
4. THE App SHALL load the Chart.js library via a CDN `<script>` tag in `index.html` without requiring a build tool or package manager.
5. THE App SHALL operate correctly as a standalone web application opened directly in a modern browser (Chrome, Firefox, Edge, Safari) without a backend server.
