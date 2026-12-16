// Звуки и эффекты. Звуки ходов — стандартный набор Lichess (lila, AGPLv3+, автор Enigmahack),
// как в шахматном тренере и курсе ловушек. Колокольчики и мелодии синтезируются.
import Move from './sound/Move.mp3'
import Capture from './sound/Capture.mp3'
import Notify from './sound/GenericNotify.mp3'
import Err from './sound/Error.mp3'
import Ok from './sound/Confirmation.mp3'
import Select from './sound/Select.mp3'
let ctx, on = true
export const sound = v => (on = v)
const clips = {}
function clip(url, vol = 0.7) {
  if (!on) return
  try { const a = (clips[url] ??= new Audio(url)).cloneNode(); a.volume = vol; a.play().catch(() => {}) } catch {}
}

function tone(f, t, len = 0.3, type = 'triangle', vol = 0.08) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.value = f
  o.connect(g); g.connect(ctx.destination)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0008, t + len)
  o.start(t); o.stop(t + len + 0.02)
}
function play(notes, step = 0.12, type, len) {
  if (!on) return
  try {
    ctx ??= new AudioContext(); ctx.resume()
    const t = ctx.currentTime
    notes.forEach((f, i) => f && tone(f, t + i * step, len, type))
  } catch {}
}
// колокольчик: основной тон + обертон
const bell = (f, t) => { tone(f, t, 0.9, 'sine', 0.07); tone(f * 2.76, t, 0.4, 'sine', 0.02) }

export const sfx = {
  tap: () => clip(Select, 0.5),
  move: () => clip(Move),
  capture: () => clip(Capture),
  check: () => clip(Move),
  end: () => clip(Notify),
  wrong: () => clip(Err),
  ok: () => clip(Ok),
  star: () => { clip(Ok); play([1175, 1568], 0.08, 'sine', 0.4) },
  win: () => { if (!on) return; try { ctx ??= new AudioContext(); ctx.resume(); const t = ctx.currentTime;[659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659].forEach((f, i) => f && bell(f, t + i * 0.16)) } catch {} },
  bells: () => { if (!on) return; try { ctx ??= new AudioContext(); ctx.resume(); const t = ctx.currentTime;[1047, 1319, 1568, 2093].forEach((f, i) => bell(f, t + i * 0.11)) } catch {} },
  chime: n => { if (!on) return; try { ctx ??= new AudioContext(); ctx.resume(); const t = ctx.currentTime; for (let i = 0; i < n; i++) {const at=t+i*.71;[[196,.115,2.4],[392,.075,1.8],[588,.044,1.15],[788,.026,.64],[1080,.019,.34]].forEach(([f,v,l])=>tone(f,at,l,'sine',v))} } catch {} },
  mate: () => { if (!on) return; try { ctx ??= new AudioContext(); ctx.resume(); const t = ctx.currentTime;[[523, 0], [659, .14], [784, .28], [1047, .42], [784, .62], [1047, .76]].forEach(([f, d]) => { bell(f, t + d); tone(f / 2, t + d, .35, 'triangle', .05) });[523, 659, 784, 1047].forEach(f => { tone(f, t + 1.0, 1.6, 'triangle', .05); bell(f * 2, t + 1.0) }) } catch {} },
  type: () => play([900 + Math.random() * 200], 0.02, 'sine', 0.03)
}

// Фейерверк на canvas поверх контейнера
export function fireworks(host, seconds = 3) {
  const c = document.createElement('canvas'), a = c.getContext('2d')
  c.className = 'fw'
  host.append(c)
  const W = (c.width = host.clientWidth), H = (c.height = host.clientHeight)
  const parts = [], colors = ['#ffcb5c', '#ff5a4e', '#7df9e4', '#ff8ad8', '#9dff7a', '#fff']
  let t0 = performance.now(), last = 0
  function burst() {
    const x = W * (0.15 + Math.random() * 0.7), y = H * (0.12 + Math.random() * 0.35), col = colors[Math.random() * colors.length | 0]
    for (let i = 0; i < 46; i++) {
      const ang = (i / 46) * Math.PI * 2, sp = 1.5 + Math.random() * 3.2
      parts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1, col })
    }
  }
  function frame(now) {
    if(!c.isConnected)return
    const el = (now - t0) / 1000
    if (el < seconds && now - last > 380) { burst(); last = now }
    a.clearRect(0, 0, W, H)
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vx *= 0.985; p.life -= 0.012
      if (p.life > 0) { a.globalAlpha = p.life; a.strokeStyle=p.col; a.lineWidth=1.6*p.life+.5; a.beginPath();a.moveTo(p.x,p.y);a.lineTo(p.x-3*p.vx,p.y-3*p.vy);a.stroke() }
    }
    if (el < seconds + 2) requestAnimationFrame(frame); else c.remove()
  }
  requestAnimationFrame(frame)
}

export function snow(el, n = 44) {
  el.innerHTML = Array.from({ length: n }, (_, j) => `<i style="left:${(j * j * 17 + j * 39 + 12) % 103}%;width:${2 + j % 4}px;height:${2 + j % 4}px;animation-delay:-${((j * 2.35 + j * j * 0.53) % 7).toFixed(2)}s;animation-duration:${6 + j % 5}s"></i>`).join('')
}

// Праздничный всплеск над доской после решения: снежинки и звёздочки разлетаются из центра
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export function burst(host, n = 18) {
  if (!host || calm()) return
  const box = document.createElement('div'); box.className = 'burst'; box.setAttribute('aria-hidden', 'true')
  const glyphs = ['❄', '✦', '★', '❅'], W = host.clientWidth / 100
  box.innerHTML = Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2 + Math.random() * 0.4, r = 32 + Math.random() * 26
    return `<i style="--dx:${(Math.cos(a) * r * W).toFixed(1)}px;--dy:${(Math.sin(a) * r * W).toFixed(1)}px;--rot:${(Math.random() * 360 - 180) | 0}deg;--s:${(0.7 + Math.random() * 0.8).toFixed(2)};animation-delay:${(Math.random() * 0.12).toFixed(2)}s;color:${j % 3 ? '#fff' : '#ffd36b'}">${glyphs[j % glyphs.length]}</i>`
  }).join('')
  host.append(box)
  setTimeout(() => box.remove(), 1700)
}
// Гирлянда: лампочки вдоль верхнего края
export const garland = (n = 11) => `<div class="garland" aria-hidden="true">${Array.from({ length: n }, (_, j) => `<i style="left:${(j + 0.5) * 100 / n}%;--c:${['#ff5a4e', '#ffcb5c', '#7df9e4', '#9dff7a', '#ff8ad8'][j % 5]};animation-delay:-${(j * 0.37 % 2.2).toFixed(2)}s"></i>`).join('')}</div>`

// Мат! Фанфара, надпись с короной, фейерверк и снежинки над доской
export function mateParty(host) {
  sfx.mate()
  if (!host) return
  host.querySelector('.matebanner')?.remove()
  const b = document.createElement('div'); b.className = 'matebanner'; b.setAttribute('aria-hidden', 'true')
  b.innerHTML = '<i>♚</i><b>Мат!</b><small>Победа</small>'
  host.append(b)
  setTimeout(() => b.classList.add('out'), 2600)
  setTimeout(() => b.remove(), 3300)
  if (calm()) return
  burst(host, 30)
  fireworks(host, 3.2)
}
