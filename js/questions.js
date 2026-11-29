/* Math Defenders — questions.js
   Question bank by grade: K–1, 2, 3, 4, 5 and 6. Topics follow the Arkansas
   Mathematics Standards (based on the Common Core) and are ordered by the
   modules of Eureka Math², the curriculum Bentonville Schools uses, so a class
   can practice only what it has learned so far ("Modules 1–2").
   Each question has 3 choices. Missed kinds of question come back for practice
   until the student gets one right. */
(function (MD) {
  'use strict';

  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const lcm = (a, b) => a / gcd(a, b) * b;
  const MINUS = '−';
  const neg = n => n < 0 ? MINUS + Math.abs(n) : String(n);
  const c = x => Number(x).toLocaleString('en-US');                        // 12,345
  const money = cents => '$' + (cents / 100).toFixed(2);
  const frac = (n, d) => { const k = gcd(n, d); n /= k; d /= k; return d === 1 ? String(n) : n + '/' + d; };   // simplest form
  const mixed = (n, d) => { const k = gcd(n, d); n /= k; d /= k; if (d === 1) return String(n); const w = Math.floor(n / d), r = n % d; return w ? w + ' ' + r + '/' + d : r + '/' + d; };
  const dstr = (n, p) => { let s = (n / Math.pow(10, p)).toFixed(p); if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s; };   // n hundredths (p=2) -> "0.45"
  const time = (h, m) => { while (m >= 60) { m -= 60; h++; } while (m < 0) { m += 60; h--; } h = ((h - 1) % 12 + 12) % 12 + 1; return h + ':' + String(m).padStart(2, '0'); };
  const SUP = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶' };
  const NAMES = ['Sam', 'Ava', 'Leo', 'Mia', 'Kai', 'Zoe', 'Eli', 'Ivy', 'Max', 'Ana'];
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  /* value of an answer string: "3/4", "2 1/3", "−5", "$1.25", "1,200", "45¢" */
  const fv = s => {
    s = String(s).replace(MINUS, '-').replace(/[$,¢%]/g, '').trim();
    let m = s.match(/^(-?)(\d+) (\d+)\/(\d+)$/); if (m) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
    m = s.match(/^(-?\d+)\/(\d+)$/); if (m) return m[1] / m[2];
    return /^-?[\d.]+$/.test(s) ? +s : NaN;
  };
  const notSameValue = ans => w => isNaN(fv(w)) || isNaN(fv(ans)) || Math.abs(fv(w) - fv(ans)) > 1e-9;
  const nums = (ans, spread) => (spread === 'big' ? [10, -10, 1, -1, 100, -100] : [1, -1, 2, -2, 3, -3]).map(d => ans + d);
  const S = (like, arr) => like && like.sub && arr.indexOf(like.sub) >= 0 ? like.sub : pick(arr);
  const pos = arr => arr.filter(n => n >= 0);
  const pn = d => { let n; do { n = R(1, d - 1); } while (gcd(n, d) !== 1); return n; };   // numerator in lowest terms
  /* digit that appears only once and isn't 0, so "the 2 in 8,223" can't mean two places */
  function singleDigitNumber(lo, hi) {
    for (let t = 0; t < 80; t++) {
      const n = R(lo, hi), ds = String(n).split('').reverse();
      const ok = ds.map((d, i) => i).filter(i => ds[i] !== '0' && ds.filter(x => x === ds[i]).length === 1);
      if (ok.length) { const i = pick(ok); return { n, i, d: +ds[i], v: +ds[i] * Math.pow(10, i) }; }
    }
    return { n: lo + 1, i: 0, d: (lo + 1) % 10, v: (lo + 1) % 10 };
  }
  const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];

  /* ---------- reusable kinds ---------- */
  function multFacts(like, A, B, sub) {
    const a = like && like.a !== undefined && Math.random() < 0.6 ? like.a : pick(A), b = like && like.b !== undefined && Math.random() < 0.6 ? like.b : pick(B), p = a * b;
    const wrong = [a * (b + 1), a * Math.max(0, b - 1), (a + 1) * b, p + 1, p > 0 ? p - 1 : 2, a + b].filter(v => v !== p).map(String);
    if (sub === 'array') return { sub, a, b, text: a + ' rows of ' + b + ' = ?', answer: String(p), wrong, key: a + ' × ' + b };
    if (sub === 'groups') { const thing = pick(['bags with ' + b + ' marbles each', 'boxes with ' + b + ' crayons each', 'teams with ' + b + ' players each']); return { sub, a, b, text: a + ' ' + thing + '. How many in all?', answer: String(p), wrong, key: a + ' × ' + b }; }
    if (sub === 'missing' && a > 0) return { sub, a, b, text: a + ' × ? = ' + p, answer: String(b), wrong: pos([b + 1, b - 1, b + 2, a === b ? b + 3 : a]).filter(n => n !== b).map(String), key: a + ' × ? = ' + p };
    if (sub === 'divide' && a > 0) return { sub, a, b, text: p + ' ÷ ' + a + ' = ?', answer: String(b), wrong: pos([b + 1, b - 1, b + 2, a === b ? b + 3 : a]).filter(n => n !== b).map(String), key: p + ' ÷ ' + a };
    if (sub === 'family' && b > 0) return { sub, a, b, text: 'If ' + a + ' × ' + b + ' = ' + p + ', then ' + p + ' ÷ ' + b + ' = ?', answer: String(a), wrong: pos([a + 1, a - 1, a + 2, b === a ? a + 3 : b]).filter(n => n !== a).map(String), key: p + ' ÷ ' + b };
    return { sub: sub === 'times' || sub === 'missing' || sub === 'divide' || sub === 'family' ? sub : 'times', a, b, text: a + ' × ' + b + ' = ?', answer: String(p), wrong, key: a + ' × ' + b };
  }
  function compareSign(a, b, fmt) { fmt = fmt || String; const ans = a < b ? '<' : a > b ? '>' : '='; return { sub: 'sign', text: fmt(a) + '  ?  ' + fmt(b), answer: ans, wrong: ['<', '>', '='].filter(s => s !== ans), key: 'compare', fixed: ['<', '>', '='] }; }
  function placeValue(lo, hi) {
    const q = singleDigitNumber(lo, hi);
    return { sub: 'value', text: 'What is the value of the ' + q.d + ' in ' + c(q.n) + '?', answer: c(q.v), wrong: [q.v * 10, q.v / 10, q.v * 100, q.v / 100, q.d, q.d * 1000].filter(x => x !== q.v && x >= 1 && Number.isInteger(x) && x <= hi * 10).map(c), key: 'value in ' + PLACES[q.i] };
  }
  function addSub(sub, A, B, carry) {      // A,B = [lo,hi]; carry: force regrouping in the ones
    if (sub === 'add') {
      let a = R(A[0], A[1]), b = R(B[0], B[1]);
      if (carry && (a % 10) + (b % 10) < 10) b = Math.min(B[1], b - (b % 10) + (10 - (a % 10)) + R(0, Math.min(8, a % 10)));
      const s = a + b, big = s >= 1000;
      return { sub, text: c(a) + ' + ' + c(b) + ' = ?', answer: c(s), wrong: [s - 10, s + 10, big ? s + 1000 : s + 100, big ? s - 1000 : s - 100, s + 1].filter(v => v > 0 && v !== s).map(c), key: 'add ' + String(a).length + '-digit' };
    }
    let a = R(A[0], A[1]), b = R(B[0], Math.min(B[1], a - 1));
    if (carry && (a % 10) >= (b % 10) && a - b > 10) { const nb = b - (b % 10) + Math.min(9, (a % 10) + R(1, 3)); if (nb < a && nb >= B[0]) b = nb; }
    const d = a - b, big = a >= 1000;
    return { sub: 'sub', text: c(a) + ' ' + MINUS + ' ' + c(b) + ' = ?', answer: c(d), wrong: [d + 10, d - 10, big ? d + 1000 : d + 100, big ? d - 1000 : d - 100, a + b].filter(v => v > 0 && v !== d).map(c), key: 'subtract ' + String(a).length + '-digit' };
  }
  function roundTo(n, u) { return Math.floor(n / u + 0.5) * u; }
  function rounding(sub, units) {
    const u = units[sub] || units[Object.keys(units)[0]], n = R(u.lo, u.hi), ans = roundTo(n, u.to);
    const name = u.to === 10 ? '10' : c(u.to);
    return { sub, text: 'Round ' + c(n) + ' to the nearest ' + name, answer: c(ans), wrong: [ans - u.to, ans + u.to, roundTo(n, u.to * 10), roundTo(n, u.to / 10 >= 1 ? u.to / 10 : 1), n].filter(v => v !== ans && v > 0).map(c), key: 'round to ' + name };
  }
  function areaRect(sub, lo, hi) {
    const w = R(lo, hi), h = R(lo, hi);
    if (sub === 'area') return { sub, text: 'Rectangle ' + w + ' by ' + h + '. Area?', answer: String(w * h), wrong: [2 * (w + h), w + h, w * h + w, w * h - h].filter(v => v !== w * h).map(String), key: 'area' };
    if (sub === 'perim') return { sub, text: 'Rectangle ' + w + ' by ' + h + '. Perimeter?', answer: String(2 * (w + h)), wrong: [w * h, w + h, 2 * w + h, 2 * (w + h) + 2].filter(v => v !== 2 * (w + h)).map(String), key: 'perimeter' };
    if (sub === 'square') { const s = R(lo, hi), area = Math.random() < 0.5, v = area ? s * s : 4 * s; return { sub, text: 'Square with sides of ' + s + '. ' + (area ? 'Area?' : 'Perimeter?'), answer: String(v), wrong: [area ? 4 * s : s * s, s * 2, v + s, v + 1].filter(x => x !== v && x > 0).map(String), key: 'square' }; }
    if (sub === 'pside') { const P = 2 * (w + h); return { sub, text: 'Rectangle perimeter is ' + P + ', one side is ' + w + '. Other side?', answer: String(h), wrong: [P - w, P / 2, h + 1, P - 2 * w].filter(v => v !== h && v > 0).map(String), key: 'side from perimeter' }; }
    return { sub: 'side', text: 'Area is ' + (w * h) + ', one side is ' + w + '. Other side?', answer: String(h), wrong: pos([h + 1, h - 1, w * h - w, h + 2]).filter(v => v > 0 && v !== h).map(String), key: 'side from area' };
  }

  const CATS = [
    /* ======================= Grades K–1 ======================= */
    { id: 'kcount', band: 'k1', unit: 1, name: 'Counting to 10', gen(like) {
      const sub = S(like, ['stars', 'after', 'before']);
      if (sub === 'after') { const n = R(0, 9); return { sub, text: 'What number comes after ' + n + '?', answer: String(n + 1), wrong: pos([n, n + 2, n - 1, n + 3]).map(String), key: 'after ' + n }; }
      if (sub === 'before') { const n = R(1, 10); return { sub, text: 'What number comes just before ' + n + '?', answer: String(n - 1), wrong: pos([n, n + 1, n - 2, n + 2]).map(String), key: 'before ' + n }; }
      const n = R(1, 10); return { sub, text: 'How many stars?  ' + '★'.repeat(n), answer: String(n), wrong: pos([n + 1, n - 1, n + 2, n - 2]).filter(v => v > 0).map(String), key: 'count ' + n };
    } },
    { id: 'kcompare', band: 'k1', unit: 1, name: 'Comparing Numbers to 10', gen(like) {
      const sub = S(like, ['more', 'less']); let a = R(0, 10), b = R(0, 10); while (b === a) b = R(0, 10);
      const ans = sub === 'more' ? Math.max(a, b) : Math.min(a, b);
      return { sub, text: 'Which is ' + sub + ': ' + a + ' or ' + b + '?', answer: String(ans), wrong: [String(a === ans ? b : a), 'Same'], key: sub + ' within 10' };
    } },
    { id: 'kaddsub', band: 'k1', unit: 2, name: 'Add & Subtract within 10', gen(like) {
      const sub = S(like, ['add', 'sub', 'story']);
      if (sub === 'add') { const a = R(0, 9), b = R(1, 10 - a), s = a + b; return { sub, text: a + ' + ' + b + ' = ?', answer: String(s), wrong: pos([s + 1, s - 1, s + 2, Math.abs(a - b)]).filter(v => v !== s).map(String), key: a + ' + ' + b }; }
      if (sub === 'sub') { const a = R(2, 10), b = R(1, a), d = a - b; return { sub, text: a + ' ' + MINUS + ' ' + b + ' = ?', answer: String(d), wrong: pos([d + 1, d - 1, d + 2, a + b > 10 ? d + 3 : a + b]).filter(v => v !== d).map(String), key: a + ' − ' + b }; }
      const who = pick(NAMES);
      if (Math.random() < 0.5) { const a = R(1, 7), b = R(1, 10 - a); return { sub, text: who + ' has ' + a + ' shells and finds ' + b + ' more. How many now?', answer: String(a + b), wrong: pos([a + b + 1, a + b - 1, Math.abs(a - b)]).filter(v => v !== a + b).map(String), key: 'story add' }; }
      const a = R(3, 10), b = R(1, a - 1); return { sub, text: who + ' has ' + a + ' stickers and gives away ' + b + '. How many left?', answer: String(a - b), wrong: pos([a - b + 1, a - b - 1, a + b]).filter(v => v !== a - b).map(String), key: 'story subtract' };
    } },
    { id: 'kmake10', band: 'k1', unit: 2, name: 'Make 10 & Number Partners', gen(like) {
      const sub = S(like, ['bond', 'pair', 'part']);
      if (sub === 'pair') {
        const a = R(1, 9), ans = a + ' + ' + (10 - a);
        const wrong = [a + ' + ' + (9 - a), a + ' + ' + (11 - a), (a + 1) + ' + ' + (10 - a), (a === 1 ? 2 : a - 1) + ' + ' + (10 - a)].filter(s => s !== ans && s.indexOf('+ 0') < 0);
        return { sub, text: 'Which pair makes 10?', answer: ans, wrong, key: 'pair ' + a + '+' + (10 - a) };
      }
      if (sub === 'part') { const n = R(3, 10), a = R(1, n - 1), b = n - a; return { sub, text: n + ' = ' + a + ' + ?', answer: String(b), wrong: pos([b + 1, b - 1, n, n + a > 12 ? b + 2 : n + a]).filter(v => v !== b).map(String), key: 'partners of ' + n }; }
      const a = like && like.a !== undefined && Math.random() < 0.5 ? like.a : R(0, 10);
      return { sub: 'bond', a, text: a + ' + ? = 10', answer: String(10 - a), wrong: pos([11 - a, 9 - a, 12 - a, 8 - a]).filter(v => v <= 10).map(String), key: a + ' + ? = 10' };
    } },
    { id: 'kteens', band: 'k1', unit: 3, name: 'Teen Numbers & Counting to 100', gen(like) {
      const sub = S(like, ['ten', 'howmany', 'after', 'tens']);
      if (sub === 'ten') { const k = R(1, 9); return { sub, text: '10 + ' + k + ' = ?', answer: String(10 + k), wrong: [k, 10 + k + 1, 10 + k - 1, 20 + k].filter(v => v !== 10 + k).map(String), key: '10 + ' + k }; }
      if (sub === 'howmany') { const k = R(1, 9), n = 10 + k; return { sub, text: n + ' is 10 and how many more?', answer: String(k), wrong: [k + 1, k - 1 || 10, n, 1].filter(v => v !== k && v >= 0).map(String), key: 'teen ' + n }; }
      if (sub === 'tens') { const s = R(1, 6) * 10; return { sub, text: 'Count by tens: ' + s + ', ' + (s + 10) + ', ' + (s + 20) + ', ?', answer: String(s + 30), wrong: [s + 21, s + 40, s + 25, s + 31].map(String), key: 'count by tens' }; }
      const n = R(11, 98); return { sub, text: 'What number comes after ' + n + '?', answer: String(n + 1), wrong: [n - 1, n + 10, n + 2, (n + 1) % 10 === 0 ? n + 1 - 10 : n + 11].filter(v => v !== n + 1 && v > 0).map(String), key: 'count to 100' };
    } },
    { id: 'g1addsub', band: 'k1', unit: 4, name: 'Add & Subtract within 20', gen(like) {
      const sub = S(like, ['add', 'sub', 'three', 'story']);
      if (sub === 'add') { const a = R(2, 12), b = R(2, 20 - a), s = a + b; return { sub, text: a + ' + ' + b + ' = ?', answer: String(s), wrong: pos([s + 1, s - 1, s + 2, s - 10 > 0 ? s - 10 : s + 10]).map(String), key: a + ' + ' + b }; }
      if (sub === 'three') { const a = R(1, 8), b = R(1, 8), cc = R(1, Math.max(1, Math.min(8, 20 - a - b))), s = a + b + cc; return { sub, text: a + ' + ' + b + ' + ' + cc + ' = ?', answer: String(s), wrong: nums(s).filter(v => v > 0).map(String), key: 'three addends' }; }
      if (sub === 'story') {
        const who = pick(NAMES);
        if (Math.random() < 0.5) { const a = R(5, 12), b = R(3, 20 - a); return { sub, text: who + ' has ' + a + ' shells and finds ' + b + ' more. How many now?', answer: String(a + b), wrong: pos(nums(a + b).concat([Math.abs(a - b)])).map(String), key: 'story add' }; }
        const a = R(11, 20), b = R(2, a - 2); return { sub, text: who + ' has ' + a + ' stickers and gives away ' + b + '. How many left?', answer: String(a - b), wrong: pos(nums(a - b).concat([a + b])).map(String), key: 'story subtract' };
      }
      const a = R(11, 20), b = R(2, 9), d = a - b; return { sub: 'sub', text: a + ' ' + MINUS + ' ' + b + ' = ?', answer: String(d), wrong: pos([d + 1, d - 1, d + 2, d + 10 <= 20 ? d + 10 : d - 2]).map(String), key: a + ' − ' + b };
    } },
    { id: 'g1missing', band: 'k1', unit: 4, name: 'Missing Numbers to 20', gen(like) {
      const sub = S(like, ['missing', 'after', 'minus']);
      if (sub === 'after') { const sum = R(8, 20), a = R(1, sum - 1); return { sub, text: a + ' + ? = ' + sum, answer: String(sum - a), wrong: pos(nums(sum - a).concat([sum + a])).filter(v => v > 0).map(String), key: a + ' + ? = ' + sum }; }
      if (sub === 'minus') { const a = R(8, 20), b = R(1, a - 1); return { sub, text: a + ' ' + MINUS + ' ? = ' + (a - b), answer: String(b), wrong: pos(nums(b)).filter(n => n > 0 && n <= a && n !== b).map(String), key: a + ' − ? = ' + (a - b) }; }
      const sum = like && like.sum ? like.sum : R(8, 20), a = R(1, sum - 1);
      return { sub: 'missing', sum, text: '? + ' + a + ' = ' + sum, answer: String(sum - a), wrong: pos(nums(sum - a)).filter(v => v > 0).map(String), key: '? + ' + a + ' = ' + sum };
    } },
    { id: 'g1tens', band: 'k1', unit: 5, name: 'Tens & Ones', gen(like) {
      const sub = S(like, ['build', 'tensin', 'more', 'less']);
      const t = R(1, 9), o = R(0, 9), n = t * 10 + o;
      if (sub === 'tensin') return { sub, text: 'How many tens are in ' + n + '?', answer: String(t), wrong: [o === t ? t + 2 : o, t + 1, t - 1 > 0 ? t - 1 : t + 3, n].filter(v => v !== t).map(String), key: 'tens in a number' };
      if (sub === 'more') { const m = R(10, 89); return { sub, text: 'What is 10 more than ' + m + '?', answer: String(m + 10), wrong: [m + 1, m + 20, m - 10 > 0 ? m - 10 : m + 2].map(String), key: '10 more' }; }
      if (sub === 'less') { const m = R(20, 99); return { sub, text: 'What is 10 less than ' + m + '?', answer: String(m - 10), wrong: [m - 1, m + 10, m - 20 > 0 ? m - 20 : m - 2].map(String), key: '10 less' }; }
      return { sub: 'build', text: t + (t === 1 ? ' ten' : ' tens') + ' and ' + o + (o === 1 ? ' one' : ' ones') + ' = ?', answer: String(n), wrong: [o * 10 + t, t + o, n + 10, n + 1].filter(v => v !== n && v > 0).map(String), key: 'tens and ones' };
    } },
    { id: 'g1compare', band: 'k1', unit: 5, name: 'Comparing Numbers to 100', gen(like) {
      const sub = S(like, ['sign', 'greatest', 'least']);
      if (sub === 'greatest' || sub === 'least') {
        const set = new Set(); while (set.size < 3) set.add(R(10, 99));
        const ns = [...set], ans = sub === 'greatest' ? Math.max(...ns) : Math.min(...ns);
        return { sub, text: 'Which number is ' + sub + '?', answer: String(ans), wrong: ns.filter(n => n !== ans).map(String), key: sub + ' of three' };
      }
      const a = R(10, 99); let b = Math.random() < 0.15 ? a : R(10, 99);
      if (b !== a && Math.random() < 0.4 && a % 10 !== Math.floor(a / 10) && a % 10) b = +(String(a).split('').reverse().join(''));
      return compareSign(a, b);
    } },
    { id: 'g1add100', band: 'k1', unit: 6, name: 'Adding Tens & Ones to 100', gen(like) {
      const sub = S(like, ['add1', 'addtens', 'subtens']);
      if (sub === 'addtens') { const a = R(11, 69), t = R(1, Math.floor((99 - a) / 10)) * 10, s = a + t; return { sub, text: a + ' + ' + t + ' = ?', answer: String(s), wrong: [a + t / 10, s + 10, s - 1, s + 1].filter(v => v !== s && v > 0).map(String), key: 'add tens' }; }
      if (sub === 'subtens') { const a = R(3, 9) * 10, b = R(1, a / 10 - 1) * 10, d = a - b; return { sub, text: a + ' ' + MINUS + ' ' + b + ' = ?', answer: String(d), wrong: pos([d + 10, d - 10, a + b, d + 1]).filter(v => v > 0 && v !== d).map(String), key: 'subtract tens' }; }
      const a = R(12, 89), b = R(2, 9), s = a + b; return { sub: 'add1', text: a + ' + ' + b + ' = ?', answer: String(s), wrong: [s + 10, s - 10, s + 1, s - 1].filter(v => v > 0 && v !== s).map(String), key: '2-digit + 1-digit' };
    } },

    /* ======================= Grade 2 ======================= */
    { id: 'g2place', band: 'g2', unit: 1, name: 'Place Value to 1,000', gen(like) {
      const sub = S(like, ['build', 'value', 'expanded', 'skip']);
      if (sub === 'build') { const h = R(1, 9), t = R(0, 9), o = R(0, 9), n = h * 100 + t * 10 + o; return { sub, text: h + (h === 1 ? ' hundred + ' : ' hundreds + ') + t + (t === 1 ? ' ten + ' : ' tens + ') + o + (o === 1 ? ' one' : ' ones'), answer: String(n), wrong: [h * 100 + o * 10 + t, h * 10 + t * 100 + o, n + 10, n + 100, n - 10, n - 100].filter(v => v !== n && v < 1000 && v > 0).map(String), key: 'build a number' }; }
      if (sub === 'expanded') { const h = R(1, 9), t = R(1, 9), o = R(1, 9), n = h * 100 + t * 10 + o; return { sub, text: 'Which number is ' + (h * 100) + ' + ' + (t * 10) + ' + ' + o + '?', answer: String(n), wrong: [h * 100 + o * 10 + t, h + t + o, h * 10 + t * 100 + o, n + 100].filter(v => v !== n).map(String), key: 'expanded form' }; }
      if (sub === 'skip') { const step = pick([5, 10, 100]), s = step === 100 ? R(1, 5) * 100 : step === 10 ? R(1, 60) * 10 : R(2, 30) * 5; return { sub, text: 'Skip count by ' + step + 's: ' + s + ', ' + (s + step) + ', ' + (s + 2 * step) + ', ?', answer: String(s + 3 * step), wrong: [s + 2 * step + 1, s + 4 * step, s + 3 * step + (step === 5 ? 10 : 5)].map(String), key: 'skip count by ' + step }; }
      return placeValue(100, 999);
    } },
    { id: 'g2compare', band: 'g2', unit: 1, name: 'Comparing Numbers to 1,000', gen() {
      const a = R(100, 999); let b = Math.random() < 0.12 ? a : Math.random() < 0.6 ? Math.floor(a / 100) * 100 + R(0, 99) : R(100, 999);
      return compareSign(a, b);
    } },
    { id: 'g2facts', band: 'g2', unit: 2, name: 'Fast Facts within 20', gen(like) {
      const sub = S(like, ['add', 'sub']);
      if (sub === 'add') { const a = R(2, 9), b = R(2, 9), s = a + b; return { sub, text: a + ' + ' + b + ' = ?', answer: String(s), wrong: [s + 1, s - 1, s + 2, s - 2].map(String), key: a + ' + ' + b }; }
      const b = R(2, 9), a = b + R(2, 9), d = a - b; return { sub, text: a + ' ' + MINUS + ' ' + b + ' = ?', answer: String(d), wrong: pos([d + 1, d - 1, d + 2, a + b <= 20 ? a + b : d - 2]).filter(v => v !== d).map(String), key: a + ' − ' + b };
    } },
    { id: 'g2addsub', band: 'g2', unit: 2, name: 'Add & Subtract within 200', gen(like) {
      const sub = S(like, ['add', 'sub', 'sub2']);
      if (sub === 'add') return Object.assign(addSub('add', [25, 99], [15, 99], true), { sub });
      if (sub === 'sub2') return Object.assign(addSub('sub', [31, 99], [12, 89], true), { sub });
      return addSub('sub', [101, 200], [15, 99], true);
    } },
    { id: 'g2shapes', band: 'g2', unit: 3, name: 'Shapes & Equal Parts', gen(like) {
      const sub = S(like, ['sides', 'partname', 'howmany']);
      if (sub === 'sides') { const sh = pick([['triangle', 3], ['quadrilateral', 4], ['pentagon', 5], ['hexagon', 6]]); return { sub, text: 'How many sides does a ' + sh[0] + ' have?', answer: String(sh[1]), wrong: [3, 4, 5, 6, 8].filter(v => v !== sh[1]).map(String), key: 'sides of a ' + sh[0] }; }
      const parts = pick([[2, 'half', 'halves'], [3, 'third', 'thirds'], [4, 'fourth', 'fourths']]);
      if (sub === 'howmany') return { sub, text: 'How many ' + parts[2] + ' make one whole?', answer: String(parts[0]), wrong: [2, 3, 4, 1].filter(v => v !== parts[0]).map(String), key: parts[2] + ' in a whole' };
      const thing = pick(['sandwich', 'pizza', 'pie', 'cake']);
      return { sub: 'partname', text: 'A ' + thing + ' is cut into ' + parts[0] + ' equal parts. Each part is called a ___.', answer: parts[1], wrong: ['half', 'third', 'fourth'].filter(w => w !== parts[1]), key: 'name the equal parts', fixed: ['half', 'third', 'fourth'] };
    } },
    { id: 'g2time', band: 'g2', unit: 3, name: 'Telling Time', gen(like) {
      const sub = S(like, ['half', 'quarter', 'after']);
      if (sub === 'half') { const h = R(1, 12); return { sub, text: 'What time is half past ' + h + '?', answer: time(h, 30), wrong: [time(h, 50), time(h + 1, 30), time(h, 15), time(h - 1, 30)].map(String), key: 'half past' }; }
      if (sub === 'quarter') { const h = R(1, 12); return { sub, text: 'What time is quarter past ' + h + '?', answer: time(h, 15), wrong: [time(h, 25), time(h, 45), time(h, 30), time(h + 1, 15)], key: 'quarter past' }; }
      const h = R(1, 12), m = R(0, 11) * 5, add = pick([5, 10, 15, 20, 25, 30]), ans = time(h, m + add);
      return { sub: 'after', text: 'What time is ' + add + ' minutes after ' + time(h, m) + '?', answer: ans, wrong: [time(h, m + add + 5), time(h, m + add - 5), time(h + 1, m + add), time(h, m + add + 10)].filter(s => s !== ans), key: 'minutes after' };
    } },
    { id: 'g2addsub1k', band: 'g2', unit: 4, name: 'Add & Subtract within 1,000', gen(like) {
      const sub = S(like, ['add', 'sub', 'more']);
      if (sub === 'more') { const step = pick([10, 100]), n = R(120, 880), less = Math.random() < 0.4, v = less ? n - step : n + step; return { sub, text: 'What is ' + step + (less ? ' less than ' : ' more than ') + n + '?', answer: String(v), wrong: [less ? n - (110 - step) : n + (110 - step), less ? n + step : n - step, less ? n - 1 : n + 1].map(String), key: step + (less ? ' less' : ' more') }; }
      if (sub === 'add') return addSub('add', [115, 589], [108, 399], true);
      return addSub('sub', [402, 950], [118, 850], true);
    } },
    { id: 'g2money', band: 'g2', unit: 5, name: 'Coins & Bills', gen(like) {
      const sub = S(like, ['coins', 'make1', 'spend', 'bills']);
      if (sub === 'coins') {
        const q = R(0, 3), d = R(0, 4), n = R(0, 3), p = R(0, 4); let tot = q * 25 + d * 10 + n * 5 + p;
        const parts = [[q, 'quarter'], [d, 'dime'], [n, 'nickel'], [p, 'penn']].filter(x => x[0]).map(x => x[0] + ' ' + x[1] + (x[1] === 'penn' ? (x[0] === 1 ? 'y' : 'ies') : x[0] === 1 ? '' : 's'));
        if (parts.length < 2) return this.gen({ sub });
        if (tot > 99) return this.gen({ sub });
        const list = parts.length > 2 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts.join(' and ');
        return { sub, text: 'How many cents is ' + list + '?', answer: tot + '¢', wrong: [tot + 5, tot - 5, tot + 10, q + d + n + p].filter(v => v > 0 && v !== tot).map(v => v + '¢'), key: 'count coins' };
      }
      if (sub === 'make1') { const coin = pick([['dimes', 10], ['nickels', 20], ['quarters', 4], ['pennies', 100]]); return { sub, text: 'How many ' + coin[0] + ' make $1?', answer: String(coin[1]), wrong: [4, 5, 10, 20, 25, 100].filter(v => v !== coin[1]).map(String), key: coin[0] + ' in a dollar' }; }
      if (sub === 'bills') { const t = R(1, 2), f = R(0, 3), o = R(1, 4), tot = t * 10 + f * 5 + o; const list = [t + ' ten-dollar bill' + (t > 1 ? 's' : '')].concat(f ? [f + ' five-dollar bill' + (f > 1 ? 's' : '')] : []).concat([o + ' one-dollar bill' + (o > 1 ? 's' : '')]); return { sub, text: 'How many dollars is ' + list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] + '?', answer: '$' + tot, wrong: [tot + 5, tot - 1, tot + 1, t + f + o].filter(v => v > 0 && v !== tot).map(v => '$' + v), key: 'count bills' }; }
      const have = R(5, 19) * 5, spend = R(2, have / 5 - 1) * 5, left = have - spend;
      return { sub: 'spend', text: 'You have ' + have + '¢ and spend ' + spend + '¢. How much is left?', answer: left + '¢', wrong: [left + 10, left - 5, have + spend > 100 ? left + 5 : have + spend].filter(v => v > 0 && v !== left).map(v => v + '¢'), key: 'spend cents' };
    } },
    { id: 'g2measure', band: 'g2', unit: 5, name: 'Measuring Length', gen(like) {
      const sub = S(like, ['units', 'longer', 'total']);
      if (sub === 'units') { const u = pick([['foot', 'inches', 12], ['yard', 'feet', 3], ['meter', 'centimeters', 100]]); return { sub, text: '1 ' + u[0] + ' = how many ' + u[1] + '?', answer: String(u[2]), wrong: [3, 10, 12, 36, 100].filter(v => v !== u[2]).map(String), key: u[1] + ' in a ' + u[0] }; }
      if (sub === 'total') { const a = R(12, 48), b = R(11, 45); return { sub, text: 'Two sticks are ' + a + ' cm and ' + b + ' cm long. How many cm in all?', answer: String(a + b), wrong: [a + b + 10, Math.abs(a - b), a + b - 1].filter(v => v !== a + b).map(String), key: 'total length' }; }
      const b = R(12, 45), a = b + R(5, 40);
      return { sub: 'longer', text: 'A red ribbon is ' + a + ' inches. A blue ribbon is ' + b + ' inches. How many inches longer is the red one?', answer: String(a - b), wrong: [a + b, a - b + 10, a - b - 1].filter(v => v > 0 && v !== a - b).map(String), key: 'how much longer' };
    } },
    { id: 'g2groups', band: 'g2', unit: 6, name: 'Equal Groups & Arrays', gen(like) {
      const sub = S(like, ['rep', 'array', 'groups']);
      const a = R(2, 5), b = R(2, 5), p = a * b;
      const wrong = [p + b, p - b, a + b, p + 1].filter(v => v !== p && v > 0).map(String);
      if (sub === 'rep') return { sub, text: Array(a).fill(b).join(' + ') + ' = ?', answer: String(p), wrong, key: 'repeated addition' };
      if (sub === 'groups') return { sub, text: a + ' ' + pick(['bags', 'plates', 'boxes']) + ' with ' + b + ' ' + pick(['apples', 'cookies', 'toys']) + ' each. How many in all?', answer: String(p), wrong, key: 'equal groups' };
      return { sub: 'array', text: a + ' rows of ' + b + ' = ?', answer: String(p), wrong, key: 'arrays' };
    } },
    { id: 'g2evenodd', band: 'g2', unit: 6, name: 'Even & Odd', gen(like) {
      const sub = S(like, ['even', 'odd', 'double']);
      if (sub === 'double') { const a = R(2, 10); return { sub, text: a + ' + ' + a + ' = ?', answer: String(2 * a), wrong: [2 * a + 1, 2 * a - 1, a + 2, 2 * a + 2].filter(v => v !== 2 * a).map(String), key: 'doubles' }; }
      const want = sub === 'even' ? 0 : 1, ans = R(1, 10) * 2 - (want ? 1 : 0), others = new Set();
      while (others.size < 2) { const x = R(1, 10) * 2 - (want ? 0 : 1); if (x !== ans) others.add(x); }
      return { sub, text: 'Which number is ' + sub + '?', answer: String(ans), wrong: [...others].map(String), key: sub + ' numbers' };
    } },

    /* ======================= Grade 3 ======================= */
    { id: 'g3mult1', band: 'g3', unit: 1, name: '× and ÷ with 2, 3, 4, 5 and 10', gen(like) {
      const sub = S(like, ['times', 'array', 'groups', 'missing', 'divide', 'family']);
      return multFacts(like, [2, 3, 4, 5, 10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], sub);
    } },
    { id: 'g3round', band: 'g3', unit: 2, name: 'Rounding to 10 and 100', gen(like) {
      const sub = S(like, ['ten', 'hundred']);
      return rounding(sub, { ten: { lo: 11, hi: 994, to: 10 }, hundred: { lo: 110, hi: 949, to: 100 } });
    } },
    { id: 'g3addsub', band: 'g3', unit: 2, name: 'Add & Subtract within 1,000', gen(like) {
      const sub = S(like, ['add', 'sub', 'estimate']);
      if (sub === 'estimate') {
        const r = () => { let n; do { n = R(110, 480); } while (n % 100 === 50); return n; };
        const a = r(), b = r(), ans = roundTo(a, 100) + roundTo(b, 100);
        return { sub, text: 'Round to the nearest 100, then add: ' + a + ' + ' + b + ' ≈ ?', answer: String(ans), wrong: [ans + 100, ans - 100, a + b, roundTo(a + b, 10)].filter(v => v !== ans && v > 0).map(String), key: 'estimate a sum' };
      }
      if (sub === 'add') return addSub('add', [115, 589], [108, 399], true);
      return addSub('sub', [402, 950], [118, 850], true);
    } },
    { id: 'g3mult2', band: 'g3', unit: 3, name: '× and ÷ with 0, 1, 6, 7, 8 and 9', gen(like) {
      const sub = S(like, ['times', 'missing', 'divide', 'family']);
      if (sub === 'times') return multFacts(like, [0, 1, 6, 7, 8, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'times');
      return multFacts(like, [1, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], sub);
    } },
    { id: 'g3tens', band: 'g3', unit: 3, name: 'Multiply by Multiples of 10', gen(like) {
      const sub = S(like, ['times', 'missing']);
      const a = R(2, 9), m = R(1, 9) * 10, p = a * m;
      if (sub === 'missing') return { sub, text: a + ' × ? = ' + p, answer: String(m), wrong: [m / 10, m + 10, m * 10, m - 10].filter(v => v > 0 && v !== m).map(String), key: a + ' × ? (tens)' };
      return { sub: 'times', text: a + ' × ' + m + ' = ?', answer: String(p), wrong: [a * m / 10, p * 10, p + m, p - 10].filter(v => v > 0 && v !== p).map(String), key: a + ' × tens' };
    } },
    { id: 'g3twostep', band: 'g3', unit: 3, name: 'Two-Step Word Problems', gen(like) {
      const sub = S(like, ['giveaway', 'extra', 'share']), who = pick(NAMES);
      if (sub === 'giveaway') { const a = R(3, 9), b = R(4, 9), g = R(2, a * b - 5), v = a * b - g; return { sub, text: who + ' has ' + a + ' boxes of ' + b + ' crayons and gives away ' + g + ' crayons. How many crayons are left?', answer: String(v), wrong: pos([a * b + g, a * b, a + b - g, v + b]).filter(x => x > 0 && x !== v).map(String), key: 'multiply then subtract' }; }
      if (sub === 'extra') { const a = R(3, 9), b = R(3, 9), e = R(2, 9), v = a * b + e; return { sub, text: 'A room has ' + a + ' rows of ' + b + ' chairs and ' + e + ' more chairs. How many chairs?', answer: String(v), wrong: [a * b, a + b + e, a * (b + e), v + 1].filter(x => x !== v).map(String), key: 'multiply then add' }; }
      const k = R(2, 9), q = R(2, 9), m = R(2, 9), tot = k * q; return { sub: 'share', text: tot + ' stickers are shared equally by ' + k + ' kids. Then each kid gets ' + m + ' more. How many does each kid have now?', answer: String(q + m), wrong: [q, tot + m, q * m, q + m + 1].filter(x => x !== q + m).map(String), key: 'divide then add' };
    } },
    { id: 'g3area', band: 'g3', unit: 4, name: 'Area', gen(like) {
      const sub = S(like, ['area', 'side', 'squares', 'combo']);
      if (sub === 'squares') { const r = R(2, 9), k = R(2, 9); return { sub, text: 'A rectangle is covered by ' + r + ' rows of ' + k + ' unit squares. What is its area in square units?', answer: String(r * k), wrong: [r + k, 2 * (r + k), r * k + k].filter(v => v !== r * k).map(String), key: 'area from unit squares' }; }
      if (sub === 'combo') { const a = R(2, 6), b = R(2, 6), d = R(2, 6), e = R(2, 6), v = a * b + d * e; return { sub, text: 'A shape is made of a ' + a + ' by ' + b + ' rectangle and a ' + d + ' by ' + e + ' rectangle. Total area?', answer: String(v), wrong: [a * b * d * e > 200 ? v + a : a * b * d * e, a + b + d + e, v + 2, (a + d) * (b + e)].filter(x => x !== v).map(String), key: 'area of joined rectangles' }; }
      return areaRect(sub === 'side' ? 'side' : 'area', 2, 10);
    } },
    { id: 'g3frac', band: 'g3', unit: 5, name: 'Fractions as Numbers', gen(like) {
      const sub = S(like, ['shaded', 'whole', 'line']), D = [2, 3, 4, 6, 8];
      if (sub === 'whole') { const d = pick([2, 3, 4, 6, 8]), kind = pick(['one', 'over1', 'two']); if (kind === 'over1') { const n = R(2, 8); return { sub, text: n + '/1 = ?', answer: String(n), wrong: ['1', '1/' + n, String(n + 1)].filter(s => s !== String(n)), key: 'n/1' }; } const w = kind === 'two' ? 2 : 1; return { sub, text: (w * d) + '/' + d + ' = ?', answer: String(w), wrong: [String(w * d), String(w + 1), w === 1 ? '0' : '1'].filter(s => s !== String(w)), key: 'whole numbers as fractions' }; }
      const d = pick(D), n = R(1, d - 1), ans = n + '/' + d, others = D.filter(x => x !== d);
      const wrong = [d + '/' + n, n + '/' + pick(others), (n + 1 < d ? n + 1 : n - 1 || 2) + '/' + d, (d - n) + '/' + d].filter(s => s !== ans).filter(notSameValue(ans));
      if (sub === 'line') return { sub, text: 'A number line from 0 to 1 is split into ' + d + ' equal parts. What fraction is at mark ' + n + '?', answer: ans, wrong, key: 'fractions on a number line' };
      return { sub: 'shaded', text: 'A shape has ' + d + ' equal parts. ' + n + (n === 1 ? ' part is' : ' parts are') + ' shaded. What fraction is shaded?', answer: ans, wrong, key: 'fraction of a shape' };
    } },
    { id: 'g3fraccmp', band: 'g3', unit: 5, name: 'Comparing & Equivalent Fractions', gen(like) {
      const sub = S(like, ['sameden', 'samenum', 'missing', 'which']);
      const EQ = [[1, 2, 2, 4], [1, 2, 3, 6], [1, 2, 4, 8], [1, 3, 2, 6], [2, 3, 4, 6], [1, 4, 2, 8], [3, 4, 6, 8], [2, 4, 4, 8]];
      if (sub === 'sameden') { const d = pick([3, 4, 6, 8]); let a = R(1, d - 1), b = R(1, d - 1); while (b === a) b = R(1, d - 1); const ans = Math.max(a, b) + '/' + d; return { sub, text: 'Which is greater: ' + a + '/' + d + ' or ' + b + '/' + d + '?', answer: ans, wrong: [Math.min(a, b) + '/' + d, 'Equal'], key: 'compare same denominator' }; }
      if (sub === 'samenum') { const n = R(1, 2), ds = shuffle([2, 3, 4, 6, 8].filter(d => d > n)).slice(0, 2), ans = n + '/' + Math.min(...ds); return { sub, text: 'Which is greater: ' + n + '/' + ds[0] + ' or ' + n + '/' + ds[1] + '?', answer: ans, wrong: [n + '/' + Math.max(...ds), 'Equal'], key: 'compare same numerator' }; }
      const e = pick(EQ);
      if (sub === 'missing') return { sub, text: e[0] + '/' + e[1] + ' = ?/' + e[3], answer: String(e[2]), wrong: [e[2] + 1, e[2] - 1, e[0] + e[3] - e[1], e[3] - e[2]].filter(v => v > 0 && v !== e[2]).map(String), key: 'equivalent fractions' };
      const ans = e[2] + '/' + e[3];
      return { sub: 'which', text: 'Which fraction equals ' + e[0] + '/' + e[1] + '?', answer: ans, wrong: [(e[0] + 1) + '/' + e[3], e[2] + '/' + (e[3] + 1 === 5 || e[3] + 1 === 7 || e[3] + 1 === 9 ? e[3] - 1 : e[3] + 1), (e[0] + e[1]) + '/' + e[3], e[1] + '/' + e[0]].filter(notSameValue(ans)).filter(s => s !== ans), key: 'equivalent fractions' };
    } },
    { id: 'g3time', band: 'g3', unit: 6, name: 'Time & Elapsed Time', gen(like) {
      const sub = S(like, ['ends', 'between', 'started']), h = R(1, 11), m = R(0, 50), len = R(2, 11) * 5;
      if (sub === 'between') { const m1 = R(0, 30), m2 = m1 + R(10, 59 - m1 > 10 ? 59 - m1 : 10); const mm2 = Math.min(59, m2); return { sub, text: 'How many minutes from ' + time(h, m1) + ' to ' + time(h, mm2) + '?', answer: String(mm2 - m1), wrong: pos([mm2 - m1 + 10, mm2 - m1 - 5, mm2 + m1, 60 - (mm2 - m1)]).filter(v => v > 0 && v !== mm2 - m1).map(String), key: 'minutes between' }; }
      if (sub === 'started') { const ans = time(h, m - len); return { sub, text: 'A show ends at ' + time(h, m) + '. It was ' + len + ' minutes long. When did it start?', answer: ans, wrong: [time(h, m + len), time(h, m - len + 10), time(h - 1, m - len)].filter(s => s !== ans), key: 'start time' }; }
      const ans = time(h, m + len);
      return { sub: 'ends', text: 'Recess starts at ' + time(h, m) + ' and lasts ' + len + ' minutes. When does it end?', answer: ans, wrong: [time(h, m + len + 10), time(h, m - len), time(h + 1, m + len), time(h, m + len - 5)].filter(s => s !== ans), key: 'end time' };
    } },
    { id: 'g3perim', band: 'g3', unit: 6, name: 'Perimeter', gen(like) {
      const sub = S(like, ['perim', 'square', 'tri', 'pside']);
      if (sub === 'tri') { const a = R(3, 12), b = R(3, 12), cc = R(Math.abs(a - b) + 1, a + b - 1); return { sub, text: 'A triangle has sides of ' + a + ', ' + b + ' and ' + cc + ' cm. Perimeter in cm?', answer: String(a + b + cc), wrong: [a * b, a + b + cc + 1, a + b, 2 * (a + b + cc)].filter(v => v !== a + b + cc).map(String), key: 'triangle perimeter' }; }
      return areaRect(sub, 2, 12);
    } },

    /* ======================= Grade 4 ======================= */
    { id: 'g4times', band: 'g4', unit: 1, name: 'Times as Many', gen(like) {
      const sub = S(like, ['howmany', 'story', 'find']), a = R(2, 9), b = R(2, 9), p = a * b;
      if (sub === 'howmany') return { sub, text: p + ' is how many times as many as ' + b + '?', answer: String(a), wrong: pos([p - b, a + 1, a - 1, b]).filter(v => v > 0 && v !== a).map(String), key: 'how many times as many' };
      if (sub === 'story') { const x = pick(NAMES), y = pick(NAMES.filter(n => n !== x)); return { sub, text: x + ' has ' + a + ' times as many stickers as ' + y + '. ' + y + ' has ' + b + '. How many does ' + x + ' have?', answer: String(p), wrong: [a + b, p + b, p - b].filter(v => v > 0 && v !== p).map(String), key: 'times as many story' }; }
      return { sub: 'find', text: 'What is ' + a + ' times as many as ' + b + '?', answer: String(p), wrong: [a + b, p + a, p - 1].filter(v => v !== p).map(String), key: 'times as many' };
    } },
    { id: 'g4place', band: 'g4', unit: 1, name: 'Place Value to 1,000,000', gen(like) {
      const sub = S(like, ['value', 'sign', 'more', 'expanded']);
      if (sub === 'sign') { const a = R(10000, 999999); const b = Math.random() < 0.1 ? a : Math.random() < 0.6 ? a + pick([-1, 1]) * pick([1, 10, 100, 1000, 9000, 10000]) : R(10000, 999999); return Object.assign(compareSign(a, b, c), { sub }); }
      if (sub === 'more') { const step = pick([1000, 10000, 100000]), n = R(110000, 880000), less = Math.random() < 0.4, v = less ? n - step : n + step, oth = step === 1000 ? 10000 : step / 10; return { sub, text: 'What is ' + c(step) + (less ? ' less than ' : ' more than ') + c(n) + '?', answer: c(v), wrong: [less ? n - oth : n + oth, less ? n + step : n - step, less ? n - step * 10 : n + step * 10].map(c), key: c(step) + (less ? ' less' : ' more') }; }
      if (sub === 'expanded') { const a = R(1, 9), b = R(1, 9), d = R(1, 9), e = R(1, 9), n = a * 10000 + b * 1000 + d * 10 + e; return { sub, text: 'Which number is ' + [a * 10000, b * 1000, d * 10, e].map(c).join(' + ') + '?', answer: c(n), wrong: [a * 10000 + b * 1000 + d * 100 + e, a * 1000 + b * 100 + d * 10 + e, a * 10000 + b * 100 + d * 10 + e].filter(v => v !== n).map(c), key: 'expanded form' }; }
      return Object.assign(placeValue(10000, 999999), { sub: 'value' });
    } },
    { id: 'g4round', band: 'g4', unit: 1, name: 'Rounding Big Numbers', gen(like) {
      const sub = S(like, ['thousand', 'tenthousand', 'hundredthousand']);
      return rounding(sub, { thousand: { lo: 1100, hi: 98999, to: 1000 }, tenthousand: { lo: 11000, hi: 989999, to: 10000 }, hundredthousand: { lo: 110000, hi: 949999, to: 100000 } });
    } },
    { id: 'g4addsub', band: 'g4', unit: 1, name: 'Add & Subtract Big Numbers', gen(like) {
      const sub = S(like, ['add', 'sub']);
      return sub === 'add' ? addSub('add', [1205, 68999], [1108, 29999], true) : addSub('sub', [10402, 95000], [1118, 9999], true);
    } },
    { id: 'g4metric', band: 'g4', unit: 1, name: 'Metric Conversions', gen(like) {
      const sub = S(like, ['big', 'small']), u = pick([['kilometers', 'meters', 1000], ['meters', 'centimeters', 100], ['kilograms', 'grams', 1000], ['liters', 'milliliters', 1000]]), n = R(2, 9);
      if (sub === 'small') return { sub, text: c(n * u[2]) + ' ' + u[1] + ' = how many ' + u[0] + '?', answer: String(n), wrong: [n * 10, n * 100, n + 1].filter(v => v !== n).map(c), key: u[1] + ' to ' + u[0] };
      return { sub: 'big', text: n + ' ' + u[0] + ' = how many ' + u[1] + '?', answer: c(n * u[2]), wrong: [n * u[2] / 10, n * u[2] * 10, n * 10 === n * u[2] / 10 ? n + u[2] : n * 10, n + u[2]].filter(v => v !== n * u[2]).map(c), key: u[0] + ' to ' + u[1] };
    } },
    { id: 'g4mult1', band: 'g4', unit: 2, name: 'Multiply by a 1-Digit Number', gen() {
      const a = R(12, 99), b = R(3, 9), p = a * b, t = Math.floor(a / 10) * 10, o = a % 10;
      return { sub: 'times', text: b + ' × ' + a + ' = ?', answer: c(p), wrong: [t * b + o, p + 10, p - 10, Math.floor(a / 10) * b * 10 + (o * b) % 10].filter(v => v !== p && v > 0).map(c), key: '1-digit × 2-digit' };
    } },
    { id: 'g4div1', band: 'g4', unit: 2, name: 'Divide by a 1-Digit Number', gen(like) {
      const sub = S(like, ['rem', 'exact']), d = sub === 'rem' ? R(2, 8) : R(2, 9), q = sub === 'rem' ? R(11, Math.floor((99 - d + 1) / d)) : R(11, Math.floor(99 / d)), fmt = (a, b) => b ? a + ' R' + b : String(a);
      if (sub === 'exact') return { sub: 'exact', text: (d * q) + ' ÷ ' + d + ' = ?', answer: String(q), wrong: [q + 1, q - 1, q + 10, q - 10].filter(v => v > 0).map(String), key: '2-digit ÷ 1-digit' };
      const r = R(1, d - 1), n = d * q + r;
      return { sub: 'rem', text: n + ' ÷ ' + d + ' = ?', answer: fmt(q, r), wrong: [fmt(q + 1, r), fmt(q, r === d - 1 ? r - 1 || d : r + 1), fmt(q - 1, r), String(q)].filter(s => s !== fmt(q, r) && !/R0$/.test(s)), key: 'remainders' };
    } },
    { id: 'g4areaper', band: 'g4', unit: 2, name: 'Area & Perimeter Formulas', gen(like) {
      return areaRect(S(like, ['area', 'perim', 'side', 'pside', 'square']), 4, 25);
    } },
    { id: 'g4factors', band: 'g4', unit: 2, name: 'Factors, Multiples & Primes', gen(like) {
      const sub = S(like, ['factor', 'multiple', 'prime', 'composite']);
      if (sub === 'factor') {
        const n = pick([12, 16, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 56, 60, 72, 84]);
        const fs = []; for (let i = 2; i < n; i++) if (n % i === 0) fs.push(i);
        const f = pick(fs), non = []; for (let i = 2; i < 13; i++) if (n % i) non.push(i);
        return { sub, text: 'Which is a factor of ' + n + '?', answer: String(f), wrong: shuffle(non).slice(0, 3).map(String), key: 'factors of ' + n };
      }
      if (sub === 'multiple') { const k = R(3, 9), m = k * R(3, Math.floor(99 / k)), non = []; while (non.length < 3) { const x = R(10, 99); if (x % k && non.indexOf(x) < 0) non.push(x); } return { sub, text: 'Which is a multiple of ' + k + '?', answer: String(m), wrong: non.map(String), key: 'multiples of ' + k }; }
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97], comps = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 21, 22, 25, 27, 33, 35, 39, 49, 51, 57, 63, 77, 91];
      if (sub === 'composite') return { sub, text: 'Which number is composite?', answer: String(pick(comps)), wrong: shuffle(primes.slice()).slice(0, 3).map(String), key: 'composite numbers' };
      return { sub: 'prime', text: 'Which number is prime?', answer: String(pick(primes)), wrong: shuffle(comps.slice()).slice(0, 3).map(String), key: 'prime numbers' };
    } },
    { id: 'g4mult2', band: 'g4', unit: 3, name: 'Multi-Digit Multiplication', gen(like) {
      const sub = S(like, ['m4x1', 'm2x2', 'tens']);
      if (sub === 'tens') { const a = R(2, 9), b = pick([10, 100, 1000]) * R(2, 9), p = a * b; return { sub, text: a + ' × ' + c(b) + ' = ?', answer: c(p), wrong: [p * 10, p / 10, p + b, p - b].filter(v => v !== p && Number.isInteger(v) && v > 0).map(c), key: '× multiples of 10, 100, 1,000' }; }
      if (sub === 'm2x2') { const a = R(12, 99), b = R(12, 99), p = a * b, bt = Math.floor(b / 10), bo = b % 10; return { sub, text: a + ' × ' + b + ' = ?', answer: c(p), wrong: [a * bo + a * bt, p + 100, p - 10, a * bo + a * bt * 100].filter(v => v !== p && v > 0).map(c), key: '2-digit × 2-digit' }; }
      const a = R(1102, 2499), b = R(2, 4), p = a * b; return { sub: 'm4x1', text: b + ' × ' + c(a) + ' = ?', answer: c(p), wrong: [p + 1000, p - 100, p + 10, a + b].filter(v => v !== p).map(c), key: '1-digit × 4-digit' };
    } },
    { id: 'g4div2', band: 'g4', unit: 3, name: 'Division & Remainders', gen(like) {
      const sub = S(like, ['big', 'exact', 'vans', 'boxes']), fmt = (a, b) => b ? a + ' R' + b : String(a);
      if (sub === 'vans') { const k = R(4, 8), n = k * R(5, 15) + R(1, k - 1), ans = Math.ceil(n / k); return { sub, text: n + ' students ride in vans. Each van holds ' + k + ' students. How many vans are needed?', answer: String(ans), wrong: [ans - 1, ans + 1, n % k].filter(v => v > 0 && v !== ans).map(String), key: 'round the quotient up' }; }
      if (sub === 'boxes') { const k = R(4, 9), n = k * R(5, 15) + R(1, k - 1), ans = Math.floor(n / k); return { sub, text: 'Each box holds ' + k + ' eggs. How many boxes can be filled with ' + n + ' eggs?', answer: String(ans), wrong: [ans + 1, n % k, ans - 1].filter(v => v > 0 && v !== ans).map(String), key: 'full groups only' }; }
      const d = R(3, 9), q = R(112, 999);
      if (sub === 'exact') return { sub, text: c(d * q) + ' ÷ ' + d + ' = ?', answer: c(q), wrong: [q + 10, q - 10, q + 100, q + 1].filter(v => v !== q).map(c), key: '4-digit ÷ 1-digit' };
      const r = R(1, d - 1), n = d * q + r;
      return { sub: 'big', text: c(n) + ' ÷ ' + d + ' = ?', answer: fmt(q, r), wrong: [fmt(q + 1, r), fmt(q, r === d - 1 ? r - 1 || d - 2 || 1 : r + 1), fmt(q - 10, r), fmt(q + 10, r)].filter(s => s !== fmt(q, r)), key: 'divide with remainders' };
    } },
    { id: 'g4fraceq', band: 'g4', unit: 4, name: 'Equivalent & Comparing Fractions', gen(like) {
      const sub = S(like, ['missing', 'which', 'compare', 'tenths']);
      if (sub === 'tenths') { const n = R(1, 9); return { sub, text: n + '/10 = ?/100', answer: String(n * 10), wrong: [n, n * 100, n + 10, n * 10 + 1].filter(v => v !== n * 10).map(String), key: 'tenths as hundredths' }; }
      if (sub === 'compare') { const D = [3, 4, 5, 6, 8, 10, 12]; let a, b, d1, d2; do { d1 = pick(D); d2 = pick(D); a = R(1, d1 - 1); b = R(1, d2 - 1); } while (d1 === d2 || a * d2 === b * d1); const ans = a * d2 > b * d1 ? a + '/' + d1 : b + '/' + d2, other = ans === a + '/' + d1 ? b + '/' + d2 : a + '/' + d1; return { sub, text: 'Which is greater: ' + a + '/' + d1 + ' or ' + b + '/' + d2 + '?', answer: ans, wrong: [other, 'Equal'], key: 'compare fractions' }; }
      const d = pick([2, 3, 4, 5, 6]), n = R(1, d - 1), k = R(2, d <= 3 ? 4 : 2);
      if (sub === 'missing') return { sub, text: n + '/' + d + ' = ?/' + (d * k), answer: String(n * k), wrong: [n * k + 1, n * k - 1, n + k, d * k - n * k].filter(v => v > 0 && v !== n * k).map(String), key: 'equivalent fractions' };
      const ans = (n * k) + '/' + (d * k);
      return { sub: 'which', text: 'Which fraction equals ' + n + '/' + d + '?', answer: ans, wrong: [(n + k) + '/' + (d + k), (n * k) + '/' + (d * k + 1), (n * k + 1) + '/' + (d * k), (n + 1) + '/' + d].filter(s => s !== ans).filter(notSameValue(ans)), key: 'equivalent fractions' };
    } },
    { id: 'g4fracadd', band: 'g4', unit: 4, name: 'Add & Subtract Fractions (Same Denominator)', gen(like) {
      const sub = S(like, ['add', 'sub', 'mixadd', 'mixsub']), d = pick([3, 4, 5, 6, 8, 10, 12]);
      if (sub === 'add') { const a = R(1, d - 2), b = R(1, d - a - 1), ans = (a + b) + '/' + d; return { sub, text: a + '/' + d + ' + ' + b + '/' + d + ' = ?', answer: ans, wrong: [(a + b) + '/' + (2 * d), (a + b + 1) + '/' + d, (a * b) + '/' + d, (a + b) + '/' + (d + 1)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'add like fractions' }; }
      if (sub === 'sub') { const a = R(2, d - 1), b = R(1, a - 1), ans = (a - b) + '/' + d; return { sub, text: a + '/' + d + ' ' + MINUS + ' ' + b + '/' + d + ' = ?', answer: ans, wrong: [(a + b) + '/' + d, (a - b) + '/' + (2 * d), (a - b + 1) + '/' + d, (a - b) + '/' + (d + 2)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'subtract like fractions' }; }
      const w1 = R(1, 4), w2 = R(1, 3), a = R(1, d - 2), b = R(1, d - a - 1);
      if (sub === 'mixsub') { const big = Math.max(a, b), small = Math.min(a, b), W = w1 + w2, ans = (W - w2) + ' ' + (big - small) + '/' + d; if (big === small) return this.gen({ sub }); return { sub, text: W + ' ' + big + '/' + d + ' ' + MINUS + ' ' + w2 + ' ' + small + '/' + d + ' = ?', answer: ans, wrong: [(W + w2) + ' ' + (big - small) + '/' + d, (W - w2) + ' ' + (big + small) + '/' + d, (W - w2 - 1) + ' ' + (big - small) + '/' + d].filter(s => s !== ans && !/ 0\//.test(s) && !/^0 /.test(s)), key: 'subtract mixed numbers' }; }
      const ans = (w1 + w2) + ' ' + (a + b) + '/' + d;
      return { sub: 'mixadd', text: w1 + ' ' + a + '/' + d + ' + ' + w2 + ' ' + b + '/' + d + ' = ?', answer: ans, wrong: [(w1 + w2) + ' ' + (a + b) + '/' + (2 * d), (w1 + w2 + 1) + ' ' + (a + b) + '/' + d, (w1 * w2) + ' ' + (a + b) + '/' + d, (w1 + w2) + ' ' + Math.abs(a - b || 1) + '/' + d].filter(s => s !== ans).filter(notSameValue(ans)), key: 'add mixed numbers' };
    } },
    { id: 'g4fracmul', band: 'g4', unit: 4, name: 'Whole Number × Fraction', gen(like) {
      const sub = S(like, ['times', 'story']), d = pick([3, 4, 5, 6, 8, 10]), a = R(1, d - 1), k = R(2, 6);
      if ((k * a) % d === 0) return this.gen({ sub });
      const ans = (k * a) + '/' + d, wrong = [(k * a) + '/' + (k * d), a + '/' + (k * d), (k + a) + '/' + d, d + '/' + (k * a)].filter(s => s !== ans).filter(notSameValue(ans));
      if (sub === 'story') return { sub, text: 'Each serving is ' + a + '/' + d + ' cup. How many cups for ' + k + ' servings?', answer: ans, wrong, key: 'fraction × whole story' };
      return { sub: 'times', text: k + ' × ' + a + '/' + d + ' = ?', answer: ans, wrong, key: 'whole × fraction' };
    } },
    { id: 'g4dec', band: 'g4', unit: 5, name: 'Tenths & Hundredths', gen(like) {
      const sub = S(like, ['todec', 'tofrac', 'compare', 'addfrac']);
      if (sub === 'todec') { const hund = Math.random() < 0.5, n = hund ? R(1, 99) : R(1, 9), d = hund ? 100 : 10, ans = dstr(n, hund ? 2 : 1); if (hund && n % 10 === 0) return this.gen({ sub }); return { sub, text: 'Write ' + n + '/' + d + ' as a decimal.', answer: ans, wrong: [hund ? dstr(n, 1) : dstr(n, 2), String(n), hund ? '0.' + String(n).split('').reverse().join('') : dstr(n * 11 > 99 ? n + 1 : n * 11, 2)].filter(s => s !== ans && notSameValue(ans)(s)), key: 'fraction to decimal' }; }
      if (sub === 'tofrac') { const n = R(11, 99); if (n % 10 === 0) return this.gen({ sub }); const ans = n + '/100'; return { sub, text: 'Write ' + dstr(n, 2) + ' as a fraction.', answer: ans, wrong: [n + '/10', n + '/1000', (100 - n) + '/100'].filter(notSameValue(ans)), key: 'decimal to fraction' }; }
      if (sub === 'compare') { const t = R(1, 8), h = t * 10 - R(1, 9) + (Math.random() < 0.3 ? 10 : 0), a = dstr(t, 1), b = dstr(h, 2); if (t * 10 === h) return this.gen({ sub }); const ans = t * 10 > h ? a : b; return { sub, text: 'Which is greater: ' + a + ' or ' + b + '?', answer: ans, wrong: [ans === a ? b : a, 'Equal'], key: 'compare decimals' }; }
      const t = R(1, 9), h = R(1, 9); return { sub: 'addfrac', text: t + '/10 + ' + h + '/100 = ?/100', answer: String(t * 10 + h), wrong: [t + h, t + h * 10, t * 10 + h + 10].filter(v => v !== t * 10 + h).map(String), key: 'tenths + hundredths' };
    } },
    { id: 'g4angles', band: 'g4', unit: 6, name: 'Angles', gen(like) {
      const sub = S(like, ['kind', 'right', 'straight', 'turn']);
      if (sub === 'kind') { const a = pick([R(10, 85), 90, R(95, 170)]), ans = a < 90 ? 'acute' : a === 90 ? 'right' : 'obtuse'; return { sub, text: 'An angle measures ' + a + '°. What kind of angle is it?', answer: ans, wrong: ['acute', 'right', 'obtuse'].filter(s => s !== ans), key: 'kinds of angles', fixed: ['acute', 'right', 'obtuse'] }; }
      if (sub === 'right') { const a = R(2, 17) * 5; return { sub, text: 'Two angles make a right angle. One is ' + a + '°. What is the other?', answer: (90 - a) + '°', wrong: [180 - a, 90 + a, 100 - a].filter(v => v !== 90 - a).map(v => v + '°'), key: 'parts of a right angle' }; }
      if (sub === 'straight') { const a = R(4, 32) * 5; return { sub, text: 'Two angles make a straight line. One is ' + a + '°. What is the other?', answer: (180 - a) + '°', wrong: [Math.abs(90 - a) || 45, 360 - a, 190 - a].filter(v => v !== 180 - a).map(v => v + '°'), key: 'angles on a line' }; }
      const t = pick([['a full turn', 360], ['a half turn', 180], ['a quarter turn', 90]]); return { sub: 'turn', text: 'How many degrees is ' + t[0] + '?', answer: t[1] + '°', wrong: [90, 180, 270, 360, 100].filter(v => v !== t[1]).map(v => v + '°'), key: 'turns in degrees' };
    } },

    /* ======================= Grade 5 ======================= */
    { id: 'g5pow10', band: 'g5', unit: 1, name: 'Powers of 10', gen(like) {
      const sub = S(like, ['mul', 'div', 'exp', 'sci']);
      if (sub === 'exp') { const e = R(2, 5), v = Math.pow(10, e); return { sub, text: '10' + SUP[e] + ' = ?', answer: c(v), wrong: [10 * e, v * 10, v / 10, Math.pow(e, 10) > 1e7 ? v + 10 : 100 * e].filter(x => x !== v).map(c), key: 'exponents of 10' }; }
      if (sub === 'sci') { const a = R(2, 9), e = R(2, 4), v = a * Math.pow(10, e); return { sub, text: a + ' × 10' + SUP[e] + ' = ?', answer: c(v), wrong: [a * 10 * e, v * 10, v / 10].filter(x => x !== v).map(c), key: 'times a power of 10' }; }
      const n = R(12, 999), p = pick([10, 100, 1000]);
      if (sub === 'div') { const big = n * p; return { sub, text: c(big) + ' ÷ ' + c(p) + ' = ?', answer: c(n), wrong: [n * 10, big / 10 === n ? n + 1 : big / 10, n + p].filter(v => v !== n && Number.isInteger(v)).map(c), key: '÷ 10, 100, 1,000' }; }
      return { sub: 'mul', text: c(n) + ' × ' + c(p) + ' = ?', answer: c(n * p), wrong: [n * p * 10, n * p / 10, n + p].filter(v => v !== n * p && Number.isInteger(v)).map(c), key: '× 10, 100, 1,000' };
    } },
    { id: 'g5mult', band: 'g5', unit: 1, name: 'Multi-Digit Multiplication', gen() {
      const a = R(102, 899), b = R(12, 79), p = a * b, bt = Math.floor(b / 10), bo = b % 10;
      return { sub: 'times', text: c(a) + ' × ' + b + ' = ?', answer: c(p), wrong: [a * bo + a * bt, p + 1000, p - 100, p + 10].filter(v => v !== p && v > 0).map(c), key: '3-digit × 2-digit' };
    } },
    { id: 'g5div', band: 'g5', unit: 1, name: 'Divide by 2-Digit Numbers', gen(like) {
      const sub = S(like, ['exact', 'rem']), d = R(12, 49), q = R(12, Math.floor(9999 / d / 1.2)), fmt = (a, b) => b ? a + ' R' + b : String(a);
      if (sub === 'rem') { const r = R(1, d - 1), n = d * q + r; return { sub, text: c(n) + ' ÷ ' + d + ' = ?', answer: fmt(q, r), wrong: [fmt(q + 1, r), fmt(q, r === d - 1 ? r - 1 : r + 1), fmt(q - 1, r), fmt(q + 10, r)].filter(s => s !== fmt(q, r)), key: 'remainders, 2-digit divisor' }; }
      return { sub: 'exact', text: c(d * q) + ' ÷ ' + d + ' = ?', answer: c(q), wrong: [q + 1, q - 1, q + 10, q * 10].filter(v => v !== q).map(c), key: '÷ 2-digit divisor' };
    } },
    { id: 'g5expr', band: 'g5', unit: 1, name: 'Expressions with Parentheses', gen(like) {
      const sub = S(like, ['paren', 'times', 'bracket', 'words']);
      if (sub === 'words') { const a = R(3, 9), b = (a + R(1, 5)) % 7 + 3, k = R(2, 5), op = pick(['add', 'subtract']); if (a === b) return this.gen({ sub }); const sym = op === 'add' ? ' + ' : ' ' + MINUS + ' ', x = Math.max(a, b), y = op === 'add' ? Math.min(a, b) : Math.min(a, b); const ans = '(' + x + sym + y + ') × ' + k; return { sub, text: 'Which means: ' + (op === 'add' ? 'add ' + x + ' and ' + y : 'subtract ' + y + ' from ' + x) + ', then multiply by ' + k + '?', answer: ans, wrong: [x + sym + y + ' × ' + k, x + sym + '(' + y + ' × ' + k + ')', x + ' × ' + k + sym + y], key: 'write an expression' }; }
      const a = R(2, 9), b = R(2, 9), k = R(2, 6);
      if (sub === 'times') { const hi = a + b, v = k * (hi - b); return { sub, text: k + ' × (' + hi + ' ' + MINUS + ' ' + b + ') = ?', answer: String(v), wrong: [k * hi - b, v + k, k + hi - b, k * hi, v + 1].filter(x => x !== v && x > 0).map(String), key: 'k × (a − b)' }; }
      if (sub === 'bracket') { const d = R(2, 5), v = k * (a + b * d); return { sub, text: k + ' × [' + a + ' + (' + b + ' × ' + d + ')] = ?', answer: String(v), wrong: [k * (a + b) * d, k * a + b * d, v + k].filter(x => x !== v).map(String), key: 'brackets' }; }
      const v = (a + b) * k; return { sub: 'paren', text: '(' + a + ' + ' + b + ') × ' + k + ' = ?', answer: String(v), wrong: [a + b * k, a * k + b, (a + b) * (k + 1)].filter(x => x !== v).map(String), key: '(a + b) × c' };
    } },
    { id: 'g5fracdiv', band: 'g5', unit: 2, name: 'Fractions as Division', gen(like) {
      const sub = S(like, ['write', 'share', 'mixed']);
      if (sub === 'mixed') { const d = R(2, 6), n = d * R(1, 4) + R(1, d - 1), ans = mixed(n, d); return { sub, text: 'Write ' + n + ' ÷ ' + d + ' as a mixed number.', answer: ans, wrong: [mixed(n + d, d), Math.floor(n / d) + ' ' + (n % d) + '/' + n, mixed(d, n) === ans ? mixed(n + 1, d) : mixed(d, n)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'division as a mixed number' }; }
      const d = R(3, 9), n = R(1, d - 1);
      if (sub === 'share') return { sub, text: d + ' friends share ' + n + ' pizza' + (n > 1 ? 's' : '') + ' equally. How much pizza does each get?', answer: frac(n, d), wrong: [frac(d, n), frac(1, d * n), frac(n + 1, d)].filter(s => s !== frac(n, d)).filter(notSameValue(frac(n, d))), key: 'equal sharing' };
      return { sub: 'write', text: 'Write ' + n + ' ÷ ' + d + ' as a fraction.', answer: n + '/' + d, wrong: [d + '/' + n, n + '/' + (d * n), (d - n) + '/' + d].filter(s => s !== n + '/' + d).filter(notSameValue(n + '/' + d)), key: 'division as a fraction' };
    } },
    { id: 'g5fracadd', band: 'g5', unit: 2, name: 'Add & Subtract Fractions (Unlike Denominators)', gen(like) {
      const sub = S(like, ['add', 'sub', 'mixed', 'whole']), PAIRS = [[2, 3], [2, 5], [3, 4], [2, 4], [4, 8], [3, 6], [2, 6], [3, 5], [4, 6], [2, 8], [5, 10], [3, 9], [4, 12], [6, 8]];
      const [d1, d2] = shuffle(pick(PAIRS).slice()), L = lcm(d1, d2);
      if (sub === 'whole') { const w = R(2, 5), d = pick([3, 4, 5, 6, 8]), a = pn(d), wb = R(1, w - 1), n = (w - wb) * d - a, ans = mixed(n, d); return { sub, text: w + ' ' + MINUS + ' ' + wb + ' ' + a + '/' + d + ' = ?', answer: ans, wrong: [mixed(n + 2 * a, d), (w - wb) + ' ' + a + '/' + d, n - d > 0 ? mixed(n - d, d) : mixed(n + d, d)].filter(s => s && s !== ans && s !== '0').filter(notSameValue(ans)), key: 'whole − mixed number' }; }
      const a = pn(d1), b = pn(d2);
      if (sub === 'sub') { let x = a * L / d1, y = b * L / d2; if (x === y) return this.gen({ sub }); const big = x > y ? [a, d1] : [b, d2], sm = x > y ? [b, d2] : [a, d1], n = Math.abs(x - y), ans = frac(n, L); return { sub, text: big[0] + '/' + big[1] + ' ' + MINUS + ' ' + sm[0] + '/' + sm[1] + ' = ?', answer: ans, wrong: [(big[0] - sm[0] > 0 ? (big[0] - sm[0]) + '/' + Math.abs(big[1] - sm[1] || L) : '1/' + (L + 1)), frac(n + 1, L), frac(x + y, L), (n) + '/' + (L * 2)].filter(s => s !== ans && !/^0\/|\/0$/.test(s)).filter(notSameValue(ans)), key: 'subtract unlike fractions' }; }
      const n = a * L / d1 + b * L / d2;
      if (sub === 'mixed') { const w1 = R(1, 3), w2 = R(1, 3), tot = (w1 + w2) * L + n, ans = mixed(tot, L); return { sub, text: w1 + ' ' + a + '/' + d1 + ' + ' + w2 + ' ' + b + '/' + d2 + ' = ?', answer: ans, wrong: [(w1 + w2) + ' ' + (a + b) + '/' + (d1 + d2), mixed(tot + L, L), mixed(tot - 1, L), (w1 + w2) + ' ' + frac(n, L) === ans ? mixed(tot + 1, L) : (w1 + w2) + ' ' + frac(n, L)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'add mixed numbers' }; }
      const ans = mixed(n, L);
      return { sub: 'add', text: a + '/' + d1 + ' + ' + b + '/' + d2 + ' = ?', answer: ans, wrong: [(a + b) + '/' + (d1 + d2), mixed(n + 1, L), (a + b) + '/' + L, mixed(n, L * 2)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'add unlike fractions' };
    } },
    { id: 'g5fracmul', band: 'g5', unit: 3, name: 'Multiply Fractions', gen(like) {
      const sub = S(like, ['of', 'whole', 'frac']);
      if (sub === 'of') { const d = R(2, 6), n = pn(d), m = d * R(2, 8), v = n * m / d; return { sub, text: n + '/' + d + ' of ' + m + ' = ?', answer: String(v), wrong: [m / d, m - v, v + n, m * n].filter(x => x !== v && x > 0).map(String), key: 'fraction of a number' }; }
      if (sub === 'whole') { const d = pick([3, 4, 5, 6, 8]), a = pn(d), k = R(2, 6); if ((k * a) % d === 0) return this.gen({ sub }); const ans = mixed(k * a, d); return { sub, text: k + ' × ' + a + '/' + d + ' = ?', answer: ans, wrong: [frac(k * a, k * d), mixed(k * a + 1, d), mixed(k + a, d)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'whole × fraction' }; }
      const b = R(2, 6), a = pn(b), d = R(2, 6), cc = pn(d), ans = frac(a * cc, b * d);
      return { sub: 'frac', text: a + '/' + b + ' × ' + cc + '/' + d + ' = ?', answer: ans, wrong: [frac(a + cc, b + d), frac(a * d, b * cc), frac(a * cc, b + d), frac(a * cc + 1, b * d)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'fraction × fraction' };
    } },
    { id: 'g5fracdv', band: 'g5', unit: 3, name: 'Divide with Unit Fractions', gen(like) {
      const sub = S(like, ['unitbyw', 'wbyunit', 'scoops']), d = R(2, 8), k = R(2, 6);
      if (sub === 'unitbyw') return { sub, text: '1/' + d + ' ÷ ' + k + ' = ?', answer: '1/' + (d * k), wrong: [frac(k, d), String(d * k), '1/' + (d + k)].filter(s => s !== '1/' + (d * k)).filter(notSameValue('1/' + (d * k))), key: 'unit fraction ÷ whole' };
      if (sub === 'scoops') return { sub, text: 'How many 1/' + d + '-cup scoops are in ' + k + ' cups?', answer: String(d * k), wrong: [frac(k, d), String(d + k), String(d * k + d)].filter(s => s !== String(d * k)).filter(notSameValue(String(d * k))), key: 'how many unit fractions' };
      return { sub: 'wbyunit', text: k + ' ÷ 1/' + d + ' = ?', answer: String(d * k), wrong: [frac(k, d), '1/' + (d * k), String(d + k)].filter(s => s !== String(d * k)).filter(notSameValue(String(d * k))), key: 'whole ÷ unit fraction' };
    } },
    { id: 'g5decplace', band: 'g5', unit: 4, name: 'Decimal Place Value', gen(like) {
      const sub = S(like, ['place', 'compare', 'round', 'expanded']);
      if (sub === 'place') { let ds; do { ds = [R(1, 9), R(0, 9), R(0, 9), R(0, 9)]; } while (new Set(ds).size < 4); const n = ds[0] + '.' + ds[1] + ds[2] + ds[3], pl = pick([['tenths', 1], ['hundredths', 2], ['thousandths', 3]]); return { sub, text: 'In ' + n + ', which digit is in the ' + pl[0] + ' place?', answer: String(ds[pl[1]]), wrong: ds.filter((x, i) => i !== pl[1]).map(String), key: pl[0] + ' digit' }; }
      if (sub === 'compare') { const a = R(1, 9) * 100 + R(0, 99), b = Math.floor(a / 100) * 100 + R(0, 99) + (Math.random() < 0.5 ? 0 : R(-100, 100)); if (a === b || b < 1 || b > 999) return this.gen({ sub }); const sa = dstr(a, 3), sb = dstr(b, 3); const ans = a > b ? sa : sb; return { sub, text: 'Which is greater: ' + sa + ' or ' + sb + '?', answer: ans, wrong: [ans === sa ? sb : sa, 'Equal'], key: 'compare decimals' }; }
      if (sub === 'round') {
        const to = pick([['whole number', 0], ['tenth', 1], ['hundredth', 2]]), p = to[1], u = Math.pow(10, 3 - p); let n;
        do { n = R(1001, 9998); } while (n % 10 === 0 || n % u === u / 2);
        const lo = Math.floor(n / u), ansI = n % u > u / 2 ? lo + 1 : lo, ans = dstr(ansI, p);
        return { sub, text: 'Round ' + dstr(n, 3) + ' to the nearest ' + to[0] + '.', answer: ans, wrong: [dstr(ansI === lo ? lo + 1 : lo, p), dstr(Math.floor(n / (u / 10)), p + 1), p > 0 ? dstr(roundTo(n, u * 10) / (u * 10), p - 1) : dstr(Math.floor(n / 10), 2), dstr(ansI + 2, p), dstr(ansI - 2, p)].filter(x => x !== ans && notSameValue(ans)(x)), key: 'round to the nearest ' + to[0] };
      }
      const a = R(1, 9), b = R(1, 9), d = R(1, 9), ans = a + '.' + b + d; return { sub: 'expanded', text: 'Which number is ' + a + ' + 0.' + b + ' + 0.0' + d + '?', answer: ans, wrong: [a + '.' + d + b, a + '.0' + b + d, a + b + '.' + d].filter(s => s !== ans), key: 'decimal expanded form' };
    } },
    { id: 'g5decops', band: 'g5', unit: 4, name: 'Decimal Operations', gen(like) {
      const sub = S(like, ['add', 'sub', 'mulw', 'mul10', 'divw']);
      if (sub === 'add') { const a = R(101, 999), b = R(11, 99) * 10, s = a + b; return { sub, text: dstr(a, 2) + ' + ' + dstr(b, 2) + ' = ?', answer: dstr(s, 2), wrong: [dstr(a + b / 10, 2), dstr(s + 100, 2), dstr(s - 10, 2)].filter(x => x !== dstr(s, 2)), key: 'add decimals' }; }
      if (sub === 'sub') { const a = R(30, 99) * 10, b = R(101, a - 11), d = a - b; return { sub, text: dstr(a, 2) + ' ' + MINUS + ' ' + dstr(b, 2) + ' = ?', answer: dstr(d, 2), wrong: [dstr(d + 10, 2), dstr(d + 100, 2), dstr(Math.abs(a / 10 - b), 2)].filter(x => x !== dstr(d, 2) && +x > 0), key: 'subtract decimals' }; }
      if (sub === 'mulw') { const a = R(2, 9), k = R(2, 9), v = a * k; return { sub, text: '0.' + a + ' × ' + k + ' = ?', answer: dstr(v, 1), wrong: [dstr(v, 2), String(v), dstr(v + 1, 1)].filter(x => x !== dstr(v, 1)), key: 'decimal × whole' }; }
      if (sub === 'mul10') { const n = R(11, 99), p = pick([10, 100]), v = n * p / 10; return { sub, text: dstr(n, 1) + ' × ' + p + ' = ?', answer: c(v), wrong: [dstr(n * p, 2), c(v * 10), dstr(v, 1) === c(v) ? c(v + 1) : dstr(v, 1)].filter(x => x !== c(v) && notSameValue(c(v))(x)), key: 'decimal × 10 or 100' }; }
      const k = R(2, 9), q = R(11, 49), n = k * q; if (n % 10 === 0) return this.gen({ sub: 'divw' }); return { sub: 'divw', text: dstr(n, 1) + ' ÷ ' + k + ' = ?', answer: dstr(q, 1), wrong: [String(q), dstr(q, 2), dstr(q + 10, 1)].filter(x => x !== dstr(q, 1)), key: 'decimal ÷ whole' };
    } },
    { id: 'g5volume', band: 'g5', unit: 5, name: 'Volume', gen(like) {
      const sub = S(like, ['box', 'cube', 'missing', 'two']), l = R(2, 9), w = R(2, 6), h = R(2, 6);
      if (sub === 'cube') { const s = R(2, 6); return { sub, text: 'A cube has edges of ' + s + ' cm. Volume in cubic cm?', answer: String(s * s * s), wrong: [s * s, 3 * s, 6 * s * s, s * s * s + s].filter(v => v !== s * s * s).map(String), key: 'volume of a cube' }; }
      if (sub === 'missing') return { sub, text: 'A box has a volume of ' + (l * w * h) + ' cubic units. It is ' + l + ' by ' + w + ' by ?.', answer: String(h), wrong: [h + 1, h + 2, h - 1, l * w].filter(v => v > 0 && v !== h).map(String), key: 'missing edge' };
      if (sub === 'two') { const a = R(2, 5), b = R(2, 5), d = R(2, 4), v = l * w * h + a * b * d; return { sub, text: 'Two boxes are ' + l + ' by ' + w + ' by ' + h + ' and ' + a + ' by ' + b + ' by ' + d + '. Total volume?', answer: String(v), wrong: [l + w + h + a + b + d, l * w * h, v + 10, (l + a) * (w + b) * (h + d) > 999 ? v - 1 : (l + a) * (w + b) * (h + d)].filter(x => x !== v).map(String), key: 'add volumes' }; }
      return { sub: 'box', text: 'A box is ' + l + ' by ' + w + ' by ' + h + '. Volume in cubic units?', answer: String(l * w * h), wrong: [l + w + h, l * w, 2 * (l * w + w * h + l * h), l * w * h + l].filter(v => v !== l * w * h).map(String), key: 'volume of a box' };
    } },
    { id: 'g5areafr', band: 'g5', unit: 5, name: 'Area with Fraction Sides', gen(like) {
      const sub = S(like, ['frac', 'mixed']);
      if (sub === 'mixed') { const w = R(2, 6), d = pick([2, 3, 4]), whole = R(1, 4), n = pn(d), tot = w * (whole * d + n), ans = mixed(tot, d); return { sub, text: 'A rectangle is ' + w + ' ft by ' + whole + ' ' + n + '/' + d + ' ft. Area in square feet?', answer: ans, wrong: [mixed(w * whole * d + n, d), mixed(2 * (w * d + whole * d + n), d), mixed(tot + d, d)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'area with a mixed side' }; }
      const b = R(2, 5), a = pn(b), d = R(2, 6), cc = pn(d), ans = frac(a * cc, b * d);
      return { sub: 'frac', text: 'A rectangle is ' + a + '/' + b + ' ft by ' + cc + '/' + d + ' ft. Area in square feet?', answer: ans, wrong: [frac(a + cc, b + d), frac(a * d + cc * b, b * d), frac(a * cc, b + d)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'area with fraction sides' };
    } },
    { id: 'g5coord', band: 'g5', unit: 6, name: 'Coordinate Plane', gen(like) {
      const sub = S(like, ['x', 'y', 'move', 'axis', 'pattern']), x = R(1, 9), y = R(1, 9);
      if (sub === 'x') { if (x === y) return this.gen({ sub }); return { sub, text: 'The point (' + x + ', ' + y + ') is how many units to the right of the y-axis?', answer: String(x), wrong: [y, x + y, x + 1].filter(v => v !== x).map(String), key: 'x-coordinate' }; }
      if (sub === 'y') { if (x === y) return this.gen({ sub }); return { sub, text: 'The point (' + x + ', ' + y + ') is how many units above the x-axis?', answer: String(y), wrong: [x, x + y, y + 1].filter(v => v !== y).map(String), key: 'y-coordinate' }; }
      if (sub === 'move') { const r = R(1, 5), u = R(1, 5), ans = '(' + (x + r) + ', ' + (y + u) + ')'; return { sub, text: 'Start at (' + x + ', ' + y + '). Move ' + r + ' right and ' + u + ' up. Where are you?', answer: ans, wrong: ['(' + (x + u) + ', ' + (y + r) + ')', '(' + (y + u) + ', ' + (x + r) + ')', '(' + (x + r) + ', ' + y + ')', '(' + (x + r + u) + ', ' + y + ')', '(' + x + ', ' + (y + u + r) + ')'].filter(s => s !== ans), key: 'move on the grid' }; }
      if (sub === 'axis') { const k = R(2, 9), onX = Math.random() < 0.5, ans = onX ? '(' + k + ', 0)' : '(0, ' + k + ')'; return { sub, text: 'Which point is on the ' + (onX ? 'x' : 'y') + '-axis?', answer: ans, wrong: [onX ? '(0, ' + k + ')' : '(' + k + ', 0)', '(' + k + ', ' + k + ')'], key: 'points on an axis' }; }
      const step = R(2, 9), s0 = R(0, 5); return { sub: 'pattern', text: 'Start at ' + s0 + ' and add ' + step + ': ' + s0 + ', ' + (s0 + step) + ', ' + (s0 + 2 * step) + ', ?', answer: String(s0 + 3 * step), wrong: [s0 + 2 * step + 1, s0 + 4 * step, s0 + 3 * step + 1].map(String), key: 'number patterns' };
    } },

    /* ======================= Grade 6 ======================= */
    { id: 'g6ratio', band: 'g6', unit: 1, name: 'Ratios', gen(like) {
      const sub = S(like, ['equiv', 'part', 'total']);
      if (sub === 'equiv') { const a = R(1, 9), b = R(2, 9), k = R(2, 6); if (a === b) return this.gen({ sub }); return { sub, text: a + ' : ' + b + ' = ' + (a * k) + ' : ?', answer: String(b * k), wrong: [b + k, b * k + a, b * (k + 1), a * k + 1].filter(v => v !== b * k).map(String), key: 'equivalent ratios' }; }
      if (sub === 'total') { const a = R(1, 5), b = R(1, 6), k = R(2, 8); if (a === b) return this.gen({ sub }); return { sub, text: 'Boys to girls is ' + a + ' : ' + b + '. There are ' + ((a + b) * k) + ' students. How many girls?', answer: String(b * k), wrong: [a * k, (a + b) * k - b, b * (k + 1)].filter(v => v !== b * k && v > 0).map(String), key: 'ratio of a total' }; }
      const a = R(1, 5), b = a + R(1, 4), k = R(2, 6); return { sub: 'part', text: 'Red to blue is ' + a + ' : ' + b + '. There are ' + (a * k) + ' red. How many blue?', answer: String(b * k), wrong: [a * k + b, b + k, a * k, b * k + k].filter(v => v !== b * k).map(String), key: 'ratio parts' };
    } },
    { id: 'g6rate', band: 'g6', unit: 1, name: 'Unit Rates', gen(like) {
      const sub = S(like, ['unit', 'speed', 'buy']);
      if (sub === 'speed') { const mph = R(3, 12) * 5, hrs = R(2, 6), mi = mph * hrs; return { sub, text: 'A car goes ' + mi + ' miles in ' + hrs + ' hours. Miles per hour?', answer: String(mph), wrong: [mph + 5, mph - 5, mi - hrs, mph * 2].filter(v => v !== mph && v > 0).map(String), key: 'speed' }; }
      if (sub === 'buy') { const u = shuffle([2, 3, 4, 5, 6]).slice(0, 3), n = [R(2, 5), R(2, 5), R(2, 5)], best = Math.min(...u), opts = u.map((p, i) => n[i] + ' for $' + (n[i] * p)); return { sub, text: 'Which is the best buy (lowest price for each)?', answer: opts[u.indexOf(best)], wrong: opts.filter((o, i) => u[i] !== best), key: 'best buy' }; }
      const each = R(2, 9), n = R(3, 9); return { sub: 'unit', text: n + ' tickets cost $' + (each * n) + '. Cost of 1?', answer: '$' + each, wrong: ['$' + (each + 1), '$' + (each * n - n), '$' + (each - 1 || 10), '$' + n].filter(s => s !== '$' + each), key: 'unit rate' };
    } },
    { id: 'g6percent', band: 'g6', unit: 1, name: 'Percents', gen(like) {
      const sub = S(like, ['p10', 'p20', 'p25', 'p50', 'p75', 'what', 'off', 'whole', 'tofrac']);
      if (sub === 'what') { const p = pick([10, 20, 25, 50, 75]), whole = p === 25 || p === 75 ? R(2, 20) * 4 : p === 50 ? R(2, 40) * 2 : R(1, 15) * 10, part = whole * p / 100; return { sub, text: part + ' is what percent of ' + whole + '?', answer: p + '%', wrong: [100 - p, p === 50 ? 20 : p * 2 > 100 ? p / 2 : p * 2, p + 5, part].filter(v => v !== p && v > 0 && v <= 100).map(v => v + '%'), key: 'what percent' }; }
      if (sub === 'off') { const p = pick([10, 20, 25, 50]), price = p === 25 ? R(2, 20) * 4 : R(1, 10) * 10, save = price * p / 100, sale = price - save; return { sub, text: 'A $' + price + ' toy is ' + p + '% off. Sale price?', answer: '$' + sale, wrong: [save, price - p, sale + save / 2, price + save, price, sale + 5].filter(v => v > 0 && v !== sale && Number.isInteger(v)).map(v => '$' + v), key: 'percent off' }; }
      if (sub === 'whole') { const p = pick([10, 20, 25, 50]), whole = p === 25 ? R(2, 25) * 4 : p === 50 ? R(2, 40) * 2 : R(2, 20) * 10, part = whole * p / 100; return { sub, text: part + ' is ' + p + '% of what number?', answer: String(whole), wrong: [part * p / 100, part + p, whole / 2, whole * 2].filter(v => v !== whole && Number.isInteger(v) && v > 0).map(String), key: 'find the whole' }; }
      if (sub === 'tofrac') { const p = pick([10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90]), ans = frac(p, 100); return { sub, text: 'Write ' + p + '% as a fraction in simplest form.', answer: ans, wrong: [frac(1, p), p + '/10', frac(100 - p, 100)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'percent as a fraction' }; }
      const p = +sub.slice(1), base = p === 25 || p === 75 ? R(1, 12) * 4 : p === 50 ? R(2, 40) * 2 : R(1, 20) * 10, v = base * p / 100;
      return { sub, text: p + '% of ' + base + ' = ?', answer: String(v), wrong: [base - v, v * 2, v + 1, base / 10].filter(x => x !== v && Number.isInteger(x) && x > 0).map(String).concat([String(v + 5)]), key: p + '% of a number' };
    } },
    { id: 'g6gcf', band: 'g6', unit: 2, name: 'GCF & LCM', gen(like) {
      const sub = S(like, ['gcf', 'lcm', 'dist']);
      if (sub === 'lcm') { const pairs = [[2, 3], [3, 4], [4, 6], [2, 5], [3, 5], [4, 5], [6, 8], [3, 6], [4, 10], [6, 9], [5, 6], [2, 7], [6, 10], [8, 12], [9, 12], [4, 7]], [a, b] = pick(pairs), ans = lcm(a, b); return { sub, text: 'Least common multiple of ' + a + ' and ' + b + '?', answer: String(ans), wrong: [a * b === ans ? ans * 2 : a * b, gcd(a, b) === 1 ? ans + a : gcd(a, b), ans + b, Math.max(a, b)].filter(v => v !== ans).map(String), key: 'LCM' }; }
      if (sub === 'dist') { const g = R(2, 9), x = R(2, 9), y = R(2, 9); if (gcd(x, y) !== 1) return this.gen({ sub }); return { sub, text: (g * x) + ' + ' + (g * y) + ' = ' + g + ' × (' + x + ' + ?)', answer: String(y), wrong: [g * y, y + 1, y + g].filter(v => v !== y).map(String), key: 'factor out the GCF' }; }
      const g = pick([2, 3, 4, 5, 6, 7, 8, 9, 12]), xs = shuffle([2, 3, 5, 7]).slice(0, 2), a = g * xs[0], b = g * xs[1], ans = gcd(a, b);
      return { sub: 'gcf', text: 'Greatest common factor of ' + a + ' and ' + b + '?', answer: String(ans), wrong: [ans * 2, ans === 1 ? 2 : 1, Math.min(a, b), ans + 1].filter(v => v !== ans).map(String), key: 'GCF' };
    } },
    { id: 'g6fracdiv', band: 'g6', unit: 2, name: 'Dividing Fractions', gen(like) {
      const sub = S(like, ['byunit', 'general', 'servings']);
      if (sub === 'servings') { const d = pick([2, 3, 4]), n = pn(d), k = R(2, 6), cups = n * k, ans = mixed(cups * d, n); return { sub, text: 'How many ' + n + '/' + d + '-cup servings are in ' + cups + ' cups?', answer: ans, wrong: [mixed(cups * n, d), String(cups + d), String(cups), mixed(cups * d + n, n), mixed(cups, n * d)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'servings' }; }
      if (sub === 'byunit') { const d = pick([2, 3, 4, 6, 8]), b = d * pick([2, 3, 4]), a = pn(d), v = a * b / d; return { sub, text: a + '/' + d + ' ÷ 1/' + b + ' = ?', answer: mixed(a * b, d), wrong: [frac(a, d * b), mixed(a * b + d, d), mixed(b, a * d) === mixed(a * b, d) ? '1' : mixed(b, a * d)].filter(s => s !== mixed(a * b, d)).filter(notSameValue(mixed(a * b, d))), key: '÷ unit fraction', v }; }
      const b = R(2, 6), a = pn(b), d = R(2, 6), cc = pn(d); if (a * d === b * cc) return this.gen({ sub }); const ans = mixed(a * d, b * cc);
      return { sub: 'general', text: a + '/' + b + ' ÷ ' + cc + '/' + d + ' = ?', answer: ans, wrong: [frac(a * cc, b * d), mixed(b * cc, a * d), mixed(a * d + b * cc, b * cc)].filter(s => s !== ans).filter(notSameValue(ans)), key: 'fraction ÷ fraction' };
    } },
    { id: 'g6dec', band: 'g6', unit: 2, name: 'Decimal Operations', gen(like) {
      const sub = S(like, ['add', 'sub', 'mul', 'div', 'long']);
      if (sub === 'add') { const a = R(101, 999), b = R(11, 99) * 10, s = a + b; return { sub, text: dstr(a, 2) + ' + ' + dstr(b, 2) + ' = ?', answer: dstr(s, 2), wrong: [dstr(a + b / 10, 2), dstr(s + 100, 2), dstr(s - 10, 2)].filter(x => x !== dstr(s, 2)), key: 'add decimals' }; }
      if (sub === 'sub') { const a = R(30, 99) * 10, b = R(101, a - 11), d = a - b; return { sub, text: dstr(a, 2) + ' ' + MINUS + ' ' + dstr(b, 2) + ' = ?', answer: dstr(d, 2), wrong: [dstr(d + 10, 2), dstr(d + 100, 2), dstr(Math.abs(a / 10 - b), 2)].filter(x => x !== dstr(d, 2) && +x > 0), key: 'subtract decimals' }; }
      if (sub === 'mul') { const a = R(11, 49), b = R(2, 9), v = a * b; return { sub, text: dstr(a, 1) + ' × 0.' + b + ' = ?', answer: dstr(v, 2), wrong: [dstr(v, 1), dstr(v, 3), dstr(v + 10, 2)].filter(x => x !== dstr(v, 2) && notSameValue(dstr(v, 2))(x)), key: 'decimal × decimal' }; }
      if (sub === 'long') { const d = R(12, 25), q = R(105, 499); return { sub, text: c(d * q) + ' ÷ ' + d + ' = ?', answer: String(q), wrong: [q + 10, q - 10, q + 1, q * 10].filter(v => v !== q).map(c), key: 'long division' }; }
      const k = R(2, 9), q = R(2, 12), n = k * q; return { sub: 'div', text: dstr(n, 1) + ' ÷ 0.' + k + ' = ?', answer: String(q), wrong: [dstr(q, 1), String(q * 10), String(q + 1)].filter(x => x !== String(q) && notSameValue(String(q))(x)), key: 'decimal ÷ decimal' };
    } },
    { id: 'g6integer', band: 'g6', unit: 3, neg: true, name: 'Negative Numbers', gen(like) {
      const sub = S(like, ['opposite', 'greater', 'least', 'abs', 'quadrant', 'temp']);
      if (sub === 'opposite') { const n = R(1, 20) * (Math.random() < 0.5 ? -1 : 1); return { sub, text: 'What is the opposite of ' + neg(n) + '?', answer: neg(-n), wrong: [neg(n), '0', neg(-n + (n > 0 ? -1 : 1))].filter(s => s !== neg(-n)), key: 'opposites' }; }
      if (sub === 'least') { const set = new Set(); while (set.size < 3) set.add(R(-15, 10)); const ns = [...set], ans = Math.min(...ns); return { sub, text: 'Which number is least?', answer: neg(ans), wrong: ns.filter(n => n !== ans).map(neg), key: 'order integers' }; }
      if (sub === 'abs') { const n = R(2, 30) * (Math.random() < 0.7 ? -1 : 1); return { sub, text: '|' + neg(n) + '| = ?', answer: String(Math.abs(n)), wrong: [neg(-Math.abs(n)), String(Math.abs(n) + 1), '0'].filter(s => s !== String(Math.abs(n))), key: 'absolute value' }; }
      if (sub === 'quadrant') { const sx = Math.random() < 0.5 ? -1 : 1, sy = Math.random() < 0.5 ? -1 : 1, x = R(1, 9) * sx, y = R(1, 9) * sy, q = sx > 0 ? (sy > 0 ? 'I' : 'IV') : (sy > 0 ? 'II' : 'III'); return { sub, text: 'The point (' + neg(x) + ', ' + neg(y) + ') is in which quadrant?', answer: q, wrong: shuffle(['I', 'II', 'III', 'IV'].filter(s => s !== q)).slice(0, 2), key: 'quadrants' }; }
      if (sub === 'temp') { const t = R(2, 20); return { sub, text: 'It is ' + t + ' degrees below zero. Which number shows the temperature?', answer: neg(-t), wrong: [String(t), neg(-t * 10), neg(-(t + 1))].filter(s => s !== neg(-t)), key: 'negative numbers in real life' }; }
      let x = R(-15, 5), y = R(-15, 5); while (y === x) y = R(-15, 5); const ans = Math.max(x, y);
      return { sub: 'greater', text: 'Which is greater: ' + neg(x) + ' or ' + neg(y) + '?', answer: neg(ans), wrong: [neg(Math.min(x, y)), 'Equal'], key: 'compare integers' };
    } },
    { id: 'g6exp', band: 'g6', unit: 4, name: 'Exponents & Order of Operations', gen(like) {
      const sub = S(like, ['pow', 'ops', 'paren']);
      if (sub === 'pow') { const b = R(2, 9), e = b <= 4 ? R(2, 4) : R(2, 3), v = Math.pow(b, e); return { sub, text: b + SUP[e] + ' = ?', answer: c(v), wrong: [b * e, Math.pow(b, e - 1), v + b, Math.pow(e, b) > 99999 ? v - 1 : Math.pow(e, b)].filter(x => x !== v).map(c), key: 'exponents' }; }
      if (sub === 'paren') { const a = R(1, 6), b = a % 2 ? pick([1, 3, 5]) : pick([2, 4, 6]), s = a + b, sq = s * s, d = pick([2, 4]), v = sq / d; return { sub, text: '(' + a + ' + ' + b + ')² ÷ ' + d + ' = ?', answer: String(v), wrong: [(a * a + b * b) / d, a + b * b / d, v * 2, (a + b) * 2 / d, a * a + b * b, sq].filter(x => x !== v && Number.isInteger(x) && x > 0).map(String), key: '(a + b)² ÷ c' }; }
      const a = R(1, 9), b = R(2, 6), e = R(2, 3), v = a + b * Math.pow(2, e);
      return { sub: 'ops', text: a + ' + ' + b + ' × 2' + SUP[e] + ' = ?', answer: String(v), wrong: [Math.pow(a + b, 1) * Math.pow(2, e), a + b * 2 * e, Math.pow(a + 2 * b, 1) + e].filter(x => x !== v).map(String), key: 'order of operations' };
    } },
    { id: 'g6expr', band: 'g6', unit: 4, name: 'Expressions with Variables', gen(like) {
      const sub = S(like, ['eval', 'words', 'equiv', 'like']);
      if (sub === 'eval') { const a = R(2, 9), b = R(1, 12), x = R(2, 9), v = a * x + b; return { sub, text: 'Find ' + a + 'x + ' + b + ' when x = ' + x + '.', answer: String(v), wrong: [a + x + b, Number(String(a) + String(x)) + b, a * (x + b)].filter(q => q !== v).map(String), key: 'evaluate an expression' }; }
      if (sub === 'words') { const k = R(2, 12), w = pick(['more than', 'less than', 'times']), v = pick(['n', 'm', 'y']); const ans = w === 'more than' ? v + ' + ' + k : w === 'less than' ? v + ' ' + MINUS + ' ' + k : k + v; const all = [v + ' + ' + k, v + ' ' + MINUS + ' ' + k, k + v, k + ' ' + MINUS + ' ' + v]; return { sub, text: 'Which expression means ' + k + ' ' + w + ' ' + v + '?', answer: ans, wrong: all.filter(s => s !== ans), key: 'write an expression' }; }
      if (sub === 'like') { const a = R(2, 9), b = R(2, 9), v = pick(['x', 'y', 'n']); return { sub, text: a + v + ' + ' + b + v + ' = ?', answer: (a + b) + v, wrong: [(a + b) + v + '²', (a * b) + v, String(a + b) + ' + ' + v].filter(s => s !== (a + b) + v), key: 'combine like terms' }; }
      const k = R(2, 9), b = R(1, 9), ans = k + 'x + ' + (k * b);
      return { sub: 'equiv', text: 'Which is equal to ' + k + '(x + ' + b + ')?', answer: ans, wrong: [k + 'x + ' + b, 'x + ' + (k * b), (k + b) + 'x'].filter(s => s !== ans), key: 'distributive property' };
    } },
    { id: 'g6eq', band: 'g6', unit: 4, name: 'One-Step Equations', gen(like) {
      const sub = S(like, ['add', 'sub', 'mul', 'div']), x = R(2, 20), k = R(2, 12);
      if (sub === 'add') return { sub, text: 'x + ' + k + ' = ' + (x + k) + '. What is x?', answer: String(x), wrong: [x + 2 * k, x + k, x + 1].filter(v => v !== x).map(String), key: 'x + a = b' };
      if (sub === 'sub') return { sub, text: 'x ' + MINUS + ' ' + k + ' = ' + x + '. What is x?', answer: String(x + k), wrong: pos([x - k, x, x + k + 1]).filter(v => v > 0 && v !== x + k).map(String), key: 'x − a = b' };
      if (sub === 'div') { const q = R(2, 12); return { sub, text: 'x ÷ ' + k + ' = ' + q + '. What is x?', answer: String(q * k), wrong: [q + k, q * k + k, q].filter(v => v !== q * k).map(String), key: 'x ÷ a = b' }; }
      const m = R(2, 9); return { sub: 'mul', text: m + 'x = ' + (m * x) + '. What is x?', answer: String(x), wrong: [m * x - m, m * x + m, x + 1].filter(v => v !== x).map(String), key: 'ax = b' };
    } },
    { id: 'g6area', band: 'g6', unit: 5, name: 'Area, Surface Area & Volume', gen(like) {
      const sub = S(like, ['tri', 'para', 'cubesa', 'vol']);
      if (sub === 'tri') { const b = R(2, 12) * 2, h = R(2, 12), v = b * h / 2; return { sub, text: 'A triangle has a base of ' + b + ' and a height of ' + h + '. Area?', answer: String(v), wrong: [b * h, b + h, v + h].filter(x => x !== v).map(String), key: 'area of a triangle' }; }
      if (sub === 'para') { const b = R(3, 15), h = R(2, 12), s = h + R(1, 4); return { sub, text: 'A parallelogram has a base of ' + b + ', a height of ' + h + ' and a slanted side of ' + s + '. Area?', answer: String(b * h), wrong: [b * s, b * h / 2 === Math.floor(b * h / 2) ? b * h / 2 : b * h + 1, 2 * (b + s)].filter(x => x !== b * h).map(String), key: 'area of a parallelogram' }; }
      if (sub === 'cubesa') { const s = R(2, 9); return { sub, text: 'Surface area of a cube with edges of ' + s + '?', answer: String(6 * s * s), wrong: [s * s * s, 4 * s * s, 6 * s].filter(x => x !== 6 * s * s).map(String), key: 'surface area of a cube' }; }
      const l = R(2, 8), w = R(2, 6) * 2, h = '1/2', v = l * w / 2; return { sub: 'vol', text: 'A box is ' + l + ' by ' + w + ' by ' + h + ' units. Volume in cubic units?', answer: String(v), wrong: [l * w, l + w, l * w * 2].filter(x => x !== v).map(String), key: 'volume with a fraction edge' };
    } },
    { id: 'g6stats', band: 'g6', unit: 6, name: 'Mean, Median & Range', gen(like) {
      const sub = S(like, ['mean', 'median', 'range', 'mode']);
      if (sub === 'mean') { const n = pick([3, 4, 5]), m = R(4, 20); let xs = []; for (let i = 0; i < n - 1; i++) xs.push(m + R(-4, 4)); xs.push(m * n - xs.reduce((s, v) => s + v, 0)); if (xs[n - 1] < 1 || xs[n - 1] > 40) return this.gen({ sub }); xs = shuffle(xs); const sorted = xs.slice().sort((a, b) => a - b); return { sub, text: 'Mean of ' + xs.join(', ') + '?', answer: String(m), wrong: [m + 1, m - 1, sorted[n - 1] - sorted[0], xs.reduce((s, v) => s + v, 0)].filter((v, i, a) => v !== m && v > 0 && a.indexOf(v) === i).map(String), key: 'mean' }; }
      const n = pick([5, 7]), xs = []; while (xs.length < n) { const v = R(1, 30); if (xs.indexOf(v) < 0) xs.push(v); }
      const sorted = xs.slice().sort((a, b) => a - b);
      if (sub === 'range') { const v = sorted[n - 1] - sorted[0]; return { sub, text: 'Range of ' + xs.join(', ') + '?', answer: String(v), wrong: [sorted[n - 1], sorted[(n - 1) / 2], v + 1].filter((x, i, a) => x !== v && a.indexOf(x) === i).map(String), key: 'range' }; }
      if (sub === 'mode') { const d = pick(xs); const ys = shuffle(xs.slice(0, n - 1).concat([d, d])); const counts = {}; ys.forEach(v => counts[v] = (counts[v] || 0) + 1); const top = Object.keys(counts).filter(k => counts[k] === Math.max(...Object.values(counts))); if (top.length !== 1) return this.gen({ sub }); const ans = +top[0]; const others = [...new Set(ys)].filter(v => v !== ans); return { sub, text: 'Mode of ' + ys.join(', ') + '?', answer: String(ans), wrong: shuffle(others).slice(0, 3).map(String), key: 'mode' }; }
      const med = sorted[(n - 1) / 2];
      return { sub: 'median', text: 'Median of ' + xs.join(', ') + '?', answer: String(med), wrong: [xs[(n - 1) / 2] === med ? sorted[(n - 1) / 2 + 1] : xs[(n - 1) / 2], sorted[(n - 1) / 2 - 1], sorted[(n - 1) / 2 + 1]].filter((v, i, a) => v !== med && a.indexOf(v) === i).map(String), key: 'median' };
    } }
  ];

  /* ---------------- Grades, modules and topic choices ---------------- */
  const BANDS = [
    { id: 'k1', name: 'Grades K–1', short: 'K–1', units: ['Kindergarten: counting & comparing to 10', 'Kindergarten: adding & subtracting to 10', 'Kindergarten: teen numbers & counting to 100', 'Grade 1: adding & subtracting to 20', 'Grade 1: tens & ones', 'Grade 1: adding tens to 100'] },
    { id: 'g2', name: 'Grade 2', short: '2', units: ['Place value to 1,000', 'Adding & subtracting within 200', 'Shapes, time & equal parts', 'Adding & subtracting within 1,000', 'Money & measurement', 'Equal groups & arrays'] },
    { id: 'g3', name: 'Grade 3', short: '3', units: ['× and ÷ with 2, 3, 4, 5, 10', 'Rounding, + and − to 1,000', '× and ÷ with 0, 1, 6, 7, 8, 9', 'Multiplication & area', 'Fractions as numbers', 'Time & perimeter'] },
    { id: 'g4', name: 'Grade 4', short: '4', units: ['Place value, + and − with big numbers', '× and ÷ with tens & ones, factors', 'Multi-digit × and ÷', 'Fractions', 'Decimals: tenths & hundredths', 'Angles'] },
    { id: 'g5', name: 'Grade 5', short: '5', units: ['Whole-number × and ÷', 'Adding & subtracting fractions', 'Multiplying & dividing fractions', 'Decimals', 'Area & volume', 'Coordinate plane'] },
    { id: 'g6', name: 'Grade 6', short: '6', units: ['Ratios, rates & percents', 'Fractions, decimals, GCF & LCM', 'Negative numbers', 'Expressions & equations', 'Area, surface area & volume', 'Statistics'] }
  ];
  const byId = {}; CATS.forEach(cat => { byId[cat.id] = cat; cat.grade = BANDS.find(b => b.id === cat.band).short; });
  const bandById = id => BANDS.find(b => b.id === id) || BANDS[0];

  /* About how far a class has gotten in the six modules by this month (Aug–Sep: 1 … May: 6). */
  function modulesSoFar(date) { return [3, 4, 5, 5, 6, 6, 6, 1, 1, 2, 2, 3][(date || new Date()).getMonth()]; }

  /* Topic strings: 'u:g5:1-2' modules 1–2 of grade 5 · 'cat:g5fracadd' one topic · 'band:g5' (older) whole year */
  function parseTopic(t) {
    t = String(t || '');
    let m = t.match(/^u:(k1|g[2-6]):([1-6])-([1-6])$/); if (m && +m[2] <= +m[3]) return { kind: 'units', band: m[1], from: +m[2], to: +m[3] };
    m = t.match(/^cat:([a-z0-9]+)$/); if (m && byId[m[1]]) return { kind: 'cat', band: byId[m[1]].band, cat: byId[m[1]] };
    m = t.match(/^band:(k1|g[2-6])$/); if (m) return { kind: 'units', band: m[1], from: 1, to: 6 };
    return null;
  }
  const validTopic = t => !!parseTopic(t);
  const soFarTopic = (band, date) => 'u:' + band + ':1-' + modulesSoFar(date);
  function topicLabel(t, opts) {
    const p = parseTopic(t); if (!p) return '';
    const b = bandById(p.band), word = p.band === 'k1' ? 'Unit' : 'Module';
    if (p.kind === 'cat') return b.name + ' · ' + p.cat.name;
    if (p.band === 'k1' && p.from === 1 && p.to === 3) return b.name + ' · Kindergarten';
    if (p.band === 'k1' && p.from === 4 && p.to === 6) return b.name + ' · Grade 1';
    if (p.from === 1 && p.to === 6) return b.name + ' · Whole year';
    if (p.from === p.to) return b.name + ' · ' + word + ' ' + p.from + (opts && opts.short ? '' : ': ' + b.units[p.from - 1]);
    return b.name + ' · ' + word + 's ' + p.from + '–' + p.to;
  }
  /* Choices for a grade's topic menu: [{ group, items: [{ value, label }] }] */
  function topicOptions(band, date) {
    const b = bandById(band), word = band === 'k1' ? 'Unit' : 'Module', n = modulesSoFar(date), out = [];
    const mix = [{ value: soFarTopic(band, date), label: 'Learned so far: ' + word + (n > 1 ? 's 1–' + n : ' 1') + ' (typical for this month)' }];
    for (let k = 2; k <= 6; k++) if (k !== n) mix.push({ value: 'u:' + band + ':1-' + k, label: k === 6 ? 'Whole year (' + word + 's 1–6)' : word + 's 1–' + k });
    if (band === 'k1') { mix.push({ value: 'u:k1:1-3', label: 'Kindergarten only' }); mix.push({ value: 'u:k1:4-6', label: 'Grade 1 only' }); }
    out.push({ group: 'Mixed practice', items: mix });
    b.units.forEach((name, i) => {
      const cats = CATS.filter(cat => cat.band === band && cat.unit === i + 1);
      out.push({ group: word + ' ' + (i + 1) + ': ' + name, items: [{ value: 'u:' + band + ':' + (i + 1) + '-' + (i + 1), label: 'All of ' + word.toLowerCase() + ' ' + (i + 1) }].concat(cats.map(cat => ({ value: 'cat:' + cat.id, label: cat.name }))) });
    });
    return out;
  }

  /* Turn generator output into a 3-choice problem. */
  function finalize(cat, raw) {
    let choices, filled = false;
    if (raw.fixed) choices = raw.fixed.slice();
    else {
      const seen = new Set([raw.answer]), wrong = [];
      const isNeg = v => /^\$?[-−]\$?\d/.test(String(v));
      const allowNeg = !!cat.neg || isNeg(raw.answer);   // negative choices only in the negative-numbers topic
      shuffle(raw.wrong.slice()).forEach(w => { if (wrong.length < 2 && w !== undefined && w !== '' && w !== 'NaN' && !seen.has(w) && (allowNeg || !isNeg(w))) { seen.add(w); wrong.push(w); } });
      let k = 1;
      while (wrong.length < 2) {   // safety net only; tools/check-choices.js makes sure it is never needed
        filled = true;
        const base = parseFloat(String(raw.answer).replace(/[^\d.\-]/g, '')) || 0;
        const cand = String(base + k * 3 + wrong.length);
        if (!seen.has(cand)) { seen.add(cand); wrong.push(cand); }
        k++;
      }
      choices = shuffle([raw.answer].concat(wrong));
    }
    return { cat: cat.id, catName: cat.name, grade: cat.grade, band: cat.band, sub: raw.sub, key: raw.key, text: raw.text, answer: raw.answer, choices, raw, filled };
  }

  /* ---------------- Session mastery ---------------- */
  function Session() {
    this.topic = soFarTopic('k1');
    this.answered = 0; this.correct = 0;
    this.streak = 0; this.bestStreak = 0;
    this.byCat = {};                 // cat -> { a, c }
    this.facts = {};                 // key -> { a, c, cat, text, answer }
    this.requeue = [];               // { cat, sub, like, due, misses }
    this.history = [];               // last 12 texts to avoid repeats
  }

  Session.prototype.pool = function () {
    const p = parseTopic(this.topic) || parseTopic(soFarTopic('k1'));
    if (p.kind === 'cat') return [p.cat];
    return CATS.filter(cat => cat.band === p.band && cat.unit >= p.from && cat.unit <= p.to);
  };

  Session.prototype.next = function () {
    // Due re-queued practice first, but only if it belongs to the current topic.
    const pool = this.pool();
    this.requeue.forEach(r => { r.due--; });
    const due = this.requeue.find(r => r.due <= 0 && pool.indexOf(byId[r.cat]) >= 0);
    let p, tries = 0;
    if (due) {
      p = finalize(byId[due.cat], byId[due.cat].gen(Object.assign({ sub: due.sub }, due.like)));
      p.practice = true;
      due.due = 3;
    } else {
      do { const cat = pick(pool); p = finalize(cat, cat.gen()); tries++; }
      while (tries < 6 && this.history.indexOf(p.text) >= 0);
    }
    this.history.push(p.text); if (this.history.length > 12) this.history.shift();
    return p;
  };

  Session.prototype.record = function (p, ok) {
    this.answered++;
    const st = this.byCat[p.cat] || (this.byCat[p.cat] = { a: 0, c: 0 });
    st.a++;
    const f = this.facts[p.key] || (this.facts[p.key] = { a: 0, c: 0, cat: p.cat, text: p.text, answer: p.answer });
    f.a++; f.text = p.text; f.answer = p.answer;
    const rq = this.requeue.findIndex(r => r.cat === p.cat && r.sub === p.sub);
    if (ok) {
      this.correct++; st.c++; f.c++;
      this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak);
      if (rq >= 0 && p.practice) this.requeue.splice(rq, 1);   // mastered: stop re-queuing
    } else {
      this.streak = 0;
      if (rq >= 0) { this.requeue[rq].misses++; this.requeue[rq].due = 2; this.requeue[rq].like = p.raw; }
      else this.requeue.push({ cat: p.cat, sub: p.sub, like: p.raw, due: 2 + Math.floor(Math.random() * 2), misses: 1 });
      if (this.requeue.length > 8) this.requeue.shift();
    }
  };

  Session.prototype.accuracy = function () { return this.answered ? this.correct / this.answered : null; };

  Session.prototype.weakest = function (n) {
    return Object.keys(this.facts).map(k => Object.assign({ key: k }, this.facts[k]))
      .filter(f => f.c < f.a)
      .sort((x, y) => (x.c / x.a) - (y.c / y.a) || y.a - x.a)
      .slice(0, n || 5);
  };

  MD.Questions = { CATS, BANDS, byId, bandById, Session, finalize, parseTopic, validTopic, topicLabel, topicOptions, soFarTopic, modulesSoFar };
})(globalThis.MD = globalThis.MD || {});
