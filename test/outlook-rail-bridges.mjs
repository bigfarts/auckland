// node test/outlook-rail-bridges.mjs
// Read every AKV2 page touched by a measured above-ground rail bridge.
// Both rail heads, both girder lips and every cleared pier must land in
// the same 60 m owner as the level-2 track mesh at the 1/32 m precision.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {outlook} from '../src/auckland/outlook-build.js'
import {stationSheet,stationOutlook} from '../src/auckland/outlook-stations.js'
import {tracks} from '../src/auckland/streetscape-tracks-data.js'
import {trackIndex,trackPoint,BRIDGE,TRAM,TUNNEL,COVER,SERVICE} from '../src/auckland/streetscape-track-grade.js'
import {stationTrack} from '../src/auckland/station-index.js'
import {railPiers} from '../src/auckland/outlook-rail-piers.js'

const report={sheets:0,bridges:0,spans:0,supports:0,metres:0,vertices:0,peak:0,empty:0}
const aligned=p=>Math.round(Math.fround(p)*32)
const wanted=new Set(),sources=new Set(),matched=new Set()
for(const key of Object.keys(tracks)){
  const [i,j]=key.split('_').map(Number),X=i*1200,Z=j*1200
  const site=trackIndex({i,j,x:X,z:Z})
  for(const e of site.sections){
    if(!(e.mask&BRIDGE)||e.mask&(TRAM|SERVICE|TUNNEL|COVER)||stationTrack(e))continue
    const n=Math.ceil(e.len/9.584)
    for(let k=0;k<n;k++){
      const a=trackPoint(e,k/n),c=trackPoint(e,(k+1)/n)
      const x=(a.x+c.x)*.5,z=(a.z+c.z)*.5,y=(a.y+c.y)*.5
      if(Math.floor(x/1200)!==i||Math.floor(z/1200)!==j)continue
      const own=[Math.floor(x/60),Math.floor(z/60)]
      const add=(p,v,h)=>wanted.add([...own,aligned(p.x+p.nx*v),aligned(p.y+h),aligned(p.z+p.nz*v)].join())
      for(const p of [a,c])for(const k of [-1,1]){
        add(p,k*.5675-.051,.328)
        add(p,k*1.94,.101)
      }
      const tag=[x,z,y].map(v=>Math.round(v*100)).join('/')
      if(railPiers[tag]){
        matched.add(tag)
        // Cap and post are offset along the track, so test the actual
        // lower corner with its second horizontal component too.
        const u=x+a.nx*.87+a.nz*.565,v=z+a.nz*.87-a.nx*.565
        wanted.add([...own,aligned(u),aligned(y-.938-railPiers[tag]*.01-.407),aligned(v)].join())
      }
      report.spans++
      report.metres+=e.len/n
      sources.add(e.id)
    }
  }
  const sites=stationSheet(i,j)
  assert(!wanted.size||sites,'Missing bridge site '+key)
  if(!sites)continue
  let count=0
  stationOutlook({cell(){},face(m,c,a,b,d,e){count+=e?4:3},line(){count+=16}},i,j,sites)
  report.vertices+=count
  report.peak=Math.max(count,report.peak)
  if(!wanted.size)continue
  report.sheets++
  const source=readFileSync(new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url),'utf8')
  const raw=gunzipSync(Buffer.from(source.split('"')[3],'base64'))
  const n=raw.readUInt32LE(16+14*raw.readUInt32LE(8))
  if(!n)report.empty++
  const {index,owner,position}=outlook(raw,false).city
  for(const k of index)if(k>=n)wanted.delete([owner[k*2],owner[k*2+1],
    position[k*3]+32*(X+600),position[k*3+1],position[k*3+2]+32*(Z+600)].join())
  assert(!wanted.size,key+' missing '+wanted.size+' vertices including '+[...wanted][0])
}
report.bridges=sources.size
report.metres=Math.round(report.metres)
report.supports=matched.size
assert.equal(report.supports,Object.keys(railPiers).length)
assert(report.spans>450&&report.peak<18000)
console.log(report)
