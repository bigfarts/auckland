import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {FerrySchedule} from '../src/auckland/ferry-schedule.js'
import {FerryService} from '../src/auckland/ferry-service.js'
import {FerryWash} from '../src/auckland/ferry-wake.js'

const raw=readFileSync(new URL('../Auckland-data/ferries.js',import.meta.url),'utf8')
const schedule=await new FerrySchedule(JSON.parse(gunzipSync(Buffer.from(raw.split('"')[3],'base64')))).ready
const sim=await new FerryService(schedule,undefined,{vehicles:true}).ready
const day=Date.UTC(2027,1,15)
const states=[]
for(const [route,from,second] of [
  ['DEV','9670',49230],['DEV','9702',49560],['MTIA','9790',49560],['KPHS','9719',44820]
]){
  sim.tick(day,second,0,0)
  const b=sim.active.find(b=>b.route===route&&b.from.code===from)
  assert.ok(b&&!b.berthed&&b.speed>.59)
  states.push(b)
}

const sea=new T.Group(),water=new T.Mesh()
const uniforms=water.material.uniforms={}
for(const key of ['time','spectrum','isChoppy','weatherMode','windVector','windOffset',
  'sceneGrade','diffuseFlux','solarFlux','nightLevel'])uniforms[key]={value:0}
sea.add(water)
let checks=0
for(const quality of [0,1,2]){
  const root=new T.Group(),wash=new FerryWash(root,{scene:sea,weather:{}},quality)
  for(const b of states){
    const {model:m,x,z}=b
    const direction=b===states[0]?-1:1
    for(const distance of [0,174,627]){
      wash.update([b],x+distance,z)
      assert.ok(wash.mesh.visible)
      const {geometry:g,material:mat,position}=wash.mesh
      assert.equal(mat.blendSrcAlpha,T.ZeroFactor)
      assert.equal(mat.blendDstAlpha,T.OneFactor)
      const {position:p,wash:w}=g.attributes
      const count=Math.max(...g.index.array.subarray(0,g.drawRange.count))+1
      assert.ok(count<=p.count&&count<=w.count)
      assert.ok(p.array.subarray(0,count*3).every(Number.isFinite))
      assert.ok(w.array.subarray(0,count*4).every(Number.isFinite))
      assert.equal(w.getY(0),-20)
      assert.equal(Math.sign(w.getW(0)),direction)
      // The first cross section belongs to the end facing the
      // direction of travel, even backing out of the terminal.
      let centre=0
      while(centre<count&&Math.abs(w.getX(centre))>.00001)centre++
      const dx=p.getX(centre)+position.x-x,dz=p.getZ(centre)+position.z-z
      assert.ok(Math.abs(m.s*dx-m.c*dz-direction*b.l*.5)<.001)
      assert.ok(Math.abs(m.c*dx+m.s*dz)<.001)
      const visible=!!(quality&&distance===0)
      assert.equal(!!wash.spray?.mesh.visible,visible)
      if(visible){
        const spray=wash.spray.geometry
        assert.equal(spray.instanceCount,1)
        assert.equal(Math.sign(spray.attributes.motion.getZ(0)),direction)
        assert.equal(wash.spray.mesh.material.blendDstAlpha,T.OneFactor)
      }
      checks++
    }
  }
  wash.update(states,states[1].x,states[1].z)
  assert.ok(wash.mesh.visible)
  wash.update([],0,0)
  assert.equal(wash.mesh.visible,false)
  assert.ok(!wash.spray?.mesh.visible)
}
console.log(checks,'ferry wake checks across three detail levels, including reverse thrust.')
