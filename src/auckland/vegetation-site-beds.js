// School garden measurements are accepted offline only after checking the
// surveyed footprints, neighbouring canopy, stairs and traffic clearances.
// Like residential garden patches, they are near-field decoration.
import {stairSurface} from './school-levels.js'
import {meshVertex} from './streetscape-height.js'
import {beds} from './vegetation-site-gardens.js'
import {hash,clamp} from './world.js'

const cells=new Map()
for(const row of beds){
  const key=Math.floor(row[0]/6000)*65536+Math.floor(row[1]/6000)
  let cell=cells.get(key)
  if(!cell)cells.set(key,cell=[])
  cell.push(row)
}

const forms=['griselinia','hedge','alyssum','hebe']
const tints=[[.95,.985,.893],[.906,.976,.876],[1.126,1.034,.625],[1.024,1.013,.893]]

// The 60 m vegetation cells and 120 m ground cells change resolution at
// different distances. A medium plant can meet either ground triangle.
// The stair skirt lowers the two-metre grid further at the flight edges.
function triangle(block,x,z,step,stairs){
  const a=Math.floor(x/step)*step,b=Math.floor(z/step)*step
  const u=(x-a)/step,v=(z-b)/step
  const vertex=(x,z)=>meshVertex(block,x,z,step)
  let west=vertex(a,b),east=vertex(a+step,b),south=vertex(a,b+step),last=vertex(a+step,b+step)
  if(stairs){
    // The sampler edits interior posts. A border of one post around
    // this quad also captures overlapping stair skirts at the corners.
    const h=new Float32Array(16)
    h[5]=west;h[6]=east;h[9]=south;h[10]=last
    stairSurface({ox:a-step,oz:b-step,cx:a+step/2,cz:b+step/2,size:3*step},h,4,step)
    west=h[5];east=h[6];south=h[9];last=h[10]
  }
  return u+v<1?west*(1-u-v)+east*u+south*v:
    last*(u+v-1)+east*(1-v)+south*(1-u)
}

function support(site,fine,x,z){
  const y=site.elevation(x,z)
  if(!fine)return y
  const step=site.step
  const landing=step===2?triangle(site.block,x,z,step,true):y
  return Math.min(y,landing,triangle(fine,x,z,step/2,false))
}

// Fit the bottom of a low border to the same little changes of grade
// as its ground. Higher clipped spans instead keep the surveyed top.
function drape(site,fine,x,z,t){
  const d=.8*Math.max(t.rx,t.rz)
  const slopeX=clamp((support(site,fine,x+d,z)-support(site,fine,x-d,z))/(2*d),-.63,.63)
  const slopeZ=clamp((support(site,fine,x,z+d)-support(site,fine,x,z-d))/(2*d),-.63,.63)
  t.pitch=slopeX
  t.roll=slopeZ
}

export function siteGardens(site){
  const b=site.block
  if(b.level===2)return
  let fine
  const left=Math.floor(b.ox/60),right=Math.ceil((b.ox+b.size)/60)
  const top=Math.floor(b.oz/60),end=Math.ceil((b.oz+b.size)/60)
  for(let i=left;i<right;i++)for(let j=top;j<end;j++){
    const cell=cells.get(i*65536+j)
    if(!cell)continue
    if(b.level&&!fine)fine=Object.assign(Object.create(b),{level:0})
    for(const [u,v,r,d,relative,surface,angle,k] of cell){
      const x=u/100,z=v/100
      if(!b.covers(x,z))continue
      const y=support(site,fine,x,z),key=hash(x,z,45163)
      const rx=r/100,rz=d/100
      const local=relative/100
      const kind=k===0&&local<1.55?3:k
      const rise=kind===0||kind===3?1.074:1
      const h=surface?clamp((surface/100-y-.055)*rise,.66*local,1.57*local):
        local+(fine?Math.min(.12,triangle(fine,x,z,site.step/2,false)-y):0)
      const t={x:x-b.ox,z:z-b.oz,y,rx,rz,dx:0,dz:0,h,key,form:forms[kind],siteBed:true,
        yaw:-angle*.001,light:8.21+(key%13)*.194,hue:tints[kind]}
      if(kind>=2)drape(site,fine,x,z,t)
      b.crowns.push(t)
    }
  }
}
