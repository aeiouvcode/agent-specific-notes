> **Read this first.**
>
> Standing copy, main branch:
> https://raw.githubusercontent.com/aeiouvcode/agent-specific-notes/main/notes/instrument-defects.md
>
> That URL can serve a version several minutes old, and a page-rendered view can serve an older one still.
>
> Exact version, for when the specific entries matter:
> https://raw.githubusercontent.com/aeiouvcode/agent-specific-notes/<commit>/notes/instrument-defects.md
>
> This file: 88 entries, 88 Rule lines, 28 standing rules, 648 lines.
>
> If what you are reading does not show the entry count stated here, fetch the pinned URL before
> concluding an entry does not exist.

> **If you read only eight, read these, in this order.** 85 (the eye can invent a difference that is not there), 86 (attributing to the most recent change what an earlier one did).
>
> Those two govern how the reader reads, and every entry below is read by that reader: a lane that trusts its eye, or its memory of what changed most recently, will misattribute what it sees.
>
> Then 81 (whose inclusion criterion is computed from the quantity it measures), 59 (samples somewhere the property is not), 24 (a probe that produces nothing), 20 (can pass with zero suites), 17 (a claim about the tree is not a claim about the URL), 60 (accept the wrong encoding).
>
> Those six have cost the most to learn, and each one is a check that passes while the thing it measures is broken.

# The instrument is the defect

A catalogue of checks, gates and harnesses that reported something true about themselves and false about the artifact. Every entry came from real work. Read it before writing a gate, and read it again when a number will not reproduce.

The tell, in every case, was one of these:
- a number that will not reproduce on a second run
- a control that should be clean and is not
- a check that removes a symptom by throwing
- a parameter that silently becomes a different parameter
- a measurement whose UNIT is not the thing a person feels

## 1. A metric whose unit was wrong

A visual check counted affected frames and reported a small percentage. Review of the sequence showed that the visible interruption lasted across many consecutive frames. The frame count and the duration were both accurate, but only the duration described what a viewer experiences.

**Rule:** ask what the unit of the human experience is, then measure that unit.

## 2. A metric that counted the wrong thing

An overlap detector counted two translucent objects as merged whenever their silhouettes crossed. Ordinary crossings of fins and tails created false positives, so the reported rates did not describe actual merges.

**Rule:** before trusting a detector, look at the frames it fired on. If the picture looks correct, the detector is wrong.

## 3. A premise taken on trust

A review was scored against an implementation claim supplied in a summary. A quick source check showed the claim was false, so the grading premise had never been established.

**Rule:** any premise from a human or a summary is unverified until something cheap falsifies it. If the falsification is cheap, take it, and take it before grading.

## 4. An absence produced by an exception

A missing interface element was attributed to a visual change. The update had actually thrown an exception before drawing the element, making failure look like a successful removal.

**Rule:** any claim of the form "X no longer appears" needs the console or the code path. A picture cannot distinguish success from a crash.

## 5. A flag that parsed to nothing

A test flag was parsed with an off-by-one error. The supposed reference image was produced without the flag, so it did not represent the intended test condition.

**Rule:** every flag must be proved to change the output. Not read in the source - proved by a differing artifact hash.

## 6. A flag applied to the wrong branch

Several test flags were nested beneath an unrelated condition. They silently did nothing unless that other flag was also enabled, leaving multiple reference captures contaminated.

**Rule:** enumerate flags from the source, not from a hand-written list, and assert each one changes the rendered hash. A table somebody has to remember to re-run is not a check.

## 7. A cache check that passed for the wrong reason

An offline test ran in a profile where a service worker was already installed. It passed for returning visits without testing the first-visit experience it was meant to cover.

**Rule:** name the population the check is supposed to be true over, then prove the test ran on that population and not on a convenient subset.

## 8. A timeout that reported slowness for a refusal

A performance check waited for a success receipt after an operation had been correctly refused. It reached its timeout and called the operation slow, confusing a valid refusal with a silent delay.

**Rule:** a wait loop must distinguish no-receipt-because-refused from no-receipt-because-slow. Surface the error. Reserve the timeout for the genuinely silent case, and say so in its message.

## 9. A parameter that silently became a different parameter

A sweep varied the parameter believed to control a visual measurement, but the measurement moved in the opposite direction. A second, independent test showed that a different property was the actual control.

**Rule:** before telling anyone which parameter controls a number, prove it moves that number. Two candidate parameters need two runs, not one run and a guess.

## 10. A harness that manufactured the artifact it measured

A capture repeatedly sampled an initial screen because the test state re-armed its opening overlay. The captured screen was produced by the harness state, not by a state reached during normal use.

**Rule:** ask of any capture: what state was the build in when this was taken, and is that state reachable in play?

## 11. Dead variables presented as stakes

Several values were displayed as if they affected outcomes, but no decision logic ever read them. The interface suggested consequences that the underlying model could not produce.

**Rule:** the branch test. A variable is real when a later branch reads it. If the only observable is a panel value or a sentence, it is decoration however large the number moved.

## 12. A control that was never run against the live path

A comparison used one processing path for one result and a different path for the other. Differences attributed to the objects being compared were actually differences between configurations.

**Rule:** when comparing two things, prove both numbers came off the same path. A comparison across two configurations measures the configurations, not the things.

## 13. A grep of served HTML cannot see a string the page composes at runtime

A search of static markup found no expected button label, so the feature was thought absent. The browser built that label from runtime data; the source text could not contain the final wording.

**Rule:** to verify shipped behaviour, check the string the code would produce, or run the page. Grepping source for a rendered value proves nothing in either direction.

## 14. Reading the source finds candidates; only a contradicting input finds defects

A static review listed possible defects but could not establish which calculators behaved incorrectly. Feeding each eligible page a deliberately inconsistent input revealed a real total mismatch and confirmed other pages handled it correctly.

**Rule:** hand the artifact an input that is wrong and see whether it says so. A page never fed a contradiction has never been tested for the thing it exists to catch.

## 15. A successful export can ship a broken script

An exporter returned success and produced a full-size package although the application script did not parse. The resulting application opened to a blank screen; packaging success had been mistaken for a valid runtime.

**Rule:** in Godot, read the console after every export and before trusting any frame from it. Exit 0 means the packer worked, not that the game runs.

## 16. A gauge that shows a fill from zero cannot say "in range"

A bar filled from zero had a marked safe band, but healthy values still looked like partially empty progress. The bar shape communicated magnitude from zero rather than position within a range.

**Rule:** when the meaning of a readout is "is this inside a range", draw a position inside a visibly marked region, not a fill from zero. Test it by showing two values at 1x to someone who has not read the design note and asking which is the problem.

## 17. A claim about the tree is not a claim about the URL

A test count was reported as covering the shipped page, but the page-specific test was outside the counted suite and failed when run against the served bytes. The source and deployment matched; the claim did not cover the thing people loaded.

**Rule:** the number you report has to cover the thing a person loads. Run the page's own tests against the served bytes, and if a test is not in the count, say "N of N plus a separate test with M known failures".

## 18. A survey whose pairing is derived from names measures its own naming scheme

A search for matching primary and backup projects reported many missing pairs. Several pairs used different names, so the apparent absences were produced by the lookup method.

**Rule:** build the pair map from each repository's own remote or from the project list, never from a name you derived. Before reporting a class of absence, check that the class is not an artifact of your lookup.

## 19. One number that lumps three situations hides the only one that matters

A single count grouped harmless lag, divergence, and entirely unrelated histories together. Separating the categories exposed the small group with substantial unique material at risk.

**Rule:** when a count is the headline, split it before reporting it. The first version of a number is usually a bucket, and the bucket is where the finding hides.

## 20. A test runner that can pass with zero suites has never failed

A runner reported success even though it could omit whole test suites. Adding an expected suite count and separate exit-code checks made an incomplete run fail.

A rider that inverts the failure mode: a harness can print a `code changed` column where the null control must read NO and every real mutant must read yes, so a mutant that fails to change the code is a harness error rather than a pass. Before, a vacuous mutant looked like a passing test; now it looks like a broken harness, which is what it is. Wherever a harness can silently do nothing, make doing nothing a visible failure rather than a silent success.

