import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {rawGrade,surfaceAt} from '../src/auckland/archive.js'
const {world,keys,get}=district()
const all=process.argv.includes('--all')
const details=process.argv.includes('--diag')
const sample=['-1_0','-1_2','-3_4','-4_4','0_0','0_-7','8_-7','-17_2','-8_7','-4_-5','0_-1','2_1','1_-1','15_15','10_13']
function evaluate(){
  let total=0,before=0,after=0,failed=0
  const tail=[],h1=new Uint32Array(4001),h2=h1.slice()
  return {
    add(d1,d2,x,z,name,id){
      total++
      before+=d1;after+=d2
      h1[Math.min(4000,Math.round(1000*d1))]++
      h2[Math.min(4000,Math.round(1000*d2))]++
      if(d2>.26&&d1+.04<d2)failed++
      if(d2<.128||tail.length===8&&d2<tail.at(-1)[0])return
      tail.push([d2,+d1.toFixed(3),+x.toFixed(1),+z.toFixed(1),name,id])
      tail.sort((a,b)=>b[0]-a[0])
      if(tail.length>8)tail.pop()
    },
    show(name){
      const pct=(h,q)=>{
        let sum=0
        for(let i=0;i<h.length;i++){
          sum+=h[i]
          if(sum>=total*q)return i/1000
        }
      }
      const report=(a,h)=>[+(a/total).toFixed(4),...[.5,.9,.99,.999,1].map(q=>pct(h,q))]
      console.log(name,total,'mean median p90 p99 p99.9 max',report(before,h1),'-->',report(after,h2),failed)
      if(details)console.log(tail.map(([g,...rest])=>[+g.toFixed(3),...rest]))
      return {total,before,after,p99:pct(h2,.99)}
    }
  }
}
const streets=evaluate(),paths=evaluate(),grades=evaluate()
let patches=0
const drains=[]
for(const key of (all?keys:sample)){
  const s=get(key)
  if(!s)continue
  if(s.mesh)patches++
  for(const [id,k,w,n,flags,speed,name,a] of s.r){
    if(flags&6||k<2||k>15||k===14||k===9||world.motorways.ids.has(id))continue
    const half=k>9?Math.min(.76,w*.004):w*.00394
    for(let i=2;i<a.length;i+=2){
      const dx=(a[i]-a[i-2])*.05,dz=(a[i+1]-a[i-1])*.05
      const d=Math.hypot(dx,dz)
      if(d<.09)continue
      const n=Math.ceil(d/6),tx=dx/d,tz=dz/d
      for(let j=0;j<n;j++){
        const x=s.x+.05*a[i-2]+dx*(j+.5)/n,z=s.z+.05*a[i-1]+dz*(j+.5)/n
        if(x<s.x+half+1||x>=s.x+1199-half||z<s.z+half+1||z>=s.z+1199-half)continue
        const du=tz*half,dv=-tx*half
        const old=Math.abs(rawGrade(s,x+du,z+dv)-rawGrade(s,x-du,z-dv))/(2*half)
        const next=Math.abs(surfaceAt(s,x+du,z+dv)-surfaceAt(s,x-du,z-dv))/(2*half)
        if(k>9)paths.add(old,next,x,z,name,id)
        else{
          streets.add(old,next,x,z,name,id)
          const g1=Math.abs(rawGrade(s,x+tx,z+tz)-rawGrade(s,x-tx,z-tz))*.5
          const g2=Math.abs(surfaceAt(s,x+tx,z+tz)-surfaceAt(s,x-tx,z-tz))*.5
          grades.add(g1,g2,x,z,name,id)
          if(id===119537145)drains.push(g2)
        }
      }
    }
  }
}
const covered=streets.show('Cross-street')
const trail=paths.show('Cross-path')
const gradesResult=grades.show('Along street')
console.log({patches,drains})
assert(covered.total>5000&&trail.total>2000&&patches>5)
assert(covered.after<covered.before)
assert(trail.after<trail.before)
assert(gradesResult.after<gradesResult.before)
assert(drains.length>=3&&Math.max(...drains)<.17)
