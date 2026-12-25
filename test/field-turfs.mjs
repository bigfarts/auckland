// node test/field-turfs.mjs [--model]
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {courts,onCourt} from '../src/auckland/streetscape-courts.js'
import {fieldTurfs,fieldPaving} from '../src/auckland/streetscape-field-turfs.js'
import {sportPaving} from '../src/auckland/streetscape-court-paint.js'
import {groundTexture} from '../src/wgsl/surfaces/groundtexture-functions.wgsl.js'

const rgb=ink=>ink.match(/\d+/g).map(Number)

function brush(row){
  let here=false,depth=0,last,marks
  return {
    fills:[],layers:[],
    depth(){return depth},
    save(){depth++},
    restore(){here=false;depth--},
    transform(c,s,a,b,x,z){
      here=x===row[1]&&z===row[2]
      if(here)assert.deepEqual([c,s,a,b],[row[3],row[4],-row[4],row[3]])
    },
    setLineDash(ds){if(here)assert.deepEqual(ds,[])},
    fillRect(...dims){if(here)this.fills.push([rgb(this.fillStyle),...dims])},
    beginPath(){marks=[]},
    moveTo(u,v){last=[u,v]},
    lineTo(u,v){marks.push([...last,u,v]);last=[u,v]},
    rect(x,z,w,h){
      this.moveTo(x,z)
      this.lineTo(x+w,z);this.lineTo(x+w,z+h);this.lineTo(x,z+h);this.lineTo(x,z)
    },
    arc(...args){marks.push(args)},
    stroke(){if(here)this.layers.push({width:this.lineWidth,ink:rgb(this.strokeStyle),marks})}
  }
}

function decode([r,g,b]){
  const family=(b-72)/16
  assert(r/255>.028&&r/255<.184&&g/255>.739&&g/255<.835)
  assert(family>10.15&&family<10.54)
  const y=70+4.5*(r-10),co=5.5*(202-g),cg=8*(b-238)
  return [y+cg-co,y-cg,y+cg+co]
}

function sample(row){
  const g=brush(row)
  fieldPaving(g,{cx:row[1],cz:row[2],size:48},2)
  assert.equal(g.depth(),0)
  assert.equal(g.layers.length,1)
  return {row,fills:g.fills,...g.layers[0]}
}
const fields=fieldTurfs.map(sample)
if(process.argv.includes('--model')){
  writeFileSync(1,JSON.stringify(fields))
  process.exit(0)
}

for(const fragment of ['family > 10.15f && family < 10.54f',
  '70f + 4.5f * (mask.x - 10f)','5.5f * (202f - mask.y)','8f * (mask.z - 238f)',
  'vec3f(y + cg - co, y - cg, y + cg + co)'])assert(groundTexture.includes(fragment))
const {world,area}=district()
const seen=new Set()
let clear=0,marks=0,m2=0,football=0,short=0,blends=0,peak=0
for(const model of fields){
  const {row,fills,ink,width}=model
  const [id,x,z,c,s,l,w,q,[left,right,top,bottom],body,rim]=row
  assert(!seen.has(id));seen.add(id)
  assert(Math.abs(c*c+s*s-1)<2e-8)
  assert(Math.hypot(l+Math.max(left,right),w+Math.max(top,bottom))<68)
  assert.deepEqual(fills,[[rim,-l-left,-w-top,2*l+left+right,2*w+top+bottom],[body,-l,-w,2*l,2*w]])
  assert.deepEqual(decode(ink),[223,223,223])
  assert.equal(width,q>0?.078:.11)
  assert.equal(model.marks.length,q>0?51:q<0?8:24)
  if(!q)football++
  if(q<0)short++
  marks+=model.marks.length
  m2+=(2*l+left+right)*(2*w+top+bottom)
  // A filtered pixel can cover the backing, centre and line at once.
  // Simulate normalized texture interpolation and an 8-bit mip write.
  const source=[body,rim,ink]
  const decoded=source.map(decode)
  for(let h=0;h<=32;h++)for(let j=0;j<=32-h;j++){
    const mix=([a,b,c])=>a.map((v,i)=>(v*h+b[i]*j+c[i]*(32-h-j))/32)
    const target=mix(decoded),fraction=mix(source)
    assert.deepEqual(decode(fraction),target)
    const bytes=decode(fraction.map(Math.round))
    for(let k=0;k<3;k++)peak=Math.max(peak,Math.abs(bytes[k]-target[k]))
    blends++
  }
  area(x,z,238)
  const others=[...courts(world,x,z,80,true)]
  for(let u=.75-l;u<l-.75;u++)for(let v=1-w;v<w-.75;v++){
    const X=x+c*u-s*v,Z=z+s*u+c*v
    assert(!world.blocked(X,Z,.14))
    assert(!world.roadAt(X,Z,.15,r=>!(r.flags&6)&&(r.k<=14||[16,17,21].includes(r.k))))
    assert(!others.some(q=>onCourt(q,X,Z)))
    clear++
  }
  for(const [size,level] of [[48,1],[120,0],[240,1],[480,2]]){
    // Put the centre on a patch seam to exercise clipped worker tiles.
    const g=brush(row)
    sportPaving(g,new District(world,x,z-size*.5,size,level,1),2)
    assert.equal(g.depth(),0)
    assert.deepEqual(g.fills,fills)
    assert.deepEqual(g.layers,[{width,ink,marks:model.marks}])
  }
  const far=brush(row)
  fieldPaving(far,{cx:x+202,cz:z,size:120},2)
  assert(!far.layers.length)
}
assert(!seen.has(1059995099)) // Elevated deck
assert.equal(seen.size,25)
assert.equal(short,2)
assert.equal(football,4)
assert(peak<=9)
console.log({hockey:seen.size-football-short,football,short,marks,m2:Math.round(m2),clear,blends,peak})
