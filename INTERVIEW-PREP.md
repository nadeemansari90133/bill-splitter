# Interview prep: Baant

Practise these **out loud, in your own words**, with your own code open. The model answers are short on purpose. A memorised paragraph sounds memorised, so learn the *idea* and point at your code.

---

### 1. Walk me through your project in one minute.
Baant splits shared expenses for a group, such as flatmates or a trip. You add members and expenses (who paid, who shared), and it shows each person's net balance and the fewest payments it can find to settle up. It is plain HTML, CSS and JavaScript, saves to localStorage, and is hosted on GitHub Pages. The maths lives in `split.js` as pure functions with their own test page. The UI lives in `app.js` and follows one loop: *change state → save → re-render*.

### 2. How does your settle-up algorithm work?
It's greedy. I copy the balances. Then, again and again, I take the person who is owed the most and the person who owes the most. The debtor pays the creditor the smaller of the two amounts, and I subtract that from both. Each round brings at least one person to zero, so it ends after at most n − 1 payments.

### 3. What is its time complexity? Can you make it faster?
Each round I scan everyone to find the max and min: O(n). There are at most n − 1 rounds, so **O(n²) time and O(n) extra space**. With two heaps (a max-heap of creditors, a max-heap of debtors by amount owed), each round costs O(log n), so the total is **O(n log n)**. For a flat of 5 people the simple version is clearer, and its speed doesn't matter.

### 4. Does greedy always give the minimum number of payments?
No. Example: −300, +600, −100, −400, +700, −500. Greedy makes 5 payments. But {+600, −100, −500} and {+700, −300, −400} each add up to zero, so 4 payments are enough. The true minimum is *n − (the most zero-sum groups you can split people into)*. Finding that is like subset-sum, which is **NP-hard**, so exact methods are exponential (for example, a bitmask DP in O(2ⁿ · n)). Greedy is fast and never needs more than n − 1 payments, which is a reasonable trade-off for a small group app.

### 5. Why store money in paise instead of rupees with decimals?
JavaScript numbers are binary floating-point, so most decimals can't be stored exactly: `0.1 + 0.2` is `0.30000000000000004`, and `4.35 * 100` is `434.99999999999994`. Errors like these add up, and a balance can end up ₹0.01 off. Integers are exact up to 2⁵³, so I store integer paise. I only convert when reading input (`toPaise` parses the string; it never multiplies a float) and when displaying it (`formatRupees`). Banks and payment systems do the same thing with minor units (or decimal types).

### 6. How do you split ₹100 between 3 people?
10000 paise ÷ 3 = 3333 each, with remainder 1 (`10000 % 3`). The first person in the split gets the extra paisa: `[3334, 3333, 3333]`, which adds up to exactly 10000. Rounding every share the same way would create or lose a paisa. Other fair rules exist, such as giving the extra to the payer or rotating it. What matters is that the shares always add up to the total, and my tests check that for every total from 1 to 300 paise and every group size from 1 to 7.

### 7. Explain your data model. Why not store balances?
One `state` object holds `members` (`id`, `name`) and `expenses` (`id`, `description`, `amountPaise`, `paidBy`, `splitAmong`, `createdAt`). Expenses refer to members by **id**, so renaming someone or having two people with similar names can't break anything. Balances are **derived** data. I recalculate them from the expenses, so they can never go out of sync after an edit or delete. There's a `version` field so a later version can upgrade old saved data.

### 8. What happens if someone deletes a member who is part of an expense?
I block it and show a message, because the expense would then point at an id that no longer exists and the balances would be wrong. Two alternatives: soft-delete (mark the member inactive but keep the record), or ask the user to reassign or delete those expenses first.

### 9. How does localStorage work, and what are its limits?
It is a key → **string** store, kept per website (origin) and per browser. So I `JSON.stringify` on save and `JSON.parse` on load. It's synchronous and small (about 5 MB). It is **not shared** between devices or users. It isn't secure storage: any script on the page can read it. It can also be cleared by the user or blocked in some private modes. I wrap it in `try/catch` and check the shape of the loaded data, so corrupted data means a fresh start rather than a crash.

### 10. How do you update the page? Why not a framework?
Every action changes `state`, calls `saveState()`, then `render()`. `render()` clears each list and rebuilds it with `createElement` and `textContent`. Redrawing everything is simple and avoids "the screen shows something different from the data" bugs. At this size it is instant. Frameworks like React do the same *state → UI* idea but update only what changed. I wanted to understand the DOM directly first.

### 11. Why `textContent` and not `innerHTML`?
`innerHTML` parses its string as HTML. A member named `<img src=x onerror=alert(1)>` would run JavaScript: that is **XSS**. `textContent` always treats the value as plain text. I use `innerHTML = ''` only to clear a list, where there is no user text involved.

### 12. What is event delegation and why did you use it?
Instead of adding a listener to every Delete button, I add **one** listener on the parent list and check `event.target.dataset`. The listener keeps working for buttons created later by `render()`, and it uses less memory.

### 13. Which edge cases did you test?
*(Only claim the ones you actually tried. Interviewers often say "show me".)*
- Invalid amounts: empty, `abc`, `0`, `-5`, `12.345`, `1e3`.
- Float traps: `4.35`, `19.99`.
- Remainders: ₹100 between 3, ₹0.01 between 3.
- A payer who isn't part of the split.
- Duplicate names that differ only in case.
- A name containing HTML.
- Deleting a member who is used in an expense.
- Corrupted localStorage.
- Everyone already even, which should give no payments.
- Checking that `settleUp` doesn't change its input.

The pure functions have automated tests (`tests/split.test.html`); I checked the UI by hand.

### 14. How would you add a backend and a database?
I'd keep the same pure functions on the server. I'd add a REST API, for example `POST /groups`, `POST /groups/:id/expenses`, `GET /groups/:id/balances`, built with Node/Express or Spring Boot. Tables:
- `users`
- `groups`
- `group_members (group_id, user_id)`
- `expenses (id, group_id, paid_by, amount_paise BIGINT, description, created_at)`
- `expense_shares (expense_id, user_id, share_paise)`
- `settlements`

I'd store each share at the moment the expense is written, so the history never changes if the rounding rule changes later. Balances become a `SUM ... GROUP BY user_id` query. I'd use database transactions so an expense and its shares are saved together or not at all.

### 15. And multi-user support?
- **Login**, using a proper identity provider or framework rather than home-made password handling.
- **Invites** to join a group.
- **Permission checks** on every request: a user can only read or change groups they belong to, and the server checks this, not just the UI.
- **Concurrent edits**: a version number per expense, rejecting stale updates.
- **Live updates** through polling or WebSockets.
- **An activity log**, so people trust the numbers.

The browser would stop being the source of truth. localStorage could still cache data for offline use.

---

**Before each interview:** rebuild one function from memory (`settleUp` is the favourite). Explain its complexity, and run the test page to prove it works.
