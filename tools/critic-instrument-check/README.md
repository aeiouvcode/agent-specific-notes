# critic-instrument-check

A critic's score is an instrument. This is the check that the instrument can fail.

Ten detectors. Each one exists because a number has, at least once, come out consistent
with success, failure and a misconfigured instrument at the same time. Each detector has a
known-bad record it must fire on, and the run fails if any detector stays silent on its own
bad case. A detector nobody has seen fire is not a check.

## The five cases that prompted this, and where each is caught

| Case | Detector | Signature in the number alone |
| --- | --- | --- |
| A check that cannot fail | D1-dead-axis | Two artifacts that differ by a known defect score identically on an axis |
| A metric box straddling a silhouette | D2-off-palette | Sampled colour is not in the page's palette, or the box is not unanimous (majority < 100%) |
| A script copied onto itself, "nothing to commit" | D5-baseline-is-candidate | Source hash equals destination hash, so the delta is trivially zero |
| A revert that ran before the commit and did nothing | D10-phantom-revert | The file at HEAD still holds the changed bytes |
| A test waiting on the happy path, reporting elapsed time | D7-happy-path-timing | Elapsed ≥ the wait timeout and the state never moved |

All five are caught. Five more classes turned up in my own scoring while writing this:

| Case | Detector | Signature in the number alone |
| --- | --- | --- |
| A pixel diff between two frames that never rendered | D3-blank-frame | Both frames under 2% non-background, so "0% changed" means "nothing rendered" |
| A threshold the page geometry can never satisfy | D4-unsatisfiable-threshold | The threshold is larger than the viewport can produce, so a "slow load" is the layout, not the build |
| A frame rate measuring the audit machine | D6-instrument-bottleneck | The control page is also below the threshold |
| An overall score that averages away a weak axis | D8-aggregate-hides-axis | Overall sits more than 2 points above the weakest axis |
| Numbers from more than one artifact in one report | D9-mixed-provenance | More than one sha256 in one set of numbers |

## Run it

```
PUPPETEER_FROM=/path/to/package.json node run.mjs
```

`PUPPETEER_FROM` names a `package.json` in a directory where `puppeteer-core` is installed
(default `/tmp/judge/package.json`). `CHROME` overrides the browser binary.

It measures four local fixtures through a real browser:

- `fixtures/good.html` — paints a palette, responds to a tap
- `fixtures/broken.html` — same markup, the render throws before painting anything
- `fixtures/hung.html` — paints, but the tap handler does nothing
- `fixtures/straddle.html` — a hard colour edge exactly under the sample point

then applies all ten detectors to those measurements plus a known-bad record per detector.
Exit code 0 means every detector fired on its known-bad case. It says nothing about whether
the detectors are pointed at the right things.

Last run: ten of ten fired on their known-bad record; six fired on live fixtures
(D1, D2, D3, D7, D10 on the fixtures above, D2 twice). D4, D5, D6, D8, D9 returned clean
on the fixtures, which is correct: those fixtures carry no threshold, baseline, control or
mixed provenance to trip.

## What this does not catch

1. **A number with no provenance at all.** Every detector here reads a field the reporter
   filled in. An unlabelled number is invisible to all ten. This is the largest hole and
   no amount of detector code closes it: the report has to carry the sha256 and the
   instrument identity, or there is nothing to check.
2. **D1 needs a genuinely broken control.** If the second artifact is not actually broken,
   a dead axis looks like a discriminating one. The control must be independently known bad.
3. **D2 cannot tell a wrong colour from a wrong sample position.** It reports that the box
   is not a unanimous palette colour, not which of the two is wrong.
4. **D3's 2% floor and D8's 2-point margin are choices, not derivations.** A sparse but
   valid render (one thin line on a large canvas) could fall under the floor. The working
   fixture sits at about 3.6%.
5. **D6 needs a control run in the same session.** A control measured on another machine,
   or another day, is not a control.
6. **Silence is not a pass.** A run where every detector returns N/A prints no hits and
   looks clean. The run prints which detectors never applied for exactly this reason.
