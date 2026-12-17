// split.test.js — checks the pure money functions in js/split.js.
//
// Run it EITHER way (no installs needed):
//   1. Browser: open tests/split.test.html (double-click it).
//   2. Node (only if you already have Node.js): node tests/split.test.js
//
// You do not need to edit this file. Make the CORE tests pass, milestone by
// milestone. STRETCH tests are optional and never make the run fail.

(function () {
  const isNode = typeof window === 'undefined';
  const S = isNode
    ? require(require('path').resolve(process.argv[2] || __dirname + '/../js/split.js'))
    : window;

  const lines = [];
  let passed = 0, failed = 0, stretchPassed = 0, stretchFailed = 0;

  // Compares values. Object key ORDER does not matter; array order does.
  function canon(x) {
    if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
    if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
    return JSON.stringify(x);
  }
  function same(a, b) { return canon(a) === canon(b); }

  function test(level, name, fn) {
    let ok = false, detail = '';
    try {
      const result = fn();
      ok = result === true;
      if (!ok) detail = typeof result === 'string' ? result : 'returned ' + JSON.stringify(result);
    } catch (err) {
      detail = 'threw ' + err;
    }
    const tag = level === 'core' ? '' : ' (stretch)';
    lines.push((ok ? 'PASS ' : 'FAIL ') + name + tag + (ok ? '' : '\n       -> ' + detail));
    if (level === 'core') ok ? passed++ : failed++;
    else ok ? stretchPassed++ : stretchFailed++;
  }

  // expect(actual, expected) gives a readable message when they differ.
  function expect(actual, expected) {
    return same(actual, expected) ? true
      : 'expected ' + JSON.stringify(expected) + ' but got ' + JSON.stringify(actual);
  }

  // Applies a list of payments to a copy of the balances; used to check that
  // settleUp really settles everyone.
  function applyPayments(balances, payments) {
    const b = Object.assign({}, balances);
    for (const p of payments) { b[p.from] += p.amountPaise; b[p.to] -= p.amountPaise; }
    return b;
  }
  function allZero(b) { return Object.keys(b).every(k => b[k] === 0); }
  function sum(arr) { return arr.reduce((a, x) => a + x, 0); }

  // Fictional sample people used below.
  const members = [
    { id: 'm1', name: 'Asha' }, { id: 'm2', name: 'Bilal' },
    { id: 'm3', name: 'Chitra' }, { id: 'm4', name: 'Dev' },
  ];

  // ---------- Milestone 3: money basics ----------
  test('core', 'toPaise("100") is 10000', () => expect(S.toPaise('100'), 10000));
  test('core', 'toPaise("99.5") is 9950', () => expect(S.toPaise('99.5'), 9950));
  test('core', 'toPaise("4.35") is 435 (float trap: 4.35*100 = 434.99999...)', () => expect(S.toPaise('4.35'), 435));
  test('core', 'toPaise("19.99") is 1999 (float trap)', () => expect(S.toPaise('19.99'), 1999));
  test('core', 'toPaise(" 12 ") trims spaces -> 1200', () => expect(S.toPaise(' 12 '), 1200));
  test('core', 'toPaise rejects "", "abc", "-5", "1.234", "1e3", ".5", "12." with null', () =>
    expect(['', 'abc', '-5', '1.234', '1e3', '.5', '12.'].map(S.toPaise), [null, null, null, null, null, null, null]));
  test('core', 'formatRupees(1250) is "₹12.50"', () => expect(S.formatRupees(1250), '₹12.50'));
  test('core', 'formatRupees(5) is "₹0.05"', () => expect(S.formatRupees(5), '₹0.05'));
  test('core', 'formatRupees(-3333) is "-₹33.33"', () => expect(S.formatRupees(-3333), '-₹33.33'));
  test('core', 'formatRupees(-5) is "-₹0.05" and formatRupees(0) is "₹0.00"', () =>
    expect([S.formatRupees(-5), S.formatRupees(0)], ['-₹0.05', '₹0.00']));
  test('core', 'formatRupees(12345678) uses Indian grouping "₹1,23,456.78"', () => expect(S.formatRupees(12345678), '₹1,23,456.78'));
  test('core', 'splitEqually(10000, 3) is [3334, 3333, 3333]', () => expect(S.splitEqually(10000, 3), [3334, 3333, 3333]));
  test('core', 'splitEqually(10000, 4) is [2500, 2500, 2500, 2500]', () => expect(S.splitEqually(10000, 4), [2500, 2500, 2500, 2500]));
  test('core', 'splitEqually(1, 3) is [1, 0, 0]', () => expect(S.splitEqually(1, 3), [1, 0, 0]));
  test('core', 'splitEqually(500, 0) is []', () => expect(S.splitEqually(500, 0), []));
  test('core', 'splitEqually shares always add back to the total (1..300 paise, 1..7 people)', () => {
    for (let total = 1; total <= 300; total++) {
      for (let n = 1; n <= 7; n++) {
        const parts = S.splitEqually(total, n);
        if (parts.length !== n || sum(parts) !== total) return 'broke at total=' + total + ', n=' + n + ': ' + JSON.stringify(parts);
        if (Math.max(...parts) - Math.min(...parts) > 1) return 'shares differ by more than 1 paisa at total=' + total + ', n=' + n;
        if (!parts.every(Number.isInteger)) return 'non-integer share at total=' + total + ', n=' + n;
      }
    }
    return true;
  });

  // ---------- Milestone 6: balances ----------
  test('core', 'computeBalances: no expenses -> everyone 0', () =>
    expect(S.computeBalances(members, []), { m1: 0, m2: 0, m3: 0, m4: 0 }));
  test('core', 'computeBalances: Asha pays ₹300 for Asha, Bilal, Chitra', () =>
    expect(S.computeBalances(members, [
      { id: 'e1', description: 'Dinner', amountPaise: 30000, paidBy: 'm1', splitAmong: ['m1', 'm2', 'm3'] },
    ]), { m1: 20000, m2: -10000, m3: -10000, m4: 0 }));
  test('core', 'computeBalances: ₹100 split 3 ways keeps every paisa (first person absorbs the extra)', () =>
    expect(S.computeBalances(members, [
      { id: 'e1', description: 'Chai', amountPaise: 10000, paidBy: 'm4', splitAmong: ['m1', 'm2', 'm3'] },
    ]), { m1: -3334, m2: -3333, m3: -3333, m4: 10000 }));
  test('core', 'computeBalances: several expenses, balances add up to exactly 0', () => {
    const b = S.computeBalances(members, [
      { id: 'e1', description: 'Groceries', amountPaise: 123457, paidBy: 'm1', splitAmong: ['m1', 'm2', 'm3', 'm4'] },
      { id: 'e2', description: 'Cab', amountPaise: 70001, paidBy: 'm2', splitAmong: ['m2', 'm3', 'm4'] },
      { id: 'e3', description: 'Movie', amountPaise: 99999, paidBy: 'm3', splitAmong: ['m1', 'm3'] },
    ]);
    const r = expect(b, { m1: 42592, m2: 15803, m3: -4198, m4: -54197 });
    if (r !== true) return r;
    return sum(Object.values(b)) === 0 ? true : 'balances add up to ' + sum(Object.values(b));
  });

  // ---------- Milestone 7: settle up ----------
  test('core', 'settleUp: everyone already even -> no payments', () =>
    expect(S.settleUp({ m1: 0, m2: 0 }), []));
  test('core', 'settleUp: one creditor, two debtors -> biggest debtor pays first', () =>
    expect(S.settleUp({ m1: 100000, m2: -30000, m3: -70000 }), [
      { from: 'm3', to: 'm1', amountPaise: 70000 },
      { from: 'm2', to: 'm1', amountPaise: 30000 },
    ]));
  test('core', 'settleUp: largest debtor is matched with largest creditor (2 payments, not 3)', () =>
    expect(S.settleUp({ m1: 30000, m2: 70000, m3: -70000, m4: -30000 }), [
      { from: 'm3', to: 'm2', amountPaise: 70000 },
      { from: 'm4', to: 'm1', amountPaise: 30000 },
    ]));
  test('core', 'settleUp: re-picks the biggest creditor EVERY round; ties go to the first person (GUIDE M7 example)', () =>
    expect(S.settleUp({ m1: 16666, m2: -13333, m3: -13333, m4: 10000 }), [
      { from: 'm2', to: 'm1', amountPaise: 13333 },
      { from: 'm3', to: 'm4', amountPaise: 10000 },
      { from: 'm3', to: 'm1', amountPaise: 3333 },
    ]));
  test('core', 'settleUp: payments settle everyone, are positive integers, at most n-1 of them', () => {
    const b = S.computeBalances(members, [
      { id: 'e1', description: 'Groceries', amountPaise: 123457, paidBy: 'm1', splitAmong: ['m1', 'm2', 'm3', 'm4'] },
      { id: 'e2', description: 'Cab', amountPaise: 70001, paidBy: 'm2', splitAmong: ['m2', 'm3', 'm4'] },
      { id: 'e3', description: 'Movie', amountPaise: 99999, paidBy: 'm3', splitAmong: ['m1', 'm3'] },
    ]);
    const pays = S.settleUp(b);
    if (!Array.isArray(pays) || pays.length === 0) return 'expected some payments, got ' + JSON.stringify(pays);
    if (pays.length > members.length - 1) return 'too many payments: ' + pays.length;
    if (!pays.every(p => Number.isInteger(p.amountPaise) && p.amountPaise > 0)) return 'bad amount in ' + JSON.stringify(pays);
    return allZero(applyPayments(b, pays)) ? true : 'not settled after ' + JSON.stringify(pays);
  });
  test('core', 'settleUp does not change the balances object you pass in', () => {
    const b = { m1: 5000, m2: -5000 };
    const pays = S.settleUp(b);
    const r = expect(pays, [{ from: 'm2', to: 'm1', amountPaise: 5000 }]);
    if (r !== true) return r;
    return expect(b, { m1: 5000, m2: -5000 });
  });

  // ---------- Stretch (milestone 9) ----------
  test('stretch', 'splitByPercent(10001, [33, 33, 34]) is [3300, 3300, 3401]', () =>
    expect(S.splitByPercent && S.splitByPercent(10001, [33, 33, 34]), [3300, 3300, 3401]));
  test('stretch', 'splitByPercent returns null when percents do not add to 100', () =>
    expect(S.splitByPercent && S.splitByPercent(10000, [50, 40]), null));
  test('stretch', 'computeBalances uses exact shares when an expense has a shares object', () =>
    expect(S.computeBalances(members, [
      { id: 'e1', description: 'Rent', amountPaise: 50000, paidBy: 'm1', splitAmong: ['m1', 'm2'], shares: { m1: 30000, m2: 20000 } },
    ]), { m1: 20000, m2: -20000, m3: 0, m4: 0 }));

  // ---------- Report ----------
  lines.push('');
  lines.push('CORE:    ' + passed + ' passed, ' + failed + ' failed');
  lines.push('STRETCH: ' + stretchPassed + ' passed, ' + stretchFailed + ' failed (optional)');
  lines.push(failed === 0 ? 'RESULT: ALL CORE TESTS PASS' : 'RESULT: SOME CORE TESTS FAIL');
  const report = lines.join('\n');

  if (isNode) {
    console.log(report);
    process.exitCode = failed === 0 ? 0 : 1;
  } else {
    document.getElementById('results').textContent = report;
    document.getElementById('summary').textContent = failed === 0 ? 'All core tests pass' : failed + ' core test(s) failing';
    document.body.className = failed === 0 ? 'pass' : 'fail';
  }
})();
