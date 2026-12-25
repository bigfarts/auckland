// Emit possible slab positions in worker coordinates before testing the
// 2024 terrain. Only shallow, generated first-floor balconies use this
// section. The final packing pass replays homes(), including split sites.
import {readFileSync} from 'node:fs'
import {stripClearances} from '../../src/auckland/architecture-balcony-strips.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {balconyStamp} from '../../src/auckland/architecture-balcony-survey.js'
import {residence} from '../../src/auckland/architecture-residence.js'
import {previousCentre} from '../../src/auckland/architecture-placement.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {roofColour} from '../../src/auckland/homes.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {hash,pathBounds} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {clearances} from '../../src/auckland/architecture-balcony-sites.js'

// Recover what the uncorrected planner proposes. Applying last month's
// results here would make the exclusions disappear on the next survey.
clearances.clear()
stripClearances.clear()
const {world,area,get,keys}=district()
const sort=k=>k.split('_').reduce((s,n)=>s*1024+Number(n),0)
keys.sort((a,b)=>sort(a)-sort(b))
class ReadBack extends District{
  box(x,y,z,w,h,d){
    if(x!==0||y!==-.084||z!==1.164*.5||h!==.193||d!==1.164-.031)return
    const a=this.worldPoint(0,0,0),axis=this.m.elements
    this.list.push([a.x,a.z,a.y,axis[8],axis[10],w+.049])
  }
}
const [mod='1',part='0',extent]=process.argv.slice(2)
const bounds=extent&&JSON.parse(readFileSync(extent,'utf8'))
if(!Number.isInteger(+part)||!Number.isInteger(+mod)||+part<0||+part>=+mod)throw Error('Expected [part count] [zero-based part index]')
let count=0,sampled=0,sent=0,start=Date.now(),sheets=0
for(const [index,key] of keys.entries()){
  if(index%Number(mod)!==Number(part))continue
  const [ox,oz]=key.split('_').map(i=>Number(i)*1200)
  const cover=bounds?.filter(([a,b,c,d])=>a<=ox+1200&&b<=oz+1200&&c>=ox&&d>=oz)
  if(cover&&!cover.length)continue
  const s=get(key),plots=[]
  for(const r of s.b){
    if((r[6]!==1&&r[6]!==2)||r[3]<39||r[3]>113||r[7]>3||r[11]?.length||!dwelling(r))continue
    const group=bandSurvey(r)
    if(!group||group.stepped)plots.push([r,group])
  }
  if(!plots.length)continue
  area(s.x+600,s.z+600,799)
  const spans=[]
  for(const [r,group] of plots){
    const id=r[0],m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
    if(cover&&(hasEntry(m)||measuredSides(m)||
      !cover.some(([a,b,c,d])=>a<m.c&&b<m.d&&c>m.a&&d>m.b)))continue
    const stamp=balconyStamp(m,group??null)
    if(stamp==null)continue
    const outline=corners(r[1],s),lines=edges(outline)
    count++
    if(!lines.some(e=>e.w>3.657))continue
    const centre=previousCentre(m),col=roofColour(r[5])
    const b=new ReadBack(world,m.x-.01,m.z-.01,.02,1,1)
    b.list=[]
    withSeed(hash(centre.x,centre.z,id),()=>residence(b,m,outline,lines,r[2]*.1,null,col))
    sampled++
    if(b.list.length)spans.push([id,stamp,r[2],r[3],r[4],r[6],r[7],b.list])
  }
  if(spans.length)console.log(JSON.stringify([key,spans]))
  sent+=spans.length
  if(++sheets%32===0)console.error(key,index,sheets,count,sampled,sent,(Date.now()-start)/1000)
}
console.error({count,sampled,sent,sheets,ms:Date.now()-start})
