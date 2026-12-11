#!/usr/bin/env python3
"""Boundary-seeking sweep for a credit-card interest page.

Extracts the page's <script>, drives its computeInterest over two case families:
  A. CONSTRUCTED midpoints: exact totals that sit exactly on a half paisa, built
     algebraically per convention so the family is guaranteed to hit the boundary.
  B. RANDOM cases: purchases, payments, refunds, charges, all three conventions.

Exact arithmetic: on a flat rate the total is sum(daily balance) * apr / denom, and
every balance is an integer, so the exact total is a Fraction over an integer
numerator. Nothing is rounded until the paisa.
"""
import argparse, hashlib, json, re, subprocess
from fractions import Fraction
from datetime import date, timedelta
import random

DENOM = {'daily365': 36500, 'daily360': 36000, 'monthly30': 36000}

def extract_script(page):
    s = open(page, encoding='utf-8', errors='ignore').read()
    scripts = re.findall(r'<script[^>]*>(.*?)</script>', s, re.S)
    js = max(scripts, key=len)
    # The page's script ends with a DOM-wiring IIFE; keep only the pure functions above it.
    m = re.search(r'^\s*\(function\s*\(\s*\)\s*\{', js, re.M)
    if m:
        js = js[:m.start()]
    h = hashlib.sha256(js.encode()).hexdigest()
    path = '/tmp/cc_sweep/engine_%s.js' % h[:12]
    open(path, 'w').write(js)
    return path, h

def half_up_paise(x):
    scaled = Fraction(x) * 100
    q, r = divmod(scaled.numerator, scaled.denominator)
    return q + (1 if 2 * r >= scaled.denominator else 0)

def d(s):
    y, m, dd = (int(x) for x in s.split('-')); return date(y, m, dd)

def exact_paise(case):
    rows, st = case['rows'], d(case['statement'])
    pur = sorted([(d(r['date']), r['amount']) for r in rows if r['kind'] == 'purchase' and r['amount'] > 0])
    if not pur:
        return 0, Fraction(0)
    cr = sorted([(d(r['date']), r['amount']) for r in rows if r['kind'] in ('payment', 'refund') and r['amount'] > 0])
    start = pur[0][0]; span = (st - start).days
    pi = ci = 0; bought = credited = 0; sumbal = 0
    for k in range(span):
        today = date.fromordinal(start.toordinal() + k)
        while ci < len(cr) and cr[ci][0] <= today:
            credited += cr[ci][1]; ci += 1
        while pi < len(pur) and pur[pi][0] <= today:
            bought += pur[pi][1]; pi += 1
        bal = bought - credited
        if bal > 0: sumbal += bal
    return sumbal, Fraction(sumbal * case['apr'], DENOM[case['conv']])

def constructed_midpoints():
    out = []
    base = date(2026, 1, 5)
    for conv in ('daily360', 'monthly30'):
        for apr in (24, 30, 36, 42, 48):
            for dd in (1, 3, 7, 10, 15, 30):
                den = apr * dd
                made = 0
                for k in range(1, 4000, 2):
                    num = 180 * k
                    if num % den: continue
                    B = num // den
                    if not (100 <= B <= 500000): continue
                    st = base + timedelta(days=dd)
                    out.append({'apr': apr, 'conv': conv, 'statement': st.isoformat(),
                                'rows': [{'date': base.isoformat(), 'amount': B, 'kind': 'purchase'}],
                                'constructed': 'midpoint'})
                    made += 1
                    if made >= 3: break
    return out

