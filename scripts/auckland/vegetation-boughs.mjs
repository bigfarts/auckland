// Produce the raw, unrotated tree frames for vegetation-boughs.py.
// Run from the project root, with a temporary directory for these inputs.
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {measuredStems} from '../../src/auckland/vegetation-measured.js'
import {stemSurvey} from '../../src/auckland/vegetation-stem-survey.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {treeAxes} from '../../src/auckland/vegetation-packet.js'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {patterns} from '../../src/auckland/vegetation-clusters.js'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir=process.argv[2]
if(!dir)throw Error('Supply a path for the fitted tree inputs')
mkdirSync(dir,{recursive:true})
const {world,area}=district()
const rows=[]
const raw={}
for(const [key,entries] of Object.entries(stemSurvey)){
  raw[key]=entries.map(row=>row.slice(0,8))
  const [i,j]=key.split('_').map(Number)
  // Only this offline process uses the unspecialised aspect estimate.
  for(const stem of measuredStems((i+.5)*1200,(j+.5)*1200,600)){
    delete stem.branchForm
    delete stem.branchAngle
  }
}
writeFileSync(dir+'/stems.json',JSON.stringify(raw))
for(const key of Object.keys(stemSurvey)){
  const [i,j]=key.split('_').map(Number)
  const originals=[...measuredStems((i+.5)*1200,(j+.5)*1200,600)]
  area((i+.5)*1200,(j+.5)*1200,865)
  const blocks=new Set(originals.map(({x,z})=>Math.floor(x/120)+'_'+Math.floor(z/120)))
  for(const block of blocks){
    const [a,b]=block.split('_').map(n=>Number(n)*120)
    for(const t of correctedTrees(new District(world,a,b,120,0,2))){
      if(t.vault===undefined||!t.direct||!t.reference)continue
      const src=originals.find(p=>Math.hypot(p.x-t.x,p.z-t.z)<1.74&&Math.abs(p.h-t.h)<.15)
      if(!src)continue
      const hit=world.roadAt(t.x,t.z,6,r=>r.k>2&&r.k<9&&!(r.flags&6))
      if(!hit)continue
      const {road:r,side}=hit
      const m=new Float64Array(12)
      treeAxes(m,0,t,'vault'+t.vault)
      rows.push({key,x:src.x,z:src.z,base:[t.x,t.y,t.z],m:[...m],id:t.vault,h:t.h,rx:t.rx,rz:t.rz,
        curb:[-Math.sign(side)*r.tz,Math.sign(side)*r.tx,hit.d-r.half]})
    }
  }
}
writeFileSync(dir+'/stands.json',JSON.stringify(rows))
const shapes=new Map()
for(let id=0;id<patterns.length;id++){
  const low=[]
  for(const level of [2,1,0]){
    for(const [geometry] of crown('vault'+id,level,shapes)){
      const p=geometry.attributes.position.array
      for(let k=0;k<p.length;k+=3)if(p[k+1]>=.55&&p[k+1]<4.16)low.push(p[k],p[k+1],p[k+2])
    }
  }
  const samples=[]
  for(const [geometry] of crown('vault'+id,0,shapes)){
    const p=geometry.attributes.position.array
    for(let k=0;k<p.length;k+=3)if(p[k+1]>=.25)samples.push(p[k],p[k+1],p[k+2])
  }
  writeFileSync(dir+'/s'+id+'.bin',new Float32Array(samples))
  writeFileSync(dir+'/low'+id+'.bin',new Float32Array(low))
}
console.log(rows.length,'candidate stems')
