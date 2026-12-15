// Векторная графика: портреты героев и фоны локаций.
const svg = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`
const S = 'stroke="#0b1528" stroke-width="3" stroke-linejoin="round"'

export const people = {
  rok: { name: 'Рок', color: '#9fd3ff', art: svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="#1d3557"/>
    <path d="M24 104c4-30 16-50 36-50s32 20 36 50z" fill="#24324f" ${S}/>
    <path d="M60 70l10 8-10 8-10-8z" fill="#ffcb5c" ${S}/>
    <circle cx="60" cy="78" r="3" fill="#ff5a4e"/>
    <path d="M30 56c0-22 13-36 30-36s30 14 30 36c0 10-6 16-12 18H42c-6-2-12-8-12-18z" fill="#2c3e63" ${S}/>
    <path d="M50 16l6 10M66 14l-2 12" stroke="#2c3e63" stroke-width="5" stroke-linecap="round"/>
    <circle cx="46" cy="50" r="11" fill="#c08a3e" ${S}/><circle cx="46" cy="50" r="6" fill="#7df9e4"/><circle cx="44" cy="48" r="2" fill="#fff"/>
    <circle cx="74" cy="50" r="7" fill="#0b1528"/><circle cx="76" cy="48" r="2" fill="#fff"/>
    <path d="M56 58l26 6-26 8z" fill="#ff9b3d" ${S}/>
    <path d="M30 58l-10 14 14-4" fill="#24324f" ${S}/>`) },
  tema: { name: 'Тёма', color: '#ffb2a1', art: svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="#3b2a52"/>
    <path d="M26 112c2-22 16-34 34-34s32 12 34 34z" fill="#3f8cff" ${S}/>
    <path d="M36 84h48l-6 12H42z" fill="#ff5a4e" ${S}/>
    <circle cx="60" cy="58" r="24" fill="#ffd9bf" ${S}/>
    <path d="M34 52c0-18 12-28 26-28s26 10 26 28z" fill="#ff5a4e" ${S}/>
    <path d="M33 50h54v8H33z" fill="#fff" ${S}/>
    <circle cx="60" cy="20" r="8" fill="#fff" ${S}/>
    <circle cx="51" cy="64" r="3.5" fill="#0b1528"/><circle cx="69" cy="64" r="3.5" fill="#0b1528"/>
    <path d="M53 74q7 6 14 0" fill="none" stroke="#0b1528" stroke-width="3" stroke-linecap="round"/>
    <circle cx="45" cy="71" r="4" fill="#ff9e9e" opacity=".7"/><circle cx="75" cy="71" r="4" fill="#ff9e9e" opacity=".7"/>`) },
  master: { name: 'Мастер Платон', color: '#ffe08a', art: svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="#3d2f22"/>
    <path d="M22 114c2-24 18-36 38-36s36 12 38 36z" fill="#6b3f2a" ${S}/>
    <circle cx="60" cy="54" r="24" fill="#f2c9a5" ${S}/>
    <path d="M38 62c0 26 10 38 22 38s22-12 22-38c-6 6-12 8-22 8s-16-2-22-8z" fill="#f4f4f4" ${S}/>
    <path d="M36 42c2-14 12-20 24-20s22 6 24 20c-8-4-16-6-24-6s-16 2-24 6z" fill="#e8e8e8" ${S}/>
    <circle cx="50" cy="54" r="8" fill="#bfe8ff" fill-opacity=".5" ${S}/><circle cx="70" cy="54" r="8" fill="#bfe8ff" fill-opacity=".5" ${S}/>
    <path d="M58 54h4" ${S}/>
    <circle cx="50" cy="54" r="2.5" fill="#0b1528"/><circle cx="70" cy="54" r="2.5" fill="#0b1528"/>
    <path d="M52 70q8 4 16 0" fill="none" stroke="#0b1528" stroke-width="3" stroke-linecap="round"/>
    <circle cx="84" cy="96" r="9" fill="#ffcb5c" ${S}/><path d="M84 91v5l4 2" stroke="#0b1528" stroke-width="2" fill="none"/>`) },
  metel: { name: 'Метель', color: '#bfe8ff', art: svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="#0f2b4a"/>
    <path d="M20 116c4-26 20-40 40-40s36 14 40 40z" fill="#cfe9ff" ${S}/>
    <path d="M44 76l16 22 16-22" fill="#8fc6ff" ${S}/>
    <circle cx="60" cy="56" r="23" fill="#e6f5ff" ${S}/>
    <path d="M36 40l6-22 8 14 10-18 10 18 8-14 6 22z" fill="#9fdcff" ${S}/>
    <circle cx="60" cy="30" r="4" fill="#5fe0ff"/>
    <path d="M47 56l9 2M73 56l-9 2" stroke="#0b1528" stroke-width="3" stroke-linecap="round"/>
    <circle cx="51" cy="60" r="3" fill="#2a7bd6"/><circle cx="69" cy="60" r="3" fill="#2a7bd6"/>
    <path d="M52 72h16" stroke="#0b1528" stroke-width="3" stroke-linecap="round"/>`) },
  ilya: { name: 'Илья', color: '#d8f1ff', art: svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="#24405f"/>
    <path d="M20 116c4-26 20-40 40-40s36 14 40 40z" fill="#5a7fae" ${S}/>
    <path d="M40 82h40l-4 10H44z" fill="#ffcb5c" ${S}/>
    <circle cx="60" cy="56" r="23" fill="#f6dcc5" ${S}/>
    <path d="M36 50c0-16 10-24 24-24s24 8 24 24c-6-6-14-8-24-8s-18 2-24 8z" fill="#8a6a52" ${S}/>
    <circle cx="51" cy="60" r="3" fill="#0b1528"/><circle cx="69" cy="60" r="3" fill="#0b1528"/>
    <path d="M52 71q8 5 16 0" fill="none" stroke="#0b1528" stroke-width="3" stroke-linecap="round"/>`) },
  hero: { name: 'Ты', color: '#ffcb5c', art: svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="#16324f"/>
    <path d="M20 116c2-26 18-40 40-40s38 14 40 40z" fill="#ff6a3d" ${S}/>
    <path d="M42 80l18 14 18-14" fill="#ffb347" ${S}/>
    <path d="M32 60c0-22 12-36 28-36s28 14 28 36-12 20-28 20-28 2-28-20z" fill="#2c4a7a" ${S}/>
    <rect x="36" y="48" width="48" height="20" rx="9" fill="#fff3d1" ${S}/>
    <rect x="41" y="52" width="38" height="12" rx="6" fill="#5fe9d6"/>
    <path d="M46 62l6-8M60 62l6-8" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`) },
  radio: { name: 'Голос в рации', color: '#7df9e4', art: svg('0 0 120 120', `
    <circle cx="60" cy="60" r="56" fill="#13283f"/>
    <rect x="40" y="34" width="40" height="66" rx="8" fill="#2c3e63" ${S}/>
    <path d="M68 34V14" stroke="#0b1528" stroke-width="6" stroke-linecap="round"/>
    <rect x="47" y="44" width="26" height="18" rx="3" fill="#7df9e4"/>
    <circle cx="60" cy="80" r="9" fill="#1a2c49" ${S}/>
    <path d="M86 46q8 10 0 20M92 40q14 16 0 32" fill="none" stroke="#7df9e4" stroke-width="3" stroke-linecap="round"/>`) }
}

// --- Фоны локаций ---
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647
function skyline(r, y, h, color, lit) {
  let x = 0, out = ''
  while (x < 1200) {
    const w = 40 + r() * 70, hh = h * (0.4 + r() * 0.8)
    out += `<rect x="${x.toFixed(0)}" y="${(y - hh).toFixed(0)}" width="${w.toFixed(0)}" height="${(hh + 60).toFixed(0)}" fill="${color}"/>`
    if (lit) for (let wy = y - hh + 14; wy < y - 10; wy += 22) for (let wx = x + 9; wx < x + w - 12; wx += 18)
      if (r() < 0.45) out += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="8" height="11" fill="#ffd27a" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`
    x += w + 4
  }
  return out
}
const tree = (x, y, s, c = '#163a4a') => `<path d="M${x} ${y - 70 * s}l${30 * s} ${45 * s}h${-14 * s}l${24 * s} ${30 * s}H${x - 24 * s}l${24 * s}-${30 * s}h${-14 * s}z" fill="${c}"/>`

