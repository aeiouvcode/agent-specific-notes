import fs from 'node:fs';

function stubEl() {
  const t = function () { return undefined; };
  return new Proxy(t, {
    get(_, p) {
      if (p === 'value') return '';
      if (p === 'style' || p === 'dataset' || p === 'classList') return new Proxy({}, { get: () => () => undefined, set: () => true });
      if (p === 'textContent' || p === 'innerHTML' || p === 'className' || p === 'checked') return '';
      if (p === 'children' || p === 'childNodes') return [];
      if (p === Symbol.toPrimitive) return () => '';
      return () => undefined;
    },
    set() { return true; },
    apply() { return undefined; },
  });
}
const doc = new Proxy({}, { get(_, p) {
  if (p === 'getElementById' || p === 'querySelector') return () => stubEl();
  if (p === 'querySelectorAll') return () => [];
  if (p === 'createElement') return () => stubEl();
  if (p === 'addEventListener') return () => undefined;
  if (p === 'body') return stubEl();
  return () => undefined;
}});
const win = { print() {}, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
const nav = { clipboard: null };

function loadEngine(path) {
  const html = fs.readFileSync(path, 'utf8');
  const blocks = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter((m) => !/ld\+json|application\/json/i.test(m[1]))
    .map((m) => m[2]);
  const parts = blocks.map((js) => {
    let t = js.trim();
    t = t.replace(/^\(function\s*\(\s*\)\s*\{/, '').replace(/\}\)\(\)\s*;?\s*$/, '');
    return t;
  });
  const js = parts.join('\n;\n');
  const names = new Set();
  for (const m of js.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) names.add(m[1]);
  for (const m of js.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*function/g)) names.add(m[1]);
  const ret = '\n;return {' + [...names].map((n) => `${n}: typeof ${n} !== 'undefined' ? ${n} : undefined`).join(', ') + '};';
  try {
    const fn = new Function('document', 'window', 'navigator', js + ret);
    return fn(doc, win, nav);
  } catch (e) {
    // fall back: evaluate each block in its own scope and merge what it exposes
    const merged = {};
    let loadedAny = false;
    for (const part of parts) {
      const names = new Set();
      for (const m of part.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) names.add(m[1]);
      for (const m of part.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*function/g)) names.add(m[1]);
      if (!names.size) continue;
      const r = '\n;return {' + [...names].map((n) => `${n}: typeof ${n} !== 'undefined' ? ${n} : undefined`).join(', ') + '};';
      try {
        const f = new Function('document', 'window', 'navigator', part + r);
        Object.assign(merged, f(doc, win, nav));
        loadedAny = true;
      } catch (e2) { /* block needs a DOM this stub cannot supply */ }
    }
    if (!loadedAny) throw e;
    return merged;
  }
}

function halfUp(num, den) { // BigInt half-up, num/den >= 0
  const n = BigInt(num), d = BigInt(den);
  return (2n * n + d) / (2n * d);
}

const R = {}; // results per page

function record(page, probe, cases, wrong, worst, note) {
  R[page] = R[page] || [];
  R[page].push({ probe, cases, wrong, worst, note: note || '' });
}

function runRationalHelper(page, m, name) {
  const f = m[name];
  if (typeof f !== 'function') { record(page, name, 0, 0, '0', 'helper missing'); return; }
  // True midpoints only: value = m/2 with m odd, expressed as num/den.
  let cases = 0, wrong = 0, worst = 0n;
  for (const den of [2, 4, 6, 8, 16, 30, 60, 120, 730, 365000]) {
    const dn = BigInt(den);
    for (let m = 1; m <= 400; m += 2) {
      const num = BigInt(m) * dn / 2n;
      const want = BigInt((m + 1) / 2);
      const got = f(num, dn);
      cases++;
      if (got !== want) { wrong++; const e = got > want ? got - want : want - got; if (e > worst) worst = e; }
    }
  }
  record(page, name + ' exact-midpoint battery', cases, wrong, String(worst));
}

