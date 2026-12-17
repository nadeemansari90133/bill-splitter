/**
 * Milestone 6: Compute net balance per member id (positive = gets back, negative = owes).
 * Invariant: sum of all balances is always exactly 0.
 */
function computeBalances(members, expenses) {
  const balances = {};
  for (const m of members) {
    balances[m.id] = 0;
  }

  for (const e of expenses) {
    if (!e.splitAmong || e.splitAmong.length === 0) continue;

    // Payer is owed the full amount
    if (balances[e.paidBy] === undefined) balances[e.paidBy] = 0;
    balances[e.paidBy] += e.amountPaise;

    // Each person in splitAmong owes their equal share (remainder goes to the first people)
    const shares = splitEqually(e.amountPaise, e.splitAmong.length);
    for (let i = 0; i < e.splitAmong.length; i++) {
      const id = e.splitAmong[i];
      if (balances[id] === undefined) balances[id] = 0;
      balances[id] -= shares[i];
    }
  }

  return balances;
  /**
 * Milestone 7: Greedy settle-up algorithm returning [{ from, to, amountPaise }].
 * Uses strict > and < so ties keep the first member found (deterministic output).
 */
function settleUp(balances) {
  // Shallow copy so we never mutate the caller's object
  const b = { ...balances };
  const ids = Object.keys(b);
  const settlements = [];

  while (true) {
    let creditorId = null;
    let maxCredit = 0;

    let debtorId = null;
    let maxDebt = 0;

    for (const id of ids) {
      if (b[id] > maxCredit) {
        maxCredit = b[id];
        creditorId = id;
      }
      if (b[id] < maxDebt) {
        maxDebt = b[id];
        debtorId = id;
      }
    }

    // Stop when no creditor or no debtor remains
    if (!creditorId || !debtorId) break;

    const amountPaise = Math.min(maxCredit, -maxDebt);

    settlements.push({
      from: debtorId,
      to: creditorId,
      amountPaise
    });

    b[creditorId] -= amountPaise;
    b[debtorId] += amountPaise;
  }

  return settlements;
}
/* ==========================================================================
   Baant — Pure money maths (js/split.js)
   Complete: M3, M6, M7 + M9 stretch goals (splitByPercent, exact shares)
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
 * Formats integer paise into Indian Rupee format
 * (e.g. 12345678 -> "₹1,23,456.78", -5 -> "-₹0.05").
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
 * Stretch goal (M9): Split totalPaise by percentages using the largest-remainder method.
 * Floors each share, then gives leftover paise to the shares with the biggest remainders.
 */
function splitByPercent(totalPaise, percents) {
  if (!Array.isArray(percents) || percents.length === 0) return [];

  const exact = percents.map((p, i) => {
    const raw = (totalPaise * p) / 100;
    const floored = Math.floor(raw);
    return { index: i, floored, remainder: raw - floored };
  });

  const used = exact.reduce((sum, item) => sum + item.floored, 0);
  const leftover = totalPaise - used;

  // Sort by biggest remainder first; keep original order on ties
  const byRemainder = [...exact].sort(
    (a, b) => b.remainder - a.remainder || a.index - b.index
  );

  for (let i = 0; i < leftover; i++) {
    byRemainder[i].floored += 1;
  }

  return exact.map((item) => item.floored);
}

/**
 * Milestone 6 + M9 exact-amount shares support:
 * Compute net balance per member id (positive = gets back, negative = owes).
 * Invariant: sum of all balances is 0.
 */
function computeBalances(members, expenses) {
  const balances = {};
  for (const m of members) {
    balances[m.id] = 0;
  }

  for (const e of expenses) {
    // Payer is owed the full amount
    if (balances[e.paidBy] === undefined) balances[e.paidBy] = 0;
    balances[e.paidBy] += e.amountPaise;

    // Stretch goal: exact-amount shares object { memberId: paise }
    if (e.shares && typeof e.shares === 'object') {
      for (const [id, sharePaise] of Object.entries(e.shares)) {
        if (balances[id] === undefined) balances[id] = 0;
        balances[id] -= sharePaise;
      }
      continue;
    }

    // Standard equal split
    if (!e.splitAmong || e.splitAmong.length === 0) continue;

    const shares = splitEqually(e.amountPaise, e.splitAmong.length);
    for (let i = 0; i < e.splitAmong.length; i++) {
      const id = e.splitAmong[i];
      if (balances[id] === undefined) balances[id] = 0;
      balances[id] -= shares[i];
    }
  }

  return balances;
}

/**
 * Milestone 7: Greedy settle-up algorithm returning [{ from, to, amountPaise }].
 * Uses strict > and < so ties keep the first member found (deterministic output).
 */
function settleUp(balances) {
  // Shallow copy so we never mutate the caller's object
  const b = { ...balances };
  const ids = Object.keys(b);
  const settlements = [];

  while (true) {
    let creditorId = null;
    let maxCredit = 0;

    let debtorId = null;
    let maxDebt = 0;

    for (const id of ids) {
      if (b[id] > maxCredit) {
        maxCredit = b[id];
        creditorId = id;
      }
      if (b[id] < maxDebt) {
        maxDebt = b[id];
        debtorId = id;
      }
    }

    // Stop when no creditor or no debtor remains
    if (!creditorId || !debtorId) break;

    const amountPaise = Math.min(maxCredit, -maxDebt);

    settlements.push({
      from: debtorId,
      to: creditorId,
      amountPaise
    });

    b[creditorId] -= amountPaise;
    b[debtorId] += amountPaise;
  }

  return settlements;
}

// Export for Node.js tests (tests/split.test.js) while keeping globals in the browser
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    toPaise,
    formatRupees,
    splitEqually,
    splitByPercent,
    computeBalances,
    settleUp
  };
}

}
