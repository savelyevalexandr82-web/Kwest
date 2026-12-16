// Точный решатель пешечного боя (правило promote): выигрывают ли белые при лучшей игре обеих сторон.
import * as L from '../src/lite.js'
const memo = new Map()
export function solve(b, turn = 'w') {
  const key = L.fen(b) + turn
  if (memo.has(key)) return memo.get(key)
  const o = L.outcome(b, 'promote', turn)
  let r
  if (o) r = o
  else {
    const ms = L.moves(b, turn), next = turn === 'w' ? 'b' : 'w'
    if (turn === 'w') { r = -1; for (const m of ms) if (solve(L.apply(b, m), next) === 1) { r = 1; break } }
    else { r = 1; for (const m of ms) if (solve(L.apply(b, m), next) === -1) { r = -1; break } }
  }
  memo.set(key, r); return r
}
// Выигрывающие первые ходы белых
export const winning = pos => { const b = L.parse(pos); return L.moves(b, 'w').filter(m => solve(L.apply(b, m), 'b') === 1).map(m => m.from + m.to) }
if (process.argv[2]) for (const p of process.argv.slice(2)) console.log(p.padEnd(34), solve(L.parse(p)) === 1 ? 'белые выигрывают: ' + winning(p).join(' ') : 'НЕ ВЫИГРЫВАЕТСЯ')
