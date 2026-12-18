// Test the actual quayside triangles against each walk, including both
// sides of routes split between the floating and fixed deck layers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {wharfPaths} from './wharf-paths.mjs'
import {decodeDeck,deckIndex} from '../src/auckland/quay-access.js'
import {landingDecks,landingLevel,landingBlocked} from '../src/auckland/ferry-landing.js'
import {onewaBlocked} from '../src/auckland/onewa-levels.js'
import {buildPier} from '../src/auckland/quays.js'
import {wharfWalk} from '../src/auckland/terrain-wharves.js'

function survey(name){
  const src=readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8')
  return JSON.parse(gunzipSync(Buffer.from(src.split('"')[3],'base64')))
}
const {world,area}=district()
const decks=survey('docks').decks.map(decodeDeck)
decks.push(...landingDecks(decks))
const dock=deckIndex(decks)
const replaced=new Set(survey('bridges').filter(row=>wharfWalk(row[0])).map(row=>row[0]))
for(const bucket of world.bridges.owners.values())for(const {route} of bucket){
  assert.ok(!replaced.has(route.id),'second projected floor '+route.id)
}

// Cast only against the upward-facing top of each plank or apron.
// Keep a small tolerance at the water-side edge of the triangles.
function surface(path){
  const xs=path.map(p=>p[0]),zs=path.map(p=>p[1])
  const x=Math.min(...xs),z=Math.min(...zs),a=Math.max(...xs),c=Math.max(...zs)
  const nearby=decks.filter(m=>m.a<a+42&&m.b<c+42&&m.c>x-42&&m.d>z-42)
  const mesh=buildPier({x,z,decks:nearby,level:1,walls:[],marks:[],cranes:[],lights:[],cargo:[],ships:[]})
  const hits=[]
  for(const {id,p,i,n} of mesh.parts){
    if(id!=='landing'&&id!=='boards')continue
    for(let k=0;k<i.length;k+=3){
      const s=3*i[k],t=3*i[k+1],u=3*i[k+2]
      if(n[s+1]<90)continue
      const X=x+p[s],Y=p[s+1],Z=z+p[s+2]
      const dx=p[t]-p[s],dz=p[t+2]-p[s+2],ex=p[u]-p[s],ez=p[u+2]-p[s+2]
      const det=dx*ez-dz*ex
      if(Math.abs(det)<1e-6)continue
      const dy=p[t+1]-Y,ey=p[u+1]-Y
      hits.push((x,z)=>{
        const f=((x-X)*ez-(z-Z)*ex)/det,g=(dx*(z-Z)-dz*(x-X))/det
        if(f>=-.0001&&g>=-.0001&&f+g<=1.0001)return Y+f*dy+g*ey
      })
    }
  }
  return (x,z,y)=>hits.some(hit=>Math.abs(hit(x,z)-y)<.012)
}

let probes=0,overWater=0,step=0
for(const [id,path] of Object.entries(wharfPaths)){
  const [[X,Z]]=path
  area(X,Z,Math.max(...path.map(([x,z])=>Math.hypot(x-X,z-Z)))+80)
  const check=surface(path)
  let last
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[u,v]=path[j]
    const count=Math.ceil(Math.hypot(u-a,v-b)/.084)
    for(let k=j===1?0:1;k<=count;k++){
      const x=a+(u-a)*k/count,z=b+(v-b)*k/count
      const g=world.terrain(x,z),deck=dock(x,z)
      const board=landingLevel(x,z)??(deck!=null&&g<=deck+.16?deck:null)
      const y=board??g+.132
      if(board!=null){
        // stripLevel has a 16 mm numerical collar at each seam.
        const solid=check(x,z,y)||[-.017,0,.017].some(a=>[-.017,0,.017].some(b=>check(x+a,z+b,y)))
        assert.ok(solid,'missing deck under '+[id,x,z,y])
        overWater++
      }
      const gap=last==null?0:Math.abs(y-last)
      assert.ok(gap<.084,'height step '+[id,x,z,last,y])
      step=Math.max(step,gap)
      assert.ok(!landingBlocked(x,z)&&!onewaBlocked(x,z),'railing across '+[id,x,z])
      assert.ok(!world.bridges.at(x,z,g,last??null),'duplicate bridge over '+[id,x,z])
      last=y
      probes++
    }
  }
}
console.log('Wharf approaches',Object.keys(wharfPaths).length,'paths',probes,'positions',overWater,'supported',replaced.size,'replaced',step.toFixed(3),'m max step')
