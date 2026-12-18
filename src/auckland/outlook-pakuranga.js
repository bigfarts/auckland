// Keep Rā Hihi continuous across the skyline and street meshes.
// Use the same station pairs as the road surface and assign each pair
// its own 60 m cell. A cell can be replaced independently of its neighbours.
import {pakurangaPoint as at,pakurangaRows as rows,pakurangaSpans as spans,
  pakurangaStart as begin,pakurangaEnd as end,pakurangaMasts} from './terrain-pakuranga.js'
import {pakurangaSupports} from './terrain-pakuranga-piers.js'

const grey=0xb4b1a7,white=0xcac9be,metal=0x767a78
function section(p,s,open){
  const m=p.median,t=p.half
  const point=(v,h)=>at(p,s*v,h)
  return [point(0,0),point(t,0),point(t-.43,.01),point(t-.32,1.042),
    point(t,1.042),point(t,-.283),open?point(8.95,-1.573):point(t,-p.y-1),
    point(m,0),point(m-.23,1.042),point(0,1.042),
    point(m+.47,.066),point(m+.61,.066),point(m+7.47,.066),point(m+7.61,.066)]
}

export function pakurangaOutlook(b,i,j){
  const owns=(x,z)=>Math.floor(x/1200)===i&&Math.floor(z/1200)===j
  const line=(a,d,w,h,c)=>b.line(...a,...d,w,h,c)
  for(let k=1;k<rows.length;k++){
    const a=rows[k-1],d=rows[k],x=(a.x+d.x)*.5,z=(a.z+d.z)*.5
    if(a.u<begin-.001||d.u>end+.001||!owns(x,z))continue
    b.cell(x,z)
    const open=a.u>=spans[0]-.001&&d.u<=spans.at(-1)+.001
    for(const side of [-1,1]){
      const p=section(a,side,open),q=section(d,side,open)
      const face=(l,r,c)=>b.face('paint',c,p[l],q[l],q[r],p[r])
      // Match the exposed road material at the transition to the
      // textured street mesh. Sunlight is applied in outlook-town.
      face(0,1,0x403f3d)
      face(2,3,grey)
      face(3,4,white)
      face(4,5,grey)
      face(5,6,open?0xb5aea5:grey)
      face(7,8,grey)
      face(8,9,white)
      if(a.u>=begin+3&&d.u<=end-3){
        face(10,11,white)
        face(12,13,white)
      }
      if(!open){
        const t=Math.abs(d.u-spans[0])<.001?q:Math.abs(a.u-spans.at(-1))<.001?p:null
        if(t)b.face('paint',0x858479,t[0],t[1],t[6],[t[0][0],-1,t[0][2]])
      }
    }
    if(open)b.face('paint',0x888579,at(a,-8.95,-1.573),at(d,-8.95,-1.573),
      at(d,8.95,-1.573),at(a,8.95,-1.573))
  }
  for(const {p,x,z,offset} of pakurangaSupports){
    if(!owns(x,z))continue
    b.cell(x,z)
    line(at(p,-8.1,-2.075),at(p,8.1,-2.075),1.035,2.87,grey)
    line([x,-1,z],at(p,offset,-2.44),2.37,2.37,grey)
    for(const s of [-1,1])line(at(p,offset,-4.53),at(p,s*4.89,-2.42),1.11,2.37,grey)
  }
  for(const p of pakurangaMasts){
    if(!owns(p.x,p.z))continue
    b.cell(p.x,p.z)
    line(at(p,0,.88),at(p,0,10.63),.18,.18,metal)
    for(const s of [-1,1])line(at(p,0,10.57),at(p,s*2.897,11.076),.158,.17,metal)
  }
}
