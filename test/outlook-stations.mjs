// node test/outlook-stations.mjs
// Validate both the public boarding line and the actual packed skyline.
// A match requires the same street-block owner as the detailed deck.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {outlook} from '../src/auckland/outlook-build.js'
import {stationOutlook,stationSheet} from '../src/auckland/outlook-stations.js'
import {platforms,groundPoint} from '../src/auckland/station-index.js'
import {platformDeck} from '../src/auckland/station-deck.js'
import {southernLinks} from '../src/auckland/station-drury-access.js'
import {stationRanges} from '../src/auckland/outlook-station-ranges.js'

const raw=(i,j)=>gunzipSync(Buffer.from(readFileSync(new URL(
  '../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const wanted=new Map(),pages=new Map()
const stats={decks:0,boarding:0,lifts:0,sheets:0,vertices:0,max:0,retired:0}
function requirePoint(s,u,v,x,y,z){
  const [a,c]=groundPoint(s,u,v),[X,Z]=groundPoint(s,x,z)
  const key=Math.floor(a/1200)+'_'+Math.floor(c/1200)
  const q=[Math.floor(a/60),Math.floor(c/60),...[X,y,Z].map(p=>Math.round(Math.fround(p)*32))].join()
  if(!wanted.has(key))wanted.set(key,new Set())
  wanted.get(key).add(q)
}
for(const s of platforms){
  if(s.enclosed||s.trench)continue
  stats.decks++
  const i=Math.floor(s.x/1200),j=Math.floor(s.z/1200)
  for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
    if(stationSheet(x,z))pages.set(x+'_'+z,[x,z])
  }
  let cell
  platformDeck({
    level:2,line(){},
    covers(x,z){
      cell=[(x-s.x)*s.tx+(z-s.z)*s.tz,(z-s.z)*s.tx-(x-s.x)*s.tz]
      return true
    },
    face(type,col,...args){
      if(type!=='stationDeck')return
      stats.boarding++
      for(const p of args.slice(0,4))requirePoint(s,...cell,...p)
    }
  },s)
  if(!s.order)for(const d of southernLinks)if(d.name===s.name){
    for(const [u,v,h,w,depth] of d.lifts){
      requirePoint(s,u,v,u-(depth+.17)*.5,d.y+3.75,v-(w+.17)*.5)
      stats.lifts++
    }
  }
}
for(const [key,[i,j]] of pages){
  let vertices=0
  stationOutlook({
    cell(x,z){
      assert.equal(Math.floor(x/1200),i)
      assert.equal(Math.floor(z/1200),j)
    },
    face(type,col,a,b,c,d){
      assert(Number.isFinite(col))
      for(const q of [a,b,c,d])if(q){
        assert(q.every(Number.isFinite))
        assert(Math.abs(q[0]-i*1200-600)<668)
        assert(Math.abs(q[2]-j*1200-600)<668)
        vertices++
      }
    },
    line(...args){
      assert(args.every(Number.isFinite))
      vertices+=16
    }
  },i,j,stationSheet(i,j))
  if(!vertices)continue
  assert(vertices<18000,'Oversize station sheet '+key)
  stats.sheets++
  stats.vertices+=vertices
  stats.max=Math.max(stats.max,vertices)
  const data=raw(i,j),native=data.readUInt32LE(16+14*data.readUInt32LE(8))
  const {position,owner,index}=outlook(data,false).city
  const offset=16+14*data.readUInt32LE(8),length=data.readUInt32LE(offset+4)
  const packed=data.subarray(offset+8)
  const old=stationRanges(i,j,packed,native,length,null)
  if(old){
    stats.retired+=old.length
    assert.equal(stationRanges(i,j,packed,native,length+1,null),null)
    const retired=new Uint8Array(native)
    const drawn=new Set(index)
    for(const {first,end} of old){
      retired.fill(1,first,end)
      for(let k=first;k<end;k++)assert(!drawn.has(k),key+' stale station vertex '+k)
      const changed=Buffer.from(packed)
      changed[first]^=1
      assert(!stationRanges(i,j,changed,native,length,null)?.some(q=>q.first===first))
    }
    // Every removed triangle must be entirely inside its own building.
    let prev=0
    for(let k=0;k<length;k+=3){
      const tri=[0,1,2].map(j=>prev+=packed.readInt8(16*native+k+j))
      assert(tri.every(v=>retired[v]===retired[tri[0]]))
    }
  }
  // Every owner and index must survive appending to a full building
  // sheet even when the new mesh crosses a 16-bit index boundary.
  const first=position.length/3-vertices
  assert(first>=native,'Missing geometry on '+key)
  const requested=wanted.get(key)
  const used=new Uint8Array(vertices)
  for(const k of index)if(k>=first){
    assert(k<position.length/3)
    used[k-first]=1
  }
  assert(used.every(Boolean),'Missing vertices on '+key)
  for(let k=first;k<first+vertices;k++){
    const x=owner[2*k],z=owner[2*k+1]
    assert.equal(Math.floor(x/20),i)
    assert.equal(Math.floor(z/20),j)
    requested?.delete([x,z,position[k*3]+32*(1200*i+600),position[k*3+1],position[k*3+2]+32*(1200*j+600)].join())
  }
}
for(const [key,points] of wanted)assert(!points.size,key+' missing '+points.size+' vertices '+[...points].slice(0,2))
assert(stats.decks>=60&&stats.boarding>2500&&stats.lifts===4)
console.log(stats)
