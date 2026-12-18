import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {slipSpot,westSlip} from '../src/auckland/coastal-ramp-level.js'
import {kohimaramaClub} from '../src/auckland/coastal-kohi-club.js'
import {clubSpot,clubSlip} from '../src/auckland/coastal-kohi-plan.js'
import {boardwalk} from '../src/auckland/coastal-boardwalk.js'
import {alongshore,crossSection,walkFloor,slipAt} from '../src/auckland/coastal-boardwalk-level.js'
import {helierSlip} from '../src/auckland/coastal-boardwalk-sites.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
const {area,world}=district()
area(8640,-700,1380)
function site(ox,oz,level){
  const b=new District(world,ox,oz,120,level,1)
  const step=groundStep(b),n=120/step+1
  const y=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)y[i+j*n]=meshVertex(b,b.ox+i*step,b.oz+j*step,step)
  const grid=gridSampler(b,y,n,step)
  boardwalk(b,grid)
  if(b.covers(8775.25,-523.95))kohimaramaClub(b)
  return {b,grid}
}
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})

// Vertical projection onto the emitted triangles, including the well.
function surface(b,name){
  const {p,i}=b.batches.get(name)
  return (x,z)=>{
    x-=b.ox;z-=b.oz
    let h=-Infinity
    for(let k=0;k<i.length;k+=3){
      const a=3*i[k],c=3*i[k+1],d=3*i[k+2]
      const u=x-p[a],v=z-p[a+2]
      const s=p[c]-p[a],t=p[c+2]-p[a+2]
      const f=p[d]-p[a],g=p[d+2]-p[a+2]
      const det=s*g-t*f
      if(Math.abs(det)<1.e-8)continue
      const q=(u*g-v*f)/det,r=(s*v-t*u)/det
      if(q>=0&&r>=0&&q+r<=1)h=Math.max(h,p[a+1]*(1-q-r)+p[c+1]*q+p[d+1]*r)
    }
    return h
  }
}



function slipwayLines(slipSpot,slip){
  const lines=[]
  for(const off of [-.281,0,.281]){
    const u=-.803+3.684*off
    const points=[[u,1.536],[u,-2.595+off*4.354]]
    for(const [x,a,c] of slip)if(x>=1.614&&x<=25.08)points.push([x,(a+c)*.5+off*(c-a)])
    const stations=[]
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[p,q]=points[i]
      const n=Math.ceil(Math.hypot(x-p,z-q)*14)
      for(let j=0;j<=n;j++)stations.push(slipSpot(x+(p-x)*j/n,z+(q-z)*j/n))
    }
    lines.push(['slipway '+off,stations])
  }
  return lines
}

function clubLines(clubSpot,clubSlip){
  const lines=[]
  for(const side of [-1,0,1]){
    const sweep=[[-.693,17.893],[-.693+side*.336,14.629]]
    const deck=[...sweep,[-.532+side*.323,9.213],[-.768+side*.288,3.229]]
    for(const [x,a,d] of clubSlip.slice().reverse())sweep.push([x,(a+d)*.5+(d-a)*side*.244])
    sweep.push([-31.954,9.251+side*.948])
    for(const [id,line] of [['rigging',deck],['launch',sweep]]){
      const points=[]
      for(let k=1;k<line.length;k++){
        const [x,z]=line[k-1],[p,q]=line[k]
        const n=Math.ceil(Math.hypot(p-x,q-z)*14)
        for(let j=0;j<=n;j++)points.push(clubSpot(x+(p-x)*j/n,z+(q-z)*j/n))
      }
      lines.push([id+' '+side,points])
    }
  }
  return lines
}

function routes(alongshore,crossSection,slip){
  const lines=clubLines(clubSpot,clubSlip).concat(slipwayLines(slipSpot,westSlip))
  for(const {segments,gates} of alongshore){
    for(const offset of [-.32,0,.32]){
      const line=[]
      for(const e of segments){
        if(e.style==='bank')continue
        const n=Math.ceil(e.d*11)
        for(let i=0;i<n;i++){
          const q=crossSection(e,(i+.5)*e.d/n),d=q.w*.5+offset*Math.min(q.w*.557,1)
          line.push([q.x+q.nx*d,q.z+q.nz*d])
        }
      }
      for(let k=0;k<line.length;k+=1741){
        const pts=line.slice(Math.max(k-1,0),k+1741)
        lines.push(['walk '+Math.round(pts[0][0])+' '+offset,pts])
      }
    }
    for(const g of gates){
      const {tx,tz,x,z,width,run}=g
      for(const off of [-.29,0,.29]){
        const a=off*width
        const n=Math.ceil((run+2.81)*12)
        const line=Array.from({length:n+1},(_,i)=>{
          const d=.774-i*(run+2.81)/n
          return [x+a*tx-d*tz,z+a*tz+d*tx]
        })
        lines.push(['steps '+Math.round(x)+' '+off,line])
      }
    }
  }
  for(const off of [-.28,0,.28]){
    const line=[]
    for(let k=1;k<slip.length;k++){
      const [a,x,,w]=slip[k-1],[c,t,,u]=slip[k]
      const n=Math.ceil((c-a)*10)
      for(let j=0;j<n;j++){
        const f=j/n,z=a+(c-a)*f
        if(z< -521)continue
        line.push([x+(t-x)*f+off*(w+(u-w)*f),z])
      }
    }
    lines.push(['slip '+off,line])
  }
  return lines
}

