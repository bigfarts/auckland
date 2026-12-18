// A short, cupped blade at the end of a woody shoot. These patterns
// are cached once per habit, independently of the number of trees.
import {cross,move} from './vegetation-geometry.js'

// Sample the ends of each curve more closely, where the margin turns
// sharply. Keep the same blade and the same ripples at all distances.
const rim=[
  [.245,.733],
  [.099,.342,.642,.893],
  [.044,.124,.232,.365,.535,.698,.841,.948]
]
const coast=t=>Math.sin(Math.PI*t)**.427*(.935+.146*t)
const fig=t=>Math.sin(Math.PI*t)**.598*(1.091-.169*t)
const broad=t=>Math.sin(Math.PI*t)**.68

export function ovalBlade(g,anchor,axis,across,len,stalk,width,drift,col,compact,near,twist,kind){
  const tier=compact?0:near?2:1,rows=rim[tier]
  const shape=kind==='fig'?fig:kind==='broad'?broad:coast
  // Match contiguous surface area as perimeter chords replace curved
  // margins and the last slender section of the stalk is absorbed.
  width*=shape===coast?.946:shape===broad?.982:1
  width*=compact?shape===fig?.959:1.071:near?.952:1
  const normal=cross(across,axis)
  const phase=axis.x*4.271+axis.z*3.141+anchor.y*6.94+across.y*3.928
  const bow=.083*Math.sin(phase*2.217)
  const raised=(kind==='fig'?.18:.224)+.091*Math.cos(phase)
  const base=move(anchor,axis,stalk*len)
  function vertex(t,side){
    const point=move(base,axis,len*t).addScaledVector(drift,t*t)
      .addScaledVector(across,len*bow*4*t*(1-t))
    const tangent=move(axis,drift,2*t/len).addScaledVector(across,4*bow*(1-2*t)).normalize()
    const u=move(across,normal,twist*t)
    u.addScaledVector(tangent,-u.dot(tangent)).normalize()
    const n=cross(u,tangent)
    if(side){
      const ripple=Math.cos(phase+6.31*t+side*1.671)
      const curl=raised+.083*ripple
      const r=width*.5*shape(t)*(1+.069*Math.sin(phase*1.17)*side+.027*ripple)
      point.addScaledVector(u,r*side).addScaledVector(n,-r*curl)
      n.addScaledVector(u,1.64*side*curl).normalize()
    }
    return g.vertex(point,n,col,.5*(1+side),t,t===0?.61:.74+.26*t)
  }
  // Merge a subpixel petiole into the basal triangle. Spend the
  // walking tier's intermediate vertices on the outline, then resolve
  // the ridge and both margins when the blade fills the view.
  const start=compact?g.vertex(anchor,normal,col,.5,0,.61):vertex(0,0)
  const hub=tier===1?vertex(.49,0):null
  const faces=tier===2?2:1
  let prev=start
  for(const t of rows){
    const offset=.028*Math.sin(phase+t*4.553)*Math.sin(Math.PI*t)
    const i=vertex(t-offset,-1)
    if(tier===2)vertex(t,0)
    vertex(t+offset,1)
    if(hub){
      if(prev===start)g.i.push(start,i+1,hub,start,hub,i)
      else g.i.push(prev,hub,i,prev+1,i+1,hub)
    }else for(let k=0;k<faces;k++){
      if(prev===start)g.i.push(start,i+k+1,i+k)
      else g.quad(prev+k,i+k)
    }
    prev=i
  }
  const tip=vertex(1,0)
  if(hub)g.i.push(prev,hub,tip,prev+1,tip,hub)
  else for(let k=0;k<faces;k++)g.i.push(prev+k,prev+k+1,tip)
}
