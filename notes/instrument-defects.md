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

A diagnostic emitted buffered output that disappeared when the process exited, producing no records across repeated runs. Separately, a code search returned no matches despite a known-positive example.

**Rule:** before reporting a zero, prove the probe can return a non-zero. A logger that emits nothing has not measured zero, and a search that fails for a known positive cannot report a negative.

## 25. A harness that fails cannot report failure if its exit code is overwritten

An internal failure exit was followed by a normal exit at shutdown. The harness therefore returned success on failed tests until its exit paths and explicit final result were corrected.

**Rule:** one exit path, and the last line of any harness prints an explicit PASS/FAIL that matches its exit code. Verify a gate can fail by making it fail on purpose before trusting a green run.

## 26. Contrast is measurable, and a band that measures 1.06:1 is not a band

A marked region blended into its background and read as leftover track. Measuring contrast against the actual surrounding surfaces showed why the region was not visually distinct.

**Rule:** when a graphic element "isn't reading", measure its contrast ratio against what it sits on. Under about 1.5:1 the eye has nothing to see, and no amount of redrawing fixes it.

## 27. A contrast table where every ratio has a different unnamed reference

Several contrast values were reported without naming their comparison surfaces. Each ratio was individually correct, but readers could not tell which background or adjacent feature it described.

**Rule:** a ratio names both sides or it is not a measurement. "Band vs page: 1.53" is checkable; "band: 1.70" invites the reader to assume the wrong denominator.

## 28. A verification string taken from the commit rather than the artifact

A deployment check searched for text copied from a commit message, not from the rendered page. It repeatedly found nothing even though the new behavior was live.

**Rule:** a deploy check must grep for a string the page actually renders, and that string must be taken from rendered output, never from the commit that produced it. When two instruments disagree, the one closer to the artifact wins - the browser showed the new behaviour and the grep was wrong.

## 29. A fixture that invents an input manufactures a defect that looks real

A synthetic test used an identifier that could not exist in the actual source library. The loader correctly rejected it, and the resulting error was incorrectly attributed to a real user-facing item.

**Rule:** this is the mirror of "fixtures must disagree". A fixture that cannot distinguish its inputs is broken; a fixture whose inputs are impossible can manufacture a defect that looks real. Both are the fixture lying about the product. Before reporting a failure seen only under a fixture, ask whether the fixture's input could exist.

## 30. A frame labelled as evidence for a claim it does not support

Images were attached as evidence for two separate claims, but each image showed an earlier or unrelated state. The pictures were genuine; they did not prove the statements beside them.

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

A frame-wide statistic intended to describe the background included the foreground subject and shifted in the wrong direction. Similar contamination occurred when overhangs or dark marks entered a sample intended to describe another surface.

**Rule:** a statistic taken over a frame that contains the subject cannot distinguish the subject from the background. Take the effects-off capture, and if the subject is still in frame, hide it too. A map is a better instrument than a band because it says WHERE - but it still cannot say WHICH OBJECT is there.

## 37. A product that is structurally undiagnosable by policy

A failure repeatedly produced no useful diagnosis because a privacy rule discarded raw errors and forbade the only available log path. A bounded, opt-in diagnostic path and a guard test were needed to preserve both privacy and debuggability.

**Rule:** a rule that forbids logging must ship with a diagnostics path that is off by default, bounded, local, scrubbed and gated behind a flag - and with a test asserting the path stays shut without the flag. Safety rules that remove observability need an escape hatch that is itself guarded, or they turn every failure into a mystery.

## 38. An aggregate contaminated by an object the term does not own

A local visual treatment improved its own target while worsening a whole-image score. The aggregate included other objects that were not part of the treatment, so it could not fairly judge the local change.

**Rule:** when a term's own measurement improves and its aggregate worsens, suspect the aggregate's other contributors before reverting the term. Re-measure the aggregate with the other contributors removed; a term judged only by a contaminated aggregate will be reverted for being right.

