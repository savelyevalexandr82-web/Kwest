// Проверка всех заданий: позиции корректны, решения существуют, маршруты проходимы.
import { Chess } from 'chess.js'
import { days, position } from '../src/days.js'
import * as L from '../src/lite.js'
import { mateIn, forcesMate } from '../src/ai.js'
let errors = 0, warns = 0, total = 0
const err = (id, m) => { errors++; console.log('ОШИБКА', id, m) }
const warn = (id, m) => { warns++; console.log('внимание', id, m) }
const isFen = p => p.includes('/') || p === 'start' || p.startsWith('>')
days.forEach((d, di) => d.steps.forEach((t, i) => {
  const id = `${di + 1}.${i + 1} ${t.title}`
  if (t.t !== 'demo') total++
  try {
    if (['move','line','play','demo'].includes(t.t) && t.pos) {
      const f = position(Chess, t.pos).fen().split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'
      try { if (new Chess(f.join(' ')).isCheck()) err(id, 'король стороны, которая не ходит, под шахом') } catch (e) {}
    }
    if (t.t === 'demo') {
      const ch = position(Chess, t.pos)
      for (const s of t.steps) { if (s.fen) ch.load(position(Chess, s.fen).fen()); if (s.m && !ch.move(s.m)) err(id, 'ход ' + s.m) }
    }
    if (t.t === 'tap') {
      let ans
      if (t.ans) ans = t.ans.split(' ')
      else {
        const [k, a] = t.auto.split(':')
        if (k === 'moves') ans = L.targets(L.parse(t.pos), a)
        else if (k === 'legal') { const ch = position(Chess, t.pos); ans = [...new Set(ch.moves({ square: a, verbose: true }).map(m => m.to))] }
        else if (k === 'hanging' || k === 'attacked') {
          const b = L.parse(t.pos), them = L.attacked(b, a === 'w' ? 'b' : 'w'), us = L.attacked(b, a)
          ans = [...b].filter(([s, p]) => p.c === a && p.t !== 'k' && them.has(s) && (k === 'attacked' || !us.has(s))).map(([s]) => s)
        }
      }
      if (!ans.length) err(id, 'нет ответов')
      console.log('   ', id, '→', ans.join(' '))
      if (isFen(t.pos)) position(Chess, t.pos)
    }
    if (t.t === 'move') {
      const ch = position(Chess, t.pos), ms = ch.moves({ verbose: true })
      const sol = t.sol === 'mate' ? ms.filter(m => m.san.endsWith('#')) : ms.filter(m => t.sol.split(' ').includes(m.lan))
      if (!sol.length) err(id, 'нет решения')
      if (t.sol !== 'mate' && sol.length !== t.sol.split(' ').length) err(id, 'не все ходы решения законны: ' + t.sol)
      if (ch.isGameOver()) err(id, 'позиция окончена')
      const mates = ms.filter(m => m.san.endsWith('#')).map(m => m.san)
      if (t.sol !== 'mate' && mates.length) warn(id, 'есть мат, но ответ другой: ' + mates)
      console.log('   ', id, '→', sol.map(m => m.san).join(' '))
    }
    if (t.t === 'line') {
      const ch = position(Chess, t.pos)
      if (t.mate) { if (!mateIn(ch, t.mate)) err(id, 'нет мата в ' + t.mate); if (mateIn(ch, t.mate - 1 || 0)) warn(id, 'мат быстрее') }
      else for (const m of t.line.split(' ')) if (!ch.move(m)) { err(id, 'ход ' + m); break }
      console.log('   ', id, '→', t.mate ? 'мат в ' + t.mate : ch.history().join(' '))
    }
    if (t.t === 'choice') { if (t.pos && isFen(t.pos)) position(Chess, t.pos); if (!(t.ok >= 0 && t.ok < t.opts.length)) err(id, 'ok') }
    if (t.t === 'route') {
      const b = L.parse(t.pos), g = t.eat ? [] : t.gifts.split(' ')
      for (const x of g) if (b.has(x)) err(id, 'подарок на занятом поле ' + x)
      const o = L.routeOptimum(b, g, t.safe, t.eat)
      if (o < 0) err(id, 'маршрут невозможен'); else console.log('   ', id, '→ оптимум', o)
    }
    if (t.t === 'mini') L.parse(t.pos)
    if (t.t === 'play') { const ch = position(Chess, t.pos); if (ch.isGameOver()) err(id, 'окончена') }
  } catch (e) { err(id, e.message) }
}))
console.log(`\nЗаданий: ${total}, ошибок: ${errors}, предупреждений: ${warns}`)
console.log(days.map((d, i) => `${i + 1}:${d.steps.filter(t => t.t !== 'demo').length}`).join(' '))
process.exit(errors ? 1 : 0)
