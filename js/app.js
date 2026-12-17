/* ==========================================================================
   Baant — Pure money maths (js/split.js)
   Milestone 3: toPaise, formatRupees, splitEqually
   No DOM access here so these functions are easy to test in Node or browser.
   ========================================================================== */

/**
 * Converts a rupee string (e.g. "450.5", "4.35", "100") to integer paise.
 * Returns null for invalid input (negative, > 2 decimals, ".5", non-numeric).
 */
function toPaise(input) {
  if (typeof input !== 'string') return null;

  const cleaned = input.trim();
  // One or more digits, optionally followed by a dot and 1–2 digits
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [rupeesPart, paisePart = ''] = cleaned.split('.');
  const rupees = Number(rupeesPart);
  const paise = Number(paisePart.padEnd(2, '0'));

  return rupees * 100 + paise;
}

/**
 * Formats integer paise into Indian Rupee format (e.g. 12345678 -> "₹1,23,456.78", -5 -> "-₹0.05").
 */
function formatRupees(paise) {
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.round(paise));

  const rupees = Math.floor(absPaise / 100);
  const remainderPaise = absPaise % 100;

  const formattedRupees = rupees.toLocaleString('en-IN');
  const formattedPaise = String(remainderPaise).padStart(2, '0');

  return `${isNegative ? '-' : ''}₹${formattedRupees}.${formattedPaise}`;
}

/**
 * Splits integer totalPaise equally among `count` people.
 * Remainder paise go to the first `totalPaise % count` people, 1 paisa each.
 */
function splitEqually(totalPaise, count) {
  if (count <= 0) return [];

  const baseShare = Math.floor(totalPaise / count);
  const remainder = totalPaise % count;

  const shares = [];
  for (let i = 0; i < count; i++) {
    shares.push(baseShare + (i < remainder ? 1 : 0));
  }
  return shares;
}

/**
 * Milestone 6: Compute net balance per member id (positive = gets back, negative = owes).
 */
function computeBalances(members, expenses) {
  // TODO (M6)
  const balances = {};
  for (const m of members) balances[m.id] = 0;
  return balances;
}

/**
 * Milestone 7: Greedy settle-up algorithm returning [{ from, to, amountPaise }].
 */
function settleUp(balances) {
  // TODO (M7)
  return [];
}

// Export for Node.js tests (tests/split.test.js) while keeping globals in the browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    toPaise,
    formatRupees,
    splitEqually,
    computeBalances,
    settleUp
  };
  /* ==========================================================================
   Baant — State, Rendering & Events (js/app.js)
   Milestone 4: Members (add, render chips, remove with event delegation)
   ========================================================================== */

const STORAGE_KEY = 'baant-data-v1';

let state = {
  version: 1,
  groupName: '',
  members: [],
  expenses: []
};

let editingExpenseId = null;

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* ----- Persistence stubs (Milestone 8) ----- */
function saveState() {
  // TODO (M8)
}

function loadState() {
  // TODO (M8)
}

/* ----- Members (Milestone 4) ----- */
function addMember(rawName) {
  const name = rawName.trim();
  if (!name) {
    return 'Please type a name.';
  }

  const exists = state.members.some(
    (m) => m.name.toLowerCase() === name.toLowerCase()
  );
  if (exists) {
    return `${name} is already in the group.`;
  }

  state.members.push({ id: makeId('m'), name });
  return null;
}

function removeMember(id) {
  const usedInExpense = state.expenses.some(
    (e) => e.paidBy === id || e.splitAmong.includes(id)
  );
  if (usedInExpense) {
    return 'Cannot remove a member who is part of an expense.';
  }

  state.members = state.members.filter((m) => m.id !== id);
  return null;
}

