// critic-instrument-check
//
// Every number a critic reports is produced by an instrument. These nine detectors
// exist because each of them has, at least once, produced a number that was consistent
// with success, failure and a broken instrument at the same time.
//
// The run does two things:
//   1. measures four fixtures (a working page, a blank one, a hung one, an edge case)
//   2. feeds every detector a known-bad record and requires it to fire
//
// A detector that does not fire on its own known-bad record is itself broken, and the
// run fails on that rather than on the fixture.

import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(HERE, 'fixtures');
const PALETTE = ['#FBF6EE', '#C0462F', '#5B4535'];
const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0').toUpperCase()).join('');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// ---------- detectors ----------
// Each takes a measurement record and returns {id, verdict, detail}.
// verdict: 'CAUGHT' (the instrument is lying and this says so), 'CLEAN' (no sign of it),
// 'N/A' (the record does not contain what this detector needs).

const detectors = [
  {
    id: 'D1-dead-axis',
    guards: 'an axis that scores a working page and a blank page the same',
    run(r) {
      if (!r.pair) return {verdict: 'N/A', detail: 'no pair'};
      const same = r.pair.axes.filter(a => r.pair.good[a] === r.pair.broken[a]);
      return same.length
        ? {verdict: 'CAUGHT', detail: 'axes that did not separate a blank page: ' + same.join(', ')}
        : {verdict: 'CLEAN', detail: 'every axis moved between the working and the blank page'};
    }
  },
  {
    id: 'D2-off-palette',
    guards: 'a sampled colour that is a blend of two elements, not a colour the page declares',
    run(r) {
      if (!r.samples) return {verdict: 'N/A', detail: 'no samples'};
      const off = r.samples.filter(s => !PALETTE.includes(s.hex));
      // a sample box that straddles an edge has no unanimous colour even when its
      // majority happens to be a real palette member: that is a blend, not a reading.
      const split = r.samples.filter(s => s.share !== undefined && s.share < 1);
      if (off.length) return {verdict: 'CAUGHT', detail: off.length + ' of ' + r.samples.length + ' samples not in the palette, e.g. ' + off[0].hex + ' at ' + off[0].x + ',' + off[0].y};
      if (split.length) return {verdict: 'CAUGHT', detail: split.length + ' sample box(es) straddle an edge (majority ' + split[0].hex + ' at ' + split[0].x + ',' + split[0].y + ' covers only ' + (100 * split[0].share).toFixed(0) + '% of the box): move the box or shrink it'};
      return {verdict: 'CLEAN', detail: r.samples.length + ' samples all palette members, unanimous boxes'};
    }
  },
  {
    id: 'D3-blank-frame',
    guards: 'a pixel diff between two frames that never rendered',
    run(r) {
      if (!r.frames) return {verdict: 'N/A', detail: 'no frames'};
      const blank = r.frames.filter(f => f.nonBgPct < 2);
      if (blank.length) return {verdict: 'CAUGHT', detail: blank.length + ' frame(s) under 2% non-background: ' + blank.map(f => f.name + ' ' + f.nonBgPct.toFixed(2) + '%').join(', ')};
      return {verdict: 'CLEAN', detail: 'both frames carry content (' + r.frames.map(f => f.nonBgPct.toFixed(1) + '%').join(' / ') + ')'};
    }
  },
  {
    id: 'D4-unsatisfiable-threshold',
    guards: 'a content threshold the page geometry can never satisfy, read afterwards as a slow load',
    run(r) {
      if (!r.threshold || !r.viewport) return {verdict: 'N/A', detail: 'no threshold'};
      const maxW = Math.min(r.threshold.maxW, r.viewport.w - 8);
      const maxH = Math.min(r.threshold.maxH, r.viewport.h - 8);
      const ok = r.threshold.w <= maxW && r.threshold.h <= maxH;
      return ok
        ? {verdict: 'CLEAN', detail: 'threshold ' + r.threshold.w + 'x' + r.threshold.h + ' fits in ' + maxW + 'x' + maxH}
        : {verdict: 'CAUGHT', detail: 'threshold ' + r.threshold.w + 'x' + r.threshold.h + ' cannot be met in ' + maxW + 'x' + maxH};
    }
  },
  {
    id: 'D5-baseline-is-candidate',
    guards: 'a delta reported against the same artifact, so "beats the live build" is trivially true',
    run(r) {
      if (!r.baselineSha || !r.candidateSha) return {verdict: 'N/A', detail: 'no pair of hashes'};
      return r.baselineSha === r.candidateSha
        ? {verdict: 'CAUGHT', detail: 'baseline and candidate are the same bytes: ' + r.candidateSha.slice(0, 12)}
        : {verdict: 'CLEAN', detail: 'distinct: ' + r.baselineSha.slice(0, 8) + ' vs ' + r.candidateSha.slice(0, 8)};
    }
  },
  {
    id: 'D6-instrument-bottleneck',
    guards: 'a frame rate that measures the audit machine rather than the build',
    run(r) {
      if (!r.perf || !r.perf.controlFps) return {verdict: 'N/A', detail: 'no control run'};
      const {controlFps, targetFps} = r.perf;
      if (controlFps >= 30) return {verdict: 'CLEAN', detail: 'ceiling ' + controlFps.toFixed(1) + ' fps is high enough for the target reading (' + targetFps.toFixed(1) + ') to be about the build'};
      // a control below 30 fps only means the instrument is limited if the target could
      // not beat it. A target that runs faster than its own control means the control was
      // a heavy page, not a ceiling, and the reading cannot be attributed either way.
      if (targetFps > controlFps * 1.3) return {verdict: 'CAUGHT', detail: 'control ran at ' + controlFps.toFixed(1) + ' fps but the target ran at ' + targetFps.toFixed(1) + ': the control was not a ceiling, so it proves nothing about the target'};
      return {verdict: 'CAUGHT', detail: 'target at ' + targetFps.toFixed(1) + ' fps sits at a ' + controlFps.toFixed(1) + ' fps ceiling: the number is the instrument, not the build'};
    }
  },
  {
    id: 'D7-happy-path-timing',
    guards: 'a test that waits for a state change, times out, and reports the elapsed time as a result',
    run(r) {
      if (r.stateBefore === undefined) return {verdict: 'N/A', detail: 'no state'};
      const changed = r.stateBefore !== r.stateAfter;
      if (!changed && r.elapsedMs >= 1000) return {verdict: 'CAUGHT', detail: 'waited ' + r.elapsedMs + ' ms and the state never moved (' + r.stateBefore + '): hung handler and missing asset look identical'};
      if (changed) return {verdict: 'CLEAN', detail: 'state moved ' + r.stateBefore + ' -> ' + r.stateAfter + ' in ' + r.elapsedMs + ' ms'};
      return {verdict: 'CLEAN', detail: 'no transition expected'};
    }
  },
  {
    id: 'D8-aggregate-hides-axis',
    guards: 'an overall score that averages away an axis the bar says can never be below 9',
    run(r) {
      if (!r.axes) return {verdict: 'N/A', detail: 'no axes'};
      const vals = Object.values(r.axes);
      const min = Math.min(...vals);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const overall = r.overall ?? mean;
      return overall > min + 2
        ? {verdict: 'CAUGHT', detail: 'overall ' + overall.toFixed(1) + ' sits ' + (overall - min).toFixed(1) + ' above the weakest axis (' + min + ')'}
        : {verdict: 'CLEAN', detail: 'overall ' + overall.toFixed(1) + ' within 2 of the weakest axis (' + min + ')'};
    }
  },
  {
    id: 'D9-mixed-provenance',
    guards: 'numbers in one report taken from different artifacts, so no single one describes what shipped',
    run(r) {
      if (!r.provenance) return {verdict: 'N/A', detail: 'no provenance'};
      const shas = [...new Set(r.provenance.map(p => p.sha))];
      return shas.length > 1
        ? {verdict: 'CAUGHT', detail: 'numbers come from ' + shas.length + ' artifacts: ' + shas.map(s => s.slice(0, 8)).join(', ')}
        : {verdict: 'CLEAN', detail: 'all numbers from ' + shas[0].slice(0, 8)};
    }
  },
  {
    id: 'D10-phantom-revert',
    guards: 'a revert that ran before the commit and did nothing, reported as reverted',
    run(r) {
      if (!r.revert) return {verdict: 'N/A', detail: 'no revert claim'};
      const {headHash, changedHash} = r.revert;
      return headHash === changedHash
        ? {verdict: 'CAUGHT', detail: 'the file at HEAD still holds the changed bytes (' + changedHash.slice(0, 8) + '): the revert never landed'}
        : {verdict: 'CLEAN', detail: 'HEAD ' + headHash.slice(0, 8) + ' is not the changed version ' + changedHash.slice(0, 8)};
    }
  },
];

