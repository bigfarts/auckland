// node test/architecture-hip-ends.mjs [--all]
// The roof and both aprons must already exist. Extensions belong to
// the same owner and material and can touch only their shared mitre.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {corners,edges,houseWall,housePeak,edgeLevel,eaveDrop,roof,fascia} from '../src/auckland/roofs.js'
import {nativeRoofs} from '../src/auckland/architecture-native.js'

const unit=[[0,0],[0,8],[16,8],[16,0]]
const skinNames=['roof','panTiles']
const planes=[0,40,16,40,120,40]
const ordinary=[0,40,16,0,160,40]
const owner=437
const norm=(a,b,c)=>{
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
  const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  return [y*w-z*v,z*u-x*w,x*v-y*u]
}

function view({outline=unit,shape=1,survey=null,level=0,skin='roof',wall=3,peak=4.6,
  drop=0,depth=.392,blocked=()=>false,id=owner,record=null,order=null,perimeter=outline},enable,inspect){
  const faces=[],extra=[],clear=[],materials=new Set()
  const walls=edges(outline)
  let rim=false,hidden=0
  const b={level,line(){},region:{blocked(x,z,r,include){
    assert(!include({id})&&include({id:id+1}))
    if(blocked(x,z,r,include)){hidden++;return true}
    clear.push({x,z,r})
    return false
  }},face(material,tone,a,d,c,f,uv,ao,ns){
    if(rim&&materials.has(tone)){
      assert.equal(material,'paint')
      extra.push([a,d,c,f].filter(Boolean))
    }else if(inspect)faces.push([material,tone,a,d,c,f,uv,ao,ns])
  }}
  const h=roof(b,outline,[],walls,wall,peak,shape,0x6e625a,true,skin,survey,outline,drop,record)
  const cover=h.eaveCover
  if(cover){
    if(enable)Object.assign(cover,{owner:id,outline:perimeter})
    for(const q of cover.hips||[])materials.add(q.trim)
  }
  rim=true
  for(const j of order||walls.keys()){
    const e=walls[j]
    const over=Array.isArray(depth)?depth[j]:depth
    fascia(b,e,edgeLevel(e,h),h,0x666565,0x989493,level<3,false,'plaster',over)
  }
  let triangles=0
  for(const pts of extra){
    assert(pts.flat().every(Number.isFinite))
    for(let k=2;k<pts.length;k++){
      assert(Math.hypot(...norm(pts[0],pts[k-1],pts[k]))>1e-8,'Degenerate cap')
      triangles++
    }
    if(pts.length===4){
      const a=norm(pts[0],pts[1],pts[2]),c=norm(pts[0],pts[2],pts[3])
      assert(a[0]*c[0]+a[1]*c[1]+a[2]*c[2]>0,'Folded back over itself')
    }
    assert(clear.some(({x,z,r})=>pts.every(p=>Math.hypot(p[0]-x,p[2]-z)<r-.55)),
      'An extension reached outside its checked area')
  }
  const ends=extra.filter(q=>q.length===3)
  assert.equal(ends.length,clear.length*(!level&&skin==='panTiles'?5:1),'Open end')
  if(clear.length){
    assert(level<2)
    assert(triangles<=29*clear.length)
    for(const points of ends){
      const [nx,,nz]=norm(...points)
      const [x,,z]=points[0]
      assert(clear.some(q=>Math.hypot(x-q.x,z-q.z)<q.r-.55&&nx*(x-q.x)+nz*(z-q.z)>0),'End facing inward')
    }
  }
  return {count:clear.length,triangles,hidden,faces}
}

function compare(options,expected){
  const prior=view(options,false,true)
  const live=view(options,true,true)
  assert.deepEqual(live.faces,prior.faces,'Roof or trim changed')
  assert.equal(live.count,expected,JSON.stringify(options))
}
for(const level of [0,1,2,3])for(const skin of skinNames){
  const visible=level<2
  for(const survey of [null,planes]){
    const options={level,skin,survey,record:skin==='roof'?[193]:[-363]}
    compare(options,visible?4:0)
    compare({...options,order:[2,0,3,1]},visible?4:0)
    compare({...options,depth:[.046,.392,.392,.392]},visible?2:0)
    compare({...options,depth:[.281,.392,.281,.392]},0)
    compare({...options,blocked:()=>true},0)
    // Add a return around the origin in the self-clearance test.
    const perimeter=[...unit,[2,0],[2,-1],[-1,-1],[-1,-.2],[-.22,-.2],[-.22,-.8],[1.7,-.8],[1.7,0]]
    compare({...options,perimeter},visible?3:0)
    compare({...options,blocked:(x,z)=>x<1&&z<1},visible?3:0)
    compare({...options,shape:2,survey:survey?ordinary:null},0)
  }
  const outline=unit.map(([x,z])=>[16221+.8*x-.6*z,-41672+.8*z+.6*x])
  compare({level,skin,outline},visible?4:0)
  for(const shape of [0,2,3])compare({level,skin,shape},0)
}

// Two intersecting gables have valleys but no descending convex hip.
// Their ordinary top verge caps must survive without a new gutter end.
compare({shape:2,survey:[0,40,16,0,160,40,-40,16,0,80,80]},0)

const atlas=district()
const stats={homes:0,changed:0,ends:0,triangles:0,blocked:0,measured:0,ordinary:0}
for(const key of ['-7_5','-3_2','3_-22','9_5','-1_-1','6_10','-9_2','11_4']){
  const s=atlas.get(key)
  atlas.area(s.x+600,s.z+600,720)
  let count=0
  for(const r of s.b){
    if(r[6]!==1||!r[8]||r[10]?.length||r[11]?.length||r[14]?.length)continue
    const outline=corners(r[1],s),walls=edges(outline)
    if(walls.length<3)continue
    const record=nativeRoofs[r[0]]
    const skin=skinNames[record?+(record[0]<0):(count>>1)&1]
    const options={outline,level:count%2,skin,record,shape:r[8],survey:r[12],id:r[0],
      wall:r[2]*.1+houseWall(r,outline,walls),peak:r[2]*.1+housePeak(r,outline,walls),
      drop:eaveDrop(r),depth:[.209,.392,.508][count%3],
      blocked:(...args)=>atlas.world.blocked(...args)}
    const q=view(options,true,false)
    stats.homes++
    stats.triangles+=q.triangles
    stats.ends+=q.count
    stats.blocked+=q.hidden
    if(q.count){
      stats.changed++
      stats[r[12]?.length?'measured':'ordinary']++
    }
    if(++count>=100&&!process.argv.includes('--all'))break
  }
}
assert(stats.changed>50&&stats.measured&&stats.ordinary)
assert(stats.triangles<stats.homes*45)
console.log(stats)
