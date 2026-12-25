// node test/architecture-ridge-stops.mjs [--all]
// An uninterrupted, seated profile across each metal ridge, and
// sealed cut ends only where a drawn ridge reaches a gable.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {tierRoof,closeTier} from '../src/auckland/architecture-tier-roof.js'
import {tierRecord} from '../src/auckland/architecture-tier-plan.js'
import {rakeBoards} from '../src/auckland/architecture-gables.js'
import {fold,vergeCap} from '../src/auckland/architecture-crimp.js'
import {corners,edges,roof,fascia,edgeLevel,eaveDrop,housePeak,houseWall} from '../src/auckland/roofs.js'

const unit=[[0,0],[0,8],[16,8],[16,0]]
function normal(a,b,c){
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i])
  return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
}
const dist=(a,d)=>Math.hypot(...a.map((v,k)=>v-d[k]))
const stats={roofs:0,lips:0,gap:0,deep:0,metal:0,sockets:0,plain:0,measured:0,rakes:0,rakeTriangles:0}
function profile(level,w,fall){
  const strips=[]
  const b={level,face(mat,tone,a,d,c,f){
    assert.equal(mat,'paint')
    assert(f)
    strips.push([a,d,c,f])
  }}
  const h=(x,z)=>12-fall*x-Math.abs(z)*(z>0?.28:.53)
  fold(b,[0,h(0,0),0],[w,h(w,0),0],false,1,h)
  assert.equal(strips.length,!level&&w>.324?4:2)
  // Every shoulder, including both edges of a raised bead, shares
  // the actual two vertices of the next strip throughout the run.
  strips.sort((a,b)=>b[0][2]-a[0][2])
  for(let i=1;i<strips.length;i++){
    assert.deepEqual(strips[i][0],strips[i-1][3])
    assert.deepEqual(strips[i][1],strips[i-1][2])
  }
  for(const p of [...strips[0].slice(0,2),...strips.at(-1).slice(2)]){
    const dy=p[1]-h(p[0],p[2])
    assert(dy>=-.009&&dy<=0,'Raised or buried lip')
  }
}
for(const level of [0,1])for(const w of [.26,2.3])for(const fall of [0,.25])profile(level,w,fall)

function gable({skin,level,style=2,survey=null,over=.392,erase=false}){
  const k=Math.SQRT1_2
  const outline=unit.map(([x,z])=>[16904+k*(x-z),-32327+k*(x+z)])
  const walls=edges(outline)
  const ends=[]
  let h
  const b={level,line(){},face(mat,tone,a,d,c,f){
    if(!h||mat!=='paint'||tone!==h.flashing||f)return
    const x=a[0]-16904,z=a[2]+32327
    const end=k*(x+z)>8?1:-1
    for(const [x,y,z] of [a,d,c]){
      const axis=k*(x-16904+z+32327)
      assert(Math.abs(axis-(end>0?16+over:-over)-end*.009)<1e-5,'Socket needs a proud edge')
      assert(y>4.45&&y<4.72)
    }
    const [u,,v]=normal(a,d,c)
    assert(end*(u+v)>1e-7,'Rolled edge faces inward')
    ends.push(end)
  }}
  h=roof(b,outline,[],walls,3,4.6,style,0x4b6477,true,skin,survey)
  if(erase&&h.eaveCover)h.eaveCover.crests=[]
  for(const e of walls)fascia(b,e,edgeLevel(e,h),h,0x222222,0xb1a491,true,false,'plaster',over)
  const count=level<2&&style===2&&over>.16&&!erase?(!level&&skin==='panTiles'?5:1):0
  for(const end of [-1,1])assert.equal(ends.filter(v=>v===end).length,count)
}
for(const level of [0,1,2])for(const skin of ['roof','panTiles']){
  for(const survey of [null,[180,40,16,40,200,0]]){
    gable({level,skin,survey})
    gable({level,skin,survey,over:.046})
    gable({level,skin,survey,erase:true})
  }
  for(const style of [0,1,3])gable({level,skin,style})
}

