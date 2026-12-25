// node test/flat-sheds.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {corners,edges,openingHeight,housePeak} from '../src/auckland/roofs.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {flatSheds,applyFlatSheds,fitPackedEaves} from '../src/auckland/architecture-eaves.js'
import {flatShedPages} from '../src/auckland/architecture-flat-shed-data.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {homes} from '../src/auckland/homes.js'
import storage from '../src/auckland/architecture-storage-data.js'
import {storageCheck} from './storage-clearance.mjs'
import {yardStamp} from '../src/auckland/architecture-yard-opening.js'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
const {get,area,world}=district()
const records=JSON.parse(readFileSync(new URL('../scripts/auckland/flat-shed-references.json',import.meta.url)))
const audit=new Map(records.map(r=>[r[1],r]))
const counts={buildings:0,bays:0,checks:0,before:0,after:0,meshes:0,packed:0}
const extra={gables:0,mono:0,checks:0,before:0,after:0,held:0,prior:0,current:0}
const signed=(p,n,axis,k)=>(p[n*axis+k]|p[n*(axis+1)+k]<<8)<<16>>16
for(const key of Object.keys(flatShedPages)){
  const [i,j]=key.split('_').map(Number)
  const s=get(key)
  const url=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const offset=16+raw.readUInt32LE(8)*14,n=raw.readUInt32LE(offset)
  const p=raw.subarray(offset+8)
  const city=outlook(raw).city,used=new Uint8Array(city.position.length/3)
  for(const k of city.index)used[k]=1
  for(const q of flatSheds(i,j).values()){
    const {id,first,end}=q
    const r=s.b.find(a=>a[0]===id)
    assert(r&&r[6]===9&&r.length===9&&r[4]===r[3]&&r[8]===0,String(id))
    const row=audit.get(id)
    assert.equal(row[0],key)
    const [,,wall,peak,target,nfit,tilt,residual,controls,before,after,extension]=row
    audit.delete(id)
    assert.equal(r[3],target)
    assert(nfit>=7&&tilt<=84&&residual<=188&&controls.length>=2,String(id))
    const old=r.slice()
    old[3]=wall
    old[4]=peak
    old[8]=extension?.[0]??2
    for(const index of [1,2,3,4,6,7,8,12]){
      const stale=old.slice()
      if(index===1){stale[1]=old[1].slice();stale[1][0]++}
      else if(index===12)stale[12]=[10]
      else stale[index]++
      const original=stale.slice()
      applyFlatSheds(i,j,[stale])
      assert.deepEqual(stale,original)
    }
    const m={id,s,r,...pathBounds(r[1],.1,s.x,s.z)}
    area(m.x,m.z,60)
    const outline=corners(r[1],s),lines=edges(outline)
    const prior=old.slice()
    prior[4]=10*housePeak(old,outline,lines)
    const height=openingHeight({...m,r:prior},lines)
    function score(points,group){
      let a=0,b=0
      for(const [u,v,y] of points){
        assert.equal((3*u+v)%5,group)
        const x=s.x+u+.5,z=s.z+v+.5
        a+=Math.abs(r[2]*100+Math.round(1000*height(x,z))-y)
        b+=Math.abs((r[2]+target)*100-y)
      }
      return [a,b]
    }
    const [a,b]=score(controls,0)
    if(extension){
      const [style,held,prior,current]=extension
      assert(id>0&&held.length>=2&&target<=peak-8)
      assert(style===3||style===2&&lines.length>4)
      assert(Math.max(...lines.map(e=>e.w))>=4.16)
      assert.deepEqual(score(held,4),[prior,current])
      if(style===2)extra.gables++
      else extra.mono++
      extra.checks+=controls.length
      extra.before+=a
      extra.after+=b
      extra.held+=held.length
      extra.prior+=prior
      extra.current+=current
    }
    assert.equal(a,before,String(id))
    assert.equal(b,after,String(id))
    assert(b<=controls.length*143&&a-b>=controls.length*136,String(id))
    counts.before+=a
    counts.after+=b
    counts.checks+=controls.length
    const y=(r[2]+target)*.1
    const base=r[2]*.1-6.86
    assert(!fitPackedEaves({...q,hash:(q.hash+1)>>>0},p,n,null,null))
    for(let k=first;k<end;k++){
      assert(used[k])
      const at=3*k
      assert.equal(city.position[at],signed(p,n,0,k))
      assert.equal(city.position[at+2],signed(p,n,4,k))
      const priorY=signed(p,n,2,k)/32
      const goal=Math.abs(priorY-base)<.018?base:y
      assert(Math.abs(city.position[at+1]/32-goal)<.048,id+' packed height')
      counts.packed++
    }
    const original=frontage({region:world},{...m,r:old},lines)
    const record=storage.get(id)
    let expected=original
    if(record){
      assert(original.garage&&record[1]===-3)
      storage.delete(id)
      let unmodified
      try{unmodified=frontage({region:world},m,lines)}
      finally{storage.set(id,record)}
      assert.equal(yardStamp(m,unmodified),record[0])
      const a=original.garage,v=unmodified.garage
      assert(Math.hypot(v.x-a.x,v.z-a.z)<=.02&&Math.abs(v.w-a.w)<=.06)
      const error=storageCheck(world,m,a,record)
      assert(!error,id+' '+error)
      expected=frontage({region:world},m,lines)
      assert(!expected.garage&&expected.service?.paired)
    }
    for(const level of [0,1,2]){
      const batch=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(batch)
      const f=frontage(batch,m)
      for(const kind of ['garage','service']){
        const o=expected[kind],v=f[kind]
        assert.equal(!!v,!!o,String(id))
        if(o)assert(Math.hypot(v.x-o.x,v.z-o.z)<=.02&&Math.abs(v.w-o.w)<=.06,String(id))
      }
      const packet=batch.finish()
      if(f.garage&&level<2)assert(clearShutter(packet,m,f.garage),'covered shutter '+id)
      let top=-Infinity
      for(const part of packet.parts){
        assert(part.p.every(Number.isFinite))
        if(part.id!=='archIron'&&part.id!=='panTiles'&&part.id!=='roof')continue
        for(let k=1;k<part.p.length;k+=3)top=Math.max(top,part.p[k])
      }
      assert(Math.abs(top-y)<.047,id+' near '+[level,top,y,packet.parts.map(a=>a.id)])
      counts.meshes++
    }
    if(expected.garage)counts.bays++
    counts.buildings++
  }
}
assert(!audit.size)
assert(extra.gables&&extra.mono)
console.log({extra})
console.log({...counts,before:counts.before/counts.checks,after:counts.after/counts.checks})