// ---------- known-bad records: one per detector, each must be caught ----------
const knownBad = {
  'D1-dead-axis': {pair: {axes: ['visual', 'feedback'], good: {visual: 8, feedback: 8}, broken: {visual: 8, feedback: 4}}},
  'D2-off-palette': {samples: [{x: 100, y: 100, hex: '#8E5A3B'}]},
  'D3-blank-frame': {frames: [{name: 'after', nonBgPct: 0.0}, {name: 'before', nonBgPct: 0.0}]},
  'D4-unsatisfiable-threshold': {threshold: {w: 320, h: 320, maxW: 390, maxH: 390}, viewport: {w: 390, h: 200}},
  'D5-baseline-is-candidate': {baselineSha: 'a'.repeat(64), candidateSha: 'a'.repeat(64)},
  'D6-instrument-bottleneck': {perf: {controlFps: 4.2, targetFps: 2.5}},
  'D7-happy-path-timing': {stateBefore: 'idle', stateAfter: 'idle', elapsedMs: 5000},
  'D8-aggregate-hides-axis': {axes: {a: 9.5, b: 5.5, c: 9.0}, overall: 9.4},
  'D10-phantom-revert': {revert: {headHash: 'c'.repeat(64), changedHash: 'c'.repeat(64)}},
  'D9-mixed-provenance': {provenance: [{n: 'bytes', sha: 'a'.repeat(64)}, {n: 'dcl', sha: 'b'.repeat(64)}]}
};

