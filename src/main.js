import {prepareEndings, endMove, lookup} from './mate.js'
import { core, cards } from './route.js'
import { square, tree, midnight, places, faces, prefetch } from './paintings.js'
import { score } from './music.js'
import { Chess } from 'chess.js'
import { Chessground } from '@lichess-org/chessground'
import css from './ui.css'
import { days, position } from './days.js'
import { chapters, virtues, afterGame, endings, ending, suspects, evidence } from './story.js'
import { people, ornament, gift, star } from './art.js'
import * as L from './lite.js'
import { bestMove, forcesMate, toughestReply } from './ai.js'
import { sfx, sound, fireworks, snow, burst, garland, mateParty } from './fx.js'
import { SCHOOL, TITLE } from './config.js'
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

// Соперник в партиях: 0 — Снежинка (часто ошибается), 1 — Вьюга (иногда зевает), 2 — Буран (слабый Stockfish)
async function rivalMove(ch, level) {
  const ms = ch.moves({ verbose: true })
  if (level < 2 && Math.random() < (level ? .18 : .4)) return ms[Math.floor(Math.random() * ms.length)]
  if (level >= 2 && engineReady()) {
    const u = await sfMove(ch.fen(), { skill: 3, depth: 5, movetime: 300 })
    const m = u && ms.find(x => x.lan === u)
    if (m) return m
  }
  return bestMove(ch, level >= 2 ? 2 : 1)
}

// ---------- состояние ----------
const KEY = 'ice.64.detective'
const blank = () => ({ name: '', stars: {}, pos: {}, done: {}, choice: {}, virt: { guard: 0, word: 0, mentor: 0, peace: 0, insight: 0 }, ev: {}, acc: {}, sound: true, game: null, final: null, notes: [] })
let S = blank(), canStore = true
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}) } catch {}
S.virt = { guard: 0, word: 0, mentor: 0, peace: 0, insight: 0, ...S.virt }; S.ev ??= {}; S.acc ??= {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { canStore = false } }
if(S.final)for(let k=0;k<days.length;k++) S.done[k]=true
sound(S.sound)

const host = document.querySelector('#zero64'), root = host.attachShadow({ mode: 'open' }), $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)]
// Кнопка меню сайта (Тильда) закреплена в левом верхнем углу и перекрывает квест на телефоне.
// Делаем её обычной: она остаётся наверху страницы и уезжает при прокрутке.
function unpinSiteMenu() {
  const near = r => r.width > 0 && r.width < 140 && r.height > 0 && r.height < 140 && r.left < 90 && r.top < 140
  for (const el of document.body.querySelectorAll('*')) {
    if (el === host || host.contains(el) || el.dataset.z64unpinned) continue
    const cs = getComputedStyle(el)
    if (cs.position !== 'fixed' || !near(el.getBoundingClientRect())) continue
    el.dataset.z64unpinned = '1'
    el.style.setProperty('position', 'absolute', 'important')
    el.style.setProperty('top', (parseFloat(cs.top) || 0) + 'px', 'important')
    host.style.setProperty('--sitemenu', '62px')
  }
}
if (matchMedia('(max-width:820px)').matches) [300, 1500, 4000].forEach(t => setTimeout(unpinSiteMenu, t))
const ff = css.match(/@font-face\{[^}]+\}/g)?.join('')
if (ff?.includes('data:font')) { const f = document.createElement('style'); f.textContent = ff; document.head.append(f) }
root.innerHTML = '<style>' + css + '</style><section class="app"><div id="snow"></div><main></main><dialog></dialog></section>'
snow($('#snow'), 36)

