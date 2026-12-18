// Standalone geometry and atlas test for physical shelving. Work in
// room-relative metres, with the front window at z=0 and arrival in
// the middle. A fixture can hide another display, never the entry.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {merchandise} from '../src/auckland/architecture-showroom-goods.js'

const summary={}
for(const kind of ['grocery','market','pharmacy','hardware']){
  const types=new Set(),titles=new Set(),count=[0,0,0],bytes=[0,0,0]
  let rooms=0
  for(const d of [4.32,6.72,9.58])for(const w of [4.937,8.512,16.33]){
    for(let j=0;j<3;j++){
      const seed=(((j+1)*5600361+w*1e9)>>>0)
      const l=-w*.5,r=-l,gap=1.127
      for(let tier=0;tier<3;tier++){
        const b=new District(null,0,0,60,tier===2?1:0,tier?1:0)
        merchandise(b,{l,r,d,h:2.684,kind,seed},[[l+.139,-gap],[gap,r-.139]])
        const room=b.finish().parts.find(q=>q.id==='archAisle')
        for(const buf of [room.n,room.p,room.u,room.c,room.i]){
          assert(buf.every(Number.isFinite))
          bytes[tier]+=buf.byteLength
        }
        count[tier]+=room.i.length/3
        const {p,u}=room
        for(let k=0;k<p.length;k+=3){
          const x=p[k],y=p[k+1],z=p[k+2]
          assert(z<-.52&&z>=-d-.221&&y<=2.68&&y>=0,kind+' outside display room '+[x,y,z])
          if(z>-2.02)assert(Math.abs(x)>.864,kind+' in entry '+[x,y,z])
          const a=-u[2*k/3],v=u[2*k/3+1],finish=Math.floor(a/128)
          if(finish<8||finish>=40)continue
          const tile=finish-8
          assert(a-128*finish>=0&&a-128*finish<=1&&v>=0&&v<=1)
          if(y>2.3&&[1,7,20].includes(tile)){
            const centre=Math.round((a-128*finish)*512)
            const section=(centre-3)/(tile===20?102:104)
            if(Number.isInteger(section))titles.add(section)
          }
          types.add(tile)
        }
      }
      rooms++
    }
  }
  const mean=v=>Math.round(v/rooms)
  summary[kind]={rooms,cells:[...types],tris:count.map(mean),bytes:bytes.map(mean)}
  assert(count[2]<count[0]&&count[0]<count[1])
  if(kind!=='market')assert(titles.size>=3,`${kind} aisle titles must vary`)
}
console.log(summary)
