import { Chess } from 'chess.js'
import { Chessground } from '@lichess-org/chessground'
import css from './ui.css'
import { days, position } from './days.js'
import { chapters, virtues, afterGame, endings, ending } from './story.js'
import { people, scene, ornament, gift, star } from './art.js'
import * as L from './lite.js'
import { bestMove, forcesMate, toughestReply } from './ai.js'
import { sfx, sound, fireworks, snow } from './fx.js'
import { SCHOOL, AUTHOR, TITLE } from './config.js'
import PUZ from './puzzles.json'
import { loadEngine, engineReady, sfMove } from './sf.js'
import { loadTable, dtmWhite, dtmBlack, bestDefence, bestWhiteMoves } from './krrk.js'

// Ход компьютера: Stockfish, если загружен, иначе встроенный бот.
// mode: 'defend' — сильная защита в учебных позициях; 0/1/2 — уровни соперника в партии.
async function engineMove(ch, mode) {
  const cfg = mode === 'defend' ? { skill: 20, depth: 12, movetime: 500 } : mode === 1 ? { skill: 0, depth: 3, movetime: 250 } : mode === 2 ? { skill: 6, depth: 8, movetime: 600 } : null
  if (cfg && engineReady()) {
    const u = await sfMove(ch.fen(), cfg)
    const m = u && ch.moves({ verbose: true }).find(x => x.lan === u)
    if (m) return m
  }
  return bestMove(ch, mode === 'defend' ? 2 : mode + 1)
}

// ---------- состояние ----------
const KEY = 'ice.64.v2'
const blank = () => ({ name: '', stars: {}, pos: {}, done: {}, choice: {}, virt: { guard: 0, word: 0, mentor: 0, peace: 0 }, sound: true, game: null, final: null, notes: [] })
let S = blank(), canStore = true
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}) } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { canStore = false } }
sound(S.sound)

const host = document.querySelector('#zero64'), root = host.attachShadow({ mode: 'open' }), $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)]
const ff = css.match(/@font-face\{[^}]+\}/)?.[0]
if (ff?.includes('data:font')) { const f = document.createElement('style'); f.textContent = ff; document.head.append(f) }
root.innerHTML = '<style>' + css + '</style><section class="app"><div id="snow"></div><main></main><dialog></dialog></section>'
snow($('#snow'), 36)

