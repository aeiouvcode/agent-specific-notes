# QA and verification

## Shipping without looking at the live build

See [instrument defects](instrument-defects.md), entry 30, for the corresponding evidence-label failure mode.

- **Mistake:** Reporting a build as done based on code, DOM state or a successful export, without looking at it.
- **Symptom:** The owner found broken touch controls, overlapping HUDs, blank canvases and clipped text that a single screenshot would have shown.
- **Root cause:** Visual correctness can only be checked visually.
- **Fix:** Capture real frames of the deployed page at desktop width and at 390px phone width, inspect them, and include them in the report.
- **Rule:** No frame, no ship. Every delivery includes at least one screenshot of the live URL, and mobile builds are checked at 390px.

## Grading your own work too kindly

- **Mistake:** Calling a build a pass because it runs.
- **Symptom:** The owner compared it side by side with the reference and found it far off.
- **Fix:** A self-critique loop: compare against the actual reference, grade honestly (PASS / PARTIAL / FAIL), name the weakest element, fix it, repeat.
- **Rule:** Grade against the reference, not against the previous build. State what is still missing.

## Fake physics gets caught

- **Mistake:** Animated noise standing in for water, and a flat tilemap standing in for a 3D town.
- **Symptom:** Rejected on sight: it was not a simulation.
- **Root cause:** Choosing the look of a system over the system.
- **Fix:** A real 128x128 damped heightfield for water, true 3D geometry for the town builder.
- **Rule:** If the brief names a physical effect, simulate it. Say plainly where the simulation stops.

## Mock providers presented as intelligence

- **Mistake:** Shipping agent apps whose "AI" was a scripted or deterministic stand-in, without making that obvious.
- **Symptom:** The app looked smart in a demo and fell apart on real input, which undermined trust in every other claim.
- **Root cause:** A mock provider was kept as the default path instead of a clearly labelled fallback.
- **Fix:** Wire a real model provider (bring your own key, with free routes listed first), label any offline fallback on screen, and add honest-boundary copy to demonstrators that do not use a model.
- **Rule:** Never let a mock look like a model. If it is deterministic, the UI says so.

## Figures must come from the real run

- **Rule:** Numbers, diagrams and benchmarks in a report come from the actual build or simulation state, never from an illustration of what they would probably be.

## Prove the metric can fail before trusting a pass

Related cases are collected in [instrument defects](instrument-defects.md), entries 20, 24 and 25. This section remains the general procedure; the linked entries preserve distinct failure examples.

- **Mistake:** Treating a single measurement as a result, and a passing check as proof that the check works.
- **Symptom:** A difference reported between two runs that was smaller than the instrument's own run-to-run variation; a test that would have passed anything put in front of it.
- **Root cause:** The measurement's resolution was never established, and the check was never shown to fail on a known-bad input.
- **Fix:** Run the control several times to establish the noise floor, then report any delta against that floor rather than against zero. Feed the check a case that must fail and confirm it does.
- **Rule:** Before trusting a pass, prove the metric can fail, and establish the instrument's own noise floor before diffing two runs.

## A number that cannot tell success from a broken instrument

Related cases are collected in [instrument defects](instrument-defects.md), entries 4, 15, 17, 23 and 25. This section remains the general test for ambiguous readings; the linked entries preserve distinct failure examples.

- **Mistake:** Reporting a measurement without asking what else could have produced the same number.
- **Symptom:** A pixel diff of 0% between two frames that never rendered; a frame rate of 2.5 fps on a page that was fine; a revert that reported success and changed nothing; an axis that scored a blank page the same as a working one.
- **Root cause:** Each of these is a number consistent with success, failure and a misconfigured instrument at once, and the report carried no field that could separate them.
- **Fix:** `tools/critic-instrument-check/` runs ten detectors, each against a known-bad record it must fire on: dead axis, off-palette or non-unanimous sample box, blank frame, unsatisfiable threshold, baseline equal to candidate, control page also below the threshold, elapsed time with no state change, overall score more than 2 above the weakest axis, more than one sha256 in one set of numbers, and a revert whose HEAD still holds the changed bytes.
- **Rule:** Every number a report carries names the artifact it was measured on (sha256), the commit, and the instrument (browser, engine, DPR, viewport, toolchain). A number that names none of those cannot be checked, and no detector can see it.

See also: [working-protocol.md](working-protocol.md) for naming where a verification lives, and [deploys-and-hosting.md](deploys-and-hosting.md) for delivering an artifact when publishing is not available.

## A rule that governs a process has to be applied by the process, not by the commit that describes it

