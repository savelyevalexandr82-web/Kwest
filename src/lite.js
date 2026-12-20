// Упрощённый движок без шахов: маршруты с подарками и мини-игры (пешечный бой, ладья против пешек).
// Доска — Map: поле -> {c:'w'|'b', t:'p'|'n'|'b'|'r'|'q'|'k'}.
export const FILES = 'abcdefgh'
export const sq = (f, r) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? FILES[f] + (r + 1) : null)
export const xy = s => [s.charCodeAt(0) - 97, +s[1] - 1]
const D = {
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
}
D.q = D.k = [...D.r, ...D.b]

// 'Ra1 pb7' -> Map
export function parse(p) {
  const m = new Map()
  for (const z of p.trim().split(/\s+/)) {
    if (!z || z === '@') continue
    const t = z[0]
    m.set(z.slice(1), { c: t === t.toUpperCase() ? 'w' : 'b', t: t.toLowerCase() })
  }
  return m
}

export function fen(b) {
  let rows = []
  for (let r = 7; r >= 0; r--) {
    let row = ''
    for (let f = 0; f < 8; f++) {
      const p = b.get(sq(f, r))
      row += p ? (p.c === 'w' ? p.t.toUpperCase() : p.t) : '1'
    }
    rows.push(row.replace(/1+/g, a => a.length))
  }
  return rows.join('/')
}

// Поля, куда фигура с поля s может пойти (attacks=true: какие поля она бьёт, включая свои фигуры)
export function targets(b, s, attacks = false) {
  const P = b.get(s), [f, r] = xy(s), out = []
  if (!P) return out
  if (P.t === 'p') {
    const d = P.c === 'w' ? 1 : -1
    if (!attacks) {
      const a = sq(f, r + d)
      if (a && !b.has(a)) {
        out.push(a)
        const a2 = sq(f, r + 2 * d)
        if (r === (P.c === 'w' ? 1 : 6) && a2 && !b.has(a2)) out.push(a2)
      }
    }
    for (const df of [-1, 1]) {
      const a = sq(f + df, r + d)
      if (a && (attacks || (b.get(a) && b.get(a).c !== P.c) || (b.ep && b.ep.sq === a && b.ep.c !== P.c))) out.push(a)
    }
    return out
  }
  const slide = 'rbq'.includes(P.t)
  for (const [dx, dy] of D[P.t]) {
    let x = f + dx, y = r + dy
    for (;;) {
      const a = sq(x, y)
      if (!a) break
      const o = b.get(a)
      if (o) { if (attacks || o.c !== P.c) out.push(a); break }
      out.push(a)
      if (!slide) break
      x += dx; y += dy
    }
  }
  return out
}

export function attacked(b, color) {
  const s = new Set()
  for (const [k, p] of b) if (p.c === color) for (const a of targets(b, k, true)) s.add(a)
  return s
}

export function moves(b, color) {
  const out = []
  for (const [k, p] of b) {
    if (p.c !== color) continue
    for (const to of targets(b, k)) {
      const last = p.t === 'p' && (to[1] === '8' || to[1] === '1')
      const ep = p.t === 'p' && b.ep && b.ep.sq === to && !b.has(to)
      out.push({ from: k, to, piece: p.t, captured: ep ? 'p' : b.get(to)?.t, promo: last ? 'q' : undefined, ep: ep ? b.ep.victim : undefined })
    }
  }
  return out
}

export function apply(b, m) {
  const n = new Map(b), p = n.get(m.from)
  n.delete(m.from)
  n.set(m.to, m.promo ? { c: p.c, t: m.promo, pr: 1 } : p)
  if (m.ep) n.delete(m.ep)
  // взятие на проходе: после двойного шага пешки поле, через которое она прошла, можно бить одним ходом
  n.ep = p.t === 'p' && Math.abs(+m.to[1] - +m.from[1]) === 2 ? { sq: m.from[0] + ((+m.from[1] + +m.to[1]) / 2), victim: m.to, c: p.c } : null
  return n
}

// --- Мини-игры ---
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
// Итог мини-игры для белых: 1 — победа, -1 — поражение, 0 — продолжаем
export function outcome(b, rule, turn) {
  const all = [...b.values()], has = c => all.some(p => p.c === c)
  const pw = all.some(p => p.pr && p.c === 'w'), pb = all.some(p => p.pr && p.c === 'b')
  if (pb) return -1
  if (rule === 'promote' && pw) return 1
  if (!has('b')) return 1
  if (!has('w')) return -1
  if (!moves(b, turn).length) return turn === 'w' ? -1 : 1
  return 0
}

