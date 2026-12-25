// Generate linked high/low mono-pitch homes over an empty survey site.
// Absolute roof equations cross the entire run. Ground datum, entrances,
// inferred party walls and civic IDs remain separate at every unit.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {canopyCRC} from '../../src/auckland/canopy-changes.js'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {slopePages} from '../../src/auckland/architecture-shared-slope.js'
import {vicinityStamp} from '../../src/auckland/architecture-passage-stamp.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {pathBounds,hash,within,nearSegment} from '../../src/auckland/world.js'
import {roofColour} from '../../src/auckland/homes.js'
import {withSeed} from '../../src/mesh.js'
import controls from './shared-slope.json' with {type:'json'}

const read=(type,key)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../../Auckland-data/'+type+'/'+key+'.js',import.meta.url),'ascii'
).split('"')[3],'base64'))
const fixed=v=>+v.toFixed(6)
function ring(a,b,l,r){
  return [[[a,l],[b,l]],[[b,l],[b,r]],[[b,r],[a,r]],[[a,r],[a,l]]]
}

export function sections(s,q){
  const {frame:[x,z,angle],stations,through,high,low,highWings,lowWings,roofRGB}=q
  const c=+Math.cos(angle*Math.PI/180).toFixed(10),d=+Math.sin(angle*Math.PI/180).toFixed(10)
  const base=[s.x+x,s.z+z,c,d]
  const world=(u,v)=>[Math.round(10*(x+c*u-d*v)),Math.round(10*(z+d*u+c*v))]
  const rgb=roofRGB.reduce((p,t)=>p*256+t,0)
  const [,,top,rainA,front]=high,[,,split,rainB,rear]=low
  assert(through.length+1===stations.length&&top>split&&front<split&&split<rear)
  assert(high[1]>0&&low[1]<0&&rainA<front&&rear<rainB)
  const homes=[]
  function home(entry,l,r,a,b,face,make){
    const [id,datum,station]=entry
    const path=[...world(r,a),...world(l,a),...world(l,b),...world(r,b)]
    const roofs=[],joints=[]
    function slope(plane,left,right,start,stop,exposed){
      const box=[left,right,-stop,-start]
      const trim=ring(...box).filter((_,k)=>exposed.includes(k))
      const def=[fixed(plane[0]-datum*.1),0,-plane[1]]
      roofs.push([box,[def],null,trim])
      return roofs.length-1
    }
    const edge=make(slope,joints)
    const heights=roofs.flatMap(([[,,a,b],[[h,,k]]])=>[h+a*k,h+b*k])
    assert(Math.min(...heights)>5.3&&Math.max(...heights)<10.5)
    const wall=Math.floor(Math.min(...heights)*10),peak=Math.round(Math.max(...heights)*10)
    const plan=[id,path,datum,wall,peak,rgb,2,2,3]
    const m={...pathBounds(path,.1,s.x,s.z),id,s,r:plan}
    const paint=withSeed(hash(m.x,m.z,id),()=>{
      const tone=roofColour(rgb)
      const p=finishes(m,'terrace',tone,true)
      return [tone,p.body,p.salt,p.brick?15:12]
    })
    const [px,pz]=world(face===0?station:face===1?l:r,face===0?a:station)
    const middle=path.slice(2*face,2*face+2)
    const [ab,ad]=path.slice((2*face+2)%8)
    const width=Math.hypot(ab-middle[0],ad-middle[1])
    const centre=((px-middle[0])*(ab-middle[0])+(pz-middle[1])*(ad-middle[1]))/width
    assert(centre>5&&centre<width-5)
    const sharedWalk=[face,Math.round(Math.max(8.9-width/2,Math.min(width/2-8.9,centre-width/2))*10)]
    const sections={base,roofs,joints,levels:2,material:'archIron',sharedWalk}
    if(joints.length)sections.underlap=[]
    const wing={id,stamp:pitchStamp(plan),edge,sections}
    homes.push([...plan,paint,null,wing])
  }
  for(const [i,entry] of through.entries()){
    const l=stations[i],r=stations[i+1]
    home(entry,l,r,front,rear,0,(slope,joints)=>{
      slope(high,l,r,rainA,top,[0,2])
      slope(low,l,r,split,rainB,[0])
      joints.push([0,1,l,-split,r,-split])
      return [0,[0,1],1,[0,1]]
    })
  }
  for(const left of [true,false])for(const street of [true,false]){
    const [L,l,R,r,v,t]=street?highWings:lowWings
    const end=left?stations[0]:stations.at(-1)
    const a=left?L:end,b=left?end:R
    const face=street?0:left?1:3
    const cap=left?3:1,other=left?1:3
    assert(a<b&&L<l&&R>r)
    const entry=(street?q.front:q.back)[left?0:1]
    home(entry,left?l:end,left?end:r,street?t:split,street?split:t,face,slope=>{
      if(street){
        assert(v<rainA&&v<t)
        slope(high,a,b,rainA,top,[0,cap])
        slope(high,a,b,v,rainA,[2,cap,other])
      }else{
        assert(v>rainB&&v>t)
        slope(low,a,b,split,rainB,[cap])
        slope(low,a,b,rainB,v,[0,cap,other])
      }
      return street?[1,0,0,0]:[0,0,1,0]
    })
  }
  return homes
}

function empty(s,home){
  const [id,p]=home
  for(const [n,q] of s.b)for(const [a,b] of [[p,q],[q,p]]){
    assert.notEqual(n,id)
    for(let k=0;k<a.length;k+=2){
      assert(!within(b,a[k],a[k+1],1))
      for(let j=0,i=b.length-2;j<b.length;i=j,j+=2)
        assert(nearSegment(a[k],a[k+1],b[i],b[i+1],b[j],b[j+1])>225)
    }
  }
  const hits=s.d.filter(([x,z])=>within(p,x,z,.1))
  assert.equal(hits.length,1)
  const [[x,z]]=hits
  assert.equal(id,-(640e9+(s.i+128)*5e8+(s.j+128)*15e5+Math.round(x)*1200+Math.round(z)))
}

for(const k of Object.keys(slopePages))delete slopePages[k]
const table={},seen=new Set()
for(const q of controls){
  const key=q.sheet,data=read('sheets',key),raw=read('outlook',key)
  const s=unpackSheet(data,false,read('roofs',key)),bare=unpackSheet(data,false)
  const homes=sections(s,q)
  for(const home of homes){
    assert(!seen.has(home[0]))
    seen.add(home[0])
    empty(s,home)
  }
  // Sign all addresses in one go. No partial row if nearby data changes.
  const stamp=vicinityStamp(s,homes,3)
  assert.equal(stamp,vicinityStamp(bare,homes,3))
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const first=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(first),size=raw.readUInt32LE(first+4)
  const crc=canopyCRC(raw.subarray(first+8,first+8+n*6))
  assert.deepEqual([stamp,n,size,crc],q.guard,key)
  table[key]??=[n,size]
  table[key].push([[],homes,stamp,0,crc])
}
const js='// Generated by scripts/auckland/shared-slope.mjs from 2024 LINZ elevation and roof controls.\n'+
  'export const slopePages={\n'+Object.entries(table).map(([k,q])=>'  '+JSON.stringify(k)+':'+JSON.stringify(q)).join(',\n')+'\n}\n'
if(process.argv[2])writeFileSync(process.argv[2],js)
else assert.equal(js,readFileSync(new URL('../../src/auckland/architecture-shared-slope.js',import.meta.url),'utf8'))
console.log({sites:controls.length,dwellings:seen.size})
