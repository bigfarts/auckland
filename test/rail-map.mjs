// The HUD has its own compact survey. Verify each end-to-end passenger
// service against that geometry without needing a renderer or the network.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {corridors,stationLines} from '../src/auckland/rail-map-data.js'
import {stationStrips} from '../src/auckland/station-data.js'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const rail=JSON.parse(gunzipSync(Buffer.from(read('Auckland-data/rail.js').split('"')[3],'base64')))
const platforms=JSON.parse(read('scripts/auckland/station-centres.json'))
const directions=new Map(),segments=new Set(),choices=new Map()
for(const [id] of rail.trips)choices.set(id,(choices.get(id)||0)+1)
for(const {lines,track} of corridors){
  assert.ok(track.length>1&&lines.length>0)
  assert.equal(lines.length,new Set(lines).size)
  let last
  for(let i=1;i<track.length;i++){
    const a=track[i-1],b=track[i],dx=b[0]-a[0],dz=b[1]-a[1]
    const length=Math.hypot(dx,dz)
    assert.ok(length>1)
    const key=[a.join(','),b.join(',')].sort().join('/')
    assert.ok(!segments.has(key),'Repeated alignment '+key)
    segments.add(key)
    if(last)assert.ok(dx*last[0]+dz*last[1]>length*.88,'Reversing map stub at '+a)
    last=[dx/length,dz/length]
  }
  for(const line of lines){
    if(!directions.has(line))directions.set(line,[])
    directions.get(line).push(track)
  }
}

function distance(x,z,tracks){
  let best=Infinity
  for(const track of tracks)for(let i=1;i<track.length;i++){
    const p=track[i-1],q=track[i]
    const u=x-p[0],v=z-p[1],a=q[0]-p[0],b=q[1]-p[1]
    const d=Math.min(1,Math.max(0,(a*u+b*v)/(a*a+b*b)))
    best=Math.min(best,(d*a-u)**2+(d*b-v)**2)
  }
  return Math.sqrt(best)
}

let checked=0
for(const [line,tracks] of directions){
  const links=new Map()
  function connect(a,b){
    if(!links.has(a))links.set(a,[])
    links.get(a).push(b)
  }
  for(const path of tracks){
    const from=path[0].join(','),to=path.at(-1).join(',')
    connect(from,to)
    connect(to,from)
  }
  const reached=new Set([links.keys().next().value])
  for(const node of reached)for(const next of links.get(node))reached.add(next)
  assert.equal(reached.size,links.size,'Disconnected '+line)
  const degree=[...links.values()].map(q=>q.length).filter(n=>n!==2).sort()
  assert.deepEqual(degree,line==='S-C'?[1,3]:[1,1],'Station loop and line ends '+line)
  for(let dir=0;dir<2;dir++){
    const candidates=[...choices.keys()].filter(i=>rail.patterns[i][0]===line&&rail.patterns[i][1]===dir)
    const [best]=candidates.sort((i,j)=>rail.patterns[j][3].length-rail.patterns[i][3].length||
      choices.get(j)-choices.get(i))
    for(const id of rail.patterns[best][3]){
      const [from,to,points]=rail.legs[id]
      for(const code of [from,to]){
        if(!platforms[code])continue
        assert.ok(stationLines[code].includes(line))
        assert.ok(stationLines[rail.labels[code][0]].includes(line))
      }
      for(const index of points){
        const [x,z]=rail.points[index]
        // Opposing bores are up to 51 m apart at Karanga-a-Hape.
        assert.ok(distance(x*.001,z*.001,tracks)<27,'Off corridor '+line+' at '+x+','+z)
        checked++
      }
    }
  }
}
for(const [key,title] of stationStrips)assert.deepEqual(stationLines[key],stationLines[title])
for(const [code,p] of Object.entries(platforms)){
  for(const line of stationLines[code])assert.ok(distance(p.x,p.z,directions.get(line))<27)
  assert.equal(stationLines[p.name].includes('HUIA'),['Pukekohe','Puhinui','The Strand'].includes(p.name))
}
assert.deepEqual(stationLines['New Lynn'],['E-W','O-W'])
assert.deepEqual(stationLines['Waitematā'],['E-W','S-C'])
assert.deepEqual(stationLines['Puhinui'],['E-W','S-C','HUIA'])
console.log('Rail map verified.',corridors.length,'corridors,',directions.size,'lines,',segments.size,'unique segments,',checked,'aligned vertices.')
