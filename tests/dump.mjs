import { Chess } from 'chess.js'
import { days, position } from '../src/days.js'
const out=[]
days.forEach((d,di)=>d.steps.forEach((t,i)=>{
  if(!['move','line'].includes(t.t)||!t.pos) return
  if(t.t==='move'&&t.sol==='mate') return
  if(t.t==='line'&&t.mate) return
  const ch=position(Chess,t.pos)
  out.push({id:`${di+1}.${i+1} ${t.title}`,fen:ch.fen(),sol:t.t==='move'?t.sol.split(' '):[t.line.split(' ')[0]],alt:t.alt||null,t:t.t})
}))
console.log(JSON.stringify(out))
