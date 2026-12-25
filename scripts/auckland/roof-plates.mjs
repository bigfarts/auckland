// Walk and independent direct skyline plans for roof-plates.py.
// Run at the project root. See roof-plates.md for the evidence checks.
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {surveyBuildings} from '../../src/auckland/architecture-registration.js'
import {district} from '../../test/district.mjs'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {stationRoof} from '../../src/auckland/station-plans.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {identitySite} from '../../src/auckland/architecture-identity.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {plateStamp} from '../../src/auckland/architecture-plate-plan.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {upperFloors} from '../../src/auckland/architecture-towerlines.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {pathBounds} from '../../src/auckland/world.js'
import {corners} from '../../src/auckland/roofs.js'

// Build the exact same project and disable only this roof data in a
// separate process. Do not compare two different versions of the city.
if(process.argv[2]==='--before'){
  const {plateSites}=await import('../../src/auckland/architecture-plate-data.js')
  const {measureSheet}=await import('./mesh-heights.mjs')
  for(const key in plateSites)delete plateSites[key]
  // Optional initial plate table isolates only the laser refinement.
  if(process.argv[4])Object.assign(plateSites,
    JSON.parse(readFileSync(process.argv[4],'utf8').split('export const plateSites=')[1]))
  const atlas=district(),pages=new Map()
  for(const line of readFileSync(process.argv[3],'utf8').trim().split('\n')){
    const row=JSON.parse(line)
    if(!pages.has(row.key))pages.set(row.key,[])
    pages.get(row.key).push(row)
  }
  for(const rows of pages.values())for(const result of measureSheet(atlas,rows)){
    process.stdout.write(JSON.stringify(result)+'\n')
  }
}else catalogue()

function read(name){
  const file='Auckland-data/'+name+'.js'
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}

function catalogue(){
  // Reserve dedicated architecture and station builders. Their distinct
  // structures, openings and coverage may rely on a particular elevation.
  const dedicated=new Set()
  for(const name of readdirSync('src/auckland')){
    if(!/^(architecture-|airport|university|station-|glenfield|ferry-|port-|outlook-build|homes).*\.js$/.test(name)||
       /-data\.js$/.test(name))continue
    const code=readFileSync('src/auckland/'+name,'utf8')
    for(const [,id] of code.matchAll(/(?:[=,({\[\s:])(-?\d{7,12})(?=[, }\])\n&|;:])/g))dedicated.add(+id)
  }

  const {skyline}=JSON.parse(read('skyline'))
  const atlas=district()
  for(const [i,j,rows] of skyline){
    const key=i+'_'+j
    const s=atlas.get(key)
    const walk=new Map(s.b.map(r=>[r[0],r]))
    for(const far of surveyBuildings(i,j,rows)){
      const id=far[0],r=walk.get(id)
      if(!r||Array.isArray(far[9])||![3,4,5,6,7,8].includes(r[6])||r[3]!==r[4]||r[8]||
        r[12]?.length||r[14]?.length||dedicated.has(id)||bridgeClearances.has(id)||stationRoof(id)||
        identitySite(r)||publicShell(r)||crownProfiles(r)||plateStamp(r)!==plateStamp(far))continue
      const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)},p=profile(m)
      if(p.special||p.hall||landmark(m.x,m.z,id)||terrace(m))continue
      const levels=r[10]||[]
      if(upperFloors(s,p,r[3]*.1,levels).length!==levels.length)continue
      // Keep the archival tier indices but fit on the actual drawn ring.
      const shape=path=>corners(path,s).flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
      const source=r.slice()
      source[1]=shape(r[1])
      source[10]=levels.map(([h,path])=>[h,shape(path)])
      source[11]=(r[11]||[]).map(shape)
      // Other solids can override a ray in the distant city. Include
      // owners from adjacent sheets and preserve their courtyards.
      const radius=Math.max(m.c-m.a,m.d-m.b)*.5+1
      atlas.area(m.x,m.z,radius+180)
      const neighbours=[]
      for(const v of atlas.world.houses(m.x,m.z,radius,true)){
        if(v.id===id||v.c<=m.a||v.a>=m.c||v.d<=m.b||v.b>=m.d)continue
        neighbours.push([v.r[1],...v.r[11]||[]].map(path=>corners(path,v.s).flatMap(
          ([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])))
      }
      console.log(JSON.stringify({key,id,r:source,stamp:structureStamp(r),hash:plateStamp(r),neighbours}))
    }
  }
}
