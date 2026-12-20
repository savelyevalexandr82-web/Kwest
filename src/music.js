// «Огоньки», авторский вальс для музыкальной шкатулки, и народные новогодние мелодии (общественное достояние).
// Все тембры синтезируются на устройстве. Главы звучат по-разному: score.track(номер главы).
let context, bus, timer, tick=0, next=0, scene='intro', active=false, cur=-1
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
// Мелодия: [нота MIDI или 0 — пауза, длительность в восьмых]. bar — восьмых в такте, chords — бас по тактам.
const C=48,D=50,E=52,F=53,G=43,A=45,Bb=46
const songs=[
 { step:.2, bar:8, chords:[C,C,C,C,F,C,G,G,C,C,C,C,F,C,G,C], // Jingle Bells
   mel:[[76,2],[76,2],[76,4],[76,2],[76,2],[76,4],[76,2],[79,2],[72,3],[74,1],[76,8],[77,2],[77,2],[77,3],[77,1],[77,2],[76,2],[76,2],[76,1],[76,1],[76,2],[74,2],[74,2],[76,2],[74,4],[79,4],
        [76,2],[76,2],[76,4],[76,2],[76,2],[76,4],[76,2],[79,2],[72,3],[74,1],[76,8],[77,2],[77,2],[77,3],[77,1],[77,2],[76,2],[76,2],[76,1],[76,1],[79,2],[79,2],[77,2],[74,2],[72,8]] },
 { step:.24, bar:6, chords:[C,C,F,D,G,E,A,F,C], // We Wish You a Merry Christmas
   mel:[[0,4],[67,2],[72,2],[72,1],[74,1],[72,1],[71,1],[69,2],[69,2],[69,2],[74,2],[74,1],[76,1],[74,1],[72,1],[71,2],[67,2],[67,2],[76,2],[76,1],[77,1],[76,1],[74,1],[72,2],[69,2],[67,1],[67,1],[69,2],[74,2],[71,2],[72,6]] },
 { step:.22, bar:8, chords:[C,C,G,C,C,C,G,C], // Deck the Halls
   mel:[[79,3],[77,1],[76,2],[74,2],[72,2],[74,2],[76,2],[72,2],[74,1],[76,1],[77,1],[74,1],[76,3],[74,1],[72,2],[71,2],[72,4],
        [79,3],[77,1],[76,2],[74,2],[72,2],[74,2],[76,2],[72,2],[74,1],[76,1],[77,1],[74,1],[76,3],[74,1],[72,2],[71,2],[72,4]] },
 { step:.2, bar:6, minor:true, chords:[G,G,G,G,Bb,Bb,F,G], // Щедрик
   mel:[[70,2],[69,1],[70,1],[67,2],[70,2],[69,1],[70,1],[67,2],[70,2],[69,1],[70,1],[67,2],[70,2],[69,1],[70,1],[67,2],
        [74,2],[72,1],[74,1],[70,2],[74,2],[72,1],[74,1],[70,2],[72,2],[70,1],[72,1],[69,2],[70,2],[69,1],[70,1],[67,2]] }
].map(x=>{const at=[];let k=0;for(const [n,d] of x.mel){at[k]=[n,d];k+=d}return {...x,at,len:k}})
function playSong(t,now){
  while(next<now+.22){
    const k=tick%t.len, bar=Math.floor(k/t.bar), j=k%t.bar, root=t.chords[bar%t.chords.length], m=t.at[k]
    if(!j){note(freq(root-12),next,t.step*t.bar*.9,.06,'triangle',.05)}
    if(j===Math.floor(t.bar/2)||(t.bar===6&&j===4)){const third=t.minor?3:4;for(const x of [root+third,root+7])note(freq(x+12),next,.6,.02,'triangle',.012)}
    if(m&&m[0]){const f=freq(m[0]);note(f,next,Math.max(.35,t.step*m[1]*1.1),.05);note(f*2.002,next,.5,.01)}
    if(j===t.bar-1&&bar%2)for(let v=0;v<3;v++)note(4600+v*480,next+.013*v,.08,.002)
    next+=t.step; tick++
  }
}
function play(){
  if(!active||document.hidden||context.state!=='running') return
  const now=context.currentTime
  if(next<now-.2)next=now+.04
  if(cur>=0)return playSong(songs[cur],now)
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
 // n<0 — вальс «Огоньки» (карта, начало), иначе мелодия главы
 track(n){const t=n<0?-1:n%songs.length;if(t!==cur){cur=t;tick=0}},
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
