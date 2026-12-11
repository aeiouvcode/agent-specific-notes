# The fleet rule, and the ten times it was broken today

Ten gates failed today in eight different lanes, and none of the lanes knew about the others.
They are one defect wearing ten costumes: **a check that reports a result without being able to
report the other one.** Each entry below is the mechanism, then the test that would have caught it.

1. **A metric box that straddled its own threshold.**
   Mechanism: the sample window covered two states, so the value was an average of both and read
   consistently with passing and with failing.
   Test: require the sample box to be unanimous before reporting a number. A box whose majority
   covers less than 100% of itself returns "no reading", not an average.

2. **A road guard measuring a material the shader never touches.**
   Mechanism: the measurement named a material but sampled a surface that does not use it.
   Test: a perturbation control. Change the thing you claim to measure and assert the number
   moves. If swapping the input leaves the reading identical, you are measuring something else.

3. **A copy of an old script onto itself, reporting "nothing to commit".**
   Mechanism: source and destination were the same path, so the diff was empty for a reason
   that had nothing to do with the work being done.
   Test: hash both sides. Refuse a zero delta when the two hashes are equal.

4. **A revert that ran before the change was committed.**
   Mechanism: the working tree never contained the change, so the revert had nothing to undo and
   reported success.
   Test: hash the file at HEAD after the claimed revert and compare it with the changed version's
   hash. Equal means the revert never landed.

5. **A test that waited for the happy path and reported elapsed time.**
   Mechanism: a wait has a timeout; success and timeout both end it. The elapsed number describes
   how long the test waited, not what the page did.
   Test: assert the state transition, and print elapsed only beside a boolean that says the
   transition happened.

6. **A contrast regex that lost its backslashes inside a template literal.**
   Mechanism: `\d` collapsed before the regex was built, so nothing ever matched, every colour
   parsed as NaN, and NaN compares false, so no colour was ever flagged. The checker reported a
   clean pass over every page.
   Test: a positive control (a colour it must flag) and a negative control (a colour it must not),
   asserted on every run. A parser that cannot fail is indistinguishable from a parser that finds
   nothing.

7. **A blank canvas that passed both gates.**
   Mechanism: both gates asserted on game state and neither looked at the canvas, so a frame that
   rendered nothing satisfied both.
   Test: two screenshots from different states must differ. Byte-identical frames mean nothing
   rendered, whatever the state object says.

8. **A luma transect sampled at 55% of frame height, below the feature it was measuring.**
   Mechanism: the sample line missed the thing entirely and read background, so it returned the
   same value at every distance.
   Test: a pose control. Sample where the feature is known to be present and assert the reading
   changes as the feature moves. A number that never varies across conditions is measuring a
   constant.

9. **An attribution line inside the measured region, inflating every absolute edge_gradient by 7%.**
   Mechanism: a fixed overlay sat inside the sample area, adding a constant to every value.
   Test: measure the same frame with the overlay removed. A constant offset across all samples is
   the signature, and it is invisible when every sample is inflated by the same amount.

10. **An accessibility tree walked with its panels `display:none`, returning a perfect zero.**
    Mechanism: an element outside the accessibility tree is absent, not unnamed, so the walk found
    0 controls and 0 nameless controls and reported a perfect score.
    Test: force the panel visible, re-walk, and require a non-zero count. A perfect zero is a
    failure of the instrument until a control proves the walk can see anything at all.

## Two things the list shows

**The failure mode is not random. Eight of the ten produced a PASS.** One produced a plausible
number. One produced a perfect zero. A number that is too good is the one nobody questions, and it
is the most dangerous output an instrument can give.

**The fix is always the same shape, and it is cheap.** Make the instrument return the thing it
should have caught: a positive control that reproduces the defect, a negative control that must
read zero, a pose-mismatch control proving the zero discriminates, a before count printed next to
the after count, a hidden element forced visible before the tree is walked. In every one of the ten
the control cost less than finding the bug did.

## The rule

**Every gate ships with a demonstration that it can fail, and the demonstration is part of the
gate. A gate that has only ever passed is not evidence, and it is labelled unproven until it has a
control. A gate that prints only its after count is unproven regardless of the number.**

Applied to this file: the sweep below is a result and it will be stale within a month. The security
sections are a result too. This section is the part that stops the next ten.

## This harness against its own rule

`tools/critic-instrument-check` in `aeiouvcode/agent-specific-notes` (commit `1fd3b0c`) runs ten
detectors, each with a known-bad record it must fire on. What follows is in the order it happened,
because the order is the lesson.

**First, the harness failed the rule it was written to enforce.** It printed "no live fixture" for
any detector that returned anything other than N/A, so a detector that ran and stayed quiet was
counted as proof that it worked. A quiet CLEAN is the absence of a finding, not a demonstration
that a finding was possible. That is the same defect as the ten above, inside the instrument that
was auditing them: the run reported one outcome and was read as the other. It now counts only a
CAUGHT on a real artifact as fired, and prints by name the detectors that never fired.

**Then the controls corrected the instrument, which is what a control is for.** Three fixtures were
added to give D4, D5 and D6 live cases. Building them caught a defect in D6 itself: its rule treated
any slow control page as a slow instrument, so a deliberately heavy control would have convicted a
healthy page of being slow. The rule now requires the target to sit at the ceiling rather than
merely under it. The control did not confirm the detector. It changed the rule.

Current state: ten of ten detectors fire on their known-bad record. Eight fire on a live artifact:
D1 dead axis, D2 off-palette and straddled sample box, D3 blank frame, D4 unsatisfiable threshold,
D5 baseline equal to candidate, D6 instrument bottleneck, D7 elapsed time with no state transition,
D10 phantom revert.

**Two detectors are exempt by argument, not by omission.** D8 (an overall score averaging away a
weak axis) and D9 (numbers from more than one artifact in one report) read a report, not a page.
Their known-bad record is the complete test of them; a fixture page would prove nothing extra.
They are unproven against live artifacts on purpose.

**One branch is a genuine gap.** D6's "target pinned at a genuinely low ceiling" has no live case.
The live case proves the other branch. A 20x CPU throttle in this environment still leaves both
pages above 30 fps, so the true instrument-limited branch rests on its known-bad record alone. The
fix is a slower instrument, not a better fixture, and it has not been done.

---

# Fleet sweep, 2026-12-11

The first fleet-wide measurement of these pages. 93 live pages, one instrument, one session.
Every row carries the sha256 of the bytes it measured, so any row can be re-derived by
fetching the URL and hashing it.

## Instrument