// An off-axis ridge should finish parallel to the actual fascia. A
// coplanar stop flickers, a square cut across the ridge crosses it.
for(const tile of [false,true])for(const level of [0,1]){
  const h=Object.assign(x=>4-.31*Math.abs(x),{style:2,eaveCover:{},flashing:1})
  let ends=0,verge=false
  const b={level,face(mat,tone,a,d,c,f){
    if(!verge||f)return
    for(const [x,,z] of [a,d,c]){
      const depth=(z-.4-.087*x)/Math.hypot(1,.087)
      assert(Math.abs(depth-.009)<1e-7)
    }
    ends++
  }}
  fold(b,[0,4,-2],[0,4,0],tile,1,h)
  // Tile sockets along the ridge have their own internal closures.
  // Measure the cut end added by the verge extension in isolation.
  verge=true
  vergeCap(b,{x:0,z:0,y:4,u:0,v:.4,outer:4},
    {u:-1,v:.313,outer:3.69},{u:1,v:.487,outer:3.69},h)
  assert.equal(ends,tile&&!level?5:1)
}

// Both edges at a mitre must agree, even for unequal slopes. The
// distance perpendicular to the upper and lower cuts is constant.
for(const [p,q] of [[.31,-.72],[-.4,.53],[1.17,-1.22]]){
  const point=(u,outer)=>({u,v:0,outer,bottom:.198})
  const a=point(-1,4-p),d=point(0,4),u=point(1,4+q)
  const fronts=[]
  const b={line(){assert.fail('Missing joint')},face(mat,tone,...v){
    if(v.every(p=>Math.abs(p[2]-.0675)<1e-6))fronts.push(v)
  }}
  rakeBoards(b,{nx:0,nz:1},1,[{a,d},{a:d,d:u}])
  assert.equal(fronts.length,2)
  assert.deepEqual(fronts[0][1],fronts[1][0])
  assert.deepEqual(fronts[0][2],fronts[1][3])
  const [x,y]=fronts[0][1],[i,j]=fronts[0][2]
  for(const slope of [p,q])assert(Math.abs((j-y-(i-x)*slope)/Math.hypot(1,slope)-.061)<1e-6)
}

const {get}=district()

// The surveyed inner gable is below the main ridge. Each of the two
// smaller ridges must reach its own barge without spanning the valley.
function pairedGables(level,skin,erase=false){
  const s=get('12_11'),r=s.b.find(q=>q[0]===4100186)
  const ring=corners(r[1],s),profile=tierRecord({s,r},ring)
  const caps=[],sheet=[],apron=[]
  let phase=false
  const b={level,line(){},face(mat,tone,a,d,c,f,uv,ao,n){
    if(phase&&mat==='paint'&&!f)caps.push([a,d,c])
    if(mat!==(skin==='roof'?'archIron':skin))return
    const points=[a,d,c,f].filter(Boolean)
    if(!phase)sheet.push(...points.map((p,i)=>[p,uv.slice(2*i,2*i+2)]))
    else if(n&&Math.abs(c[1]-5.2)+Math.abs(f[1]-5.2)<1e-5)apron.push([c,f,uv])
  }}
  const h=tierRoof(b,profile,ring,0,r[8],r[5],skin),front=h.head.lower
  if(erase)for(const q of [front,h.head.upper])q.h.eaveCover.crests=[]
  phase=true
  closeTier(b,h,0,{body:0xa5a5a5,trim:0,material:'plaster'},.209)
  for(const e of front.lines)fascia(b,e,edgeLevel(e,front.h),front.h,0,0,true,false,'plaster',.209)
  const count=level||erase?0:skin==='roof'?1:5
  assert.equal(caps.length,2*count)
  for(const [e,over,ridge] of [[h.head.upper.wall,.18,7.165],[front.lines[1],.209,6.675]]){
    const ends=caps.filter(tri=>tri.every(([x,,z])=>Math.abs((x-e.x)*e.nx+(z-e.z)*e.nz-over-.009)<1e-6))
    assert.equal(ends.length,count)
    if(count){
      const peak=Math.max(...ends.flat().map(p=>p[1]))
      assert(Math.abs(peak-ridge-(skin==='roof'?.055:.105))<1e-5)
    }
  }
  // Both edges of the short return meet its actual sheet coordinates.
  assert.equal(apron.length,level<2?2:0)
  for(const [c,f,uv] of apron){
    for(const [p,t] of [[c,uv.slice(4,6)],[f,uv.slice(6,8)]]){
      assert(sheet.some(([q,s])=>dist(p,q)<1e-5&&dist(t,s)<1e-5))
    }
  }
}
for(const skin of ['roof','panTiles']){
  for(const level of [0,1,2])pairedGables(level,skin)
  pairedGables(0,skin,true)
}

