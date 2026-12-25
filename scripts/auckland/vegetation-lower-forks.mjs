// Export the walking geometry of the surveyed avenue stems for the
// classified lower-branch fit. See vegetation-lower-forks.md for the workflow.
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {district} from '../../test/district.mjs'
import {toVilla} from '../../src/auckland/archive.js'
import {District} from '../../src/auckland/batch.js'
import {measuredStems} from '../../src/auckland/vegetation-measured.js'
import {stemSurvey} from '../../src/auckland/vegetation-stem-survey.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {treePacket} from '../../src/auckland/vegetation-packet.js'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {patterns} from '../../src/auckland/vegetation-clusters.js'

export function* frames(){
  const {world,area}=district()
  for(const key of Object.keys(stemSurvey)){
    const [i,j]=key.split('_').map(Number)
    const stems=[...measuredStems((i+.5)*1200,(j+.5)*1200,600)]
    area((i+.5)*1200,(j+.5)*1200,865)
    const blocks=new Set(stems.map(({x,z})=>Math.floor(x/120)+'_'+Math.floor(z/120)))
    for(const block of blocks){
      const [x,z]=block.split('_').map(n=>Number(n)*120)
      for(const t of correctedTrees(new District(world,x,z,120,0,2))){
        if(t.branchForm===undefined)continue
        const hit=world.roadAt(t.x,t.z,6,r=>r.k>2&&r.k<9&&!(r.flags&6))
        const src=stems.find(p=>Math.hypot(t.x-p.x,t.z-p.z)<1.74&&Math.abs(t.h-p.h)<.15)
        if(!src||!hit)throw Error('Lost measured trunk '+t.key)
        const [{data:m}]=treePacket([t],2)
        const {road,side}=hit
        yield {x:src.x,z:src.z,base:[t.x,t.y+.055,t.z],m,form:t.vault,profile:t.fork||0,
          curb:[-Math.sign(side)*road.tz,Math.sign(side)*road.tx,hit.d-road.half]}
      }
    }
  }
}

// Retain all wood that can change, including the compressed coarse shell.
// The upper bound covers every observation within the capped match radius.
export function shells(){
  const shapes=new Map()
  return patterns.map((_,id)=>[0,1,2].map(level=>{
    const low=[]
    for(const [g,key] of crown('vault'+id,level,shapes)){
      const p=g.attributes.position.array
      if(!key.startsWith('treeWood')){
        for(let k=1;k<p.length;k+=3)if(p[k]<2.55)throw Error('Leaves below the lower fork')
        continue
      }
      for(let k=0;k<p.length;k+=3)if(p[k+1]<4.22)low.push(p[k],p[k+1],p[k+2])
    }
    return new Float32Array(low)
  }))
}
function smooth(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// Match the plane wood vertex stage at rest. Sample in world metres
// relative to the root. Columns 3–5 and 6–7 carry the two independent
// increments used by lowerFork in the colour and depth passes.
export function branchSurface({m,base},p,viewer=false){
  const out=new Float32Array(p.length/3*8)
  const age=Math.max(0,m[5]-1.244),unit=m[5]-.74*age
  const length=Math.hypot(m[0],m[2]),tx=m[0]/length,tz=m[2]/length
  // Keep the original grid phase for reproducing the lower-profile
  // selection. The crown export also checks real building and walk
  // clearance, so it uses the placed block's viewer-frame phase.
  const [u,v]=viewer?toVilla(base[0],base[2]):[base[0],base[2]]
  const f=Math.fround,phase=f(f(f(u)*f(2.341))+f(f(v)*f(1.697)))
  for(let j=0,k=0;j<p.length;j+=3,k+=8){
    const a=p[j],b=p[j+1],c=p[j+2]
    const x=a*m[0]+b*m[4]+c*m[8],z=a*m[2]+b*m[6]+c*m[10]
    const lower=1-smooth(4.42,9.13,b)
    const y=b*m[5]-Math.min(4.48,Math.max(0,b))*lower*.74*age
    const span=Math.hypot(x,z),along=x*tx+z*tz,across=z*tx-x*tz
    const shift=.404*Math.sin(.611*along+phase+.831*b)*smooth(.476,3.163,b)*lower
    const lift=.439*smooth(1.46,3.57,span)+.881*smooth(4.56,8.21,span)
      +.61*smooth(2.41,4.73,span)*(1-smooth(1.22,1.42,m[5]))
    const arm=y+lift*(1-smooth(3.584,7.972,y))*smooth(1.06,2.02,y)
    const end=smooth(4.437,6.44,arm)*lower,wave=Math.sin(.463*along+phase*1.267-.389*across)
    out[k]=x+shift*tx-.388*wave*end*tz
    out[k+1]=arm+end*(.316*Math.sin(.367*across+phase*.763)+.166*wave)
    out[k+2]=z+shift*tz+.388*wave*end*tx
    const w=smooth(.544,1.37,b)*(1-smooth(1.37,2.55,b))
    out[k+3]=-.104*w*x
    out[k+4]=.236*w*unit
    out[k+5]=-.104*w*z
    out[k+6]=.174*w*tx
    out[k+7]=.174*w*tz
  }
  return out
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const dir=process.argv[2]
  if(!dir)throw Error('Supply a directory for the lower fork inputs')
  mkdirSync(dir,{recursive:true})
  const forms=shells(),list=[]
  for(const frame of frames()){
    const {x,z,base,form,curb}=frame
    for(const [level,p] of forms[form].entries()){
      writeFileSync(dir+'/'+list.length+'-'+level+'.bin',branchSurface(frame,p))
    }
    list.push({x,z,base,curb})
  }
  writeFileSync(dir+'/frames.json',JSON.stringify(list))
  writeFileSync(dir+'/stems.json',JSON.stringify(stemSurvey))
  console.log(list.length,'surveyed branch frames')
}
