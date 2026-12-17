# Build "Baant" — a bill-splitting app, step by step

**Baant** (बाँट, "to share out") is an app that splits expenses between friends, flatmates or a trip group.
It works out who owes whom, in Indian rupees, and suggests the fewest payments it can find to settle up.

You will build it yourself in **9 milestones**, using only HTML, CSS and JavaScript. You don't need
frameworks or `npm`, and there is no build step. Each milestone has:

- **Goal**: what works when you finish.
- **Concepts**: what you can explain in an interview afterwards.
- **What to write**: the exact functions or files.
- **Hint**: a small snippet, only where a concept is new.
- **Check yourself**: concrete numbers you can test with.

> Rule for yourself: **don't copy code you can't explain line by line.** Interviewers will point at a line
> and ask "why?". If you get stuck, re-read the hint, use `console.log`, and look up the topic on
> MDN (developer.mozilla.org).

---

## What you start with

```
bill-splitter/
├── index.html            page structure (the expense form fields are yours to write)
├── css/style.css         colour variables + header given; layout is yours
├── js/split.js           the money maths: pure functions, all TODO
├── js/app.js             state, rendering, events: structure given, bodies TODO
├── tests/split.test.html open in a browser to test split.js
├── tests/split.test.js   the tests (also runs with `node tests/split.test.js` if you have Node)
├── GUIDE.md              this file
├── INTERVIEW-PREP.md     questions to practise once the app works
└── README.md             template for your GitHub repo
```

**Two files, two jobs.**
- `split.js` holds the *maths*. Its functions only take inputs and return outputs, so they are easy to test.
- `app.js` holds everything the user sees and clicks.

Keeping them apart is a design decision. Interviewers like hearing why you made it (separation of concerns, testability).

### The data model (read this before you write any code)

All the app's data lives in **one object**, `state`:

```js
{
  version: 1,
  groupName: 'Goa trip',
  members: [
    { id: 'm-abc', name: 'Asha' },
    { id: 'm-def', name: 'Bilal' }
  ],
  expenses: [
    { id: 'e-123', description: 'Groceries', amountPaise: 45050,   // ₹450.50
      paidBy: 'm-abc', splitAmong: ['m-abc', 'm-def'],
      createdAt: '2026-01-01T10:00:00.000Z' }
  ]
}
```

Why it is shaped like this:
- **Expenses point at members by `id`, not by name.** Two people can't then clash just because they share a name, and a typo fix in a name changes one place only.
- **Balances are not stored.** They are *calculated* from the expenses every time. A stored total can drift out of sync with the expenses that produced it. A calculated one can't.
- **`amountPaise` is an integer.** See Milestone 3.
- **`version`** lets a future version of the app spot old saved data and upgrade it.

Sample names in this guide (Asha, Bilal, Chitra, Dev…) are made up.

---

## Milestone 1: Set up and look around

**Goal:** the starter page opens in your browser and you understand every line of `index.html`.

**Concepts:** HTML document structure, semantic elements (`header`, `main`, `section`, `footer`), linking CSS and JS, `<label for>`, the browser DevTools Console.

**What to do**
1. Create a folder for your project and copy the starter files into it.
2. Install Git if you don't have it. Run `git init`, then commit: `git add . && git commit -m "Starter files"`.
3. Double-click `index.html`. You should see the purple header and some sections stacked one under another.
4. Open DevTools (F12 or right-click → Inspect) and go to the **Console** tab. It must show **no red errors**.
5. Read `index.html` top to bottom. For each element, write a one-line comment in a notebook (not in the file) saying why it is there.
6. Open `tests/split.test.html`. Most tests say **FAIL**. That is expected: you haven't written anything yet.

**Check yourself**
- Type a name in the Members box and press Add. You should see the message *"TODO: addMember is not written yet (Milestone 4)."* This proves the form's `submit` event reaches `app.js`.
- Answer these questions: Why are the two `<script>` tags at the **end** of `<body>`? Why must `split.js` come **before** `app.js`?

---

## Milestone 2: Layout and responsive CSS

**Goal:** the page is a tidy two-column layout on a laptop and a single column on a phone.

**Concepts:** the box model, `box-sizing`, CSS custom properties (`var(--brand)`), Flexbox vs Grid, media queries, mobile-first CSS, `:focus` styles for keyboard users.

**What to write:** everything listed under `TODO (M2)` in `css/style.css`.