function renderMembers() {
  const list = document.getElementById('member-list');
  const empty = document.getElementById('member-empty');
  list.innerHTML = '';

  if (state.members.length === 0) {
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  for (const member of state.members) {
    const li = document.createElement('li');

    const span = document.createElement('span');
    span.textContent = member.name; // safe against XSS

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '✕';
    button.setAttribute('aria-label', `Remove ${member.name}`);
    button.dataset.memberId = member.id;

    li.append(span, button);
    list.appendChild(li);
  }
}

/* ----- Stubs for Milestones 5–7 ----- */
function renderExpenseForm() {
  // TODO (M5)
}

function renderExpenses() {
  // TODO (M5)
}

function renderBalances() {
  // TODO (M6)
}

function renderSettlements() {
  // TODO (M7)
}

function render() {
  const groupInput = document.getElementById('group-name');
  if (groupInput && document.activeElement !== groupInput) {
    groupInput.value = state.groupName;
  }

  renderMembers();
  renderExpenseForm();
  renderExpenses();
  renderBalances();
  renderSettlements();
}

/* ----- Init & Event Listeners ----- */
function init() {
  loadState();

  const groupInput = document.getElementById('group-name');
  if (groupInput) {
    groupInput.addEventListener('input', (event) => {
      state.groupName = event.target.value;
      saveState();
    });
  }

  const memberForm = document.getElementById('member-form');
  const memberInput = document.getElementById('member-name');
  const memberError = document.getElementById('member-error');

  memberForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const error = addMember(memberInput.value);
    if (error) {
      memberError.textContent = error;
      return;
    }

    memberError.textContent = '';
    memberInput.value = '';
    memberInput.focus();
    saveState();
    render();
  });

  // Event delegation: one listener handles all remove buttons
  const memberList = document.getElementById('member-list');
  memberList.addEventListener('click', (event) => {
    const id = event.target.dataset.memberId;
    if (!id) return;

    const error = removeMember(id);
    if (error) {
      memberError.textContent = error;
      return;
    }

    memberError.textContent = '';
    saveState();
    render();
  });

  render();
}

init();
/* ==========================================================================
   Baant — State, Rendering & Events (js/app.js)
   Milestone 5: Expenses (add, list newest first, edit mode, delete)
   ========================================================================== */

const STORAGE_KEY = 'baant-data-v1';

let state = {
  version: 1,
  groupName: '',
  members: [],
  expenses: []
};

let editingExpenseId = null;

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function getMemberName(id) {
  const member = state.members.find((m) => m.id === id);
  return member ? member.name : 'Unknown';
}

/* ----- Persistence stubs (Milestone 8) ----- */
function saveState() {
  // TODO (M8)
}

function loadState() {
  // TODO (M8)
}

/* ----- Members (Milestone 4) ----- */
function addMember(rawName) {
  const name = rawName.trim();
  if (!name) {
    return 'Please type a name.';
  }

  const exists = state.members.some(
    (m) => m.name.toLowerCase() === name.toLowerCase()
  );
  if (exists) {
    return `${name} is already in the group.`;
  }

  state.members.push({ id: makeId('m'), name });
  return null;
}

function removeMember(id) {
  const usedInExpense = state.expenses.some(
    (e) => e.paidBy === id || e.splitAmong.includes(id)
  );
  if (usedInExpense) {
    return 'Cannot remove a member who is part of an expense.';
  }

  state.members = state.members.filter((m) => m.id !== id);
  return null;
}