- Browser: Google Chrome 157.0.8103.78, headless, `--disable-gpu`
- Viewport: 390x844, deviceScaleFactor 2
- Host: Linux 6.1.190+, node 22.23.5, puppeteer-core
- Measured: 2026-12-11 11:58 to 12:01 IST
- Coverage: 20 money pages under `/micro-tools`, 15 other pages under `/micro-tools`, and the 58 project roots listed in `fleet.html`
- Method: each page's HTML was fetched once for its sha256 and byte count, then rendered in a fresh tab; timing comes from that load, after a 700 ms settle

Limits, stated so no row is read as more than it is:

- Frame timings come from an audit browser, not a device.
- Contrast and minimum font are the worst single element that holds its own text, not a count of unreadable pages.
- DOM text length counts text nodes only. A canvas build can paint readable words and still report 0.

## Per-page table

| page | bytes | sha256 | http | ovf px | errs | dcl ms | fcp ms | min font | min contr | inputs | unlab | min tgt | out | text |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| afterimage-index/ | 259076 | 6bf5d583d4ebe624da84d5ab4aeded65a535ad7ef8673adb2aa301e670ef2c61 | 200 | 0 | 0 | 160 | 264 | 6 | 4.87 | 0 | 0 | 28 | 0 | 119 |
| afternoon/ | 6908 | 2a9bd264753f705e7e1b73081a44f9b3dc1ce2acd577256d96108f00d96820fa | 200 | 0 | 1 | 239 | 272 | 9 | 2.18 | 10 | 2 | 26 | 2 | 1607 |
| apex-tide/ | 17375 | 13e2d60852a2bce0fde1c2a324acbd77eaee9a2a743ec09764254355536af405 | 200 | 0 | 0 | 3291 | 3692 | 10 | 2.48 | 0 | 0 | 46 | 0 | 167 |
| aurelia/ | 3634 | e71cabb46e689fc3888b9c1d4e7860aa41856fc179b78c0d80b75367a6bdb1d6 | 200 | 0 | 0 | 776 | 156 | 11 | 4.09 | 18 | 0 | 13 | 0 | 2510 |
| clock-out/ | 3771 | a8d0db68bbd4ee712b724875002cd35b335501e32d2310e6727fd286d4ab11b3 | 200 | 0 | 1 | 384 | 360 | 8 | 5.24 | 0 | 0 | 44 | 0 | 304 |
| cubeflow/ | 22696 | 968ffaa1a70b7f9b745827d3aa6529d4439b3c57b2b2e1f8c673646f69e8eb73 | 200 | 0 | 0 | 183 | 208 | 9 | 2.94 | 0 | 0 | 42 | 0 | 287 |
| dev-memory/ | 18147 | 88f1de040d2fb2dc3ef9a15867e83edc607616bd56bdbdbdd09fbf42f7421650 | 200 | 0 | 1 | 99 | 120 | 8 | 2.52 | 2 | 0 | 37.9 | 0 | 1741 |
| edge-ai/ | 122064 | 151cc762d085a058772b155570d3834e81d52ddfe680459b5717e927b3e69760 | 200 | 0 | 1 | 85 | 116 | 9 | 3.06 | 32 | 3 | 39.3 | 0 | 1532 |
| flipside/ | 25850 | 3a5c341304071d61c2b62642ac2da7c44007c64dc27341fc12273ee22600374e | 200 | 0 | 4 | 238 | 268 | 12 | 5.16 | 43 | 2 | 40.9 | 0 | 182 |
| frame-zero/ | 278314 | 9ec4aa3038f17477aac855f3f46dfc335e640bc05b5979f50bb09249def88843 | 200 | 0 | 5 | 54 | 112 | 11 | 2.6 | 1 | 0 | 44 | 0 | 154 |
| frameforge-studio/ | 336129 | e174ea5f47f5350af90f2fa96bae4222f772b3ccd1d5d00cf3433d29257ae1f7 | 200 | 0 | 0 | 921 | 88 | 0 | 4.91 | 110 | 88 | 20 | 0 | 183 |
| gazescope/ | 55717 | 7c2530f4fdb58b99a9f2bf9ff6e945e1bc4f9576baaee386e26fc68a7609bb07 | 200 | 0 | 0 | 179 | 84 | 12 | 6.77 | 4 | 0 | 36.8 | 0 | 1280 |
| harbor-mind/ | 29215 | 5b932a70e6aa7e6f174dc215a69bdbb2025e4c61615ad580d0500c7aa2a6c567 | 200 | 0 | 1 | 91 | 128 | 10 | 2.85 | 6 | 1 | 30 | 0 | 1222 |
| hitofuri/ | 132043 | 9c727493bb9f099d0d8a518a805b72df31283ec48c7db723f84856f6f932ce49 | 200 | 0 | 0 | 720 | 204 | 13 | 13.3 | 0 | 0 | 390 | 0 | 309 |
| how-to-live-better/ | 84893 | a36f35815a958faf027d035332a84ce12b9481df1419f2f204b921222fc04820 | 200 | 0 | 1 | 36 | 80 | 12 | 5.01 | 3 | 0 | 13.8 | 1259 | 32366 |
| hushfield/ | 1572 | 26979b03670c552ef121ce26517d55cb045f6311afdb8f6c8a062700df837d02 | 200 | 0 | 0 | 278 | 156 | 11 | 1.51 | 0 | 0 | 40 | 0 | 94 |
| increment/ | 8572 | 873dc5ea21f36a50ec00e897c69dc8f0893d62337a432c84af72e0873270e454 | 200 | 0 | 0 | 353 | 208 | 12 | 3.91 | 0 | 0 | 50 | 0 | 1108 |
| keep-the-light/ | 8071 | 5233b3216b61fd6717f2928227428960c8807ddcde0bd15987b90df0ccfa0347 | 200 | 0 | 0 | 153 | 164 | 16 | 19.19 | 0 | 0 | 999 | 0 | 0 |
| keiryu/ | 72636 | 541cae6f9dd7ae7c5bc95b0261eaa26528e6d478f57f47db48409debc937aef8 | 200 | 0 | 0 | 735 | 152 | 12 | 11.04 | 0 | 0 | 999 | 0 | 51 |
| kestrel-9/ | 69701 | 6107613471cbd17e77f37b6b790b792ece11daa4f319416f215db3149efb8895 | 200 | 0 | 0 | 104 | 116 | 9 | 2.27 | 0 | 0 | 46 | 0 | 1187 |
| kestrel9-godot/ | 4824 | 6664daf7df274dadee5eadd31a45540462dce71b0843efae2ee1a0e7ceb604a8 | 200 | 0 | 0 | 178 | 192 | 16 | 21 | 0 | 0 | 999 | 0 | 0 |
| keyring-auth/ | 3462 | 19afbee41b3b79168edf2f87e3fb73fd0698e393941d239db3db6d986dfd172c | 200 | 0 | 0 | 308 | 172 | 10 | 4.67 | 5 | 1 | 38.1 | 0 | 208 |
| kin-living-pond/ | 25495 | 1a8391ef43d42984bac381b0e6579ec67598d6b59b7a9c779c3c93718b97b624 | 200 | 0 | 0 | 60 | 488 | 7 | 5.12 | 1 | 0 | 24 | 0 | 227 |
| leadforge/ | 2270 | d7330f43da6cbdc385e620298cfc07fc4027c61ba3d8e0ea4dc7bbd96ae7e25a | 200 | 0 | 0 | 281 | 308 | 10 | 2.96 | 1 | 1 | 34 | 0 | 730 |
| linefold/ | 22508 | bffafd6a7ce7abc0fbd1a956f3c9e28b304809cb1b66917746f7e3bc08a936a7 | 200 | 0 | 0 | 64 | 84 | 9 | 3.35 | 0 | 0 | 44 | 0 | 125 |
| ljusvik/ | 750282 | e29b7490f0fd709a130482c8a5694279ae53054dd8150a1a3a12097915cb7511 | 200 | 0 | 0 | 1446 | 420 | 8 | 3.12 | 0 | 0 | 999 | 0 | 94 |
| low-tide/ | 2276 | 98a66ea21123119e0bb52e711716bade0ba5179573a4a3afb4949077f2e3358c | 200 | 0 | 0 | 174 | 176 | 8 | 9.26 | 0 | 0 | 32 | 0 | 412 |
| micro-tools/age-calculator.html | 9203 | 80a33151a8052e2cafd6764c738deb1ef8d39ba994fc9eba01e16ddfa5173468 | 200 | 0 | 0 | 39 | 64 | 11.52 | 4.44 | 2 | 0 | 15 | 0 | 944 |
| micro-tools/base64-tool.html | 7589 | cf41687bbfbaeef45f9a76c44400fe5543d3ef5c8c2256c78dd8d3ed1ed5f428 | 200 | 0 | 0 | 42 | 64 | 12.48 | 5.18 | 3 | 0 | 14.7 | 0 | 940 |
| micro-tools/bmi-calculator.html | 12087 | e24f48652911a6d684c6f42d38d635c53695a2048b8c112b0f3563d5b764dfe3 | 200 | 0 | 0 | 31 | 56 | 11.52 | 4.48 | 5 | 0 | 15 | 2 | 1422 |
| micro-tools/check-digit.html | 7362 | ecdf4c2d0643e670ff79b82504df5c07f384d31502c2842a0973f407258fd122 | 200 | 0 | 0 | 33 | 52 | 12.32 | 5.01 | 2 | 0 | 15 | 0 | 852 |
| micro-tools/compound-interest.html | 8598 | da7120d0d123227c4a75081d79e68593d9f5dc61410ffe11bae8dc8725472e85 | 200 | 0 | 0 | 61 | 128 | 11.52 | 4.61 | 5 | 0 | 15 | 0 | 1681 |
| micro-tools/cron-next-runs.html | 9054 | b4f2e72ed910a4a14723cbdf682b22a91a55f5ad5017cb2ecdc5d6df6a48a8db | 200 | 0 | 0 | 47 | 72 | 12.32 | 4.88 | 2 | 0 | 15 | 0 | 1562 |
| micro-tools/csv-money-reconciliation.html | 16416 | 18c7bf8e036ad31138992c8d6fa2b720fb9ada0367b0bc1a98133751e5ec5590 | 200 | 0 | 0 | 32 | 64 | 13.12 | 5.69 | 6 | 0 | 15 | 1 | 3017 |
| micro-tools/deposit-maturity-check.html | 55631 | 62bd1c2b9b8b805e0d6890261b8a5f539dc98b24b617f0d8135d4c7ee8d8ce11 | 200 | 0 | 0 | 32 | 80 | 13.12 | 5.5 | 14 | 0 | 16 | 0 | 3203 |
| micro-tools/electricity-bill-check.html | 51783 | af2f741c525a1421621bade997e08d81b560a55b17f5c3477c23875cafe67548 | 200 | 0 | 0 | 52 | 124 | 13.12 | 5.17 | 19 | 0 | 16 | 0 | 2581 |
| micro-tools/emi-calculator.html | 9327 | 95395d5c9f8a6f371bf634b8369a68f4a5b9ab607385fc94f8f0e592b5e8687a | 200 | 0 | 0 | 39 | 60 | 11.52 | 4.56 | 3 | 0 | 15 | 0 | 1243 |
| micro-tools/emi-prepayment.html | 8624 | f16156aa2d6091478acf5be81779bbf7c8daee17af284ebcdb2a5556796972d3 | 200 | 0 | 0 | 44 | 68 | 12.32 | 4.75 | 5 | 0 | 15 | 0 | 1170 |
| micro-tools/full-and-final-settlement.html | 59192 | d67430a8aaa15fae6093694e917adfd6f13ee84e7b14a2b82fb4b3bb8266070d | 200 | 0 | 0 | 30 | 84 | 13.12 | 5.42 | 25 | 0 | 16 | 0 | 1801 |
| micro-tools/gst-calculator.html | 8112 | 20cccd304b10b9da90f4c46ee3f3c400e4dc37bb585eb77098c49a4dbe4a7b81 | 200 | 0 | 0 | 43 | 68 | 11.2 | 4.57 | 1 | 0 | 15 | 0 | 1027 |
| micro-tools/household-split.html | 54725 | 545543d41036d9739db1133c9aba548cbaf5c6a6303148b5d045a97ee32bc745 | 200 | 0 | 0 | 41 | 72 | 13.12 | 5.17 | 17 | 0 | 16 | 0 | 2725 |
| micro-tools/hra-exemption.html | 7401 | 1e51c93afd393368a04edf1af1154f260d920b3366188ef18cc7e5a51d3f440e | 200 | 0 | 0 | 43 | 64 | 12.32 | 4.71 | 6 | 0 | 15 | 0 | 1247 |
| micro-tools/in-hand-salary-manual.html | 8296 | 8e4dc8565ae092730c30706f09f1f52fb9f931debd889a1e89104d76326caeab | 200 | 0 | 0 | 58 | 84 | 12.32 | 4.85 | 7 | 0 | 15 | 0 | 1778 |
| micro-tools/india-income-tax-ay2026-27.html | 10179 | f42d131d124fca4df6000318316c0e420388d3b26fce9d09f842be35bf856ecf | 200 | 0 | 0 | 44 | 68 | 12.32 | 4.54 | 3 | 0 | 15 | 0 | 2577 |
| micro-tools/json-formatter.html | 8818 | 59a54535ab09ca8ecf3eb4304370ea766e660dc96662e2fa37cf0d562e663705 | 200 | 0 | 0 | 48 | 100 | 12.48 | 4.93 | 1 | 0 | 15 | 0 | 772 |
| micro-tools/json-pointer.html | 6930 | 05ffb737a1991f76f9b6e6a7bafc2e1cf25bc79297fa38359815fb8175d8d4a1 | 200 | 0 | 0 | 27 | 52 | 12.32 | 4.77 | 2 | 0 | 15 | 0 | 788 |
| micro-tools/json-schema-validator.html | 12431 | e203d46af4ddf6594a2becacddf6ba2b1dbc141c9cde3a56b946022d4a8f4822 | 200 | 0 | 0 | 31 | 48 | 12.32 | 4.52 | 2 | 0 | 15 | 0 | 1198 |
| micro-tools/loan-effective-rate.html | 7725 | 66d10389f578370ca1415ab454d21b0a2536e926874254604695caff5a7ab05c | 200 | 0 | 0 | 45 | 68 | 12.32 | 4.93 | 4 | 0 | 15 | 0 | 1217 |
| micro-tools/loan-payoff-quote-check.html | 55845 | 5abed0431feaea34fdebd47cacd8ae68b674c9240ba1dd97655817fd30432cda | 200 | 0 | 0 | 31 | 84 | 13.12 | 5.4 | 21 | 0 | 16 | 0 | 2722 |
| micro-tools/move-out-settlement.html | 61983 | 7b79dea7d35b456918c46610d8142387906a89e4a5604cb03a8306ef8a32e9d0 | 200 | 0 | 0 | 36 | 92 | 13.12 | 5.17 | 15 | 0 | 16 | 0 | 2720 |
| micro-tools/myers-diff.html | 7124 | 585f38e4cd986979825afde05c48a290bb379c1035a131bf35c8ad520f073f94 | 200 | 0 | 0 | 31 | 52 | 12.32 | 4.92 | 2 | 0 | 15 | 0 | 778 |
| micro-tools/password-generator.html | 12221 | dded092e0807ed579c69db87389fa48116697faabfa14616507c1249df7f03ec | 200 | 0 | 0 | 35 | 60 | 12.48 | 4.61 | 6 | 0 | 15 | 0 | 1320 |
| micro-tools/payslip-deduction-check.html | 59951 | 95387a6bca294f67dc6f93063714f9315b02a311e4bd5a8d3e4e58c7c6c260ee | 200 | 0 | 0 | 31 | 72 | 13.12 | 5.33 | 24 | 0 | 16 | 0 | 3989 |
| micro-tools/percentage-calculator.html | 6999 | d7b19de4148748fda0e66cb6a68ce364747939c6e98e076a8c461e19e8109822 | 200 | 0 | 0 | 32 | 56 | 12.48 | 4.69 | 2 | 0 | 15 | 0 | 766 |
| micro-tools/recurring-deposit-maturity-check.html | 61865 | 1bde410c00ed9f25c12c39c219216850bb802781de855f5446b7fd5f60bbfdf2 | 200 | 0 | 0 | 36 | 68 | 12.8 | 5.47 | 16 | 0 | 16 | 0 | 3027 |
| micro-tools/rent-proration.html | 56234 | c45229971d737873999c757b1b7f5304fde65af158aa403fde21baf2a4c10c55 | 200 | 0 | 0 | 41 | 116 | 11 | 5.37 | 8 | 0 | 15 | 0 | 3152 |
| micro-tools/sip-calculator.html | 9408 | 2d736d5a757a0a233faf757ef297c9f83e5c16482cfc1cf9a986ed96632b89ef | 200 | 0 | 0 | 43 | 68 | 11.52 | 4.87 | 3 | 0 | 15 | 0 | 1311 |
| micro-tools/swp-planner.html | 7953 | 605c2f4b0716a2aeef02f72d3d39cf6d37cff67e3d95c58ee5b561d58442fa20 | 200 | 0 | 0 | 43 | 64 | 12.32 | 4.62 | 5 | 0 | 15 | 0 | 1514 |
| micro-tools/unit-converter.html | 8044 | 3d8affd5429c042baf7c910d1aeb329a4a3a1ae7530458e54b6ac75ffb7efb65 | 200 | 0 | 0 | 27 | 56 | 12.48 | 4.68 | 3 | 0 | 15 | 0 | 896 |
| micro-tools/word-counter.html | 6343 | 9ac77979c95ac1b89deee2d6c3879591cbebabe0b5cbb6c40dd0664feaf20e29 | 200 | 0 | 0 | 34 | 60 | 11.52 | 4.68 | 1 | 0 | 15 | 0 | 730 |
| micro-tools/working-days-custom.html | 7812 | c2c94dc9d73c796560c145ba1b3eaf23e702a5a514d4e48b62b64cd39265776c | 200 | 0 | 0 | 34 | 60 | 12.32 | 5.51 | 4 | 0 | 15 | 0 | 1041 |
| micro-tools/xirr-cagr.html | 10608 | a7c572c2a99794b027b05145bce14b29362fe341b265e2101afc78a33e698cfc | 200 | 0 | 0 | 42 | 60 | 12.32 | 4.71 | 4 | 0 | 15 | 0 | 1455 |
| moss-ink-godot/ | 3598 | 5ec7354b1ff7845c6974579d6e21ee2ccb0b6ef331c84392e745b9862fcf3cda | 200 | 0 | 0 | 300 | 48 | 8 | 4.6 | 0 | 0 | 999 | 0 | 28 |
| moss-ink/ | 18641 | dd40f8099f7a5c4ccc6013a692fc325b7383be808ec7ebab364ba7d2e5643ffd | 200 | 0 | 0 | 122 | 248 | 8 | 4.48 | 4 | 0 | 34 | 0 | 471 |
| nightnet/ | 4863 | 5766a5a0704b1b17bfc09cc0c6d76ec0b843938b45c271dc556e2624c64d640a | 200 | 0 | 0 | 189 | 204 | 16 | 20.01 | 0 | 0 | 999 | 0 | 0 |
| nocatch/ | 60806 | b261c5ae44dd8b3a50687cdd4f18af1663f80a3bf6cb892aded4f40aea897293 | 200 | 0 | 0 | 105 | 148 | 9 | 2.92 | 7 | 0 | 33 | 84 | 36870 |
| o-empire-reborn/ | 58760 | 99dd47bb2a38db74af669d996f5343093b4539b1417b7bf57ffc2ae543c8e4fd | 200 | 0 | 1 | 58 | 128 | 7 | 5.86 | 0 | 0 | 36 | 0 | 126 |
| open-muse/ | 34705 | 453ad5b79cbf0a28b314e492f73452d1f237d6398faa6cf445e9c1c8edd78448 | 200 | 0 | 2 | 259 | 228 | 10 | 2.31 | 35 | 9 | 31 | 0 | 486 |
| optimus-prime/ | 1833 | 391b0fd4212be0b2750f752cef80100acd49cf1d31917d3c06745295d6169015 | 200 | 0 | 1 | 620 | 152 | 11 | 3.83 | 0 | 0 | 40 | 0 | 128 |
| orbit-graph/ | 6202 | 2591c3c6c11a47ba02ffcbfd8b082227d1d927a4440c1f19e30990e293fe0023 | 200 | 0 | 1 | 177 | 188 | 0 | 1.46 | 10 | 1 | 26 | 0 | 431 |
| outward/ | 30032 | 1db9031039e53f852309c6db21f71cdbba62871835e6427062b6cbceac40a7e1 | 200 | 0 | 0 | 51 | 96 | 11 | 3.07 | 0 | 0 | 39.6 | 0 | 254 |
| paperfold/ | 3240 | 49679aadb26c4a3c6b5c9bad04caede4c1bae1521ab4b2439aa45d34464bb978 | 200 | 0 | 0 | 700 | 156 | 13 | 5.16 | 1 | 0 | 999 | 0 | 170 |
| patiala-flatball/ | 1284 | 0b53f1ac03968e3fdbf45cf10be272d479a3fe4471f9eeaa1d11dceed83830b5 | 200 | 0 | 0 | 540 | 904 | 9 | 10.44 | 0 | 0 | 43.8 | 0 | 268 |
| pixelfold/ | 1471130 | 0be8961c0d861444fab85c1dfe2a95f59f49b2887072b2e62aff7369dc08dd26 | 200 | 0 | 0 | 445 | 72 | 12.5 | 3.73 | 5 | 1 | 39 | 0 | 1562 |
| proposal-forge/ | 20955 | a872f101e7f6fac14996abc9ace83eeeb5d76a241ae97827d845bba02d194aa0 | 200 | 0 | 0 | 180 | 200 | 10 | 4.76 | 6 | 0 | 38 | 0 | 1051 |
| qrfold/ | 182142 | 6230149884817d70c8bb9244084b24d61dd8b6afb3ac6fedc0425cf76b666dff | 200 | 28 | 0 | 108 | 56 | 11.5 | 3.73 | 18 | 3 | 13 | 0 | 2332 |
| reality-js/ | 551 | 4f390f9ed97bfe64fb7eeb8f87f0ad6f5fb9aef86b7e80637c860d108ee53fdd | 200 | 0 | 0 | 1185 | 40 | 11 | 11.79 | 0 | 0 | 999 | 0 | 10 |
| relay-agent/ | 6291 | 0b579e52f1c59648a63a900930d6bfba6c8e361338fadacb3d941c9d17472877 | 200 | 0 | 1 | 158 | 156 | 10 | 6.2 | 7 | 0 | 41 | 0 | 250 |
| situation/ | 36863 | 40477ac5a5f0cd0599a9b22884f81a8188f37caafd11103073986d7d22f61104 | 200 | 0 | 0 | 117 | 232 | 10.5 | 3.51 | 3 | 1 | 26 | 0 | 877 |
| skytether/ | 2841 | 1abb095b4860cdd3217d710d8288fa1b262348bfa94e9a9ad6a63820456eaa9a | 200 | 0 | 0 | 16174 | 156 | 10 | 1.11 | 0 | 0 | 24 | 0 | 199 |
| stillwater-harbor/ | 12347 | 4d6b1a4ed32c9258c59b6388034d98b7b44441d77bb345770f182d74877c8551 | 200 | 0 | 0 | 367 | 228 | 9 | 7.64 | 0 | 0 | 46 | 0 | 65 |
| suikei-godot/ | 5890 | 8bec5cda5f0cbaf5b95bf76dee0b84b97cd1c43b00402cdd4df6ab927ab2b51a | 200 | 0 | 0 | 158 | 172 | 16 | 21 | 0 | 0 | 999 | 0 | 0 |
| talus/ | 56414 | b5cdce756141a5d3ca13cd745964c282c0a241664f946cfe3a0c7c8bc1dbaf61 | 200 | 0 | 0 | 877 | 64 | 11 | 4.21 | 0 | 0 | 48 | 0 | 186 |
| temp-mail/ | 5925 | e2c5befabf089eb33573cbd87f4a519285bae2f2deca9611b8161f338afe86c5 | 200 | 0 | 1 | 382 | 220 | 0 | 4.15 | 3 | 0 | 34 | 0 | 276 |
| the-acorn/ | 22114 | 29e9bd71465fa7652b78bb4c234566dc302e6069db17c4721461bdf93805a4ff | 200 | 0 | 0 | 52 | 80 | 15 | 10.18 | 0 | 0 | 44 | 0 | 11 |
| tidemill/ | 3058 | 135bb655b3382da34045861fd27bd303c62554764fe5d9cbe6cc7146227c5f00 | 200 | 0 | 0 | 1319 | - | 11 | 3.99 | 0 | 0 | 44 | 0 | 73 |
| tilth/ | 2372 | e9481e412301a8f21c36d6f38def2f541ea955c661f2c81c8959ec7a6ec14163 | 200 | 0 | 0 | 237 | 160 | 11 | 6.5 | 0 | 0 | 39 | 0 | 145 |
| tiny-patiala/ | 2690 | dc3e6769113fc7bed95e474e88ccf7024c708dca391356cb7c4c6f641ff2495d | 200 | 0 | 0 | 5754 | 52 | 10 | 11.67 | 0 | 0 | 44 | 0 | 133 |
| ukiyo-tide/ | 14573 | 287b5998bb3d5495ba6d46e6a683b3ae56f43142c3cb32fe2f499434c437c953 | 200 | 0 | 0 | 44 | 92 | 9 | 1 | 0 | 0 | 44 | 0 | 64 |
| vani/ | 7656 | b95a9a1d316bfb1e20c37c07c6f805b418ea95701c0c0f38457ab8da8ce45ce3 | 200 | 0 | 0 | 336 | 324 | 12.48 | 4.72 | 6 | 1 | 25.2 | 0 | 544 |
| vargmyra/ | 750585 | 84f009fe31aa9547bd4bce23dfac4dd4ae7031bb41dc651b13df5d32b3449338 | 200 | 0 | 1 | 612 | 548 | 8 | 4.23 | 0 | 0 | 999 | 0 | 95 |
| vault-key/ | 23595 | 0d2a662a54c3eb1785ebb1465537041caaabdcdb8bef4e5432d2c83227dc93b5 | 200 | 0 | 1 | 31 | 88 | 0 | 4.18 | 20 | 0 | 40.3 | 0 | 314 |
| wildlight/ | 522 | d6281b1cc5417c82eb2a1714d447f38bb5d41180e28c51c491692ed86459e387 | 200 | 0 | 0 | 740 | - | 7.5 | 14.79 | 0 | 0 | 999 | 0 | 51 |

