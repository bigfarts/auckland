// Verify service patios in both masks and the obstacles generated at
// ground level. Does not require the reference imagery or laser grids.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {tankStructure} from '../src/auckland/architecture-tanks.js'
import {tankSurvey} from '../src/auckland/architecture-tank-plan.js'
import {tankYards} from '../src/auckland/architecture-tank-yards.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {roadLayers} from '../src/auckland/paving.js'
import {owner} from '../scripts/auckland/roof-halls-mesh.mjs'

const atlas=district(),w=atlas.world
const pages={
  '-9_4':[3726169],'-2_-6':[3911893],'8_-1':[3940644],'-1_-12':[3857361],
  '6_14':[4159854],'7_14':[4159858,4159856,4159852,4159850]
}
const drawn=[]
class Mask {
  getContext(){
    let current=[]
    return new Proxy({
      beginPath(){current=[]},
      moveTo(x,z){current.push(Math.round(x*10),Math.round(z*10))},
      lineTo(x,z){this.moveTo(x,z)},
      fill(){drawn.push([this.fillStyle,current.join()])},
      measureText(t){return {width:t.length*21}},
      getImageData(x,z,w,h){return {data:new Uint8ClampedArray(4*w*h)}},
      getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
    },{get:(g,k)=>k in g?g[k]:()=>{}})
  }
}
const saved=globalThis.OffscreenCanvas
function intersects(solids,x,z){
  return solids.some(([a,b,u,v,t])=>{
    const dx=(x-a)*Math.cos(t)-(z-b)*Math.sin(t)
    const dz=(x-a)*Math.sin(t)+(z-b)*Math.cos(t)
    return Math.hypot(Math.max(0,Math.abs(dx)-u),Math.max(0,Math.abs(dz)-v))<.24
  })
}
const tally={areas:0,models:0,routeSamples:0,obstacles:0,triangles:[0,0,0]}
try{
  globalThis.OffscreenCanvas=Mask
  for(const [key,ids] of Object.entries(pages)){
    const s=atlas.get(key)
    const masks=tankYards(s,[])
    const stale={...s,b:s.b.filter(r=>r[0]!==ids[0])}
    assert.equal(tankYards(stale,[]).length,0)
    const primary=s.b.find(r=>r[0]===ids[0])
    const fit=tankSurvey(primary)
    atlas.area(fit.x,fit.z,360)
    const {areas}=roadLayers(new District(w,fit.x-340,fit.z-340,680,0,1))
    assert(masks.length)
    const raw=readFileSync('Auckland-data/sheets/'+key+'.js','utf8')
    drawn.length=0
    roadPage(gunzipSync(Buffer.from(raw.split('"')[3],'base64')),48)
    for(const [,finish,ring] of masks){
      const colour=finish<0?'#00ba00':'#d70000'
      assert(ring.every(q=>q>=0&&q<=12000),'extent '+key)
      assert.deepEqual(ring.slice(-2),ring.slice(0,2))
      assert(drawn.some(([c,r])=>c===colour&&r===ring.join()),'missing distant patio '+key)
      assert(areas.some(q=>q.finish===finish&&q.parking===1&&q.p.join()===ring.join()),'missing local patio '+key)
      tally.areas++
    }
    for(const id of ids){
      const r=s.b.find(q=>q[0]===id),p=tankSurvey(r)
      let obstacles
      for(let level=0;level<3;level++){
        const b=new District(w,p.x-1,p.z-1,2,level,1)
        assert(tankStructure(b,owner(s,r)))
        const {parts,solids}=b.finish()
        let count=0,top=-Infinity
        for(const q of parts){
          count+=q.i.length/3
          assert(q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)&&q.u.every(Number.isFinite))
          for(let k=1;k<q.p.length;k+=3)top=Math.max(top,q.p[k])
        }
        assert(count>100&&count<18000,'triangle count '+[id,level,count])
        if(level===0&&id===3940644)assert(top>p.peak+1.4)
        if(!level)obstacles=solids
        else assert.deepEqual(solids,obstacles)
        tally.triangles[level]+=count
      }
      tally.models++
      tally.obstacles+=obstacles.length
      if(!obstacles.length)continue
      if(p.family===2)assert.equal(obstacles.length,1)
      for(const [x,z] of obstacles){
        assert(intersects(obstacles,x,z))
        assert(!w.blocked(x,z,.11,m=>m.id!==id),'other plan '+[id,x,z])
      }
      for(const road of w.segments(p.x,p.z,p.r+24)){
        if(road.flags&4)continue
        for(let l=0;l<=road.len;l+=.31){
          const u=road.ax+l*road.tx,v=road.az+l*road.tz
          if(Math.hypot(u-p.x,v-p.z)>p.r+24)continue
          for(const d of [0,road.half-.31,.31-road.half]){
            const x=u-d*road.tz,z=v+d*road.tx
            assert(!intersects(obstacles,x,z),'route '+[id,road.id,x,z])
            tally.routeSamples++
          }
        }
      }
    }
  }
}finally{
  if(saved)globalThis.OffscreenCanvas=saved
  else delete globalThis.OffscreenCanvas
}
console.log(tally)