const esc = s => String(s ?? '').replace(/[&<>"']/g, v => '&#' + v.charCodeAt(0) + ';')
const name = () => esc(S.name)
const btn = (a, t, c = '') => `<button data-a="${a}" class="${c}">${t}</button>`
const go = (a, t) => btn(a, t, 'primary')
const pn = { r: 'Ладья', n: 'Конь', b: 'Слон', q: 'Ферзь', k: 'Король', p: 'Пешка' }
const counted = t => t.t !== 'demo'
const tasksOf = d => days[d].steps.filter(counted)
const TOTAL = days.reduce((a, d) => a + d.steps.filter(counted).length, 0)
const tid = (d, i) => d + '-' + i
const starsOf = d => days[d].steps.reduce((a, t, i) => a + (counted(t) ? S.stars[tid(d, i)] || 0 : 0), 0)
const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0)
const solved = () => Object.keys(S.stars).length
const unlocked = d => d === 0 || !!S.done[d - 1]
const LAST = days.length - 1

let api = null, epoch = 0, timers = []
const later = (f, ms) => { const e = epoch; timers.push(setTimeout(() => e === epoch && f(), ms)) }

function page(body, cls = '') {
  epoch++; timers.forEach(clearTimeout); timers = []
  api?._ro?.disconnect(); api?.destroy(); api = null
  const m = $('main')
  m.className = 'page ' + cls
  m.innerHTML = `<header><button class="logo" data-a="${S.name ? 'map' : 'home'}"><b>♞</b> ${TITLE}</button><div class="top">${S.name ? `<span class="pill">${star}${totalStars()}</span>` : ''}${btn('audio', S.sound ? '🔔' : '🔕', 'icon')}</div></header>${body}<footer><span>${AUTHOR} · ${SCHOOL}</span>${S.name ? btn('profile', 'Профиль') : ''}</footer>${canStore ? '' : '<p class="warn">Прогресс не сохраняется: браузер запретил хранилище.</p>'}`
  // На сайте (Тильда) сверху может висеть фиксированное меню: прокручиваем так, чтобы оно не закрывало игру
  const top = host.getBoundingClientRect().top, bar = fixedTop()
  if (top < bar) scrollBy(0, top - bar)
  holdHeight()
}
// В одной колонке (телефон) карточка с текстом не уменьшается до конца задания: страница не укорачивается,
// и браузер не подтягивает прокрутку — доска не прыгает, сколько бы текста ни было.
function fixedTop() {
  let b = 0
  for (const x of [0.25, 0.5, 0.75]) for (let el = document.elementFromPoint(innerWidth * x, 2); el && el !== document.body && el !== host; el = el.parentElement) {
    const p = getComputedStyle(el).position
    if (p === 'fixed' || p === 'sticky') { const r = el.getBoundingClientRect(); if (r.top <= 2 && r.bottom < innerHeight / 3) b = Math.max(b, r.bottom); break }
  }
  return b
}
let cardRO = null
function holdHeight() {
  cardRO?.disconnect(); cardRO = null
  const card = $('.taskcard'), lay = $('.layout')
  if (!card || !('ResizeObserver' in window)) return
  cardRO = new ResizeObserver(() => {
    if (getComputedStyle(lay).gridTemplateColumns.split(' ').length > 1) { card.style.minHeight = ''; return }
    const h = card.offsetHeight
    if (h > (parseFloat(card.style.minHeight) || 0)) card.style.minHeight = h + 'px'
  })
  cardRO.observe(card)
}
function pop(html, close = 'Закрыть') {
  const d = $('dialog')
  d.innerHTML = html + (close ? '<div class="actions">' + btn('close', close) + '</div>' : '')
  if (!d.open) d.showModal()
}

// ---------- диалоги ----------
const fill = s => String(s).replace(/\{name\}/g, S.name || 'напарник')
function talk(lines, done, day = 0) {
  let i = 0
  page(`<div class="talk"><div class="scene">${scene(day, chapters[day]?.mood)}</div><div class="bubble"><div class="who"></div><p class="say"></p><div class="actions">${btn('skip', 'Пропустить')}${go('next', 'Дальше →')}</div></div></div>`, 'story')
  const e = epoch
  let typing = null
  function show() {
    if (e !== epoch) return
    const [who, text] = lines[i], p = people[who]
    $('.who').innerHTML = p ? `<span class="face">${p.art}</span><b style="color:${p.color}">${p.name === 'Ты' ? name() || 'Ты' : p.name}</b>` : '<b class="narr">✦</b>'
    $('.bubble').classList.toggle('narr', !p)
    const full = fill(text), el = $('.say')
    let k = 0
    el.textContent = ''
    clearInterval(typing)
    typing = setInterval(() => {
      if (e !== epoch) return clearInterval(typing)
      k += 2; el.textContent = full.slice(0, k)
      if (k % 6 === 0) sfx.type()
      if (k >= full.length) { clearInterval(typing); typing = null }
    }, 18)
    $('[data-a=next]').textContent = i === lines.length - 1 ? 'Продолжить →' : 'Дальше →'
  }
  acts.next = () => {
    if (typing) { clearInterval(typing); typing = null; $('.say').textContent = fill(lines[i][1]); return }
    if (++i >= lines.length) return done()
    show()
  }
  acts.skip = done
  $('.bubble').addEventListener('click', ev => { if (!ev.target.closest('button')) acts.next() })
  show()
}

// ---------- экраны ----------
function home() {
  page(`<div class="hero"><div class="art">${scene(13)}</div><div class="copy"><small>31 декабря · 23:59 · круг 64</small><h1>Нулевая <span>минута</span></h1>
  <p>Часы на площади остановились. Снег летит вверх. Новый год не наступает уже в 64-й раз.</p>
  <p>14 дней, ${TOTAL} испытаний и одна партия, которую нужно доиграть до конца.</p>
  <input id="name" aria-label="Позывной" maxlength="18" placeholder="Твой позывной" autocomplete="off"><div class="actions">${go('start', 'Выйти на связь →')}</div></div></div>
  <div class="cast">${['rok', 'tema', 'master', 'metel'].map(k => `<div><span class="face">${people[k].art}</span><b>${people[k].name}</b></div>`).join('')}</div>`, 'intro')
}

function map() {
  const next = days.findIndex((_, d) => !S.done[d])
  const weak = weakList()
  const slots = [[50, 16], [41, 27], [59, 27], [33, 38], [50, 39], [67, 38], [26, 50], [42, 51], [58, 51], [74, 50], [20, 62], [39, 63], [61, 63], [80, 62]]
  page(`<div class="mapgrid"><div class="tree">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="fir"><path d="M50 2L70 26H60L80 48H66L90 76H10L34 48H20L40 26H30z" fill="#1f6b4f"/><rect x="45" y="76" width="10" height="12" fill="#6b3f2a"/></svg>
    <svg class="garland" viewBox="0 0 100 100" preserveAspectRatio="none">${[[30, 26, 70], [20, 48, 80], [12, 74, 88]].map(([x1, y, x2], j) => `<path d="M${x1} ${y}Q50 ${y + 8} ${x2} ${y}" stroke="#ffe08a" stroke-width=".5" fill="none" stroke-dasharray=".1 3" stroke-linecap="round" class="lights l${j}"/>`).join('')}</svg>
    <div class="topstar ${S.final ? 'lit' : ''}">★</div>
    ${days.map((d, i) => { const st = S.done[i] ? 'done' : unlocked(i) ? 'open' : 'locked'; return `<button class="orn ${st} ${i === next ? 'now' : ''}" data-a="day${i}" style="left:${slots[i][0]}%;top:${slots[i][1]}%" ${st === 'locked' ? 'disabled' : ''} title="${chapters[i].date} · ${chapters[i].place}">${ornament(i, st)}<span>${chapters[i].date.split(' ')[0]}</span></button>` }).join('')}
  </div>
  <div class="side">
    <small>Позывной · ${name()}</small><h2>Дорога к полуночи</h2>
    <div class="bar"><div style="width:${solved() / TOTAL * 100}%"></div></div>
    <p class="muted">${solved()} из ${TOTAL} испытаний · ${totalStars()} ★ из ${TOTAL * 3}</p>
    ${next >= 0 ? `<div class="next"><small>${chapters[next].date}</small><h3>${chapters[next].place}</h3><p>${days[next].topic}</p>${go('day' + next, S.pos[next] ? 'Продолжить →' : 'Начать день →')}</div>` : `<div class="next"><h3>Петля разорвана!</h3>${go('ending', 'Концовка и диплом')}</div>`}
    <div class="actions">${weak.length ? btn('workshop', `Мастерская ошибок · ${weak.length}`) : ''}${btn('practice', 'Свободная игра')}${btn('manual', 'Справочник')}${btn('path', 'Мой путь')}</div>
    <div class="days">${days.map((d, i) => `<button data-a="day${i}" ${unlocked(i) ? '' : 'disabled'} class="${S.done[i] ? 'ok' : ''}"><b>${i + 1}</b><span>${chapters[i].place}<i>${d.topic}</i></span><em>${starsOf(i)}/${tasksOf(i).length * 3}★</em></button>`).join('')}</div>
  </div></div>`, 'map')
}

// ---------- день ----------
let D = 0, queue = [], qi = 0, warm = false
function openDay(d) {
  if (!unlocked(d)) return
  D = d
  if (d === LAST) return finalIntro()
  const fresh = !S.pos[d] && !S.done[d]
  if (fresh) talk(chapters[d].intro, () => startLessons(d), d)
  else startLessons(d)
}
function warmup(d) {
  const pool = []
  for (let k = 0; k < d; k++) days[k].steps.forEach((t, i) => { if (['move', 'tap', 'choice', 'line'].includes(t.t) && !t.boss) pool.push([k, i]) })
  const out = []
  let seed = d * 31 + 7
  while (out.length < Math.min(3, pool.length)) { seed = (seed * 48271) % 2147483647; const p = pool[seed % pool.length]; if (!out.includes(p)) out.push(p) }
  return out
}
function startLessons(d) {
  queue = []
  if (d > 0 && !S.done[d] && !S.pos[d]) queue = warmup(d).map(([k, i]) => ({ d: k, i, warm: true }))
  queue.push(...days[d].steps.map((_, i) => ({ d, i })))
  qi = S.done[d] ? 0 : Math.min(queue.findIndex(q => !q.warm && q.i >= (S.pos[d] || 0)), queue.length - 1)
  if (qi < 0) qi = 0
  if (S.done[d]) return dayMenu(d)
  runTask()
}
function dayMenu(d) {
  page(`<article class="panel center"><small>${chapters[d].date} · ${chapters[d].place}</small><h2>${days[d].topic}</h2><p>День пройден. Можно перерешать любое задание и улучшить звёзды.</p>
  <div class="steps">${days[d].steps.map((t, i) => `<button data-a="re${i}" class="${t.t === 'demo' ? 'demo' : ''}">${t.t === 'demo' ? '▶' : stars(S.stars[tid(d, i)] || 0)}<span>${esc(t.title)}</span></button>`).join('')}</div>
  <div class="actions">${btn('replaystory', 'Перечитать историю')}${go('map', 'К ёлке')}</div></article>`)
}
const stars = n => `<i class="stars">${[1, 2, 3].map(k => `<b class="${k <= n ? 'on' : ''}">★</b>`).join('')}</i>`

function runTask() {
  const q = queue[qi]
  if (!q) return finishDay()
  warm = !!q.warm
  task(q.d, q.i)
}
function nextTask() {
  const q = queue[qi]
  if (!q.warm && !S.done[D] && q.d === D) { S.pos[D] = Math.max(S.pos[D] || 0, q.i + 1); save() }
  if (q.single) return S.done[D] ? dayMenu(D) : map()
  qi++
  if (qi >= queue.length) return finishDay()
  runTask()
}
function finishDay() {
  const ch = chapters[D]
  talk(ch.outro, () => choose(D), D)
}
function choose(d) {
  const ch = chapters[d].choice
  if (!ch) return reward(d)
  page(`<div class="talk"><div class="scene">${scene(d)}</div><div class="bubble choice"><div class="who"><b class="narr">⚑</b><b>Выбор</b></div><p class="say">${ch.q}</p><div class="opts">${ch.a.map((a, k) => btn('pick' + k, a[0])).join('')}</div></div></div>`, 'story')
  acts.pick = k => {
    if (S.choice[d] === undefined) S.virt[ch.a[k][1]]++
    else if (S.choice[d] !== k) { S.virt[ch.a[S.choice[d]][1]]--; S.virt[ch.a[k][1]]++ }
    S.choice[d] = k; save()
    talk(ch.a[k][2], () => reward(d), d)
  }
}
function reward(d) {
  const first = !S.done[d]
  S.done[d] = true; S.pos[d] = 0; save()
  page(`<article class="panel center reward"><div class="ornbig">${ornament(d, 'done')}</div><small>${chapters[d].date} · день ${d + 1} из 14</small><h2>${first ? 'Новая игрушка на ёлке!' : 'День пройден снова'}</h2>
  <p>${days[d].topic}: ${stars(Math.round(starsOf(d) / Math.max(1, tasksOf(d).length)))} ${starsOf(d)} из ${tasksOf(d).length * 3}</p>
  <div class="signal"><b>Вопрос для разговора дома.</b> ${chapters[d].home}</div>
  <div class="actions">${go('map', 'К ёлке →')}</div></article>`, 'win')
  sfx.win(); fireworks($('main'), 2.5)
}

// ---------- задания ----------
let T, C, B, mistakes, hints, finished, marked, liteB, moveCount, timerId
function chessFrom(p) { return position(Chess, p) }
function frame(side) {
  return `<div class="layout"><div class="boardcol"><div class="frame"><div id="board"></div><div class="deco"></div></div><div id="under"></div></div><article class="taskcard">${side}</article></div>`
}
function header(d, i) {
  const q = queue[qi], list = queue.filter(x => !x.single)
  const dots = q.single ? '' : `<div class="dots">${list.map((x, k) => `<i class="${k < qi ? 'past' : k === qi ? 'cur' : ''} ${x.warm ? 'w' : ''} ${days[x.d].steps[x.i].boss ? 'boss' : ''}"></i>`).join('')}</div>`
  const t = days[d].steps[i]
  const label = warm ? 'Разминка · повторение' : t.boss ? 'Испытание дня · без подсказок' : t.t === 'demo' ? 'Показ' : `Задание ${days[d].steps.slice(0, i + 1).filter(counted).length} из ${tasksOf(d).length}`
  return `${dots}<small>${chapters[d].date} · ${label}</small>`
}
function task(d, i) {
  T = days[d].steps[i]; mistakes = 0; hints = 0; finished = false; marked = []; moveCount = 0
  clearInterval(timerId)
  const tools = T.t === 'demo' ? '' : `<div class="actions" id="tools">${T.boss || ['coord', 'mini', 'play'].includes(T.t) ? '' : btn('hint', 'Подсказка')}${btn('retry', 'Сначала')}${btn('manual', 'Правила')}</div>`
  page(frame(`${header(d, i)}<h2>${esc(T.title)}</h2>${T.text ? `<p>${T.text}</p>` : ''}<div class="signal" id="goal">${T.goal || ''}</div><div id="feedback" aria-live="polite"></div><div id="answers" class="choices"></div>${tools}`), 'task')
  ;({ demo, tap, move, line, choice, route, mini, play, coord, setup, puzzle, rooks })[T.t]()
}

function cg(cfg) {
  const base = { disableContextMenu: true, animation: { duration: 170 }, premovable: { enabled: false }, draggable: { enabled: true }, highlight: { lastMove: true, check: true }, coordinates: true }
  if (!api) {
    const el = $('#board')
    api = Chessground(el, { ...base, addDimensionsCssVarsTo: $('.frame'), ...cfg })
    // как в курсе по ловушкам: координаты доски пересчитываются перед каждым касанием и при смене размера
    const a = api, clear = () => a.state.dom.bounds.clear()
    for (const ev of ['pointerdown', 'touchstart', 'mousedown']) el.addEventListener(ev, clear, { capture: true, passive: true })
    // Shadow DOM: на уровне document touchend приходит с target = host, и Chessground считает его чужим касанием
    // (фигура не опускается, на поле остаётся «призрак»). Запоминаем host как цель касания.
    el.addEventListener('touchstart', () => { const cur = a.state.draggable.current; if (cur) cur.originTarget = host }, { passive: true })
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(clear); ro.observe(el); a._ro = ro }
  }
  else { api.cancelMove(); api.setAutoShapes([]); api.set(cfg) }
}
function destsOf(ch) {
  const m = new Map()
  for (const x of ch.moves({ verbose: true })) { if (!m.has(x.from)) m.set(x.from, []); if (!m.get(x.from).includes(x.to)) m.get(x.from).push(x.to) }
  return m
}
const orient = ch => (T.orient || (ch.turn() === 'w' ? 'white' : 'black'))
function msg(t, ok = false) { const f = $('#feedback'); if (!f) return; f.className = ok ? 'ok' : 'warn'; f.textContent = t }
function wrong(t) {
  mistakes++; sfx.wrong(); msg(t)
  const fr = $('.frame'); fr?.classList.remove('shake'); void fr?.offsetWidth; fr?.classList.add('shake')
}
function success(text) {
  if (finished) return
  finished = true
  const q = queue[qi], n = T.t === 'demo' ? 0 : Math.max(1, 3 - mistakes - hints)
  if (!q.warm && counted(T)) { const id = tid(q.d, q.i); S.stars[id] = Math.max(S.stars[id] || 0, n); save() }
  api?.set({ movable: { color: undefined } })
  clearInterval(timerId)
  $$('.overlay button').forEach(b => b.disabled = true)
  if (T.t !== 'demo') { sfx.star(); $('#goal').innerHTML = `<div class="got">${stars(n)}</div>✓ ${text || T.why || ''}`; msg(q.warm ? 'Повторение засчитано' : ['', 'Решено!', 'Хорошо!', 'Отлично, без ошибок!'][n], true) }
  $('#answers').innerHTML = ''
  $('#tools').innerHTML = go('advance', q.single ? 'Готово' : 'Дальше →') + btn('retry', 'Повторить')
  if (n === 3 && !q.warm) $('.frame')?.classList.add('glow')
}
function fail(text) {
  finished = true; mistakes++; sfx.wrong(); msg(text)
  api?.set({ movable: { color: undefined } })
  $('#tools').innerHTML = go('retry', 'Попробовать снова') + btn('manual', 'Правила')
}

