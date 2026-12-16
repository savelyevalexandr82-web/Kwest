// все позиции заданий (в т.ч. шаги показов) с пешками на 1-й/8-й горизонтали
import { Chess } from 'chess.js'
import { days, position } from '../src/days.js'
import * as L from '../src/lite.js'
const isLite = t => ['route', 'mini', 'tap'].includes(t.t)
const out = []
const check = (id, pos, title) => {
  if (!pos || typeof pos !== 'string') return
  let bad = []
  if (pos.includes('/') || pos === 'start' || pos.startsWith('>')) {
    try { const ch = position(Chess, pos); for (const row of ch.board()) for (const p of row) if (p && p.type === 'p' && /[18]$/.test(p.square)) bad.push(p.color + 'p' + p.square) } catch (e) { bad.push('ERR ' + e.message) }
  } else for (const tok of pos.replace(/@/g, '').trim().split(/\s+/)) if (/^[Pp][a-h][18]$/.test(tok)) bad.push(tok)
  if (bad.length) out.push(`${id} «${title}»: ${bad.join(' ')}  [${pos}]`)
}
days.forEach((d, k) => d.steps.forEach((t, i) => {
  const id = `${k + 1}.${i + 1}`
  check(id, t.pos, t.title)
  for (const s of t.steps || []) if (s.fen) check(id + ' шаг', s.fen, t.title)
}))
console.log(out.join('\n') || 'нет'); console.log('всего', out.length)