// ---------- measurement ----------
async function measure(browser, file, {tap = true, samplePoints = [], viewport = {width: 390, height: 844}, throttle = 0} = {}) {
  const page = await browser.newPage();
  await page.setViewport({...viewport, deviceScaleFactor: 2});
  if (throttle) await page.emulateCPUThrottling(throttle);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 80)));
  await page.goto('file://' + file, {waitUntil: 'load'});
  await new Promise(r => setTimeout(r, 250));

  const samples = await page.evaluate(pts => {
    const c = document.querySelector('canvas');
    if (!c) return [];
    const g = c.getContext('2d');
    return pts.map(([x, y]) => {
      const d = g.getImageData(x - 1, y - 1, 3, 3).data;
      // majority colour in a 3x3 box: a box straddling an edge returns no majority
      const counts = {};
      for (let i = 0; i < d.length; i += 4) {
        const k = d[i] + ',' + d[i + 1] + ',' + d[i + 2];
        counts[k] = (counts[k] || 0) + 1;
      }
      const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      const [r, gg, b] = best[0].split(',').map(Number);
      return {x, y, hex: '#' + [r, gg, b].map(v => v.toString(16).padStart(2, '0').toUpperCase()).join(''), share: best[1] / 9};
    });
  }, samplePoints);

  const stateBefore = await page.evaluate(() => (document.getElementById('s') || {}).textContent || '');
  const fps = await page.evaluate(() => new Promise(res => {
    let n = 0;
    const t0 = performance.now();
    const tick = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(tick); else res(n * 1000 / (performance.now() - t0)); };
    requestAnimationFrame(tick);
  }));
  const statsBefore = await page.evaluate(canvasStatsInPage);
  const before = await page.screenshot({encoding: 'base64'});
  const t0 = Date.now();
  if (tap) {
    await page.click('#b').catch(() => {});
    await page.waitForFunction(() => (document.getElementById('s') || {}).textContent === 'played', {timeout: 4000}).catch(() => {});
  }
  const elapsedMs = Date.now() - t0;
  const stateAfter = await page.evaluate(() => (document.getElementById('s') || {}).textContent || '');
  const statsAfter = await page.evaluate(canvasStatsInPage);
  const after = await page.screenshot({encoding: 'base64'});
  await page.close();
  return {file, stateBefore, stateAfter, elapsedMs, samples, before, after, statsBefore, statsAfter,
          screenshotIdentical: before === after, errors, fps, viewport};
}

