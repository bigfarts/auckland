// Verify joined chords, page invalidation, reversible alignment and
// the complete entrance/fixture pass at both walking detail levels.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaryRuns,boundaries,frontageFences,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {clearDivisions,trimCurve} from '../src/auckland/streetscape-open.js'
import {localEdge,freeIntervals} from '../src/auckland/streetscape-lot-lines.js'
import {nearSegment} from '../src/auckland/world.js'
import pages from '../src/auckland/streetscape-curve-data.js'

const counts={chords:0,intervals:0,whole:0}
for(const key of Object.keys(pages)){
  const [i,j]=key.split('_').map(Number)
  const url=new URL('../Auckland-data/parcels/'+key+'.js',import.meta.url)
  const parcels=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const cuts=clearDivisions({i,j,parcels},true)
  assert(cuts?.size,key)
  for(const [k,row] of cuts){
    assert.equal(parcels[k+8],1)
    assert(parcels[k+9]>=1&&parcels[k+9]<=3)
    const len=.05*Math.hypot(parcels.readInt16LE(k)-parcels.readInt16LE(k+4),
      parcels.readInt16LE(k+2)-parcels.readInt16LE(k+6))
    let end=-1
    for(let t=0;t<row.length;t+=2){
      const a=row[t],b=Math.min(len,row[t+1])
      assert(a>end&&b-a>=3.099&&b<=len&&a>=0)
      if(!a&&b===len)counts.whole++
      counts.intervals++
      end=b
    }
    counts.chords++
  }
  const byte=cuts.keys().next().value
  parcels[byte]^=1
  assert(!clearDivisions({i,j,parcels},true))
}
assert.deepEqual(counts,{chords:12561,intervals:12868,whole:5878})

// A measured gap begins at x=1 and ends at the chord end x=6. The
// existing driveway at x=-2 and a parallel return must stay unchanged.
for(const direction of [1,-1])for(const keep of [false,true]){
  const e=localEdge(null,0,0,direction,0)
  const gaps=freeIntervals(e,-7,7)
  gaps.cut(-2*direction-.5,-2*direction+.5)
  const links=[0,.11].map(z=>({ax:-5,az:z,bx:6,bz:z,tx:1,tz:0,length:11,
    curve:z?[0,Infinity]:[6,Infinity]}))
  const pieces=[...gaps.result()]
  const q={lot:{guide:{height:keep?1.6:0}},f:{}}
  trimCurve(q,e,links,pieces,gaps,()=>true)
  const physical=pieces.map(pair=>pair.map(t=>t*direction).sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0])
  assert.deepEqual(physical,keep?[[-7,-2.5],[-1.5,7]]:[[-7,-2.5],[-1.5,1],[6,7]])
}

function capture(x,z,level){
  const {world,area}=district()
  area(x+30,z+30,320)
  const b=new District(world,x,z,60,level,1)
  const paths=accessPaths(b,15).map(p=>[p.ax,p.az,p.bx,p.bz,p.half])
  const walls=boundaryRuns(b,0),dry=frontageFences(b,0),fixtures=frontageFixtures(b,0)
  boundaries(b,survey(b,31))
  const letters=b.labels.filter(l=>l[0]?.type==='house').map(l=>l[0].msg).sort()
  return {paths,walls,dry,fixtures,letters,solids:b.obstacles}
}

function blocked(solids,x,z){
  for(const [a,c,u,v,yaw] of solids){
    const dx=x-a,dz=z-c
    if(Math.abs(dx)>u+v+.32||Math.abs(dz)>u+v+.32)continue
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    if(Math.abs(dx*cos-dz*sin)<u+.32&&Math.abs(dx*sin+dz*cos)<v+.32)return true
  }
  return false
}

const cells=[[6300,13020],[11340,12120],[15060,9180],[11160,12600],[7380,5820],
  [-12360,1680],[-6840,-27600],[16620,26340]]
const total=walls=>walls.reduce((n,w)=>n+Math.hypot(w.bx-w.ax,w.bz-w.az),0)
const sample={metres:0,paths:0,clear:0,labels:0}
for(const [x,z] of cells)for(const level of [0,1]){
  const saved={...pages}
  for(const key of Object.keys(pages))delete pages[key]
  const old=capture(x,z,level)
  Object.assign(pages,saved)
  const now=capture(x,z,level)
  assert.deepEqual(old.paths,now.paths)
  assert.deepEqual(old.dry,now.dry)
  assert.deepEqual(old.fixtures,now.fixtures)
  assert.deepEqual(old.letters,now.letters)
  sample.labels+=now.letters.length
  for(const p of now.walls){
    assert(old.walls.some(q=>p.kind===q.kind&&p.height===q.height&&
      nearSegment(p.ax,p.az,q.ax,q.az,q.bx,q.bz)<1e-8&&
      nearSegment(p.bx,p.bz,q.ax,q.az,q.bx,q.bz)<1e-8))
  }
  sample.metres+=total(old.walls)-total(now.walls)
  for(const [a,c,u,v] of now.paths){
    sample.paths++
    const n=Math.ceil(Math.hypot(u-a,v-c)/.12)
    for(let j=0;j<=n;j++){
      const px=a+(u-a)*j/n,pz=c+(v-c)*j/n
      if(blocked(old.solids,px,pz))continue
      assert(!blocked(now.solids,px,pz),'Closed approach at '+[px,pz])
      sample.clear++
    }
  }
}
sample.metres=Math.round(sample.metres)
assert(sample.metres>300&&sample.clear>10000&&sample.labels>15)
console.log('Open fronts along linked chords',counts,sample)
