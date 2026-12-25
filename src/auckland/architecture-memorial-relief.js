// Carve a continuous shallow mask against the panel. The spout is in
// the open mouth below the muzzle, with the lower jaw projecting over
// the plinth. The curls and the face are an interpretation of the
// early photograph, not a scan of the carving.
import {V} from '../mesh.js'

function carve(u,y){
  const x=Math.abs(u),r=Math.hypot(x,(y-.054)*.953)
  const lobe=(a,h,w,d)=>Math.exp(-(((x-a)/w)**2+((y-h)/d)**2))
  const mane=Math.cos(16*Math.atan2(y-.054,x)-6*r)
  const eye=lobe(.325,.236+.266*(x-.32),.14,.061)
  const brow=lobe(.337,.373+.42*(x-.28),.259,.108)
  const muzzle=lobe(.157,-.204,.182,.154)
  const ear=lobe(.623,.597,.184,.151)
  const outlet=lobe(0,-.457,.192,.151)
  const mouth=lobe(.26,-.418-.114*(x-.23),.111,.19)
  const nose=lobe(0,-.068,.172,.081)
  const nostril=lobe(.124,-.095,.062,.054)
  const flank=lobe(.393,.02,.177,.216)
  const curl=Math.exp(-(((r-.737)/(.125+.044*mane))**2))
  const d=.238*Math.exp(-((r/.633)**4))+.054*lobe(0,.504,.512,.255)
    +.073*lobe(0,.111,.158,.337)+.076*muzzle+.04*flank+.066*brow-.067*eye
    +.087*ear+.034*nose-.016*nostril-.104*outlet-.033*mouth
    +.125*lobe(0,-.678,.316,.161)+(.112+.035*mane)*curl
  const ao=.738+.238*Math.min(1,d/.159)-1.07*eye-.633*nostril-.622*outlet-.31*mouth
    -.429*nose-.082*curl*(1-mane)
  return [d,Math.max(.086,ao)]
}

export function lionSpout(b){
  const n=30
  const a=[]
  for(let j=0;j<=n;j++){
    const y=j*2/n-1
    for(let i=0;i<=n;i++){
      const x=i*2/n-1,[h,shade]=carve(x,y)
      a.push({p:[x*.325,1.608+y*.36,h-.069],shade,uv:[x*.325+.42,y*.36+.76]})
    }
  }
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const k=j*(n+1)+i
    const dx=V().fromArray(a[k+(i<n?1:0)].p).sub(V().fromArray(a[k-(i>0?1:0)].p))
    const dy=V().fromArray(a[k+(j<n?n+1:0)].p).sub(V().fromArray(a[k-(j>0?n+1:0)].p))
    a[k].normal=dx.cross(dy).normalize()
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*(n+1)+i,f=[a[k],a[k+1],a[k+n+2],a[k+n+1]]
    b.face('ashlar',0xc2bba9,...f.map(t=>t.p),f.flatMap(t=>t.uv),f.map(t=>t.shade),f.map(t=>t.normal))
  }
  // The outlet itself and its dark reveal follow the axis of the drain.
  b.pipe([0,1.445,.053],[0,1.427,.179],.053,0x786d5c,'metal',.046,10,false)
  b.pipe([0,1.435,.162],[0,1.428,.181],.039,0x342e28,'metal',.037,10)
}
