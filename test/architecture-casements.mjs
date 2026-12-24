// node test/architecture-casements.mjs
import assert from 'node:assert/strict'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {recessedWindow} from '../src/auckland/architecture-casements.js'

function build(unit,options={},style={},level=0){
  const b=new District(null,0,0,12,level,1)
  const p={frame:0x524a47,trim:0xefeee9,modern:true,salt:4,roomSalt:unit*2741,...style}
  const win={seed:.28,x:0,y:1.7,w:3.04,h:1.58,lead:true,...options}
  const {x,y,w,h}=win
  Object.assign(win,{l:x-w*.5-.046,r:x+w*.5+.046,a:y-h*.5-.041,c:y+h*.5+.043})
  withSeed(3882,()=>recessedWindow(b,p,win))
  assert.deepEqual([...b.batches.keys()],['paint','housePane'])
  return {glass:b.batch('housePane'),paint:b.batch('paint'),bars:win.glassBars}
}

// The sash is the final continuous folded section. All of its faces
// must project forwards and stay inside the selected light.
const triangles=28
function extent({paint:{p,i,n},glass}){
  let l=Infinity,r=-Infinity,a=Infinity,c=-Infinity
  const z=glass.p[2]
  for(const v of i.slice(-3*triangles)){
    const x=p[v*3],y=p[v*3+1],d=p[v*3+2]
    assert(n[v*3+2]>0&&d>z&&d<0)
    l=Math.min(l,x);r=Math.max(r,x)
    a=Math.min(a,y);c=Math.max(c,y)
  }
  return {l,r,a,c}
}

// Mirror the working light across neighbouring terraces. Preserve
// room projection, emitted light and encoded night masks.
const right=build(1),left=build(2),fixed=build(1,{},{},1)
assert.deepEqual(left.glass,right.glass)
assert.deepEqual(left.glass,fixed.glass)
assert.equal(left.bars,fixed.bars)
assert.equal(left.paint.i.length-fixed.paint.i.length,3*triangles)
assert(extent(left).r<-.86&&extent(right).l>.86)
assert.deepEqual(right,build(1))
for(const unit of [1,2]){
  // An offset jamb takes priority over the mirrored layout.
  assert(extent(build(unit,{w:1.96})).l>.38)
  assert(extent(build(unit,{w:1.96,seed:.44})).r<-.38)
}
const heights=new Set()
for(let unit=1;unit<=12;unit++){
  const q=extent(build(unit,{transom:.75}))
  assert(q.a>2.095||q.c<2.095)
  heights.add(q.a)
}
assert.equal(heights.size,2)

// Ranch transoms retain their clear centre. Check a tilted leaf on
// either end with the closed sash in the opposite upper light.
for(const seed of [.77,.91]){
  const frame=build(1,{seed},{modern:false,eraStyle:'ranch'})
  const q=extent(frame)
  assert.equal(frame.glass.i.length,12)
  assert.equal(frame.bars,0)
  assert(q.a>2.09&&(seed<.85?q.l>.83:q.r<-.83))
}
for(const [win,p,level] of [
  [{compact:true}],[{compact:true},{},1],[{sliding:true}],
  [{},{eraStyle:'colonial'}],[{},{eraStyle:'postwar'}]
])assert.deepEqual(build(1,win,p,level),build(2,win,p,level))
console.log({triangles,terraces:12,tilted:2})
