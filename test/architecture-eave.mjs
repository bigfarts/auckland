// node test/architecture-eave.mjs [--all]
// Verify that a measured roof's material and metre UVs continue onto
// the outer sheet, with an actual cap over a gable but none on a hip.
import assert from 'node:assert/strict'
import {corners,edges,edgeLevel,roof,fascia,eaveDrop} from '../src/auckland/roofs.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'

function read(key,kind){
  const path=new URL('../Auckland-data/'+kind+'/'+key+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const totals={roofs:0,strips:0,rolled:0,seams:0,extraTriangles:0}
function check(r,s,level,skin,over,control=false,native=null){
  const outline=corners(r[1],s),walls=edges(outline)
  const colour=0x8d7263
  const mat=skin==='panTiles'?skin:'archIron'
  let phase=false,seams=0,strips=0,raised=0,triangles=0
  const projected=[]
  function winding(a,b,c){
    return (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
  }
  function dot(a,b,c,n){
    const x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1])
    const y=winding(a,b,c)
    const z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    return (x*n.x+y*n.y+z*n.z)/Math.hypot(x,y,z)
  }
  const b={level,line(x,y,z,u,v,w){
    // A short rake that cannot take a mitre uses District.line. It
    // emits six faces, even though no explicit fascia quad is added.
    if(phase&&Math.hypot(x-u,y-v,z-w)>=.001)triangles+=12
  },face(material,tone,a,d,c,f,uv,ao,normals){
    if(phase)triangles+=f?2:1
    if(material===mat){
      assert.equal(tone,colour)
      if(level===3)return
      assert(uv&&uv.every(Number.isFinite))
      if(!phase){
        projected.push([[a,d,c],uv.slice(0,6)])
        if(f)projected.push([[a,c,f],[...uv.slice(0,2),...uv.slice(4)]])
        return
      }
      assert.equal(uv.length,8)
      assert(winding(a,d,c)>-1e-7&&winding(a,c,f)>-1e-7,'Reversed verge '+r[0])
      strips++
      totals.strips++
      const [outerA,outerD,innerD,innerA]=normals
      assert(outerA==null&&outerD==null,'Outer apron retains the actual gutter normal')
      assert.deepEqual(innerD,innerA)
      const n=innerA
      assert(Math.abs(Math.hypot(n.x,n.y,n.z)-1)<1e-6&&n.y>0)
      if(dot(a,d,f,n)<.999)totals.rolled++
      for(const t of [.3,.7]){
        // Compare a point on the shared wall edge with the actual
        // triangulated roof. The same point must have identical UVs.
        const mid=f.map((v,i)=>v+(c[i]-v)*t)
        const u=uv[6]+(uv[4]-uv[6])*t,v=uv[7]+(uv[5]-uv[7])*t
        const shared=projected.some(([[x,y,z],a])=>{
          const area=winding(x,y,z)
          if(area<1e-8)return false
          const p=winding(mid,y,z)/area,q=winding(x,mid,z)/area,r=1-p-q
          if(Math.min(p,q,r)<-.00001)return false
          const dh=x[1]*p+y[1]*q+z[1]*r-mid[1]
          const du=a[0]*p+a[2]*q+a[4]*r-u
          const dv=a[1]*p+a[3]*q+a[5]*r-v
          return Math.abs(dh)<.002&&Math.hypot(du,dv)<.002&&dot(x,y,z,n)>.99999
        })
        assert(shared,'Pitch phase mismatch '+r[0]+' '+JSON.stringify({mid,u,v}))
        totals.seams++
        seams++
      }
    }
    if(phase&&material==='paint'&&[a,d,c,f].some(p=>p&&p[1]>top+.012))raised++
  }}
  const top=r[12]?(r[3]+Math.max(...r[12].filter((v,k)=>k%5===2)))*.1:r[4]*.1
  const h=roof(b,outline,[],walls,r[3]*.1,r[4]*.1,r[8],colour,true,skin,r[12],outline,eaveDrop(r),native)
  phase=true
  function drawEdges(){
    for(const e of walls){
      const base=edgeLevel(e,h)
      fascia(b,e,base,h,0x876c5e,0xccc8be,level<3,false,'plaster',over)
    }
  }
  drawEdges()
  const capped=raised>0
  if(h.eaveCover){
    const now=triangles
    h.eaveCover=null
    triangles=0
    drawEdges()
    assert(now>=triangles)
    if(!r[12]&&r[8]!==2)assert.equal(now,triangles,'Plain apron replacement preserves the triangle count')
    totals.extraTriangles+=now-triangles
  }
  totals.roofs++
  if(control){
    assert.equal(Boolean(strips),level<2&&over>.16)
    if(r[12]||r[8]===2)assert.equal(capped,level<2&&over>.16&&r[8]===2)
    assert.equal(seams,strips*2)
  }
}
for(const skin of ['roof','panTiles'])for(const level of [0,1,2,3]){
  for(const form of [1,2])for(const over of [.046,.392]){
    const shape=[0,40,16,form===1?40:0,form===1?120:160,40]
    check([1,[0,0,0,80,160,80,160,0],0,30,46,0,1,1,form,'',[],[],shape],
      {x:321.17,z:-6199.87},level,skin,over,true)
  }
}
for(const skin of ['roof','panTiles'])for(const level of [0,1,2,3]){
  for(const form of [1,2,3,4])for(const over of [.046,.392]){
    const measured=skin==='panTiles'?[-331]:[191,1472]
    for(const record of [null,measured])check(
      [1,[0,0,0,80,160,80,160,0],0,30,46,0,1,1,form],
      {x:311.19,z:-5599.77},level,skin,over,true,record)
  }
}
for(const key of ['-1_-1','0_-4','3_-3','-3_1','2_6','11_4','6_10','-9_2']){
  const s=unpackSheet(read(key,'sheets'),false,read(key,'roofs'))
  let regular=0
  for(const r of s.b){
    if(r[12]?.length||!r[8]||r[10]?.length||r[11]?.length||r[6]!==1)continue
    check(r,s,regular%2,regular%4<2?'roof':'panTiles',[.209,.392,.508][regular%3])
    if(++regular>=60&&!process.argv.includes('--all'))break
  }
  let count=0
  for(const r of s.b){
    if(!r[12]?.length||!r[8]||r[10]?.length||r[11]?.length||r[6]!==1)continue
    check(r,s,count%2,count%4<2?'roof':'panTiles',[.209,.392,.508][count%3])
    if(++count>=110&&!process.argv.includes('--all'))break
  }
}
// A 40% plane can meet the allowed headroom before the wall. Match UVs
// and normals at that break but leave the actual room height unchanged.
// A two metre shelf has no such evidence and keeps its original finish.
for(const skin of ['roof','panTiles'])for(const rise of [13,7])for(const level of [0,1,2,3]){
  const outline=[[0,0],[0,8],[16,8],[16,0]],walls=edges(outline)
  const strips=[],faces=[]
  const b={level,line(){},face(material,tone,a,b,c,d,uv,ao,n){
    if(material!==(skin==='roof'?'archIron':skin))return
    const points=[a,b,c,d].filter(Boolean)
    const row=points.map((p,k)=>({p,uv:uv.slice(2*k,2*k+2),n:n?.[k]}))
    if(n)strips.push(row)
    else faces.push(...row)
  }}
  const h=roof(b,outline,[],walls,3,3+rise*.1,2,0x887766,true,skin,
    [0,40,rise,0,160,40],outline,.1,skin==='panTiles'?[-345]:[192])
  assert(Math.abs(h(7,.1)-2.9)<1e-6)
  assert.equal(strips.length,level<2&&rise===13?2:0)
  for(const row of strips){
    assert.equal(row.filter(q=>q.n).length,2)
    for(const {p,uv,n} of row){
      assert(Math.abs(p[1]-2.9)<1e-6)
      if(!n)continue
      const mag=Math.hypot(1,.4)
      assert(Math.abs(mag*n.y-1)<1e-6&&Math.abs(mag*n.z-(p[2]<4?-.4:.4))<1e-6)
      assert(faces.some(r=>Math.hypot(...r.p.map((v,i)=>v-p[i]))<1e-6&&
        Math.hypot(r.uv[0]-uv[0],r.uv[1]-uv[1])<1e-6),'UV phase at inner strip edge')
    }
  }
}
assert(totals.seams>1000)
assert(totals.rolled>100,'Exercise the transition onto shallower gutter returns')
assert(totals.extraTriangles>0&&totals.extraTriangles<totals.roofs*9)
console.log(totals)
