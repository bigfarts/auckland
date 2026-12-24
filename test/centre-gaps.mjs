// node test/centre-gaps.mjs
// Check each complete and clipped way in both surface atlases and
// exercise the actual low-profile reflector mesh, including joins.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {tracedReflectors} from '../src/auckland/streetscape-traces.js'
import {reflectors} from '../src/auckland/streetscape-studs.js'
import {centreSurvey,surveyedDivider} from '../src/auckland/streetscape-centre-gaps.js'
import gaps from '../src/auckland/streetscape-centre-gap-data.js'

const sheets=new Set()
let expected=0,clips=0,removed=0,kept=0,markers=0,overlap=0
for(const [id,[runs,parts]] of gaps){
  assert(id>0&&runs.length>=2&&runs.length%2===0)
  for(let i=0;i<runs.length;i+=2){
    assert(runs[i+1]-runs[i]>=230)
    if(i)assert(runs[i]>runs[i-1])
  }
  for(const [x,z] of parts)sheets.add(x/1200+'_'+z/1200)
  expected+=parts.length
}
function draw(item,local){
  const lines=[]
  let at,first
  const g={
    save(){},restore(){},setLineDash(w){assert.deepEqual(w,[])},beginPath(){},stroke(){first??=lines.slice()},fill(){},closePath(){},
    moveTo(x,z){at=[x,z]},
    lineTo(x,z){lines.push([...at,x,z]);at=[x,z]}
  }
  assert(surveyedDivider(g,item,local?.149:.104,'white',local))
  // The first stroke contains only the surviving default dashes.
  return first.map(row=>row.map((v,k)=>v+(local?(k%2?item.z:item.x):0)))
}

const prior=new Map()
for(const key of sheets){
  const source=readFileSync(new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url),'utf8')
  const {x,z,r}=unpackSheet(gunzipSync(Buffer.from(source.split('"')[3],'base64')))
  for(const [id,k,w,lanes,flags,speed,name,p] of r){
    if(!gaps.has(id))continue
    const item={id,k,w:w*.01,lanes,flags,speed,name,x,z,p}
    const plan=centreSurvey(item)
    assert(plan,name+' '+key)
    ++clips
    const changed=p.slice()
    changed[0]++
    for(const edit of [{lanes:3},{flags:flags|1},{speed:80},{p:changed},{w:item.w+.1},{x:x+1200}]){
      assert(!centreSurvey({...item,...edit}))
    }
    const near=draw(item,false),far=draw(item,true)
    assert.equal(near.length,far.length)
    near.forEach((row,i)=>row.forEach((v,k)=>assert(Math.abs(v-far[i][k])<.00001)))
    const lens=[]
    const b={size:2400,ox:x-600,oz:z-600,covers:()=>true,
      face(type,c,...vertices){
        if(c===0x393834)lens.push([0,2].map(k=>vertices.reduce((a,v)=>a+v[k],0)/4))
      }}
    const studs=reflectors(b,()=>0,{places:[]},[255,0,0,255],1)
    const vertices=[]
    let length=0
    for(let i=0;i<p.length;i+=2){
      const point={x:x+p[i]*.05,z:z+p[i+1]*.05}
      if(i){
        const a=vertices.at(-1),u=point.x-a.x,v=point.z-a.z,span=Math.hypot(u,v)
        length+=span
        a.tx=u/span;a.tz=v/span
        point.d=length
        studs(item,a,point)
      }
      vertices.push({...point,d:length})
    }
    const open=d=>[plan.gaps,plan.trace?.coverage||[]].some(r=>
      r.some((a,i)=>i%2===0&&d*10>=a&&d*10<=r[i+1]))
    assert.deepEqual(plan.gaps,gaps.get(id)[0])
    const at=d=>{
      const a=vertices.findLast(q=>q.d<=d-plan.start)
      return [a.x+a.tx*(d-plan.start-a.d),a.z+a.tz*(d-plan.start-a.d)]
    }
    const end=plan.start+length
    let count=0
    for(let d=10*Math.floor(plan.start/10);d<end;d+=10){
      if(d+1.5>=plan.start&&d+1.5<end){
        const [u,v]=at(d+1.5),tag=id+'_'+d
        const painted=near.some(([x,z,h,j])=>Math.hypot(h-u,j-v)+Math.hypot(x-u,z-v)<Math.hypot(h-x,j-z)+.00001)
        assert.equal(painted,!open(d+1.5),name+' at '+d)
        if(prior.has(tag)){
          const [a,b,state]=prior.get(tag)
          assert.equal(state,painted)
          assert(Math.hypot(a-u,b-v)<.00001)
          ++overlap
        }else{
          prior.set(tag,[u,v,painted])
          if(painted)++kept
          else ++removed
        }
      }
      if(d%20===0&&d+6.5>=plan.start&&d+6.5<end&&!open(d+6.5)&&!open(d+1.5)){
        const [u,v]=at(d+6.5)
        assert(lens.some(([x,z])=>Math.hypot(u-x,v-z)<.00001),name)
        count++
      }
    }
    if(plan.trace)for(const p of tracedReflectors(plan.trace)){
      assert(lens.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<.00001))
      count++
    }
    assert.equal(lens.length,count,name)
    markers+=count
  }
}
assert.equal(clips,expected)
assert(overlap&&removed&&kept&&markers)
console.log({sheets:sheets.size,ways:gaps.size,clips,overlap,removed,kept,markers})
