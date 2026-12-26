# Eight Cells

A number puzzle: find the hidden 8-character equation in 6 tries. A new puzzle is ready as soon as the last one ends, from 17,723 possible answers.

- Every guess must be a true equation, with only a number after `=`.
- Green: right symbol, right place. Yellow: in the equation, but somewhere else. Grey: not in it, or one repeat too many.
- `×` and `÷` go before `+` and `−`.
- The same numbers and operations in a different order count as solved.

It installs as an app and works offline. The game and stats are saved on the device.

## Files

- `core.js`: the rules, the answer list and the puzzle picker
- `index.html`: the interface
- `sw.js`: the offline copy; raise `VERSION` in it with every change
- `tests/core.test.js`: rule checks, run with `node tests/core.test.js`

The font is Pangolin, under the SIL Open Font License (`fonts/LICENSE.txt`).