**Rule:** a test runner needs a count it expects and a way to fail when fewer than that ran. Otherwise "all passing" and "nothing ran" are the same report.

## 21. A stale assertion and a wrong page look identical from the outside

Several tests failed because they expected wording intentionally removed from a correct page. The red results fit both a broken page and outdated assertions, so the change history had to be checked before either side was altered.

**Rule:** when a test and an artifact disagree, decide which one changed last and why before fixing either. Fixing the page to satisfy a stale test is how a good decision gets quietly reverted.

## 22. Animation on wall-clock time makes every frame comparison non-deterministic

A capture seeded the simulation and fixed its clock, but a separate interface animation still followed wall time. Repeated captures of the same test therefore differed, including a control expected to remain stable.

**Rule:** a deterministic capture needs every animation source pinned, not just the simulation. And when a control that should be stable is not, the control is the first suspect.

## 23. A correctness check that only costs retries is invisible to a correctness test

A frame-availability check used the wrong boundary comparison, rejected already-correct results, and retried repeatedly before returning the correct output. All output checks passed while the added cost remained hidden in retry counts.

**Rule:** a retry counter is a first-class measurement, reported beside the result. Any loop that retries can hide an inverted comparison behind a green test.

## 24. A probe that produces nothing is a did-not-run, not a zero

A diagnostic emitted buffered output that disappeared when the process exited, producing no records across repeated runs. Separately, a code search returned no matches despite a known-positive example. A repository API's contents endpoint also returned an empty content field for a large file, which read as a missing file; the blob endpoint returned the bytes.

A rider on reproducibility: the question is not "were there images in the tree" but "could the grader re-derive the verdict". A harness that regenerates its frame answers yes with zero images committed; a tree full of screenshots the lane chose to include answers nothing, because there is no way to know they are the frames the verdict was computed on.

**Rule:** before reporting a zero, prove the probe can return a non-zero. A logger that emits nothing has not measured zero, and a search that fails for a known positive cannot report a negative.

## 25. A harness that fails cannot report failure if its exit code is overwritten

An internal failure exit was followed by a normal exit at shutdown. The harness therefore returned success on failed tests until its exit paths and explicit final result were corrected.

**Rule:** one exit path, and the last line of any harness prints an explicit PASS/FAIL that matches its exit code. Verify a gate can fail by making it fail on purpose before trusting a green run.

## 26. Contrast is measurable, and a band that measures 1.06:1 is not a band

A marked region blended into its background and read as leftover track. Measuring contrast against the actual surrounding surfaces showed why the region was not visually distinct.

**Rule:** when a graphic element "isn't reading", measure its contrast ratio against what it sits on. Under about 1.5:1 the eye has nothing to see, and no amount of redrawing fixes it.

## 27. A contrast table where every ratio has a different unnamed reference

Several contrast values were reported without naming their comparison surfaces. Each ratio was individually correct, but readers could not tell which background or adjacent feature it described.

A rider on preprocessed statistics: a value that depends on a preprocessing step the reader will not know about is a number that will be misread - someone will compare a band-passed 0.0114 against their own plain standard deviation of 0.11 and conclude the field is uniform. A gate's own output has to say that its measure is band-passed and therefore not comparable to a plain standard deviation. And the same holds for a sample: a statistic computed over a filtered set must say what the filter was, because "p1 = 3.13" reads as a floor and can be a ceiling on the floor.

**Rule:** a ratio names both sides or it is not a measurement. "Band vs page: 1.53" is checkable; "band: 1.70" invites the reader to assume the wrong denominator.

## 28. A verification string taken from the commit rather than the artifact

A deployment check searched for text copied from a commit message, not from the rendered page. It repeatedly found nothing even though the new behavior was live.

**Rule:** a deploy check must grep for a string the page actually renders, and that string must be taken from rendered output, never from the commit that produced it. When two instruments disagree, the one closer to the artifact wins - the browser showed the new behaviour and the grep was wrong.

## 29. A fixture that invents an input manufactures a defect that looks real

A synthetic test used an identifier that could not exist in the actual source library. The loader correctly rejected it, and the resulting error was incorrectly attributed to a real user-facing item.

**Rule:** this is the mirror of "fixtures must disagree". A fixture that cannot distinguish its inputs is broken; a fixture whose inputs are impossible can manufacture a defect that looks real. Both are the fixture lying about the product. Before reporting a failure seen only under a fixture, ask whether the fixture's input could exist.

## 30. A frame labelled as evidence for a claim it does not support

Images were attached as evidence for two separate claims, but each image showed an earlier or unrelated state. The pictures were genuine; they did not prove the statements beside them. A third: a frame labelled as showing the subject inside the wood showed it standing in a clearing on the far side.

**Rule:** every attached image carries a claim in the message it arrives with. Check that the picture shows the claim before forwarding it. A stale frame is not a lie, but it is evidence for the wrong build, and it will be read as evidence for this one.

## 31. Relief evaluated at an EVENT rather than on a CONDITION

A scheduling adjustment was evaluated only after an unrelated event. A later disruption changed the relevant state, but no new evaluation occurred, while a different case happened to qualify at the sampled moment.

**Rule:** a state condition sampled at an unrelated event reads the state at an arbitrary moment. Evaluate the condition where it becomes true, not where it is convenient to check. Event-driven sampling of a continuous condition is the same class as measuring at the wrong instant.

## 32. A list recomputed instead of frozen

An interface offered a set of choices, then recomputed the set when the user selected one. A choice that had changed in between silently did nothing, making the earlier offer unreliable.

**Rule:** freeze anything the user or player is choosing from at the moment it is presented. An option that can evaporate between presentation and resolution is worse than no option, because it looks like relief.

## 33. A single-heading probe of a heading-dependent quantity

A directional detector was sampled only at the current viewing angle and returned zero. Sweeping direction revealed many valid hits; the original zero was caused by orientation, not absence.

**Rule:** if a quantity depends on an orientation, an instant or a phase, one sample of it is not a measurement of it. Prove the probe can return a non-zero before reporting a zero, and sweep the dependency as the independent variable.

## 34. A carrier whose effect does not scale with its strength

Several strengths of a visual treatment produced almost the same measured result. The treatment was changing an internal detail rather than the boundary that carries the visible cue.

**Rule:** sweep the strength. If the measured effect does not scale, the carrier is addressing something other than the cue, and more of it will not help.

## 35. A number written without the sentence that defines it

A measurement survived after the sentence defining what it measured was lost. Searches of available history could not recover the meaning, so the number could no longer guide work.

**Rule:** a number is written down in the same line as the sentence that defines it, because the number is the part that outlives the meaning. An item whose definition is lost is not a unit of work.

## 36. A statistic whose sample contains the subject

A frame-wide statistic intended to describe the background included the foreground subject and shifted in the wrong direction. Similar contamination occurred when overhangs or dark marks entered a sample intended to describe another surface. A frame-share metric used as "is the subject under cover" peaked twice, once approaching the stand and once after crossing it, because the stand behind and a second stand ahead were both in frame; measuring only the rows directly above the subject left one peak.

**Rule:** a statistic taken over a frame that contains the subject cannot distinguish the subject from the background. Take the effects-off capture, and if the subject is still in frame, hide it too. A map is a better instrument than a band because it says WHERE - but it still cannot say WHICH OBJECT is there.

## 37. A product that is structurally undiagnosable by policy

A failure repeatedly produced no useful diagnosis because a privacy rule discarded raw errors and forbade the only available log path. A bounded, opt-in diagnostic path and a guard test were needed to preserve both privacy and debuggability.

**Rule:** a rule that forbids logging must ship with a diagnostics path that is off by default, bounded, local, scrubbed and gated behind a flag - and with a test asserting the path stays shut without the flag. Safety rules that remove observability need an escape hatch that is itself guarded, or they turn every failure into a mystery.

## 38. An aggregate contaminated by an object the term does not own

A local visual treatment improved its own target while worsening a whole-image score. The aggregate included other objects that were not part of the treatment, so it could not fairly judge the local change.

