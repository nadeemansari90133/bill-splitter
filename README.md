# Baant (बाँट)

A lightweight, zero-dependency bill-splitting web app built with vanilla HTML, CSS, and JavaScript.
It splits expenses between friends, flatmates, or trip groups in Indian rupees (₹) and calculates the fewest greedy payments to settle up.

**Live demo:** `https://<your-github-username>.github.io/baant/`
**Test suite:** `https://<your-github-username>.github.io/baant/tests/split.test.html`

## Features
- Add and remove group members (with duplicate and in-use protection)
- Add, edit, and delete expenses with validation
- Exact integer-paise math (avoids IEEE 754 floating-point errors)
- Indian numbering format (`₹1,23,456.78`)
- Real-time net balances (always summing to `0`)
- Greedy settle-up algorithm (at most `n - 1` payments)
- Automatic persistence via `localStorage` with defensive `try/catch` loading
- Responsive, mobile-first layout and keyboard-accessible controls

## Design Decisions
- **Integer paise:** Stores all money as whole-number paise so decimals never lose or create money.
- **Derived balances:** Balances are computed from expenses on every render instead of stored, preventing state drift.
- **Separation of concerns:** Pure math functions live in `js/split.js` (testable in Node or browser); DOM/state live in `js/app.js`.
- **XSS safety:** Uses `textContent` instead of `innerHTML` for all user-supplied text.

## Running Tests
Open `tests/split.test.html` in a browser, or run with Node.js:
```bash
node tests/split.test.js
