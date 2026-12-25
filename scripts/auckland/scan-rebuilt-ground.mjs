// Extract the active buildings and obstacles at each completed replacement.
// Every position in the evidence packet is in sheet-local metres.
import {readFileSync} from 'node:fs'
import {driveFinish} from '../../src/auckland/streetscape-drive-finish.js'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {rebuiltPages} from '../../src/auckland/architecture-rebuilt-data.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {stepPlan} from '../../src/auckland/architecture-steps.js'
import {boundaryRuns,frontageFixtures} from '../../src/auckland/streetscape-fronts.js'
import {accessPaths,frontagePlan} from '../../src/auckland/streetscape-access.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {vergeLanes} from '../../src/auckland/streetscape-verge.js'
import {restoredWalks} from '../../src/auckland/streetscape-walkway.js'
import {gardenGroups} from '../../src/auckland/vegetation-shrubs.js'
import {roadsideHedges} from '../../src/auckland/vegetation-frontage.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {measuredStems} from '../../src/auckland/vegetation-measured.js'
import {pathBounds} from '../../src/auckland/world-math.js'
import {loadingStrips} from '../../src/auckland/streetscape-loading.js'
import {marginQuads} from '../../src/auckland/access-surface.js'
import {rebuiltCourts,houseCourts,innerCourts,stepLinks,sharedAprons} from '../../src/auckland/streetscape-house-courts.js'
import {parkingSurface} from '../../src/auckland/parking-surface.js'

