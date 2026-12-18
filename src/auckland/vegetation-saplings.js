// Young roadside trees are trained around a single leader with their
// lower shoots removed. A full-grown outline scaled down to this height
// would put the scaffold branches through the neighbouring footpath.
import {jitterSeed,mix,clamp} from './world.js'
import {vec,polar,tint,between,axisFor,tau} from './vegetation-geometry.js'

const turn=2.39996323
export function streetStandard(young){
  const rnd=jitterSeed(young?81071:65893)
  const cfg={atlas:0,juvenile:true},limbs=[],clusters=[],shoots=[]
  function wood(path,r,rank,root=false){
    const tone=rank===0?0xb8b095:rank===1?0xb5a080:0xa39473
    limbs.push({path,r,rank,root,c:tint(tone,rnd(.78,1.14)),phase:rnd(0,tau)})
  }
  const bark=young?.145:.163
  const stem=[vec(0,-1.1,0),vec(0,.16,0),vec(-.013,.73,-.039),vec(-.094,2.41,-.016),
    vec(-.047,3.08,.052),vec(.014,4.15,.072)]
  const rr=[bark*1.56,bark*1.37,bark*1.13,bark,bark*.932,bark*.918]
  const base=young?6.733:5.58,low=young?7.617:6.43
  const n=young?9:11,first=stem.length,phase=rnd(0,tau)
  for(let j=0;j<=n;j++){
    const u=j/n
    const k=polar(phase+.672*j,.108+.135*u,mix(base,9.55,u)+rnd(-.069,.068))
    k.x+=u*rnd(.18,.38)
    stem.push(k)
    rr.push(bark*(.91-.838*u))
  }
  wood(stem,rr,0,true)
  for(let j=0;j<5;j++){
    const a=phase+j*turn+rnd(-.15,.15)
    wood([polar(a,.067,.36),polar(a,.194,.162),polar(a+.19,.365,-.059),
      polar(a+.09,.692,-.288)],[.083,.068,.031,.008],1,true)
  }
  // Small collar remnants mark where a lower shoot has been pruned.
  for(let j=2;j<5;j++){
    const t=rnd(.18,.781),a=phase+j*turn
    const p=between(stem[j],stem[j+1],t),r=mix(rr[j],rr[j+1],t)
    const q=p.clone().add(polar(a,r*1.23,.104))
    wood([p,between(p,q,.813),q],[.066,.041,.037],2)
  }

  function flush(start,end,length){
    const d=end.clone().sub(start).normalize(),cluster=[]
    const k=rnd(0,tau),count=Math.ceil(rnd(4.7,9.6)),shade=rnd(.84,1.16)
    for(let j=0;j<count;j++){
      const a=k+j*turn,r=length*rnd(.741,1.123)
      const o=between(start,end,j?rnd(.26,.993):1)
      const v=polar(a,1,rnd(-.429,1.102)).addScaledVector(d,j?rnd(.16,1.09):2.67).normalize()
      const u=axisFor(v,rnd(-1.41,1.41))
      const leaf={o,v,u,r,bias:shade*rnd(.856,1.197)}
      cluster.push(leaf)
      shoots.push(leaf)
    }
    clusters.push(cluster)
  }

  for(let j=0;j<n;j++){
    const k=j/n,a=phase+turn*j+rnd(-.388,.275)
    const base=stem[first+j]
    const width=young?2.073:2.691
    const span=width*(1-.649*k*k)*rnd(.732,1.128)
    const y=mix(low,9.37,k)+rnd(-.084,.544)
    const end=polar(a,span,y)
    const ctl=between(base,end,.486).add(polar(a+1.58,rnd(-.339,.311),rnd(-.37,.091)))
    const path=[base,between(base,ctl,.551).add(polar(a-.81,.181,.058)),ctl,
      between(ctl,end,.551).add(polar(a+.93,.122,-.042)),end]
    const thick=rr[first+j]*rnd(.518,.689)
    wood(path,[thick,thick*.838,thick*.71,thick*.316,.009],1)
    const count=young?5:7
    for(let i=0;i<count;i++){
      const u=1.35+i/(count-1)*2.594,m=Math.floor(u)
      const p=between(path[m],path[m+1],u-m)
      const theta=a+(i%2?-1:1)*rnd(.533,1.731)
      const target=p.clone().add(polar(theta,rnd(.374,.836),rnd(.034,.89)))
      target.y=clamp(target.y,low+rnd(.018,.246),9.56)
      const elbow=between(p,target,.541).add(polar(a-.952,.078,-.051))
      const r=thick*rnd(.244,.467)
      wood([p,elbow,target],[r,r*.691,.006],2)
      flush(elbow,target,rnd(.493,young?.81:.927))
      if(i%2===1){
        const side=elbow.clone().add(polar(theta-1.62,rnd(.24,.514),rnd(.22,.588)))
        wood([elbow,side],[r*.697,.006],3)
        flush(elbow,side,rnd(.38,.714))
      }
    }
    flush(path[3],end,rnd(.578,.827))
    if(k>.364)flush(stem[first+j],stem[first+j+1],rnd(.572,.775))
  }
  return {cfg,limbs,clusters,shoots}
}