function renderMembers() {
  const list = document.getElementById('member-list');
  const empty = document.getElementById('member-empty');
  list.innerHTML = '';

  if (state.members.length === 0) {
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  for (const member of state.members) {
    const li = document.createElement('li');

    const span = document.createElement('span');
    span.textContent = member.name; // safe against XSS

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '✕';
    button.setAttribute('aria-label', `Remove ${member.name}`);
    button.dataset.memberId = member.id;

    li.append(span, button);
    list.appendChild(li);
  }
}

/* ----- Expenses (Milestone 5) ----- */
function validateExpense(description, amountStr, paidBy, splitAmong) {
  if (!description.trim()) {
    return 'Please enter a description.';
  }

  const amountPaise = toPaise(amountStr);
  if (amountPaise === null || amountPaise <= 0) {
    return 'Please enter a valid positive amount (up to 2 decimal places).';
  }

  if (!paidBy || !state.members.some((m) => m.id === paidBy)) {
    return 'Please select who paid.';
  }

  if (!Array.isArray(splitAmong) || splitAmong.length === 0) {
    return 'Tick at least one person to split among.';
  }

  return null;
}

function addExpense(description, amountStr, paidBy, splitAmong) {
  const error = validateExpense(description, amountStr, paidBy, splitAmong);
  if (error) return error;

  state.expenses.push({
    id: makeId('e'),
    description: description.trim(),
    amountPaise: toPaise(amountStr),
    paidBy,
    splitAmong: [...splitAmong],
    createdAt: new Date().toISOString()
  });

  return null;
}

function updateExpense(id, description, amountStr, paidBy, splitAmong) {
  const error = validateExpense(description, amountStr, paidBy, splitAmong);
  if (error) return error;

  const expense = state.expenses.find((e) => e.id === id);
  if (!expense) return 'Expense not found.';

  expense.description = description.trim();
  expense.amountPaise = toPaise(amountStr);
  expense.paidBy = paidBy;
  expense.splitAmong = [...splitAmong];

  return null;
}

function deleteExpense(id) {
  state.expenses = state.expenses.filter((e) => e.id !== id);
  if (editingExpenseId === id) {
    resetExpenseForm();
  }
}

function paiseToInputValue(paise) {
  return Math.floor(paise / 100) + '.' + String(paise % 100).padStart(2, '0');
}

function startEdit(id) {
  const expense = state.expenses.find((e) => e.id === id);
  if (!expense) return;

  editingExpenseId = id;

  document.getElementById('expense-desc').value = expense.description;
  document.getElementById('expense-amount').value = paiseToInputValue(expense.amountPaise);
  document.getElementById('expense-payer').value = expense.paidBy;

  const checkboxes = document.querySelectorAll('#expense-split input[type="checkbox"]');
  for (const cb of checkboxes) {
    cb.checked = expense.splitAmong.includes(cb.value);
  }

  document.getElementById('expense-submit').textContent = 'Save changes';
  document.getElementById('expense-cancel').hidden = false;
  document.getElementById('expense-error').textContent = '';
  document.getElementById('expense-desc').focus();
}

function resetExpenseForm() {
  editingExpenseId = null;
  const form = document.getElementById('expense-form');
  if (form) form.reset();

  document.getElementById('expense-submit').textContent = 'Add expense';
  document.getElementById('expense-cancel').hidden = true;
  document.getElementById('expense-error').textContent = '';
}

function renderExpenseForm() {
  const payerSelect = document.getElementById('expense-payer');
  const splitContainer = document.getElementById('expense-split');

  payerSelect.innerHTML = '';
  splitContainer.innerHTML = '';

  for (const member of state.members) {
    const option = document.createElement('option');
    option.value = member.id;
    option.textContent = member.name;
    payerSelect.appendChild(option);

    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = member.id;
    checkbox.checked = true;

    label.append(checkbox, document.createTextNode(member.name));
    splitContainer.appendChild(label);
  }
}

function renderExpenses() {
  const list = document.getElementById('expense-list');
  const empty = document.getElementById('expense-empty');
  list.innerHTML = '';

  if (state.expenses.length === 0) {
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  // Newest first without mutating state.expenses
  const newestFirst = [...state.expenses].reverse();

  for (const expense of newestFirst) {
    const li = document.createElement('li');

    const details = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = expense.description;

    const meta = document.createElement('div');
    const payerName = getMemberName(expense.paidBy);
    const splitNames = expense.splitAmong.map(getMemberName).join(', ');
    meta.textContent = `${payerName} paid · split between ${splitNames}`;
    meta.style.fontSize = '0.85rem';
    meta.style.color = 'var(--muted)';

    details.append(title, meta);

    const rightSide = document.createElement('div');
    rightSide.style.display = 'flex';
    rightSide.style.alignItems = 'center';
    rightSide.style.gap = '0.5rem';

    const amount = document.createElement('strong');
    amount.textContent = formatRupees(expense.amountPaise);

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.textContent = 'Edit';
    editBtn.dataset.action = 'edit';
    editBtn.dataset.expenseId = expense.id;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Delete';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.dataset.expenseId = expense.id;

    rightSide.append(amount, editBtn, deleteBtn);
    li.append(details, rightSide);
    list.appendChild(li);
  }
}

/* ----- Stubs for Milestones 6–7 ----- */
function renderBalances() {
  // TODO (M6)
}

function renderSettlements() {
  // TODO (M7)
}

function render() {
  const groupInput = document.getElementById('group-name');
  if (groupInput && document.activeElement !== groupInput) {
    groupInput.value = state.groupName;
  }

  renderMembers();
  renderExpenseForm();
  renderExpenses();
  renderBalances();
  renderSettlements();
}

/* ----- Init & Event Listeners ----- */
function init() {
  loadState();

  const groupInput = document.getElementById('group-name');
  if (groupInput) {
    groupInput.addEventListener('input', (event) => {
      state.groupName = event.target.value;
      saveState();
    });
  }

  const memberForm = document.getElementById('member-form');
  const memberInput = document.getElementById('member-name');
  const memberError = document.getElementById('member-error');

  memberForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const error = addMember(memberInput.value);
    if (error) {
      memberError.textContent = error;
      return;
    }

    memberError.textContent = '';
    memberInput.value = '';
    memberInput.focus();
    saveState();
    render();
  });

  // Event delegation for removing members
  const memberList = document.getElementById('member-list');
  memberList.addEventListener('click', (event) => {
    const id = event.target.dataset.memberId;
    if (!id) return;

    const error = removeMember(id);
    if (error) {
      memberError.textContent = error;
      return;
    }

    memberError.textContent = '';
    saveState();
    render();
  });

  // Expense form submit (add or save edit)
  const expenseForm = document.getElementById('expense-form');
  const expenseError = document.getElementById('expense-error');

  expenseForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const desc = document.getElementById('expense-desc').value;
    const amount = document.getElementById('expense-amount').value;
    const paidBy = document.getElementById('expense-payer').value;
    const splitAmong = [
      ...document.querySelectorAll('#expense-split input:checked')
    ].map((cb) => cb.value);

    const error = editingExpenseId
      ? updateExpense(editingExpenseId, desc, amount, paidBy, splitAmong)
      : addExpense(desc, amount, paidBy, splitAmong);

    if (error) {
      expenseError.textContent = error;
      return;
    }

    resetExpenseForm();
    saveState();
    render();
  });

  // Cancel edit mode
  document.getElementById('expense-cancel').addEventListener('click', () => {
    resetExpenseForm();
    render();
  });

  // Event delegation for Edit and Delete buttons on expenses
  const expenseList = document.getElementById('expense-list');
  expenseList.addEventListener('click', (event) => {
    const { action, expenseId } = event.target.dataset;
    if (!action || !expenseId) return;

    if (action === 'edit') {
      // Do NOT call render() after startEdit(), otherwise the form values get wiped
      startEdit(expenseId);
    } else if (action === 'delete') {
      if (confirm('Delete this expense?')) {
        deleteExpense(expenseId);
        saveState();
        render();
      }
    }
  });

  render();
}

