import {facade} from './university-library-kit.js'
import {ausa} from './university-library-plan.js'
import {plan,cap,white,pale,navy,rib,verticals} from './university-library-shell.js'

// AUSA House at 4 Alfred Street, Building 322. The old house has a
// return verandah, a pair of rear hips and a narrow valley between
// them. Eaves and ridge heights follow the surviving building, rather
// than the neighbouring tree returns or the historic chimney pots.
const cream=0xe4dfc9,fern=0x386257,deep=0x314a42,green=0x60796b
const roof=0x555657,capIron=0xd7d6cc,wood=0x855f3e,patina=0x858b7c
const paint=0xecebe0,ink=0x154e85,brass=0xba9657
const villa=plan(ausa),levels=[43.613,47.176,50.761]

function hips(k){
  const F=facade(k,...ausa[0],...ausa[1]),P=F.point
  const a=P(-.276,50.994,-.301),b=P(F.span+.241,50.994,-.3)
  const c=P(F.span+.196,50.928,15.517),d=P(-.298,50.928,15.517)
  const e=P(6.894,50.928,15.517),p=P(3.446,53.134,3.361)
  const q=P(10.398,53.139,3.361),r=P(10.398,53.052,11.938)
  const s=P(3.446,53.052,11.938),t=P(6.894,51.17,6.813)
  for(const [l,m,n,u] of [[a,p,q,b],[b,q,r,c],[c,r,e],[r,t,e],[q,t,r],
    [q,p,t],[p,s,t],[t,s,e],[e,s,d],[d,s,p,a]])k.face(roof,l,m,n,u,27)
  if(!k.far){
    for(const [l,m] of [[a,p],[p,q],[q,b],[q,r],[r,c],[p,s],[s,d],[r,e],[s,e],[t,e],[s,t],[r,t],[t,p],[t,q]])
      k.line(l,m,.121,capIron)
    for(const [l,m] of [[a,b],[b,c],[c,d],[d,a]])k.line(l,m,.143,fern)
  }
  cap(k,villa,50.882,cream)
}

function sash(k,G,x,y,door=false){
  const low=door?y+.031:y+.638,h=y+2.768
  G.box(x-.781,x+.781,low-.112,h+.144,.049,.142,green,'paint')
  G.box(x-.716,x+.716,low-.055,h+.062,.074,.113,cream)
  G.box(x-.834,x+.834,h+.116,h+.198,.166,.281,fern)
  G.box(x-.849,x+.846,h+.203,h+.273,.179,.271,paint)
  if(door){
    G.box(x-.63,x+.63,low,h-.061,.094,.118,wood)
    for(const i of [-1,1]){
      const u=x+i*.289
      G.box(u-.239,u+.239,y+.163,y+.758,.117,.081,0x65482f)
      G.glass(u-.237,u+.237,y+.892,h-.634,.129,2,3)
      rib(k,G,u-.245,u+.245,y+1.537,y+1.594,.164,white)
    }
    G.box(x-.508,x-.439,y+.912,y+1.217,.189,.094,brass,'metal')
    G.glass(x-.586,x+.585,h-.497,h-.079,.142,2,2)
    verticals(k,G,x-.557,x+.561,h-.491,h-.067,.166,fern,4,.039)
  }else{
    G.glass(x-.63,x+.628,low,h,.086,2,7)
    rib(k,G,x-.653,x+.657,y+1.647,y+1.729,.151,fern)
    rib(k,G,x-.028,x+.028,low,h,.142,fern)
    if(k.detail){
      G.box(x-.854,x+.854,low-.163,low-.071,.245,.247,fern)
      G.box(x-.809,x+.809,low-.23,low-.158,.145,.196,paint)
    }
  }
}

// Delicate diagonal cutouts occupy the edge of the verandah. Keeping
// their silhouettes on both sides preserves the fretted shadow on the
// cream-painted lintel and avoids a flat fascia at pedestrian height.
function lace(k,F,a,r,y){
  const z=.056,fn=F.point
  F.box(a,r,y-.291,y-.213,z,.099,fern)
  F.box(a,r,y-.347,y-.298,z+.009,.077,cream)
  if(k.coarse)return
  const w=(r-a)/11
  for(let i=0;i<11;i++){
    const x=a+i*w
    k.face(paint,fn(x+.013,y-.348,z),fn(x+.036,y-.443,z),
      fn(x+w*.5,y-.513,z),fn(x+w-.018,y-.349,z))
    if(k.near)F.rail(x+.042,x+w-.045,y-.329,y-.419,z+.008,.023,green)
  }
  for(const sign of [1,-1]){
    const l=sign>0?a:r
    const point=t=>fn(l+sign*(.07+.567*(1-Math.cos(t))),y-.36-.752*(1-Math.sin(t)),z)
    const anchor=fn(l+.121*sign,y-.358,z),n=k.near?8:4
    for(let j=0;j<n;j++){
      const p=point(j/n*1.570796),q=point((j+1)/n*1.570796)
      k.face(cream,anchor,p,q)
      if(k.near)k.line(p,q,.034,fern)
    }
  }
}

