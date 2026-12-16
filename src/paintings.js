import square from './artwork/square.webp'
import tree from './artwork/tree.webp'
import face0 from './artwork/face0.webp'
import face1 from './artwork/face1.webp'
import face2 from './artwork/face2.webp'
import face3 from './artwork/face3.webp'
import face4 from './artwork/face4.webp'
import face5 from './artwork/face5.webp'
import face6 from './artwork/face6.webp'
import face7 from './artwork/face7.webp'
import face8 from './artwork/face8.webp'
import face9 from './artwork/face9.webp'
import face10 from './artwork/face10.webp'
import face11 from './artwork/face11.webp'
import face12 from './artwork/face12.webp'
import face13 from './artwork/face13.webp'
import face14 from './artwork/face14.webp'
import face15 from './artwork/face15.webp'
// Большие картины дней лежат рядом со сборкой (dist/art) и грузятся по одной, когда нужны
const base = (document.currentScript?.src || 'https://cdn.jsdelivr.net/gh/savelyevalexandr82-web/Kwest@main/dist/kwest.js').replace(/[^/]*$/, '') + 'art/'
const big = n => base + n + '.webp'
export const places = Array.from({ length: 14 }, (_, d) => big('day' + d))
const midnight = big('midnight')
const seen = new Set()
export const prefetch = (...list) => list.forEach(u => { if (u && !seen.has(u)) { seen.add(u); new Image().src = u } })
export const faces = [face0,face1,face2,face3,face4,face5,face6,face7,face8,face9,face10,face11,face12,face13,face14,face15]
export {square,tree,midnight}
