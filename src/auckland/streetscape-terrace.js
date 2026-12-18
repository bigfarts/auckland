// Cornwall Park Cafe. The area between the two park paths is an oxide
// aggregate terrace with a rough basalt edge and galvanised slot drain.
// Reference: https://www.aconz.co.nz/cornwall-park-cafe
import placements from './streetscape-shop-data.js'
import {noise} from './world.js'

const [cx,cz,nx,nz,ring]=placements.get(3985002)?.[0]||[]
const edge=[]
// The inside edge of the measured path faces the central lawn.
if(ring)for(let j=7;j<=43;j+=2)edge.push([ring[j]*.01,ring[j+1]*.01])

export function oxideFinish(g){
  g.save()
  g.clip()
  g.transform(nz,-nx,nx,nz,cx,cz)
  g.beginPath()
  for(let i=-8;i<=8;i++){
    const u=i*2.932-.333
    g.moveTo(u,-19.46);g.lineTo(u,16.1)
  }
  for(const v of [-16.27,-12.118,-8.515,-4.382,-.292,8.78]){
    g.moveTo(-24,v);g.lineTo(23,v)
  }
  for(const [style,w] of [['#0ee81c',.032],['#25e81c',.008]]){
    g.strokeStyle=style
    g.lineWidth=w
    g.stroke()
  }
  // Traces of soil gather where the grass meets the edging stones.
  g.beginPath()
  for(const [u,v] of edge)g.lineTo(u,v)
  for(const [style,w] of [['#04e81c',.448],['#0ae81c',.297],['#1ee81c',.21]]){
    g.strokeStyle=style
    g.lineWidth=w
    g.stroke()
  }
  g.restore()
}

const stone=[0x685f52,0x756651,0x5e554c,0x4a4644,0x52514e,0x4d463c,0x6d6356]
function border(b,point){
  for(let j=1;j<edge.length;j++){
    const [x,z]=edge[j-1],[u,v]=edge[j]
    const len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len
    const n=Math.max(1,Math.round(len/.383))
    let left=0
    for(let i=0;i<n;i++){
      const right=len*(i+1)/n+(i+1===n?0:(noise(j,i,164)-.5)*.103)
      const at=(t,d,h)=>point(x+tx*t+tz*d,z+tz*t-tx*d,h)
      const [a,,c]=at((left+right)*.5,0,.132)
      if(!b.covers(a,c)){left=right;continue}
      const tint=stone[Math.floor(noise(j,i,727)*stone.length)]
      const w=.067+.011*noise(j,i,521)
      const high=.058+.032*noise(i,j,892)
      const s=noise(i,j,692),t=noise(j,i,721)
      const texture=[s,t,s+.324,t,s+.324,t+.143,s,t+.143]
      const l=left+.003,r=right-.004
      const top=[at(l,-w,high),at(r,-w,high+.006),at(r-.005,w-.007,high-.005),at(l+.002,w,high+.006)]
      const foot=[at(l-.004,-w-.009,-.043),at(r+.004,-w-.009,-.043),
        at(r+.004,w+.009,-.043),at(l-.004,w+.009,-.043)]
      b.face('rock',tint,...top,texture,[.74,.88,.985,.952])
      for(let k=0;k<4;k++){
        const h=(k+1)%4
        b.face('rock',tint,foot[k],foot[h],top[h],top[k],texture,[.27,.27,.79,.86])
      }
      left=right
    }
  }
}

export function terraceDetails(b,height){
  if(!edge.length||Math.abs(b.cx-cx)>b.size*.5+26||Math.abs(b.cz-cz)>b.size*.5+26)return
  function point(u,v,lift){
    const x=cx+nz*u+nx*v,z=cz-nx*u+nz*v
    return [x,height(x,z)+.132+lift,z]
  }
  border(b,point)
  const length=30.897
  const at=(t,d,h)=>{
    const u=t-14.869
    return point(u,2.083+.00432*u*u-d,h)
  }
  const count=66
  for(let i=0;i<count;i++){
    const l=i*length/count,r=(i+1)*length/count
    const [a,,c]=at((l+r)*.5,0,0)
    if(!b.covers(a,c))continue
    const strip=(left,right,low,high,y,tint,material='metal')=>{
      b.face(material,tint,at(left,low,y),at(right,low,y),
        at(right,high,y),at(left,high,y))
    }
    strip(l,r,-.071,.071,.006,0x252722,'paint')
    for(const u of [-.062,0,.062])strip(l,r,u-.007,u+.007,.013,0x90918b)
    // Leave the paired dark slots open between the centre spine and
    // the edge rails. Section joins run at right angles to the wall.
    if(b.quality)for(let j=0;j<11;j++){
      const t=l+(r-l)*j/11
      strip(t,t+(j?.022:.028),-.057,.057,.011,0x71716b)
    }
  }
}