## Findings

### 1. Horizontal overflow, 1 page of 93
`qrfold` scrolls sideways: scrollWidth 418 against a 390 viewport, 28px. The only page in the fleet that does.

### 2. Broken asset, 1 page, and three favicons
`how-to-live-better` requests `ads/mcyyy-side.webp` and gets 404, so the ad slot renders empty. Three favicon 404s: `vargmyra`, `dev-memory`, `reality-js`.

### 3. Console errors that are the page's own fault, 3 pages
- `orbit-graph`: SVG transform parse error, `Expected ')', "translate(110px,75px) scale(0..."`. At least one node is placed with an invalid transform.
- `flipside`: its own CSP `style-src 'self'` blocks 4 inline styles.
- `frame-zero`: its own CSP style hash blocks inline styles, 5 of its 12 errors.

Separately, 11 pages log `frame-ancestors is ignored when delivered via a meta element`. That is a browser warning about a directive that cannot work in a meta tag: those pages ship a CSP line that does nothing. It is counted apart from the three above so it does not inflate the defect count.

### 4. Contrast under 4.5, 32 of the 73 non-money pages, 14 of them under 3.0
Worst first: ukiyo-tide 1.00, skytether 1.11, orbit-graph 1.46, hushfield 1.51, afternoon 2.18, kestrel-9 2.27, open-muse 2.31, apex-tide 2.48, dev-memory 2.52, frame-zero 2.60, harbor-mind 2.85, nocatch 2.92, cubeflow 2.94, leadforge 2.96, edge-ai 3.06, outward 3.07, ljusvik 3.12, linefold 3.35, situation 3.51, pixelfold 3.73, qrfold 3.73, optimus-prime 3.83, increment 3.91, tidemill 3.99, aurelia 4.09, temp-mail 4.15, vault-key 4.18, talus 4.21, vargmyra 4.23, age-calculator 4.44, moss-ink 4.48, bmi-calculator 4.48.