const esc = s => String(s ?? '').replace(/[&<>"']/g, v => '&#' + v.charCodeAt(0) + ';')
const name = () => esc(S.name)
const btn = (a, t, c = '') => `<button data-a="${a}" class="${c}">${t.replace(/ →$/,'')}</button>`
const go = (a, t) => btn(a, t, 'primary')
const pn = { r: 'Ладья', n: 'Конь', b: 'Слон', q: 'Ферзь', k: 'Король', p: 'Пешка' }
const counted = t => t.t !== 'demo'
const tasksOf = d => days[d].steps.filter(counted)
const TOTAL = days.reduce((a, d) => a + d.steps.filter(counted).length, 0)
const tid = (d, i) => d + '-' + i
const starsOf = d => days[d].steps.reduce((a, t, i) => a + (counted(t) ? S.stars[tid(d, i)] || 0 : 0), 0)
// Пройденный день: звёзды основного маршрута и сколько «сокровищ» ещё не решено
const dayMark = d => {
  const main = core[d].filter(i => counted(days[d].steps[i])), extra = days[d].steps.map((t, i) => i).filter(i => !core[d].includes(i) && counted(days[d].steps[i]))
  const got = main.reduce((a, i) => a + (S.stars[tid(d, i)] || 0), 0), left = extra.filter(i => !S.stars[tid(d, i)]).length
  return `${got}/${main.length * 3} ★` + (left ? ` · сокровищ: ${left}` : '')
}
const totalStars = () => Math.max(0, Object.values(S.stars).reduce((a, b) => a + b, 0) - Object.values(S.paid || {}).reduce((a, b) => a + b, 0))
const solved = () => Object.keys(S.stars).length
const unlocked = d => d === 0 || !!S.done[d - 1]
const mateFx = () => mateParty($('.frame:not(.plain)'))
const LAST = days.length - 1

let api = null, epoch = 0, timers = []
const later = (f, ms) => { const e = epoch; timers.push(setTimeout(() => e === epoch && f(), ms)) }

function page(body, cls = '') {
  epoch++; timers.forEach(clearTimeout); timers = []; clearInterval(timerId)
  api?._ro?.disconnect(); api?.destroy(); api = null
  const m = $('main')
  m.className = 'page ' + cls
  m.innerHTML = `<header><button class="logo" data-a="${S.name ? 'map' : 'home'}"><b>♞</b><span class="logotext"> ${TITLE}</span></button><div class="top">${S.name && cls !== 'map' ? btn('map', '🎄 К ёлке', 'navbtn') : ''}${S.name ? `<span class="pill">${star}${totalStars()}</span>` : ''}${btn('audio', musicIcon(), 'icon')}</div></header>${body}<footer><span>${SCHOOL}</span>${S.name ? btn('profile', 'Профиль') : ''}</footer>${canStore ? '' : '<p class="warn">Прогресс не сохраняется: браузер запретил хранилище.</p>'}`
  // На сайте (Тильда) сверху может висеть фиксированное меню: прокручиваем так, чтобы оно не закрывало игру
  const top = host.getBoundingClientRect().top, bar = fixedTop()
  if (top < bar) scrollBy(0, top - bar)
  $('.app').classList.toggle('mid',!!S.game?.over && cls!=='clock')
  $('.app').classList.toggle('cover',cls==='intro')
  $$('.flakes').forEach(el=>snow(el,48))
  score.scene(cls)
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


// ---------- перенос прогресса между устройствами (как в курсе по ловушкам) ----------
const b64u = u8 => { let t = ''; u8.forEach(c => t += String.fromCharCode(c)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
const unb64u = s => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(t, c => c.charCodeAt(0)) }
const pipeZ = async (u8, Kind) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new Kind('deflate-raw'))).arrayBuffer())
async function progressCode() {
  const { sound: _s, ...data } = S
  const raw = new TextEncoder().encode(JSON.stringify(data))
  try { if (window.CompressionStream) return 'z' + b64u(await pipeZ(raw, CompressionStream)) } catch {}
  return 'j' + b64u(raw)
}
async function readCode(text) {
  const c = String(text || '').replace(/^.*#z64=/, '').replace(/[^A-Za-z0-9_-]/g, '')
  try {
    const kind = c[0], body = unb64u(c.slice(1))
    const raw = kind === 'z' ? await pipeZ(body, DecompressionStream) : kind === 'j' ? body : null
    const o = raw && JSON.parse(new TextDecoder().decode(raw))
    return o && typeof o === 'object' && o.stars && o.done ? o : null
  } catch { return null }
}
function mergeProgress(o) {
  if (!S.name && o.name) S.name = String(o.name).slice(0, 18)
  for (const [k, v] of Object.entries(o.stars || {})) S.stars[k] = Math.max(S.stars[k] || 0, +v || 0)
  for (const [k, v] of Object.entries(o.done || {})) if (v) S.done[k] = true
  for (const [k, v] of Object.entries(o.pos || {})) S.pos[k] = Math.max(S.pos[k] || 0, +v || 0)
  for (const [k, v] of Object.entries(o.choice || {})) if (S.choice[k] === undefined) S.choice[k] = v
  for (const [k, v] of Object.entries(o.ev || {})) if (v) S.ev[k] = 1
  for (const [k, v] of Object.entries(o.acc || {})) if (!S.acc[k]) S.acc[k] = v
  S.virt = { guard: 0, word: 0, mentor: 0, peace: 0, insight: 0 }
  for (const [d, k] of Object.entries(S.choice)) { const v = chapters[d]?.choice?.a[k]?.[1]; if (v in S.virt) S.virt[v]++ }
  for (const a of Object.values(S.acc)) if (a?.strong && !a.miss) S.virt.insight++
  const g = o.game
  if (g && (!S.game || (g.over && !S.game.over) || (g.over === S.game.over && (g.moves?.length || 0) > (S.game.moves?.length || 0)))) S.game = g
  if (o.final && !S.final) S.final = o.final
  if (o.oldgame) S.oldgame = true
  if (o.starDone) S.starDone = { ...(S.starDone || {}), ...o.starDone }
  if (!S.notes?.length && o.notes?.length) S.notes = o.notes
  if (S.final) for (let k = 0; k < days.length; k++) S.done[k] = true
  save()
}

// ---------- диалоги ----------
const fill = s => String(s).replace(/\{name\}/g, S.name || 'напарник')
function talk(lines, done, day = 0) {
  if (!lines?.length) return done()
  let i = 0
  page(`<div class="talk"><div class="scene">${placeArt(day)}</div><div class="locator"><small>${S.game?.over&&day===LAST?'00:00':chapters[day].date}</small><b>${chapters[day].place}</b></div><div class="bubble"><div class="who"></div><p class="say"></p><div class="actions">${btn('skip', 'Пропустить')}${go('next', 'Дальше →')}</div></div></div>`, 'story')
  const e = epoch
  let typing = null
  function show() {
    if (e !== epoch) return
    const [who, text] = lines[i], p = people[who]
    $('.who').innerHTML = p ? `<span class="face">${face(who,emotion(text,i))}</span><b style="color:${p.color}">${p.name === 'Ты' ? name() || 'Ты' : p.name}</b>` : '<b class="narr">✦ &nbsp; Квадратный город</b>'
    $('.bubble').classList.toggle('narr', !p)
    const full = fill(text), el = $('.say')
    let k = 0
    el.textContent = ''
    clearInterval(typing)
    typing = setInterval(() => {
      if (e !== epoch) return clearInterval(typing)
      k += 3; el.textContent = full.slice(0, k)
      
      if (k >= full.length) { clearInterval(typing); typing = null }
    }, 18)
    $('[data-a=next]').textContent = i === lines.length - 1 ? 'Продолжить' : 'Дальше'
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
const picture = (src,cls='') => `<img alt="" class="painting ${cls}" src="${src}" draggable="false">`
const flakes = '<div class="flakes" aria-hidden="true"></div>'
const placeArt = d => picture(d === LAST && S.game?.over ? midnight : places[d]) + flakes
const face = (k,i=0) => {
  const offset = { rok:0,tema:4,master:8,metel:12,ilya:12 }[k]
  if(offset==null) return people[k]?.art || ''
  return `<img alt="" src="${faces[offset+(k==='ilya'?Math.max(i,2):k==='metel'?Math.min(i,1):i)]}" draggable="false">`
}
const emotion = (t,i) => /боюсь|проигры|проиграл|ошиб|прост[иь]|никогда|злишься|жаль|некогда|уходи|украл|груст/i.test(t)?2:/[?]|помоги|спасай|погоди|стоп|приём/i.test(t)?1:/спасибо|получилось|новым годом|побед|отлично|ура|друзья|поздравляю|здорово|верно|договорились|рад|пойдём/i.test(t)?3:0
const musicIcon=()=>`<svg role="img" aria-label="${S.sound?'Выключить звук':'Включить звук'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9H8L13 5V19L8 15H4Z" fill="currentColor"/>${S.sound?'<path d="M16 9Q18.6 12 16 15M19 6Q24 12 19 18"/>':'<path d="M16 10L21 15M21 10L16 15"/>'}</svg>`
const light=(x,y,j=0)=>`<i class="spark" style="left:${x}%;top:${y}%;animation-delay:-${j*.49}s"></i>`

const CAST = ['rok','tema','master','metel','inspector','mayor']
function home() {
  score.track(-1)
  page(`<div class="hero"><div class="art">${picture(square)}${flakes}${light(63,8)}${light(49,25,2)}</div>
  <div class="copy">
    <small class="date"><i></i>31 декабря <span>✦</span> 23:59</small>
    <h1>Дело <span>нулевой минуты</span></h1>
    <p>Снег летит вверх. Часы на башне застыли за минуту до полуночи, и Новый год никак не наступает.</p>
    <p>Кто остановил время? Учись шахматам, собирай улики и верни городу праздник.</p>
    <div class="join"><input id="name" aria-label="Твоё имя" maxlength="18" placeholder="Твоё имя" autocomplete="off">${go('start','Начать расследование')}</div>
  </div></div>
  <div class="cast">${CAST.map((k,i)=>`<button data-a="hero${i}"><span class="face">${face(k)}</span><span><b>${people[k].name}</b><em>${['Напарник-ворон','Юный репортёр','Хранитель часов','Хозяйка зимы','Городская полиция','Мэр города'][i]}</em></span></button>`).join('')}</div>`, 'intro')
  ;CAST.forEach((k,i)=>acts['hero'+i]=()=>pop(`<div class="center"><span class="face big">${face(k,[3,1,0,0,0,0][i])}</span><h2>${people[k].name}</h2><p>${['Кар! Левое крыло заводное, правое — для рукопожатий. А красную кнопку под крылом лучше не трогай.','Тёма, «Вестник Квадратного города». Мне нужна сенсация! Буду записывать каждую улику. А можно я тоже буду допрашивать подозреваемых?','Я храню городские часы много лет. Приходи в башню, когда выучишь ходы всех фигур, — поговорим.','Снег, ветер и узоры на окнах — это всё я. Встретимся, сыщик.','Инспектор Снегирёв. Дело о застывших часах — самое странное в моей практике. Помогите разобраться!','Мэр Курантов. Я абсолютно ни при чём! И вообще, у меня речь. Где моя речь?'][i]}</p></div>`,'К команде'))
}
const beads = [[50,17],[41,30],[59,30],[33,43],[50,44],[67,43],[25,57],[42,58],[58,58],[75,57],[19,71],[39,73],[61,73],[81,71]]
function map() {
  score.track(-1)
  const next=days.findIndex((_,d)=>!S.done[d]), count=days.filter((_,d)=>S.done[d]).length
  const weak=weakList(), k=next<0?LAST:next
  const ready=S.game?.over && !S.final
  page(`<div class="mapgrid"><div class="tree" style="--power:${.48+.52*count/14}">
    ${picture(tree)}${flakes}<div class="topstar ${S.final?'lit':''}">${star}</div>
    ${beads.map(([x,y],i)=>`<button type="button" class="orb ${S.done[i]?'lit':i===next?'now':'locked'}" style="left:${x}%;top:${y}%;--tone:${[350,173,29,220,339,162,20][i%7]}" data-a="day${i}" ${unlocked(i)?'':'disabled'} title="${chapters[i].place}" aria-label="День ${i+1}. ${chapters[i].place}">${i+1}</button>${S.done[i]?light(x+3,y-3,i)+light(x-6,y+4,i+2):''}`).join('')}
    <div class="treecaption">${S.final?'С Новым годом, '+name()+'!':'Огни города · '+count+' из 14'}</div>
  </div>
  <div class="side">
    <small>Сыщик · ${name()}</small><h2>Дорога к полуночи</h2>
    <div class="next">${picture(S.final?midnight:places[k])}<div>
      <small>${S.final?'00:00 · Новый год':chapters[k].date+' · День '+(k+1)}</small><h3>${S.final?'Город проснулся!':chapters[k].place}</h3>
      <p>${S.final?endings[S.final.ending].head:ready?'Итог сохранён. Осталось разобрать два момента.':days[k].topic}</p>
      ${S.final?go('ending','Открыть диплом'):go('day'+k, ready?'К разбору →':(S.pos[k]||k===LAST&&S.game)?'Продолжить →':'Начать день →')}
    </div></div>
    <div class="actions">${weak.length?btn('workshop',`Ошибки · ${weak.length}`):''}${btn('case','🔎 Материалы дела')}${btn('practice','Свободная игра')}${btn('manual','Справочник')}${btn('path','Мой путь')}</div>
    <div class="days">${days.map((d,i)=>`<button data-a="day${i}" ${unlocked(i)?'':'disabled'} class="${S.done[i]?'ok':''}"><b>${i+1}</b><span>${chapters[i].place}<i>${d.topic}</i></span><em>${i===LAST?(S.done[i]?'★':''):S.done[i]?dayMark(i):starsOf(i)+' ★'}</em></button>`).join('')}</div>
  </div></div>`, 'map')
}

// ---------- день ----------
let D = 0, queue = [], qi = 0, warm = false
function openDay(d) {
  prefetch(places[d], places[d + 1])
  if (!unlocked(d)) return
  D=d; score.track(d === LAST ? 0 : [0, 1, 2, 3, -1][d % 5])
  if (d===LAST) return finalIntro()
  if (S.done[d]) return dayMenu(d)
  if (S.pos[d]) return startLessons(d)
  talk(chapters[d].intro,()=>startLessons(d),d)
}
function startLessons(d){
  queue=core[d].filter(i=>i>=(S.pos[d]||0)).map(i=>({i,d}))
  qi=0
  if(!S.pos[d]&&d>0){
    const pool=core[d-1].filter(i=>['tap','move'].includes(days[d-1].steps[i].t)&&!days[d-1].steps[i].boss)
    if(pool.length) queue.unshift({i:pool[(d*37)%pool.length],d:d-1,warm:true})
  }
  runTask()
}
function dayMenu(d){
  const grid=main=>days[d].steps.map((t,i)=>core[d].includes(i)===main?`<button data-a="re${i}" class="${t.t==='demo'?'demo':''}">${t.t==='demo'?'▶':stars(S.stars[tid(d,i)]||0)}<span>${esc(t.title)}</span></button>`:'').join('')
  page(`<article class="panel center"><small>${chapters[d].date} · ${chapters[d].place}</small><h2>${days[d].topic}</h2>
    <p class="muted daynote">День пройден. Здесь можно перечитать историю дня, снова открыть открытку с огоньком и перерешать любое задание, чтобы собрать все звёзды.</p>
    <div class="actions">${go('map','← К ёлке')}${btn('postcard','Открытка дня')}${btn('replaystory','Перечитать историю')}${d===10?btn('retrain',S.repeat&&!S.repeat.over?'Продолжить тренировку':'Новая тренировка'):''}${chapters[d].probe?btn('reprobe','🔎 Найди улику'):''}${chapters[d].star?btn('restar',S.starDone?.[d]?'⭐ Дело со звёздочкой ✓':'⭐ Дело со звёздочкой'):''}</div>
    ${grid(false)?`<h3 class="sub">Сокровища дня · по желанию</h3><div class="steps">${grid(false)}</div>`:''}
    <h3 class="sub">Задания дня</h3><div class="steps">${grid(true)}</div></article>`)
  acts.postcard=()=>reward(d,true)
  const P=chapters[d].probe, St=chapters[d].star
  if(P) acts.reprobe=()=>storyTask(d,P.task,'🔎 Найди улику',()=>S.ev[P.ev]?dayMenu(d):gain(P.ev,d,P.found,()=>dayMenu(d)))
  if(St) acts.restar=()=>storyTask(d,St.task,'⭐ Дело со звёздочкой',()=>starWin(d,()=>dayMenu(d)))
  acts.retrain=()=>{if(!S.repeat||S.repeat.over)S.repeat={moves:[],answers:[]}; save(); training(true)}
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
  if (q.story) return q.after()
  if (!q.single && !q.warm && !S.done[D] && q.d === D) { S.pos[D] = Math.max(S.pos[D] || 0, q.i + 1); save() }
  if (q.single) return S.done[D] ? dayMenu(D) : map()
  qi++
  if (qi >= queue.length) return finishDay()
  runTask()
}
function finishDay() {
  if (D===10 && !S.training?.over) return S.coached ? training() : mentor()
  const ch = chapters[D], d = D
  const rest = () => talk(ch.outro, () => ch.accuse && !S.acc[d] ? accuse(d, () => choose(d)) : choose(d), d)
  probe(d, () => starCase(d, rest))
}
// Сюжетная задача вне программы дня (цена поступка, эксперимент, дело со звёздочкой)
function storyTask(d, t, label, after) { queue = [{ d, i: -1, story: true, task: t, label, after }]; qi = 0; warm = false; task(d, -1) }
const gain = (id, d, lines, done) => { S.ev[id] = 1; save(); sfx.bells(); talk([...lines, ['', `🔎 Улика найдена: «${evidence[id].title}». Она теперь в «Материалах дела» (кнопка 🔎 на карте).`]], done, d) }
// Следственный эксперимент: улику добывают шахматным ходом
function probe(d, done) {
  const p = chapters[d].probe
  if (!p || S.ev[p.ev]) return done()
  talk(p.lead, () => storyTask(d, p.task, '🔎 Найди улику', () => gain(p.ev, d, p.found, done)), d)
}
const starWin = (d, done) => { const s = chapters[d].star; if (!S.starDone?.[d]) { S.starDone ??= {}; S.starDone[d] = 1; save(); sfx.bells() } talk(s.found, done, d) }
// Дело со звёздочкой: трудная задача по желанию
function starCase(d, done) {
  const s = chapters[d].star
  if (!s || S.starDone?.[d] || S.starSkip?.[d]) return done()
  page(`<article class="panel center starcase"><small>${chapters[d].date} · ${chapters[d].place}</small><div class="bigstar">⭐</div><h2>Дело со звёздочкой</h2><h3>${s.title}</h3><p>${fill(s.text)}</p>
    <p class="muted">Трудная задача по желанию — для тех, кто любит посложнее. На расследование не влияет. Можно пропустить и вернуться позже из меню дня.</p>
    <div class="actions">${go('startake', 'Взяться за дело')}${btn('starskip', 'Пропустить')}</div></article>`, 'story')
  acts.startake = () => storyTask(d, s.task, '⭐ Дело со звёздочкой', () => starWin(d, done))
  acts.starskip = () => { S.starSkip ??= {}; S.starSkip[d] = 1; save(); done() }
}
// Выбор дня. Вариант: [текст, ценность | null, реплики, { cost: 'подпись цены', star: true, task: задание, again: 'реплика перед повтором' }]
// Ценность null — соблазнительный, но неверный поступок: показываем последствия и даём поступить иначе.
// Правильный поступок может стоить звезду (star) или дополнительное задание (task).
function choose(d, skip = []) {
  const ch = chapters[d].choice
  if (!ch) return reward(d)
  const opt = (a, k) => skip.includes(k) ? '' : `<button data-a="pick${k}" class="${a[3]?.cost ? 'costly' : ''}">${a[0]}${a[3]?.cost ? `<small class="cost">${a[3].cost}</small>` : ''}</button>`
  page(`<div class="talk"><div class="scene">${placeArt(d)}</div><div class="bubble choice"><div class="who"><b class="narr">⚑</b><b>${skip.length ? 'Ещё не поздно' : 'Выбор'}</b></div><p class="say">${skip.length ? (ch.again || 'Ещё не поздно поступить иначе.') + ' ' : ''}${fill(ch.q)}</p><div class="opts">${ch.a.map(opt).join('')}</div></div></div>`, 'story')
  acts.pick = k => {
    const [, v, lines, x = {}] = ch.a[k]
    if (!v) { S.slip ??= {}; S.slip[d] = (S.slip[d] || 0) + 1; save(); return talk(lines, () => choose(d, [...skip, k]), d) }
    const old = S.choice[d]
    if (old !== undefined && ch.a[old]?.[1]) S.virt[ch.a[old][1]] = Math.max(0, (S.virt[ch.a[old][1]] || 0) - 1)
    S.virt[v] = (S.virt[v] || 0) + 1; S.choice[d] = k
    if (x.ev) S.ev[x.ev] = 1
    S.paid ??= {}; if (x.star) S.paid[d] = 1; else delete S.paid[d]
    save()
    const after = () => talk(lines, () => reward(d), d)
    if (x.task) { queue = [{ d, i: -1, story: true, task: x.task, after }]; qi = 0; warm = false; return task(d, -1) }
    after()
  }
}
function reward(d,again=false){
  const starsNow=core[d].filter(i=>counted(days[d].steps[i])).reduce((s,i)=>s+(S.stars[tid(d,i)]||0),0)
  const [title,line]=cards[d]
  S.done[d]=true; S.pos[d]=0; save()
  page(`<article class="postcard"><div class="view">${placeArt(d)}${light(43,27)}${light(67,35,3)}${light(32,54,4)}
   <div class="seal">${ornament(d,'done')}</div></div>
   <div class="letter"><small>${chapters[d].date} · Огонёк ${d+1} из 14</small>
    <h2>${title}</h2><p>${line}</p>
    ${dayEv(d).map(e=>`<div class="clue earned"><small>🔎 Улика дня · в «Материалах дела»</small><b>${e.title}</b><p>${e.text}</p></div>`).join('')}${chapters[d].clue?`<div class="clue"><small>📓 Запись в хронике</small><b>${chapters[d].clue[0]}</b><p>${chapters[d].clue[1]}</p></div>`:''}
    <div class="signal"><b>Задание на вечер</b><br>${chapters[d].home}</div>
    ${!d&&!S.final?`<details class="secret"><summary>Письмо себе в Новый год</summary><p>Что ты хочешь научиться делать в новом году? Тёма спрячет записку в шар до полуночи.</p><textarea id="wish" maxlength="160" placeholder="В новом году я хочу…" aria-label="Записка себе">${esc(S.wish||'')}</textarea><div id="sealed"></div></details>`:''}
    <div class="actions">${go('map',again?'К ёлке':'Зажечь огонёк →')}${btn('extras','Задания дня')}</div>
    <p class="muted">Основной маршрут · ${starsNow} из ${core[d].filter(i=>counted(days[d].steps[i])).length*3} ★</p>
   </div></article>`, 'rewardpage')
  if($('#wish')) $('#wish').oninput=e=>{S.wish=e.target.value.trim();save();$('#sealed').textContent=S.wish?'Тёма спрятал твоё письмо.':''}
  acts.extras=()=>dayMenu(d)
  sfx.bells()
}

// ---------- задания ----------
let T, C, B, mistakes, hints, finished, marked, liteB, moveCount, timerId
// сколько раз задание уже не получилось (переживает «Сначала»): после двух неудач — подсказка и пропуск
const stuck = {}
const stuckKey = () => { const q = queue[qi] || {}; return q.story ? 's' + q.d + (q.label || '') : q.d + '-' + q.i }
const hintable = () => !['demo', 'coord'].includes(T.t)
function helpTools() {
  const t = $('#tools'); if (!t || T.t === 'demo') return
  const n = (stuck[stuckKey()] || 0) + (mistakes >= 3 ? 1 : 0)
  if (n >= 1 && hintable() && !t.querySelector('[data-a=hint]')) t.insertAdjacentHTML('afterbegin', btn('hint', 'Подсказка'))
  if (n >= 2 && !t.querySelector('[data-a=giveup]')) t.insertAdjacentHTML('beforeend', btn('giveup', 'Пропустить →'))
}
function chessFrom(p) { return position(Chess, p) }
function frame(side) {
  return `<div class="layout"><div class="boardcol"><div class="frame">${garland()}<div id="board"></div><div class="deco"></div></div><div id="under"></div></div><article class="taskcard">${side}</article></div>`
}
function header(d, i) {
  const q = queue[qi], list = queue.filter(x => !x.single)
  if (q.story) return `<small>${chapters[D].date} · ${q.label || 'Цена поступка'}</small>`
  const dots = q.single ? '' : `<div class="dots">${list.map((x, k) => `<i class="${k < qi ? 'past' : k === qi ? 'cur' : ''} ${x.warm ? 'w' : ''} ${days[x.d].steps[x.i].boss ? 'boss' : ''}"></i>`).join('')}</div>`
  const t = days[d].steps[i]
  const label = q.single ? (core[d].includes(i)?'Повторение':'Дополнительное задание') : warm ? 'Разминка · повторение' : t.boss ? 'Испытание дня · без подсказок' : t.t === 'demo' ? 'Показ' : `Задание ${core[d].filter(j=>j<=i && counted(days[d].steps[j])).length} из ${core[d].filter(j=>counted(days[d].steps[j])).length}`
  return `${q.single ? '<button data-a="leave" class="back">← К заданиям дня</button>' : ''}${dots}<small>❄ ${chapters[D].date} · ${label}</small>`
}
function task(d, i) {
  acts.leave = () => { clearInterval(timerId); queue[qi]?.single ? dayMenu(D) : map() }
  T = {...(queue[qi]?.task || days[d].steps[i])}; mistakes = 0; hints = 0; finished = false; marked = []; moveCount = 0
  clearInterval(timerId)
  const tools = T.t === 'demo' ? '' : `<div class="actions" id="tools">${T.boss || ['coord', 'mini'].includes(T.t) || (T.t==='play' && !['mate','stop','develop'].includes(T.win)) ? '' : btn('hint', 'Подсказка')}${btn('retry', 'Сначала')}${btn('manual', 'Правила')}</div>`
  page(frame(`${header(d, i)}<h2>${esc(T.title)}</h2>${T.text ? `<p>${T.text}</p>` : ''}<div class="signal" id="goal">${T.goal || ''}</div><div id="answers" class="choices"></div><div class="dock"><div id="feedback" aria-live="polite"></div>${tools}</div>`), 'task')
  ;({ demo, tap, move, line, choice, route, mini, play, coord, setup, puzzle, rooks })[T.t]()
  helpTools()
}

// Safari на iPhone иногда делает рамку выше, чем шире (aspect-ratio), и доска вылезает за край.
// Поэтому высоту рамки задаём сами: всегда равна ширине.
function squareFrame(fr) {
  if (!fr || fr._sq) return
  const fit = () => { const w = fr.getBoundingClientRect().width; if (w && Math.abs(fr.getBoundingClientRect().height - w) > 0.5) fr.style.height = w + 'px' }
  fr._sq = true; fit()
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(fr)
  addEventListener('resize', fit)
}
function cg(cfg) {
  const base = { disableContextMenu: true, animation: { duration: 170 }, premovable: { enabled: false }, draggable: { enabled: true }, highlight: { lastMove: true, check: true }, coordinates: true }
  if (!api) {
    const el = $('#board')
    squareFrame($('.frame'))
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
const orient = ch => (T.orient ||= ch.turn() === 'w' ? 'white' : 'black')
function msg(t, ok = false) { const f = $('#feedback'); if (!f) return; f.className = ok ? 'ok' : 'warn'; f.textContent = t }
function wrong(t) {
  mistakes++; sfx.wrong(); msg(t); if (mistakes === 3) stuck[stuckKey()] = (stuck[stuckKey()] || 0) + 1; helpTools()
  const fr = $('.frame'); fr?.classList.remove('shake'); void fr?.offsetWidth; fr?.classList.add('shake')
}
const CHEER = [
  ['Решено! Ещё один огонёк на ёлке.', 'Решено! Снежинка в копилку.', 'Получилось! Часы тикнули чуть громче.'],
  ['Хорошо! Как бенгальский огонь — с искрой!', 'Хорошо! Мандарин заслужен.', 'Хорошо! Гирлянда мигнула в ответ.'],
  ['Отлично, без ошибок! Ёлка засияла ярче!', 'Без единой ошибки! Это достойно салюта!', 'Безупречно! Дед Мороз бы аплодировал.', 'Чисто, как свежий снег! Без ошибок!']
]
const cheer = n => { const a = CHEER[Math.max(0, n - 1)]; return a[Math.floor(Math.random() * a.length)] }
function success(text) {
  if (finished) return
  finished = true
  const q = queue[qi], n = T.t === 'demo' ? 0 : Math.max(1, 3 - mistakes - hints)
  if (!q.warm && !q.story && counted(T)) { const id = tid(q.d, q.i); S.stars[id] = Math.max(S.stars[id] || 0, n); save() }
  api?.set({ movable: { color: undefined } })
  clearInterval(timerId)
  $$('.overlay button').forEach(b => b.disabled = true)
  if (T.t !== 'demo') { sfx.star(); $('#goal').innerHTML = `<div class="got">${stars(n)}</div>✓ ${text || T.why || ''}`; msg(q.warm ? 'Повторение засчитано' : cheer(n), true) }
  $('#answers').innerHTML = ''
  $('#tools').innerHTML = go('advance', q.single ? 'Готово' : 'Дальше →') + btn('retry', 'Повторить')
  if (n === 3 && !q.warm) $('.frame')?.classList.add('glow')
  if (T.t !== 'demo') {
    const fr = $('.frame:not(.plain)') || $('.taskcard')
    burst(fr, n === 3 ? 22 : 14)
    if (T.boss && !q.warm) setTimeout(() => fireworks(fr, 2.4), 250)
  }
}
function fail(text) {
  finished = true; mistakes++; sfx.wrong(); msg(text)
  api?.set({ movable: { color: undefined } })
  stuck[stuckKey()] = (stuck[stuckKey()] || 0) + 1
  $('#tools').innerHTML = go('retry', 'Попробовать снова') + btn('manual', 'Правила')
  if (stuck[stuckKey()] >= 2) $('#tools').insertAdjacentHTML('beforeend', btn('giveup', 'Пропустить →'))
}

// показ
function demo() {
  const ch = chessFrom(T.pos), steps = T.steps
  let k = -1
  cg({ fen: ch.fen(), orientation: T.orient || 'white', viewOnly: true })
  $('#tools')?.remove()
  $('.dock').insertAdjacentHTML('beforeend', `<div class="actions" id="tools"><p class="dtext" id="dtext"></p>${go('dstep', 'Показать →')}</div>`)
  $('#goal').style.display = 'none'
  acts.dstep = () => {
    if (k >= steps.length - 1) { success(); return nextTask() }
    const s = steps[++k]
    if (s.m) { const mv = ch.move(s.m); api.set({ fen: ch.fen(), lastMove: [mv.from, mv.to], check: ch.isCheck() }); mv.captured ? sfx.capture() : sfx.move() }
    if (s.fen) { const c2 = chessFrom(s.fen); ch.load(c2.fen()); api.set({ fen: ch.fen(), lastMove: undefined }) }
    api.setAutoShapes([...(s.arrows || '').split(' ').filter(Boolean).map(a => ({ orig: a.slice(0, 2), dest: a.slice(2, 4), brush: a[4] === 'r' ? 'red' : 'green' })), ...(s.marks || '').split(' ').filter(Boolean).map(z => ({ orig: z.slice(0, 2), brush: z[2] === 'r' ? 'red' : 'blue' }))])
    $('#dtext').textContent = s.text
    $('[data-a=dstep]').textContent = k === steps.length - 1 ? 'Понятно' : 'Дальше'
  }
  $('#dtext').textContent = T.goal || 'Нажми «Показать», и Рок покажет, как это работает.'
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
    if (sol.some(s => s.lan === m.lan)) { ch.move(m.lan); moveSound(ch, m); chessBoard(ch, () => {}, false)
      success(T.title==='Поцелуй смерти'?({
        c3c8:'Ферзь с c8 держит весь восьмой ряд. Слон отрезает g7. Остальные выходы заняты чёрными пешками.',
        c3g7:'Ферзь на g7 перекрыл выходы. Слон с b2 защищает его, поэтому взять ферзя нельзя. Это «поцелуй смерти».',
        c3h8:'Слон с b2 защищает ферзя на h8. Ферзь перекрыл восьмой ряд и поле g7. Взять его и убежать король не может.'
      })[m.lan]:undefined)
    }
    else { wrong(T.bad?.[m.lan] || badMoveText(ch, m)); chessBoard(ch, handler) }
  }
  chessBoard(ch, handler)
  const rank = m => { const k = String(T.sol).split(' ').indexOf(m.lan); return k < 0 ? 99 : k }
  acts.hint = () => moveHint([...sol].sort((a, b) => rank(a) - rank(b))[0])
}
// Ход словами для сообщений («Конь g1 → f3, берёт пешку, шах») и стрелка на доске
const says = m => { const pn2 = { p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король' }; if (m.san?.startsWith('O-O')) return m.san.startsWith('O-O-O') ? 'Длинная рокировка' : 'Короткая рокировка'; const cap = { p: 'пешку', n: 'коня', b: 'слона', r: 'ладью', q: 'ферзя' }[m.captured]; return `${pn2[m.piece]} ${m.from} → ${m.to}${cap ? ', берёт ' + cap : ''}${m.promotion ? ', превращается в ' + { q: 'ферзя', r: 'ладью', b: 'слона', n: 'коня' }[m.promotion] : ''}${m.san?.endsWith('#') ? ', мат' : m.san?.endsWith('+') ? ', шах' : ''}` }
const arrow = m => api?.setAutoShapes([{ orig: m.from, dest: m.to, brush: 'blue' }])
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
      msg(T.mate ? `Соперник ответил: ${says(mv)}. Твой ход.` : (T.say?.[step - 1] || `Соперник ответил: ${says(mv)}. Продолжай!`), true)
      chessBoard(ch, handler); arrow(mv)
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
  else $('.boardcol').innerHTML = `<div class="frame plain"><div class="bigq">${face(T.who || 'rok')}</div></div>`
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
    d.innerHTML = (gifts || []).filter(g => !got.has(g)).map(g => { const [x, y] = L.xy(g); return `<i style="left:${x * 12.5}%;top:${(7 - y) * 12.5}%">${T.icon || gift}</i>` }).join('')
    $('#under').innerHTML = `<div class="counter">Ходов: <b>${moveCount}</b> из ${limit} · ${T.eat ? 'осталось фигур: ' + [...liteB.values()].filter(p => p.c === 'b').length : 'подарков: ' + got.size + ' из ' + gifts.length}</div>`
  }
  function step(f, t) {
    if (finished) return
    const cap = liteB.get(t)
    liteB = L.apply(liteB, { from: f, to: t }); moveCount++
    cap ? sfx.capture() : sfx.move()
    if (gifts?.includes(t) && !got.has(t)) { got.add(t); sfx.bells() }
    const left = T.eat ? [...liteB.values()].some(p => p.c === 'b') : got.size < gifts.length
    if (!left) { draw(); mistakes = moveCount <= opt ? 0 : moveCount <= opt + 2 ? 1 : 2; return success(`${T.why || ''} Готово за ${moveCount} ${word(moveCount)}. Самый короткий путь — ${opt}.`) }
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
      const r = L.botMove(liteB, T.rule, T.boss ? 2 : 1)
      if (!r) { turn = 'w'; return end() }
      liteB = L.apply(liteB, r); api.set({ lastMove: [r.from, r.to] }); r.captured ? sfx.capture() : sfx.move(); turn = 'w'
      if (end()) return
      draw(); api.set({ lastMove: [r.from, r.to] }); msg('Твой ход.', true)
    }, 520)
  }
  acts.hint = () => {
    if (finished || turn !== 'w') return
    const m = L.hintMove(liteB, T.rule); if (!m) return
    moveHint(m); if (hints === 1) msg(`Подсказка: ходи пешкой с поля ${m.from}. Считай, чья пешка первой добежит до конца.`, true)
  }
  draw(); msg('Твой ход. Ты играешь белыми.', true)
}

// доиграть позицию против компьютера
function play() {
  const ch = chessFrom(T.pos), limit = T.moves || 99
  let n = 0
  acts.hint=()=>{
    if(finished||ch.turn()!=='w')return
    if(T.win==='develop'){
      hints++; return msg('Освободи дорогу слону ходом центральной пешки. Выведи коней и слона, затем сделай рокировку.',true)
    }
    if(T.win==='stop'){
       hints++;return msg('Иди по диагонали к нижнему краю доски, затем наперерез пешке. Если она рядом, бери её.',true)
    }
    if(T.win==='promote'){hints++;return msg('Веди пешку вперёд вместе с королём: король идёт рядом и защищает её, а чужого короля не пускай на её путь.',true)}
    const m=endMove(ch)
    if(!m){hints++;return msg('Отрежь короля, затем подведи своего. Следи за патом.',true)}
    moveHint(m)
    const why=m.san.endsWith('#')?'Это мат. Проверь все выходы короля.':m.piece==='k'?'Подведи короля на помощь.':'Ограничь короля. Если шаха нет, оставь ему хотя бы один ход.'
    msg(why+' '+(hints===1?'Посмотри на поле '+m.from+'.':moveWords(m)+'.'),true)
  }
  const startQ = ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q')
  function status() { $('#under').innerHTML = `<div class="counter">${T.win === 'mate' ? `Ходов: <b>${n}</b> из ${limit}` : `Ход ${n}`}</div>` }
  function check() {
    if(T.win==='stop'){
      const last=ch.history({verbose:true}).at(-1)
      if(last?.color==='w' && last.captured==='p') return success('Пешка поймана, партия спасена. На доске два короля, поэтому ничья. Задание выполнено!'), true
      if(last?.color==='b' && last.promotion) return fail('Пешка успела превратиться. Войди в квадрат пешки и иди к полю превращения по диагонали.'), true
    }
    const mat = c => ch.board().flat().filter(p => p && p.color === c && p.type !== 'k')
    if (ch.isCheckmate()) { if (ch.turn() === 'b') return success(), mateFx(), true; return fail('Тебе поставили мат. Попробуй ещё раз!'), true }
    if (ch.isStalemate()) return fail('Пат! Это ничья. Оставляй чёрному королю хотя бы одно поле.'), true
    if (ch.isDraw()) return fail('Ничья. Попробуй действовать решительнее.'), true
    if (T.win === 'mate' && startQ && !ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q')) return fail('Ферзь потерян! Не ставь его рядом с чёрным королём без защиты.'), true
    if (T.win === 'mate' && !mat('w').length) return fail('Фигуры потеряны. Береги их!'), true
    if (T.win === 'promote' && ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q' && !startQ)) return success(), true
    if (T.win === 'promote' && !mat('w').some(p => p.type === 'p') && !ch.board().flat().some(p => p && p.color === 'w' && p.type === 'q')) return fail('Пешку забрали. Веди её под защитой короля!'), true

    if (T.win === 'develop') {
      const bd = ch.board().flat().filter(Boolean), at = (t, sq) => bd.some(p => p.color === 'w' && p.type === t && p.square === sq)
      const minors = ['b1', 'g1'].filter(s => !at('n', s)).length + ['c1', 'f1'].filter(s => !at('b', s)).length
      const castled = ch.history({verbose:true}).some(m=>m.color==='w'&&m.san.startsWith('O-O'))
      const val = c => bd.filter(p => p.color === c).reduce((a, p) => a + ({ p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 })[p.type], 0)
      if (val('w') < val('b') - 1) return fail('Материал потерян. В дебюте не оставляй фигуры без защиты!'), true
      if (minors >= 3 && castled) return openPlan(ch), true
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
      const e = epoch, r = T.win==='stop' ? ch.moves({verbose:true}).find(m=>m.piece==='p' && (!m.promotion || m.promotion==='q')) || await engineMove(ch,0)
        : T.win==='develop' ? await openingReply(ch) : (T.win==='mate' && endMove(ch)) || await engineMove(ch,'defend')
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
  chessBoard(ch, () => {}, false)
  const handler = m => {
    if (finished) return
    const want = line[step], last = step === line.length - 1
    ch.move(m.lan)
    const ok = m.lan === want || (last && ch.isCheckmate())
    ch.undo()
    if (!ok) { wrong(T.bad || 'Не тот ход. Посмотри, что под ударом, и поищи шах, взятие или угрозу.'); return chessBoard(ch, handler) }
    moveSound(ch, ch.move(m.lan)); step++
    if (step >= line.length) { chessBoard(ch, () => {}, false); return success((T.why || 'Решено!')) }
    chessBoard(ch, () => {}, false); msg('Верно! Соперник отвечает…', true)
    later(() => { const mv = ch.move(line[step]); moveSound(ch, mv); step++; msg(`Соперник ответил: ${says(mv)}. Твой ход.`, true); chessBoard(ch, handler); arrow(mv) }, 650)
  }
  msg('Сейчас соперник сделает ход…', true)
  later(() => { const mv = ch.move(line[0]); moveSound(ch, mv); msg(`Соперник сыграл: ${says(mv)}. Твой ход!`, true); chessBoard(ch, handler); arrow(mv) }, 900)
  acts.hint = () => { const u = line[step]; if (u) moveHint({ from: u.slice(0, 2), to: u.slice(2, 4) }) }
}

// мат двумя ладьями против идеальной защиты (точная таблица из шахматного тренера)
function rooks() {
  const ch = chessFrom(T.pos)
  let n = 0, opt = 0
  msg('Загружаю таблицу…', true)
  const active=epoch
  loadTable().then(() => {
    if (active!==epoch || !$('#board')) return
    opt = dtmWhite(ch)
    const status = d => { $('#under').innerHTML = `<div class="counter">Ходов: <b>${n}</b> · до мата при лучшей игре: <b>${d}</b></div>` }
    status(opt)
    const handler = m => {
      if (finished) return
      ch.move(m.lan); moveSound(ch, m); n++
      if (ch.isCheckmate()) { chessBoard(ch, () => {}, false); mateFx(); mistakes = n <= opt ? 0 : n <= opt + 2 ? 1 : 2; return success(`Мат за ${n} ${word(n)}. Лучший путь — ${opt}.`) }
      const d = dtmBlack(ch)
      if (d === null) { chessBoard(ch, () => {}, false); return fail(ch.isStalemate() ? 'Пат! Оставляй королю хотя бы один ход.' : 'Ладья потеряна! Уводи её на другой край доски, подальше от короля.') }
      chessBoard(ch, () => {}, false); status(d)
      later(() => { const r = bestDefence(ch); moveSound(ch, ch.move(r.lan)); chessBoard(ch, handler); msg(`Чёрный король ушёл на ${r.to}.`, true) }, 450)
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
const LEVELS = [['Снежинка', 'спокойная партия: Илья часто ошибается'], ['Вьюга', 'Илья играет внимательнее, но иногда зевает'], ['Буран', 'для тех, кто уже уверенно играет']]
function finalIntro() {
  if(S.final) return diploma()
  if(S.game?.over) return S.game.midnight?afterFinal():midnightShow()
  if(S.game) return finalGame()
  talk(chapters[LAST].intro, oldGame, LAST)
}
// Та самая партия: Платон отпускает ферзя, игрок делает ответ за Илью
function oldGame() {
  const o = chapters[LAST].oldgame
  if (!o || S.oldgame) return finalLevel()
  talk(o.lead, () => storyTask(LAST, o.task, 'Тот самый финал', () => { S.oldgame = true; save(); talk(o.found, finalLevel, LAST) }), LAST)
}
function finalLevel() {
  page(`<article class="panel center"><div class="face big">${face('ilya',2)}</div><small>13 января · Главная площадь</small><h2>Финальная партия</h2><p>Ты играешь белыми. Отменить ход нельзя. Кнопки «Сначала» больше нет. Любой результат засчитывается, если партия доиграна до конца.</p>
  <p class="muted">Если понадобится перерыв, отложи партию. В этом браузере ты вернёшься к тому же ходу.</p><div class="opts">${LEVELS.map(([n, t], k) => `<button data-a="lvl${k}"><b>${n}</b><span>${t}</span></button>`).join('')}</div><div class="actions">${btn('map', 'Пока не готов')}</div></article>`)
}
function finalGame() {
  T = { orient: 'white' }; finished = false
  const g = S.game, ch = new Chess()
  for (const m of g.moves) ch.move(m)
  page(frame(`<small>Финал · соперник: Илья (${LEVELS[g.level][0]})</small><h2 id="turn"></h2><div id="feedback" aria-live="polite"></div>
  <div class="actions" id="control"></div>
<p class="muted">Запись партии</p><div class="log"></div>`), 'task')
  $('#goal')?.remove()
  const draw = () => {
    const over = ch.isGameOver(), mine = ch.turn() === 'w' && !over
    chessBoard(ch, handler, mine)
    api.set({ orientation: 'white' })
    $('.log').textContent = ch.history().map((m, k) => (k % 2 ? '' : k / 2 + 1 + '. ') + m).join(' ') || 'Первый ход за тобой.'
    $('.log').scrollTop = 1e5
    $('#turn').textContent = over ? resultText(ch) : mine ? 'Твой ход' : 'Илья думает…'
    $('#control').innerHTML = over ? (g.shake ? go('afterfinal', 'Дальше →') : go('shake', '🤝 Пожать руку Илье')) : (!g.moves.length && !g.hello ? go('hello', '🤝 Пожать руку перед партией') : '') + btn('map', 'Отложить партию')
  }
  acts.hello = () => { g.hello = true; save(); msg('Илья жмёт тебе руку: «Удачи. Пусть победит сильнейший». Так начинается честная партия.', true); draw() }
  acts.shake = () => {
    g.shake = true; save()
    const won = ch.isCheckmate() && ch.turn() === 'b', lost = ch.isCheckmate() && ch.turn() === 'w'
    msg(won ? 'Ты жмёшь Илье руку и говоришь: «Спасибо за партию». Победитель не хвастается — он благодарит соперника.' : lost ? 'Ты жмёшь Илье руку и говоришь: «Поздравляю». Проигрывать достойно — тоже сила.' : 'Вы жмёте друг другу руки. Ничья — честный итог упорной борьбы.', true)
    draw()
  }
  const handler = m => {
    ch.move(m.lan); moveSound(ch, m); g.moves.push(m.lan); save(); draw()
    if (ch.isGameOver()) return over()
    msg(ch.isCheck() ? 'Шах!' : '', true)
    botTurn()
  }
  const botTurn = () => {
    later(async () => {
      const e = epoch, r = await rivalMove(ch, g.level)
      if (e !== epoch) return
      const mv = ch.move(r.lan); moveSound(ch, mv); g.moves.push(mv.lan); save(); draw(); arrow(mv)
      if (ch.isGameOver()) return over()
      msg(ch.isCheck() ? 'Шах!' : '', !ch.isCheck())
    }, 450)
  }
  function over() {
    if (ch.isCheckmate() && ch.turn() === 'b') mateFx()
    g.over = true; g.result = ch.isCheckmate() ? (ch.turn() === 'b' ? 'win' : 'loss') : 'draw'; ch.setHeader('Result', {win:'1-0',loss:'0-1',draw:'1/2-1/2'}[g.result]); g.pgn = ch.pgn(); g.text=resultText(ch); save()
    if (g.shake) { msg('Партия доиграна. Слушай…', true); return later(midnightShow,1450) }
    msg('Партия доиграна. Сначала — главное: пожми сопернику руку.', true)
  }
  draw()
  if(ch.isGameOver()) return over()
  if (!g.over && ch.turn() === 'b') botTurn()
}
function resultText(ch) {
  if (ch.isCheckmate()) return ch.turn() === 'b' ? 'Мат! Победа за тобой' : 'Мат. Победил Илья'
  if (ch.isStalemate()) return 'Пат. Ничья'
  if (ch.isThreefoldRepetition()) return 'Троекратное повторение. Ничья'
  if (ch.isInsufficientMaterial()) return 'Мат невозможен. Ничья'
  return 'Каждая сторона сделала 50 ходов без взятий и ходов пешками. Ничья'
}
function afterFinal() {
  if(S.game.reflection) return review()
  talk([...afterGame[S.game.result],['',cards[13][1]]], review, LAST)
}
// В дебютном этюде Рок спокойно занимает центр и развивает фигуры.
function openingReply(ch) {
  const ms=ch.moves({verbose:true})
  const safe=['e7e5','b8c6','g8f6','f8c5','d7d6','e8g8','c8g4','a7a6','h7h6']
  const chosen=safe.map(x=>ms.find(m=>m.lan===x)).find(Boolean)
  return chosen||engineMove(ch,0)
}
function openPlan(ch){
  $('[data-a=hint]')?.remove()
  const starts={b1:'n',g1:'n',c1:'b',f1:'b'}
  const pending=Object.keys(starts).filter(s=>ch.get(s)?.type===starts[s]&&ch.get(s)?.color==='w')
  const ask=pending.length?'Кто из коней и слонов ещё стоит на своём стартовом поле?':'Все кони и слоны уже покинули свои места. Как теперь подключить ладьи?'
  const candidates=pending.length?[...Object.keys(starts).filter(s=>!pending.includes(s)).slice(0,2),...pending].sort():['a','b','c']
  const describe=s=>pn[starts[s]]+' с '+s
  $('#goal').textContent=ask
  msg('Король в укрытии. Посмотри на свою позицию.',true)
  const record=text=>{
    S.plan={text,fen:ch.fen(),pgn:ch.pgn()}; save()
    success(text+' Перед ходом проверь, что изменит ответ Рока.')
  }
  const offer=(labels,fn)=>{
    $('#answers').innerHTML=labels.map((v,i)=>btn('plan'+i,v)).join('')
    labels.forEach((v,i)=>acts['plan'+i]=()=>fn(i))
  }
  if(!pending.length)return offer(['Вести ладью в угол соперника любой ценой','Найти открытую линию или поддержать пешку в центре','Вернуть короля на исходное поле'],i=>i===1?record('Ладьям пригодятся открытые линии.'):wrong('Ищи для ладей линии без своих пешек или помогай им в центре.'))
  offer(candidates.map(describe),i=>{
    const sq=candidates[i]
    if(!pending.includes(sq))return wrong('Взгляни на первый ряд. Кто ещё дома?')
    api.setAutoShapes([{orig:sq,brush:'green'}])
    $('#goal').textContent=describe(sq)+'. Зачем выводить эту фигуру?'
    const plan=starts[sq]==='n'?'Подвести коня к центру, чтобы он контролировал больше полей':'Открыть слону диагональ, чтобы он поддержал свои фигуры'
    offer(['Чтобы ходить только этой фигурой',plan,'Чтобы дать сопернику забрать её бесплатно'],i=>i===1?record(describe(sq)+'. '+plan+'.'):wrong('Подумай, как эта фигура поможет остальным.'))
  })
}
function mentor(){
  T={orient:'black'}
  const ch=chessFrom('>e4 e5 Bc4 Nc6 Qh5')
  page(frame(`<small>Старое дело · Твоя очередь учить</small>
   <div class="teacher"><span class="face">${face('tema',1)}</span><b>Тёма</b></div>
   <h2>А если конём?</h2><p>«Смотри, я сейчас выведу коня и нападу на ферзя. Здорово придумал?»</p>
   <div class="signal" id="goal">Вы играете чёрными. Что ты объяснишь Тёме?</div>
   <div id="feedback" aria-live="polite"></div><div class="choices" id="answers">
   ${btn('little0','Конь не может перепрыгивать через пешки')}${btn('little1','Ферзь со слоном успеют поставить мат на f7')}${btn('little2','Всё верно. Ферзю придётся отступить')}</div>`),'task')
  chessBoard(ch,null,false)
  api.setAutoShapes([{orig:'g8',dest:'f6',brush:'blue'}])
  acts.little0=()=>msg('Конь умеет перепрыгивать. Посмотри, куда нацелены белый слон и ферзь.')
  acts.little2=()=>msg('А если ферзь сам нападёт на короля? Посмотри на поле f7.')
  acts.little1=()=>{
    $('#answers').innerHTML=''
    $('#goal').textContent='Теперь покажи Тёме свой ход. Защити f7 или перекрой дорогу ферзю.'
    msg('Сделай ход чёрными.',true)
    const solve=m=>{
      ch.move(m.lan)
      const mate=ch.moves({verbose:true}).find(x=>x.san.endsWith('#'))
      if(mate){
        ch.undo();chessBoard(ch,solve);sfx.wrong()
        api.setAutoShapes([{orig:mate.from,dest:mate.to,brush:'red'}])
        return msg('После этого хода белые дают мат. Попробуй закрыть диагональ или добавь защитника.')
      }
      chessBoard(ch,null,false);moveSound(ch,m)
      const line=m.to==='g6'?'Пешка встала между ферзём и целью.':m.to==='d5'?'Пешка перекрыла слону дорогу к f7.':'У пешки на f7 появился ещё один защитник.'
      if(!S.coached) S.virt.mentor++
      S.coached='Белые угрожали матом на f7. '+pn[m.piece]+' '+m.from+' → '+m.to+'. '+line;save()
      $('.teacher .face').innerHTML=face('tema',3)
      $('#goal').textContent=line+' Тёма кивает. «Теперь перед своим ходом посмотрю, что хочет соперник!»'
      msg('Мат предотвращён. Тёма записал твой ход.',true)
      $('#answers').innerHTML=go('train','Сыграть с Роком →')
    }
    chessBoard(ch,solve)
  }
  acts.train=()=>training()
}
const moveWords=m=>pn[m.piece]+' '+m.from+' → '+m.to+(m.promotion?' ('+pn[m.promotion]+')':'')
function training(repeat=false){
  D=10; T={orient:'white'};finished=false
  const key=repeat?'repeat':'training',g=(S[key]??={moves:[],answers:[]}),ch=new Chess()
  g.moves.forEach(m=>ch.move(m));save()
  page(frame(`<small>Тренировка · Рок играет чёрными</small>
    <h2 id="turn"></h2><div class="signal" id="goal"></div>
    <div id="feedback" aria-live="polite"></div><div class="choices" id="answers"></div>
    <div class="actions" id="tools">${btn('map','Отложить партию')}${btn('manual','Правила')}</div>
    <details><summary>Как проходит тренировка?</summary><p>Ход сделан — назад не берут. Играем до мата или ничьей. После 10 ходов тренировку можно закончить в любой момент.</p></details>
    <div class="log"></div>`),'task')
  const title=$('#turn'),goal=$('#goal'),box=$('#answers')
  function tell(t,b,v=''){
    title.textContent=t;goal.textContent=b;box.innerHTML='';msg(v,true)
    $('.log').textContent=ch.history().map((m,k)=>(k%2?'':k/2+1+'. ')+m).join(' ')
    $('.log').scrollTop=1e5
    $('.taskcard').scrollTop=0
  }
  function finish(early=false){
    if(!early&&ch.isCheckmate()&&ch.turn()==='b')mateFx()
    g.over=true;g.result=early?'Тренировка завершена':ch.isCheckmate()?(ch.turn()==='b'?'Победа над Роком':'Рок выиграл'):'Ничья'
    ch.setHeader('Result',early?'*':ch.isCheckmate()?(ch.turn()==='b'?'1-0':'0-1'):'1/2-1/2')
    g.pgn=ch.pgn();save()
    chessBoard(ch,null,false)
    tell(g.result,early?'Хорошая разминка перед финалом. Рок доволен.':'Партия доиграна. Отличная разминка перед финалом!')
    $('#tools').innerHTML=(g.shake?go('endtrain',repeat?'К ёлке':'Вернуться к Тёме →'):go('shakerok','🤝 Пожать руку Року'))+btn('trainpgn','Партия PGN')
    acts.shakerok=()=>{g.shake=true;save();msg('Рок протягивает крыло: «Спасибо за игру, напарник!» После партии соперники жмут руки — кто бы ни выиграл.',true);$('#tools').innerHTML=go('endtrain',repeat?'К ёлке':'Вернуться к Тёме →')+btn('trainpgn','Партия PGN')}
    acts.endtrain=repeat?map:finishDay
    acts.trainpgn=()=>file(g.pgn,'application/x-chess-pgn','Training.pgn')
    sfx.bells()
  }
  function draw(){
    if(ch.isGameOver())return finish()
    const n=g.moves.length
    if(n>=20&&!$('[data-a=endearly]')) $('#tools').insertAdjacentHTML('afterbegin',go('endearly','Закончить тренировку'))
    acts.endearly=()=>{epoch++;finish(true)}
    if(ch.turn()==='b'){
      chessBoard(ch,null,false)
      tell('Рок думает…','Следи за ходом соперника.')
      later(async()=>{
        const e=epoch, r=await rivalMove(ch,1)
        if(e!==epoch)return
        const m=ch.move(r.lan);moveSound(ch,m);g.moves.push(m.lan)
        g.last='Рок сыграл: '+moveWords(m)+'.'
        save();draw()
      },560)
      return
    }
    tell('Твой ход', n?'Перед ходом посмотри: что задумал Рок своим последним ходом?':'Играем партию. Ты за белых. Побеждать необязательно — главное, доиграть и пожать руку.',ch.isCheck()?'Тебе шах!':g.last)
    chessBoard(ch,mine)
  }
  function mine(m){
    ch.move(m.lan);moveSound(ch,m);g.moves.push(m.lan)
    save();draw()
  }
  draw()
}
function midnightShow(replay=false){
  const g=S.game
  page(`<article class="midnight"><div class="scene">${picture(places[13])}${picture(midnight,'bright')}${flakes}</div>
    <div class="time"><small>Квадратный город</small><h2 id="digits">23:59</h2><div class="tolls">${Array.from({length:12},()=>'<i></i>').join('')}</div>
    <h3 id="greet">Слышишь? Часы пошли…</h3></div><div class="clockFoot"><p>${esc(g.text)} · Партия доиграна</p>${go('continueclock',replay?'К диплому':'Дальше →')}</div></article>`, 'clock')
  function ring(){
    $('.app').classList.add('mid')
    $('.midnight').classList.add('strike')
    $('#digits').textContent='00:00'
    $('#greet').textContent='С Новым годом, '+S.name+'!'
    g.midnight=true; save()
    fireworks($('.midnight'),8.2)
    $$('.tolls i').forEach((el,j)=>later(()=>{
      el.classList.add('on');sfx.chime(1)
      if(j===11)$('#greet').textContent='Снег снова падает вниз!'
    },j*710))
  }
  later(ring,1400)
  acts.continueclock=()=>{g.midnight=true;save();replay?diploma():afterFinal()}
}
function review(){
  const g=S.game, game=new Chess()
  g.moves.forEach(m=>game.move(m))
  const h=game.history({verbose:true}),last=h.at(-1),mat=game.isCheckmate()
  const ref=g.reflection??={step:0,text:['','']}
  save()
  const spots=[0,Math.max(1,h.length-1)]
  const key=h.findIndex((m,i)=>i<h.length-2&&(m.captured||m.san.startsWith('O-O')||m.san.includes('+')))
  if(key>=0) spots[0]=key
  else if(h.length>6)spots[0]=2
  const i=ref.step, retry=i===2
  let replayIndex=h.length-1
  if(h[replayIndex].color!=='w')replayIndex--
  while(replayIndex>0&&new Chess(h[replayIndex].before).moves().length<2)replayIndex-=2
  const index=retry?replayIndex:spots[i], m=h[index]
  const ch=new Chess(m.before)
  T={orient:'white'}
  const q=i===0?(m.captured?(m.color==='w'?'Что изменится после твоего взятия? Может ли соперник взять в ответ?':'Кто под ударом? Как можно было защитить эту фигуру ходом раньше?'):m.san.startsWith('O-O')?'Что изменит рокировка для короля и ладьи?':'Какой план был в начале партии? Какие фигуры тебе понадобятся?')
    :mat?(last.color==='w'?'Почему после твоего хода короля уже нельзя спасти?':'На доске момент перед матом. Какую угрозу можно было заметить ходом раньше?')
    :game.isStalemate()?'Почему после последнего хода получился пат? Чем он отличается от мата?':game.isThreefoldRepetition()?'Какая позиция повторилась? Как можно было выйти из повторения?':game.isInsufficientMaterial()?'Каких фигур после этого хода не хватит для мата?':'Почему партия закончилась вничью?'
  page(frame(`<small>Разбор · ${retry?'Другой вариант':'Позиция '+(i+1)+' из 2'}</small>
   <h2>${retry?'Переиграй один ход':i?esc(g.text):'Вспомни свой план'}</h2>
   <p>Перед ходом ${m.color==='w'?'белых':'чёрных'} · ${moveWords(m)}</p>
   <div id="goal" class="signal">${retry?'Сыграй за белых другой ход. Результат и запись финала останутся прежними.':q}</div>
   <div class="actions" id="answers"></div><div id="feedback" aria-live="polite"></div>
   <textarea id="thought" aria-label="Твой ответ" maxlength="220" placeholder="${retry?'Чем полезен этот ход?':'Объясни своими словами'}">${esc(ref.text[i]||'')}</textarea>
   <p class="muted">Твои мысли сохранятся: их можно будет перечитать рядом с дипломом.</p>
   <div id="tools" class="actions">${go('remember',retry?'Узнать концовку →':'Дальше →')}${btn('map','К ёлке')}</div>`),'task')
  const box=$('#answers'),input=$('#thought')
  input.oninput=()=>{ref.text[i]=input.value;save()}
  if(!retry){
    let after=false
    const render=()=>{
      chessBoard(ch,null,false)
      if(!after)api.setAutoShapes([{orig:m.from,dest:m.to,brush:m.color==='w'?'green':'red'}])
      box.innerHTML=btn('actual',after?'Вернуть позицию':'Показать ход в партии')
    }
    acts.actual=()=>{if(after)ch.undo();else moveSound(ch,ch.move(m.lan));after=!after;render()}
    render()
  } else {
    const attempt=x=>{
      if(x.lan===m.lan){msg('Этот ход был в партии. Найди ещё один ход.');return chessBoard(ch,attempt)}
      ch.move(x.lan);chessBoard(ch,null,false);moveSound(ch,x)
      ref.other=x.lan;ref.version=moveWords(x);save()
      msg('Твой вариант — '+ref.version+'. Чем он тебе нравится?',true)
      box.innerHTML=btn('againtry','Попробовать другой ход')
    }
    acts.againtry=()=>{delete ref.other;delete ref.version;save();review()}
    if(ref.other)attempt(ch.moves({verbose:true}).find(x=>x.lan===ref.other))
    else chessBoard(ch,attempt)
  }
  acts.remember=()=>{
    if(retry&&!ref.other)return msg('Сначала сделай на доске другой ход за белых.')
    const v=input.value.trim()
    if(!v){msg('Запиши свою мысль. Хватит одной короткой фразы.');input.focus();return}
    const line=(retry?'Вместо '+moveWords(m)+' пробую '+ref.version+'.':moveWords(m)+'. '+q)+' '+v
    ref.text[i]=v
    S.notes[i]=line
    if(i===2){save();return finale()}
    ref.step++;save();review()
  }
}

function finale() {
  const e = ending(S.virt), E = endings[e]
  S.done[LAST]=true
  S.final = { ending: e, date: new Date().toLocaleDateString('ru-RU') }; save()
  const acc = Object.values(S.acc), clean = acc.length >= 2 && acc.every(a => a.strong && !a.miss), slips = acc.reduce((n, a) => n + (a.miss || 0), 0)
  const verdict = clean ? [['inspector', 'Два обвинения — и оба по уликам. Впервые никто не пострадал зря.']] : slips ? [['inspector', 'Были и ошибки: ' + slips + ' ' + (slips === 1 ? 'неверное обвинение' : 'неверных обвинения') + '. Но кто признаёт ошибки — тот и сыщик.']] : []
  talk([...E.lines,...verdict,...(S.wish?[['tema','Помнишь тот первый шар? Я сберёг твоё письмо. Давай прочитаем!'],['',S.wish]]:[]), ['rok', 'С Новым годом, напарник! Реванш завтра?']], diploma, LAST)
}
function diploma() {
  const E = endings[S.final?.ending || ending(S.virt)]
  page(`<article class="panel center win"><small>Концовка: ${E.head}</small><h2>Город снова в движении</h2><p>${name()}, время пошло! Сохрани диплом, покажи его родным и запиши свою партию на память.</p>
  ${S.wish?`<details><summary>Моё новогоднее письмо</summary><p>${esc(S.wish)}</p></details>`:''}
  ${S.notes?.filter(Boolean).length?`<details open><summary>Мои мысли о финальной партии</summary>${S.notes.filter(Boolean).map(n=>`<p>— ${esc(n)}</p>`).join('')}</details>`:''}
  <img id="cert"  alt="Диплом"><div class="path">${pathHtml()}</div>
  <div class="actions"><a class="primary" download="Diploma-64.png"  id="dl">Диплом PNG</a>${btn('report', 'Итоги квеста')}${btn('record', 'Партия PGN')}${btn('reclock','Ещё раз полночь')}${btn('practice', 'Реванш')}${btn('map', 'К ёлке')}</div></article>`, 'win')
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
  t('ТАЙНА 64 КЛЕТОК · ДЕЛО НУЛЕВОЙ МИНУТЫ', 400, 40, '#7df9e4')
  t('вручается', 480, 34, '#cfe0ff', 'Arial')
  t(S.name || 'Участник', 590, 120, '#ffcb5c', 'Arial', 'bold')
  t(`за раскрытие дела: 14 дней, ${solved()} испытаний, ${totalStars()} ★`, 670, 38, '#ffffff', 'Arial')
  t('и финальную партию, доигранную до конца', 722, 38, '#ffffff', 'Arial')
  const proven = Object.values(S.acc).filter(a => a.strong && !a.miss).length
  t(`Обвинений, доказанных уликами: ${proven} из 2`, 772, 30, '#cfe0ff', 'Arial')
  t('ЗВАНИЕ: ' + E.title.toUpperCase(), 880, 64, '#ffcb5c')
  t(S.final?.date || '', 1000, 32, '#7df9e4', 'Arial', 'bold')
  $('#cert').src = $('#dl').href = c.toDataURL()
}
// ---------- расследование ----------
// Улики дня — только пройденных дней до upto; добытые — до дня обвинения включительно
const evAll = (cur = LAST) => Object.entries(evidence).filter(([id, e]) => S.ev[id] && e.day <= cur).map(([id, e]) => ({ id, ...e })).sort((a, b) => a.day - b.day)
const chronicle = () => chapters.map((c, k) => c.clue && S.done[k] ? { day: k, title: c.clue[0], text: c.clue[1] } : null).filter(Boolean)
const evKind = () => 'найденная улика'
const dayEv = d => [chapters[d].probe?.ev].filter(k => k && evidence[k] && S.ev[k]).map(k => evidence[k])
const verdictOn = v => typeof v === 'number' ? !!S.done[v] : v.startsWith('ev:') ? !!S.ev[v.slice(3)] : !!S.acc[v.slice(4)]
const who = k => k === 'hero' ? 'Сыщик ' + name() : people[k].name
const faceOf = k => k === 'hero' ? people.hero.art : face(k)
function caseFile() {
  const sus = suspects.filter(x => S.done[x.from]).map(x => { const v = verdictOn(x.verdict)
    return `<div class="suspect ${v ? 'closed' : ''}"><span class="face">${faceOf(x.who)}</span><div><b>${who(x.who)}</b><p>${x.why}</p>${v ? `<p class="verdict">${x.end}</p>` : ''}</div></div>` }).join('')
  const ev = evAll().map(e => `<div class="clue earned"><small>${chapters[e.day].date} · ${chapters[e.day].place}</small><b>${e.title}</b><p>${e.text}</p></div>`).join('')
  const chr = chronicle().map(e => `<div class="clue"><small>${chapters[e.day].date}</small><b>${e.title}</b><p>${e.text}</p></div>`).join('')
  const n = Object.keys(evidence).length, got = Object.keys(evidence).filter(k => S.ev[k]).length
  pop(`<h2>🔎 Дело нулевой минуты</h2><p class="muted">Улик: ${got} из ${n}. Одна улика в день — за задание «Найди улику» в конце дня. Не все улики ведут к правде.</p>
  ${sus ? `<h3>Подозреваемые</h3>${sus}` : ''}${ev ? `<h3>Улики</h3>${ev}` : '<p>Пока улик нет. Начни с первого дня.</p>'}${chr ? `<details><summary>Хроника по дням</summary>${chr}</details>` : ''}`)
}
const msgRok = t => { const e = $('#rokhint'); if (e) e.textContent = t }
// Сцена обвинения: выбрать подозреваемого, затем до трёх улик.
function accuse(d, done) {
  const A = chapters[d].accuse, st = { miss: 0, weak: 0, out: [] }
  const step1 = () => {
    page(`<article class="panel accuse"><small>${chapters[d].date} · ${chapters[d].place} · Обвинение</small><h2>${A.q}</h2>
      <p class="muted">${st.miss ? 'Неверное обвинение ранит невиновного. Подумай ещё раз.' : 'Обвинение — серьёзный шаг. Посмотри «Материалы дела», прежде чем решить.'}</p>
      <div class="whos">${A.who.map(k => `<button data-a="acc_${k}" ${st.out.includes(k) ? 'disabled' : ''}><span class="face">${faceOf(k)}</span><b>${who(k)}</b></button>`).join('')}</div>
      <div class="actions">${btn('case', '🔎 Материалы дела')}</div></article>`, 'story')
    A.who.forEach(k => acts['acc_' + k] = () => k === A.answer ? step2() : (st.miss++, st.out.push(k), talk(A.wrong[k] || [['inspector', 'Не сходится.']], step1, d)))
  }
  const step2 = () => {
    const list = evAll(d), pick = new Set()
    page(`<article class="panel accuse"><small>Обвинение · ${who(A.answer)}</small><h2>Чем докажешь?</h2><p class="rokhint" id="rokhint"></p>
      <p class="muted">Выбери две или три улики. Каждая должна указывать именно на этого человека: лишняя улика разрушит обвинение.</p>
      <div class="evs">${list.map((e, i) => `<button data-a="ev${i}" class="ev"><small>${chapters[e.day].date}</small><b>${e.title}</b><span>${e.text}</span></button>`).join('')}</div>
      <div class="actions" id="evgo"></div><div class="actions">${btn('evhint', '🐦 Спросить Рока')}</div></article>`, 'story')
    acts.evhint = () => { const k = list.findIndex((e, i) => A.need.includes(e.id) && !pick.has(i)); const b = $(`[data-a=ev${k}]`); if (k < 0) return; b.classList.add('hinted'); b.scrollIntoView({ block: 'center', behavior: 'smooth' }); msgRok(`Кар! Посмотри на «${list[k].title}». Подумай, на кого она указывает.`) }
    const upd = () => { $('#evgo').innerHTML = pick.size ? go('present', `Предъявить улики · ${pick.size}`) : '' }
    list.forEach((e, i) => acts['ev' + i] = () => { const b = $(`[data-a=ev${i}]`); if (pick.has(i)) pick.delete(i); else if (pick.size < 3) pick.add(i); b.classList.toggle('on', pick.has(i)); upd() })
    acts.present = () => {
      const got = [...pick].map(i => list[i]), hits = got.filter(e => A.need.includes(e.id)).length, off = got.filter(e => !A.need.includes(e.id))
      if (hits >= A.min && !off.length) return finish(true)
      st.weak++
      const more = list.filter(e => A.need.includes(e.id)).length >= A.min
      const why = off.length ? [['inspector', `Улика «${off[0].title}» к этому обвинению не относится. Защита вцепится в неё.`]] : [['inspector', 'Одной улики мало. Нужно хотя бы две, которые сходятся.']]
      if (st.weak < 3 && more) return talk([...why, ...A.weak, ['rok', 'Кар. Убери лишнее. Только то, что указывает именно на него.']], step2, d)
      talk([...why, ['', 'Обвинение рассыпалось. Но правда уже рядом — и её больше нельзя спрятать.']], () => finish(false), d)
    }
    upd()
  }
  const finish = strong => {
    S.acc[d] = { who: A.answer, strong, miss: st.miss }
    if (strong && !st.miss) S.virt.insight = (S.virt.insight || 0) + 1
    save(); talk(A.right, done, d)
  }
  step1()
}
function pathHtml() {
  const hard = chapters.filter((c, d) => c.choice && S.choice[d] !== undefined && c.choice.a[S.choice[d]]?.[3]?.cost).length
  return (hard ? `<p class="muted">Трудных поступков: <b>${hard}</b>. Правильный выбор, даже когда он чего-то стоил.</p>` : '') + Object.entries(virtues).map(([k, v]) => `<div><b>${v.icon} ${v.name}</b><span>${'●'.repeat(S.virt[k])}${'○'.repeat(Math.max(0, 5 - S.virt[k]))}</span><i>${v.text}</i></div>`).join('')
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
    $('#turn').textContent = over ? (ch.isCheckmate()?(ch.turn()==='b'?'Мат. Белые победили':'Мат. Чёрные победили'):resultText(ch)) : bot ? 'Рок думает…' : ch.turn() === 'w' ? 'Ход белых' : 'Ход чёрных'
    $('.log').textContent = ch.history().map((m, k) => (k % 2 ? '' : k / 2 + 1 + '. ') + m).join(' ')
  }
  const handler = m => {
    ch.move(m.lan); moveSound(ch, m); draw()
    if (ch.isCheckmate()) mateFx()
    if (ch.isGameOver() || level === 'duo') return
    later(async () => { const e = epoch, r = await rivalMove(ch, level); if (e === epoch) { moveSound(ch, ch.move(r.lan)); draw() } }, 420)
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
  <p><b>Особые ходы.</b> Рокировка: король идёт на два поля к ладье, ладья перепрыгивает через него. Между ними должно быть пусто. Король и эта ладья ещё не ходили. Король не может быть под шахом, проходить через битое поле или оказаться под шахом. Превращение: пешка на последнем ряду превращается в ферзя, ладью, слона или коня. Взятие на проходе: сразу после двойного шага чужой пешки мимо твоей.</p>
  <p><b>Ничья.</b> В квесте партия завершается при пате, нехватке фигур для мата, троекратном повторении позиции или после 50 ходов каждой стороны без взятий и ходов пешками.</p>
  <p><b>Запись.</b> Кр — король, Ф — ферзь, Л — ладья, С — слон, К — конь, у пешки буквы нет. «x» — взятие, «+» — шах, «#» — мат, 0-0 — короткая рокировка, 0-0-0 — длинная.</p>
  <p><b>Перед каждым ходом</b> спроси себя: что угрожает мне? Есть ли у меня шах, взятие, угроза? Что ответит соперник?</p>`)
}
function file(data, type, n) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000) }
function reportText() {
  const lines = [`${TITLE} — итоги квеста`, `Сыщик: ${S.name}`, '', `Испытаний: ${solved()} из ${TOTAL}, звёзд: ${totalStars()} из ${TOTAL * 3}`, '']
  days.forEach((d, k) => { if (k !== LAST) lines.push(`День ${k + 1} (${chapters[k].date}, ${d.topic}): ${starsOf(k)} из ${tasksOf(k).length * 3} ★`) })
  lines.push('', 'Черты сыщика: ' + Object.entries(virtues).map(([k, v]) => `${v.name} ${S.virt[k]}`).join(', '))
  if (S.final) lines.push('Концовка: ' + endings[S.final.ending].title)
  if (S.notes.length) lines.push('', 'Мысли о финальной партии:', ...S.notes.filter(Boolean).map(n => '  — ' + n))
  if (S.game?.pgn) lines.push('', `Финальная партия (уровень ${LEVELS[S.game.level][0]}): ${S.game.text}`, S.game.pgn)
  return lines.join('\n')
}
function report() {
  const weak = weakList()
  page(`<article class="panel report"><small>${esc(S.name)} · ${S.final?.date || ''}</small><h2>Итоги квеста</h2>
  <div class="tally"><div><b>${solved()}</b><span>испытаний из ${TOTAL}</span></div><div><b>${totalStars()} ★</b><span>звёзд из ${TOTAL * 3}</span></div><div><b>${Object.values(S.acc).filter(a => a.strong && !a.miss).length} из 2</b><span>обвинений по уликам</span></div></div>
  <h3>По дням</h3><div class="rows">${days.map((d, k) => k === LAST ? '' : `<div><span><b>${k + 1}.</b> ${d.topic}</span><em>${starsOf(k)}/${tasksOf(k).length * 3} ★</em></div>`).join('')}</div>
  ${weak.length ? `<h3>Стоит повторить</h3><p class="muted">${weak.map(([k, i]) => esc(days[k].steps[i].title)).join(' · ')}</p>` : ''}
  ${S.game?.text ? `<h3>Финальная партия</h3><p>${LEVELS[S.game.level][0]} · ${S.game.text}</p>` : ''}
  <div class="actions">${btn('reportdl', 'Скачать текстом')}${go('ending', '← К диплому')}</div></article>`, 'win')
  acts.reportdl = () => file(reportText(), 'text/plain;charset=utf-8', 'Itogi.txt')
}

// ---------- действия ----------
const acts = {
  home, map, manual, practice, workshop, report, case: caseFile,
  start() { S.name = $('#name').value.trim() || 'Север'; save(); sfx.bells(); openDay(0) },
  close() {},
  audio() { S.sound = !S.sound; sound(S.sound); save(); $('[data-a=audio]').innerHTML=musicIcon(); score.enable(S.sound); sfx.tap() },
  profile() { pop(`<h3>${name()}</h3><div class="actions">${go('mapclose', '🎄 Вернуться к ёлке')}${btn('rename', 'Сменить имя')}</div><h4>Другое устройство</h4><p class="muted">Прогресс хранится в этом браузере. Чтобы играть с телефона, планшета и компьютера, перенесите его кодом.</p><div class="actions">${go('syncout', 'Перенести прогресс')}${btn('syncin', 'Загрузить прогресс')}</div><div class="actions">${btn('reset', 'Начать квест заново')}</div>`) },
  async syncout() {
    const code = await progressCode(), link = location.href.split('#')[0] + '#z64=' + code
    pop(`<h3>Перенос прогресса</h3><p class="muted">Отправьте этот код себе — например, в Telegram или на почту. На другом устройстве откройте квест → «Профиль» → «Загрузить прогресс» и вставьте код. Прогресс объединится, ничего не пропадёт.</p><textarea id="code" class="code" readonly rows="4">${code}</textarea><div class="actions">${go('copycode', 'Скопировать код')}${navigator.share ? btn('sharecode', 'Отправить') : ''}</div>`)
    acts.sharecode = () => navigator.share({ text: `Код прогресса квеста «${TITLE}»:\n${code}\n\nИли откройте ссылку: ${link}` }).catch(() => {})
  },
  async copycode() {
    const t = $('#code'), b = $('[data-a=copycode]')
    try { await navigator.clipboard.writeText(t.value) } catch { t.select(); document.execCommand?.('copy') }
    b.textContent = 'Скопировано ✓'
  },
  syncin(v = '') {
    pop(`<h3>Загрузить прогресс</h3><p class="muted">Вставьте код с другого устройства. Прогресс объединится: останутся лучшие звёзды и все пройденные дни с обоих устройств.</p><textarea id="code" class="code" rows="4" placeholder="Вставьте код">${esc(v)}</textarea><p class="muted codeerr" hidden>Код не подошёл. Скопируйте его целиком и попробуйте ещё раз.</p><div class="actions">${go('loadcode', 'Загрузить')}</div>`, 'Отмена')
  },
  async loadcode() {
    const o = await readCode($('#code').value)
    if (!o) { $('.codeerr').hidden = false; return }
    mergeProgress(o)
    const n = Object.keys(S.done).filter(k => S.done[k]).length
    $('dialog').close(); map()
    pop(`<h3>Готово!</h3><p>Прогресс загружен. Пройдено дней: ${n} из ${days.length}. Можно продолжать.</p>`, 'Продолжить')
  },
  mapclose() { $('dialog').close(); map() },
  rename() { pop(`<h3>Новое имя</h3><input id="nn" maxlength="18" value="${name()}"><div class="actions">${go('setname', 'Сохранить')}</div>`, '') },
  setname() { const v = $('#nn').value.trim(); if (v) { S.name = v; save() } $('dialog').close(); map() },
  reset() { pop('<h3>Удалить весь прогресс?</h3><p>Звёзды, выборы и партия будут удалены. Отменить нельзя.</p>' + btn('erase', 'Да, начать с нуля')) },
  erase() { S = blank(); sound(true); score.enable(true); save(); home() },
  path() { pop(`<h3>Мой путь</h3><p>Твои решения в истории складываются в характер героя. От них зависит, какой будет концовка.</p><div class="path">${pathHtml()}</div>`) },
  advance() { nextTask() },
  giveup() {
    const q = queue[qi]; if (!q) return
    if (!q.warm && !q.story && !q.single && counted(T)) { const id = tid(q.d, q.i); S.stars[id] = Math.max(S.stars[id] || 0, 1); save() }
    delete stuck[stuckKey()]; clearInterval(timerId); finished = true; nextTask()
  },
  retry() { const q = queue[qi]; task(q.d, q.i) },
  hint() {},
  replaystory() { talk(chapters[D].intro.concat(chapters[D].outro), () => dayMenu(D), D) },
  ending() { S.final ? diploma() : S.game?.over ? afterFinal() : openDay(LAST) },
  afterfinal() { midnightShow() },
  reclock() { midnightShow(true) },
  record() { file(S.game?.pgn || '', 'application/x-chess-pgn', 'Final.pgn') },

}
root.addEventListener('pointerdown',()=>score.enable(S.sound),{passive:true})
root.addEventListener('keydown',()=>score.enable(S.sound))
root.addEventListener('click', e => {
  const b = e.target.closest('button'), a = b?.dataset.a
  if (!a) return
  if ($('dialog').open && !a.startsWith('promo') && a !== 'setname' && a !== 'rename' && !['syncout', 'syncin', 'copycode', 'sharecode', 'loadcode'].includes(a)) $('dialog').close()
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
prepareEndings()
if(location.protocol !== 'file:') loadEngine()
if (S.name) map(); else home()
{
  const m = location.hash.match(/#z64=([A-Za-z0-9_-]+)/)
  if (m) { try { history.replaceState(null, '', location.href.split('#')[0]) } catch {} acts.syncin(m[1]) }
}
host.previousElementSibling && (host.previousElementSibling.hidden = true)