function score(b, rule) { // оценка за белых
  let s = 0
  for (const [k, p] of b) {
    const sign = p.c === 'w' ? 1 : -1, rank = +k[1]
    s += sign * V[p.t] * 10
    if (p.t === 'p') s += sign * (p.c === 'w' ? rank - 2 : 7 - rank) ** 2 * (rule === 'promote' ? 1.5 : 0.8)
  }
  return s
}

function search(b, rule, turn, depth, a, z) {
  const o = outcome(b, rule, turn)
  if (o) return o * (1000 + depth)
  if (!depth) return score(b, rule) * (turn === 'w' ? 1 : -1)
  let best = -1e9
  const ms = moves(b, turn)
  for (const m of ms) {
    const v = -search(apply(b, m), rule, turn === 'w' ? 'b' : 'w', depth - 1, -z, -a)
    if (v > best) best = v
    if (v > a) a = v
    if (a >= z) break
  }
  return best
}

// Ход компьютера за чёрных. level 1 — слабее (больше случайности), 2 — сильнее.
export function botMove(b, rule, level = 2) {
  const ms = moves(b, 'b')
  let best = null, top = -1e9
  for (const m of ms) {
    const n = apply(b, m)
    if (m.promo && rule === 'promote') return m
    const v = -search(n, rule, 'w', level === 1 ? 1 : 3, -1e9, 1e9) + Math.random() * (level === 1 ? 12 : 3)
    if (v > top) { top = v; best = m }
  }
  return best
}

// --- Маршруты ---
// Позиция с одной белой фигурой; чёрные стоят на месте. safe — нельзя вставать на поля под ударом чёрных.
// eat — можно забирать чёрные фигуры (они же становятся целями). Возвращает минимальное число ходов (BFS).
export function routeMoves(b, from, safe, eat) {
  const danger = safe ? attacked(b, 'b') : new Set()
  return targets(b, from).filter(t => !danger.has(t) && (eat || !b.has(t)))
}

export function routeOptimum(b, gifts, safe, eat) {
  const start = [...b].find(([, p]) => p.c === 'w')[0]
  const goals = eat ? [...b].filter(([, p]) => p.c === 'b').map(([k]) => k) : gifts
  const idx = new Map(goals.map((g, i) => [g, i])), full = (1 << goals.length) - 1
  const key = (s, m) => s + m
  const q = [[b, start, 0, 0]], seen = new Set([key(start, 0)])
  while (q.length) {
    const [bb, s, mask, d] = q.shift()
    if (mask === full) return d
    if (d > 30) break
    for (const t of routeMoves(bb, s, safe, eat)) {
      const nb = apply(bb, { from: s, to: t })
      let m = mask
      if (idx.has(t)) m |= 1 << idx.get(t)
      // при eat доска меняется: ключ учитывает собранную маску
      const k = key(t, m)
      if (seen.has(k)) continue
      seen.add(k)
      q.push([nb, t, m, d + 1])
    }
  }
  return -1
}

// Подсказка для мини-игры: лучший ход белых. Если на доске только пешки, партия конечна —
// считаем точно (выигрывающий ход), иначе берём ход поиска глубины 4.
const solveKey = (b, t) => t + (b.ep?.sq || '') + [...b].map(([k, p]) => k + p.c + p.t + (p.pr ? '!' : '')).sort().join()
function solve(b, rule, turn, memo, d = 0) {
  const o = outcome(b, rule, turn); if (o) return o
  const k = solveKey(b, turn); if (memo.has(k)) return memo.get(k)
  if (d > 40 || memo.size > 200000) return 0
  let best = turn === 'w' ? -2 : 2
  for (const m of moves(b, turn)) {
    const v = solve(apply(b, m), rule, turn === 'w' ? 'b' : 'w', memo, d + 1)
    if (turn === 'w' ? v > best : v < best) best = v
    if (best === (turn === 'w' ? 1 : -1)) break
  }
  memo.set(k, best); return best
}
export function hintMove(b, rule) {
  const ms = moves(b, 'w')
  if ([...b.values()].every(p => p.t === 'p')) {
    const memo = new Map()
    const win = ms.find(m => solve(apply(b, m), rule, 'b', memo) === 1)
    if (win) return win
  }
  let best = null, top = -1e9
  for (const m of ms) { const v = -search(apply(b, m), rule, 'b', 3, -1e9, 1e9); if (v > top) { top = v; best = m } }
  return best
}
