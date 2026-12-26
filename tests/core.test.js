// Run: node tests/core.test.js
require('../core.js');
const assert = require('assert'), C = Core;
let t = performance.now(); const A = C.buildAnswers(); t = performance.now() - t;
assert.equal(A.length, 17723); assert.equal(new Set(A).size, 17723);
// check every answer against plain JS arithmetic
for (const e of A) {
  const [l, r] = e.split('=');
  assert(e.length === 8 && Math.abs(eval(l) - Number(r)) < 1e-9, e);
  assert(!/(^|\D)0/.test(l) && !/[-+*/]{2}/.test(l) && /^(0|[1-9]\d*)$/.test(r), e);
  const c = C.check(e); assert(c.ok && !c.note, e);
  assert(C.colour(e, e).every(x => x === 'correct')); assert(C.sameByOrder(e, e));
}
const code = (g, a) => C.colour(g, a).map(x => ({ correct: 'G', present: 'P', absent: '-' })[x]).join('');
// known colourings for the answer 2-8+11=5
assert.equal(code('36+-27=9', '2-8+11=5'), '--PPP-G-');
assert.equal(code('10+05=15', '2-8+11=5'), 'P-P--PPG');
assert.equal(code('10-19=-9', '2-8+11=5'), 'P-PP-P--');
assert(C.sameByOrder('11-8+2=5', '2-8+11=5'));
assert.equal(code('11+11=22', '2-8+11=5'), 'P-P-GPP-');
// colouring against a direct statement of the rule, 200,000 random pairs
for (let i = 0; i < 2e5; i++) {
  const g = A[Math.random() * A.length | 0], a = A[Math.random() * A.length | 0], r = C.colour(g, a);
  for (const ch of new Set(g)) {
    const at = [...g].flatMap((c, j) => c === ch ? [j] : []), inA = [...a].filter(c => c === ch).length;
    assert.equal(at.filter(j => r[j] !== 'absent').length, Math.min(at.length, inA));
    assert(at.every(j => (r[j] === 'correct') === (a[j] === ch)));
    const rest = at.filter(j => r[j] !== 'correct').map(j => r[j]); // coloured repeats come before grey ones
    assert(rest.join().indexOf('absent,present') < 0);
  }
}
for (const g of ['1+2=3', '12+34=47', '12345678', '1+2+3+4+', '1=1+0=11', '12=10+02', '12=6+6+0', '5/0+12=5', '12**3=36', '12+*3=36', '=12+3=15', '12+3+=15', '1234=123', '12+35=4 ', '12+x5=17', '9+12/8=1'])
  assert(!C.check(g).ok, g);
for (const g of ['10+20=30', '8/32*4=1', '6-12/3=2', '15-9-6=0', '2-8+11=5']) assert(C.check(g).ok, g);
for (const g of ['10+05=15', '36+-27=9', '10-19=-9', '0+12/3=4', '-5+15=10']) assert(C.check(g).note, g);
assert(C.sameByOrder('20+10=30', '10+20=30')); assert(C.sameByOrder('9*8+8=80', '8+8*9=80'));
assert(!C.sameByOrder('15+15=30', '10+20=30')); assert(!C.sameByOrder('12+18=30', '10+20=30')); assert(!C.sameByOrder('02+28=30', '20+10=30'));
// picker: 100,000 in a row, no repeat within 600
const pick = C.makePicker(A), recent = [], n = 1e5, f = {}; let one = 0, dig = [0, 0, 0, 0];
for (let i = 0; i < n; i++) {
  const e = pick(recent); assert(!recent.includes(e)); recent.push(e); if (recent.length > 600) recent.shift();
  for (const o of new Set(C.opsOf(e))) f[o] = (f[o] || 0) + 1 / n; dig[e.length - e.indexOf('=') - 1] += 1 / n;
}
console.log('All good. List built in', t.toFixed(0), 'ms; operations', f, '; result digits', dig);