for(const key of ['-7_5','-3_2','3_-22','9_5','-1_-1','6_10','-9_2','11_4','-6_-24','12_10']){
  const s=get(key)
  let count=0
  for(const r of s.b){
    if(r[6]!==1||!r[8]||r[10]?.length||r[11]?.length||r[14]?.length)continue
    const outline=corners(r[1],s),walls=edges(outline),lips=[]
    if(walls.length<3)continue
    const level=count%2,skin=count%4<2?'roof':'panTiles'
    let h,wallLine
    const b={level,line(){},face(mat,tone,a,d,c,f,uv,ao){
      if(mat!=='paint')return
      if(h){
        if(f&&!ao&&tone===0xb1a491){
          assert.equal(level,0)
          const [x,y,z]=normal(a,d,c),n=normal(a,c,f)
          assert(x*n[0]+y*n[1]+z*n[2]>0,'Reversed rake')
          if(x*wallLine.nx+z*wallLine.nz>.999*Math.hypot(x,y,z))stats.rakes++
          stats.rakeTriangles+=2
        }
        if(tone!==h.flashing||f)return
        assert(Math.hypot(...normal(a,d,c))>1e-7,'Degenerate stop')
        stats[!level&&skin==='panTiles'?'sockets':'metal']++
        stats[r[12]?.length?'measured':'plain']++
      }else if(f&&ao&&ao[0]===ao[1]&&ao[2]===ao[3]){
        // Folded strips have constant shading along each edge.
        // The tapered, overlapping sockets do not. Omit narrower
        // centre beads and valley gutters as well.
        const width=Math.hypot(a[0]-f[0],a[2]-f[2])
        if(width>.08&&width<.12)lips.push(ao[0]<ao[3]?[a,d]:[f,c])
      }
    }}
    const wall=houseWall(r,outline,walls),peak=housePeak(r,outline,walls)
    h=roof(b,outline,[],walls,wall,peak,r[8],0x647575,true,skin,r[12],outline,eaveDrop(r))
    for(const [a,d] of lips){
      assert(dist(a,d)>.08)
      for(const t of [.1,.3,.5,.7,.9]){
        const [x,y,z]=a.map((v,i)=>v+t*(d[i]-v))
        const dh=y-h(x,z)
        stats.lips++
        if(dh>.001)stats.gap++
        if(dh<-.026)stats.deep++
      }
    }
    const over=[.209,.392,.508][count%3]
    for(const e of walls){
      wallLine=e
      fascia(b,e,edgeLevel(e,h),h,0x222222,0xb1a491,true,false,'plaster',over)
    }
    stats.roofs++
    if(++count>=125&&!process.argv.includes('--all'))break
  }
}
assert(stats.rakes>50&&stats.rakeTriangles<=stats.rakes*10)
assert(stats.metal&&stats.sockets&&stats.plain&&stats.measured)
assert(stats.lips>15000&&stats.gap<stats.lips*.02&&stats.deep<stats.lips*.03)
console.log(stats)
