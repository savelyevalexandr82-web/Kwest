// Сохранить/восстановить основной маршрут по названиям заданий (после вставок индексы сдвигаются).
// node tests/core-titles.mjs save > /tmp/core.json ;  node tests/core-titles.mjs apply /tmp/core.json
import { days } from '../src/days.js'
import { core } from '../src/route.js'
import fs from 'fs'
const key = s => s.t + '|' + s.title
if (process.argv[2] === 'save') console.log(JSON.stringify(core.map((c, d) => c.map(i => key(days[d].steps[i])))))
else {
  const saved = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), extra = JSON.parse(process.argv[4] || '{}')
  const rows = saved.map((keys, d) => {
    const want = new Set([...keys, ...(extra[d] || [])])
    const idx = days[d].steps.map((s, i) => want.has(key(s)) ? i : -1).filter(i => i >= 0)
    const miss = [...want].filter(k => !days[d].steps.some(s => key(s) === k)); if (miss.length) console.error('нет в дне', d + 1, miss)
    return ' [' + idx.join(',') + ']'
  })
  const p = new URL('../src/route.js', import.meta.url), src = fs.readFileSync(p, 'utf8')
  fs.writeFileSync(p, src.replace(/export const core = \[\n[\s\S]*?\n\]/, 'export const core = [\n' + rows.join(',\n') + '\n]'))
  console.log(rows.join('\n'))
}