**Hint:** "mobile first" means you write the phone layout first, then widen it with a media query.
```css
.layout { display: grid; gap: 1rem; grid-template-columns: 1fr; }
@media (min-width: 760px) {
  .layout { grid-template-columns: 1fr 1fr; }
}
```

**Check yourself**
- In DevTools, turn on the device toolbar (Ctrl+Shift+M) and choose a 375 px wide phone. You should see one column with no sideways scrolling.
- At 1000 px wide you should see two columns, and the Expenses card should span both (`.wide`).
- Press Tab through the page. Every input and button shows a visible focus outline.
- Commit: `git commit -am "Layout and styles"`.

---

## Milestone 3: Money done right (paise, not rupees)

**Goal:** `toPaise`, `formatRupees` and `splitEqually` in `js/split.js` pass their tests.

**Concepts:** floating-point numbers, why money is stored as integers, the `%` (remainder) operator, regular expressions, `Math.floor`, `toLocaleString('en-IN')`, pure functions.

### Why paise?
Open the Console and type each line:
```js
0.1 + 0.2            // 0.30000000000000004
4.35 * 100           // 434.99999999999994
Math.floor(4.35*100) // 434  ← one paisa lost!
```
JavaScript numbers are binary floating-point (IEEE 754). Most decimal fractions, like 0.1, **cannot be stored exactly** in binary, much as 1/3 can't be written exactly in decimal. Integers up to 2⁵³ *are* stored exactly. So Baant keeps every amount as a whole number of **paise** (₹1 = 100 paise). It only converts at the edges: when it reads what the user typed (`toPaise`) and when it shows a number (`formatRupees`).

### Why the remainder matters
₹100 split 3 ways is 10000 paise ÷ 3 = 3333.33… You can't pay a third of a paisa. If you round every share to 3333, then 3 × 3333 = 9999 and **one paisa disappears**. Rounding up instead creates one from nowhere. Baant's rule: give everyone `Math.floor(total / n)`, then give the `total % n` leftover paise to the first people, one each.
`splitEqually(10000, 3)` gives `[3334, 3333, 3333]`, which adds up to exactly 10000.

**What to write:** the bodies of `toPaise`, `formatRupees` and `splitEqually`.

**Hints**
```js
// toPaise: check the shape first. This regex means:
// "one or more digits, then optionally a dot and 1–2 digits, then the end".
/^\d+(\.\d{1,2})?$/.test('99.5')   // true
// Then split on '.' and build the number from two INTEGERS.
// Never multiply a decimal by 100. "5" after the dot means 50 paise, not 5.
'5'.padEnd(2, '0')   // '50'

// formatRupees: work on the absolute value, add '-' back at the start.
(1234567).toLocaleString('en-IN')  // '12,34,567'  (Indian lakh/crore grouping)
String(5).padStart(2, '0')         // '05'
```

**Check yourself:** reload `tests/split.test.html`. All 16 Milestone 3 tests pass, including:
- `toPaise("4.35")` → `435` and `toPaise("19.99")` → `1999` (the float traps)
- `toPaise("1.234")` → `null`, `toPaise("-5")` → `null`, `toPaise(".5")` → `null`
- `formatRupees(-5)` → `"-₹0.05"`
- `formatRupees(12345678)` → `"₹1,23,456.78"`
- `splitEqually(1, 3)` → `[1, 0, 0]`

Commit.

---

## Milestone 4: Members (your first DOM rendering)

**Goal:** you can add members, see them as "chips", and remove them.

**Concepts:** the state → render loop, `document.createElement`, `textContent` vs `innerHTML` (XSS), `event.preventDefault()`, `data-*` attributes, event delegation, input validation.

**What to write (in `app.js`)**
1. `addMember(name)`: trim the name. Return an error string if it is empty or already used (ignore upper/lower case). Otherwise push `{ id: makeId('m'), name }` and return `null`.
2. `renderMembers()`: clear the list, then build one `<li>` per member holding the name and a remove button.
3. `removeMember(id)`: refuse if the member is in any expense (as payer or in `splitAmong`).
4. In `init()`: add **one** click listener on `#member-list` that handles every remove button.

