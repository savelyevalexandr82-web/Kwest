// Конструкторы заданий. Позиции:
//  'start'                   — начальная расстановка
//  'Ke1 ke8 Ra1 @'           — фигуры по полям (заглавные — белые), '@' в конце — ход чёрных
//  '>e4 e5 Nf3'              — позиция после ходов от начальной
//  FEN                        — как есть
export const demo = (title, pos, steps, goal = '') => ({ t: 'demo', title, pos, steps: steps.map(([text, x = {}]) => ({ text, ...(typeof x === 'string' ? { m: x } : x) })), goal })
export const tap = (title, text, goal, pos, a, o = {}) => ({ t: 'tap', title, text, goal, pos, ...(a.includes(':') ? { auto: a } : { ans: a }), ...o })
export const mv = (title, text, goal, pos, sol, why, o = {}) => ({ t: 'move', title, text, goal, pos, sol, why, ...o })
export const ln = (title, text, goal, pos, line, why, o = {}) => ({ t: 'line', title, text, goal, pos, ...(typeof line === 'number' ? { mate: line } : { line }), why, ...o })
export const qz = (title, text, goal, pos, opts, ok, why, o = {}) => ({ t: 'choice', title, text, goal, pos, opts, ok, why, ...o })
export const rt = (title, text, goal, pos, gifts, why, o = {}) => ({ t: 'route', title, text, goal, pos, gifts, why, ...o })
export const mn = (title, text, goal, pos, rule, why, o = {}) => ({ t: 'mini', title, text, goal, pos, rule, why, ...o })
export const pl = (title, text, goal, pos, win, why, o = {}) => ({ t: 'play', title, text, goal, pos, win, why, ...o })
export const co = (title, text, o = {}) => ({ t: 'coord', title, text, goal: 'Нажми «Старт!»', ...o })
export const su = (title, text, goal, why) => ({ t: 'setup', title, text, goal, why })
export const boss = t => ({ ...t, boss: true })

export function position(Chess, p) {
  if (p === 'start' || p === 'setup') return new Chess()
  if (p.startsWith('>')) { const b = new Chess(); for (const s of p.slice(1).trim().split(/\s+/)) b.move(s); return b }
  if (p.includes('/')) return new Chess(p)
  const row = Array(64).fill('1')
  for (const z of p.trim().split(/\s+/)) if (z !== '@' && z) row[(8 - z[2]) * 8 + z.charCodeAt(1) - 97] = z[0]
  return new Chess(row.join('').match(/.{8}/g).join('/').replace(/1+/g, a => a.length) + (p.trim().endsWith('@') ? ' b' : ' w') + ' - - 0 1')
}

// Задача из базы Lichess (src/puzzles.json, генерируется tools/puzzles.py)
export const pz = (title, set, idx, text, goal, why) => ({ t: 'puzzle', title, set, idx, text, goal, why })
// Мат двумя ладьями против идеальной защиты (точная таблица)
export const rk = (title, text, goal, pos, why, o = {}) => ({ t: 'rooks', title, text, goal, pos, why, ...o })
