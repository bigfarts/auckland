// Reconstruct both emitted surfaces from the same archive record. Optional
// probes compare their triangles to the DSM and the rounded Python fit.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {corners,edges,roof} from '../src/auckland/roofs.js'
import {pathBounds} from '../src/auckland/world.js'
import {rowPitch} from '../src/auckland/architecture-row-pitch.js'
import {foldedRoof} from '../src/auckland/architecture-folds.js'

const records=JSON.parse(readFileSync(new URL('../scripts/auckland/row-pitch.json',import.meta.url)))
const probes=process.argv[2]?new Map(readFileSync(process.argv[2],'utf8').trim().split('\n')
  .map(line=>JSON.parse(line)).map(([key,id,n,cells])=>[id,{key,n,cells}])):null
const read=(part,key)=>{
  const path=new URL('../Auckland-data/'+part+'/'+key+'.js',import.meta.url)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const close=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,a+' != '+b)
function surface(){
  const triangles=[]
  let area=0
  function add([x,y,z],b,c){
    const dx=b[0]-x,dz=b[2]-z,ex=c[0]-x,ez=c[2]-z
    const det=dx*ez-dz*ex
    if(Math.abs(det)<1e-10)return
    area+=Math.abs(det)*.5
    triangles.push((u,v)=>{
      const p=((u-x)*ez-(v-z)*ex)/det,q=((v-z)*dx-(u-x)*dz)/det
      if(p>=-1e-7&&q>=-1e-7&&p+q<=1.0000001)return y+p*(b[1]-y)+q*(c[1]-y)
    })
  }
  return {
    level:3,mode:19,line(){},
    face(material,colour,a,b,c,d){
      if(material==='far')return
      add(a,b,c)
      if(d)add(c,d,a)
    },
    height(x,z){
      for(const evalAt of triangles){
        const y=evalAt(x,z)
        if(y!==undefined)return y
      }
      assert.fail('Gap above '+x+','+z)
    },
    get area(){return area}
  }
}

const ids=new Set(),training=[],held=[]
let ridges=0
for(const [key,page] of Object.entries(records)){
  assert.notEqual(key,'-7_-7')
  const s=unpackSheet(read('sheets',key),false,read('roofs',key))
  for(const record of page){
    const id=record[0],r=s.b.find(row=>row[0]===id)
    assert(r&&!ids.has(id))
    ids.add(id)
    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
    const h=rowPitch(m,record)
    assert(h&&h.section===record[4])
    assert.equal(h.nursery,h.section[4]===1)
    assert.equal(h.clerestory,h.section[4]===3)
    assert.equal(rowPitch(m,null),undefined)
    for(const [i,v] of [[1,r[1].map((x,i)=>x+Number(i===0))],[2,r[2]+1],[4,r[4]+1],
        [6,r[6]+1],[8,r[8]+1],[9,'revised'],[10,[1]],[11,[[1]]],[12,[1]],[13,[1]],[14,[1]]]){
      const changed=r.slice()
      changed[i]=v
      assert.equal(rowPitch({...m,r:changed},record),undefined)
    }
    for(const section of [[0,0,0,500,0],[0,7000,-10,500,0],[0,7000,0,380,3],[0,7000,0,500,2]]){
      assert.equal(rowPitch(m,[...record.slice(0,4),section]),undefined)
    }
    const ring=corners(r[1],s),lines=edges(ring)
    const old=surface(),next=surface()
    roof(old,ring,[],lines,(r[2]+r[3])*.1,(r[2]+r[4])*.1,r[8],r[5],false)
    foldedRoof(next,m,ring,lines,h.wall,h.peak,r[5],h.section)
    close(old.area,next.area,.0001)
    const span=ring.map(p=>h.v(...p))
    const peaks=h.creases(Math.min(...span),Math.max(...span)).filter(v=>h.top(v)>h.peak-.001)
    assert(peaks.length>=2)
    ridges+=peaks.length
    for(const e of lines){
      const cuts=h.bends(e)
      for(let i=1;i<cuts.length;i++){
        const l=cuts[i-1],d=cuts[i]
        assert(d>l)
        const at=t=>h(e.x+t*(e.u-e.x),e.z+t*(e.v-e.z))
        close((at(l)+at(d))*.5,at((l+d)*.5),.0001)
      }
    }
    if(!probes)continue
    const sample=probes.get(id)
    assert.equal(sample.key,key)
    assert.equal(sample.n,peaks.length)
    let before=0,after=0,n=0
    for(const [i,j,mm,oldMm,newMm,fit] of sample.cells){
      const x=s.x+i+.5,z=s.z+j+.5
      const y=old.height(x,z),v=next.height(x,z)
      close(y,oldMm*.001,.000501)
      close(v,newMm*.001,.000501)
      close(h(x,z),v)
      const [a,b,c]=h.point(h.u(x,z),v,h.v(x,z))
      close(a,x)
      close(b,v)
      close(c,z)
      const p=Math.abs(y-mm*.001),q=Math.abs(v-mm*.001)
      ;(fit?training:held).push([p,q])
      if(!fit){before+=p;after+=q;n++}
    }
    assert(n>=7&&after<before,'Withheld '+id)
  }
}
if(probes){
  assert.equal(probes.size,ids.size)
  for(const [name,values] of [['training',training],['held',held]]){
    const stats=[0,1].map(i=>{
      const v=values.map(a=>a[i]).sort((a,b)=>a-b)
      return [v.reduce((s,a)=>s+a,0)/v.length,v[Math.floor(v.length*.5)],v[Math.floor(v.length*.85)]]
    })
    assert(stats[1].every((v,i)=>v<stats[0][i]*.6))
    console.log(name,values.length,'mean, median, p85 in metres',stats.map(row=>row.map(v=>v.toFixed(4))))
  }
}
assert(ids.size>0)
console.log(ids.size,'original footprints,',ridges,'parallel ridges')