// exact, in-page: share of canvas pixels that are not the declared background,
// plus the palette histogram. No screenshot decoder needed and no proxy number.
const canvasStatsInPage = () => {
  const c = document.querySelector('canvas');
  if (!c) return {nonBgPct: 0, palette: {}};
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const BG = [251, 246, 238];
  let nonBg = 0;
  const palette = {};
  for (let i = 0; i < d.length; i += 4) {
    // an unpainted canvas is transparent, and the page background shows through it.
    // Ignoring alpha reads a blank canvas as 100% non-background.
    const painted = d[i + 3] !== 0;
    if (painted && (d[i] !== BG[0] || d[i + 1] !== BG[1] || d[i + 2] !== BG[2])) nonBg++;
    const k = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0').toUpperCase()).join('');
    palette[k] = (palette[k] || 0) + 1;
  }
  return {nonBgPct: 100 * nonBg / (c.width * c.height), palette};
};

const server = createServer((req, res) => {
  const f = path.join(FIX, path.basename(req.url.split('?')[0]));
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'content-type': 'text/html'});
  res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;

const require = createRequire(process.env.PUPPETEER_FROM || '/tmp/judge/package.json');
const puppeteer = require('puppeteer-core');

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu']
});

const url = f => 'http://127.0.0.1:' + port + '/' + f;
const good = await measure(browser, path.join(FIX, 'good.html'), {samplePoints: [[100, 40], [100, 120], [10, 10]]});
const broken = await measure(browser, path.join(FIX, 'broken.html'), {samplePoints: [[100, 40], [100, 120]]});
const hung = await measure(browser, path.join(FIX, 'hung.html'), {samplePoints: [[100, 100]]});
const straddle = await measure(browser, path.join(FIX, 'straddle.html'), {samplePoints: [[100, 100]]});
const short = await measure(browser, path.join(FIX, 'good.html'), {samplePoints: [[100, 40]], viewport: {width: 390, height: 200}});
const slow = await measure(browser, path.join(FIX, 'slow-control.html'), {samplePoints: [[100, 100]]});
const blankThrottled = await measure(browser, path.join(FIX, 'blank-control.html'), {tap: false, throttle: 20});
const goodThrottled = await measure(browser, path.join(FIX, 'good.html'), {samplePoints: [[100, 40]], throttle: 20});
await browser.close();
server.close();

// ---------- scores used by D1 ----------
// two ways of scoring the same pair of measurements. The naive one grades an axis by
// "does a canvas element exist", which is true of a blank page too.
const naive = r => ({canvasPresent: 8, feedback: r.stateAfter === 'played' ? 8 : 1});
const score = r => ({
  visual: r.samples.some(s => s.hex === '#C0462F') ? 8 : 2,
  feedback: r.stateAfter === 'played' ? 8 : 1,
  performance: r.elapsedMs < 1000 ? 9 : 5
});