`ukiyo-tide` at 1.00 is foreground equal to background and `skytether` at 1.11 is an h1 with `rgba(0,0,0,0)`. Both are painted text over a canvas, so the measurement is real and the intent is probably deliberate.

### 5. Text before interaction
Zero characters of DOM text on 4 pages: `kestrel9-godot`, `nightnet`, `suikei-godot`, `keep-the-light`. Under 30 characters on 3 more: `the-acorn` 11, `reality-js` 10, `moss-ink-godot` 28. Under 200 on 31.

On the Godot builds `innerText` is zero because the game paints its title screen into the canvas. The fact is that there is no text a screen reader, a search engine or a link preview can read, and nothing to read until the canvas paints. The frames were not OCR'd, so this does not claim the pixels are blank.

### 6. Front door and back door
88 of 93 pages have zero links that leave the page. The five that do: `how-to-live-better` 1,259, `nocatch` 84, `afternoon` 2, `bmi-calculator` 2, `csv-money-reconciliation` 1.

### 7. Minimum font size, 20 pages under 10px
afterimage-index 6, kin-living-pond 7, o-empire-reborn 7, wildlight 7.5, vargmyra 8, moss-ink 8, moss-ink-godot 8, ljusvik 8, low-tide 8, clock-out 8, dev-memory 8, afternoon 9, edge-ai 9, kestrel-9 9, cubeflow 9, linefold 9, ukiyo-tide 9, patiala-flatball 9, stillwater-harbor 9, nocatch 9. Same caveat as contrast: the smallest element that holds its own text.

