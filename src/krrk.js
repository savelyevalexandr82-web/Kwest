// Скопировано из шахматного тренера (src/krrk.js). Точная таблица «король + 2 ладьи против короля» (строится tools/build-krrk.mjs).
// dtm(chess) для позиции с ходом белых → число ходов до мата при лучшей игре, 0 — нет выигрыша.
// Таблица встроена в сборку (esbuild, загрузчик binary) — квест остаётся одним файлом.
import gz from './tb/krrk.bin.gz'
let table = null

export async function loadTable() {
  if (table) return table
  const stream = new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))
  table = new Uint8Array(await new Response(stream).arrayBuffer())
  return table
}

const TRI = [];
for (let r = 0; r < 4; r++) for (let f = r; f < 4; f++) TRI.push(r * 8 + f);
const sq = (s) => (s.charCodeAt(1) - 49) * 8 + (s.charCodeAt(0) - 97);

export function dtmWhite(g) {
  let wk, bk;
  const r = [];
  for (const row of g.board()) for (const p of row) {
    if (!p) continue;
    if (p.type === 'k') p.color === 'w' ? (wk = sq(p.square)) : (bk = sq(p.square));
    else if (p.type === 'r' && p.color === 'w') r.push(sq(p.square));
    else return 0;
  }
  if (r.length !== 2) return 0;
  // отражаем доску так, чтобы чёрный король попал в треугольник a1–d1–d4
  const tf = (s) => {
    let f = s & 7, rr = s >> 3;
    if (fl) f = 7 - f;
    if (rl) rr = 7 - rr;
    if (tr) [f, rr] = [rr, f];
    return rr * 8 + f;
  };
  let f = bk & 7, rr = bk >> 3;
  const fl = f > 3; if (fl) f = 7 - f;
  const rl = rr > 3; if (rl) rr = 7 - rr;
  const tr = rr > f;
  const b = tf(bk), w = tf(wk), a = r.map(tf).sort((x, y) => x - y);
  const t = TRI.indexOf(b);
  const i = ((t * 64 + w) * 64 + a[0]) * 64 + a[1];
  return (table[i >> 1] >> ((i & 1) * 4)) & 15;
}

// Ход чёрных: через сколько ходов белых мат при лучшей защите. null — выигрыш упущен (пат, взятие ладьи).
export function dtmBlack(g) {
  if (g.isCheckmate()) return 0;
  const ms = g.moves({ verbose: true });
  if (!ms.length) return null;
  let worst = 0;
  for (const m of ms) {
    g.move(m);
    const v = dtmWhite(g);
    g.undo();
    if (!v) return null;
    worst = Math.max(worst, v);
  }
  return worst;
}

// Лучшая защита чёрных: взять ладью, если можно, иначе продлить мат как можно дольше.
export function bestDefence(g) {
  const ms = g.moves({ verbose: true });
  const cap = ms.find((m) => m.captured);
  if (cap) return cap;
  let best = [], bv = -1;
  for (const m of ms) {
    g.move(m); const v = dtmWhite(g); g.undo();
    if (v > bv) { bv = v; best = [m]; } else if (v === bv) best.push(m);
  }
  return best[Math.floor(Math.random() * best.length)];
}

// Оптимальные ходы белых (ведут к мату быстрее всего).
export function bestWhiteMoves(g) {
  const target = dtmWhite(g) - 1;
  return g.moves({ verbose: true }).filter((m) => { g.move(m); const v = dtmBlack(g); g.undo(); return v === target; });
}
