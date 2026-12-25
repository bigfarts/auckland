import {crown} from '../../src/auckland/vegetation-growth.js'
import {profiles} from '../../src/auckland/vegetation-profiles.js'
import {crownLimits} from '../../src/auckland/vegetation-limits.js'
import {roofOverlap} from '../../src/auckland/vegetation-roofs.js'
import {fittedGirth} from '../../src/auckland/vegetation-species.js'
const models=new Map(),shapes=new Map(),cuts=new Map()

// Coarse foliage has too few vertices to populate the metre grid.
// Include triangle centres and edge midpoints on that level.
function shape(form,level){
  if(!shapes.has(form))shapes.set(form,[])
  const rows=shapes.get(form)
  if(rows[level])return rows[level]
  const g=crown(form,level,models)[1][0],p=g.attributes.position.array
  if(level<2)rows[level]=p
  else{
    const ix=g.index.array,v=Array.from(p)
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3
      for(let k=0;k<3;k++)v.push((p[a+k]+p[b+k]+p[c+k])/3)
      for(const [u,w] of [[a,b],[b,c],[c,a]])for(let k=0;k<3;k++)v.push((p[u+k]+p[w+k])*.5)
    }
    rows[level]=Float32Array.from(v)
  }
  return rows[level]
}

export function raster(form,a,level){
  const p=shape(form,level),test=new Float32Array(1089)
  for(let k=0;k<p.length;k+=3){
    const u=p[k],v=p[k+1],w=p[k+2]
    const x=Math.floor(16.5+a[0]*u+a[4]*v+a[8]*w)
    const z=Math.floor(16.5+a[2]*u+a[6]*v+a[10]*w)
    if(x<0||x>32||z<0||z>32)continue
    const id=x+z*33
    test[id]=Math.max(test[id],a[5]*v+.055)
  }
  return test
}

// Check the obstacle at the same point used by treesIn. Compare the
// support of every branch slice against paths, roads, decks and walls.
// Both projected ellipses must already agree in each horizontal axis.
export function safe(site,t,before,a,form){
  if(!site.clear(t.x+t.dx*1.08/t.h,t.z+t.dz*1.08/t.h,Math.max(t.rx,t.rz)*fittedGirth(t)+.05))return false
  if(!cuts.has(form))cuts.set(form,Buffer.from(profiles[form],'base64'))
  const field=cuts.get(form)
  const houses=[]
  const lines=crownLimits(site,{...t,dx:t.h*.126,dz:0},houses)
  for(const {x,z,room,low,high} of lines){
    const u=x*a[0]+z*a[2],v=x*a[8]+z*a[10]
    const lean=x*a[4]+z*a[6],prior=x*before[4]+z*before[6]
    const theta=Math.atan2(v,u)*8/Math.PI+16,bin=Math.floor(theta),f=theta-bin,r=Math.hypot(u,v)/32
    for(let j=low;j<=high;j++){
      const width=r*((1-f)*field[j*16+(bin&15)]+f*field[j*16+((bin+1)&15)])
      if(width&&width+lean*(j+.5)*.5-room>.01&&lean>prior+.00001)return false
    }
  }
  for(const h of houses){
    const r=h.house.r
    h.high=Math.min(23,Math.floor(((r[2]+r[4])*.1+.175-t.y)*2/a[5]))
  }
  return roofOverlap(t,a,field,houses)<.0001
}
