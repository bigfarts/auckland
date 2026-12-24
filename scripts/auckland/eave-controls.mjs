// The comparison uses actual walking-sheet wall grades and projection
// widths. Read the tile bounds from eave-controls.py --catalogue.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'
import {housePeriod,dwelling} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {facadeModel} from '../../src/auckland/architecture-primary.js'
import {datedDetails} from '../../src/auckland/architecture-history.js'
import {corners,edges,openingHeight} from '../../src/auckland/roofs.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'

const tiles=JSON.parse(readFileSync(process.argv[2])),out={}
const {world,get}=district()
for(const [name,[x,z,a,b]] of Object.entries(tiles)){
  const rows=[]
  for(let i=Math.floor(x/1200);i<=Math.floor(a/1200);i++)for(let j=Math.floor(z/1200);j<=Math.floor(b/1200);j++){
    const key=i+'_'+j,s=get(key)
    if(!s)continue
    for(const r of s.b){
      const id=r[0]
      if(r[6]!==1||r[7]>2||r[8]!==1&&r[8]!==2||r[3]<22*r[7]||r[4]>116||r[1].length>54||r[10]?.length||r[11]?.length||r[14]?.length||!dwelling(r))continue
      const m={id,s,r,...pathBounds(r[1],.1,s.x,s.z)}
      if(m.a<x+2||m.c>a-2||m.b<z+2||m.d>b-2)continue
      const shape=corners(r[1],s),walls=edges(shape)
      if(shape.length<4||walls.length!==shape.length||tierRecord(m,shape)||setbackRecord(m,shape)||bandSurvey(r)||measuredRow(m))continue
      const period=housePeriod(world,m)
      let p
      withSeed(hash(m.x,m.z,m.id),()=>{p=datedDetails(facadeModel(m),finishes(m,period,r[5]))})
      if(p.shed||p.pavilion)continue
      const over=p.modern?.209:p.craft?.508:p.cottage?.453:p.old?.366:.392
      const top=openingHeight(m,walls)
      const height=walls.map(e=>Array.from({length:13},(_,i)=>+top(e.x+i/12*(e.u-e.x),e.z+i/12*(e.v-e.z)).toFixed(3)))
      const ring=shape.map(p=>p.map(x=>+x.toFixed(2)))
      rows.push({id,key,ring,stamp:pitchStamp(r),base:r[2]*.1,over,height})
    }
  }
  out[name]=rows
}
writeFileSync(process.argv[3],JSON.stringify(out))