const landmarks = [
  // 0 Квадратный город — часы на площади
  `<rect x="760" y="150" width="90" height="250" fill="#1b2c4a"/><path d="M750 150l55-60 55 60z" fill="#25406a"/><circle cx="805" cy="210" r="32" fill="#fff3d1" stroke="#0b1528" stroke-width="5"/><path d="M805 210v-22M805 210l14 6" stroke="#0b1528" stroke-width="5" stroke-linecap="round"/>`,
  // 1 Канатная дорога
  `<path d="M0 120L1200 300" stroke="#cfe0ff" stroke-width="4"/><path d="M640 215v40" stroke="#cfe0ff" stroke-width="4"/><rect x="600" y="255" width="80" height="62" rx="10" fill="#ff5a4e" stroke="#0b1528" stroke-width="4"/><rect x="612" y="266" width="24" height="22" rx="4" fill="#bfe8ff"/><rect x="644" y="266" width="24" height="22" rx="4" fill="#bfe8ff"/><text x="640" y="309" fill="#fff" font-size="14" text-anchor="middle" font-family="Arial" font-weight="bold">8</text>`,
  // 2 Ярмарка — шатры и карусель
  `<path d="M640 300l70-80 70 80z" fill="#ff5a4e"/><path d="M675 300l35-80 35 80z" fill="#fff3d1"/><rect x="650" y="300" width="120" height="100" fill="#7d2b3a"/><path d="M880 300l50-60 50 60z" fill="#3f8cff"/><rect x="890" y="300" width="80" height="100" fill="#22406e"/><path d="M600 220q110-50 420 0" stroke="#ffcb5c" stroke-width="3" fill="none" stroke-dasharray="2 18" stroke-linecap="round"/>`,
  // 3 Порт — ледокол
  `<path d="M560 360h300l-40 50H600z" fill="#ff5a4e" stroke="#0b1528" stroke-width="4"/><rect x="640" y="300" width="120" height="60" fill="#fff3d1" stroke="#0b1528" stroke-width="4"/><rect x="690" y="250" width="26" height="50" fill="#1b2c4a"/><path d="M0 400h1200v100H0z" fill="#9fd8ff" opacity=".55"/>`,
  // 4 Часовая башня
  `<rect x="740" y="80" width="120" height="330" fill="#1b2c4a"/><path d="M725 80l75-70 75 70z" fill="#2f4c7a"/><circle cx="800" cy="160" r="45" fill="#fff3d1" stroke="#0b1528" stroke-width="6"/><path d="M800 160v-30M800 160l-18 10" stroke="#0b1528" stroke-width="6" stroke-linecap="round"/>`,
  // 5 Обсерватория
  `<path d="M700 300a110 110 0 0 1 220 0z" fill="#cfe0ff"/><rect x="780" y="200" width="30" height="100" fill="#22406e" transform="rotate(30 795 250)"/><rect x="690" y="300" width="240" height="110" fill="#22406e"/>`,
  // 6 Вокзал — поезд
  `<rect x="520" y="300" width="560" height="100" fill="#22406e"/><path d="M500 300l300-80 300 80z" fill="#2f4c7a"/><rect x="560" y="340" width="160" height="50" rx="10" fill="#ffcb5c" stroke="#0b1528" stroke-width="4"/><circle cx="590" cy="395" r="10" fill="#0b1528"/><circle cx="690" cy="395" r="10" fill="#0b1528"/>`,
  // 7 Каток
  `<ellipse cx="760" cy="400" rx="380" ry="60" fill="#bfe8ff" opacity=".7"/><path d="M560 360q20-30 40 0M900 370q20-30 40 0" stroke="#fff" stroke-width="4" fill="none"/>`,
  // 8 Библиотека
  `<rect x="620" y="230" width="360" height="180" fill="#3a2a43"/><path d="M600 230l200-80 200 80z" fill="#4b3756"/>${[650, 720, 790, 860, 930].map(x => `<rect x="${x}" y="260" width="22" height="150" fill="#c9a676"/>`).join('')}`,
  // 9 Мост
  `<path d="M300 360q400-160 800 0" stroke="#cfe0ff" stroke-width="10" fill="none"/><rect x="300" y="360" width="800" height="18" fill="#cfe0ff"/>${[400, 500, 600, 700, 800, 900, 1000].map(x => `<path d="M${x} 360V${360 - Math.sin((x - 300) / 800 * Math.PI) * 110}" stroke="#cfe0ff" stroke-width="3"/>`).join('')}`,
  // 10 Лабиринт — ледяные стены
  `${[0, 1, 2, 3, 4].map(i => `<path d="M${560 + i * 110} 410V${250 + (i % 2) * 40}l30-30 30 30v160z" fill="#9fdcff" opacity=".85"/>`).join('')}`,
  // 11 Маяк
  `<path d="M780 410l20-240h40l20 240z" fill="#fff3d1"/><path d="M786 340h68M792 270h56" stroke="#ff5a4e" stroke-width="18"/><path d="M800 170h40v-30h-40z" fill="#ffcb5c"/><path d="M820 155L1200 60v190z" fill="#ffe08a" opacity=".18"/>`,
  // 12 Ледяной дворец
  `${[640, 720, 800, 880, 960].map((x, i) => `<path d="M${x} 410V${220 - (i === 2 ? 80 : i % 2 ? 20 : 0)}l35-50 35 50v${190 + (i === 2 ? 80 : i % 2 ? 20 : 0)}z" fill="#bfe8ff" opacity=".9"/>`).join('')}`,
  // 13 Главная площадь — большая ёлка
  `${tree(820, 410, 4.2, '#1f6b4f')}<circle cx="820" cy="110" r="14" fill="#ffcb5c"/>${[[790, 220, '#ff5a4e'], [850, 260, '#7df9e4'], [770, 320, '#ffcb5c'], [880, 340, '#ff5a4e'], [820, 300, '#3f8cff'], [800, 380, '#7df9e4'], [860, 395, '#ffcb5c']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}" class="blink"/>`).join('')}`
]

const palettes = [
  ['#0e1d3a', '#2c4f86'], ['#101b3f', '#3a5aa0'], ['#1b1236', '#5a2f6e'], ['#0b2033', '#1f5b7a'],
  ['#120f2a', '#2f3e7a'], ['#060b22', '#1a2b66'], ['#14192e', '#3d4a6e'], ['#0c1f35', '#3b77a0'],
  ['#1a1325', '#4a3150'], ['#0a1a2e', '#2b5d86'], ['#06182b', '#1e6a8a'], ['#0a1022', '#264070'],
  ['#0d1f3a', '#5a8ec0'], ['#0e1530', '#5b3a8a']
]

export function scene(day, mood = '') {
  const r = rnd(day * 97 + 13), [top, low] = palettes[day % palettes.length]
  let stars = ''
  for (let i = 0; i < 60; i++) stars += `<circle cx="${(r() * 1200).toFixed(0)}" cy="${(r() * 260).toFixed(0)}" r="${(r() * 1.8 + 0.4).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`
  const frozen = mood === 'frozen' ? '<rect width="1200" height="500" fill="#bfe8ff" opacity=".18"/>' : ''
  return svg('0 0 1200 500" preserveAspectRatio="xMidYMid slice', `<defs><linearGradient id="g${day}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
  <rect width="1200" height="500" fill="url(#g${day})"/>${stars}
  <path d="M0 130Q300 40 600 120T1200 90" stroke="#5fffd0" stroke-width="40" fill="none" opacity=".12"/>
  <circle cx="${(150 + r() * 300).toFixed(0)}" cy="90" r="38" fill="#fff3d1" opacity=".9"/>
  <path d="M0 330L180 200 330 320 520 170 700 330 900 210 1200 330V500H0z" fill="#22355c" opacity=".7"/>
  ${skyline(r, 420, 160, '#13213d', true)}
  ${landmarks[day] || ''}
  ${tree(80, 470, 1.3)}${tree(1120, 470, 1.6)}${tree(190, 480, 1)}
  <path d="M0 450Q300 420 600 450T1200 440V500H0z" fill="#eaf6ff"/>${frozen}`)
}