**Hints**
```js
// Build elements; never glue user text into HTML strings.
const li = document.createElement('li');
const button = document.createElement('button');
button.type = 'button';
button.textContent = '✕';
const span = document.createElement('span');
span.textContent = member.name;   // safe: shown as text, never run as HTML
button.dataset.memberId = member.id;  // becomes data-member-id="..."
li.append(span, button);
list.appendChild(li);

// Event delegation: one listener on the parent handles clicks on any child.
list.addEventListener('click', function (event) {
  const id = event.target.dataset.memberId;
  if (!id) return;   // the click wasn't on a remove button
  // ...
});
```
Why not `innerHTML = '<li>' + name + '</li>'`? Because then a member named
`<img src=x onerror=alert(1)>` would **run code** on the page. That is an XSS (cross-site scripting) bug. `textContent` never parses HTML.
(Setting `list.innerHTML = ''` just to *clear* a list is fine, because there is no user text in it.)

**Check yourself**
- Add `Asha`, `Bilal`, `Chitra`. You see three chips, and "No members yet" disappears.
- Adding `asha` shows *"asha is already in the group."* Adding spaces only shows *"Please type a name."*
- Add a member called `<b>Test</b>`. It must show the angle brackets as plain text, **not** bold.
- Remove `Chitra`. Now there are two chips.
- Reload the page. Members are gone. That's expected until Milestone 8.

---

## Milestone 5: Expenses (add, list, edit, delete)

**Goal:** you can add an expense, see it in the list (newest first), edit it and delete it.

**Concepts:** forms and `<select>`/checkbox inputs, `querySelectorAll`, array methods (`map`, `filter`, `find`, `some`), validation before changing state, an "edit mode" flag.

**What to write**
1. **HTML:** replace the TODO inside `<form id="expense-form">` with the fields it lists. Use those exact `id`s, and give each field a `<label for>`.
2. `renderExpenseForm()`: one `<option>` per member in `#expense-payer`, and one ticked checkbox per member in `#expense-split`.
3. `validateExpense(...)`: return the **first** problem as a message, or `null`.
4. `addExpense`, `updateExpense`, `deleteExpense`.
5. `renderExpenses()`: newest first. Show the description, "Asha paid · split between Asha, Bilal", `formatRupees(amountPaise)`, and Edit/Delete buttons.
6. In `init()`, add:
   - a submit listener: if `editingExpenseId` is set, update; otherwise add. Then reset the form, `saveState()` and `render()`.
   - a click listener on `#expense-list` for Edit/Delete (delegation again).
   - a click listener on `#expense-cancel`.

**Hints**
```js
// Which boxes are ticked?
const ids = [...document.querySelectorAll('#expense-split input:checked')].map(cb => cb.value);

// Newest first WITHOUT changing the original array:
[...state.expenses].reverse()

// Edit mode: putting paise back into the amount box. Integer maths again:
Math.floor(p / 100) + '.' + String(p % 100).padStart(2, '0')   // 45050 -> "450.50"
```
Edit mode (`startEdit(id)`): fill the form from the expense, set `editingExpenseId`, and change the button text to "Save changes". Show Cancel. On save or cancel, clear all of that and call `render()`.
Careful: `render()` rebuilds the payer `<select>` and the checkboxes, which wipes anything you filled in. So the Edit click handler calls `startEdit(id)` **without** calling `render()` after it. This is the one place where the handler sets input values directly.

**Check yourself** (members Asha, Bilal, Chitra)
- Add "Dinner", `300`, paid by Asha, all three ticked. The list shows **₹300.00**.
- Try amount `abc`, `0`, `-5` and `12.345`. Each one shows an error and adds nothing.
- Untick everyone. You get the error *"Tick at least one person"*.
- Edit Dinner to `450.75`. The list shows **₹450.75**, and there is still only one Dinner.
- Try to remove Asha while Dinner exists. You get the error message and she stays.
- Delete Dinner. "No expenses yet" comes back. (Keep Asha, Bilal and Chitra for Milestone 6.)

---

## Milestone 6: Balances

**Goal:** the Balances card shows each person's net position.

**Concepts:** reducing a list of events to totals, objects as maps (`balances[id]`), the invariant "all balances add up to 0", signed numbers.

**The idea:** for each expense, the payer is **owed** the full amount (+), and each person in `splitAmong` **owes** their share (−). A balance > 0 means "gets back" and < 0 means "owes". Every paisa paid is owed by someone, so the balances always add up to **exactly 0**. That gives you a free bug check.

