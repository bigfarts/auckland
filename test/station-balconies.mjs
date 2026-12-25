// node test/station-balconies.mjs
// Trace against the actual worker geometry. A walk test alone cannot
// detect missing retaining walls or a glass barrier across a passage.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {District} from '../src/auckland/batch.js'
import {stations,localPoint,groundPoint} from '../src/auckland/station-index.js'
import {chambers} from '../src/auckland/station-chambers.js'
import {undergroundRooms} from '../src/auckland/station-city-access.js'
import {stationHalls,gallery} from '../src/auckland/station-halls.js'
import {stationPassages} from '../src/auckland/station-passages.js'
import {stationFloor,stationBlocked} from '../src/auckland/station-walk.js'

const [s]=stations.get('Te Waihorotiu')
const c=chambers.find(c=>c.s===s)
const rooms=undergroundRooms.filter(o=>o.s===s&&o.balcony)
assert.equal(rooms.length,2)
let probes=0,steps=0,exits=0

function geometry(level){
  const faces=[]
  let tiles=0
  for(let i=18;i<=20;i++)for(let j=-15;j<=-11;j++){
    const b=new District({terrain:()=>24},i*60,j*60,60,level,1)
    stationHalls(b)
    stationPassages(b)
    for(const {id,p,u:uv,i:indices} of b.finish().parts){
      const points=[]
      for(let k=0;k<p.length;k+=3){
        const [u,v]=localPoint(s,p[k]+b.ox,p[k+2]+b.oz)
        if(id==='subwayDeck'&&p[k+1]>16&&p[k+1]<17){
          // No platform-edge paint on the landing. Tile phase must
          // agree even at a right angle and across worker chunks.
          assert(uv[k/3*2+1]>1)
          assert(Math.abs(u-uv[k/3*2])<.001&&Math.abs(v+24.52-uv[k/3*2+1])<.001)
          tiles++
        }
        points.push(new Vector3(u,p[k+1],v))
      }
      for(let k=0;k<indices.length;k+=3){
        const a=points[indices[k]],b=points[indices[k+1]],c=points[indices[k+2]]
        if(Math.max(Math.abs(a.x),Math.abs(b.x),Math.abs(c.x))<80||Math.max(a.y,b.y,c.y)<15)continue
        faces.push([a,b,c])
      }
    }
  }
  assert(tiles>=20)
  const ray=new Ray(),hit=new Vector3()
  return (u,y,v,du,dy,dv,wall=true)=>{
    probes++
    ray.origin.set(u,y,v)
    const length=ray.direction.set(du,dy,dv).length()
    ray.direction.normalize()
    const blocked=faces.some(([a,b,c])=>ray.intersectTriangle(a,b,c,false,hit)&&ray.origin.distanceTo(hit)<length)
    assert.equal(blocked,wall,'level '+level+' ray '+[u,y,v,du,dy,dv].map(x=>x.toFixed(3)).join(' '))
  }
}

for(const level of [0,1,2]){
  const ray=geometry(level)
  for(const {l,r,a,b,y,h,exits} of rooms){
    const dir=l<c.l?-1:1
    const end=dir<0?l:r,edge=dir<0?c.l:c.r
    const p=gallery(c,edge)
    // Side screens must not pierce the balcony deck above the tracks.
    for(let d=.15;d<.8;d+=.1)for(const v of [a+d,b-d]){
      ray(edge-dir*.46,y+.92,v,-dir*12,0,0,false)
    }
    for(const rail of p.rails)ray(edge-dir,p.y+2.81,rail,dir*2,0,0,false)
    for(const dy of [.057,.57,1.677,2.508,h-.167]){
      // End wall and the high infill above the train bores.
      for(let v=a+.05;v<b;v+=.37)ray(end-dir,y+dy,v,dir*1.22,0,0)
      for(let v=p.a+.089;v<p.b;v+=.319){
        if(v<a||v>b)ray(edge-dir,y+dy,v,dir*1.27,0,0)
      }
      if(dy<2.6)for(const v of [a+.2,0,b-.2])ray(edge-dir,y+dy,v,dir*2,0,0,false)
      for(const side of [-1,1]){
        const q=side<0?exits.a:exits.b
        const v=side<0?a:b
        for(let t=.126;t<Math.abs(end-edge);t+=.387){
          const u=edge+t*dir
          if(!q||Math.abs(u-q.from[0])>q.half+.114)ray(u,y+dy,v-side,0,0,side*1.35)
        }
        if(!q)continue
        // The opening is unobstructed even at former glass-rail height.
        for(const offset of [-1.61,0,1.61]){
          const u=q.from[0]+offset
          if(dy<2.6)ray(u,y+dy,v-side*.91,0,1.13*q.rise/q.span,side*2,false)
          if(dy===1.677)for(const d of [-.23,.03,.29])ray(u,y+dy,v+side*d,0,3,0)
          if(dy===.057)ray(u,y+dy+2*q.rise/q.span,v+side*2,0,-.6,0)
        }
      }
    }
  }
}
for(const {l,r,a,b,y,exits:doors} of rooms){
  const end=l<c.l?l+.1:r-.1
  for(const [u,v] of [[end,(a+b)*.5],[(l+r)*.5,a+.1],[(l+r)*.5,b-.1]]){
    assert.equal(stationBlocked(...groundPoint(s,u,v),y),true)
  }
  for(const q of Object.values(doors)){
    exits++
    for(const offset of [-1.4,1.4])for(const reverse of [false,true]){
      const u=q.from[0]+offset,v=(a+b)*.5
      const path=[[l<c.l?c.l+4:c.r-4,v],[u,v],[u,q.to[1]-Math.sign(q.to[1])*.46]]
      if(reverse)path.reverse()
      const level=v=>y+q.rise*Math.max(0,(v-q.from[1])/(q.to[1]-q.from[1]))
      let prior=level(path[0][1])
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z
        const n=Math.ceil(Math.hypot(dx,dz)/.092)
        for(let j=0;j<=n;j++){
          const p=groundPoint(s,x+dx*j/n,z+dz*j/n)
          assert.equal(stationBlocked(...p,prior),false)
          prior=stationFloor(...p,prior)
          assert(Math.abs(prior-level(z+dz*j/n))<.008)
          steps++
        }
      }
    }
  }
}
assert.equal(exits,3)
console.log(probes,'mesh rays at three levels,',steps,'landing and passage steps')