const records = {
  'fixture:good (control)': {
    samples: good.samples,
    frames: [{name: 'before', nonBgPct: good.statsBefore.nonBgPct}, {name: 'after', nonBgPct: good.statsAfter.nonBgPct}],
    stateBefore: good.stateBefore, stateAfter: good.stateAfter, elapsedMs: good.elapsedMs,
    threshold: {w: 200, h: 200, maxW: 390, maxH: 844}, viewport: {w: 390, h: 844},
    baselineSha: sha(path.join(FIX, 'broken.html')), candidateSha: sha(path.join(FIX, 'good.html')),
    perf: {controlFps: 58, targetFps: 57},
    axes: score(good), overall: 8.3,
    provenance: [{n: 'bytes', sha: sha(path.join(FIX, 'good.html'))}],
    revert: {headHash: sha(path.join(FIX, 'broken.html')), changedHash: sha(path.join(FIX, 'good.html'))},
    pair: {axes: ['visual', 'feedback', 'performance'], good: score(good), broken: score(broken)}
  },
  'fixture:broken (blank)': {
    samples: broken.samples,
    frames: [{name: 'before', nonBgPct: broken.statsBefore.nonBgPct}, {name: 'after', nonBgPct: broken.statsAfter.nonBgPct}],
    stateBefore: broken.stateBefore, stateAfter: broken.stateAfter, elapsedMs: broken.elapsedMs,
    pair: {axes: ['visual', 'feedback', 'performance'], good: score(good), broken: score(broken)}
  },
  'record:naive scoring of good vs broken': {
    pair: {axes: ['canvasPresent', 'feedback'], good: naive(good), broken: naive(broken)}
  },
  'record:revert claim, HEAD still holds the change': {
    revert: {headHash: sha(path.join(FIX, 'good.html')), changedHash: sha(path.join(FIX, 'good.html'))}
  },
  'fixture:threshold taller than the viewport': {
    threshold: {w: 320, h: 320, maxW: 390, maxH: 390},
    viewport: {w: short.viewport.width, h: short.viewport.height}
  },
  'fixture:a page copied onto itself': {
    baselineSha: sha(path.join(FIX, 'good.html')), candidateSha: sha(path.join(FIX, 'copy-of-good.html'))
  },
  'fixture:control page heavier than the target': {
    perf: {controlFps: slow.fps, targetFps: good.fps}
  },
  'fixture:real instrument ceiling (20x CPU throttle)': {
    perf: {controlFps: blankThrottled.fps, targetFps: goodThrottled.fps}
  },
  'fixture:hung (no transition)': {
    samples: hung.samples,
    frames: [{name: 'after', nonBgPct: hung.statsAfter.nonBgPct}],
    stateBefore: hung.stateBefore, stateAfter: hung.stateAfter, elapsedMs: hung.elapsedMs
  },
  'fixture:straddle (edge sample)': {samples: straddle.samples}
};

// ---------- run ----------
let failures = 0;
console.log('detector                      self-test   fixtures');
console.log('----------------------------  ----------  ------------------------------------------');
for (const d of detectors) {
  const self = d.run(knownBad[d.id] || {});
  const selfOk = self.verdict === 'CAUGHT';
  if (!selfOk) failures++;
  const hits = [];
  for (const [name, rec] of Object.entries(records)) {
    const v = d.run(rec);
    if (v.verdict === 'CAUGHT') hits.push(name + ': ' + v.detail);
  }
  console.log(d.id.padEnd(28) + '  ' + (selfOk ? 'fires' : 'MISSED') + '      ' + (hits.length ? hits.join(' | ') : 'no hits'));
  if (!selfOk) console.log('  ! self-test: ' + self.detail);
}

// A detector that ran and returned CLEAN has not been shown to work: it has been shown
// to stay quiet. Only a CAUGHT on a real artifact counts as fired. This distinction is
// the whole point of the exercise, so the run reports it rather than counting 'applied'.
const firedLive = detectors.filter(d => Object.values(records).some(r => d.run(r).verdict === 'CAUGHT'));
const neverFired = detectors.filter(d => !firedLive.includes(d));
console.log('\ndetectors that fired on a real artifact: ' + firedLive.length + ' of ' + detectors.length);
console.log('never fired outside their known-bad record: ' + (neverFired.length ? neverFired.map(d => d.id).join(', ') : 'none'));
console.log('verdict: ' + (failures ? failures + ' detector(s) failed their own known-bad case' : 'all ten detectors fire on a known-bad record'));
console.log('note: hits on the fixtures are the point. A detector that reports no hits anywhere is a detector nobody has proved can fire.');
process.exit(failures ? 1 : 0);