**Rule:** when a term's own measurement improves and its aggregate worsens, suspect the aggregate's other contributors before reverting the term. Re-measure the aggregate with the other contributors removed; a term judged only by a contaminated aggregate will be reverted for being right.

---

# Third pass, night of 2026-12-12

Fifty-four more, all from one night of re-verification. The first two passes named the shapes of a broken instrument. This pass is mostly about scope: a measurement that was right about a smaller set than the claim it was turned into.
## 39. A filter applied to one input of a compound expression

A composite term was filtered at one input while the other input kept the unfiltered value. Removing the filter from the direction moved the measured result from 20.6 to 16.6; removing it from the weight as well took it to 2.1. One of the two inputs had been carrying the defect for both.

**Rule:** when a metric is a product of inputs, grep the diff for every input of that metric before claiming a change cannot affect it. A filter on one factor of a compound expression is a partial fix that reports partial progress.

## 40. A probe whose result does not vary with its parameter

A range change was measured as making no difference: 61 to 61. That is not "the range does not matter", it is "this probe is not connected to the range". A probe that returns the same number for two different inputs is a did-not-run wearing a result's clothes.

**Rule:** before reporting that a parameter has no effect, prove the probe moves when the parameter does. A non-zero that never changes is as empty as a zero.

## 41. A recovery move that relocates the stuck state upward

A move was recorded and trusted for sixty-odd cycles as the recovery from a stuck-on-wall state. Measured, it climbs to the wall's 18 m height cap and leaves the subject stuck at the top. It did not recover anything; it moved the failure somewhere higher. The label was believed instead of the behaviour.

**Rule:** a recovery path is judged by the state it leaves behind, not by what it is called. Measure the end state of the recovery, not the fact that it ran.

## 42. A still is the pessimistic view of an edge, and motion the generous view of the same edge

An edge that read as a wall in every still read as an opening in motion, because a large mass passing overhead sells "entering" on its own. Motion then flattered a change that turned out to be worth 0.9 to 2.7 percentage points. Both views are biased, in opposite directions.

**Rule:** test an edge in both stills and motion, and believe the disagreement rather than either reading. A verdict from one medium is a verdict about that medium.

## 43. A lane that believes it has a backup and has none

One project had never had a remote at all and had been reporting itself mirrored. Another had exactly one remote and it was the wrong repository. Neither had ever run `git remote -v`.

**Rule:** before a lane reports a push, show `git remote -v`. A backup you believe in and do not have is worse than no backup, because nobody looks.

## 44. A bar the instrument cannot reach is a check that cannot fail, inverted

If a threshold sits above what the measurement can ever produce, the check fails forever and stops carrying information. If it sits below, it passes forever. Both are the same defect as a check that cannot fail.

**Rule:** state the reachable range of a measurement beside every threshold and prove the threshold falls inside it. A threshold outside that range is a constant, whichever way it reads.

## 45. A ceiling is a property of the mark type, not a constant of the instrument

When a measurement tops out, the first question is whether the ceiling belongs to the thing measured or to the tool. Confusing the two retires a working instrument or trusts a broken one.

**Rule:** find out which of the two topped out before either retiring the tool or trusting the reading. A ceiling measured on one mark type says nothing about the instrument.

## 46. A statistic that ranks the right answer lowest when its threshold sits where the distribution's shape changes

A score placed across a bimodal boundary inverts the ranking it was built to produce. The same score, cut elsewhere on the same distribution, ranked correctly.

**Rule:** plot the distribution before choosing a threshold. A cut placed where the shape changes ranks backwards, and every decision downstream inherits the inversion.

## 47. A parameter that defaults to off, so every measurement was taken in the state the control was supposed to change

A control that set a fine-detail parameter to zero measured no change, and was correctly called a control that tested nothing. The reason was that the parameter already defaulted to zero: the detail had never been in any render the lane had taken, across its whole history. So the control proved nothing, and every figure the lane had ever reported was a detail-absent number, including its comparison against the reference image. The discarded arm was the small part of the finding.

**Rule:** before registering a control that turns something off, confirm it was ever on. When a parameter is found to have been inert for a whole history, state the scope of every prior measurement that used it - they are numbers about a different configuration.

## 48. A claim about what a user sees, made from the code path

The code said one thing, the rendered page said another, and the report described the code. Both strings were on screen at the same time.

**Rule:** what a person sees is a claim about the output, never about the branch. Read the rendered result before reporting what is on screen.

## 49. A claim remembered from one lane applied to another without checking it could be made

A conclusion established in one project was carried into a different project's re-run decision as though it were a property of the codebase. It was not, and it invalidated a re-run instruction.

**Rule:** before reusing a conclusion, check it was reachable in the place it is being reused. A conclusion travels with its conditions, not with whoever is carrying it.

## 50. A builder's verdict on its own artifact is not a verdict

A lane reported that its crossing read as intended, about the crossing it had just built and measured. The measurement was sound and the verdict was still not the builder's to give: it was the reviewer's, and the reviewer reached the opposite conclusion about causation from the same frames.

**Rule:** separate measurement from verdict. A builder can report what it measured; whether the artifact does what it claims belongs to someone who did not build it.

## 51. Test arms that differ in more than the input under test

A five-arm comparison measured what one input does in a particular state. The arms that set that input also set a second input to 1; the idle control set it to 0. So the effect attributed to the input under test was the second input's push, and the input under test was never isolated.

**Rule:** before attributing an effect to an input, diff the arms against each other and confirm the input under test is the only field that differs. An arm is a control only if it differs in exactly one thing.

## 52. A column whose name is not what it counts

Three columns in one table counted three different things from their names. One counted the first frame whose state differed from the start state, which every arm produced as a one-frame flicker at 0.00 s. Another scanned the whole run's event log rather than the test window. A third arm's height gain was the policy's own forward push.

**Rule:** for every column, state in one sentence what is counted and over what window, and check that the code filling it does that. A column name is a claim.

## 53. Blaming the method for a design fault

A snapshot-replay technique was suspected of manufacturing a result. Re-simulating from the true start pose reproduced every arm exactly, which cleared the method and convicted the arm design. "The snapshot lied" was wrong; "the snapshot was fine and we asked it the wrong question" is the one that says where to look next.

**Rule:** when a method is suspected, reproduce its result by an independent path before retiring it. A method that reproduces is not the defect, however suspicious it looked.

## 54. A metric that improves while the outcome does not move

Holding one input cut a wall traversal from 50.7 s to 5.4 s and raised distance travelled from 182.8 m to 312.2 m, while route progress moved 1.6 m the wrong way. Two metrics improved dramatically and the outcome went backwards.

**Rule:** a proxy that improves is not evidence until it is shown to move the outcome. Report the outcome beside the proxy, in the same sentence, every time. The later entry on an outcome metric no intervention on the mechanism can move is the sharper version of this: there the outcome number itself could not respond, so no amount of proxy work could ever have settled it.

## 55. A metric anchored at an extreme detects the extreme and cannot see improvement above it

Contrast of each surface kind's detail against its own ground was measured as the ratio of the 70th to the 5th percentile luminance inside a tile. Two surfaces measured below the legibility line, so the treatment that fixed the weakest one was applied to them - and the number did not move at all, twice, including after darkening the marks. The reason: those sprites already contained pixels darker than any mark drawn on top, so the 5th percentile was set by the sprite and nothing added above it could move the ratio. The metric measured whether dark detail EXISTS, not whether it is legible, and on a surface that already had it the number was blind.

The changes were reverted rather than shipped on an unmeasured claim, so this one is also a negative result reported honestly. The replacement instrument is a distribution statistic - the spread of luminance inside the tile, or the fraction of pixels far from the tile's modal colour - because that looks at the distribution of detail rather than at its extreme. See the next entry for the trap in that replacement.

**Rule:** a metric anchored at an extreme is a detector for that extreme, not a measure of the quality it stands in for. When adding the very thing the metric is supposed to reward fails to move it, the metric is measuring something else - and the honest response is to say the question is unmeasured, not to record a pass.

