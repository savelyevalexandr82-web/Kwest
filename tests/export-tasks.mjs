// Выгрузить задания с позициями (FEN) для проверки движком: node tests/export-tasks.mjs > tasks.json
import { Chess } from 'chess.js'
import { days } from '../src/days.js'
import { chapters } from '../src/story.js'
import { position } from '../src/kit.js'
const out = []
const one = (id, t) => {
  if (!['move', 'line'].includes(t.t) || !t.pos) return
  let fen; try { fen = position(Chess, t.pos).fen() } catch { return }
  out.push({ id, title: t.title, t: t.t, fen, sol: t.sol, line: t.line, mate: t.mate })
}
days.forEach((d, k) => d.steps.forEach((t, i) => one(`${k + 1}.${i + 1}`, t)))
chapters.forEach((c, k) => { for (const w of ['probe', 'star', 'oldgame']) c[w]?.task && one(`${w} ${k}`, c[w].task) })
chapters.forEach((c, k) => c.choice?.a.forEach((a, j) => a[3]?.task && one(`выбор ${k + 1}.${j + 1}`, a[3].task)))
console.log(JSON.stringify(out))