init();
/* ----- Balances (Milestone 6) ----- */
function renderBalances() {
  const list = document.getElementById('balance-list');
  list.innerHTML = '';

  if (state.members.length === 0) return;

  const balances = computeBalances(state.members, state.expenses);

  for (const member of state.members) {
    const amountPaise = balances[member.id] || 0;

    const li = document.createElement('li');

    const nameSpan = document.createElement('span');
    nameSpan.textContent = member.name;

    const statusSpan = document.createElement('span');
    if (amountPaise > 0) {
      statusSpan.textContent = `gets back ${formatRupees(amountPaise)}`;
      statusSpan.className = 'balance-positive';
    } else if (amountPaise < 0) {
      statusSpan.textContent = `owes ${formatRupees(Math.abs(amountPaise))}`;
      statusSpan.className = 'balance-negative';
    } else {
      statusSpan.textContent = 'settled';
    }

    li.append(nameSpan, statusSpan);
    list.appendChild(li);
  }
}
/* ----- Settle up (Milestone 7) ----- */
function renderSettlements() {
  const list = document.getElementById('settle-list');
  const empty = document.getElementById('settle-empty');
  list.innerHTML = '';

  const balances = computeBalances(state.members, state.expenses);
  const settlements = settleUp(balances);

  if (settlements.length === 0) {
    empty.hidden = false;
    return;
  }

  empty.hidden = true;

  for (const s of settlements) {
    const li = document.createElement('li');
    const fromName = getMemberName(s.from);
    const toName = getMemberName(s.to);
    li.textContent = `${fromName} pays ${toName} ${formatRupees(s.amountPaise)}`;
    list.appendChild(li);
  }
}
/* ----- Persistence (Milestone 8) ----- */
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage may be full or blocked (e.g. private browsing)
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const data = JSON.parse(raw);
    if (
      data &&
      data.version === 1 &&
      typeof data.groupName === 'string' &&
      Array.isArray(data.members) &&
      Array.isArray(data.expenses)
    ) {
      state = data;
    }
  } catch (err) {
    // Corrupted JSON or blocked storage — start fresh with default empty state
  }
}


}
