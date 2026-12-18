// Sweep raised pantographs in both orientations, including the
// height changes at bridges, covered stations and the New Lynn trench.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Timetable} from '../src/auckland/train-schedule.js'
import assert from 'node:assert/strict'
const data=JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/rail.js',import.meta.url),'utf8').split('"')[3],'base64')))
const tt=new Timetable(data)
import {Matrix4} from 'three'
import {formation} from '../src/auckland/train-layout.js'
import {carPose,contactHeight} from '../src/auckland/train-position.js'
import {wiredProfile} from '../src/auckland/streetscape-track-wire.js'
const world={near(){return []}}
const done=new Set()
const pose=new Matrix4()
let checks=0,lowest=0,highest=0,wireError=0
for(const route of tt.routes){
  if(!route.units)continue
  const cars=formation(route).slice(0,3).filter(c=>c.type==='cab')
  for(const [j,leg] of route.legs.entries()){
    if(done.has(leg))continue
    done.add(leg)
    const t=route.stops[j]
    for(let s=t;s<t+leg.length;s+=.839)for(const car of cars){
      const service={route,s}
      carPose(world,service,car,pose)
      const v=contactHeight(service,car,pose)
      const p=route.point(s+car.offset-car.sign*9.007,{nx:1,nz:0,u:0})
      const wire=wiredProfile({a:p,b:p,mask:p.mask},0)
      const m=pose.elements,target=m[13]+m[9]*-9.007+m[5]*(5.188+v)
      const err=Math.abs(target-wire.low)
      assert.ok(err<.003,'Contact offset '+err+' metres near '+[p.x,p.z])
      wireError=Math.max(wireError,err)
      highest=Math.max(v,highest)
      lowest=Math.min(v,lowest)
      checks++
    }
  }
}
assert.ok(checks>700000)
console.log(checks,'collector positions across',done.size,'rail legs')
console.log('Offsets',lowest.toFixed(4),'to',highest.toFixed(4),'m, max error',wireError.toFixed(4),'m')

