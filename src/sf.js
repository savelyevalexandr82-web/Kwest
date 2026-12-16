// Stockfish 19 (WASM, однопоточный lite) — тот же движок, что в шахматном тренере.
// Файлы движка лежат в публичном репозитории и раздаются через jsDelivr (ENGINE_BASE в config.js).
// Worker создаётся из Blob, чтобы работать на чужом домене (Тильда). Если движок не загрузился
// (нет интернета, открыт файл с диска), квест играет встроенным ботом из ai.js.
import { ENGINE_BASE } from './config.js'

let worker = null, loading = null, waiters = [], ready = false

function onLine(line) {
  if (line === 'readyok') { ready = true; return }
  if (line.startsWith('bestmove')) { const w = waiters.shift(); w?.(line.split(' ')[1]) }
}

export function loadEngine(timeout = 12000) {
  if (loading) return loading
  loading = new Promise(resolve => {
    const t = setTimeout(() => resolve(false), timeout)
    fetch(ENGINE_BASE + 'stockfish-19-lite-single.js')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.text() })
      .then(src => {
        const url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }))
        worker = new Worker(url + '#' + encodeURIComponent(ENGINE_BASE + 'stockfish-19-lite-single.wasm'))
        worker.onmessage = e => {
          const line = String(e.data)
          onLine(line)
          if (line === 'readyok') { clearTimeout(t); resolve(true) }
        }
        worker.onerror = () => { clearTimeout(t); worker = null; ready=false; waiters.splice(0).forEach(f=>f(null)); resolve(false) }
        for (const c of ['uci', 'setoption name Hash value 16', 'isready']) worker.postMessage(c)
      })
      .catch(() => { clearTimeout(t); resolve(false) })
  })
  return loading
}

export const engineReady = () => ready && !!worker

// Ход Stockfish. skill: 0–20 (Skill Level), depth — глубина. Возвращает ход в формате e2e4 или null.
export function sfMove(fen, { skill = 20, depth = 10, movetime = 800 } = {}) {
  if (!engineReady()) return Promise.resolve(null)
  return new Promise(resolve => {
    const t = setTimeout(() => {
      worker?.terminate(); worker=null; ready=false
      waiters.splice(0).forEach(f=>f(null))
    }, movetime + 3500)
    waiters.push(m => { clearTimeout(t); resolve(m && m !== '(none)' ? m : null) })
    worker.postMessage('setoption name Skill Level value ' + skill)
    worker.postMessage('ucinewgame')
    worker.postMessage('position fen ' + fen)
    worker.postMessage(`go depth ${depth} movetime ${movetime}`)
  })
}