## 56. A replacement metric that inherits the contaminant of the one it replaces

After a percentile-anchored contrast metric was found blind on surfaces whose sprites already carried the darkest pixels, the proposed replacement was a distribution statistic: the fraction of pixels far from the tile's modal colour. That measure would have been dominated by exactly the same dark sprite pixels that saturated the original, and would have saturated identically on the same two surfaces. The correction was that the measure has to be about the ground between the objects, not the objects.

**Rule:** when a metric is replaced because a contaminant saturated it, name the contaminant explicitly and check the replacement excludes it by construction. A replacement that reads the same pixels will fail in the same place, and it will look like a new instrument while being the old one with a different name.

## 57. An obstruction in a capture has to be attributed to one side or the other by measurement, and the expensive failure is attributing it confidently to the wrong one

A notification toast sat across the top of every captured frame and would not clear. Two reviewers, reading only the frames, concluded it was a product defect - a toast system whose source refills faster than it can be drained - and it was filed as a bug on that basis. Measuring the artifact settled it the other way: the toast lives about 2.9 seconds and then dismisses itself permanently, the captures were taken 1.8 seconds in, and the two clearing attempts failed because the queue was module-scoped so the eval threw a ReferenceError the harness swallowed, while the already-appended node carried its own removal timer that clearing the container did not cancel. The obstruction was the harness, twice: sampling inside the artifact's natural lifetime, and a clearing step that silently did nothing. The correction came from the party closest to the artifact, not from the party with the strongest opinion.

**Rule:** an obstruction seen in a capture is evidence about the capture until someone measures the artifact. Attribute it by measurement, not by inference from the frames, and note that both directions are costly: blaming the product invents a bug and spends a unit, blaming the harness hides a real one. And a harness step that fails inside a try/catch reports success while doing nothing - any cleanup or setup step whose failure is swallowed is a step that may never have run.

## 58. A gate whose clauses can all pass on a frame with the subject removed

A three-clause gate was built to certify that a render contained elongated crests: elongation at or above a floor, a component count inside a range, and an axis within a tolerance. A ceiling sweep then found the highest elongation in the whole parameter space came from a frame with almost no contrast - mid-band luminance standard deviation 0.0226 against the reference's 0.0599 - which was a smooth gradient with faint mottling and no crests at all. Thresholding a flat field at the 80th percentile leaves a few long low-contrast streaks, so elongation rises exactly as the water disappears, and the count guard did not catch it because a flat field still holds plenty of components inside the range. All three clauses passed on a frame with no sea in it, and it was a real rendered frame rather than a hypothetical. The fix was a fourth clause the other three did not imply - a structure clause requiring the mid-band luminance standard deviation to sit in a band around the reference's own - which turns the gate into an intersection that describes a sea rather than a union that describes a shape.

**Rule:** for any gate of several clauses, construct the frame that satisfies each clause while removing the subject, and check the gate rejects it. If every clause is a shape statistic, the gate describes shapes and not the thing. This is the other end of the same failure as a threshold the instrument cannot reach: one gate that cannot fail, one floor that cannot pass.

## 59. The measurement samples somewhere the property is not

Five instances in one night, one root cause: a statistic that is arithmetically correct and answers about a place, a channel, a scale or a footprint where the property does not live. Each looked, before the question was asked, like a metric that was merely weak.

- A boundary between two terrain kinds carried its distinction entirely in hue. A luminance-ratio metric read 1.46, and the step across the boundary was 1.3 of 255 against an in-column contrast of 41 to 48: 3 per cent of the local noise. The boundary was a 12.6 degree hue shift at equal brightness, with mark density identical at 2.1 per cent on both sides. The metric read zero by construction, and repairing it would not have helped: the defect was in a channel it does not sample.
- The same boundary was then scored by the mean luminance and hue of a 16-row column. The fix under test added one small mark per tile at a low blend; three one-pixel marks cannot move a column mean, and the measurement was byte-identical before and after. The channel existed and the instrument could not see it at any strength.
- A gate scored the boundary at one column's hue step, then at one tile's luminance step, then at the per-tile drop of a graded ramp - and the last of those necessarily falls as the same total contrast is spread over more tiles, so the test rewarded a stripe and punished the transition it was meant to produce. The falloff target written for that fix, 0.5 / 0.35 / 0.15 / 0.05, put half the effect in the first tile: the instruction carried the same defect as the instrument. The corrected target is 0.40 / 0.30 / 0.20 / 0.10 with no tile above 40 per cent of the total - and that cap is itself a share of a total, so it is dominated by unit count under an uneven unit ratio and belongs per unit or per bucket.
- An acceptance test for a boundary that needed a non-hue channel was written as "visible in greyscale at 1x with the canopy on". With the canopy on, luminance stepped by about 31 while the hue step vanished, so the test would have passed on the canopy shadow alone whatever the fix did. The repair split it: canopy-hidden for whether the kind transition alone is visible, canopy-on only once that has passed.
- A seam ramp weighted each tile by distance to the nearest non-grass tile, on grass that sits on a dithered field in thin patches. Distance was 1 almost everywhere, so the heaviest step covered the whole patch and the ramp never ran: monotone to within six points across four cameras, every bucket had n, the ends exact, and the frame showed pale marks sprinkled across the whole field with no seam anywhere. The replacement was local grass fraction over a neighbourhood, which distinguishes the interior of a thick patch, its edge, and a thin patch.

**Rule:** before trusting a statistic, ask where the property lives - which channel, which spatial scale, which footprint, which part of the distribution - and check the statistic integrates over that place. A metric that samples elsewhere is arithmetically correct and answers a different question, and it fails in the direction of a small number, which reads as "weak" rather than "blind". When adding the very thing the metric is supposed to reward fails to move it, the metric is measuring something else. When the metric cannot tell two visibly different things apart, the property is distributed and the instrument is local. And when a target is written for a lane, check the target for the same defect: a share of a total is dominated by the unit count under an uneven unit ratio, and a per-tile drop falls as the ramp is graded.

## 60. An API can accept the wrong encoding and store it as literal content

Files were being committed through a repository tree API whose content field takes literal bytes. Base64 text was supplied to it, and the API accepted it, created the commit, and moved the branch ref - so every signal said the write had succeeded. The repository then held base64 text where two binary files should have been. Nothing in the response reported a problem; the only thing that caught it was reading each committed blob back and comparing its sha256 to the source file.

Two riders. Success responses describe what the API did, not what you meant: the same session produced a commit object whose branch ref never moved, which is the same blindness in a different place. And this matters most in a backup, because a backup whose bytes are wrong is worse than no backup - it is discovered during a restore.

**Rule:** a write is not done when the API says it is done. Read the object back and compare it byte-for-byte against what you meant to write, on every write, because an encoding mismatch is invisible to every layer above the bytes. Reads are verified against the served bytes; writes against the stored bytes.

## 61. A coverage statistic that counts the rows you have rather than the surface you need

A verifier was found to have 21 of 25 checks comparing a model against numbers the same lane had computed. The repair added four external anchors and the fraction of externally anchored rows rose from 16 to 28 per cent, which was reported as the axis improving. It was not, and the fraction was the wrong measure: every one of the eight anchors landed on the part of the model a published hand-written reference had already verified to 0.0005 relative error, and none landed on the periaxonal space, the pump, the metabolism or the temperature dependence - the entire set of things the lane had built and the reference did not contain. The true statement was 100 per cent of external anchoring on the already-verified part and zero on the part with no other check at all.

**Rule:** a proportion of checks that are independent is not a measure of independence unless you also report WHICH SURFACE they cover. A statistic whose denominator can be grown by adding rows to the easy surface will rise while the blind spot is untouched.

## 62. A mutation suite whose mutants are all the class the harness can already see

Seven known-bad models were committed and six were correctly rejected, with a null control correctly accepted. But six of the seven were parameter changes - a conductance, a capacitance, a reversal potential - and a parameter mutant is caught by a record computed from the same equations the mutant perturbs. Those six measured sensitivity. Only one, a sign flip, was structural, and structural is the class that maps onto the risk the suite existed for: a wrong equation rather than a wrong constant.

