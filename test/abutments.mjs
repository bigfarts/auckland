import {district} from './district.mjs'
import assert from 'node:assert/strict'
const {area,world}=district()
const ends=new Map()
for(const ss of world.bridges.owners.values())for(const s of ss)for(const [key,p,sign] of [['start',s.a,-1],['end',s.b,1]])if(s[key]){
  const id=[Math.round(p.x*20),Math.round(p.z*20)].join('_')
  if(!ends.has(id))ends.set(id,[])
  ends.get(id).push({s,p,sign})
}
const errors=[],checks=new Map()
const all=process.argv.includes('--all')
const diag=process.argv.includes('--diag')
const items=[...ends.values()].filter(a=>a.length===1).map(a=>a[0]).sort((a,b)=>
    (Math.floor(a.p.x/1200)-Math.floor(b.p.x/1200))*1e6+a.p.z-b.p.z)
for(const {s,p,sign} of items){
  if(!all&&(Math.abs(p.x)>3200||Math.abs(p.z)>4400))continue
  const {tx,tz,route:r}=s
  area(p.x,p.z,14)
  if(!world.at(p.x,p.z))continue
  const k=r.k<=9?'vehicle':'foot'
  const type=k+(r.ramp?' ramp':' bridge')
  if(!checks.has(type))checks.set(type,{total:0,over20:0,over50:0,over100:0})
  const counts=checks.get(type)
  const half=r.id===8371382?13:r.half
  let worst=0,off=0
  const gauge=k==='foot'?.45:.83
  for(const f of [-gauge,0,gauge]){
    const dist=.91
    const x=p.x-p.nz*dist*sign+p.nx*half*f,z=p.z+p.nx*dist*sign+p.nz*half*f
    const y=world.terrain(x,z)
    const diff=p.y+.052-y
    if(Math.abs(diff)>Math.abs(worst)){worst=diff;off=f}
  }
  counts.total++
  const w=Math.abs(worst)
  if(w>.2)counts.over20++
  if(w>.5)counts.over50++
  if(w>1)counts.over100++
  if(w>.2||r.id===8371382)errors.push([+worst.toFixed(2),off,r.name,r.id,+p.x.toFixed(1),+p.z.toFixed(1),k])
}
const sorted=errors.filter(p=>p[6]==='vehicle').sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]))
console.log(Object.fromEntries(checks))
if(diag)console.log(sorted.slice(0,16))
if(!all)console.log(sorted.filter(p=>p[2]==='Karangahape Road'))