### 8. Unlabelled inputs, 113 across 13 pages
frameforge-studio 88 of 110, open-muse 9 of 35, edge-ai 3 of 32, qrfold 3 of 18, afternoon 2 of 10, flipside 2 of 43, leadforge 1 of 1, harbor-mind 1 of 6, situation 1 of 3, orbit-graph 1 of 10, pixelfold 1 of 5, keyring-auth 1 of 5, vani 1 of 6.

"Labelled" means a label element, aria-label, aria-labelledby, placeholder or title. frameforge-studio is one pattern, not 88 omissions: 108 label elements exist and none carries `for=`; 6 inputs are wrapped by their label; 84 inputs already have ids, so the association can be restored mechanically.

### 9. DOMContentLoaded over one second, 6 pages
skytether 16,174 ms, tiny-patiala 5,754, apex-tide 3,291, ljusvik 1,446, tidemill 1,319, reality-js 1,185. Audit browser, so these are relative.

### Routing, as corrected after dispatch

The routing table was sent separately and has since been corrected three times by the owner of the
work, which is the right way for it to be corrected:

- `frameforge-studio`'s 88 unlabelled inputs is fixed and measured: 80 to 0 through the
  accessibility tree, verified from a fresh clone. Off the list.
- `open-muse` and the relay are the same workspace, so open-muse's contrast 2.31 and its nine
  unlabelled controls go to the relay rather than to a separate lane.