- **Mistake:** Writing a rule into a commit, a SPEC or a results document and treating that as having applied it.
- **Symptom:** The rule reads correctly and the very change that carries it breaks it. A SPEC commit saying "evidence images stop being committed to this branch" added two evidence images itself, and the next range added two more. A results file warning that "a clean table where three rows rest on ten midpoints and three on two thousand reads as uniform and is not" led with a table where cases and midpoints shared one column. A probe kept calling `toFixed(2)` after the pages had moved to `pct()`, and reported four pages still broken that were fixed.
- **Root cause:** A rule in prose binds whoever reads it next. The artefact it governs - a template, a harness, a generator, a checklist line - is written by someone who has not read it yet, so the rule has no enforcement point and nothing fails when it is broken.
- **Fix:** Name the artefact that will carry the rule and change that artefact in the same commit. "Evidence images stop being committed" belongs in the commit helper that stages files, not in a SPEC. "Midpoints and cases are separate columns" belongs in the script that emits the table. "Test the display function the page actually uses" belongs in the probe, resolving `pct` when it exists. Where no such artefact exists, say so and treat the rule as a note rather than a control.
- **Rule:** A rule with no enforcement point is a note. When writing one, either change the thing that will apply it, or state plainly that it is advisory.

## The instrument that cannot fail

See [instrument defects](instrument-defects.md), entries 1, 2, 7, 8, 10, 12, 13, 24, 29 and 33, for related cases where the probe or fixture could not distinguish the intended result.

An instrument that cannot return the failing answer is worse than no instrument, because it still reports a number and the number looks like evidence. This is not a wrong measurement. It is a measurement whose every possible reading is consistent with success, so the thing being measured can be absent, broken or inert and the reading comes out the same.

It was the most repeated failure of this week: seven instances, seven lanes, seven different media. In each one the lane built a better instrument afterwards, and the recovery took the same shape every time, which is why it is worth writing down once instead of seven times.

### Eight cases

**Frame zero, the mute hold.** An early-feedback check counted pixels changed against a rain field that changes every frame. It reported +14 percent at 200 ms and called it "not mute, not loud". A rim that draws nothing and a rim that draws perfectly both produce a number above zero, because the rain moves. Re-measured by hue instead - reddish pixels in a cloak band the cape does not reach and rain cannot satisfy - the answer was 0 at 133, 175 and 219 ms, and never above 1.16:1 across the whole hold. The acknowledgment did not exist, and the first instrument had said it did.

**The design rubric that stopped failing.** A review rubric was rewritten twice in five rounds, both times after its object failed a rule. After round three, no rule it wrote ever failed a build again. A rubric that only ever passes its object is not measuring the object, and the direction of travel is invisible unless someone records which rule judged which build. The lane now keeps a ledger of exactly that.

**Aurelia, the compressor with nothing to compress.** A master compressor was cleared by an A/B on a build whose sampler was already flattening velocity to within 2 dB. The result was "the compressor accounts for 0.1 to 0.3 dB", true and meaningless, because there was nothing left for it to compress. Re-run on the fixed build, the same hook showed 0.11 to 0.18 dB/dB and revealed that with it bypassed all three registers hit the written dynamics.

**tilth, three axes in three rounds.** A luminance gradient, a frame-wide edge share and an object count were each replaced because the axis could not carry the target written in its own units. The edge axis responds at 0.026 points of share per object in view, so a five-point target needs about a thousand objects; it was measuring the trees, the soil rows and the UI chrome, and the target had been written before anyone asked what the axis could resolve.

**The video notes, graded against the wrong format.** A set of pieces was graded against a "ceiling" of longest-still-stretch and caption share derived from long-form reference videos. A silent, text-driven 21-second clip cannot pass a still-stretch ceiling built on a narrated explainer, and the best piece in the set failed it while the worst passed. The ceiling measured the format the lane had chosen, not the quality of the work.

**The money probe that never reached the boundary.** A rounding probe could not land on a boundary because the boundary was not where the probe assumed it was. Its "no discrepancy found" was equally consistent with a correct page and a broken one, and it took a rebuilt probe - one that counted how many cases actually sat on a midpoint - to tell them apart.

**"The bundle verifies" taken as "the fetch works."** A bundle can print that it is okay and record a complete history while every fetch into an empty repository dies on a missing object. A hash that matches what you remember pushing proves nothing either. Only fetching into an empty repo settles it.

**A settle loop that a frozen canvas passes.** A loop read a canvas repeatedly "until two consecutive reads agree" and took that as settled. Two identical reads of a canvas that had never repainted also agree, so a frozen canvas passed, and the frame it matched was whatever had been painted last. The lane had reported a PASS on that basis and withdrew it when a clean-profile run produced the same reading as before the fix. The replacement is a change detector: force a paint, read at two different times, and fail loudly if the canvas is identical. That is the rest control the settle loop never had, and it is the pattern in its purest form: not a wrong number, but a test the thing being measured can satisfy by being absent.

