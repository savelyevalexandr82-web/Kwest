// Поиск учебных задач «мат в 2»: шаблоны с королём в углу/на краю.
import { Chess } from 'chess.js'
import { position } from '../src/kit.js'
import { mateIn } from '../src/ai.js'
const cands = process.argv.slice(2)
for (const p of cands) {
  let ch
  try { ch = position(Chess, p) } catch (e) { console.log('BAD', p, e.message); continue }
  const m1 = mateIn(ch, 1), m2 = mateIn(ch, 2)
  const keys = ch.moves({ verbose: true }).filter(m => { ch.move(m); let ok = false
    if (!ch.isCheckmate()) { const rs = ch.moves({ verbose: true }); ok = rs.length > 0 && rs.every(r => { ch.move(r); const x = mateIn(ch, 1); ch.undo(); return x }) }
    ch.undo(); return ok }).map(m => m.san)
  console.log((m2 && !m1 ? 'OK  ' : 'NO  ') + p.padEnd(44), 'm1:', m1, 'keys:', keys.join(','))
}
