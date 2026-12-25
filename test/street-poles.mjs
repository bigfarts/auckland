// node test/street-poles.mjs [--all] [--dense] [--profiles]
// Compare the actual ends of the rendered wires to the mesh of their
// support, after fitting against kerbs, driveways and other fixtures.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {District} from '../src/auckland/batch.js'
import distribution from '../src/auckland/streetscape-distribution.js'
import {utilityPost} from '../src/auckland/streetscape-power.js'
import {streetWires} from '../src/auckland/streetscape-conductors.js'
import {trackNear} from '../src/auckland/streetscape-track-grade.js'
import profiles from '../src/auckland/streetscape-arm-data.js'
import {inspectProfiles} from '../scripts/auckland/pole-profiles.mjs'
import {inspect} from '../scripts/auckland/wire-fit.mjs'

const input=process.argv.find(s=>s.startsWith('--staged='))?.slice(9)
const staged=input?JSON.parse(readFileSync(input,'utf8')):null
const fitting=process.argv.includes('--profiles')
const data=fitting?profiles:staged||distribution
const all=process.argv.includes('--all'),dense=process.argv.includes('--dense')||!all
const keys=all?Object.keys(data):fitting?['13_3','18_2','-1_5','-1_6','0_-10','0_3','0_-9'].filter(k=>profiles[k]):['-1_2','-1_-1','-2_0','-2_-7','13_3','14_3','3_10','-10_1','8_-1']
const metrics={contacts:0,samples:0,wires:0,headers:0,brackets:0,maxError:0}
const errors={}
function issue(kind,x,z){
  const a=errors[kind]??={n:0,sites:[]}
  a.n++
  if(a.sites.length<6)a.sites.push([+x.toFixed(2),+z.toFixed(2)])
}

class Pole extends District{
  constructor(b){
    super(b.region,b.ox,b.oz,b.size,0,1)
    this.ends=[]
  }
  hit(){}
  line(){}
  face(){}
  box(x,y,z,w,h,d){
    if(w===.138&&h===.082&&d===.068){
      this.ends.push(this.worldPoint(x,y,z).toArray())
      metrics.brackets++
    }
  }
  pipe(a,c,r){
    if(r===.044){
      this.ends.push(this.worldPoint(...c).toArray())
      metrics.headers++
    }
  }
}

function contacts(b,e,a,c,profile){
  const net=new Map()
  let pieces=0
  function end(point){
    const id=point.map(x=>x.toFixed(5)).join('_')
    if(net.has(id))net.delete(id)
    else net.set(id,point)
  }
  const sink={
    level:0,covers(){return true},
    pipe(a,c){
      end(a);end(c)
      pieces++
      if(!dense)return
      const span=Math.hypot(a[0]-c[0],a[2]-c[2]),n=Math.ceil(span/.883)
      for(let i=0;i<=n;i++){
        const t=i/n,x=a[0]+t*(c[0]-a[0]),y=a[1]+t*(c[1]-a[1]),z=a[2]+t*(c[2]-a[2])
        if(!Number.isFinite(x+y+z))issue('number',x,z)
        if(b.region.blocked(x,z,.18))issue('building',x,z)
        if(trackNear(b.region,x,z,3.43))issue('rail',x,z)
        if(y-b.ground(x,z)<3.204)issue('grade',x,z)
        metrics.samples++
      }
    }
  }
  streetWires(sink,a,c,profile)
  const hardware=new Pole(b)
  utilityPost(hardware,a,false)
  utilityPost(hardware,c,false)
  const top=a.fixture?.gap||c.fixture?.gap?3:4
  const expected=2*(top+(a.single?0:profile.lowWire?5:4))
  if(net.size!==expected)issue('continuity',a.x,a.z)
  const steps=2*pieces/expected
  if(!Number.isInteger(steps)||profile.sag/steps**2>.015001)issue('curvature',a.x,a.z)
  for(const [x,y,z] of net.values()){
    const error=Math.min(...hardware.ends.map(([u,h,v])=>Math.hypot(x-u,y-h,z-v)))
    if(!(error<.00001))issue('socket',x,z)
    metrics.maxError=Math.max(metrics.maxError,error)
    metrics.contacts++
  }
  metrics.wires+=expected/2
}
const result=fitting?inspectProfiles(keys,contacts):inspect(keys,staged,contacts,all)
const count=fitting?result.counts:result.count
const {rejected}=result
console.log(JSON.stringify({count,metrics,rejected,errors}))
if(fitting){
  assert(count.local>0&&count.cloud>count.local)
  if(all)assert(count.fitted>1000&&count.posts>2000)
}else assert(count.accepted>32&&count.supports>32)
assert.equal(metrics.contacts,metrics.wires*2)
assert.deepEqual(errors,{})
assert.deepEqual(rejected,{})