function porch(k,F,n,y,h,entrance,deck){
  const w=F.span
  F.posts(.084,w-.092,y+.061,h-.142,.076,n,.141,.169,cream)
  for(let i=0;i<=n;i++){
    const a=.084+(w-.176)*i/n
    for(const [j,t,r] of [[.025,.469,.131],[.457,.519,.155],[2.347,2.447,.096],
      [2.476,2.529,.116],[2.87,2.945,.095],[3.012,3.15,.132]]){
      if(k.coarse&&j>.7)continue
      F.box(a-r,a+r,y+j,y+t,r,.084+r,j===.025?cream:fern)
    }
    if(i===n)break
    const d=.084+(w-.176)*(i+1)/n
    lace(k,F,a,d,h)
    if(deck||!entrance||i!==Math.floor(n*.5)){
      F.box(a,d,y+.993,y+1.096,.104,.176,fern)
      F.box(a,d,y+.143,y+.207,.065,.131,fern)
      verticals(k,F,a+.178,d-.179,y+.179,y+1.042,.038,cream,12,.059)
      if(k.detail)for(let j=0;j<=12;j++){
        const x=a+.178+(d-a-.357)*j/12
        F.face(x-.05,x+.05,y+.58,y+.793,.044,green)
        F.face(x-.049,x+.049,y+.832,y+.866,.044,fern)
      }
    }
  }
  F.box(0,w,y-.068,y+.044,.119,1.402,0x9a9286)
  if(k.detail)for(let i=0;i<6;i++){
    F.face(0,w,y-.042+i*.013,y-.035+i*.013,.12,fern)
  }
}

export function ausaHouse(k){
  for(const [x,z,u,v] of villa.sides){
    const G=facade(k,x,z,u,v)
    const main=x===38.746&&u===25.488,returns=main||x===25.488
    const w=G.span,d=returns?-1.264:0
    const a=G.point(0,0,d),b=G.point(w,0,d)
    const inset=facade(k,a[0],a[2],b[0],b[2])
    G.box(0,w,41.142,43.614,.053,.542,0x82786e,'plaster')
    for(let j=0;j<2;j++){
      const y=levels[j],t=levels[j+1]
      G.box(0,w,y,t,d,.217,cream)
      G.box(-.071,w+.072,y-.161,y+.037,.107,.224-d,fern)
      G.box(-.166,w+.158,t-.183,t+.047,.164,.304-d,white)
      if(k.far)continue
      const n=5
      if(k.detail)for(let p=y+.214;p<t-.214;p+=.168)inset.face(.121,w-.122,p,p+.012,.007,0xb0aa98)
      for(let i=0;i<n;i++)sash(k,inset,w*(i+.5)/n,y,main&&j===0&&i===2)
      if(returns)porch(k,G,n,y,t,main,j===1)
      if(!returns&&k.detail){
        for(let q of [.048,w-.17])G.box(q,q+.121,y+.011,t-.063,.073,.116,fern)
      }
    }
    G.box(-.188,w+.187,50.754,50.994,.297,.427,fern)
    if(!k.far)G.box(-.212,w+.201,50.791,50.918,.326,.449,paint)
    if(main){
      const c=w*.5
      G.box(c-1.534,c+1.534,43.297,43.488,.521,.613,patina)
      G.box(c-1.577,c+1.577,43.46,43.627,.237,.471,0x9f927e)
      G.box(c-1.331,c+1.331,46.723,47.464,.221,.164,ink,'metal')
      G.label('AUSA',c,47.102,.245,2.178,.589,pale,ink,'shop')
      if(!k.detail)continue
      for(const i of [1,3]){
        const x=w*(i+.5)/5
        G.box(x-1.197,x+1.196,47.36,48.139,.123,.076,navy)
        G.label(i===1?'student support':'students',x,47.768,.131,2.211,.284,pale,navy)
      }
      G.light(c,46.887,-.659,1.073,43.613)
    }
  }
  hips(k)
}