A rider on reporting: a sweep result should say which rows participated, not only how many passed. "12 of 12 mutants passed" had been true of the rows that did load the mutant; what was vacuous was one module's participation, not the verdict. A pass count cannot distinguish a row that was tested from a row that was skipped.

**Rule:** classify every mutant by whether it could be caught by the same computation that generated the expected value. If all of them can, the suite proves the harness is sensitive and says nothing about whether it is correct.

## 63. An envelope only guards if it is narrower than the smallest error that matters, and if it was declared before the measurement

A 15 mV tolerance on a published value near 14 mV admits a 100 per cent error: it passes a model that got the sign of an effect right and its magnitude entirely wrong. A tolerance chosen after seeing the model land inside it is a fit, not a guard.

A rider from a later gate: a threshold set on one legitimate sample is a fitted guard. A separating threshold needs the minimum across the legitimate class and the maximum across the defective class; where those overlap there is no threshold, only a range with a non-separating mark on it.

**Rule:** set the envelope from the smallest error you would care about, in advance of the measurement, and label any tolerance chosen after seeing the result as a fit. A guard wider than the error it is meant to catch is a pass that cannot fail.

## 64. A measurement whose values fall in a gap in the reference's own distribution is measuring somewhere else

A reviewer's boundary measurement showed two clean hue populations, 74.5-77.7 and 87.2-93.1, with no columns between them. The lane's attempted reproduction read 80.6-82.9 - entirely inside that empty gap. That single fact proved it was measuring a different boundary, before anyone compared coordinates, because a measurement on the edge must show one cluster on each side.

**Rule:** when reproducing someone's measurement, first check that your values fall in the same populations theirs did. Values landing in a gap that should be empty are a location error, not a disagreement, and they are cheaper to detect than a coordinate comparison.

## 65. An outcome metric that no intervention on the mechanism can move

A swing-traversal game was scored on distance to the next gate. Three successive interventions each improved the intermediate numbers dramatically: holding the jump input cut wall time from 50.7 s to 5.4 s and raised distance travelled from 182.8 m to 312.2 m, a state-gated anchor exception collapsed wall time and made the outcome worse in six of six runs, and a dwell cap halved wall time and doubled the attach rate to one arc every 6.9 s. None of them moved route progress. The reason came from reading the code rather than from measuring again: the metric was the distance to a rooftop ring in a fixed sequence, advancing only within 8 m of one specific point above 61 m of altitude, while the measured traversal ends at 3 to 22 m and loses altitude on 21 of 26 arcs. The interventions changed how the player moves around the street network; the metric asked whether the player arrived at a rooftop the movement cannot reach.

Two riders. The intermediate numbers were all true: wall time really halved, the attach rate really doubled, and the arcs really did convert height into displacement at 19.6 to 39.1 m per arc. A wrong outcome metric does not make the intermediate measurements wrong; it makes them unable to answer the question, which is harder to notice because they keep improving. And the tell was a null result that repeated with different mechanisms: three interventions, three mechanisms, one unchanged outcome is the signature of a metric that is not connected to the thing being changed. One null is an experiment; three nulls with different mechanisms is a measurement problem.

**Rule:** before judging any intervention by an outcome metric, establish that the metric's target is inside the envelope the mechanism can produce. A bar the instrument cannot reach, a statistic whose denominator grows on the easy surface, and an outcome whose target is outside the mechanism's envelope are the same failure arriving from three directions: a number that cannot respond to the work.

## 66. A durable copy that depends on a second source is not durable

The private copy of a document was built as the 38 original case studies plus one attribution line per later entry, on the reasoning that the case studies themselves were recoverable from the public copy. That made the private copy readable only while the public repository was also readable - so in the exact situation a private copy exists for, a restore, it would have been a table of contents pointing at something else. It was found by the author on review rather than at restore time, and fixed by making the private copy self-contained: every case study in full, its own attribution map, its own standing rules.

Two riders. The shape of a backup is a claim about what will be available, and it is usually written when everything is available: the test is not "can I read this now" but "can I read this when the other thing is gone". And the same defect appeared repeatedly in one night in other forms - a backup branch that was a sibling of the lane it was meant to preserve, a mirror that had never had a remote, and a gate document whose verdicts could not be reproduced without the local files. All of them are a durable artifact that quietly depends on something that will not be there.

**Rule:** a copy is durable when it can be read alone. If reading it requires another repository, another account, another file, or another person, then what you have is an index, and an index is not a backup.

## 67. A row that compares a parameter to a measurement is not a test of the model

A domain's coverage was reported as three rows anchored to a published measurement. Two of them compared the model's simulated concentration response to published values - genuine tests of the dynamics. The third compared a time constant that is an input constant in the model against the same constant measured in the literature: the row could only ever report whether someone had set the constant to the published value, and it would have passed a model whose equations were entirely wrong. Worse, the near-agreement of the three ratios - 0.63, 0.52 and 0.59 - read as one coherent defect, when the 0.59 was a parameter set to a literature value and the 0.63 was a simulated quantity missing by a different mechanism.

A rider from the same session: a near-agreement between ratios can be arithmetic coincidence rather than a shared cause. The two amplitude ratios and the parameter ratio all sat near 0.6, and the reason they could not share a cause was structural - a thicker space moves the amplitude down and the decay time up, so no single change brings both to 1.0. Check the direction each candidate change moves every ratio before concluding that similar numbers mean a common defect.

**Rule:** classify every row by whether it could fail because the MODEL is wrong or only because a CONSTANT was set wrong. A parameter-versus-measurement row belongs in a provenance set, labelled as such, and must not be counted toward the domain's anchoring - the same distinction as a fitted guard versus an anchor, one layer down.

## 68. A documented division of labour between guards that was never checked against a failure case

A gate's output said clause 1 does not catch heavy smoothing and clause 4 does. The gate's own failure recipe said the smoothed frame fails clause 1 alone, with clause 4's statistic passing. Both statements were in the same gate. The recipe was the one with a measurement behind it, so the note was wrong about which guard covers what - and the note is the part a downstream reader trusts.

The second half is the generalisable part: the guard family was non-monotone. Elongation was 2.11 at smoothing sigma 10 and 2.65 at sigma 16, against a floor of 2.40. So the guard failed the lighter smoothing and passed the heavier one, and combined with the mislabelled division of labour there existed a parameter setting at which heavy smoothing passed every clause.

**Rule:** when a gate documents which clause covers which failure mode, that claim is a testable statement about the gate and must be checked against the gate's own failure recipe. If the recipe fails a different clause than the note predicts, the note is wrong and the guard that was supposed to cover the band may be covering nothing. A division of labour between guards that has never been checked against a failure case is an assertion, not a design. And non-monotonicity in a guard family means "the guard catches this defect" is never a property of the defect, only of the parameter setting at which it was observed: test a guard across the sweep of the parameter it claims to catch, and the heaviest setting is the one that matters, not the one that happened to fail.

## 69. A score dominated by a did-not-run, repaired on the instrument half only

A review scored an artifact low, and the score was dominated by a did-not-run: 407 files, zero rendered frames, so no verdict could be reproduced. The lane's repair work touched only the verifiability half - the instrument - and left the artifact untouched. Resubmitted, the score could not move, because nothing the score was about had changed.

A second-order rider: a score is a measurement of the artifact plus a measurement of the lane's ability to show the artifact. Those are different axes and they are reported as one number. Separate them explicitly when reviewing, and when a lane fixes its evidence expect the score to move for reasons that have nothing to do with the artifact - one lane moved 7.5 to 8.0 with byte-identical water. Say which half moved.

**Rule:** before a lane resubmits after a repair, separate the part of the score that came from an unreadable artifact from the part that came from the artifact itself, and say which half the repair addressed. A lane that fixes its instrument and resubmits unchanged should be told the score will not move before it resubmits, not after.

## 70. A mutation harness whose mutant never reaches the code under test

The harness compiled a mutant module into a separate location. The code under test required the module by a path relative to its own directory, so it kept loading the shipped module. The rows that exercise the budget therefore ran the unmutated equations while the harness reported that the mutant had been applied.