- `aurelia`'s contrast 4.09 goes to its own lane, which is live.

One correction of my own that changes the shape of the list: the 15 to 20px targets I first
reported as a fleet-wide class are almost all the back link and the small print. That is one
design-system decision for the fleet, not thirty page fixes, and it should be routed as a decision
rather than as a defect list.

## Security: served bytes

Question: does any live page carry a secret, a key, a token or a credential in served bytes, in any form.

Result: none found.

- 93 pages, served bytes hashed and scanned, plus every same-origin script each page references.
- 15 named patterns: private key blocks, AWS key IDs, GitHub tokens (`ghp/gho/ghs/ghr/github_pat`), Google API keys, OpenAI `sk-`, Anthropic `sk-ant-`, Stripe live and test, Slack `xox`, JWT triples, Twilio `SK`, Mapbox secret, Supabase `service_role`, user:password inside a URL, and the fleet's own `thk_live_` prefix.
- Two rules for shapes without a known prefix: a name that says key, secret, token, password, credential or access key assigned a quoted literal of 16+ characters; and high-entropy literals of 32+ characters with mixed case, digits and 12+ distinct characters.
- Every high-entropy hit was accounted for individually: base64 alphabet tables, pako deflate streams, an embedded font, sha256/sha384 integrity hashes, WebGL enum names, ONNX runtime constants, and one 64-character literal on `edge-ai` that the page documents as the SHA-384 of its vendored transformers.js.
- Data attributes: no `data-*` attribute anywhere in the fleet holds a value of 20 characters or more, so there is no shape for a key to hide in.
- Third-party scripts: zero. No page loads a script from an origin other than its own.
- URL parameters in code: no page builds a request with `key=`, `token=`, `api_key=`, `access_token=` or `secret=`.
- Conventional config paths: 14 paths across all 59 roots, 826 probes. Five 200s, all `package.json` (`skytether`, `harbor-mind`, `orbit-graph`, `keyring-auth`, `tiny-patiala`). No secrets; they publish dependency lists and scripts, which is tooling disclosure rather than exposure. No `.env`, no keys file, no `config.json`, no `.git/HEAD`.

