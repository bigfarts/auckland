// The surveyed dimensions are the roof outline and plane. The shallow
// channels, supports and trims are approximate, as on the other carports.
import {groundAt} from './streetscape-height.js'

export function bayRoof(b,{ring,top,base,tint}){
  const far=b.level===3,detail=b.level<2
  const frame=0x777d7b,shadow=0x555955
  const length=([x,z],[u,v])=>Math.hypot(x-u,z-v)
  const mix=([x,z],[u,v],t)=>[x+t*(u-x),z+t*(v-z)]
  const point=([x,z],d=0)=>[x,top(x,z)-d,z]
  const along=length(ring[0],ring[1])>=length(ring[1],ring[2])?0:1
  const [x,z]=ring[along],[u,v]=ring[along+1]
  const span=Math.hypot(u-x,v-z),c=(u-x)/span,s=(v-z)/span
  const uv=ring.flatMap(([a,d])=>[((d-z)*c-(a-x)*s)/.615,((a-x)*c+(d-z)*s)/.615])
  if(far)b.mode=19
  b.face('archIron',tint,...ring.map(p=>point(p)),uv)
  if(far)b.mode=18
  if(detail)b.face('paint',0xa6aba6,...ring.map(p=>point(p,.022)).reverse())
  const inset=ring.map((a,j)=>{
    let [x,z]=a
    for(const k of [(j+3)%4,(j+1)%4]){
      const [u,v]=ring[k],t=.139/length(a,ring[k])
      x+=(u-a[0])*t
      z+=(v-a[1])*t
    }
    return [x,z]
  })
  for(let j=0;j<4;j++){
    const k=(j+1)%4,a=ring[j],d=ring[k],p=inset[j]
    const [x,z]=p,h=top(x,z),foot=far?base-.86:groundAt(b,x,z)-.21
    b.line(...point(a,.054),...point(d,.054),.113,.052,frame,'metal')
    b.line(x,foot,z,x,h-.047,z,.092,.092,frame,'metal')
    if(!detail)continue
    b.hit(x,z,.092,.092,Math.atan2(-s,c))
    b.line(...point(p,.08),...point(inset[k],.08),.122,.087,shadow,'metal')
    if(!b.level){
      b.line(...point(a,.006),...point(d,.006),.019,.072,0xa7aca9,'metal')
      b.line(...point(a,.11),...point(d,.11),.015,.061,shadow,'metal')
      b.line(x,foot,z,x,foot+.443,z,.126,.126,0x696e69,'metal')
    }
  }
  if(!detail)return
  const n=Math.ceil((span-.278)/1.134)
  for(let k=1;k<n;k++){
    const at=j=>inset[(along+j)%4]
    const a=mix(at(0),at(1),k/n),d=mix(at(3),at(2),k/n)
    b.line(...point(a,.057),...point(d,.057),.068,.053,frame,'metal')
  }
}