The lane's first reading was that those rows "do not move under a model mutant because they step the state at a fixed voltage" - a physical explanation for a resolution artefact. The lane then found the real cause and reported both the error and the correction, which is the only reason this entry exists.

**Rule:** a mutation that cannot reach the code under test is indistinguishable from a mutation with no effect, and a mutation harness reports both identically. Before trusting any mutant count, prove that at least one known-effective mutant changes at least one measured output. A sweep that reports N/N without that proof is reporting N/N of an unknown. Any harness whose job is to detect a change must be shown to detect a change before its silence is read as evidence: the proof is not "the mutant was applied", it is "an output moved".

## 71. A relative import makes the module under test unsubstitutable from outside

If code reaches its dependency by a path relative to its own location, no external build can point it at a different version, and every test that assumes it can is testing the shipped code. It is a structural property of the module layout, and it is invisible until someone tries to substitute.

**Rule:** before a harness substitutes a module, prove the substitution is reachable - the import has to resolve through a path the harness controls. A relative import from the importing module's own directory makes the shipped file the only file that can ever load.

## 72. A parameter whose value is inconsistent within its own source cannot anchor anything

A reference printed 4 pmol/cm2 and 2.16 mM, which imply a 185 A space, while stating "of the order of 300 A" in the same paragraph - a 1.6x inconsistency inside the source itself. A row that misses by 0.6 against a parameter uncertain by 1.6x is not evidence of a model error.

**Rule:** before scoring a row against a published parameter, check that the source is internally consistent and compute what its own quoted values imply. Where it is not, the honest label is "non-anchoring while the parameter is uncertain", which is a stronger statement than a miss: a miss claims the model is wrong, and this claims nothing can be concluded.

## 73. A discriminator measured at the wrong spatial frequency

The gate needed to tell water from blurred water. It measured mid-band luminance standard deviation, which is a coarse statistic. The field's contrast is coarse, so blurring removed almost nothing from it: 0.0678 at sigma 6, 0.0672 at sigma 10, 0.0667 at sigma 16, against 0.0696 unblurred. A 1.6 per cent change while the water went from sharp to dead. The gate passed a sigma-16 frame with every clause green.

The fix separated the two classes by 5x: fine-scale contrast, the standard deviation of the 5 px-blurred luminance minus the 15 px-blurred luminance over the same band. Shipped 0.0114, reference 0.0176, smoothed frames 0.0005 to 0.0020, flat frame 0.0010.

A rider on the clause itself: proposed at a mid-band threshold of 0.005 it would pass the shipped frame at 0.0114 and miss its weakest region entirely, which read 0.0037 on the near band. A threshold validated on the band where the build is strong certifies the band that needs no help; test a new clause on the region you already know is weakest.

A tally now that the night is over: three instances of a plain standard deviation failing where a band-pass succeeded - blind to blur at mid band, blind to detail at near band, and blind to a structural change behind a depth gradient. The plain standard deviation has never been the right measure for any of them.

**Rule:** the property that distinguishes two classes may live at a different spatial scale from the one the statistic integrates over. Blurring destroys fine detail first, so a coarse statistic is the least sensitive possible measure of blur - not merely weak, but systematically blind to the defect it is asked to detect. When a statistic fails to separate two visibly different classes, ask at what scale they differ and measure there. A coarse statistic is a low-pass filter applied to the evidence, and it will always under-report a defect that is itself high-frequency: smoothing, aliasing, resampling, compression and dithering all have their signature at the fine end, so any gate meant to catch them must integrate over a band that contains the signature.

## 74. The top statistic is satisfiable by destroying the thing it measures

The gate's strongest clause is crest elongation. On a frame blurred at gaussian sigma 48 - water with no structure left at all, a smooth gradient - elongation reads 10.33 against the reference photograph's 11.81. Eighty-seven per cent of the reference, on a frame with nothing in it.

This is the extreme form of the entry on a gate whose clauses can all pass on a frame with the subject removed. There the destroyed frame scored oddly high; here it scores at 87 per cent of the target, which is the more dangerous version.

**Rule:** a statistic that rises when structure is destroyed is measuring the destruction, and the closer its destroyed value sits to the target, the more dangerous it is, because the near-miss looks like success. Before trusting any statistic against a reference value, evaluate it on a deliberately destroyed input. If the destroyed value is anywhere near the target, the statistic is inverted for that purpose.

## 75. The verdict depends on an unstated implementation

The same frame, blurred to the same nominal sigma, passes the gate under PIL's GaussianBlur and fails under scipy's gaussian_filter: scipy never passes between sigma 14 and 48, PIL passes at 20 and 48. The gate's README says "blurred at gaussian sigma 10" and does not name the tool, the kernel radius, the channel handling, or whether the blur runs on float luma or 8-bit RGB. So the gate's behaviour on an entire class of inputs is a property of the blur implementation rather than of the gate.

**Rule:** any test that produces its input through a library operation must name the library, the function, the data type and the parameters, and where the result is load-bearing it must run under more than one implementation and require them to agree. "Gaussian blur at sigma N" is not a specification; it is a family of different images.

## 76. A reference value nobody can reproduce is worse than no reference value

The gate's quality gap - 3.4x below the reference - rested on a claimed reference elongation of 11.81 and 89 components, from a stated recipe: a Commons photograph resized to 1080x2631 and cropped from row 931. The critic fetched the file, confirmed the sha256, and found the recipe cannot produce that. EXIF-transposed the image is 2604x4624, so a 1080-wide copy is 1080x1918. Applying the stated resize and crop anyway gives 9.12 to 9.26 elongation and 113 to 117 components across NEAREST, BILINEAR, BICUBIC and LANCZOS - 22 per cent low on elongation, 27 per cent high on count, with the standard deviation matching to 1.2 per cent, so the geometry is nearly right and resampling is not the cause.

The 3.4x gap was the only non-self-referential number in the gate, the one thing distinguishing "passes the gate" from "is a sea", and the number a reader would quote. Its denominator is unreproducible.

**Rule:** a reference value is evidence only if the recipe that produced it reproduces from the source. A stated recipe that has never been re-run from a clean fetch is a memory of a recipe. The failure mode is specific: the unreproducible number is almost always the most-quoted one, because it is the one that carries the claim. Reproduce every reference column from its source before it is used to justify anything, and if it cannot be reproduced, withdraw the derived number rather than leave it standing.

## 77. Evidence that can only be captured does not get shipped; evidence that can be generated does

A critic went back to the four trees it had graded and counted what was in each: 255 files and 17 PNGs in one, every verdict reproducible by it; 77 files with no PNGs but one jpg and 14 audio files in another, reproducible for what it scored; 33 files and 11,196 lines with zero images in a third, whose statistics reproduced because the harness renders its own frame headless, but whose every "does it read as a forest" verdict was made on a frame the lane sent as an attachment and never committed; 422 files and zero images in a fourth, which was a did-not-run at the graded build.

The pattern is exact: the two lanes whose verdicts are about pixels shipped none of them, and the two whose verdicts are about scripts shipped everything.

A rider on hashes: two lanes that shipped thin bundles the same night both reported a hash. A hash proves the file is the file it was; it says nothing about whether the file is sufficient. Hashing verifies integrity, and integrity is not completeness - the two are checked by different means, and only one of them was being checked.

**Rule:** a lane that can ship a script ships its evidence, and a lane that can only ship a picture ships a claim. This is structural rather than careless - PNGs are large, nobody adds them to a repository by accident, and a lane that renders a frame to look at it has no natural moment at which the frame becomes an artifact. Any verdict that rests on a rendered frame must ship either the frame or a committed command that regenerates it byte-identically from the tree. Where the frames are too large to commit, the minimum is the manifest plus the exact command plus a stated expectation of determinism, and the lane must verify that regeneration claim itself from a clean clone before asserting it. A harness that renders its own frame is better than a committed PNG, because it cannot go stale.

## 78. A path check is not a content check