const {get,world:w,area}=district()
// The optional input contains already measured strips beside mapped
// drives. Keep their neighbouring replacement terraces out of this pass.
const drives=process.argv[2]&&JSON.parse(readFileSync(process.argv[2]))
function* sites(s,key,page){
  if(!drives){
    for(const [,rows] of page.slice(2))yield {rows,rect:rows.map(r=>pathBounds(r[1],.1))}
    return
  }
  const reserved=new Set()
  for(const [,rows] of rebuiltPages[key]?.slice(2)||[])for(const r of rows)reserved.add(r[0])
  for(const [way,paving] of page){
    const lane=s.r.filter(r=>r[0]===way)
    if(lane.length!==1)continue
    const [r]=lane
    if(r[1]!==21||r[2]!==287||r[4]&6||r[4]>>10&3||parkingSurface(s).aisles[s.r.indexOf(r)])continue
    const finish=driveFinish(way,21,r[4],false)
    if(finish&&finish.mask!=='#00db08')continue
    const box=pathBounds(paving.flat(),.1)
    const rows=s.b.filter(r=>{
      const p=pathBounds(r[1],.1)
      return p.a<box.c+14&&p.c>box.a-14&&p.b<box.d+14&&p.d>box.b-14
    })
    if(rows.some(r=>reserved.has(r[0]))||!rows.some(r=>r[6]===1||r[6]===2))continue
    yield {way,rows,rect:[box]}
  }
}
for(const [key,page] of Object.entries(drives||rebuiltPages)){
  const s=get(key),{x:X,z:Z}=s
  for(const {way,rows,rect} of sites(s,key,page)){
    const ids=rows.map(r=>r[0])
    const centre=(a,c)=>(Math.min(...rect.map(p=>p[a]))+Math.max(...rect.map(p=>p[c])))*.5
    const cx=centre('a','c')+X,cz=centre('b','d')+Z
    const radius=24+Math.max(...rect.map(p=>Math.max(cx-X-p.a,p.c-cx+X,cz-Z-p.b,p.d-cz+Z)))
    area(cx,cz,radius+135)
    const b=new District(w,cx-radius,cz-radius,radius*2,0,1)
    const segment=({ax,az,bx,bz})=>[ax-X,az-Z,bx-X,bz-Z]
    const point=({x,z})=>[x-X,z-Z]
    const local=poly=>poly.map((v,i)=>v-(i%2?Z:X))
    const walls=[],entries=[],paths=[],lots=[],trees=[],obstacles=[],lanes=[],margins=[]
    for(const m of w.houses(cx,cz,radius+15,true)){
      walls.push([m.id,local(m.r[1].map((v,i)=>v*.1+(i%2?m.s.z:m.s.x)))])
      if(!ids.includes(m.id))continue
      if(way&&m.s!==s)continue
      const q=frontagePlan(b,m)
      const f=q?.f||frontage(b,m),st=f&&stepPlan(w,m,f)
      const e=st?.e
      const toe=st&&!st.turn&&!st.flights?st.depth+st.count*st.run:0
      const anchor=toe?[e.cx+e.nz*st.x+e.nx*toe-X,e.cz-e.nx*st.x+e.nz*toe-Z,e.nx,e.nz]:null
      entries.push([m.id,anchor,q?.paths?.length,!!(q?.yard||q?.observed),q?.road?.name,...(way?[m.r[6]]:[])])
    }
    if(ids.length!==entries.length)throw Error('Changed group '+ids[0])
    for(const r of w.segments(cx,cz,radius+12)){
      if(r.flags&6)continue
      lanes.push([...segment(r),r.half,r.k,r.id,r.name])
      for(const line of [...vergeLanes(r),...restoredWalks(w,r)])
        paths.push([...segment(line),line.half,'walk'])
    }
    for(const line of accessPaths(b,4)){
      if(!line.maskOnly)paths.push([...segment(line),line.half,line.drive?'drive':'private',line.walkEnd])
    }
    for(const k of [0,1,2])for(const line of lotLines(w,cx,cz,radius+4,k)){
      // A zero-height setback guide on the front of a parcel is not
      // a surveyed fence. Keep every physical boundary from both passes.
      if(k===0&&line.height===0&&!line.sideBands&&!line.apron&&!line.profile)continue
      lots.push([...segment(line),.04,k])
    }
    for(const line of boundaryRuns(b,4))obstacles.push([...segment(line),.16,'fence'])
    for(const p of frontageFixtures(b,4))trees.push([...point(p),p.r+.11,'post'])
    for(const p of correctedTrees(b))trees.push([...point(p),.55,'trunk'])
    for(const p of measuredStems(cx,cz,radius+3))trees.push([...point(p),.55,'stem'])
    for(const p of w.trees(cx,cz,radius+3))trees.push([...point(p),.65,'tree'])
    for(const p of [...gardenGroups(s),...roadsideHedges(s)]){
      if(Math.hypot(p.x-cx,p.z-cz)>radius*1.5+p.length)continue
      const [x,z]=point(p),dx=p.tx*p.length*.5,dz=p.tz*p.length*.5
      obstacles.push([x-dx,z-dz,x+dx,z+dz,p.width*.5||Math.abs(p.shift)+p.depth*.55,'hedge'])
    }
    marginQuads(b,3,(...pts)=>margins.push(local(pts)))
    // Exclude prior residential registrations while allowing this pass to replay.
    for(const layer of [houseCourts,innerCourts,stepLinks,sharedAprons,loadingStrips,...(way?[rebuiltCourts]:[])])
      for(const q of layer(s))if(q.a<cx-X+radius&&q.c>cx-X-radius&&q.b<cz-Z+radius&&q.d>cz-Z-radius)
        margins.push(q.p)
    const inRange=p=>{
      const {a,b,c,d}=pathBounds(p,.1,X,Z)
      return !(a>cx+radius||b>cz+radius||c<cx-radius||d<cz-radius)
    }
    for(const [kind,,,p] of s.l){
      if(kind<4||kind>10||kind===9||!inRange(p))continue
      for(let i=2;i<p.length;i+=2)
        obstacles.push([p[i-2]*.1,p[i-1]*.1,p[i]*.1,p[i+1]*.1,kind===7?1.06:.36,'barrier'])
    }
    for(const [,,p] of parkingSurface(s).sites)if(inRange(p))margins.push(p.map(v=>v*.1))
    for(const [k,,p] of s.a)if(k!==1&&k!==2&&k!==16&&inRange(p))margins.push(p.map(v=>v*.1))
    const output={key,way,ids,entries,centre:[cx-X,cz-Z],radius,walls,paths,lanes,lots,trees,obstacles,margins}
    console.log(JSON.stringify(output,(k,v)=>typeof v==='number'?+v.toFixed(4):v))
  }
}