// ---------- per page ----------
const DIR = process.argv[2] || '/tmp/mt';
const P = DIR.replace(/\/?$/, '/');
const pages = ['compound-interest','emi-calculator','emi-prepayment','loan-effective-rate','loan-payoff-quote-check','deposit-maturity-check','recurring-deposit-maturity-check','sip-calculator','swp-planner','xirr-cagr','in-hand-salary-manual','hra-exemption','india-income-tax-ay2026-27','gst-calculator','full-and-final-settlement','move-out-settlement','household-split','rent-proration','payslip-deduction-check','csv-money-reconciliation'];

for (const p of pages) {
  let m;
  try { m = loadEngine(P + p + '.html'); }
  catch (e) { record(p, 'load', 0, 0, '0', 'engine did not load: ' + e.message); continue; }

  if (typeof m.roundFraction === 'function') runRationalHelper(p, m, 'roundFraction');
  if (typeof m.divRound === 'function') {
    let cases = 0, wrong = 0, worst = 0n;
    for (const den of [2n, 4n, 6n, 8n, 30n, 120n, 730n, 365000n]) {
      for (let mm = 1; mm <= 400; mm += 2) {
        const num = BigInt(mm) * den / 2n;
        const want = BigInt((mm + 1) / 2);
        const got = m.divRound(num, den);
        cases++;
        if (got !== want) { wrong++; const e = got > want ? got - want : want - got; if (e > worst) worst = e; }
      }
    }
    record(p, 'divRound exact-midpoint battery', cases, wrong, String(worst));
  }

  if (p === 'gst-calculator') {
    let cases = 0, wrong = 0, worst = 0;
    for (let base = 1; base <= 400; base++) for (const rate of [0.25, 3, 5, 12, 18, 28]) {
      const r = m.gstAdd(base, rate);
      const gotPaise = Math.round(r.tax * 100);
      // exact: base*rate paise (base in rupees, rate in percent => base*rate/100 rupees = base*rate paise)
      const exactNum = BigInt(base) * BigInt(Math.round(rate * 100)); // hundredths of a percent
      const want = Number(halfUp(exactNum, 100n));
      cases++;
      if (gotPaise !== want) { wrong++; const e = Math.abs(gotPaise - want); if (e > worst) worst = e; if (wrong <= 6) console.log('   gstAdd fail base', base, 'rate', rate, 'got', gotPaise, 'want', want); }
    }
    record(p, 'gstAdd(base 1-400 x 6 slabs) tax paise', cases, wrong, String(worst));
    let c2 = 0, w2 = 0, wr2 = 0;
    for (let gross = 1; gross <= 500; gross++) for (const rate of [0.25, 3, 5, 12, 18, 28]) {
      const r = m.gstRemove(gross, rate);
      const gotPaise = Math.round(r.base * 100);
      // exact base paise = gross*100*100/(100+rate) rupees*100
      const r100 = BigInt(Math.round(rate * 100));
      const want = Number(halfUp(BigInt(gross) * 1000000n, 10000n + r100));
      c2++;
      if (gotPaise !== want) { w2++; const e = Math.abs(gotPaise - want); if (e > wr2) wr2 = e; }
    }
    record(p, 'gstRemove(gross 1-500 x 6 slabs) base paise', c2, w2, String(wr2));
  }

  if (p === 'loan-payoff-quote-check') {
    let cases = 0, wrong = 0, worst = 0n;
    for (const [bal, rate] of [[100000n, 6000n], [300000n, 6000n], [100000n, 2000n], [1n, 12000000n], [50000n, 3000n]]) {
      const got = m.monthlyInterestPaise(bal, rate);
      const want = halfUp(bal * rate, 12000000n);
      cases++; if (got !== want) { wrong++; const e = got > want ? got - want : want - got; if (e > worst) worst = e; }
    }
    record(p, 'monthlyInterestPaise midpoint set', cases, wrong, String(worst));
  }

  if (p === 'deposit-maturity-check') {
    let cases = 0, wrong = 0, worst = 0n;
    for (const [bal, rate] of [[1n, 20000n], [3n, 20000n], [1n, 60000n], [5n, 20000n], [1000000n, 660n]]) {
      const got = m.quarterGrowth(bal, rate);
      const want = halfUp(bal * (40000n + rate), 40000n);
      cases++; if (got !== want) { wrong++; const e = got > want ? got - want : want - got; if (e > worst) worst = e; }
    }
    record(p, 'quarterGrowth midpoint set', cases, wrong, String(worst));
  }

  if (p === 'payslip-deduction-check') {
    let cases = 0, wrong = 0, worst = 0n;
    for (const [base, rate, rule] of [[1n, 5000n, 'none'], [3n, 5000n, 'none'], [1n, 500000n, 'nearest'], [3n, 500000n, 'nearest']]) {
      const got = m.applyRate(base, rate, rule);
      const want = rule === 'none' ? halfUp(base * rate, 10000n) : halfUp(base * rate, 1000000n) * 100n;
      cases++; if (got !== want) { wrong++; const e = got > want ? got - want : want - got; if (e > worst) worst = e; }
    }
    record(p, 'applyRate midpoint set', cases, wrong, String(worst));
  }

  if (p === 'rent-proration') {
    let cases = 0, wrong = 0, worst = 0n;
    for (const [rent, occ] of [[15n, 1n], [45n, 1n], [1n, 15n], [75n, 1n]]) {
      const f = m.monthCharge('thirty', rent, occ, 30);
      const got = m.roundFraction(f.numerator, f.denominator);
      const want = halfUp(f.numerator, f.denominator);
      cases++; if (got !== want) { wrong++; const e = got > want ? got - want : want - got; if (e > worst) worst = e; }
    }
    record(p, 'monthCharge thirty-day midpoint set', cases, wrong, String(worst));
  }

  if (['compound-interest','emi-calculator','sip-calculator','india-income-tax-ay2026-27'].includes(p)) {
    const inr = m.inr;
    if (typeof inr === 'function') {
      let cases = 0, wrong = 0;
      for (const v of [0.5, 1234.5, 999.5, 100000.5, 25000.5, 7.5]) {
        const got = String(inr(v)).replace(/[^0-9.]/g, '');
        const want = String(Math.floor(v) + 1);
        cases++;
        if (Number(got) !== Number(want)) wrong++;
      }
      record(p, 'inr() at exact half rupee', cases, wrong, '1');
    }
  }

  if (p === 'loan-effective-rate') {
    let cases = 0, wrong = 0;
    for (const v of [1.25, 1.45, 2.35, 3.45, 4.55, 10.05, 12.25, 7.35]) {
      const got = Number(v.toFixed(1));
      const want = Math.round((v + Number.EPSILON) * 10) / 10;
      cases++; if (got !== want) wrong++;
    }
    record(p, 'toFixed(1) at x.x5 percent', cases, wrong, '0.1');
  }

  if (p === 'xirr-cagr') {
    let cases = 0, wrong = 0;
    for (const v of [1.005, 2.015, 3.025, 4.035, 5.045, 12.345, 7.125]) {
      const got = Number(v.toFixed(2));
      const want = Math.round((v + Number.EPSILON) * 100) / 100;
      cases++; if (got !== want) wrong++;
    }
    record(p, 'toFixed(2) at x.xx5 percent', cases, wrong, '0.01');
  }
}

const out = {};
for (const [page, probes] of Object.entries(R)) out[page] = probes;
fs.writeFileSync(P + 'survey.json', JSON.stringify(out, null, 1));
for (const [page, probes] of Object.entries(R)) {
  console.log('==', page);
  for (const pr of probes) console.log(`   ${pr.wrong}/${pr.cases} wrong, worst ${pr.worst} :: ${pr.probe} ${pr.note}`);
}