// показ
function demo() {
  const ch = chessFrom(T.pos), steps = T.steps
  let k = -1
  cg({ fen: ch.fen(), orientation: T.orient || 'white', viewOnly: true })
  $('#tools')?.remove()
  $('#answers').insertAdjacentHTML('afterend', `<div class="actions" id="tools">${go('dstep', 'Показать →')}</div>`)
  acts.dstep = () => {
    if (k >= steps.length - 1) return success()
    const s = steps[++k]
    if (s.m) { const mv = ch.move(s.m); api.set({ fen: ch.fen(), lastMove: [mv.from, mv.to], check: ch.isCheck() }); mv.captured ? sfx.capture() : sfx.move() }
    if (s.fen) { const c2 = chessFrom(s.fen); ch.load(c2.fen()); api.set({ fen: ch.fen(), lastMove: undefined }) }
    api.setAutoShapes([...(s.arrows || '').split(' ').filter(Boolean).map(a => ({ orig: a.slice(0, 2), dest: a.slice(2, 4), brush: a[4] === 'r' ? 'red' : 'green' })), ...(s.marks || '').split(' ').filter(Boolean).map(z => ({ orig: z.slice(0, 2), brush: z[2] === 'r' ? 'red' : 'blue' }))])
    $('#goal').textContent = s.text
    $('[data-a=dstep]').textContent = k === steps.length - 1 ? 'Понятно →' : 'Дальше →'
  }
  $('#goal').textContent = T.goal || 'Нажми «Показать», и Рок покажет, как это работает.'
}

// отметить поля
function tapAnswer() {
  if (T.ans) return T.ans.split(' ')
  const [kind, arg] = T.auto.split(':')
  if (kind === 'moves') return L.targets(L.parse(T.pos), arg)
  if (kind === 'legal') {
    const ch = chessFrom(T.pos), p = ch.get(arg)
    if (p.color !== ch.turn()) { const f = ch.fen().split(' '); f[1] = p.color; f[3] = '-'; ch.load(f.join(' ')) }
    return [...new Set(ch.moves({ square: arg, verbose: true }).map(m => m.to))]
  }
  if (kind === 'hanging') { // фигуры цвета arg, которые атакованы и не защищены
    const b = L.parse(T.pos.replace(/ @$/, '')), them = L.attacked(b, arg === 'w' ? 'b' : 'w'), us = L.attacked(b, arg)
    return [...b].filter(([k, p]) => p.c === arg && p.t !== 'k' && them.has(k) && !us.has(k)).map(([k]) => k)
  }
  if (kind === 'attacked') { // фигуры цвета arg под ударом
    const b = L.parse(T.pos.replace(/ @$/, '')), them = L.attacked(b, arg === 'w' ? 'b' : 'w')
    return [...b].filter(([k, p]) => p.c === arg && p.t !== 'k' && them.has(k)).map(([k]) => k)
  }
  throw new Error('auto ' + T.auto)
}
function overlay(onTap, orientation = 'white') {
  const d = document.createElement('div')
  d.className = 'overlay'
  for (let k = 0; k < 64; k++) {
    const f = k % 8, r = k >> 3
    const s = orientation === 'white' ? 'abcdefgh'[f] + (8 - r) : 'abcdefgh'[7 - f] + (r + 1)
    const el = document.createElement('button')
    el.dataset.s = s; el.setAttribute('aria-label', s); el.onclick = () => onTap(s, el)
    d.append(el)
  }
  $('.frame').append(d)
}
function boardOnly(fen, orientation) { cg({ fen, orientation, viewOnly: true, coordinates: true }) }
function tap() {
  const isFen = T.pos.includes('/') || T.pos === 'start' || T.pos.startsWith('>')
  const fen = isFen ? chessFrom(T.pos).fen() : L.fen(L.parse(T.pos))
  const ans = tapAnswer(), o = T.orient || 'white'
  boardOnly(fen, o)
  if (T.show) api.setAutoShapes(T.show.split(' ').map(z => ({ orig: z, brush: 'yellow' })))
  overlay((s, el) => {
    if (finished) return
    if (!ans.includes(s)) return wrong(T.miss?.[s] || `Поле ${s} — не то. ${T.missText || 'Проверь ещё раз.'}`)
    if (marked.includes(s)) return
    marked.push(s); el.classList.add('mark'); el.classList.remove('hint'); sfx.tap()
    if (marked.length === ans.length) success()
    else msg(`Найдено ${marked.length} из ${ans.length}.`, true)
  }, o)
  acts.hint = () => { const z = ans.find(s => !marked.includes(s)); hints++; root.querySelector(`.overlay [data-s="${z}"]`)?.classList.add('hint'); msg('Посмотри на подсвеченное поле.', true) }
}