// Verify live worker geometry and both forms of the skyline. A good
// regression score is insufficient if another roof still hides the result.
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {measuredRow} from '../src/auckland/architecture-row-pitch.js'
import {rowSections,rowRanges} from '../src/auckland/architecture-row-pitch-data.js'
import {openingHeight} from '../src/auckland/roofs.js'

assert.deepEqual(rowSections,records)
const {area,world}=district()
let profiles=0,triangles=0
for(const [key,rows] of Object.entries(rowRanges)){
  const [i,j]=key.split('_').map(Number)
  const packed=outlook(read('outlook',key)).city,active=new Set(packed.index)
  for(const [start,count,,archived] of rows.slice(2)){
    for(let k=start;k<start+count;k++)assert(!active.has(k),'Old roof '+archived[0])
    const s={x:i*1200,z:j*1200}
    const {x,z}=pathBounds(archived[1],.1,s.x,s.z)
    area(x,z,210)
    const m=[...world.houses(x,z,3)].find(q=>q.id===archived[0])
    assert(m)
    const f=measuredRow(m),sky=measuredRow({...m,r:archived},true)
    assert(sky&&f,m.id)
    const ring=corners(m.r[1],m.s)
    const sides=edges(ring)
    const expected=Math.abs(sides.reduce((a,e)=>a+(e.x-x)*(e.v-z)-(e.z-z)*(e.u-x),0))*.5
    const cover=openingHeight(m,sides)
    for(const [u,v] of ring){
      close(cover(u,v)+m.r[2]*.1,f(u,v))
      close(sky(u,v),f(u,v))
    }
    function check(p,index,ox=0,oz=0,scale=1){
      let result=0
      for(let k=0;k<index.length;k+=3){
        const q=index[k]*3
        if(Math.abs(p[q]*scale+ox-x)>150||Math.abs(p[q+2]*scale+oz-z)>150)continue
        const [a,b,c]=[0,1,2].map(n=>{
          const t=3*index[k+n]
          return [p[t]*scale+ox,p[t+1]*scale,p[t+2]*scale+oz]
        })
        if(![a,b,c].every(([u,y,v])=>Math.abs(y-f(u,v))<(scale===1?.002:.048)))continue
        result+=Math.max(0,((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))*.5)
        triangles++
      }
      return result
    }
    for(const level of [0,1,2]){
      const b=new District(world,x-.01,z-.01,.02,level,1)
      homes(b)
      const parts=b.finish().parts
      const roofs=parts.filter(q=>q.id==='archIron'||q.id==='growPane')
      const covered=roofs.reduce((n,q)=>n+check(q.p,q.i,b.ox,b.oz),0)
      assert(Math.abs(covered-expected)<.05,'Street coverage '+[m.id,level,covered,expected])
      for(const q of parts)assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
    }
    const model=blocks([[i,j,[archived]]])
    close(check(model.position,model.index),expected,.127)
    // Restrict the historical page to the new claimant in its 60 m cell.
    const idx=[]
    for(let k=0;k<packed.index.length;k+=3){
      const t=packed.index[k]
      if(t>=rows[0]&&packed.owner[t*2]===Math.floor(x/60)&&packed.owner[t*2+1]===Math.floor(z/60))
        idx.push(t,packed.index[k+1],packed.index[k+2])
    }
    const traced=check(packed.position,idx,s.x+600,s.z+600,1/32)
    assert(Math.abs(traced-expected)<expected*.009,'Sky coverage '+[m.id,traced,expected])
    profiles++
  }
}
assert.equal(profiles,10)
console.log('Parallel roof meshes',profiles,triangles)
