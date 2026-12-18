// Build the same 60 m, high-detail chunks used by a walker. Measure
// the actual slabs, edge plates, pier heads, beams and shared insets.
// Thin features are not reliably detected by longitudinal point probes.
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {bridgeMeshes} from '../../src/auckland/bridges.js'
import {motorwayMeshes} from '../../src/auckland/viaduct.js'
import {WIRE} from '../../src/auckland/streetscape-track-grade.js'
import {nearTrack,clip,projected,gauge} from './terrain-clearance.mjs'

const stations=new Set([121641637,1548342963,1548273776,1548273777,353382147,353379215,353379213,1343720878,1020828495,1548342955,1548342956,1020828380,90522012,23948920,636700944,1108472145,1122845280,719089220,37790416,705614864,989762083,376319920,82008942,348833812,118781205,1000659758])

export function railSoffits(visit){
  const {world,area}=district(),roads=world.bridges,fw=world.motorways
  const blocks=new Map(),spans=new Set()
  for(const {s,e} of nearTrack(roads,fw)){
    if(stations.has(s.route.id))continue
    const x=Math.floor(s.x/60)*60,z=Math.floor(s.z/60)*60
    const key=x+'_'+z
    if(!blocks.has(key))blocks.set(key,{x,z,tracks:new Set(),ways:new Set()})
    const block=blocks.get(key)
    block.tracks.add(e)
    block.ways.add(s.route.id)
  }

  let triangles=0,overlaps=0
  const order=[...blocks.values()].sort((a,b)=>Math.floor(a.x/1200)-Math.floor(b.x/1200)||a.z-b.z)
  for(const {x,z,tracks,ways} of order){
    area(x+30,z+30,110)
    const rails=[...tracks].map(e=>({
      e,x0:Math.min(e.a.x,e.b.x)-1.46,z0:Math.min(e.a.z,e.b.z)-1.46,
      x1:Math.max(e.a.x,e.b.x)+1.46,z1:Math.max(e.a.z,e.b.z)+1.46,
      y0:Math.min(e.a.y,e.b.y)+.64,y1:Math.max(e.a.y,e.b.y)+9
    }))
    const region=Object.create(world)
    const bridges=region.bridges=Object.create(roads)
    const motorways=region.motorways=Object.create(fw)
    const b=new District(region,x,z,60,0,1)
    function inspect(id){
      for(const [material,batch] of b.batches){
        const begin=batch.last||0
        batch.last=batch.i.length
        for(let i=begin;i<batch.i.length;i+=3){
          triangles++
          const triangle=[0,1,2].map(k=>{
            const j=batch.i[i+k]*3
            return [batch.p[j]+x,batch.p[j+2]+z,batch.p[j+1]]
          })
          const [a,c,d]=triangle
          const left=Math.min(a[0],c[0],d[0]),right=Math.max(a[0],c[0],d[0])
          const north=Math.min(a[1],c[1],d[1]),south=Math.max(a[1],c[1],d[1])
          const low=Math.min(a[2],c[2],d[2]),high=Math.max(a[2],c[2],d[2])
          for(const r of rails){
            if(right<r.x0||left>r.x1||south<r.z0||north>r.z1||high<r.y0||low>r.y1)continue
            const poly=clip(projected(r.e,triangle),2,.735,1)
            if(!poly.length)continue
            const roof=gauge(poly,1.44)
            if(!roof.length)continue
            overlaps++
            spans.add(id)
            const wires=r.e.mask&WIRE?gauge(poly,.768):[]
            visit({id,e:r.e,material,roof,wires})
          }
        }
      }
    }
    // Attribute newly emitted triangles to the source way. The renderer
    // visits each span once, including independent filler sections.
    function* each(list,inset=false){
      for(const s of list||[]){
        const id=(inset?s.a:s).route.id
        if(!inset&&!ways.has(id))continue
        yield s
        inspect(id)
      }
    }
    bridges.owners={get:key=>each(roads.owners.get(key))}
    bridges.decks={...roads.decks,owners:{get:key=>each(roads.decks.owners.get(key),true)},corners:[]}
    motorways.owned=(x,z)=>each(fw.owned(x,z))
    bridgeMeshes(b)
    motorwayMeshes(b)
  }
  return {blocks:blocks.size,triangles,overlaps,spans:spans.size}
}
