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

## domcheck.mjs - the rendered page

    node domcheck.mjs <page path or URL> '{"apr":36,"statement":"2026-11-02","rows":[{"date":"2026-11-01","amount":1000,"kind":"purchase"}]}'

Renders a case in Chrome headless at 390x844 and reads back the headline, the lines table and the
readings table. Needs `puppeteer-core` resolvable from the working directory (it is at /tmp/judge
on the audit box) and `/usr/bin/google-chrome`.

Use it whenever a number on screen is the claim. A function's return value is not what a reader
sees, and a row that only renders when it is non-zero cannot be seen in the function's output at
all. On 2026-12-11 this caught a rendered Rs 1.27 where half-up is 1.28, which no one can wave away
as an internal representation detail.

## Why a family and not a case

Four times on 2026-12-11 a single hand-picked case agreed with the artifact while a constructed
family disagreed. The sharpest one: 2,135 for one day at 36% is exactly 2.135, but the computed
float is 2.1350000000000002, so it lands above the midpoint and rounds up correctly. A hand-built
case was right, the page was wrong, and stopping at that case would have reported a defective page
clean. Build the family; treat one case as a smoke test, never as evidence.

## Name the configuration the probe exercised

A probe that tests a precision the page does not use measures a page that does not exist. This
happened here: a `toFixed(1)` battery was run against a page that displays `toFixed(2)`. Every
measurement should name the configuration it exercised, and that name should be checked against the
configuration the artifact actually ships with, not against the one the probe's author assumed.

## A finding about scope is a finding

Getting the defect right and its scope wrong is still a wrong report. Twice on 2026-12-11 the same
lane had the defect right and the boundary of it wrong: a `toFixed(1)` probe aimed at a page that
displays `toFixed(2)`, and a claim that ACT/365 could not reach a half-paisa boundary, which is true
only for whole-rupee balances - with paise, 273.75 at 18% for one day is exactly 13.5 paise, and above roughly Rs 4,800 of balance
the old float path rounded ACT/365 midpoints down too. Both
were caught by building a case, not by re-reading the conclusion. When a report says "this cannot
happen", that sentence needs the same constructed family behind it as the claim that it does.

## When the reference and the artifact disagree, suspect the reference first

An exact-integer implementation cannot round a correctly modelled midpoint the wrong way. If it
does, the model of the case is wrong, not the engine. This happened here: a first attempt at
multi-accrual ACT/365 cases put the second purchase at the wrong date, so the balance-days were not
the ones the expectation was computed from. Both the old float engine and the new exact engine
disagreed with the expectation, which is the tell - two independent implementations agreeing against
your arithmetic means your arithmetic is the outlier. Corrected construction: 30 cases, 0 wrong on
both builds.

## A defect that only exists above a magnitude

A correctly built family over the wrong range looks exactly like a clean result. The credit-card
page's ACT/365 boundary is real only above roughly Rs 4,800 of balance: at Rs 0.91 to Rs 456 the
float lands on or above the midpoint every time, and the defect does not exist. Four probes missed
it for that reason, none of them badly built. The tell is the smallest failing case - Rs 4,836.25
here - and the fact that nothing below the threshold fails at all.

Practical rule: when a family comes back clean, say what range of magnitudes it covered and pick
the next sample at the top of the plausible range, not in the middle of the convenient one. Money
pages get large balances; a generator that only draws small ones is testing a page nobody uses.

## Trap, paid for once

A midpoint battery must use even denominators. A value of the form (odd)/2 needs an even
denominator to be written as an integer numerator over it; with an odd denominator the numerator is
not an integer, the case is not a midpoint, and the battery silently measures nothing. The first
version of this battery used an odd denominator and reported 200 of 1,400 wrong on two pages that
round correctly. The bug was in the generator, not the pages.

## Results

`results-2026-12-11.md` - the 21 micro-tools money pages as they stand at 12:48 IST, one row per
page and probe with its exact-midpoint count, the four defects and what each fix was, the ACT/365
corrected scope, and a chronology of the first pass and the intermediate states. Current state
first: a results file that opens with a stale table gets quoted stale.
