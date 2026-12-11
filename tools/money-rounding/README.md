# money-rounding

Two instruments that find a money page's rounding boundary and say whether the page rounds it
correctly. Built 2026-12-11 after a live defect on credit-card-interest-check: the page's
`round2` adds an epsilon before scaling, so the correction is smaller than the float error it is
meant to fix, and 41 of 4,096 generated cases displayed one paisa less than the page's own
declared half-up rule. Its 2,000-case suite could not see it: 0 of those cases sit on a boundary.

## The standard this encodes

Money rounds on exact integers (BigInt), half-up, once, at the end. Eight pages in micro-tools
already do it: `roundFraction(numerator, denominator) = (2n * magnitude + denominator) / (2n * denominator)`.
A float nudge cannot substitute. The correction has to exceed the accumulated float error and stay
below half the display quantum, and both bounds move with magnitude, so no fixed epsilon works at
every total.

A rounding battery passes only when its midpoint count is above zero. A battery that cannot land on
the boundary can neither pass nor fail; 0 of 2,000 is a broken test, not a clean suite.

## sweep.py - credit-card style pages

    python3 sweep.py --page /path/to/page.html [--n 4000] [--seed 12345] [--json out.json]

Extracts the page's `<script>` (skips `ld+json`, unwraps the UI IIFE), drives `computeInterest`
over two families: algebraically constructed exact midpoints (solves for the balance that puts the
exact total on a half paisa, per convention) and random cases with purchases, payments, refunds and
charges. Exact reference: integer sum-of-daily-balances x APR / denominator, half-up at the paisa.

Pass: `one_paisa_low` 0, `one_paisa_high` 0, `off_by_more_than_one_paisa` 0, and
`cases_exactly_on_midpoint` > 0. Also reports `line_sum_ne_total`, the cases where the displayed
per-line figures do not add to the displayed total.

Note on conventions: ACT/365 cannot reach a midpoint at all from integer inputs (an exact half
paisa needs B x apr x d = 182.5 x odd, which no integer balance-days satisfy). The boundary exists
only under ACT/360 and monthly/30.

## survey.mjs - per-page midpoint batteries

    node survey.mjs /path/to/dir-of-fetched-html

For each page: loads its scripts headless with a DOM stub, then runs exact-midpoint batteries against
its own rounding helpers (`roundFraction`, `divRound`), its end-to-end money functions where the
model is exactly rational (`gstAdd`/`gstRemove`, `monthCharge`, `quarterGrowth`,
`monthlyInterestPaise`, `applyRate`), and its display rounding (`inr`, `toFixed`). Writes
`survey.json` next to the pages and prints one line per probe.

Fetch the set first:

    mkdir -p /tmp/mt && cd /tmp/mt
    for p in compound-interest emi-calculator ... ; do
      curl -sS -o "$p.html" "https://aeiouvcode.github.io/micro-tools/$p.html"
    done

## Trap, paid for once

A midpoint battery must use even denominators. A value of the form (odd)/2 needs an even
denominator to be written as an integer numerator over it; with an odd denominator the numerator is
not an integer, the case is not a midpoint, and the battery silently measures nothing. The first
version of this battery used an odd denominator and reported 200 of 1,400 wrong on two pages that
round correctly. The bug was in the generator, not the pages.

## Results

`results-2026-12-11.md` - the first pass across all 20 micro-tools money pages, with byte checks.
