// Mānawa (Avicennia) grows as low overlapping bushes on exposed flats
// and as taller, branching trees where measured canopy permits. A single
// clump may contain several stems and has a fairly flat upper surface.
import * as T from '../../vendor/three/three.module.js'
import {jitterSeed} from './world.js'
import {Surface,vec,move,polar,axisFor,between,up,limb,blade,spray,tint} from './vegetation-geometry.js'

const turn=2.39996323

export function manawa(form,level,cache){
  const tree=form==='manawaTree'
  const random=jitterSeed(tree?19375:74657)
  const stems=new Surface(),leaves=new Surface(),shoots=[],roots=[]
  const forks=[]
  const count=tree?1:3
  for(let i=0;i<count;i++){
    const a=i*turn
    const p=polar(a,tree?0:.821,-1.314)
    const base=polar(a,tree?.132:.717,.168)
    const elbow=polar(a+.29,tree?.221:.963,tree?1.947:1.286)
    const fork=polar(a-.093,tree?.411:1.421,tree?3.132:1.938)
    if(level===0||level===1&&tree){
      limb(stems,[p,base,elbow,fork],tree?[.337,.306,.221,.14]:[.142,.139,.085,.068],
        level?5:10,tint(0xb3ae95),{root:true,phase:a,steps:level?1:3})
    }
    forks.push(fork)
  }
  const pockets=27
  for(let i=0;i<pockets;i++){
    const f=(i+.63)/pockets,a=i*turn+random(-.212,.136)
    const end=polar(a,.12+2.89*Math.sqrt(f),7.65-(tree?2.804:4.091)*f*f+random(-.695,.662)+.376*Math.sin(a*4))
    const root=forks[i%count]
    const elbow=between(root,end,.493).add(polar(a+1.49,random(-.632,.521),random(-.671,.391)))
    const mid=between(elbow,end,.517).add(polar(a+1.732,random(-.328,.238),-.174))
    if(!level){
      const r=tree?.116:.081
      limb(stems,[root,elbow,mid,end],[r,r*.742,r*.421,.017],5,tint(0xb6ab93),{steps:2,phase:a})
    }
    const exposed=random(.738,1.196)*(.97-.157*f)
    for(let j=0;j<7;j++){
      const s=between(mid,end,j===0?1:random(.014,.933))
      const pitch=j===0?.976:random(-.622,.974)
      const dir=polar(a+turn*j,Math.sqrt(1-pitch*pitch),pitch)
      const across=axisFor(dir,random(-1.378,1.377))
      const r=random(1.499,2.414)
      const bias=exposed*random(.754,1.199)
      const shade=(.548+.481*s.y/7.47)*(.916+.14*pitch)
      if(j>=[7,3,1][level])continue
      const size=r*[1,1.367,2.191][level]
      const p=level?move(s,dir,(r-size)*.54):s
      const c=tint(0xe2e6c5,shade*bias)
      spray(leaves,p,across,dir,size*(level===2?1.294:1.132),size,c,1+(i+j)%4,2-level)
      if(!level){
        shoots.push({o:s,u:across,v:dir,r,bias,shade})
        while(roots.length<leaves.p.length)roots.push(s.x,s.y,s.z)
      }
    }
  }
  const foliage=leaves.geometry(),parts=[]
  if(!level){
    foliage.setAttribute('shootRoot',new T.Float32BufferAttribute(roots,3))
    cache.set(form,{cfg:{atlas:5},shoots})
  }
  if(stems.i.length)parts.push([stems.geometry(),'treeWood'+level])
  parts.push([foliage,'treeManawa'+level])
  return parts
}

// Short internodes carry opposite, paired fleshy blades. Younger leaves
// stand up above a darker, spreading bough.
export function manawaTip(compact=false){
  const random=jitterSeed(6929),g=new Surface()
  const stem=(p,q,r)=>{
    const start=g.uv.length
    limb(g,[p,q],[r,r*.616],3,tint(0x725f38))
    g.uv.fill(-1,start)
  }
  let previous=vec()
  for(let i=0;i<6;i++){
    const f=(i+1)/6,a=i*turn
    const p=vec(.017*Math.cos(f*7),f*.792,.019*Math.sin(f*8))
    const tip=move(p,polar(a,.291-f*.117,.149))
    stem(previous,p,.013-.007*f)
    if(!compact)stem(p,tip,.007)
    for(let k=0;k<3;k++){
      const point=between(p,tip,(k+1)/3)
      const axis=polar(a,1,.466).normalize()
      const normal=axisFor(axis,k*.639)
      for(const s of [-1,1]){
        const r=random(.117,.156)
        const d=move(axis,normal,s*1.219).normalize().multiplyScalar(r)
        d.y+=r*random(.041,.371)
        const colour=tint(k===2?0x788445:0x516234,random(.639,1.186))
        blade(g,point,d,axisFor(d.clone().normalize(),random(-.416,.421)),r*(compact?.606:.561),move(vec(),up,-.026),colour,compact?3:4,compact?0:.26,.17*s)
      }
    }
    previous=p
  }
  return g.geometry()
}
