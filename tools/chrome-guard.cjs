// Why this exists: a probe killed by a tool timeout leaves its browser running, and that browser's swiftshader GPU
// process keeps spinning until someone kills it. On this box a leaked browser held 72% of a core for 2 h 21 min, and
// every wall-clock measurement taken beside it was not just slower, it was wrong: the same page measured 0.9 to 9.5 s
// beside the competitor and 5.6 to 6.0 s in seven of eight runs on a quiet box (C113c). A probe must not start
// measuring while a browser it did not launch is alive, and it must say who is in the way.
//
// Two classes are reported separately:
//   tooling browsers - launched by this box's puppeteer probes (temp profile, swiftshader flags). These refuse a run.
//   other browsers   - a Chrome that is not this tooling. These are named and warned about, not assumed harmless.
const { execSync } = require('child_process');
const TOOLING = /puppeteer_dev_chrome_profile|--use-angle=swiftshader|--enable-unsafe-swiftshader/;

function browsers() {
  let out = '';
  try { out = execSync('ps -eo pid,etimes,args --no-headers', { maxBuffer: 16 << 20 }).toString(); } catch { return []; }
  const tooling = [], other = [];
  for (const line of out.split('\n')) {
    const m = line.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/);
    if (!m) continue;
    const pid = +m[1], upS = +m[2], args = m[3];
    // Only an actual Chrome binary counts. A node script whose arguments mention puppeteer or swiftshader is the
    // launcher, not a browser, and counting it made a one-browser box report three (C113c).
    if (!/^(\/usr\/bin\/google-chrome|\/opt\/google\/chrome\/chrome)\s/.test(args)) continue;
    if (args.includes('--type=') || args.includes('crashpad')) continue; // children are counted through their browser
    (TOOLING.test(args) ? tooling : other).push({ pid, upS, args });
  }
  return { tooling, other };
}

function age(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h}h${String(m).padStart(2, '0')}m` : `${m}m${String(s % 60).padStart(2, '0')}s`;
}

// Call before the first measurement. allowBusy keeps a deliberate run possible, and says so.
function guard(allowBusy) {
  const { tooling, other } = browsers();
  for (const b of other) {
    console.error(`NOTE: a Chrome that is not this box's tooling is running: pid ${b.pid}, up ${age(b.upS)}. If it is working, the numbers will be wrong by an unknown factor.`);
  }
  if (!tooling.length) return { ok: true, tooling, other };
  const list = tooling.map(b => `pid ${b.pid} up ${age(b.upS)}`).join(', ');
  const msg = `REFUSING TO MEASURE: ${tooling.length} tooling browser(s) alive - ${list}. A killed probe leaves its browser running and its swiftshader GPU process keeps spinning; beside one, the same page measured 0.9-9.5 s where a quiet box gives 5.6-6.0 s. Close it (kill the pid) or pass --allow-busy and treat the numbers as contaminated.`;
  if (!allowBusy) { console.error(msg); process.exit(2); }
  console.error('WARNING (--allow-busy): ' + msg);
  return { ok: false, tooling, other };
}

module.exports = { browsers, guard, age };
