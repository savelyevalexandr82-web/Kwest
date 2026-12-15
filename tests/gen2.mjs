import { Chess } from 'chess.js'
import { mateIn } from '../src/ai.js'
const sqs = [];for (const f of 'abcdefgh') for (let r = 1; r <= 8; r++) sqs.push(f + r)
const shelters = [['kg8', 'pf7', 'pg7', 'ph7'], ['kh8', 'pg7', 'ph7'], ['kg8', 'pf7', 'pg6', 'ph7'], ['kh8', 'pg7', 'ph6'], ['kb8', 'pa7', 'pb7'], ['kg8', 'pf7', 'pg7', 'ph7', 'rf8'], ['kh8', 'rg8', 'pg7', 'ph7'], ['ke8', 'pd7', 'pe7', 'pf7'], ['kh8', 'ph7'], ['kg8', 'pf7', 'ph7']]
const sets = [['Q', 'R'], ['Q', 'N'], ['R', 'R'], ['Q', 'B'], ['R', 'N'], ['R', 'B'], ['Q'], ['B', 'N', 'R'], ['Q', 'r']]
const r = a => a[Math.random() * a.length | 0]
const found = new Map(), want = +process.argv[2] || 12
let tries = 0
while (found.size < want && tries++ < 400000) {
  const used = new Set(), parts = []
  for (const z of r(shelters)) { parts.push(z); used.add(z.slice(1)) }
  const extra = r(sets)
  const add = t => { let s; do s = r(sqs); while (used.has(s)); used.add(s); parts.push(t + s) }
  add('K'); extra.forEach(add)
  if (Math.random() < 0.4) add(r(['r', 'b', 'n', 'q']))
  const fen = (() => { const row = Array(64).fill('1'); for (const z of parts) row[(8 - z[2]) * 8 + z.charCodeAt(1) - 97] = z[0]; return row.join('').match(/.{8}/g).join('/').replace(/1+/g, a => a.length) + ' w - - 0 1' })()
  let ch; try { ch = new Chess(fen) } catch { continue }
  // чёрным не шах, белым не шах, короли не рядом
  const t = fen.split(' '); t[1] = 'b'; let cb; try { cb = new Chess(t.join(' ')) } catch { continue }
  if (cb.isCheck() || ch.isCheck()) continue
  if (ch.isGameOver()) continue
  if (mateIn(ch, 1)) continue
  // ключи
  const keys = []
  for (const m of ch.moves({ verbose: true })) {
    ch.move(m)
    const rs = ch.moves({ verbose: true })
    const ok = !ch.isCheckmate() && rs.length > 0 && rs.every(x => { ch.move(x); const y = mateIn(ch, 1); ch.undo(); return y })
    const nr = rs.length
    ch.undo()
    if (ok) keys.push([m, nr])
  }
  if (keys.length !== 1) continue
  const [k, nr] = keys[0]
  if (!/[+x]/.test(k.san) || nr > 3) continue
  const key = parts.join(' ')
  found.set(key, k.san)
  console.log(key.padEnd(48), k.san, 'replies', nr)
}
