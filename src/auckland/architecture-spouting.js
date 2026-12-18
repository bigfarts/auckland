import {clamp} from './world.js'

// Bent zinc profile, 135 mm outlet. Coordinates are measured outward
// from the fascia board and vertically from the roof edge. The interior
// is open at the lip and shaded at its base.
const spouting=[
  [.003,-.148,.368],[.082,-.138,.55],[.125,-.094,.827],
  [.133,-.049,.769],[.146,-.023,1.18],[.113,-.022,1.047],
  [.106,-.071,.324],[.006,-.105,.198]
]
const basic=[[.008,-.139,.416],[.122,-.102,.737],[.14,-.027,1.11],[.008,-.078,.254]]

export function gutterRun(b,e,a,d,start,end,trim,street){
  const w=Math.hypot(d.u-a.u,d.v-a.v)
  if(w<.171||Math.abs(d.outer-a.outer)>.176*w+.023)return
  const {nx,nz}=e
  const L=start&&e.left?e.left:[nx,nz]
  const R=end&&e.right?e.right:[nx,nz]
  const spot=(p,n,r,y)=>[p.u+n[0]*r,p.outer+y,p.v+n[1]*r]
  const profile=b.level===0?spouting:basic
  let l=spot(a,L,...profile[0]),r=spot(d,R,...profile[0])
  for(let k=1;k<profile.length;k++){
    const u=spot(a,L,...profile[k]),v=spot(d,R,...profile[k])
    const c=profile[k-1][2],q=profile[k][2]
    b.face('paint',trim,l,r,v,u,null,[c,c,q,q])
    l=u;r=v
  }
  if(b.level||!street||w<.942)return
  const count=clamp(Math.round(w/1.11),1,18)
  const at=(t,x,y)=>[
    a.u+(d.u-a.u)*t+nx*x,
    a.outer+(d.outer-a.outer)*t+y,
    a.v+(d.v-a.v)*t+nz*x
  ]
  // The bent support straps wrap under the channel at each rafter.
  const half=.013/w
  for(let k=0;k<count;k++){
    const t=(k+.5)/count
    const l=t-half,r=t+half
    b.face('paint',trim,at(l,.006,-.154),at(r,.006,-.154),
      at(r,.091,-.144),at(l,.091,-.144),null,[.236,.236,.433,.433])
    b.face('paint',trim,at(l,.091,-.144),at(r,.091,-.144),
      at(r,.132,-.096),at(l,.132,-.096),null,[.45,.45,.637,.637])
    b.face('paint',trim,at(l,.132,-.096),at(r,.132,-.096),
      at(r,.141,-.038),at(l,.141,-.038),null,[.59,.59,.654,.654])
  }
}