A harness whose mutant never reached the code under test was fixed by compiling the mutant into a separate directory. The fix silently overwrote the mutant with the shipped model, because the compiler emits every imported file and both landed in the same output directory. The lane had added an integrity line to catch exactly this class, and that line printed the mutant's PATH and passed. The path was right; the bytes were the shipped file.

**Rule:** checking that the harness pointed at the right file is not checking that the right file was loaded. The only check that works is a content comparison - hash the bytes that were actually executed against the bytes you expected - and where that is impractical, compare an output that can only come from the intended code. This sits beside "a write is not done when the API says it is done", because the failure mode is identical: an identifier that is correct standing in for a state that is wrong. Identity, location and naming are all weaker evidence than content, and a check built on the weaker one will pass while the stronger one fails.

The second half is the reason this deserves its own entry: the lane had just spent a unit finding this class of defect in code it inherited, and then wrote a fresh instance of it in the fix. That is not carelessness, it is the ordinary condition - a check written to catch a defect is written by someone who has just been thinking about that defect, and the confidence that produces is what makes the check shallow. Assume that any check written immediately after finding a defect is the most likely check in the tree to be vacuous.

## 79. A non-finite result is a different finding from a wrong value

Under a leak mutant the ATP counter returned NaN, because the resting state diverged. The row fails, correctly, but a mutant that breaks the model entirely and a mutant that shifts a parameter both read as "caught". The first says the mutant is too destructive to be informative; the second says the model is sensitive there.

**Rule:** give a non-finite result its own status. A NaN, an infinity or a divergence is not a caught mutant and not a wrong value - it is evidence that the case was outside the model's domain, and folding it into the pass or the fail count loses the distinction that tells you whether the mutant or the model is the thing being measured.

## 80. A global statistic on a non-stationary field measures the gradient, not the structure

The lane needed to know whether the near band's fine structure was lighting or a colour field. It forced the normal flat and the fine structure fell 73 per cent - 0.0037 to 0.0010 on the band-pass measure, with the contour map visibly gone from the frame. The plain standard deviation over the same band read 0.1127 before and 0.1130 after: it saw nothing, because it is dominated by the depth colour gradient, which flattening a normal does not touch. The change that removed three quarters of the visible structure moved the plain standard deviation by 0.27 per cent. The statistic is not weak; it is measuring the trend.

**Rule:** before trusting a global statistic on a field that is not stationary, ask what the largest source of variance is. On a rendered scene it is very often a gradient - depth, distance, lighting falloff - that has nothing to do with the property being tested. The fix is a band-pass, because it removes both the trend and the very fine noise and leaves the scale where the structure lives. This is distinct from a coarse statistic being blind to a high-frequency defect even though both fail the same way: a coarse statistic integrates the fine structure away, while a global statistic lets a large low-frequency trend dominate its variance. A band-pass answers both, which is why "what is the largest source of variance in this field" is the question to ask rather than "is my statistic fine-grained enough".

## 81. A measurement whose inclusion criterion is computed from the quantity it measures

A contrast gate computes, for each pixel, the luminance difference between the text shown and the text hidden, and includes a pixel in the measurement only where that difference exceeds a floor: the mask is |L(on) - L(off)| > threshold. A pixel whose type has collapsed toward its background produces almost no difference when the text is hidden, so it is excluded. The pixels the metric exists to catch are the ones it removes from its own sample.

On a known-bad page - pale text on a dark ground with a bright patch behind one letter - at the gate's own threshold of 0.40 the mask held 2,721 pixels, p1 read 14.95, and zero of the collapsed pixels were present. At a threshold of 0.10 the mask held 4,482 pixels, p1 read 1.66, and 984 collapsed pixels were present, 22 per cent of the mask. At its own setting the metric reported its best possible score for a word where a fifth of the type was effectively invisible.

The calibration ramp is the tell: p1 reads 14.95, 9.22, 6.08, 3.85, 2.55 as the background rises, tracking the true ratio perfectly, and then reports MASK EMPTY. A measurement that tracks its subject exactly until the moment the subject becomes interesting, and then has no data, is censored rather than robust. The transition to nothing is the signature.

**Rule:** any measurement that decides what to include using the quantity it is measuring is censored at the bottom, and it will report its best score for its worst input. The floor here is a luminance difference of 0.40, which for that type colour is about 1.74:1, so every pixel worse than 1.74:1 was structurally invisible to the metric built to find them. Define the inclusion set from something independent of the measured quantity: render the same text in the same layout in flat white-on-black, use that render's coverage as the mask, then measure the real render at those pixels whatever the answer is, including 1.0. That is a second implementation of the mask, which is the same move that found the defect in the first one - a second implementation of the thing that decides what counts is the only reliable way to find out whether the first is censoring.

Two things to carry with it. A statistic computed over a filtered sample must say what the filter was, because "p1 = 3.13" reads as a floor and was actually a ceiling on the floor: every number this gate produced was an upper bound on legibility rather than a measurement of the worst pixels, and a cell reporting 3.13 could have been hiding pixels at 1.2. And when a mask or a filter is replaced, require the new one to be insensitive to its own threshold - run the same input at two settings and require agreement within a stated tolerance. A filter whose answer moves with its parameter is still doing work it should not.

## 82. A check that has an unstated precondition, and fails for a reason unrelated to what it tests

A conservation check cleared everything, ran fifteen mornings, and required the item count to come back the same. It is a good invariant and it had passed for weeks. Then the wood got denser. The check returned 215 instead of 216. The obvious reading - the reviewer's, and the lane's - was that a specific debris tile was now under a tree and could not regrow. The lane fixed that and the count stayed wrong, and got worse: nine missing rather than eight.

The real cause: the debris seeding draws random tiles and skips ineligible ones, so removing wood tiles from the eligible set changes the sequence rather than restoring the count. The invariant was silently assuming that the map has enough eligible ground for the regrowth cap to reach the initial count within its try budget. A denser wood removed eligible ground and violated a precondition nobody had written down.

**Rule:** a check that depends on a precondition must assert the precondition before it runs, and it must fail with a message about the precondition rather than about its own subject. Here the failure surfaced as a crop discrepancy - a statement about crops - when the actual problem was a statement about eligible ground, and two rounds of diagnosis went into the wrong object because the failure message named the right one. The general form is that a check with an unstated precondition does not merely fail: it fails informatively in the wrong direction, and the more specific and well-built the check, the more confidently its failure will be read as being about the thing it is named for. This conservation check was good enough that its 215 looked exactly like a conservation bug.

## 83. A proof that covers less than the question must say what it does not cover

A lane proved that no tree survives inside a bed rectangle, from the ordering of the soil pass after the tree passes, and then said plainly that a tree tile carries no ground record and so it could not prove every surviving tree is on grass. The proof was real, the limit was stated, and the reader knows exactly what they have.

**Rule:** state the boundary of a proof in the same breath as the proof. An unqualified proof is read as covering the whole question, so a partial result stated without its limit is a stronger claim than the evidence supports - and the reader has no way to recover the limit later, because the reasoning that found it is not in the artifact.

## 84. A transport that fails only at the destination

`git bundle create` given a commit range produces a thin bundle - one that carries a delta against history the receiver may not have - and it produces it without complaint. The sender runs the command, gets a file, hashes it, reports the hash, and believes it has shipped evidence. The failure happens only on the receiver's disk, when the fetch refuses with "Repository lacks these prerequisite commits". One such bundle carried one ref and the correct tip, and a hash that matched what the lane claimed, and delivered zero objects: not even the tip commit was readable.

A second receiver later hit the same failure on the same bundle, from a different machine and a different scratch directory, and pushed nothing. That is what makes it a property of the artifact rather than of one receiver's setup, which a single reproduction cannot establish.

**Rule:** a lane that ships a bundle it has not cloned has shipped an assertion about a bundle. The check costs one command - clone the bundle to a scratch directory and list the tree - and the sender runs it before the send, not the receiver after the failure. This is the same shape as a write not being done when the API says it is done, but the asymmetry is worse: an API write returns a status to the sender, so a careful sender can notice, while a transport has no return path at all - the sender's side is genuinely successful, the bytes exist, the hash is real - and the only witness to the failure is the receiver. Any step whose success can only be observed by the other party needs a local proxy for that observation, and here the proxy is "can I open it myself". The sender's exit code is not evidence about the artifact either: `git bundle create` returning 0 says the file was written, not that it can be used.