// найти ход
function solutions(ch) {
  const ms = ch.moves({ verbose: true })
  if (T.sol === 'mate') return ms.filter(m => m.san.endsWith('#'))
  if (T.sol === 'check') return ms.filter(m => /[+#]$/.test(m.san))
  const list = T.sol.split(' ')
  return ms.filter(m => list.includes(m.lan))
}
function chessBoard(ch, onMove, interactive = true) {
  const color = ch.turn() === 'w' ? 'white' : 'black', last = ch.history({ verbose: true }).at(-1)
  cg({ fen: ch.fen(), orientation: orient(ch), turnColor: color, check: ch.isCheck() ? color : false, lastMove: last ? [last.from, last.to] : undefined, viewOnly: false,
    movable: { free: false, color: interactive ? color : undefined, dests: interactive ? destsOf(ch) : new Map(), showDests: true, events: { after: (f, t) => pickMove(ch, f, t, onMove) } } })
}
function pickMove(ch, f, t, onMove) {
  const e = epoch, ms = ch.moves({ verbose: true }).filter(m => m.from === f && m.to === t)
  if (ms.length > 1) {
    pop('<h3>Превращение пешки</h3><p>В кого превратится пешка?</p><div class="actions">' + ms.map(m => btn('promo' + m.promotion, pn[m.promotion])).join('') + '</div>', '')
    acts.promo = p => { $('dialog').close(); if (e === epoch) onMove(ms.find(m => m.promotion === p)) }
  } else if (ms[0]) onMove(ms[0])
}
function moveSound(ch, m) { ch.isCheck() ? sfx.check() : m.captured ? sfx.capture() : sfx.move() }
function move() {
  const ch = chessFrom(T.pos)
  const sol = solutions(ch)
  if (!sol.length) throw new Error('нет решения: ' + T.title)
  const handler = m => {
    if (finished) return
    if (sol.some(s => s.lan === m.lan)) { ch.move(m.lan); moveSound(ch, m); chessBoard(ch, () => {}, false); success() }
    else { wrong(T.bad?.[m.lan] || badMoveText(ch, m)); chessBoard(ch, handler) }
  }
  chessBoard(ch, handler)
  acts.hint = () => moveHint(sol[0])
}
function moveHint(m) {
  hints++
  if (hints === 1) { api.setAutoShapes([{ orig: m.from, brush: 'green' }]); msg(`Подсказка: ходи фигурой с поля ${m.from}.`, true) }
  else { api.setAutoShapes([{ orig: m.from, dest: m.to, brush: 'green' }]); msg(`Подсказка: ${m.from} → ${m.to}.`, true) }
}
function badMoveText(ch, m) {
  if (T.sol === 'mate') {
    ch.move(m.lan); const c = ch.isCheck(), sm = ch.isStalemate(); ch.undo()
    if (sm) return 'Это пат — ничья! Королю нужно оставить ход или дать шах.'
    return c ? 'Шах есть, но король может спастись. Ищи ход, после которого спасения нет.' : 'Это не шах. Мат — это всегда шах, от которого нет защиты.'
  }
  return 'Ход по правилам, но задача не решена. Перечитай цель.'
}

// комбинация из нескольких ходов
function line() {
  const ch = chessFrom(T.pos)
  const script = T.line ? T.line.split(' ') : null
  let step = 0
  const me = ch.turn()
  const handler = m => {
    if (finished) return
    let ok
    if (T.mate) { ch.move(m.lan); ok = forcesMate(ch, T.mate - step); ch.undo() }
    else ok = script[step * 2] === m.lan || (T.alt || '').split(' ').includes(m.lan)
    if (!ok) { wrong(T.bad?.[m.lan] || (T.mate ? (step ? 'Так мат не получится. Посмотри, куда может уйти король.' : 'После этого хода у соперника есть защита. Ищи ход, после которого мат неизбежен.') : 'Не тот ход. Подумай, что сделает соперник.')); return chessBoard(ch, handler) }
    ch.move(m.lan); moveSound(ch, m); step++
    if (ch.isCheckmate() || (!T.mate && step * 2 >= script.length)) { chessBoard(ch, () => {}, false); return success() }
    chessBoard(ch, () => {}, false)
    msg('Хороший ход! Соперник думает…', true)
    later(() => {
      const r = T.mate ? toughestReply(ch, T.mate - step) : ch.moves({ verbose: true }).find(x => x.lan === script[step * 2 - 1])
      const mv = ch.move(r.lan); moveSound(ch, mv)
      msg(T.mate ? `Соперник ответил ${mv.san}. Твой ход.` : (T.say?.[step - 1] || `Соперник ответил ${mv.san}. Продолжай!`), true)
      chessBoard(ch, handler)
    }, 650)
  }
  chessBoard(ch, handler)
  acts.hint = () => {
    let m
    if (T.mate) m = ch.moves({ verbose: true }).find(x => { ch.move(x.lan); const ok = forcesMate(ch, T.mate - step); ch.undo(); return ok })
    else m = ch.moves({ verbose: true }).find(x => x.lan === script[step * 2])
    if (m) moveHint(m)
  }
  if (me === 'b') api.set({ orientation: 'black' })
}

// выбор ответа
function choice() {
  if (T.pos || T.show) { const isFen = T.pos.includes('/') || T.pos === 'start' || T.pos.startsWith('>'); boardOnly(isFen ? chessFrom(T.pos).fen() : L.fen(L.parse(T.pos)), T.orient || 'white'); if (T.show) api.setAutoShapes(T.show.split(' ').map(a => a.length > 2 ? { orig: a.slice(0, 2), dest: a.slice(2, 4), brush: 'green' } : { orig: a, brush: 'yellow' })) }
  else $('.boardcol').innerHTML = `<div class="frame plain"><div class="bigq">${people[T.who || 'rok'].art}</div></div>`
  const order = T.opts.map((_, k) => k)
  $('#answers').innerHTML = order.map(k => btn('ans' + k, T.opts[k])).join('')
  acts.ans = k => {
    if (finished) return
    if (k === T.ok) { $(`[data-a=ans${k}]`).classList.add('right'); success() }
    else { $(`[data-a=ans${k}]`).classList.add('bad'); $(`[data-a=ans${k}]`).disabled = true; wrong(T.hint || 'Подумай ещё раз.') }
  }
  acts.hint = () => { hints++; msg(T.hint || 'Перечитай правило вверху.', true) }
}

// маршрут с подарками
function route() {
  liteB = L.parse(T.pos)
  const gifts = T.eat ? null : T.gifts.split(' '), got = new Set()
  const opt = L.routeOptimum(liteB, gifts || [], T.safe, T.eat)
  const limit = T.limit || opt + 2
  const me = () => [...liteB].find(([, p]) => p.c === 'w')[0]
  function draw() {
    cg({ fen: L.fen(liteB), orientation: 'white', turnColor: 'white', viewOnly: false, lastMove: undefined, check: false,
      movable: { free: false, color: finished ? undefined : 'white', showDests: true, dests: new Map([[me(), L.routeMoves(liteB, me(), T.safe, T.eat)]]), events: { after: (f, t) => step(f, t) } } })
    deco()
  }
  function deco() {
    const d = $('.deco')
    d.innerHTML = (gifts || []).filter(g => !got.has(g)).map(g => { const [x, y] = L.xy(g); return `<i style="left:${x * 12.5}%;top:${(7 - y) * 12.5}%">${gift}</i>` }).join('')
    $('#under').innerHTML = `<div class="counter">Ходов: <b>${moveCount}</b> из ${limit} · ${T.eat ? 'осталось фигур: ' + [...liteB.values()].filter(p => p.c === 'b').length : 'подарков: ' + got.size + ' из ' + gifts.length}</div>`
  }
  function step(f, t) {
    if (finished) return
    const cap = liteB.get(t)
    liteB = L.apply(liteB, { from: f, to: t }); moveCount++
    cap ? sfx.capture() : sfx.move()
    if (gifts?.includes(t) && !got.has(t)) { got.add(t); sfx.bells() }
    const left = T.eat ? [...liteB.values()].some(p => p.c === 'b') : got.size < gifts.length
    if (!left) { draw(); mistakes = moveCount <= opt ? 0 : moveCount <= opt + 2 ? 1 : 2; return success(`${T.why || ''} Ты справился за ${moveCount} ${word(moveCount)}. Самый короткий путь — ${opt}.`) }
    if (moveCount >= limit) { draw(); return fail(`Ходы закончились. Самый короткий путь — ${opt} ${word(opt)}. Попробуй ещё раз.`) }
    draw()
  }
  draw()
  acts.hint = () => {
    hints++
    if (T.safe) { api.setAutoShapes([...L.attacked(liteB, 'b')].map(z => ({ orig: z, brush: 'red' }))); msg('Красным отмечены поля под ударом. Туда вставать нельзя.', true) }
    else msg(`Можно уложиться в ${opt} ${word(opt)}. Подумай, какой подарок взять первым.`, true)
  }
  if (opt < 0) throw new Error('маршрут невозможен: ' + T.title)
}
const word = n => (n % 10 === 1 && n % 100 !== 11 ? 'ход' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'хода' : 'ходов')

// мини-игра без королей
function mini() {
  liteB = L.parse(T.pos)
  let turn = 'w'
  function draw() {
    const dests = new Map()
    if (turn === 'w' && !finished) for (const m of L.moves(liteB, 'w')) { if (!dests.has(m.from)) dests.set(m.from, []); dests.get(m.from).push(m.to) }
    cg({ fen: L.fen(liteB), orientation: 'white', turnColor: turn === 'w' ? 'white' : 'black', check: false, viewOnly: false, movable: { free: false, color: turn === 'w' && !finished ? 'white' : undefined, showDests: true, dests, events: { after: (f, t) => mv(f, t) } } })
  }
  function end() {
    const o = L.outcome(liteB, T.rule, turn)
    if (o === 1) { draw(); success(); return true }
    if (o === -1) { draw(); fail(T.lose || 'Соперник прорвался. Попробуй другой план!'); return true }
    return false
  }
  function mv(f, t) {
    if (finished || turn !== 'w') return
    const m = L.moves(liteB, 'w').find(x => x.from === f && x.to === t)
    liteB = L.apply(liteB, m); m.captured ? sfx.capture() : sfx.move(); turn = 'b'
    if (end()) return
    draw(); msg('Рок думает…', true)
    later(() => {
      const r = L.botMove(liteB, T.rule, T.level || 2)
      if (!r) { turn = 'w'; return end() }
      liteB = L.apply(liteB, r); api.set({ lastMove: [r.from, r.to] }); r.captured ? sfx.capture() : sfx.move(); turn = 'w'
      if (end()) return
      draw(); api.set({ lastMove: [r.from, r.to] }); msg('Твой ход.', true)
    }, 520)
  }
  draw(); msg('Твой ход. Ты играешь белыми.', true)
}

// доиграть позицию против компьютера
function play() {
  const ch = chessFrom(T.pos), limit = T.moves || 99
  let n = 0
  const startQ = ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q')
  function status() { $('#under').innerHTML = `<div class="counter">${T.win === 'mate' ? `Ходов: <b>${n}</b> из ${limit}` : `Ход ${n}`}</div>` }
  function check() {
    const mat = c => ch.board().flat().filter(p => p && p.color === c && p.type !== 'k')
    if (ch.isCheckmate()) { if (ch.turn() === 'b') return success(), true; return fail('Тебе поставили мат. Попробуй ещё раз!'), true }
    if (ch.isStalemate()) return fail('Пат! Это ничья. Оставляй чёрному королю хотя бы одно поле.'), true
    if (ch.isDraw()) return fail('Ничья. Попробуй действовать решительнее.'), true
    if (T.win === 'mate' && startQ && !ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q')) return fail('Ферзь потерян! Не ставь его рядом с чёрным королём без защиты.'), true
    if (T.win === 'mate' && !mat('w').length) return fail('Фигуры потеряны. Береги их!'), true
    if (T.win === 'promote' && ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q' && !startQ)) return success(), true
    if (T.win === 'promote' && !mat('w').some(p => p.type === 'p') && !ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q')) return fail('Пешку забрали. Веди её под защитой короля!'), true
    if (T.win === 'stop' && !mat('b').some(p => p.type === 'p') && !mat('b').some(p => p.type === 'q')) return success(), true
    if (T.win === 'stop' && mat('b').some(p => p.type === 'q')) return fail('Пешка прорвалась в ферзи. Подумай о правиле квадрата!'), true
    if (T.win === 'develop') {
      const bd = ch.board().flat().filter(Boolean), at = (t, sq) => bd.some(p => p.color === 'w' && p.type === t && p.square === sq)
      const minors = ['b1', 'g1'].filter(s => !at('n', s)).length + ['c1', 'f1'].filter(s => !at('b', s)).length
      const castled = at('k', 'g1') || at('k', 'c1')
      const val = c => bd.filter(p => p.color === c).reduce((a, p) => a + ({ p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 })[p.type], 0)
      if (val('w') < val('b') - 1) return fail('Ты потерял материал. В дебюте не оставляй фигуры без защиты!'), true
      if (minors >= 3 && castled) return success(), true
      if (n >= limit && ch.turn() === 'w') return fail(`За ${limit} ходов не получилось. Выведено лёгких фигур: ${minors} из 3${castled ? '' : ', рокировки нет'}.`), true
      return false
    }
    if (n >= limit && ch.turn() === 'w') return fail(`Ходы закончились (${limit}). Прижимай короля к краю быстрее.`), true
    return false
  }
  const handler = m => {
    if (finished) return
    ch.move(m.lan); moveSound(ch, m); n++; status()
    chessBoard(ch, () => {}, false)
    if (check()) return
    msg('Соперник думает…', true)
    later(async () => {
      const e = epoch, r = await engineMove(ch, 'defend')
      if (e !== epoch) return
      const mv = ch.move(r.lan); moveSound(ch, mv)
      if (check()) return chessBoard(ch, () => {}, false)
      chessBoard(ch, handler); msg('Твой ход.', true)
    }, 380)
  }
  chessBoard(ch, handler); status(); msg('Твой ход.', true)
}

// координатный тренажёр
function coord() {
  const o = T.orient || 'white', need = T.n || 10, time = T.time || 45
  boardOnly('8/8/8/8/8/8/8/8', o)
  api.set({ coordinates: !T.blind })
  let ok = 0, left = time, target = ''
  const pick = () => { let s; do { s = 'abcdefgh'[Math.random() * 8 | 0] + (1 + Math.random() * 8 | 0) } while (s === target); target = s; $('#goal').innerHTML = `Найди поле <b class="big">${s}</b>` }
  $('#answers').innerHTML = go('cstart', 'Старт!')
  $('#under').innerHTML = `<div class="counter">Найдено: <b id="cok">0</b> из ${need} · Время: <b id="ct">${time}</b> с</div>`
  acts.cstart = () => {
    $('#answers').innerHTML = ''
    pick()
    timerId = setInterval(() => {
      left--; const el = $('#ct'); if (el) el.textContent = left
      if (left <= 0) { clearInterval(timerId); fail(`Время вышло. Найдено ${ok} из ${need}. Попробуй ещё раз — с каждым разом быстрее!`); $$('.overlay button').forEach(b => b.disabled = true) }
    }, 1000)
    overlay((s, el) => {
      if (finished) return
      if (s !== target) { wrong(`Это ${s}. Ищи ${target}: сначала буква, потом цифра.`); return }
      ok++; sfx.tap(); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 300)
      $('#cok').textContent = ok
      if (ok >= need) { mistakes = Math.min(mistakes, 2); success(`Найдено ${need} полей, осталось ${left} с.`) } else pick()
    }, o)
  }
}

// расстановка
function setup() {
  const ch = new Chess()
  for (const f of 'abcdefgh') ch.remove(f + '1')
  let piece = 'r'
  boardOnly(ch.fen(), 'white')
  const order = 'rnbqkbnr'
  const sel = () => { $('#under').innerHTML = '<div class="choice">' + [...'rnbqk'].map(k => btn('pc' + k, pn[k], piece === k ? 'on' : '')).join('') + '</div>' }
  acts.pc = k => { piece = k; sel() }
  sel()
  overlay(s => {
    if (finished) return
    if (s[1] !== '1' || order['abcdefgh'.indexOf(s[0])] !== piece) return wrong('Не то поле. Ладьи по краям, рядом кони, затем слоны. Ферзь на своём цвете — d1.')
    if (ch.get(s)) return
    ch.put({ type: piece, color: 'w' }, s); api.set({ fen: ch.fen() }); marked.push(s); sfx.tap()
    if (marked.length === 8) success(); else msg('Верно! Осталось ' + (8 - marked.length) + '.', true)
  })
  acts.hint = () => { hints++; const z = [...'abcdefgh'].map(f => f + '1').find(s => !ch.get(s) && order[s.charCodeAt(0) - 97] === piece) || [...'abcdefgh'].map(f => f + '1').find(s => !ch.get(s)); root.querySelector(`.overlay [data-s="${z}"]`)?.classList.add('hint'); msg(ch.get(z) ? '' : `Подсказка: поле ${z} ждёт фигуру «${pn[order[z.charCodeAt(0) - 97]]}».`, true) }
}

// задача из базы Lichess: первый ход делает соперник, дальше ученик
function puzzle() {
  const P = PUZ[T.set][T.idx], ch = new Chess(P.fen), line = P.moves
  let step = 1
  const me = ch.turn() === 'w' ? 'b' : 'w'
  T.orient = me === 'w' ? 'white' : 'black'
  $('#goal').insertAdjacentHTML('beforeend', `<span class="src">Задача из настоящей партии · Lichess · рейтинг ${P.rating}</span>`)
  chessBoard(ch, () => {}, false)
  const handler = m => {
    if (finished) return
    const want = line[step], last = step === line.length - 1
    ch.move(m.lan)
    const ok = m.lan === want || (last && ch.isCheckmate())
    ch.undo()
    if (!ok) { wrong(T.bad || 'Не тот ход. Посмотри, что под ударом, и поищи шах, взятие или угрозу.'); return chessBoard(ch, handler) }
    moveSound(ch, ch.move(m.lan)); step++
    if (step >= line.length) { chessBoard(ch, () => {}, false); return success((T.why || 'Решено!') + ` <a href="https://lichess.org/training/${P.id}" target="_blank" rel="noopener">Задача на Lichess</a>`) }
    chessBoard(ch, () => {}, false); msg('Верно! Соперник отвечает…', true)
    later(() => { const mv = ch.move(line[step]); moveSound(ch, mv); step++; msg(`Соперник ответил ${mv.san}. Твой ход.`, true); chessBoard(ch, handler) }, 650)
  }
  msg('Сейчас соперник сделает ход…', true)
  later(() => { const mv = ch.move(line[0]); moveSound(ch, mv); msg(`Соперник сыграл ${mv.san}. Твой ход!`, true); chessBoard(ch, handler) }, 900)
  acts.hint = () => { const u = line[step]; if (u) moveHint({ from: u.slice(0, 2), to: u.slice(2, 4) }) }
}

// мат двумя ладьями против идеальной защиты (точная таблица из шахматного тренера)
function rooks() {
  const ch = chessFrom(T.pos)
  let n = 0, opt = 0
  msg('Загружаю таблицу…', true)
  loadTable().then(() => {
    if (!$('#board')) return
    opt = dtmWhite(ch)
    const status = d => { $('#under').innerHTML = `<div class="counter">Ходов: <b>${n}</b> · до мата при лучшей игре: <b>${d}</b></div>` }
    status(opt)
    const handler = m => {
      if (finished) return
      ch.move(m.lan); moveSound(ch, m); n++
      if (ch.isCheckmate()) { chessBoard(ch, () => {}, false); mistakes = n <= opt ? 0 : n <= opt + 2 ? 1 : 2; return success(`Мат за ${n} ${word(n)}. Лучший путь — ${opt}.`) }
      const d = dtmBlack(ch)
      if (d === null) { chessBoard(ch, () => {}, false); return fail(ch.isStalemate() ? 'Пат! Оставляй королю хотя бы один ход.' : 'Ладья потеряна! Уводи её на другой край доски, подальше от короля.') }
      chessBoard(ch, () => {}, false); status(d)
      later(() => { const r = bestDefence(ch); moveSound(ch, ch.move(r.lan)); chessBoard(ch, handler); msg(`Чёрный король ушёл: ${r.san}.`, true) }, 450)
    }
    chessBoard(ch, handler); msg('Твой ход. Чёрные защищаются идеально.', true)
    acts.hint = () => { const b = bestWhiteMoves(ch); if (b.length) moveHint(b.find(x => x.piece === 'r') || b[0]) }
  })
}

// ---------- мастерская ошибок ----------
function weakList() {
  const out = []
  days.forEach((d, k) => d.steps.forEach((t, i) => { const s = S.stars[tid(k, i)]; if (counted(t) && s && s < 3) out.push([k, i]) }))
  return out
}
function workshop() {
  const w = weakList()
  page(`<article class="panel"><small>Мастерская ошибок</small><h2>Перереши и получи 3 звезды</h2><p>Здесь собраны задания, в которых были ошибки или подсказки. Повторение — мать учения!</p>
  <div class="steps">${w.map(([k, i]) => `<button data-a="ws${k}_${i}">${stars(S.stars[tid(k, i)])}<span>${chapters[k].date}: ${esc(days[k].steps[i].title)}</span></button>`).join('') || '<p>Всё решено на три звезды. Так держать!</p>'}</div><div class="actions">${go('map', 'К ёлке')}</div></article>`)
}
function single(k, i) { D = k; queue = [{ d: k, i, single: true }]; qi = 0; runTask() }

// ---------- финал ----------
const LEVELS = [['Снежинка', 'спокойная игра, соперник иногда ошибается'], ['Вьюга', 'соперник видит взятия и простые угрозы'], ['Буран', 'сильная игра, думает на 3 хода']]
function finalIntro() {
  if (S.game && !S.game.over) return finalGame()
  talk(chapters[LAST].intro, finalLevel, LAST)
}
function finalLevel() {
  page(`<article class="panel center"><div class="face big">${people.ilya.art}</div><small>13 января · Главная площадь</small><h2>Финальная партия</h2><p>Ты играешь белыми. Отменить ход нельзя. Кнопки «Сначала» больше нет. Любой результат засчитывается, если партия доиграна до конца.</p>
  <p class="muted">${engineReady() ? 'Илья играет на движке Stockfish.' : 'Движок Stockfish не загрузился (нет интернета?) — Илья играет встроенным ботом.'}</p><div class="opts">${LEVELS.map(([n, t], k) => `<button data-a="lvl${k}"><b>${n}</b><span>${t}</span></button>`).join('')}</div><div class="actions">${btn('map', 'Пока не готов')}</div></article>`)
}
function finalGame() {
  T = { orient: 'white' }; finished = false
  const g = S.game, ch = new Chess()
  for (const m of g.moves) ch.move(m)
  page(frame(`<small>Финал · соперник: Илья (${LEVELS[g.level][0]})</small><h2 id="turn"></h2><div id="feedback" aria-live="polite"></div>
  <div class="actions" id="control"></div><details><summary>Как выбрать ход?</summary><p>1. Что угрожает моему королю и фигурам? 2. Есть ли у меня шах, взятие или угроза? 3. Какая фигура ещё не играет? 4. Что ответит соперник?</p></details>
  <p class="muted">Запись партии</p><div class="log"></div>`), 'task')
  $('#goal')?.remove()
  const draw = () => {
    const over = ch.isGameOver(), mine = ch.turn() === 'w' && !over
    chessBoard(ch, handler, mine)
    api.set({ orientation: 'white' })
    $('.log').textContent = ch.history().map((m, k) => (k % 2 ? '' : k / 2 + 1 + '. ') + m).join(' ') || 'Первый ход за тобой.'
    $('.log').scrollTop = 1e5
    $('#turn').textContent = over ? resultText(ch) : mine ? 'Твой ход' : 'Илья думает…'
    $('#control').innerHTML = over ? go('afterfinal', 'Дальше →') : btn('resetgag', '⟲ Сначала', 'reset') + btn('map', 'Отложить партию')
  }
  const handler = m => {
    ch.move(m.lan); moveSound(ch, m); g.moves.push(m.lan); save(); draw()
    if (ch.isGameOver()) return over()
    msg(ch.isCheck() ? 'Шах!' : '', true)
    botTurn()
  }
  const botTurn = () => {
    later(async () => {
      const e = epoch, r = await engineMove(ch, g.level)
      if (e !== epoch) return
      const mv = ch.move(r.lan); moveSound(ch, mv); g.moves.push(mv.lan); save(); draw()
      if (ch.isGameOver()) return over()
      msg(ch.isCheck() ? 'Тебе шах! Уйди королём, закройся или возьми атакующую фигуру.' : '', !ch.isCheck())
    }, 450)
  }
  function over() {
    g.over = true; g.result = ch.isCheckmate() ? (ch.turn() === 'b' ? 'win' : 'loss') : 'draw'; g.pgn = ch.pgn(); g.text = resultText(ch); save()
    sfx.chime(12); fireworks($('main'), 4)
    msg('Часы бьют полночь. Петля разорвана!', true)
  }
  draw()
  if (!g.over && ch.turn() === 'b') botTurn()
}
function resultText(ch) {
  if (ch.isCheckmate()) return ch.turn() === 'b' ? 'Мат! Ты победил' : 'Мат. Победил Илья'
  if (ch.isStalemate()) return 'Пат. Ничья'
  if (ch.isThreefoldRepetition()) return 'Троекратное повторение. Ничья'
  if (ch.isInsufficientMaterial()) return 'Мат невозможен. Ничья'
  return '50 ходов без взятий. Ничья'
}
function afterFinal() {
  talk(afterGame[S.game.result], review, LAST)
}
function review() {
  const ch = new Chess(); ch.loadPgn(S.game.pgn)
  const h = ch.history({ verbose: true }), first = h.find(m => m.captured), castle = h.find(m => m.san.startsWith('O-O') && m.color === 'w')
  page(`<article class="panel"><small>Разбор партии</small><h2>${S.game.text}</h2><div class="signal">${Math.ceil(h.length / 2)} ходов · ${h.filter(m => m.captured).length} взятий · ${h.filter(m => /[+#]/.test(m.san)).length} шахов</div>
  <p>${first ? `Первое взятие в партии: ${first.san}. Можно ли было его предотвратить или ответить сильнее?` : 'Какая твоя фигура первой вышла в центр?'}</p><textarea id="one" maxlength="200" placeholder="Мой ответ"></textarea>
  <p>${castle ? 'Ты сделал рокировку. Помогла ли она в партии?' : 'Ты не сделал рокировку. Как ещё можно было спрятать короля?'}</p><textarea id="two" maxlength="200" placeholder="Мой ответ"></textarea>
  <p>Что ты сделаешь иначе в следующей партии?</p><textarea id="three" maxlength="200" placeholder="Мой план"></textarea>
  <div class="actions">${go('reflect', 'Записать и узнать концовку →')}</div></article>`)
}
function finale() {
  const e = ending(S.virt), E = endings[e]
  S.final = { ending: e, date: new Date().toLocaleDateString('ru-RU') }; save()
  talk([...E.lines, ['rok', 'С Новым годом, напарник! Реванш завтра?']], diploma, LAST)
}
function diploma() {
  const E = endings[S.final?.ending || ending(S.virt)]
  page(`<article class="panel center win"><small>Концовка: ${E.head}</small><h2>Город снова в движении</h2><p>${name()}, время пошло! Сохрани диплом и отправь партию тренеру.</p>
  <img id="cert" alt="Диплом"><div class="path">${pathHtml()}</div>
  <div class="actions"><a class="primary" download="Diploma-64.png" id="dl">Диплом PNG</a>${btn('report', 'Отчёт тренеру')}${btn('record', 'Партия PGN')}${btn('practice', 'Реванш')}${btn('map', 'К ёлке')}</div></article>`, 'win')
  fireworks($('main'), 4); sfx.win()
  document.fonts.load('40px Ice').catch(() => {}).then(() => drawCert(E))
}
function drawCert(E) {
  if (!$('#cert')) return
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1130
  const a = c.getContext('2d')
  const g = a.createLinearGradient(0, 0, 0, 1130); g.addColorStop(0, '#0e1d3a'); g.addColorStop(1, '#1c3566')
  a.fillStyle = g; a.fillRect(0, 0, 1600, 1130)
  for (let i = 0; i < 140; i++) { a.fillStyle = `rgba(255,255,255,${Math.random() * 0.6})`; a.beginPath(); a.arc(Math.random() * 1600, Math.random() * 1130, Math.random() * 2.5, 0, 7); a.fill() }
  a.strokeStyle = '#ffcb5c'; a.lineWidth = 6; a.strokeRect(40, 40, 1520, 1050); a.strokeStyle = '#7df9e4'; a.lineWidth = 2; a.strokeRect(58, 58, 1484, 1014)
  // гирлянда
  for (let i = 0; i < 26; i++) { const x = 90 + i * 57, y = 110 + Math.sin(i / 2) * 14; a.fillStyle = ['#ff5a4e', '#ffcb5c', '#7df9e4', '#9dff7a'][i % 4]; a.beginPath(); a.arc(x, y, 9, 0, 7); a.fill() }
  a.textAlign = 'center'
  const t = (s, y, size, color, font = 'Ice,Arial', weight = '') => { a.fillStyle = color; a.font = `${weight} ${size}px ${font}`; a.fillText(s, 800, y, 1400) }
  t(SCHOOL.toUpperCase(), 190, 34, '#7df9e4')
  t('ДИПЛОМ', 330, 140, '#ffffff')
  t('ТАЙНА 64 КЛЕТОК · НУЛЕВАЯ МИНУТА', 400, 40, '#7df9e4')
  t('вручается', 480, 34, '#cfe0ff', 'Arial')
  t(S.name || 'Участник', 590, 120, '#ffcb5c', 'Arial', 'bold')
  t(`за прохождение шахматного квеста: 14 дней, ${solved()} испытаний, ${totalStars()} ★`, 680, 38, '#ffffff', 'Arial')
  t('и финальную партию, доигранную до конца', 735, 38, '#ffffff', 'Arial')
  t('ЗВАНИЕ: ' + E.title.toUpperCase(), 850, 64, '#ffcb5c')
  t(`${AUTHOR}   •   ${S.final?.date || ''}`, 1000, 32, '#7df9e4', 'Arial', 'bold')
  $('#cert').src = $('#dl').href = c.toDataURL()
}
function pathHtml() {
  return Object.entries(virtues).map(([k, v]) => `<div><b>${v.icon} ${v.name}</b><span>${'●'.repeat(S.virt[k])}${'○'.repeat(Math.max(0, 5 - S.virt[k]))}</span><i>${v.text}</i></div>`).join('')
}

// ---------- свободная игра ----------
let free = null
function practice() {
  pop(`<h2>Свободная игра</h2><p>Тренировочная партия: можно отменять ходы. Выбери соперника.</p><div class="opts">${LEVELS.map(([n, t], k) => `<button data-a="fp${k}"><b>Рок · ${n}</b><span>${t}</span></button>`).join('')}<button data-a="fpduo"><b>Вдвоём</b><span>два игрока на одном экране</span></button></div>`)
}
function freeGame(level) {
  T = { orient: 'white' }; finished = false
  free = { level, ch: new Chess() }
  const ch = free.ch
  page(frame(`<small>Свободная игра · ${level === 'duo' ? 'вдвоём' : 'против Рока: ' + LEVELS[level][0]}</small><h2 id="turn"></h2><div id="feedback"></div><div class="actions" id="control">${btn('undo', 'Вернуть ход')}${btn('pgn', 'Скачать PGN')}${btn('map', 'К ёлке')}</div><div class="log"></div>`), 'task')
  $('#goal')?.remove()
  const draw = () => {
    const over = ch.isGameOver(), bot = level !== 'duo' && ch.turn() === 'b'
    chessBoard(ch, handler, !over && !bot)
    api.set({ orientation: 'white' })
    $('#turn').textContent = over ? resultText(ch) : bot ? 'Рок думает…' : ch.turn() === 'w' ? 'Ход белых' : 'Ход чёрных'
    $('.log').textContent = ch.history().map((m, k) => (k % 2 ? '' : k / 2 + 1 + '. ') + m).join(' ')
  }
  const handler = m => {
    ch.move(m.lan); moveSound(ch, m); draw()
    if (ch.isGameOver() || level === 'duo') return
    later(async () => { const e = epoch, r = await engineMove(ch, level); if (e === epoch) { moveSound(ch, ch.move(r.lan)); draw() } }, 420)
  }
  acts.undo = () => { ch.undo(); if (level !== 'duo' && ch.turn() === 'b') ch.undo(); epoch++; draw() }
  acts.pgn = () => file(ch.pgn(), 'application/x-chess-pgn', 'Game.pgn')
  draw()
}

// ---------- справочник и прочее ----------
function manual() {
  pop(`<h3>Карманный справочник</h3>
  <p><b>Доска.</b> 64 поля. Справа внизу — белое поле. Поле называют буквой (вертикаль) и цифрой (горизонталь): e4.</p>
  <p><b>Фигуры.</b> Ладья — по прямой. Слон — по диагонали. Ферзь — и так, и так. Конь — буквой «Г», перепрыгивает. Король — на одно поле. Пешка — вперёд на одно (с начального ряда можно на два), бьёт наискосок вперёд.</p>
  <p><b>Ценность.</b> Пешка 1, конь 3, слон 3, ладья 5, ферзь 9. Король бесценен.</p>
  <p><b>Шах</b> — нападение на короля. Спасение: уйти, закрыться, взять атакующую фигуру. <b>Мат</b> — шах без спасения, конец партии. <b>Пат</b> — шаха нет, но ходить некуда: ничья.</p>
  <p><b>Особые ходы.</b> Рокировка: король идёт на два поля к ладье, ладья перепрыгивает через него. Нельзя, если король или ладья уже ходили, король под шахом или проходит через битое поле. Превращение: пешка на последнем ряду становится любой фигурой. Взятие на проходе: сразу после двойного шага чужой пешки мимо твоей.</p>
  <p><b>Запись.</b> Кр — король, Ф — ферзь, Л — ладья, С — слон, К — конь, у пешки буквы нет. «x» — взятие, «+» — шах, «#» — мат, 0-0 — короткая рокировка, 0-0-0 — длинная.</p>
  <p><b>Перед каждым ходом</b> спроси себя: что угрожает мне? Есть ли у меня шах, взятие, угроза? Что ответит соперник?</p>`)
}
function file(data, type, n) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000) }
function report() {
  const lines = [`${TITLE} — отчёт для тренера`, `Ученик: ${S.name}`, `${SCHOOL}`, '', `Испытаний: ${solved()} из ${TOTAL}, звёзд: ${totalStars()} из ${TOTAL * 3}`, '']
  days.forEach((d, k) => lines.push(`День ${k + 1} (${chapters[k].date}, ${d.topic}): ${starsOf(k)} из ${tasksOf(k).length * 3} ★${chapters[k].choice && S.choice[k] !== undefined ? ' · выбор: ' + chapters[k].choice.a[S.choice[k]][0] : ''}`))
  lines.push('', 'Ценности: ' + Object.entries(virtues).map(([k, v]) => `${v.name} ${S.virt[k]}`).join(', '))
  if (S.final) lines.push('Концовка: ' + endings[S.final.ending].title)
  const weak = weakList(); if (weak.length) lines.push('', 'Задания, где были ошибки:', ...weak.map(([k, i]) => `  день ${k + 1}: ${days[k].steps[i].title}`))
  if (S.notes.length) lines.push('', 'Разбор партии (ответы ученика):', ...S.notes.map(n => '  — ' + n))
  if (S.game?.pgn) lines.push('', `Финальная партия (уровень ${LEVELS[S.game.level][0]}): ${S.game.text}`, S.game.pgn)
  file(lines.join('\n'), 'text/plain', 'Report.txt')
}

// ---------- действия ----------
const acts = {
  home, map, manual, practice, workshop, report,
  start() { S.name = $('#name').value.trim() || 'Север'; save(); sfx.bells(); openDay(0) },
  close() {},
  audio() { S.sound = !S.sound; sound(S.sound); save(); $('[data-a=audio]').textContent = S.sound ? '🔔' : '🔕'; sfx.tap() },
  profile() { pop(`<h3>${name()}</h3><p>Прогресс хранится только в этом браузере на этом устройстве.</p>${btn('rename', 'Сменить позывной')} ${btn('reset', 'Начать квест заново')}`) },
  rename() { pop(`<h3>Новый позывной</h3><input id="nn" maxlength="18" value="${name()}"><div class="actions">${go('setname', 'Сохранить')}</div>`, '') },
  setname() { const v = $('#nn').value.trim(); if (v) { S.name = v; save() } $('dialog').close(); map() },
  reset() { pop('<h3>Удалить весь прогресс?</h3><p>Звёзды, выборы и партия будут удалены. Отменить нельзя.</p>' + btn('erase', 'Да, начать с нуля')) },
  erase() { S = blank(); save(); home() },
  path() { pop(`<h3>Мой путь</h3><p>Твои решения в истории складываются в характер героя. От них зависит концовка — и все концовки хорошие.</p><div class="path">${pathHtml()}</div>`) },
  advance() { nextTask() },
  retry() { const q = queue[qi]; task(q.d, q.i) },
  hint() {},
  replaystory() { talk(chapters[D].intro.concat(chapters[D].outro), () => dayMenu(D), D) },
  ending() { S.final ? diploma() : S.game?.over ? afterFinal() : openDay(LAST) },
  afterfinal() { afterFinal() },
  reflect() { S.notes = [$('#one').value, $('#two').value, $('#three').value].filter(Boolean); save(); finale() },
  record() { file(S.game?.pgn || '', 'application/x-chess-pgn', 'Final.pgn') },
  resetgag() { pop(`<div class="face big">${people.rok.art}</div><h3>Кнопки больше нет</h3><p>Рок кладёт крыло тебе на плечо: «Мы же договорились. Доигрываем до конца — что бы ни случилось».</p>`, 'Доиграть') }
}
root.addEventListener('click', e => {
  const b = e.target.closest('button'), a = b?.dataset.a
  if (!a) return
  if ($('dialog').open && !a.startsWith('promo') && a !== 'setname' && a !== 'rename') $('dialog').close()
  if (acts[a]) return acts[a]()
  let m
  if ((m = a.match(/^day(\d+)$/))) return openDay(+m[1])
  if ((m = a.match(/^re(\d+)$/))) { queue = [{ d: D, i: +m[1], single: true }]; qi = 0; return runTask() }
  if ((m = a.match(/^ws(\d+)_(\d+)$/))) return single(+m[1], +m[2])
  if ((m = a.match(/^pick(\d)$/))) return acts.pick(+m[1])
  if ((m = a.match(/^ans(\d)$/))) return acts.ans(+m[1])
  if ((m = a.match(/^pc(\w)$/))) return acts.pc(m[1])
  if ((m = a.match(/^promo(\w)$/))) return acts.promo(m[1])
  if ((m = a.match(/^lvl(\d)$/))) { S.game = { level: +m[1], moves: [], over: false }; save(); return finalGame() }
  if ((m = a.match(/^fp(\d|duo)$/))) return freeGame(m[1] === 'duo' ? 'duo' : +m[1])
})
root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'name') acts.start() })

save()
loadEngine()
if (S.name) map(); else home()
host.previousElementSibling && (host.previousElementSibling.hidden = true)