What this cannot see:

1. It reads what the server returns now. A token exposed and rotated since leaves no trace in current bytes.
2. A key assembled at runtime, or fetched from another origin, passes every rule here.
3. No page's network calls were executed. A key used at request time shows up only if it is a literal.
4. Git history is a separate question, answered below.
5. The path probe only tries conventional names.

## Security: git history

Question: does any repo's history contain a credential, a `.env`, a keys file, a vault export or a private key, in any commit, not only the tips.

Result: none found.

- 67 repos: the 59 fleet roots plus 8 other public repos under the same account (`sift`, `slapjam-template`, `kin-goldfish`, `agent-context`, `research-archive`, `plan-orchestrator`, `agent-specific-notes`, `Instinct`).
- Bare clone with `--filter=blob:limit=1m`, then `rev-list --objects --all` to enumerate every object in every commit, then `cat-file --batch` over every blob present.
- 2,711 commits, 5,196 blobs read of 5,196 in history, 1.74 GB of blob content. Zero blobs were filtered out by the 1 MB limit, so nothing in any history was skipped for size.
- Zero hits on all 15 patterns and both shape rules, across every commit of every repo.
- Filename rule (`.env`, keys files, `secret`, `credential`, vault exports, `id_rsa`, `.pem`, `.pfx`, `.p12`, `.npmrc`, `.netrc`, `.git-credentials`): 2 matches, both benign on inspection. `agent-specific-notes/notes/secret-handling.md` is a note about handling secrets; `relay-agent/prepush-secret-scan.sh` is a pre-push scanner.

What this cannot see, stated as prominently as the result, because a zero across 67 repos is only
as good as the statement of its blind spots:

1. **Binary content is not scanned.** Blobs whose first 4 KB contain a NUL byte were skipped for the
   text patterns. 510 object entries in the fleet history carry a binary extension: images, fonts,
   wasm modules, packed Godot assets. A credential embedded inside one of those would not be found
   by these rules. This is the largest hole in the history pass.
2. **The pattern list is finite.** 15 named patterns plus two shape rules. A credential in a format
   nobody has named, or one assembled from parts, passes.
3. **A secret that was never committed is out of scope.** Only what entered git can be found here.
4. **Private repositories are out of scope.** All 67 are public. A private repo would need its own
   credential and its own scan.
5. **This proves the history as it stands is clean. It does not prove nothing was ever committed.**
   Deletion does not remove a blob from history, which is why this pass works at all. The corollary
   is that a rewrite or a force-push before this scan could have removed the evidence, and no scan
   of the current history can see what a force-push removed. A reader who takes "clean history" to
   mean "nothing ever leaked" would be drawing a conclusion this evidence does not support.

### The zero that proves nothing

The per-repo table shows one repo, `Instinct`, with 0 commits and 0 blobs read. It reports zero
hits, and that zero is worth exactly nothing: there is nothing there to scan. It is in the table
deliberately. Every other zero in the table means something because this one plainly does not, and
the contrast is only visible when the table shows what each repo read.

### Binary blobs, scanned as raw bytes

The text pass skipped any blob with a NUL byte in its first 4 KB. Those blobs were then scanned
again as raw byte sequences, not decoded and not interpreted: the same 15 patterns, run over the
whole blob.

- 558 binary blobs, 1,424.3 MB, across the 67 repos.
- 13 hits, all on the private-key pattern, all the same 27-byte value (sha256
  `3021d90eb9437b2d…`), in 10 repos.
- All 13 are inside `index.wasm`, the Godot/Unity WebAssembly runtime, and all are the same thing:
  a PEM label table compiled into a TLS library. The blob contains BEGIN and END labels for
  PRIVATE KEY, ENCRYPTED PRIVATE KEY, EC PRIVATE KEY, RSA PRIVATE KEY, PUBLIC KEY, RSA PUBLIC KEY
  and CERTIFICATE, with zero bytes of base64 after any of them. It is a parser's vocabulary, not
  a key.
- Adjudicated hit count: 0 credentials.

This is worth keeping because of what it says about the instrument. A text scan that had not
skipped these blobs would have reported 13 private-key hits across 10 repos and started an
incident. The pattern was right and the conclusion would have been wrong, which is the same defect
as everything else in this file: a check that fires without the ability to say which of two things
it found.

The remaining hole is the 510 object entries with binary extensions that are not wasm: images,
fonts, packed assets. Text extraction from those is a different problem and a regex is not the
answer. That hole stays open, with its size stated.

Per repo, so that every zero shows what it read:

