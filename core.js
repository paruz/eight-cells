// Game rules with no interface: parsing and checking, colouring, the answer list, picking the next puzzle.
(root => {
  const LEN = 8, TRIES = 6;

  // Evaluates the left side exactly, as a fraction [numerator, denominator]. null = malformed, 'zero' = division by zero.
  function evaluate(s) {
    const t = s.match(/\d+|[-+*/]/g);
    if (!t || t.join('') !== s) return null;
    let i = 0;
    const number = () => {
      let sign = 1;
      while (t[i] === '+' || t[i] === '-') if (t[i++] === '-') sign = -sign;
      return /^\d/.test(t[i] || '') ? sign * Number(t[i++]) : null;
    };
    const term = () => {
      let n = number(), d = 1;
      if (n === null) return null;
      while (t[i] === '*' || t[i] === '/') {
        const op = t[i++], b = number();
        if (b === null) return null;
        if (op === '*') n *= b;
        else if (b === 0) return 'zero';
        else d *= b;
      }
      return [n, d];
    };
    let a = term();
    if (!Array.isArray(a)) return a;
    while (i < t.length) {
      const op = t[i++], b = term();
      if (!Array.isArray(b)) return b;
      a = [a[0] * b[1] + (op === '+' ? 1 : -1) * b[0] * a[1], a[1] * b[1]];
    }
    return a;
  }

  // Checks a guess. ok: it counts; note: it counts, but no answer looks like that.
  function check(guess) {
    const no = error => ({ ok: false, error });
    if (guess.length !== LEN || /[^\d+\-*/=]/.test(guess)) return no('Fill all 8 cells');
    const parts = guess.split('=');
    if (parts.length !== 2) return no('Use exactly one =');
    const [left, right] = parts;
    if (!/^-?\d+$/.test(right)) return no('Only a number can follow =');
    if (!/[-+*/]/.test(left)) return no('Add an operation before =');
    const v = evaluate(left);
    if (v === 'zero') return no('You can’t divide by zero');
    if (!v) return no('That isn’t a valid calculation');
    if (v[0] !== Number(right) * v[1]) return no('The two sides aren’t equal');
    const nums = left.match(/\d+/g);
    let note = '';
    if (/(^|\D)0\d/.test(guess)) note = 'Counted, but answers never have leading zeros';
    else if (nums.includes('0')) note = 'Counted, but answers never have a lone 0 before =';
    else if (right[0] === '-' || /(^|[-+*/])[-+]/.test(left)) note = 'Counted, but answers never have negative numbers';
    return { ok: true, note };
  }

  // Exact places first, then the rest left to right until the answer runs out of that symbol.
  function colour(guess, answer) {
    const out = Array(LEN).fill('absent'), left = {};
    for (let i = 0; i < LEN; i++)
      if (guess[i] === answer[i]) out[i] = 'correct';
      else left[answer[i]] = (left[answer[i]] || 0) + 1;
    for (let i = 0; i < LEN; i++)
      if (out[i] !== 'correct' && left[guess[i]]) { out[i] = 'present'; left[guess[i]]--; }
    return out;
  }

  // Reordered: same numbers, same operations, same result.
  function sameByOrder(guess, answer) {
    const key = s => {
      const [l, r] = s.split('=');
      return [l.match(/\d+/g).sort().join(), l.match(/[-+*/]/g).sort().join(), r].join('|');
    };
    return check(guess).ok && key(guess) === key(answer);
  }

  // Every possible answer: no leading zeros, no lone zero on the left, no signed numbers.
  // Computed while enumerating: sn/sd is the sum so far, tn/td the current product.
  function buildAnswers() {
    const out = [];
    const grow = (s, size, sn, sd, tn, td) => {
      const room = size - s.length;
      if (!room) {
        const d = sd * td, n = sn * td + tn * sd;
        if (n >= 0 && n % d === 0 && String(n / d).length === LEN - 1 - size) out.push(s + '=' + n / d);
        return;
      }
      for (let l = 1; l < room; l++) {
        if (room - 1 - l === 1) continue; // would leave an operator with no number
        for (const op of '+-*/') for (let n = 10 ** (l - 1); n < 10 ** l; n++) {
          if (op === '*') step(op, n, sn, sd, tn * n, td);
          else if (op === '/') step(op, n, sn, sd, tn, td * n);
          else step(op, n, sn * td + tn * sd, sd * td, op === '+' ? n : -n, 1);
        }
      }
      function step(op, n, a, b, c, d) {
        // last number: check the value first, build the string only if it fits
        if (s.length + 1 + String(n).length === size) {
          const den = b * d, num = a * d + c * b;
          if (num < 0 || num % den !== 0) return;
        }
        grow(s + op + n, size, a, b, c, d);
      }
    };
    for (let size = 3; size <= 6; size++)
      for (let l = 1; l <= size - 2; l++)
        for (let n = 10 ** (l - 1); n < 10 ** l; n++) grow(String(n), size, 0, 1, n, 1);
    return out;
  }

  const opsOf = e => e.replace(/[\d=]/g, '');
  // How often each set of operations comes up, per thousand.
  const WEIGHTS = {'+': 83, '-': 84, '*': 54, '/': 51, '*-': 96, '-*': 64, '/-': 71, '--': 35, '+*': 48, '*+': 60, '++': 40, '+-': 53, '-+': 67, '*/': 36, '/*': 37, '**': 17, '//': 15, '-/': 31, '+/': 29, '/+': 29};

  function makePicker(answers) {
    const groups = {};
    for (const e of answers) (groups[opsOf(e)] ||= []).push(e);
    const kinds = Object.keys(groups), total = kinds.reduce((s, k) => s + WEIGHTS[k], 0);
    return (recent = [], rnd = Math.random) => {
      const skip = new Set(recent);
      for (;;) {
        let x = rnd() * total, k = 0;
        while (k < kinds.length - 1 && (x -= WEIGHTS[kinds[k]]) >= 0) k++;
        const g = groups[kinds[k]], e = g[Math.floor(rnd() * g.length)];
        if (!skip.has(e)) return e;
      }
    };
  }

  root.Core = { LEN, TRIES, evaluate, check, colour, sameByOrder, buildAnswers, makePicker, opsOf, WEIGHTS };
})(globalThis);