def random_cases(n, seed):
    rnd = random.Random(seed)
    out = []
    for _ in range(n):
        apr = rnd.choice([24, 30, 36, 42, 48])
        base = date(2026, 1, 1); span = rnd.randint(1, 60)
        rows = []
        for _ in range(rnd.randint(1, 3)):
            rows.append({'date': (base + timedelta(days=rnd.randrange(span))).isoformat(),
                         'amount': rnd.randint(1, 50000), 'kind': 'purchase'})
        for _ in range(rnd.randint(0, 2)):
            rows.append({'date': (base + timedelta(days=rnd.randrange(span))).isoformat(),
                         'amount': rnd.randint(1, 30000),
                         'kind': 'payment' if rnd.random() < 0.8 else 'refund'})
        if rnd.random() < 0.4:
            rows.append({'date': (base + timedelta(days=rnd.randrange(span))).isoformat(),
                         'amount': rnd.randint(1, 2000), 'kind': 'charge'})
        out.append({'apr': apr, 'conv': rnd.choice(list(DENOM)), 'statement':
                    (base + timedelta(days=span + rnd.randint(0, 5))).isoformat(), 'rows': rows})
    return out

DRIVER = r'''
import fs from 'node:fs';
const enginePath = process.argv[2], casesPath = process.argv[3], outPath = process.argv[4];
const src = fs.readFileSync(enginePath, 'utf8');
const mod = new Function(src + '\nreturn {computeInterest, round2};')();
const cases = JSON.parse(fs.readFileSync(casesPath, 'utf8'));
const res = cases.map((c) => {
  try {
    const r = mod.computeInterest({apr: c.apr, statementDate: c.statement, rows: c.rows,
                                   convention: c.conv, allocation: 'oldest'});
    return {total: r.total, lines: (r.lines || []).map((l) => l.interest), ok: true};
  } catch (e) { return {error: String(e && e.message || e), ok: false}; }
});
fs.writeFileSync(outPath, JSON.stringify(res));
'''

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--page', required=True)
    ap.add_argument('--n', type=int, default=4000)
    ap.add_argument('--seed', type=int, default=12345)
    ap.add_argument('--json')
    a = ap.parse_args()

    engine, jshash = extract_script(a.page)
    cases = constructed_midpoints() + random_cases(a.n, a.seed)
    json.dump(cases, open('/tmp/cc_sweep/cases.json', 'w'))
    open('/tmp/cc_sweep/driver.mjs', 'w').write(DRIVER)
    subprocess.run(['node', '/tmp/cc_sweep/driver.mjs', engine, '/tmp/cc_sweep/cases.json',
                    '/tmp/cc_sweep/engine-out.json'], check=True)
    got = json.load(open('/tmp/cc_sweep/engine-out.json'))

    low = high = far = mids = 0; examples = []; linesum = 0; errors = 0
    fam = {'constructed': {'n': 0, 'low': 0}, 'random': {'n': 0, 'low': 0}}
    perconv = {}
    for c, g in zip(cases, got):
        if not g['ok']:
            errors += 1; continue
        sumbal, ex = exact_paise(c)
        want = half_up_paise(ex)
        have = int(round(g['total'] * 100))
        mid = (2 * (ex * 100).numerator) % (2 * (ex * 100).denominator) == (ex * 100).denominator
        f = 'constructed' if c.get('constructed') else 'random'
        fam[f]['n'] += 1
        p = perconv.setdefault(c['conv'], {'n': 0, 'low': 0, 'mid': 0})
        p['n'] += 1
        if mid: mids += 1; p['mid'] += 1
        if have != want:
            if have < want: low += 1; fam[f]['low'] += 1; p['low'] += 1
            elif have > want: high += 1
            if abs(have - want) > 1: far += 1
            if len(examples) < 8:
                examples.append({'conv': c['conv'], 'apr': c['apr'], 'statement': c['statement'],
                                 'rows': c['rows'], 'exact': str(ex), 'exact_float': float(ex),
                                 'half_up': want, 'page': have, 'midpoint': mid})
        if abs(sum(int(round(x * 100)) for x in g['lines']) - have) > 0:
            linesum += 1

    rep = {'page': a.page, 'script_sha256': jshash, 'cases': len(cases), 'errors': errors,
           'one_paisa_low': low, 'one_paisa_high': high, 'off_by_more_than_one_paisa': far,
           'cases_exactly_on_midpoint': mids, 'line_sum_ne_total': linesum,
           'families': fam, 'by_convention': perconv, 'examples': examples}
    print(json.dumps(rep, indent=2))
    if a.json: json.dump(rep, open(a.json, 'w'), indent=2)

main()
