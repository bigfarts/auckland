import {shade} from '../mesh.js'
import {mix,noise} from './world-math.js'

// Only explicit types or a positively identified pasture run use these
// frames. A route has already been split at gates, paths and driveways.
const rails={
  stock:[.151,.324,.533,.739,.929],
  barbed_wire:[.173,.356,.546,.746,.936],
  electric:[.482,.925],
  post_and_rail:[.208,.553,.898],
  split_rail:[.379,.865],
  knee_rail:[.875]
}

export function stockSpan(b,e,a,c,kind,h,col,key,join){
  const levels=rails[kind]
  const electric=kind==='electric',split=kind==='split_rail'
  const wire=kind==='stock'||electric||kind==='barbed_wire'
  const count=Math.max(1,Math.round((c-a)/(wire?3.58:2.327)))
  const heavy=kind==='knee_rail'?.114:.109
  let x=a,y=e.ground(a)
  for(let j=0;j<=count;j++){
    const u=mix(a,c,j/count),v=j?e.ground(u):y
    const end=!j||j===count
    const r=wire?(end?.073:.054):.068
    const timber=shade(col,.81+.206*noise(u,h,key))
    if(!join||j){
      if(b.level===2){
        // Narrow posts can persist at altitude. Avoid even a partial
        // opaque wall between them on open grazing land.
        b.face('far',timber,[u-r,v-.17,0],[u+r,v-.17,0],[u+r,v+h,0],[u-r,v+h,0])
      }else if(!b.level&&(wire||split)){
        b.pipe([u,v-.215,0],[u,v+h,0],r*1.085,timber,'paint',r,7)
      }else b.box(u,v+(h-.208)/2,0,r*2,h+.208,r*2,timber,'paint',.57)
      if(!b.level&&electric)for(const t of levels){
        const m=v+t*h
        b.pipe([u,m,r*.62],[u,m,.116],.023,0x4b4b42,'paint',.028,5)
      }
    }
    if(j)for(let i=0;i<levels.length;i++){
      if(b.level===2&&wire&&i!==levels.length-1)continue
      const t=levels[i],left=y+t*h,right=v+t*h
      const p=electric?.108:wire?.051:split?0:.071
      const tone=wire?0x6a706b:col
      if(b.level){
        const d=wire?(b.level===2?.012:.006):heavy*.5
        b.face('far',tone,[x,left-d,p],[u,right-d,p],[u,right+d,p],[x,left+d,p])
      }else if(wire||split){
        // A thin taut conductor follows the two post heights instead
        // of resting on the terrain between them.
        const radius=wire?.0043:.057
        b.pipe([x,left,p],[u,right,p],radius,tone,wire?'metal':'paint',
          radius,wire?3:5,false)
      }else b.beam(x,left,u,right,p,heavy,.045,tone,'paint')
    }
    x=u;y=v
  }
  if(b.level<2)b.hit((a+c)*.5,0,c-a,.119)
}

// Vertical corrugated sheet, a clear guard or a retaining wall made of
// horizontal sleepers. Use just the materials already in street batches.
export function mappedPanel(b,a,c,y,v,kind,col,h,ground){
  if(kind==='glass'){
    b.face('balustrade',0xadc4c3,[a,y+.057,0],[c,v+.057,0],[c,v+h-.03,0],[a,y+h-.03,0])
    b.beam(a,y+h,c,v+h,0,.043,.067,col,'metal')
    return
  }
  const wood=kind==='sleeper'
  const inset=wood?.07:.015
  const dip=Math.max(0,(y+v)*.5-ground((a+c)*.5))
  const low=(wood?-.255:-.085)-dip
  const n=wood&&!b.level?Math.max(2,Math.round((h-low)/.19)):1
  for(let j=0;j<n;j++){
    const base=mix(low,h,j/n),high=mix(low,h,(j+1)/n)
    const face=wood?shade(col,.727+.163*((5*j)%7)/6):col
    for(const sign of [1,-1]){
      const p=inset*sign,x=sign===1?a:c,z=sign===1?c:a
      const l=sign===1?y:v,r=sign===1?v:y
      b.face(wood?'paint':'roof',face,[x,l+base,p],[z,r+base,p],[z,r+high,p],[x,l+high,p],
        [x*.615,base,z*.615,base,z*.615,high,x*.615,high],
        [j?.694:.466,j?.694:.466,.993,.993])
    }
  }
  b.beam(a,y+h,c,v+h,0,.038,inset*2+.034,col,wood?'paint':'metal')
}

// Upright iron palisades slope with their supporting rails. The bars
// retain the actual voids between them, including in the shadow pass.
export function palisade(b,a,c,y,v,col,h){
  const n=Math.max(1,Math.round((c-a-.103)/.142))
  const r=Math.min(.014,(c-a)/n*.24),low=.044
  const tip=Math.min(.097,h*.119),rail=h-tip-.081
  const dark=shade(col,.702)
  for(const t of [.119,rail]){
    b.beam(a,y+t,c,v+t,-.025,.045,.045,col,'metal')
  }
  if(!b.level&&h>1.4)b.beam(a,y+rail-.18,c,v+rail-.18,-.025,.03,.034,dark,'metal')
  for(let i=0;i<n;i++){
    const x=mix(a+.052,c-.052,(i+.5)/n)
    const grade=mix(y,v,(x-a)/(c-a)),bottom=grade+low,top=grade+h
    if(b.level){
      b.face('far',col,[x-r,bottom,0],[x+r,bottom,0],[x+r,top,0],[x-r,top,0])
      continue
    }
    const shoulder=top-tip
    for(const f of [1,-1]){
      const p=f*r,l=x-p,u=x+p
      b.face('metal',col,[l,bottom,p],[u,bottom,p],[u,shoulder,p],[l,shoulder,p])
      b.face('metal',dark,[u,bottom,p],[u,bottom,-p],[u,shoulder,-p],[u,shoulder,p])
      // Flared wrought finial. The underside is barely visible at
      // walking height and joins the top of the shaft.
      const q=p*1.63,left=x-q,right=x+q,point=[x,top,0]
      b.face('metal',col,[left,shoulder,q],[right,shoulder,q],point)
      b.face('metal',col,[right,shoulder,q],[right,shoulder,-q],point)
    }
  }
}