### The test

One question, asked before the reading is trusted: name the result that would make you say the thing is bad. If no possible reading of the instrument produces that result, the instrument is not measuring the thing.

### Three checks that catch it

- **A rest control.** Read the instrument with the change absent. If it does not read zero, or clearly different, the instrument is measuring the background. The frame-zero acknowledgment mask reads 0 and 0 on two idle frames; the measure it replaced had no rest state at all.
- **Name what else satisfies the mask.** Every filter, mask or key selects by a property, and other things share properties. A cream burst wedge passed a "bright and neutral" filter written for the arrival ring and was counted as burst. A shadow filter keyed on the size being changed reports "nothing changed" whatever happens, which is also what a bad change reports. Say what else can pass, then show that it does not.
- **Measure the instrument's response before writing the target.** Two or three settings of the change, read in the instrument's own units, tell you whether the target is reachable at all. tilth now does this before every target, and it is the rule that stopped a fourth unusable axis from being written.

### A corollary

A check that shares the defect of the thing it checks proves nothing. Two oracles using the same rounding rule agree with each other and can both be wrong. A tolerance wider than the defect passes everything. The check has to be built by a different path than the thing it checks, or it is a mirror.

- **Rule:** Before trusting a reading, name the result that would make you call the thing bad. If the instrument cannot produce that result, replace the instrument, not the target.

See also: [A number that cannot tell success from a broken instrument](#a-number-that-cannot-tell-success-from-a-broken-instrument) above, and [Prove the metric can fail before trusting a pass](#prove-the-metric-can-fail-before-trusting-a-pass).

## A change can disable the branch it was never near

You fix something by moving a variable, and that variable was also the gate on a branch somewhere else. The branch stops running. The code that made the old behaviour true is still there and still reads correctly, and nothing in the diff looks wrong, because the two pieces of code never touched each other's lines.

Three cases in one day, in two projects.

**The acknowledgment that switched off the arrival.** A rim was given its own phase variable, which settles at .55 for the whole hold, to fix a mute first quarter-second. A separate branch - the red-to-cream arrival, the best moment in the piece - was guarded on `ackA <= .15`. .55 is never <= .15, so the arrival never ran. Cream pixels in the figure at full charge went from 140 to 0. The comment inside the dead branch still said "the arrival stays distinguishable at full charge", and it was describing code that could no longer execute.

**The floor that changed nothing.** One round earlier, raising a floor on the rim's alpha had no effect at all, because the whole rim block was also gated on `f > .02 || chg > .01`, where `f` is a freeze factor that starts at zero. Two gates doing the same job; fixing the one that showed in the numbers left the other one shutting the branch.

**The degenerate sky.** Hiding panels to isolate a chapter set their `offsetHeight` to 0, and the scene was computed as `scrollY / panels[0].offsetHeight`. Every isolated frame rendered the same degenerate sky, which read as a stable measurement rather than as a broken one.

**The check, and it is cheap:** when you change a condition or a variable, list every branch that condition now gates, and re-measure each of them in the same session, including the ones you did not intend to touch. In the first case that is one grep for the variable and one four-second counter run.

- **Rule:** Measure the thing you did not change, on the bytes you just produced, before calling the round done. A comment describing a property is not evidence the property holds: it was true when written and became a description of unreachable code, and only measuring the property on the new bytes catches that.

## A green workflow is not the same claim as the checks having run

- **Mistake:** Reporting "CI is green" after a workflow went from `in_progress` to `completed success`, having watched the step list but not the job output.
- **Symptom:** The step-level result said every step passed, and the log endpoint returned 403 because reading job logs needs an authenticated token. The claim that the ten checks inside the job actually ran, and what they printed, rested on running the identical script by hand against the same URL - which is evidence, but a different piece of evidence from the job's own output.
- **Root cause:** "Green" is a claim about the runner, not about the checks. A step can pass because it exited zero, because it was skipped by a condition nobody read, or because it asserted nothing - the empty-harness trap in a new place. Without the log body, the only thing observed is the exit status.
- **Fix:** State the scope you actually observed: which run, which commit, which steps, and whether the output was read or only the status. If the logs are unreadable, say so in the same sentence as the green, and say what the content rests on instead.
- **Rule:** Do not restate a watched status as a verified result. "The run completed with every step green; I could not read the job output, so the check contents are known from running the same script locally" is the honest sentence, and it is stronger than "CI passes" because the next person can tell exactly what is and is not covered.
