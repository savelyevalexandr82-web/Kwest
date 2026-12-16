// Мат королём с ферзём или ладьёй. Строим точную таблицу обратным поиском без сети.
// 0 означает отсутствие доказанного выигрыша, 1 — мат следующим ходом для белых
// или уже поставленный мат для чёрных.
import { gzipSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
const K=64,N=K**3
const x=i=>i&7,y=i=>i>>3, near=(a,b)=>Math.max(Math.abs(x(a)-x(b)),Math.abs(y(a)-y(b)))<=1
const ray=[1,-1,8,-8,7,-7,9,-9]
const pad=(s,d)=>s+d>=0&&s+d<64&&near(s,s+d)
const neighbors=Array.from({length:64},(_,i)=>ray.filter(d=>pad(i,d)).map(d=>i+d))
const arr=new Uint8Array(4*N)
for(const queen of [true,false]){
 const W=arr.subarray(queen?0:2*N,queen?N:3*N),B=arr.subarray(queen?N:3*N,queen?2*N:4*N)
 const attack=new Uint8Array(N), dirs=ray.slice(0,queen?8:4)
 const white=[],black=[]
 for(let a=0;a<64;a++)for(let q=0;q<64;q++){
   if(q===a)continue
   for(const d of dirs)for(let p=q;pad(p,d)&&p+d!==a;p+=d)attack[a*4096+q*64+p+d]=1
   for(let b=0;b<64;b++){
     if(b===q||near(a,b))continue
     const z=a*4096+q*64+b
     if(!attack[z])white.push(z)
     if(near(q,b)&&!near(a,q))continue
     let can=neighbors[b].some(t=>t!==q&&!near(a,t)&&!attack[z-b+t])
     if(!can){if(attack[z])B[z]=1}
     else black.push(z)
   }
 }
 function wins(z,a,q,b){
   for(const t of neighbors[a])if(t!==q&&!near(t,b)&&B[z+(t-a)*4096])return true
   for(const d of dirs)for(let p=q;pad(p,d)&&p+d!==a&&p+d!==b;p+=d)if(B[z+(p+d-q)*64])return true
   return false
 }
 for(let n=1;n<32;n++){
   let cnt=0
   for(const z of white)if(!W[z]&&wins(z,z>>12,z>>6&63,z&63)){W[z]=n;cnt++}
   if(!cnt){console.log(queen?'KQ':'KR','maximum',n-1);break}
   for(const z of black)if(!B[z]){
     const a=z>>12,q=z>>6&63,b=z&63
     let all=true
     for(const t of neighbors[b])if(t!==q&&!near(a,t)&&!attack[z-b+t]&&!W[z-b+t]){all=false;break}
     if(all)B[z]=n+1
   }
 }
}
// Симметрии доски. Для чёрного короля достаточно десяти полей.
const compact=[]
for(let f=0;f<=3;f++)for(let r=0;r<=f;r++)for(let i=0;i<4;i++)for(let a=0;a<64;a++)for(let q=0;q<64;q++) compact.push(arr[i*N+a*4096+q*64+r*8+f])
writeFileSync(new URL('../src/tb/finish.gz',import.meta.url),gzipSync(Uint8Array.from(compact),{level:9}))
