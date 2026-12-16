import packed from './tb/finish.gz'
let db=null,loading
export function prepareEndings(){
  return loading??=(async()=>{
    try{
      const data=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
      db=new Uint8Array(await new Response(data).arrayBuffer())
    }catch{}
  })()
}
export function lookup(ch){
  if(!db)return 0
  let a,b,q,r=0
  for(const p of ch.board().flat()){
    if(!p)continue
    const s=p.square.charCodeAt(0)-97+8*(+p.square[1]-1)
    if(p.type==='k'){if(p.color==='w')a=s;else b=s}
    else if(p.color==='w'&&'rq'.includes(p.type)&&q==null){q=s;r=p.type==='r'?2:0}
    else return 0
  }
  if(q==null)return 0
  const flip=((b&7)>3?7:0)^((b>>3)>3?56:0)
  a^=flip;b^=flip;q^=flip
  if((b&7)<(b>>3)){
    const swap=s=>((s&7)<<3)+(s>>3)
    a=swap(a);b=swap(b);q=swap(q)
  }
  const f=b&7,tri=(f*(f+1)>>1)+(b>>3)
  return db[(tri*4+r+(ch.turn()==='b'?1:0))*4096+a*64+q]
}
export function endMove(ch){
  if(!db)return null
  const white=ch.turn()==='w'
  let target=white?Infinity:-1, best=null
  for(const m of ch.moves({verbose:true})){
    ch.move(m)
    const raw=lookup(ch)
    const score=(!raw||ch.isDraw())?Infinity:raw
    ch.undo()
    if(white?score<target:score>target){target=score;best=m}
  }
  return best
}