// Ёлочная игрушка для карты
export function ornament(i, state) {
  const colors = ['#ff5a4e', '#ffcb5c', '#7df9e4', '#3f8cff', '#ff8ad8', '#9dff7a', '#ffb347']
  const c = state === 'locked' ? '#3a4a66' : colors[i % colors.length]
  return svg('0 0 60 70', `<rect x="24" y="2" width="12" height="9" rx="2" fill="#c9a676"/><circle cx="30" cy="40" r="26" fill="${c}" stroke="#0b1528" stroke-width="3"/>
   <path d="M8 36q22 10 44 0" stroke="#fff" stroke-width="3" fill="none" opacity="${state === 'locked' ? 0.15 : 0.55}"/><circle cx="21" cy="30" r="5" fill="#fff" opacity=".5"/>`)
}

export const gift = svg('0 0 100 100', `<g transform="translate(50 54)"><rect x="-30" y="-22" width="60" height="44" rx="5" fill="#ff5a4e" stroke="#0b1528" stroke-width="5"/><rect x="-6" y="-22" width="12" height="44" fill="#ffcb5c"/><rect x="-34" y="-32" width="68" height="14" rx="4" fill="#ff7a6e" stroke="#0b1528" stroke-width="5"/><path d="M0-32c-14-16-26-4-14 0M0-32c14-16 26-4 14 0" stroke="#ffcb5c" stroke-width="6" fill="none"/></g>`)
export const star = svg('0 0 24 24', '<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.5 5.7 21l1.5-7L2 9.3l7-.8z" fill="currentColor"/>')
