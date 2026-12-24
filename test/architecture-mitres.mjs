// node test/architecture-mitres.mjs
// Check a gable, a hip, uneven observed projections, then actual roof
// envelopes across ten sheets using three illustrative spouting profiles.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {corners,edges,housePeak,houseWall,edgeLevel,eaveDrop,roof,fascia} from '../src/auckland/roofs.js'
import {spoutPlan,outlet,finishSpouting} from '../src/auckland/architecture-spouting.js'
import {joinReturns} from '../src/auckland/architecture-dripline.js'

const {get}=district()
const square=[[0,0],[0,8],[16,8],[16,0]]
const code=(q,a)=>(q[0]-a.cx)*a.nz-(q[2]-a.cz)*a.nx

const drift=(p,e)=>p[0]*e.nz-p[1]*e.nx
const rattle=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[2]-q[2])+Math.abs(p[1]-q[1])
const stats={plans:0,runs:0,mitres:0,capped:0,squared:0,recessed:0,sockets:0,minRoom:Infinity,triangles:0}
function view(m,style,over,level,check=false){
  const {s,r,id}=m
  const outline=s?corners(r[1],s):square
  const lines=edges(outline)
  const p={modern:id%3===1,old:id%3===2,salt:id%10,trim:0x994332,frame:0x453465}
  const b=new District({blocked:()=>false},0,0,1,level,1)
  const stub={level,face(){},line(){}}
  const plan=spoutPlan(p,level)
  const skin=roof(stub,outline,[],lines,houseWall(r,outline,lines),housePeak(r,outline,lines),style,r[5],true,'roof',r[12],outline,eaveDrop(r))
  if(check){
    lines[1].coverDepth=.62
    joinReturns(lines,over)
  }
  for(const e of lines){
    const start=plan.runs.length
    fascia(stub,e,edgeLevel(e,skin),skin,p.trim,p.frame,true,false,'plaster',e.coverDepth??over,null,null,null,plan)
    outlet(b,e,p,()=>0,0,plan,start,{windows:[],decks:[]},true)
  }
  const before=plan.sockets.map(q=>({...q.best}))
  finishSpouting(b,plan)
  let prev=plan.runs.at(-1)
  let squared=0
  for(const run of plan.runs){
    const e=run.e
    const dist=Math.hypot(run.a.u-prev.d.u,run.a.v-prev.d.v,run.a.outer-prev.d.outer)
    if(dist<.001){
      stats.mitres++
      assert(rattle(run.l,prev.r)<.009,'Unsupported gutter joint '+id)
      assert(Math.hypot(run.L[0]-prev.R[0],run.L[1]-prev.R[1])<.002)
    }else{
      stats.capped+=2
      for(const [q,n,sign] of [[run,run.L,-1],[prev,prev.R,1]]){
        const extension=sign*drift(n,q.e)
        assert(extension<=.0101,'Pointed end '+id)
        if(extension<-.01)stats.recessed++
        if(sign>0?q.end:q.start)squared++
      }
    }
    prev=run
    const w=code(run.r,e)-code(run.l,e)
    const turn=drift(run.R,e)-drift(run.L,e)
    assert(w>=.103&&w+turn*.091>=.019,'Reversed channel '+id)
    stats.runs++
  }
  for(const [i,q] of plan.sockets.entries()){
    const {best,e}=q
    let room=-Infinity
    for(const run of plan.runs)if(run.e===e){
      const l=code(run.l,e),r=code(run.r,e)
      const {u,d,h}=best
      if(!(u>=l&&u<=r))continue
      const t=(u-l)/(r-l)
      const y=run.l[1]+(run.r[1]-run.l[1])*t
      const z=(run.l[0]+(run.r[0]-run.l[0])*t-e.cx)*e.nx+
        (run.l[2]+(run.r[2]-run.l[2])*t-e.cz)*e.nz
      if(Math.abs(y-h)<.0002&&Math.abs(z-d)<.0002)room=Math.max(room,Math.min(r-u,u-l))
    }
    // Squaring a stop can change the interpolated invert height on
    // a gently falling run. Retain the pipe axis and wall attachment.
    for(const field of ['x','z','t','u','y','d'])assert.equal(best[field],before[i][field])
    assert(room>=.058,'Outlet misses its channel '+id)
    stats.minRoom=Math.min(stats.minRoom,room)
    stats.sockets++
  }
  if(!s)assert.equal(squared,style===2?4:0)
  stats.squared+=squared
  stats.plans++
  stats.triangles+=b.finish().parts.reduce((sum,q)=>sum+q.i.length/3,0)
}
for(let id=0;id<3;id++)for(const style of [1,2])for(const level of [0,1]){
  const r=[id,[],0,30,46,0x888888,1,1,style]
  view({r,id},style,.365,level,false)
  view({r,id},style,.365,level,true)
}
for(const key of ['-7_5','-3_2','3_-22','9_5','-1_-1','6_10','-9_2','11_4','-6_-24','12_10']){
  const s=get(key)
  let count=0
  for(const r of s.b){
    if(r[0]<1||r[6]!==1||!r[8]||r[10]?.length||r[11]?.length||r[14]?.length)continue
    const m={s,r,id:r[0]}
    for(const level of [0,1])view(m,r[8],[.209,.392,.508][count%3],level)
    if(++count>=105)break
  }
}
assert(stats.plans>1000&&stats.mitres>1000&&stats.squared>1000&&stats.recessed>500)
assert(stats.triangles<stats.plans*590)
console.log(stats)