**What to write:** `computeBalances(members, expenses)` in `split.js` (use your `splitEqually`), and `renderBalances()` in `app.js`.

**Hint:** an object used as a lookup table ("map"), keyed by member id:
```js
const balances = {};
for (const m of members) balances[m.id] = 0;          // everyone starts even
// for one expense e:   balances[e.paidBy] += e.amountPaise;
// shares[i] is what e.splitAmong[i] owes  ->  balances[thatId] -= shares[i];
```

**Check yourself**
- Test page: all 4 `computeBalances` tests pass.
- In the app: members Asha, Bilal, Chitra, Dev. Asha pays ₹300 for Asha, Bilal and Chitra. You should see Asha **gets back ₹200.00**, Bilal **owes ₹100.00**, Chitra **owes ₹100.00**, Dev **settled**.
- Add: Dev pays ₹100 split between Asha, Bilal and Chitra (remainder case). Asha now shows ₹200.00 − ₹33.34 = **gets back ₹166.66**, Bilal **owes ₹133.33**, Chitra **owes ₹133.33**, Dev **gets back ₹100.00**. Check the total: 166.66 + 100.00 − 133.33 − 133.33 = 0. ✔

---

## Milestone 7: Settle up (the algorithm interviewers ask about)

**Goal:** the Settle-up card lists payments like "Bilal pays Asha ₹133.33" that bring everyone to 0.

**Concepts:** greedy algorithms, loops with a changing state, not mutating inputs (copying objects), time complexity, and when greedy is *not* optimal.

### The greedy algorithm
```
copy the balances
repeat:
    creditor = the person with the LARGEST positive balance
    debtor   = the person with the MOST negative balance
    if there is no creditor or no debtor: stop
    amount = smaller of (creditor's balance, -debtor's balance)
    record "debtor pays creditor amount"
    creditor balance -= amount;  debtor balance += amount
```
Every round settles **at least one** person completely: whoever had the smaller amount drops to 0. So with *n* people who aren't yet even, there are **at most n − 1 payments**. The last payment always settles two people at once.

**Complexity.** Finding the max and min with a simple loop costs O(n). It happens at most n − 1 times, so the total is **O(n²)**. That is fine for a flat of 4 or a trip of 20. For thousands of people you would keep creditors and debtors in two **heaps (priority queues)**, which gives **O(n log n)**.

**Greedy is not always the true minimum.** Take these made-up balances (₹):
`Asha −300, Bilal +600, Chitra −100, Dev −400, Esha +700, Farhan −500`.
Greedy makes **5** payments (Farhan→Esha 500, Dev→Bilal 400, Asha→Bilal 200, Asha→Esha 100, Chitra→Esha 100).
A clever person spots two separate groups that each add up to 0:
{Bilal +600, Chitra −100, Farhan −500} and {Esha +700, Asha −300, Dev −400}.
That gives just **4** payments.
In general, the minimum is *n − (the largest number of zero-sum groups you can split people into)*. Finding that grouping is like the subset-sum problem, which is **NP-hard**: no known method is fast for large groups. Greedy is a sensible choice for an app like this: it is fast, simple to explain, and never needs more than n − 1 payments. It just isn't guaranteed to be the minimum.

**What to write:** `settleUp(balances)` in `split.js` and `renderSettlements()` in `app.js`.

**Hint:** copy before you change anything, so the caller's object stays untouched:
```js
const b = { ...balances };     // spread syntax = shallow copy
for (const id of Object.keys(b)) { /* look for the max and min here */ }
```
For ties, keep the **first** one you find (use `>`, not `>=`). That way your output always comes out the same way, and one of the tests checks it.
If the test page **freezes**, your loop never ends. Usually that means a balance never reaches exactly 0. Add `console.log(b)` inside the loop and watch the Console.

**Check yourself**
- Test page: **all 26 core tests pass.** 🎉
- With the Milestone 6 data you should see, in this order: **1. Bilal pays Asha ₹133.33**, **2. Chitra pays Dev ₹100.00**, **3. Chitra pays Asha ₹33.33**. That is 3 payments for 4 people (≤ n − 1).
  Work through it on paper. Round 1: Bilal and Chitra tie at −₹133.33, and Bilal comes first. Round 2: Asha is down to +₹33.33, so **Dev** (+₹100) is now the biggest creditor. That is why you must re-check the maximum every round.

Commit.

---

