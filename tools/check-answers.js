// Independent solver: reads only each question's text and choices, works out the answer itself
// (never using the game's answer logic) and confirms exactly one choice is correct.
// Usage: node tools/check-answers.js [path/to/questions.js] [questions per topic]
const file = require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'js', 'questions.js'));
const N = +process.argv[3] || 12000;
globalThis.MD = {}; require(file); const Q = MD.Questions;

const SUPS = { '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6 };
const clean = s => String(s).replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
const nocomma = s => String(s).replace(/(\d),(?=\d{3}\b)/g, '$1');
/* value of a choice: 12 · 1,200 · −5 · 3/4 · 2 1/3 · $1.25 · 45¢ · 30% · 55° */
function val(s) {
  s = nocomma(clean(s)).replace(/[$¢%°\s]+$/g, '').replace(/^\$/, '').trim();
  let m = s.match(/^(-?)(\d+) (\d+)\/(\d+)$/); if (m) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
  m = s.match(/^(-?\d+)\/(\d+)$/); if (m) return m[1] / m[2];
  return /^-?\d*\.?\d+$/.test(s) ? +s : NaN;
}
const num = s => val(s);
const eq = (a, b) => Math.abs(a - b) < 1e-9;
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const prime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const lowest = s => { const m = String(s).match(/(\d+)\/(\d+)$/); return !m || gcd(+m[1], +m[2]) === 1; };
const properMixed = s => { const m = String(s).match(/^(\d+) (\d+)\/(\d+)$/); return !m || +m[2] < +m[3]; };
/* turn a math expression into JavaScript */
function js(ex) {
  ex = nocomma(clean(ex)).replace(/\[/g, '(').replace(/\]/g, ')').replace(/[²³⁴⁵⁶]/g, ch => '**' + SUPS[ch]);
  ex = ex.replace(/(\d+) (\d+)\/(\d+)/g, '($1+$2/$3)').replace(/(\d+)\/(\d+)/g, '($1/$2)');
  return ex;
}
const evalx = ex => Function('return (' + js(ex) + ')')();
const mins = t => { const [h, m] = t.split(':').map(Number); return (h % 12) * 60 + m; };
const clock = x => { x = ((x % 720) + 720) % 720; const h = Math.floor(x / 60), m = x % 60; return (h === 0 ? 12 : h) + ':' + String(m).padStart(2, '0'); };
const listNums = s => s.split(/,\s*/).map(x => val(x));

function judge(text, choices) {
  const t = clean(text); let m;
  const byVal = v => ch => eq(val(ch), v);
  const isText = ch => ch === String(ch);
  /* ---------- counting & comparing ---------- */
  if ((m = text.match(/^How many stars\?\s+(★+)$/))) return byVal(m[1].length);
  if ((m = t.match(/^What number comes after (\d+)\?$/))) return byVal(+m[1] + 1);
  if ((m = t.match(/^What number comes just before (\d+)\?$/))) return byVal(+m[1] - 1);
  if ((m = t.match(/^Which is (more|less): (\d+) or (\d+)\?$/))) { const v = m[1] === 'more' ? Math.max(+m[2], +m[3]) : Math.min(+m[2], +m[3]); return ch => ch !== 'Same' && eq(val(ch), v); }
  if ((m = t.match(/^Which number is (greatest|least)\?$/))) { const vs = choices.map(val); const target = m[1] === 'greatest' ? Math.max(...vs) : Math.min(...vs); return byVal(target); }
  if ((m = t.match(/^Which number is (even|odd)\?$/))) return ch => Math.abs(val(ch) % 2) === (m[1] === 'odd' ? 1 : 0);
  if (t === 'Which number is prime?') return ch => prime(val(ch));
  if (t === 'Which number is composite?') return ch => val(ch) > 3 && !prime(val(ch));
  if ((m = t.match(/^Which is a factor of (\d+)\?$/))) return ch => +m[1] % val(ch) === 0;
  if ((m = t.match(/^Which is a multiple of (\d+)\?$/))) return ch => val(ch) % +m[1] === 0;
  if ((m = nocomma(t).match(/^(-?\d+)\s+\?\s+(-?\d+)$/))) { const a = +m[1], b = +m[2]; return ch => ch === (a < b ? '<' : a > b ? '>' : '='); }
  if ((m = t.match(/^Which is greater: (\S+) or (\S+)\?$/))) { const a = val(m[1]), b = val(m[2]); return ch => eq(a, b) ? ch === 'Equal' : ch !== 'Equal' && eq(val(ch), Math.max(a, b)); }
  if ((m = t.match(/^(?:Count by tens|Skip count by \d+s|Start at \d+ and add \d+): ([\d, ]+), \?$/))) { const xs = listNums(m[1]); const d = xs[1] - xs[0]; if (!xs.every((x, i) => !i || x - xs[i - 1] === d)) return () => false; return byVal(xs[xs.length - 1] + d); }
  if ((m = t.match(/^(\d+) is 10 and how many more\?$/))) return byVal(m[1] - 10);
  if ((m = t.match(/^How many tens are in (\d+)\?$/))) return byVal(Math.floor(m[1] / 10));
  if ((m = t.match(/^(\d+) tens? and (\d+) ones? = \?$/))) return byVal(m[1] * 10 + +m[2]);
  if (t === 'Which pair makes 10?') return ch => eq(evalx(ch), 10);
  if ((m = t.match(/^(\d+) = (\d+) \+ \?$/))) return byVal(m[1] - m[2]);
  /* ---------- place value ---------- */
  if ((m = t.match(/^In ([\d,]+), which digit is in the (ones|tens|hundreds|thousands) place\?$/))) { const d = nocomma(m[1]).split('').reverse(); return byVal(+d[['ones', 'tens', 'hundreds', 'thousands'].indexOf(m[2])]); }
  if ((m = t.match(/^In (\d+)\.(\d+), which digit is in the (tenths|hundredths|thousandths) place\?$/))) return byVal(+m[2][['tenths', 'hundredths', 'thousandths'].indexOf(m[3])]);
  if ((m = t.match(/^What is the value of the (\d) in ([\d,]+)\?$/))) { const d = nocomma(m[2]).split('').reverse(); const vs = d.map((x, i) => x === m[1] ? +x * 10 ** i : null).filter(x => x !== null); return ch => vs.length === 1 && vs.includes(val(ch)); }
  if ((m = t.match(/^(\d+) hundreds? \+ (\d+) tens? \+ (\d+) ones?$/))) return byVal(m[1] * 100 + m[2] * 10 + +m[3]);
  if ((m = t.match(/^Which number is ([\d,.+ ]+)\?$/))) return byVal(evalx(m[1]));
  if ((m = t.match(/^What is ([\d,]+) (more|less) than ([\d,]+)\?$/))) return byVal(m[2] === 'more' ? val(m[3]) + val(m[1]) : val(m[3]) - val(m[1]));
  if ((m = t.match(/^Round ([\d,]+) to the nearest ([\d,]+)$/))) { const n = val(m[1]), u = val(m[2]); return byVal(Math.floor(n / u + 0.5) * u); }
  if ((m = t.match(/^Round ([\d.]+) to the nearest (whole number|tenth|hundredth)\.$/))) { const p = { 'whole number': 0, tenth: 1, hundredth: 2 }[m[2]]; const k = 10 ** p, x = Math.round(+m[1] * 1000); return byVal(Math.floor(x / (1000 / k) + 0.5) / k); }
  if ((m = t.match(/^Round to the nearest 100, then add: (\d+) \+ (\d+) ≈ \?$/))) { const r = x => Math.floor(x / 100 + 0.5) * 100; return byVal(r(+m[1]) + r(+m[2])); }
  /* ---------- shapes, time, money, measurement ---------- */
  if ((m = t.match(/^How many sides does a (\w+) have\?$/))) return byVal({ triangle: 3, quadrilateral: 4, pentagon: 5, hexagon: 6 }[m[1]]);
  if ((m = t.match(/^How many (halves|thirds|fourths) make one whole\?$/))) return byVal({ halves: 2, thirds: 3, fourths: 4 }[m[1]]);
  if ((m = t.match(/^A \w+ is cut into (\d) equal parts\. Each part is called a ___\.$/))) return ch => ch === { 2: 'half', 3: 'third', 4: 'fourth' }[m[1]];
  if ((m = t.match(/^What time is (half|quarter) past (\d+)\?$/))) return ch => ch === m[2] + ':' + (m[1] === 'half' ? '30' : '15');
  if ((m = t.match(/^What time is (\d+) minutes after (\d+:\d\d)\?$/))) return ch => ch === clock(mins(m[2]) + +m[1]);
  if ((m = t.match(/^Recess starts at (\d+:\d\d) and lasts (\d+) minutes\. When does it end\?$/))) return ch => ch === clock(mins(m[1]) + +m[2]);
  if ((m = t.match(/^A show ends at (\d+:\d\d)\. It was (\d+) minutes long\. When did it start\?$/))) return ch => ch === clock(mins(m[1]) - m[2]);
  if ((m = t.match(/^How many minutes from (\d+:\d\d) to (\d+:\d\d)\?$/))) return byVal(((mins(m[2]) - mins(m[1])) + 720) % 720);
  if ((m = t.match(/^How many cents is (.+)\?$/))) { const v = { quarter: 25, dime: 10, nickel: 5, penny: 1, pennies: 1 }; let tot = 0; m[1].replace(/(\d+) (quarters?|dimes?|nickels?|penny|pennies)/g, (_, k, w) => { tot += +k * (v[w] || v[w.replace(/s$/, '')]); }); return ch => /¢$/.test(ch) && eq(val(ch), tot); }
  if ((m = t.match(/^How many dollars is (.+)\?$/))) { let tot = 0; m[1].replace(/(\d+) (ten|five|one)-dollar bills?/g, (_, k, w) => { tot += +k * { ten: 10, five: 5, one: 1 }[w]; }); return ch => /^\$/.test(ch) && eq(val(ch), tot); }
  if ((m = t.match(/^How many (dimes|nickels|quarters|pennies) make \$1\?$/))) return byVal(100 / { dimes: 10, nickels: 5, quarters: 25, pennies: 1 }[m[1]]);
  if ((m = t.match(/^You have (\d+)¢ and spend (\d+)¢\. How much is left\?$/))) return ch => /¢$/.test(ch) && eq(val(ch), m[1] - m[2]);
  if ((m = t.match(/^1 (foot|yard|meter) = how many (\w+)\?$/))) return byVal({ foot: 12, yard: 3, meter: 100 }[m[1]]);
  if ((m = t.match(/^Two sticks are (\d+) cm and (\d+) cm long\. How many cm in all\?$/))) return byVal(+m[1] + +m[2]);
  if ((m = t.match(/^A red ribbon is (\d+) inches\. A blue ribbon is (\d+) inches\. How many inches longer is the red one\?$/))) return byVal(m[1] - m[2]);
  if ((m = t.match(/^([\d,]+) (kilometers|meters|kilograms|liters|centimeters|grams|milliliters) = how many (\w+)\?$/))) { const f = { kilometers: ['meters', 1000], meters: ['centimeters', 100], kilograms: ['grams', 1000], liters: ['milliliters', 1000] }; const n = val(m[1]); if (f[m[2]] && f[m[2]][0] === m[3]) return byVal(n * f[m[2]][1]); const back = Object.keys(f).find(k => f[k][0] === m[2] && k === m[3]); return back ? byVal(n / f[back][1]) : null; }
  /* ---------- multiplication & division stories ---------- */
  if ((m = t.match(/^(\d+) rows of (\d+) = \?$/))) return byVal(m[1] * m[2]);
  if ((m = t.match(/^(\d+) \w+ with (\d+) \w+ each\. How many in all\?$/))) return byVal(m[1] * m[2]);
  if ((m = t.match(/^\w+ has (\d+) boxes of (\d+) crayons and gives away (\d+) crayons\. How many crayons are left\?$/))) return byVal(m[1] * m[2] - m[3]);
  if ((m = t.match(/^A room has (\d+) rows of (\d+) chairs and (\d+) more chairs\. How many chairs\?$/))) return byVal(m[1] * m[2] + +m[3]);
  if ((m = t.match(/^(\d+) stickers are shared equally by (\d+) kids\. Then each kid gets (\d+) more\. How many does each kid have now\?$/))) return byVal(m[1] / m[2] + +m[3]);
  if ((m = t.match(/^(\d+) is how many times as many as (\d+)\?$/))) return byVal(m[1] / m[2]);
  if ((m = t.match(/^\w+ has (\d+) times as many stickers as \w+\. \w+ has (\d+)\. How many does \w+ have\?$/))) return byVal(m[1] * m[2]);
  if ((m = t.match(/^What is (\d+) times as many as (\d+)\?$/))) return byVal(m[1] * m[2]);
  if ((m = t.match(/^(\d+) students ride in vans\. Each van holds (\d+) students\. How many vans are needed\?$/))) return byVal(Math.ceil(m[1] / m[2]));
  if ((m = t.match(/^Each box holds (\d+) eggs\. How many boxes can be filled with (\d+) eggs\?$/))) return byVal(Math.floor(m[2] / m[1]));
  if ((m = t.match(/^If (\d+) \* (\d+) = (\d+), then (\d+) \/ (\d+) = \?$/))) { if (m[1] * m[2] !== +m[3]) return () => false; return byVal(m[4] / m[5]); }
  if ((m = nocomma(t).match(/^(\d+) \/ (\d+) = \?$/))) { const n = +m[1], d = +m[2], q = Math.floor(n / d), r = n % d; return ch => r ? ch === q + ' R' + r : eq(val(ch), q); }
  if ((m = t.match(/^(\d+) \w+ shared by (\d+) kids\. How many left over\?$/))) return byVal(m[1] % m[2]);
  if ((m = t.match(/^\w+ has (\d+) shells and finds (\d+) more\. How many now\?$/))) return byVal(+m[1] + +m[2]);
  if ((m = t.match(/^\w+ has (\d+) stickers and gives away (\d+)\. How many left\?$/))) return byVal(m[1] - m[2]);
  /* ---------- area, perimeter, volume ---------- */
  if ((m = t.match(/^Rectangle (\d+) by (\d+)\. Area\?$/))) return byVal(m[1] * m[2]);
  if ((m = t.match(/^Rectangle (\d+) by (\d+)\. Perimeter\?$/))) return byVal(2 * (+m[1] + +m[2]));
  if ((m = t.match(/^Square with sides of (\d+)\. (Area|Perimeter)\?$/))) return byVal(m[2] === 'Area' ? m[1] * m[1] : 4 * m[1]);
  if ((m = t.match(/^Area is (\d+), one side is (\d+)\. Other side\?$/))) return byVal(m[1] / m[2]);
  if ((m = t.match(/^Rectangle perimeter is (\d+), one side is (\d+)\. Other side\?$/))) return byVal(m[1] / 2 - m[2]);
  if ((m = t.match(/^A rectangle is covered by (\d+) rows of (\d+) unit squares\. What is its area in square units\?$/))) return byVal(m[1] * m[2]);
  if ((m = t.match(/^A shape is made of a (\d+) by (\d+) rectangle and a (\d+) by (\d+) rectangle\. Total area\?$/))) return byVal(m[1] * m[2] + m[3] * m[4]);
  if ((m = t.match(/^A triangle has sides of (\d+), (\d+) and (\d+) cm\. Perimeter in cm\?$/))) return byVal(+m[1] + +m[2] + +m[3]);
  if ((m = t.match(/^A cube has edges of (\d+) cm\. Volume in cubic cm\?$/))) return byVal(m[1] ** 3);
  if ((m = t.match(/^A box has a volume of (\d+) cubic units\. It is (\d+) by (\d+) by \?\.$/))) return byVal(m[1] / m[2] / m[3]);
  if ((m = t.match(/^Two boxes are (\d+) by (\d+) by (\d+) and (\d+) by (\d+) by (\d+)\. Total volume\?$/))) return byVal(m[1] * m[2] * m[3] + m[4] * m[5] * m[6]);
  if ((m = t.match(/^A box is (\d+) by (\d+) by ([\d/]+)(?: units)?\. Volume in cubic units\?$/))) return byVal(m[1] * m[2] * val(m[3]));
  if ((m = t.match(/^A rectangle is ([\d /]+) ft by ([\d /]+) ft\. Area in square feet\?$/))) { const v = val(m[1]) * val(m[2]); return ch => eq(val(ch), v) && lowest(ch) && properMixed(ch); }
  if ((m = t.match(/^A triangle has a base of (\d+) and a height of (\d+)\. Area\?$/))) return byVal(m[1] * m[2] / 2);
  if ((m = t.match(/^A parallelogram has a base of (\d+), a height of (\d+) and a slanted side of (\d+)\. Area\?$/))) return byVal(m[1] * m[2]);
  if ((m = t.match(/^Surface area of a cube with edges of (\d+)\?$/))) return byVal(6 * m[1] * m[1]);
  /* ---------- fractions & decimals ---------- */
  if ((m = t.match(/^A number line from 0 to 1 is split into (\d+) equal parts\. What fraction is at mark (\d+)\?$/))) return ch => ch === m[2] + '/' + m[1];
  if ((m = t.match(/^A shape has (\d+) equal parts\. (\d+) parts? (?:is|are) shaded\. What fraction is shaded\?$/))) return ch => ch === m[2] + '/' + m[1];
  if ((m = t.match(/^Simplify (\d+)\/(\d+)$/))) return ch => eq(val(ch), m[1] / m[2]) && lowest(ch);
  if ((m = t.match(/^Which fraction equals (\d+)\/(\d+)\?$/))) return byVal(m[1] / m[2]);
  if ((m = t.match(/^(\d+)\/(\d+) = \?\/(\d+)$/))) return ch => eq(val(ch) / m[3], m[1] / m[2]);
  if ((m = t.match(/^(\d+)\/10 \+ (\d+)\/100 = \?\/100$/))) return byVal(m[1] * 10 + +m[2]);
  if ((m = t.match(/^Write (\d+)\/(\d+) as a decimal\.$/))) return ch => /^\d*\.\d+$/.test(ch) && eq(val(ch), m[1] / m[2]);
  if ((m = t.match(/^Write ([\d.]+) as a fraction\.$/))) return ch => /\/(10|100|1000)$/.test(ch) && eq(val(ch), +m[1]);
  if ((m = t.match(/^Each serving is (\d+\/\d+) cup\. How many cups for (\d+) servings\?$/))) return byVal(val(m[1]) * m[2]);
  if ((m = t.match(/^Write (\d+) \/ (\d+) as a fraction\.$/))) return ch => ch === m[1] + '/' + m[2];
  if ((m = t.match(/^Write (\d+) \/ (\d+) as a mixed number\.$/))) return ch => / /.test(ch) && eq(val(ch), m[1] / m[2]) && lowest(ch) && properMixed(ch);
  if ((m = t.match(/^(\d+) friends share (\d+) pizzas? equally\. How much pizza does each get\?$/))) return byVal(m[2] / m[1]);
  if ((m = t.match(/^(\d+\/\d+) of (\d+) = \?$/))) return byVal(val(m[1]) * m[2]);
  if ((m = t.match(/^How many (\d+\/\d+)-cup (?:scoops|servings) are in (\d+) cups\?$/))) return byVal(m[2] / val(m[1]));
  if ((m = t.match(/^Write (\d+)% as a fraction in simplest form\.$/))) return ch => eq(val(ch), m[1] / 100) && lowest(ch);
  /* ---------- angles & coordinates ---------- */
  if ((m = t.match(/^An angle measures (\d+)°\. What kind of angle is it\?$/))) { const a = +m[1]; return ch => ch === (a < 90 ? 'acute' : a === 90 ? 'right' : 'obtuse'); }
  if ((m = t.match(/^Two angles make a (right angle|straight line)\. One is (\d+)°\. What is the other\?$/))) return byVal((m[1] === 'right angle' ? 90 : 180) - m[2]);
  if ((m = t.match(/^How many degrees is a (full|half|quarter) turn\?$/))) return byVal({ full: 360, half: 180, quarter: 90 }[m[1]]);
  if ((m = t.match(/^The point \((\d+), (\d+)\) is how many units to the right of the y-axis\?$/))) return byVal(+m[1]);
  if ((m = t.match(/^The point \((\d+), (\d+)\) is how many units above the x-axis\?$/))) return byVal(+m[2]);
  if ((m = t.match(/^Start at \((\d+), (\d+)\)\. Move (\d+) right and (\d+) up\. Where are you\?$/))) return ch => ch === '(' + (+m[1] + +m[3]) + ', ' + (+m[2] + +m[4]) + ')';
  if ((m = t.match(/^Which point is on the (x|y)-axis\?$/))) return ch => { const p = ch.match(/^\((\d+), (\d+)\)$/); return !!p && (m[1] === 'x' ? +p[2] === 0 && +p[1] !== 0 : +p[1] === 0 && +p[2] !== 0); };
  if ((m = t.match(/^The point \((-?\d+), (-?\d+)\) is in which quadrant\?$/))) { const x = +m[1], y = +m[2]; return ch => ch === (x > 0 ? (y > 0 ? 'I' : 'IV') : (y > 0 ? 'II' : 'III')); }
  /* ---------- ratios, rates, percents ---------- */
  if ((m = t.match(/^(\d+) : (\d+) = (\d+) : \?$/))) return byVal(m[2] * m[3] / m[1]);
  if ((m = t.match(/^A car goes (\d+) miles in (\d+) hours\. Miles per hour\?$/))) return byVal(m[1] / m[2]);
  if ((m = t.match(/^Red to blue is (\d+) : (\d+)\. There are (\d+) red\. How many blue\?$/))) return byVal(m[3] * m[2] / m[1]);
  if ((m = t.match(/^Boys to girls is (\d+) : (\d+)\. There are (\d+) students\. How many girls\?$/))) return byVal(m[3] * m[2] / (+m[1] + +m[2]));
  if ((m = t.match(/^(\d+) tickets cost \$(\d+)\. Cost of 1\?$/))) return byVal(m[2] / m[1]);
  if (t === 'Which is the best buy (lowest price for each)?') { const u = choices.map(ch => { const p = ch.match(/^(\d+) for \$(\d+)$/); return p ? p[2] / p[1] : Infinity; }); const best = Math.min(...u); return ch => { const p = ch.match(/^(\d+) for \$(\d+)$/); return !!p && eq(p[2] / p[1], best) && u.filter(x => eq(x, best)).length === 1; }; }
  if ((m = t.match(/^(\d+)% of (\d+) = \?$/))) return byVal(m[1] * m[2] / 100);
  if ((m = t.match(/^(\d+) is what percent of (\d+)\?$/))) return byVal(m[1] / m[2] * 100);
  if ((m = t.match(/^(\d+) is (\d+)% of what number\?$/))) return byVal(m[1] * 100 / m[2]);
  if ((m = t.match(/^A \$(\d+) toy is (\d+)% off\. Sale price\?$/))) return byVal(m[1] * (100 - m[2]) / 100);
  if ((m = t.match(/^Greatest common factor of (\d+) and (\d+)\?$/))) return byVal(gcd(+m[1], +m[2]));
  if ((m = t.match(/^Least common multiple of (\d+) and (\d+)\?$/))) return byVal(m[1] * m[2] / gcd(+m[1], +m[2]));
  if ((m = t.match(/^Next multiple of (\d+) after (\d+)\?$/))) return byVal((Math.floor(m[2] / m[1]) + 1) * m[1]);
  if ((m = t.match(/^(\d+) \+ (\d+) = (\d+) \* \((\d+) \+ \?\)$/))) return byVal((+m[1] + +m[2]) / m[3] - m[4]);
  /* ---------- negative numbers ---------- */
  if ((m = t.match(/^What is the opposite of (-?\d+)\?$/))) return byVal(-m[1]);
  if ((m = t.match(/^\|(-?\d+)\| = \?$/))) return byVal(Math.abs(+m[1]));
  if ((m = t.match(/^It is (\d+) degrees below zero\. Which number shows the temperature\?$/))) return byVal(-m[1]);
  /* ---------- expressions & equations ---------- */
  if ((m = t.match(/^Which means: (add (\d+) and (\d+)|subtract (\d+) from (\d+)), then multiply by (\d+)\?$/))) { const v = (m[2] ? +m[2] + +m[3] : m[5] - m[4]) * m[6]; return ch => eq(evalx(ch), v); }
  if ((m = t.match(/^Find (\d+)x \+ (\d+) when x = (\d+)\.$/))) return byVal(m[1] * m[3] + +m[2]);
  const poly = (e, x) => Function('x', 'return ' + clean(e).replace(/(\d)([a-z])/g, '$1*$2').replace(/([a-z])²/g, '$1*$1').replace(/(\d)\(/g, '$1*(').replace(/\b[nmy]\b/g, 'x'))(x);
  if ((m = t.match(/^Which expression means (\d+) (more than|less than|times) ([nmy])\?$/))) { const k = +m[1], f = { 'more than': x => x + k, 'less than': x => x - k, times: x => k * x }[m[2]]; return ch => [1, 2, 7].every(x => eq(poly(ch.replace(new RegExp('\\b' + m[3] + '\\b', 'g'), 'x'), x), f(x))); }
  if ((m = t.match(/^Which is equal to (\d+\(x \+ \d+\))\?$/))) return ch => [1, 2, 5].every(x => eq(poly(ch, x), poly(m[1], x)));
  if ((m = t.match(/^(\d+)([xyn]) \+ (\d+)\2 = \?$/))) return ch => [1, 3].every(x => eq(poly(ch.replace(new RegExp(m[2], 'g'), 'x'), x), (+m[1] + +m[3]) * x));
  if ((m = t.match(/^(.+)\. What is x\?$/))) { const [L, R] = m[1].split(' = '); return ch => eq(Function('x', 'return ' + js(L).replace(/(\d)x/g, '$1*x'))(val(ch)), val(R)); }
  /* ---------- statistics ---------- */
  if ((m = t.match(/^(Mean|Median|Range|Mode) of ([\d, ]+)\?$/))) {
    const xs = listNums(m[2]).sort((a, b) => a - b), n = xs.length;
    if (m[1] === 'Mean') return byVal(xs.reduce((s, v) => s + v, 0) / n);
    if (m[1] === 'Median') return byVal(n % 2 ? xs[(n - 1) / 2] : (xs[n / 2 - 1] + xs[n / 2]) / 2);
    if (m[1] === 'Range') return byVal(xs[n - 1] - xs[0]);
    const cnt = {}; xs.forEach(v => cnt[v] = (cnt[v] || 0) + 1); const top = Math.max(...Object.values(cnt)); const modes = Object.keys(cnt).filter(k => cnt[k] === top); return ch => modes.length === 1 && eq(val(ch), +modes[0]);
  }
  /* ---------- plain arithmetic: "<expression> = ?" and "<expression with ?> = number" ---------- */
  if ((m = t.match(/^(.*) = \?$/)) && !/[a-z]/i.test(m[1])) { const v = evalx(m[1]); const frac = /\//.test(js(m[1])) && /\d+\/\d+/.test(m[1]); return ch => eq(val(ch), v) && (!frac || (lowest(ch) || / /.test(ch) || /^\d+\/\d+$/.test(ch)) && properMixed(ch)); }
  if ((m = t.match(/^(.*) = (-?[\d,]+)$/)) && t.includes('?')) { const L = m[1], R = val(m[2]); return ch => eq(evalx(L.replace('?', '(' + val(ch) + ')')), R); }
  return null;
}

const unknown = {}, bad = {}, kinds = {};
for (const cat of Q.CATS) for (let i = 0; i < N; i++) {
  const p = Q.finalize(cat, cat.gen()); const k = cat.id + '/' + p.sub; kinds[k] = (kinds[k] || 0) + 1;
  let j; try { j = judge(p.text, p.choices.map(String)); } catch (e) { j = null; }
  if (!j) { unknown[k] = p.text; continue; }
  let right; try { right = p.choices.filter(ch => j(String(ch))); } catch (e) { right = []; }
  let why = null;
  if (right.length !== 1) why = right.length + ' correct choices';
  else if (String(right[0]) !== String(p.answer)) why = 'game marks the wrong choice as correct';
  const v = val(p.answer); if (!why && !isNaN(v) && p.choices.filter(ch => eq(val(ch), v)).length > 1 && !/^Which is greater/.test(p.text)) why = 'two choices have the same value';
  if (why) (bad[k + ' :: ' + why] = bad[k + ' :: ' + why] || []).push(p.text + ' => ' + p.answer + ' [' + p.choices.join(' | ') + '] solver says: ' + right.join(', '));
}
console.log('kinds checked:', Object.keys(kinds).length, ' questions:', Object.values(kinds).reduce((a, b) => a + b, 0));
console.log('UNREADABLE BY SOLVER:', Object.keys(unknown).length, JSON.stringify(unknown, null, 1));
console.log('PROBLEMS:', Object.keys(bad).length);
for (const [k, v] of Object.entries(bad)) console.log(v.length, k, '\n   e.g.', [...new Set(v)].slice(0, 3).join('\n        '));
