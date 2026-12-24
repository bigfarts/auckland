import {summitCrowns} from './maungakiekie-planting.js'
import {streetGirth} from './vegetation-habits.js'
import {whorledConifer} from './vegetation-norfolk.js'
import {islandPalm} from './vegetation-island-palms.js'
import {palmPeak,registeredPalms} from './vegetation-palms.js'
import {streetTree,mappedAvenue} from './vegetation-avenues.js'
import {mangroveInfills,wetlandAt,MANGROVE} from './vegetation-wetlands.js'
import {woodlandInfills,woodlandAt,woodlandTree} from './vegetation-woodland.js'
import {edenTree,edenGarden} from './vegetation-eden.js'
import {hash,clamp} from './world.js'

export function species(t){
  if(t.form==='nikau'||!t.form&&t.kind===4&&(t.grove||t.key%3))
    return t.h<3.8||t.key%7<4?'nikauYoung':'nikau'
  if(t.h<2.76&&t.form==='broad')return t.grove?'scrub':'shrub'
  if(t.form)return t.form
  if(t.kind===1)return 'plane'
  if(t.kind===2)return t.beside||t.key%2?'rock':'coast'
  if(t.kind===3)return 'pine'
  if(t.kind===4)return 'palm'
  if(t.kind===5)return 'ti'
  if(t.kind===6)return 'norfolk'
  if(t.kind===7)return 'fern'
  const slender=Math.sqrt(t.rx*t.rz)/t.h
  if(t.h<4.9&&slender<.41&&t.key%3===1)return 'ti'
  if(t.grove&&t.h<7&&t.key%4===1)return 'fern'
  if(t.h<4.27&&(!t.beside||t.h<3.27))return t.grove?'scrub':'shrub'
  if(t.beside&&t.h<10.1)return t.h<7?'verge':t.key%2?'lime':'plane'
  if(t.grove)return t.key%3?'bush':'broad'
  if(t.h<7)return t.key%3?'verge':'broad'
  return ['plane','broad','lime','broad','plane'][t.key%5]
}

// Diameter around walking height, in the same canonical frame as the
// trunk generators. Exclude grass and low clumps from solid obstacles.
const diameters={thicket:.088,podocarp:.084,manawaTree:.106,kauri:.155,fig:.171,poplar:.104,plane:.11,lime:.104,verge:.081,broad:.108,bush:.106,coast:.132,rock:.121,
  cedar:.124,topiary:.132,pine:.106,norfolk:.092,nikau:.132,nikauYoung:.124,plume:.089,palm:.174,fan:.12,fanTall:.12,ti:.188,fern:.109}
export const compactPalm=t=>t.form==='fan'&&t.h<9.8&&Math.min(t.rx,t.rz)>.178*t.h
export function trunkSize(t){
  if(t.deck&&compactPalm(t))return .224
  return t.vault!==undefined?.122:t.avenue?.081:diameters[species(t)]||0
}

// Keep the full precautionary envelope when placing candidate trees.
// Use the final raised form for collisions and close contact shadows.
export function fittedGirth(t,diameter=trunkSize(t)){
  return t.raised&&!t.bank&&!t.avenue?diameter*streetGirth(species(t)):diameter
}

// The compact crown record has only three bits for species. Where the
// point survey contains a more specific identification, recover its name
// by the same snapped metre cell used in the canopy extraction.
const named=new Map([
  ['Washingtonia robusta','fan'],['Phoenix canariensis','palm'],['Jubaea chilensis','palm'],['palm','palm'],
  ['Rhopalostylis sapida','nikau'],['Agathis australis','kauri'],['Araucaria','norfolk'],
  ['Vitex lucens','broad'],['Dysoxylum spectabile','broad'],['Dacrycarpus dacrydioides','broad'],
  ['Populus','poplar'],['Ficus macrophylla','fig'],['Moreton Bay Fig','fig'],
  ['Ficus burkei','fig'],['Ficus religiosa','fig'],['needleleaved','pine'],
  ['Quercus','lime'],['Quercus canariensis','lime'],['Jacaranda','lime']
])
const labels=new WeakMap()
function labelMap(tile){
  if(labels.has(tile))return labels.get(tile)
  const cells=new Map(),remaining=new Map()
  for(const [kind,u,v,h,note] of tile.p){
    if(kind!==11||!note||u<0||v<0||u>=12000||v>=12000)continue
    const cell=Math.floor(u/10)*2048+Math.floor(v/10)
    const form=named.get(note)
    if(form||note==='broadleaved')cells.set(cell,form||'leafy')
    if(form==='nikau'||form==='fan'||form==='palm'){
      remaining.set(cell,{x:tile.x+u*.1,z:tile.z+v*.1,form,h:h*.1})
    }
  }
  if(remaining.size){
    const p=tile.plants
    for(let i=0;i<p.length;i+=9)remaining.delete((p[i]+256*p[i+1])*2048+p[i+2]+256*p[i+3])
  }
  const entry={cells,remaining}
  labels.set(tile,entry)
  return entry
}

export function* candidates(b,pad=0){
  const world=b.region,r=b.size*.5+pad
  yield* registeredPalms(b,r)
  yield* edenGarden(b,r)
  yield* mangroveInfills(b,pad)
  yield* woodlandInfills(b,pad)
  for(const t of world.trees(b.cx,b.cz,r)){
    if(t.x===2875.5&&t.z===4852.5){yield* summitCrowns(t);continue}
    const known=edenTree(t)
    if(known){yield known;continue}
    const s=world.at(t.x,t.z)
    const cell=(t.x-s.x-.5)*2048+t.z-s.z-.5
    let form=labelMap(s).cells.get(cell)
    if(!form&&palmPeak(t))continue
    if(!form){
      const island=islandPalm(t)
      if(island){yield {...t,kind:4,form:island,tagged:true};continue}
      const conifer=whorledConifer(t)
      if(conifer){yield conifer;continue}
    }
    if(!form||form==='plane'||form==='leafy'){
      const street=streetTree(world,t,s,cell)
      if(!street)continue
      if(street!==t){yield street;continue}
    }
    if(!form&&t.h<11.96&&wetlandAt(world,t.x,t.z)===MANGROVE&&world.terrain(t.x,t.z)<3.67){
      yield {...t,form:t.h>3.756?'manawaTree':'manawa',wet:true,grove:true}
      continue
    }
    if(!form){
      const wood=woodlandAt(world,t.x,t.z)
      yield wood>.51?woodlandTree(t,wood):t
      continue
    }
    if(form==='leafy')form=t.kind===3||t.kind===4||t.kind===5?'broad':undefined
    if(form==='fan'&&t.h>16.5)form='fanTall'
    yield {...t,form,tagged:true}
  }
  // Small, newly planted palms in transport corridors can have a mapped
  // stem but no height return. Keep only distinct named specimens. Their
  // size is an estimate when neither a tag nor a local canopy is available.
  for(const s of world.near(b.cx,b.cz,r)){
    yield* mappedAvenue(world,s,b.cx,b.cz,r)
    for(const {x,z,form,h} of labelMap(s).remaining.values()){
      if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
      if(!world.trees(x,z,1.327).next().done)continue
      const key=hash(x,z,857)
      const height=h||clamp(world.canopy(x,z)*1.18,4.742+key%17*.086,8.26)
      const radius=height*(form==='nikau'?.248:form==='palm'?.397:.307)
      yield {x,z,h:height,rx:radius,rz:radius,dx:0,dz:0,kind:4,form,tagged:true,inferred:true,
        light:7+key%5,grove:false,key}
    }
  }
}
