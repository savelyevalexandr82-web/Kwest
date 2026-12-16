// Компьютерный соперник на chess.js: перебор с альфа-бета отсечением.
const V = { p: 100, n: 310, b: 320, r: 500, q: 900, k: 0 }
const CENTER = [0, 1, 2, 3, 3, 2, 1, 0]

function evaluate(ch) {
  // оценка с точки зрения стороны, которая ходит
  const bd = ch.board()
  let s = 0, mat = 0
  for (const row of bd) for (const p of row) if (p && p.type !== 'k' && p.type !== 'p') mat += V[p.type]
  const endgame = mat <= 1300
  let kings = {}
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = bd[r][f]
    if (!p) continue
    const sign = p.color === 'w' ? 1 : -1, rank = 7 - r
    let v = V[p.type]
    if (p.type === 'n' || p.type === 'b') v += (CENTER[f] + CENTER[rank]) * 6
    if (p.type === 'p') v += (p.color === 'w' ? rank - 1 : 6 - rank) * (endgame ? 18 : 6) + (f > 1 && f < 6 ? CENTER[rank] * 4 : 0)
    if (p.type === 'q') v += (CENTER[f] + CENTER[rank]) * 2
    if (p.type === 'k') {
      kings[p.color] = [f, rank]
      v += endgame ? (CENTER[f] + CENTER[rank]) * 12 : (rank === (p.color === 'w' ? 0 : 7) && (f < 3 || f > 5) ? 30 : 0)
    }
    s += sign * v
  }
  // в эндшпиле сильная сторона прижимает короля к краю и подводит своего
  if (endgame && kings.w && kings.b) {
    const lead = s > 250 ? 'w' : s < -250 ? 'b' : null
    if (lead) {
      const [lf, lr] = kings[lead === 'w' ? 'b' : 'w'], [wf, wr] = kings[lead]
      const push = (3 - CENTER[lf]) * 10 + (3 - CENTER[lr]) * 10 - (Math.abs(lf - wf) + Math.abs(lr - wr)) * 4
      s += lead === 'w' ? push : -push
    }
  }
  return ch.turn() === 'w' ? s : -s
}

function order(ms) {
  return ms.sort((a, b) => (b.captured ? V[b.captured] * 10 - V[b.piece] : 0) + (b.san.includes('+') ? 50 : 0) + (b.promotion ? 800 : 0)
    - ((a.captured ? V[a.captured] * 10 - V[a.piece] : 0) + (a.san.includes('+') ? 50 : 0) + (a.promotion ? 800 : 0)))
}

let nodes = 0, QD = 4 // глубина разбора взятий; у «Снежинки» 0 — она не видит размены и угрозы
function quiesce(ch, a, z, d) {
  const stand = evaluate(ch)
  if (stand >= z) return stand
  if (stand > a) a = stand
  if (d <= 0 || nodes > 60000) return a
  for (const m of order(ch.moves({ verbose: true }).filter(m => m.captured || m.promotion))) {
    nodes++
    ch.move(m)
    const v = -quiesce(ch, -z, -a, d - 1)
    ch.undo()
    if (v >= z) return v
    if (v > a) a = v
  }
  return a
}

function negamax(ch, depth, a, z, ply) {
  const ms = ch.moves({ verbose: true })
  if (!ms.length) return ch.isCheck() ? -100000 + ply : 0
  if (ply && (ch.isThreefoldRepetition() || ch.isInsufficientMaterial())) return 0
  if (depth <= 0) return quiesce(ch, a, z, QD)
  let best = -1e9
  for (const m of order(ms)) {
    nodes++
    ch.move(m)
    const v = -negamax(ch, depth - 1, -z, -a, ply + 1)
    ch.undo()
    if (v > best) best = v
    if (v > a) a = v
    if (a >= z || nodes > 120000) break
  }
  return best
}

// level: 1 — новичок, 2 — любитель, 3 — сильный
export function bestMove(ch, level = 2) {
  const ms = order(ch.moves({ verbose: true }))
  if (!ms.length) return null
  const depth = level >= 3 ? 3 : level === 2 ? 2 : 1
  const noise = level >= 3 ? 8 : level === 2 ? 30 : 120
  nodes = 0; QD = level === 1 ? 0 : 4
  let best = ms[0], top = -1e9
  for (const m of ms) {
    ch.move(m)
    const mate = ch.isCheckmate()
    let v = mate ? 1e6 : -negamax(ch, depth - 1, -1e9, 1e9, 1)
    ch.undo()
    v += Math.random() * noise
    if (level === 1 && m.captured && Math.random() < 0.25) v -= 150 // новичок иногда «не замечает» взятие
    if (v > top) { top = v; best = m }
  }
  return best
}

// Есть ли у стороны, которая ходит, форсированный мат не более чем в n ходов
export function mateIn(ch, n) {
  for (const m of ch.moves({ verbose: true })) {
    ch.move(m)
    let ok
    if (ch.isCheckmate()) ok = true
    else if (n > 1 && !ch.isDraw()) {
      const rs = ch.moves({ verbose: true })
      ok = rs.length > 0 && rs.every(r => { ch.move(r); const x = mateIn(ch, n - 1); ch.undo(); return x })
    } else ok = false
    ch.undo()
    if (ok) return true
  }
  return false
}

// После хода игрока в задаче «мат в n»: ведёт ли он к форсированному мату
export function forcesMate(ch, n) {
  if (ch.isCheckmate()) return true
  if (n <= 1) return false
  const rs = ch.moves({ verbose: true })
  return rs.length > 0 && rs.every(r => { ch.move(r); const x = mateIn(ch, n - 1); ch.undo(); return x })
}

// Лучшая защита: ответ, после которого мат наступит позже всего (или вообще не наступит)
export function toughestReply(ch, n) {
  const rs = ch.moves({ verbose: true })
  let best = rs[0], depth = -1
  for (const r of rs) {
    ch.move(r)
    let k = 1
    while (k < n && !mateIn(ch, k)) k++
    if (!mateIn(ch, k)) k = 99
    ch.undo()
    if (k > depth) { depth = k; best = r }
  }
  return best
}