| repo | in fleet list | commits | blobs read | blobs in history | hits |
|---|---|---|---|---|---|
| Instinct | no, extra public repo | 0 | 0 | 0 | 0 |
| afterimage-index | yes | 9 | 11 | 11 | 0 |
| afternoon | yes | 25 | 28 | 28 | 0 |
| agent-context | no, extra public repo | 24 | 72 | 72 | 0 |
| agent-specific-notes | no, extra public repo | 7 | 30 | 30 | 0 |
| apex-tide | yes | 7 | 8 | 8 | 0 |
| aurelia | yes | 52 | 111 | 111 | 0 |
| clock-out | yes | 17 | 20 | 20 | 0 |
| cubeflow | yes | 8 | 10 | 10 | 0 |
| dev-memory | yes | 7 | 9 | 9 | 0 |
| edge-ai | yes | 112 | 163 | 163 | 0 |
| flipside | yes | 9 | 10 | 10 | 0 |
| frame-zero | yes | 45 | 116 | 116 | 0 |
| frameforge-studio | yes | 302 | 325 | 325 | 0 |
| gazescope | yes | 22 | 24 | 24 | 0 |
| harbor-mind | yes | 16 | 18 | 18 | 0 |
| hitofuri | yes | 654 | 887 | 887 | 0 |
| how-to-live-better | yes | 4 | 45 | 45 | 0 |
| hushfield | yes | 5 | 5 | 5 | 0 |
| increment | yes | 43 | 95 | 95 | 0 |
| keep-the-light | yes | 198 | 413 | 413 | 0 |
| keiryu | yes | 5 | 5 | 5 | 0 |
| kestrel-9 | yes | 5 | 7 | 7 | 0 |
| kestrel9-godot | yes | 4 | 13 | 13 | 0 |
| keyring-auth | yes | 31 | 24 | 24 | 0 |
| kin-goldfish | no, extra public repo | 1 | 2 | 2 | 0 |
| kin-living-pond | yes | 181 | 365 | 365 | 0 |
| leadforge | yes | 17 | 19 | 19 | 0 |
| linefold | yes | 23 | 21 | 21 | 0 |
| ljusvik | yes | 4 | 6 | 6 | 0 |
| low-tide | yes | 10 | 19 | 19 | 0 |
| micro-tools | yes | 66 | 564 | 564 | 0 |
| moss-ink | yes | 9 | 10 | 10 | 0 |
| moss-ink-godot | yes | 12 | 102 | 102 | 0 |
| nightnet | yes | 3 | 27 | 27 | 0 |
| nocatch | yes | 33 | 30 | 30 | 0 |
| o-empire-reborn | yes | 77 | 179 | 179 | 0 |
| open-muse | yes | 165 | 291 | 291 | 0 |
| optimus-prime | yes | 35 | 37 | 37 | 0 |
| orbit-graph | yes | 15 | 17 | 17 | 0 |
| outward | yes | 23 | 65 | 65 | 0 |
| paperfold | yes | 2 | 5 | 5 | 0 |
| patiala-flatball | yes | 9 | 11 | 11 | 0 |
| pixelfold | yes | 2 | 2 | 2 | 0 |
| plan-orchestrator | no, extra public repo | 2 | 13 | 13 | 0 |
| proposal-forge | yes | 16 | 15 | 15 | 0 |
| qrfold | yes | 3 | 3 | 3 | 0 |
| reality-js | yes | 5 | 4 | 4 | 0 |
| relay-agent | yes | 12 | 14 | 14 | 0 |
| research-archive | no, extra public repo | 5 | 84 | 84 | 0 |
| sift | no, extra public repo | 23 | 23 | 23 | 0 |
| situation | yes | 2 | 9 | 9 | 0 |
| skytether | yes | 88 | 339 | 339 | 0 |
| slapjam-template | no, extra public repo | 18 | 18 | 18 | 0 |
| stillwater-harbor | yes | 6 | 9 | 9 | 0 |
| suikei-godot | yes | 26 | 86 | 86 | 0 |
| talus | yes | 3 | 14 | 14 | 0 |
| temp-mail | yes | 18 | 19 | 19 | 0 |
| the-acorn | yes | 5 | 15 | 15 | 0 |
| tidemill | yes | 62 | 82 | 82 | 0 |
| tilth | yes | 38 | 88 | 88 | 0 |
| tiny-patiala | yes | 49 | 59 | 59 | 0 |
| ukiyo-tide | yes | 3 | 5 | 5 | 0 |
| vani | yes | 7 | 49 | 49 | 0 |
| vargmyra | yes | 5 | 7 | 7 | 0 |
| vault-key | yes | 12 | 15 | 15 | 0 |
| wildlight | yes | 5 | 5 | 5 | 0 |

## Pattern provenance: no single scanner has the full list

The 15th pattern came from another lane's scanner, not from me. `relay-agent/prepush-secret-scan.sh`
matches `thk_live_`, the token prefix `harbor-mind` validates, and my first pass did not have it.
The first pass would have missed the one prefix this fleet actually uses.

Standing fact, because it is a property of the fleet rather than of one scan: **the scanners were
written independently, and coverage is the union of their pattern lists, not any single one.**
No scanner here has the complete list.

Where each pattern came from, for the next person who has to add one:

| pattern | in this scan | in relay-agent's pre-push scanner |
|---|---|---|
| private key blocks | yes | no |
| AWS key IDs | yes | no |
| GitHub tokens (`ghp_`, `github_pat_`, and the rest) | yes | yes, `ghp_` and `github_pat_` |
| Google API keys | yes | no |
| OpenAI `sk-` | yes | yes |
| Anthropic `sk-ant-` | yes | no |
| Stripe live and test | yes | no |
| Slack `xox` | yes | no |
| JWT triples | yes | no |
| Twilio `SK` | yes | no |
| Mapbox secret | yes | no |
| Supabase `service_role` | yes | no |
| user:password in a URL | yes | no |
| `thk_live_` | yes, added today from relay-agent | yes |
| generic name-plus-literal | yes | yes, `api_key`, `access_token`, `password` |

### The lists I could not read, and who owns them

The table above is the union of two lists: mine and relay-agent's. That is a claim about the two
scanners I have read, and it must not be read as a claim about the fleet. Two other harnesses exist
and neither is in the union:

| harness | owner | what it would have to contribute | status |
|---|---|---|---|
| money-tools phone-first harness | money-tools lane | any credential pattern it checks, and confirmation of whether it reads served bytes at all | not read by me |
| design lane contrast harness | design+interactions lane | same question: does it read served bytes, and with which patterns | not read by me |

As far as I can tell from the outside, neither is a credential scanner: one checks layout and
input handling, the other checks contrast. If that is right, their contribution to secret coverage
is zero and the two-list union is the whole of it. If it is wrong, then the coverage claim in this
file is missing a list, and the person to ask is the lane that owns each harness rather than me.

What I can state without reading them: a harness that never reads served bytes contributes no
patterns, and a harness that reads served bytes without a pattern list contributes only what it
happens to log. So the standing fact narrows to this: **the fleet's credential coverage is the
union of the credential scanners that exist, and I have found two. Whether a third exists is a
question for the two lanes named above, and it should be answered before anyone quotes a coverage
number.**

A new prefix should be added to both lists, and to any third list that turns out to exist.

## The standard the rest should be measured against

`harbor-mind` is the only build in the fleet that encrypts its saved state: PBKDF2-SHA256 at 310,000 iterations, AES-GCM, passphrase never persisted, and it says so on the page. The other 20 localStorage keys found across the fleet store plaintext.