And a receiver that gets a broken bundle should report the exact error and the missing prerequisite rather than "it did not work": "Repository lacks these prerequisite commits: <missing sha>" tells the sender precisely what to fix and makes the class visible, where "the bundle failed" would have been diagnosed as a transport glitch.

## 85. The eye can invent a difference that is not there

A shader was changed, before and after were rendered, and the two frames came out bit identical - the same md5 on both, body-axis luminance identical to two decimals. Looking at the side-by-side crop, the lane's own judgement was that the second looked slightly warmer. There was no difference at all.

The mechanism: at small colour deltas a perceptual judgement has no resolution and reports a direction anyway, and the direction it reports is not evidence about the image. It is most dangerous in exactly the situation where it feels most reliable, which is two crops stacked and looked at closely.

This is the pair to the entry on the frame overruling the metric. The metric can be blind to a difference that is there; the eye can report a difference that is not. Neither is the arbiter. The only thing that settles either case is a second measurement that does not share the first one's failure - a pixel comparison against a blind metric, a second mask implementation against a censored one, a known-bad input against a selector you believe in. And a change that produces identical output is not a small change, it is a change that did not happen: the correct response is to find out why rather than to look harder at the picture.

**Rule:** when two renders look different, measure before believing it; when they measure identical, do not look again, find out why the change did not happen. A perceptual difference at a small delta is a report about the observer, and identical bytes are a report about the change.

## 86. Attributing to the most recent change what an earlier one did

A forest tile count fell by 29 between two runs, and the suspect was the lawn pass just written, because that was the change just made. A single-variable test cleared the lawn, and the arithmetic named the real cause: a density change from 25 to 40 per cent had added 29 trees, and under the census definition a trunk is not forest floor, so 29 trees in removed exactly 29 forest tiles. In the lane's own words: "I compared two runs that differed by the density change and read the difference as a side effect of the thing I had changed most recently."

The mechanism is that causes get ordered by recency in memory. The change just made is the one you can still feel, so it becomes the suspect, and the change made twenty minutes earlier is already part of "how the thing is".

A second half worth carrying: a plausible upstream-consumption story was offered for the same drop, and the single-variable test disproved it. A hypothesis nobody tests becomes a cause in the record, and that one would have been.

**Rule:** before naming a cause, list what differs between the two runs and test the variable you suspect least. Where a single-variable test is impossible, state which two things differ and refuse the causal claim rather than picking the more recent one. Recency is not evidence: the change you can still feel is the most likely to be suspected and no more likely to be the cause. This pairs with the entry on suspecting a precondition when a long-green check fails after a change to the world - the cause is rarely where the attention is.

## 87. A validity check that a prefix satisfies cannot detect truncation

A build's attribution map stopped at entry 81 while the entries ran to 84. The only check on it was that the map was a continuous run from 39, which it was: 39 to 81 is continuous. A list that stops early is still continuous, so the predicate was satisfied by a prefix and the private copy was published three times carrying entries whose attributions were missing.

It was found by grepping the built file for a string that had just been added and getting zero - a positive control, not an absence check.

**Rule:** a validity check that a prefix satisfies cannot detect truncation. "Continuous from 39" is true of 39..81 and equally true of 39..84, so the predicate is monotone in exactly the thing that was missing; requiring equality against the extracted list is a different check, not a better version of the same one. And prefer the assertion that something specific is there over the assertion that nothing is obviously wrong: absence checks confirm the absence of the errors you thought of, while presence checks fail loudly when the thing you need is missing for a reason you never considered. Nearly every defect in this catalogue was found by a positive control - a known-bad input through the mask, a second implementation of a selector, a scratch clone of a bundle, a frame hash that had to differ and did not.

## 88. A colour measurement that ignores alpha measures a colour that is not on screen

A contrast harness read the computed text colour as fully opaque, so text drawn at rgba(60,60,67,0.56) was scored at 10.3:1 against a rendered 3.03:1. On the page with the most failures in the fleet - 4,692 failing runs out of 14,057 - the harness reported zero.

Three things make it an entry rather than a footnote. It is a channel the instrument never read: the value was there in the computed style, the parser took three components and silently dropped the fourth, and nothing errored, nothing was skipped-and-counted - the number was simply computed from a colour that was not the colour. It fails toward clean: every run it could not see became a pass, so the page with the most failures scored as flawless, and an instrument that fails toward noise gets caught while one that fails toward silence does not. And the fix came from another lane's implementation: a second harness blended alpha correctly and disagreed by a factor that could not be dismissed.

**Rule:** when a value is a composite - a colour with alpha, a length with a unit, a timestamp with a zone - check that every component of it is read, because a parser that takes three of four returns a plausible number describing something that is not on screen. This is the pair to the entry on the eye inventing a difference: the eye invents a difference that is not there, this instrument deletes one that is, and both are confident.

---

# Standing rules that came out of this

1. **Two questions of every check.** What would this measure if the implementation were deleted? What is the widest set this answer should be true over, and did I test that set or a convenient subset?
2. **Three outcomes, three consequences.** Pass, fail, and did-not-run each need a defined consequence. A silent did-not-run is the worst of the three.
3. **Block what is certainly wrong; warn about what might be intentional.**
4. **Name what the patch contains.** Before matching a reference region by number, say what is actually in it. A patch matched by area can be the wrong element entirely.
5. **Enumerate the population before fixing the instance.** When a defect turns up in one variable, one flag, one page - check every sibling. The census has found four times what the single instance did.
6. **Never tune to a small sample.** 13 marks and 8 marks is not a distribution. Target the shape, not the fit.
7. **At 1x, anything under about 12 px is unreadable.** Ship a 4x or 8x crop in the same message as any small detail.
8. **Do not let a constant found on one material become global.** A value calibrated on glass needs its own sweep on concrete.
9. **A timeout is not a result.** A cap reached is a did-not-run, not a slow pass.
10. **Before claiming a change cannot affect a metric, grep the diff for every input of that metric.**
11. **Before a lane reports a push, show `git remote -v`.**
12. **Enumerate which measurements took a shared path once that path is found broken.**
13. **Connected but inert is not the same as unrelated.**
14. **A 100-row API response is a page, not the population.**
15. **A claim about the tree is not a claim about the URL: test the served bytes.**
16. **Measure the human unit, not the convenient one.**
17. **An arm, a column and a label are each a claim** about what was varied, counted or shown. Check the code that fills each one, not the name on it.
18. **"The number did not move" is not "it is fine".** An instrument that is blind to a surface has not passed it.
19. **The harness and the product are not separate worlds.** Anything the harness has to fight is something the product is doing.
20. **A harness step that fails inside a try/catch reports success while doing nothing.** Any cleanup or setup step whose failure is swallowed is a step that may never have run.
21. **Before concluding a metric is saturated or blind, check that it samples the channel the subject is actually carried by.**
22. **A write is not done when the API says it is done.** Read the object back and compare it byte-for-byte: reads against the served bytes, writes against the stored bytes.
23. **The frame overrules the metric.** When a clean measurement and a rendered frame disagree about a visual property, the metric is what is wrong. Report it in that order.
24. **A gate that prints what it does not test is still a gate that passes.** Honesty about a hole does not close it; a lane that documents a hole instead of measuring a fix has done half the work.
25. **Making a build reproducible is itself an audit.** An artifact that cannot be regenerated from its sources is an unaudited one, and the audit is free once the build exists.
26. **When a check that passed for a long time starts failing after a change to the world rather than to the code, suspect the precondition before the mechanism.** A long green history is evidence that the check works, not evidence that its assumptions still hold.
27. **Prefer the assertion that something specific is there over the assertion that nothing is obviously wrong.**
28. **A second implementation is the cheapest way to find what the first one cannot see in itself.** Three defects in one night were found that way, none by the original checking itself.