## Milestone 8: Saving with localStorage

**Goal:** reload the page and everything is still there.

**Concepts:** `localStorage` (a string key → string value store, kept per website and per browser), `JSON.stringify`/`JSON.parse`, `try/catch`, defensive loading, data versioning.

**What to write:** `saveState()` and `loadState()` in `app.js`. Every action that changes `state` already calls `saveState()`. Check that yours do.

**Hint**
```js
try {
  const raw = localStorage.getItem(STORAGE_KEY);   // null if nothing saved yet
  const data = JSON.parse(raw);
  // check data.version === 1, typeof data.groupName === 'string',
  // Array.isArray(data.members) ... before trusting it
} catch (err) {
  // broken JSON, or storage blocked (some private-browsing modes)
}
```
Why `try/catch`? `JSON.parse` **throws** on broken text, and `setItem` can throw when storage is full or blocked. Without it, one bad saved value would break the app forever.

**Check yourself**
- Add 3 members and 2 expenses, then reload. Everything is still there. Close the tab, reopen it, and it is still there.
- DevTools → Application → Local Storage. You can see the `baant-data-v1` key and its JSON.
- Break it on purpose. Run `localStorage.setItem('baant-data-v1', '{oops')` in the Console, then reload. The app must start **empty, with no red error**.
- Run `localStorage.removeItem('baant-data-v1')` and reload. You get an empty app.

---

## Milestone 9: Polish, stretch goals, and deploy to GitHub Pages

**Goal:** your app is live at `https://<your-github-username>.github.io/<repo-name>/`.

**Concepts:** edge cases, accessibility basics, Git/GitHub, static hosting.

### Polish checklist
- Test the edge cases yourself: an expense paid by someone who isn't in the split, a ₹0.01 expense split 3 ways (who pays the paisa?), a 30-letter name on a phone screen.
- Every input has a label. Errors use `role="alert"`, so screen readers announce them.
- Ask before deleting (`confirm('Delete this expense?')`).

### Stretch goals (pick one, only after the core works)
- **Split by percentage:** add `splitByPercent(totalPaise, percents)` to `split.js` and to `module.exports`. Floor each share, then give the leftover paise to the shares with the biggest remainders. Two STRETCH tests on the test page check this. A third checks an exact-amount `shares` field (next bullet).
- **Exact amounts:** let an expense carry `shares: { memberId: paise }`, check they add up to the amount, and use them in `computeBalances`.
- **Several groups:** change `state` to `{ version: 2, groups: [...] }`, and write a small upgrade step in `loadState` for version-1 data.
- **Record a settlement:** a "Mark as paid" button that adds an expense-like entry from the debtor to the creditor.

### Deploy
1. On github.com, create a **new public repository**, for example `baant`. Don't add a README; you already have one.
2. In your project folder:
   ```
   git add .
   git commit -m "Baant v1"
   git branch -M main
   git remote add origin https://github.com/<your-github-username>/baant.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.**
4. Wait about a minute, then open `https://<your-github-username>.github.io/baant/`. Check the Console has no errors and that the test page works at `/baant/tests/split.test.html`.
5. Fill in `README.md` (your name, live link, a screenshot) and push again.

> GitHub Pages is **public**. Your code and anything in the repo can be seen by anyone. Use only made-up sample data, and never commit passwords or personal details you don't want online. The data people type into the app stays in *their own* browser's localStorage. It is never sent to GitHub.

**Check yourself:** open the live link on your phone, add two members and an expense, and see the balances.

---

## Design decisions you should be able to defend
| Decision | Why |
|---|---|
| Integer paise | Floating-point can't store most decimals exactly, and money must add up to the paisa |
| Leftover paise to the first people in the split | No money created or lost; simple, predictable, easy to test |
| Balances calculated, not stored | One source of truth, so nothing goes out of sync |
| Greedy settle-up | O(n²) (or O(n log n) with heaps), at most n − 1 payments; the exact minimum is NP-hard |
| `split.js` pure, separate from `app.js` | Testable without a browser UI; separation of concerns |
| Re-render everything on each change | Simple and bug-resistant; fast enough at this size |
| `textContent`, not `innerHTML`, for user text | Prevents XSS |
| One group (multi-group is a stretch goal) | Keeps the first version small; the data model can grow (`version` field) |

Next: work through `INTERVIEW-PREP.md` **out loud**.
