// Walk each fitted strip in both directions against the production
// height controller. Recheck the prior joins to any unmodified paths.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {toVilla} from '../src/auckland/archive.js'
import {Stream} from '../src/auckland/stream.js'
import {nearSegment} from '../src/auckland/world.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {footwayOffset,footwayWidth,vergeLanes} from '../src/auckland/streetscape-verge.js'
import commercial from '../src/auckland/streetscape-berm-offsets.js'
import walks,{kerbWalkSheets} from '../src/auckland/streetscape-kerb-walks.js'
import berms,{bermSheets} from '../src/auckland/streetscape-berm-paths.js'

const {world,area}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,groups:new Map(),traffic:{used:false},trains:{},marina:{},mat:{},
  gardenSteps:{at:()=>-Infinity},obstacles:new Map()
})
const entries=new Map(walks),seen=new Set(),joins=new Map()
assert.equal(entries.size,walks.length)
for(const [key,cm] of entries){
  assert(!commercial.has(key)&&cm>=102&&cm<=118)
  assert.equal(footwayOffset({id:Math.abs(key),k:7},Math.sign(key)),cm*.01)
}
// Signed offsets in cm from the 2024–25 Auckland urban orthophoto profiles.
// Include a two-sided road, a single signed correction, and both kerbs.
for(const [key,cm] of [[173705991,105],[-173705991,102],[39514705,118],
  [-31522148,118],[-1427414767,105]])assert.equal(entries.get(key),cm)
assert.equal(footwayOffset({id:39514705,k:7},-1),2.23)
// These formerly eligible routes would disconnect their corner or
// cross a very steep step. Keep their prior alignment.
for(const key of [-814870703,-93829106,528910424,23973579])assert(!entries.has(key))

// A planted berm separates these pale paths from the seal. Check both
// packed routes and decoded segments, including two sides of one road.
const widths=new Map()
for(const [key,cm,width] of berms){
  assert(!commercial.has(key)&&!entries.has(key)&&cm>=280&&cm<=420)
  assert(!width||width>=135&&width<=180)
  const id=Math.abs(key),sign=Math.sign(key)
  for(const road of [[id,7],{id,k:7}]){
    assert.equal(footwayOffset(road,sign),cm*.01)
    assert.equal(footwayWidth(road,sign),width?width*.01:1.69)
    assert.equal(footwayWidth(road,sign,1.61),width?width*.01:1.61)
  }
  entries.set(key,cm)
  widths.set(key,width||169)
}
assert.equal(entries.get(-7638111),419)
assert.equal(entries.get(7638111),360)
assert.equal(widths.get(-62255083),135)
assert.equal(widths.get(61459342),180)
// A missed corner and an abrupt bank disqualify these trial measurements.
assert(!entries.has(1223363474)&&!entries.has(-67329651))
// The Bertram Road speed limit changes across a page boundary.
assert(!entries.has(88445967)&&!entries.has(-88445967))

const side=(r,l)=>((l.ax-r.ax)*r.tz-(l.az-r.az)*r.tx>0?1:-1)*r.id
function former(r,l,key){
  const cm=entries.get(key)
  if(!cm)return l
  const f=(r.half+2.23)/(r.half+cm*.01)
  return {ax:r.ax+(l.ax-r.ax)*f,az:r.az+(l.az-r.az)*f,
    bx:r.bx+(l.bx-r.bx)*f,bz:r.bz+(l.bz-r.bz)*f}
}
function corner(key,x,z,u,v){
  for(const r of world.segments(x,z,9)){
    if(Math.abs(key)===r.id||!(r.flags&768))continue
    for(const l of vergeLanes(r)){
      const other=side(r,l),old=former(r,l,other)
      const a=nearSegment(u,v,old.ax,old.az,old.bx,old.bz)<((entries.has(other)?.845:l.half)+.65)**2
      const b=nearSegment(x,z,l.ax,l.az,l.bx,l.bz)<(l.half+(widths.get(key)??169)*.005-.075)**2
      if(a||b){
        const id=key+'/'+other
        joins.set(id,(joins.get(id)||0)|(a?1:0)|(b?2:0))
      }
    }
  }
}

let samples=0,metres=0,maxTilt=0,maxStep=0
for(const page of new Set([...kerbWalkSheets,...bermSheets])){
  const [i,j]=page.split('_').map(Number)
  const cx=i*1200+600,cz=j*1200+600
  area(cx,cz,656)
  const s=world.tiles.get(page)
  for(const r of world.segments(cx,cz,600)){
    if(!(entries.has(r.id)||entries.has(-r.id))||!s.r.includes(r.r))continue
    for(const l of vergeLanes(r)){
      const key=side(r,l)
      if(!entries.has(key))continue
      assert.equal(l.half,(widths.get(key)??169)*.005)
      if(widths.has(key))assert(r.flags&128&&r.r[5]<=65)
      assert(r.k>=5&&r.k<=7&&!(r.flags&95)&&r.flags&(key>0?256:512))
      const old=former(r,l,key),dx=l.bx-l.ax,dz=l.bz-l.az
      const length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length
      const n=Math.max(1,Math.ceil(length/.34))
      for(const direction of [1,-1]){
        let last=null
        for(let m=0;m<=n;m++){
          const k=direction>0?m:n-m,t=k/n
          if(world.at(r.ax+r.tx*t*r.len,r.az+r.tz*t*r.len)!==s)continue
          const x=l.ax+t*dx,z=l.az+t*dz,[u,v]=toVilla(x,z)
          const h=stream.floor(u,v,last)
          assert(Number.isFinite(h)&&!stream.blocked(u,v,last),'Blocked '+[key,x,z])
          if(last!==null){
            maxStep=Math.max(maxStep,Math.abs(h-last))
            if(direction>0)metres+=length/n
          }
          last=h
          samples++
          if(direction<0)continue
          seen.add(key)
          assert(!trunkInPath(x,z,x,z,l.half-.03,world),'Stem '+[key,x,z])
          const y=d=>world.terrain(x+nx*d,z+nz*d)
          const across=widths.has(key)?l.half*.8:.68
          maxTilt=Math.max(maxTilt,Math.abs(y(across)-y(-across))/(2*across))
          if(k%3===0||k===n)corner(key,x,z,old.ax+(old.bx-old.ax)*t,old.az+(old.bz-old.az)*t)
        }
      }
    }
  }
}
for(const [key,status] of joins)assert.notEqual(status,1,'Lost corner '+key)
assert.equal(seen.size,entries.size)
assert(walks.length>=75&&berms.length>=75&&metres>37000&&joins.size>300)
assert(maxStep<.185&&maxTilt<.18)
console.log('Fitted kerbside and planted berm paths',{sides:seen.size,metres,samples,joins:joins.size,maxStep,maxTilt})