function follow(lines,region,eye,toLocal,alt){
  const issues=[],first=new Set()
  let count=0,maxStep=0,blocked=0
  for(const [name,line] of lines){
    for(const list of [line,line.slice().reverse()]){
      let prior=null
      for(const [x,z] of list){
        const [a,b]=toLocal(x,z)
        const y=region.floor(a,b,prior)
        const diff=Math.abs(y-(prior??y))
        const hit=region.blocked(a,b,prior)
        if(!Number.isFinite(y)||diff>.185||hit){
          const id=Math.floor(x/2)+','+Math.floor(z/2)
          if(!first.has(id)&&issues.length<23){
            issues.push([name,...[x,z,y+alt,diff].map(n=>Number(n.toFixed(3))),hit])
            first.add(id)
          }
        }
        if(hit)blocked++
        maxStep=Math.max(maxStep,diff)
        prior=y
        eye.x=a;eye.y=y+1.67;eye.z=b
        count++
      }
    }
  }
  return {count,maxStep,blocked,issues}
}

const sites=new Map(),pieces=[]
const key=(x,z)=>Math.floor(x/120)*65536+Math.floor(z/120)
const block=(x,z)=>sites.get(key(x,z))
let faces=0,solids=0
for(let x=7440;x<9720;x+=120)for(let z=-1080;z< -360;z+=120){
  if(!alongshore.some(s=>s.segments.some(e=>Math.abs(e.a.x-x-60)<81&&Math.abs(e.a.z-z-60)<81))&&(x!==9360||z!==-480))continue
  const item=site(x,z,0)
  const {b}=item
  sites.set(key(x,z),item)
  path.groups.set(key(x,z),{solids:b.obstacles})
  solids+=b.obstacles.length
  for(const [id,batch] of b.batches){
    assert(batch.p.every(Number.isFinite)&&batch.c.every(Number.isFinite)&&batch.n.every(Number.isFinite),id)
    if(['tidalConcrete','road','kerb','brick','lookoutDeck'].includes(id)){
      pieces.push({id,b,at:surface(b,id)})
    }
    faces+=batch.i.length/3
  }
}
path.apply(1)
const lines=routes(alongshore,crossSection,helierSlip)
const result=follow(lines,path,path.view.camera.position,toVilla,home.alt)


// Project a sample on each plank section, every stair and each slip
// section. A landing or turn can be emitted by the adjacent worker.
let deckGap=0,tests=0,bad=[]
function at(x,z,kind){
  const h=walkFloor(x,z)
  if(h==null)throw Error([x,z,kind])
  let y=-Infinity
  for(const q of pieces){
    if(!kind.includes(q.id)||Math.abs(q.b.cx-x)>81||Math.abs(q.b.cz-z)>81)continue
    y=Math.max(y,q.at(x,z))
  }
  const diff=Math.abs(h-y)
  if(diff>.011&&bad.length<6)bad.push([x,z,kind,h,y])
  deckGap=Math.max(deckGap,diff)
  tests++
}
for(const {segments,gates} of alongshore){
  for(const e of segments){
    if(e.style==='bank')continue
    const types=e.style==='timber'?['lookoutDeck']:e.style==='stone'||e.style==='cross'?['road']:['kerb']
    for(const f of [.039,.287,.482,.827,.929]){
      const q=crossSection(e,e.d*f)
      for(const offset of [.197,.446,.667]){
        const d=offset*q.w
        at(q.x+q.nx*d,q.z+q.nz*d,types)
      }
    }
  }
  for(const g of gates){
    for(let i=0;i<(g.n||4);i++){
      for(const off of [-.327,0,.327]){
        const d=(i+.536)*g.run/(g.n||4)
        at(g.x+off*g.tx*g.width+g.tz*d,g.z+off*g.tz*g.width-g.tx*d,['kerb'])
      }
    }
  }
}
for(let i=1;i<helierSlip.length;i++){
  const [z0,x0,,w0]=helierSlip[i-1],[z1,x1,,w1]=helierSlip[i]
  for(const f of [-.38,0,.38]){
    at((x0+x1+f*(w0+w1))*.5,(z0+z1)*.5,['tidalConcrete','road'])
  }
}


for(let i=1;i<clubSlip.length;i++){
  const [u,a,d]=clubSlip[i-1],[v,c,t]=clubSlip[i]
  for(const f of [.14,.5,.86]){
    at(...clubSpot((u+v)*.5,(a+c+f*(d+t-a-c))*.5),['tidalConcrete'])
  }
}
for(const v of [3.229,7.793,12.701,14.313,15.484,16.167]){
  at(...clubSpot(-.724,v),['lookoutDeck'])
}

for(let i=1;i<westSlip.length;i++){
  const [x,a,d]=westSlip[i-1],[u,p,q]=westSlip[i]
  if(u< -2.7)continue
  for(const f of [.148,.5,.862]){
    at(...slipSpot((x+u)*.5,(a+p+f*(d+q-a-p))*.5),u>2.055?['tidalConcrete']:['road'])
  }
}

assert.equal(result.blocked,0,JSON.stringify(result.issues))
assert.deepEqual(result.issues,[])
assert(result.maxStep<.18&&result.count>150000)
assert(faces<640000&&solids>250)
assert(tests>3400&&deckGap<.009,JSON.stringify(bad))
for(const [x,z] of [[9540,-544],[9430,-535],[7834,-877],[8922,-607]]){
  assert.equal(walkFloor(x,z),undefined)
}
for(const [x,z] of [[7610,-848],[8146,-670],[8390,-563],[9159,-503],[9515,-509]]){
  assert(Number.isFinite(walkFloor(x,z)))
  assert.equal(path.surfaceAt(...toVilla(x,z)),'paving')
}
console.log('Tāmaki Drive seawall, promenades, stair flights and slips',result.count,'walking samples,',
  tests,'deck checks, maximum floor gap',deckGap.toFixed(4),'m,',faces,'triangles')
