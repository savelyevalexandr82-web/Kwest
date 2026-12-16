// «Огоньки», авторский вальс для музыкальной шкатулки. Все тембры синтезируются на устройстве.
let context, bus, timer, tick=0, next=0, scene='intro', active=false
const freq=n=>440*2**((n-69)/12)
const harmony=[[48,55,64],[43,55,62],[45,52,60],[41,53,60],[50,57,65],[43,53,62],[48,55,64],[43,55,59],
 [45,52,60],[40,52,59],[41,48,57],[48,55,64],[50,57,65],[43,53,62],[48,55,64],[48,55,64]]
const tune=[
 [76,79,84,0,83,79],[74,0,71,0,67,0],[72,76,81,0,79,76],[77,0,72,0,0,0],
 [74,77,81,84,0,81],[83,0,79,0,77,74],[76,0,72,0,79,0],[74,0,0,0,67,71],
 [72,0,76,79,81,84],[83,0,79,0,76,0],[81,0,77,0,72,69],[67,0,72,0,76,79],
 [77,81,86,0,84,81],[83,0,79,77,74,71],[72,0,76,0,79,0],[84,0,0,0,0,0]]
function note(f,t,d,v,wave='sine',attack=.008){
  const o=context.createOscillator(),g=context.createGain()
  o.type=wave; o.frequency.value=f; o.connect(g); g.connect(bus)
  g.gain.setValueAtTime(.00001,t); g.gain.linearRampToValueAtTime(v,t+attack)
  g.gain.exponentialRampToValueAtTime(.00001,t+d)
  o.start(t); o.stop(t+d+.03)
}
function play(){
  if(!active||document.hidden||context.state!=='running') return
  const now=context.currentTime
  if(next<now-.2)next=now+.04
  while(next<now+.22){
    let bar=Math.floor(tick/6)%16,j=tick%6,cycle=Math.floor(tick/96)%3
    let [bass,a,b]=harmony[bar], n=tune[bar][j],key=cycle===2?5:0
    if(!j){note(freq(bass+key-12),next,1.8,.064,'triangle',.05);note(freq(bass+key),next,1.5,.04,'sine',.09)}
    if(j===2||j===4){ for(let x of [a,b])note(freq(x+key),next,.8,.024,'triangle',.012) }
    if(n && (cycle!==1 || j%2===0)){
      let f=freq(n+key+(cycle===1?-12:0))
      note(f,next,1.64,.053); note(f*2.002,next,.9,.011);note(f*3.007,next,.27,.005)
    }
    if(j===5 && (bar%2 || cycle===1))for(let v=0;v<4;v++)note(4500+v*477,next+.013*v,.085,.0023)
    next+=.238; tick++
  }
}
function volume(){
  if(!bus)return
  const v=active&&!document.hidden ? scene==='clock'?0:scene==='task'?.12:scene==='story'?.39:.57 : 0
  bus.gain.setTargetAtTime(v,context.currentTime,.075)
}
export const score={
 scene(k){scene=k;volume()},
 enable(v){
   active=v
   if(!v){volume();return}
   try{
    if(!context){
      context=new (window.AudioContext||window.webkitAudioContext)()
      bus=context.createGain(); bus.gain.value=0; bus.connect(context.destination)
      next=context.currentTime+.06;timer=setInterval(play,85)
    }
    if(context.state!=='running')context.resume().catch(()=>{})
    volume()
   }catch{}
 }
}
document.addEventListener('visibilitychange',volume)
