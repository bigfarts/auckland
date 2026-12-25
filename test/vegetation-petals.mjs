// node test/vegetation-petals.mjs
import assert from 'node:assert/strict'
import {Vector3} from '../vendor/three/three.module.js'
import {canopyDay} from '../src/auckland/canopy-calendar.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {habit} from '../src/auckland/vegetation-garden-calendar.js'
import {canopyTreeFlax0} from '../src/wgsl/surfaces/vegetation-vert.wgsl.js'
import {depthTreeFlax0} from '../src/wgsl/surfaces/depth-vert.wgsl.js'

// Check the actual windows in both the surface and shadow passes.
// The location and bud phase shift a flowering date by up to 21.5 days.
function windowFor(program,tag){
  const start=program.indexOf('if (habit == '+tag+'f)')
  assert(start>=0)
  assert.match(program,/transformed = mix\(anchor, transformed, vec3\(bloom\)\)/)
  assert.match(program,/if \(bloom < 0.006f\)/)
  const match=program.slice(start).match(/bloom = gardenWindow\(vec4f\(([^)]+)\), d\)/)
  assert(match)
  return match[1].split(',').map(parseFloat)
}
for(const kind of [habit.agapanthus,habit.mophead,habit.scarlet]){
  const window=windowFor(canopyTreeFlax0,kind)
  assert.deepEqual(window,windowFor(depthTreeFlax0,kind))
  const [start,open,fade,end]=window
  for(const date of ['01-15','01-27','07-14','08-03']){
    const day=canopyDay('2027-'+date)
    for(let k=-43;k<=43;k++){
      const d=(day+182.5+k*.5)%365-182.5
      if(day<30)assert(d>=open&&d<=fade)
      else assert(d<start||d>end,'residual winter flowers on '+date)
    }
  }
}

// Original vertex and triangle budgets for each shared mesh. Count
// flower anchors across LODs, omitting the separate leaf-only passes.
const budgets={
  lobelia:[[1636,392,128],[1142,196,64],habit.scarlet],
  alyssum:[[1484,324,128],[1066,162,64],habit.scarlet],
  salvia:[[1332,252,92],[1140,126,46],habit.scarlet],
  hydrangea:[[10384,1221,462],[9012,638,220],habit.mophead],
  flowers:[[7984,990,252],[4701,440,108],habit.mophead]
}
let triangles=0
const cache=new Map(),point=new Vector3(),b=new Vector3(),c=new Vector3(),normal=new Vector3()
for(const [form,[vertices,faces,kind]] of Object.entries(budgets)){
  const close=new Set()
  for(let level=0;level<3;level++){
    const parts=plant(form,level,cache).filter(([,id])=>id==='treeFlax'+level)
    assert.equal(parts.length,1)
    const [[g]]=parts
    const {position:p,normal:n,uv}=g.attributes
    assert(p.count<=vertices[level]&&g.index.count<=3*faces[level],form+' cost')
    const roots=new Set(),eyes=new Set()
    for(let i=0;i<p.count;i++){
      const u=-uv.getX(i),v=uv.getY(i)
      if(Math.floor(u/32768)!==kind)continue
      const key=u%512+'/'+v%262144
      roots.add(key)
      if(level)assert(close.has(key),form+' moved its flowering shoot')
      else close.add(key)
      if(!level&&kind===habit.scarlet&&Math.floor(v/262144)===13&&u%32768<512)eyes.add(i)
    }
    assert(roots.size>=3)
    const annual=form==='lobelia'||form==='alyssum'
    if(!level&&annual)assert(eyes.size>=40,'sparse bedding')
    if(kind===habit.scarlet)assert(uv.array.some((v,i)=>i%2===0&&v>=0),'missing basal growth')
    for(let j=0;j<g.index.count;j+=3){
      const i=g.index.getX(j),k=g.index.getX(j+1),m=g.index.getX(j+2)
      point.fromBufferAttribute(p,i)
      b.fromBufferAttribute(p,k).sub(point)
      c.fromBufferAttribute(p,m).sub(point)
      if(annual&&eyes.has(i)){
        // A single petal should not reach as far as a basal leaf.
        assert(Math.max(b.length(),c.length())<(form==='lobelia'?.62:.305))
      }
      b.cross(c)
      assert(b.lengthSq()>1e-12,form+' zero-area face')
      normal.fromBufferAttribute(n,i).add(c.fromBufferAttribute(n,k)).add(c.fromBufferAttribute(n,m))
      assert(b.normalize().dot(normal)>-.63,form+' reversed face')
      triangles++
    }
  }
}
console.log({forms:Object.keys(budgets).length,triangles})
