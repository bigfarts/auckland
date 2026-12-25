// Eastport Service Centre. Three private, one-way building passages
// meet the 5 cm endpoints of the six archived parking aisles.
import {loaderSite} from './architecture-loader-plan.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {plateStamp} from './architecture-plate-plan.js'

const ramps=[
  [1153134849,1153134854,587089838,1153134852,3193902775,21371,21525,21144,22176],
  [1153134850,1153134847,53872200,1153134855,4074826599,21463,21557,21241,22210],
  [1153134851,1153134848,3080306569,1153134853,3899492522,21564,21592,21339,22244]
]
const axis=loaderSite.axis,c=Math.cos(axis[2]),s=Math.sin(axis[2])
function local(x,z){
  const a=x-axis[0],b=z-axis[1]
  return [a*c+b*s,b*c-a*s]
}
const centre=(x,z)=>local(x*.05+1200,z*.05-2400)
const paths=ramps.map(([,,,,,u,v,x,z])=>[...centre(u,v),...centre(x,z)])
export const gap=2.03
export function aisle(j,z){
  const [a,t,b,d]=paths[j]
  return a+(b-a)*(z-t)/(d-t)
}
export function eastportPass(x,z,r=0){
  const [u,v]=local(x,z)
  for(let k=0;k<3;k++)if(Math.abs(u-aisle(k,v))+r<gap)return true
  return false
}
export const north=x=>-41.901-.01292*(x+55)
export const south=x=>-24.5-.0142*(x+55)
export const back=x=>-48.15-.013*(x+55)
export const side=z=>-43.115+.01325*(z+33.4)
export const lower=(x,z)=>9.432+.00082*(x+55)+.04106*(z+38)
export const upper=(x,z)=>12.509-.000056*(x+55)+.05086*(z+38)
export const crest=x=>-33.248-.00414*(x+55)
export const gable=(x,z)=>25.231+.000456*(x+55)-.05607*Math.abs(z-crest(x))
export function eastportTop(x,z){
  const [u,v]=local(x,z)
  return v<north(u)?upper(u,v):gable(u,v)
}
const band=f=>{
  const l=-66.76,r=side(f(-43))
  return [[l,f(l)],[r,f(r)]]
}
export const join=band(south)
const ring=f=>[...band(f),join[1],join[0]].flatMap(p=>{
  const [x,z]=loaderSite.point(...p)
  return [Math.round((x-1200)*10),Math.round((z+2400)*10)]
})
const label='Eastport Service Centre',id=3920719
const replacement=JSON.stringify([id,ring(back),32,88,220,0xe0d8c6,6,1,0,label,[[220,ring(north)]],[]])
export const eastportHost=r=>r?.[0]===id&&JSON.stringify(r)===replacement

function source(row,direct){
  if(!row||row[0]!==id||row[9]!==label||row[5]!== (direct?13354687:14735826))return false
  return row.length===12&&!direct&&plateStamp(row)===698392001||
    row.length===14&&plateStamp(row)===724475807
}
export function eastportSky(rows){
  const k=rows.findIndex(q=>q[0]===id)
  if(source(rows[k],true))rows[k]=JSON.parse(replacement)
}
export function eastportRows(b,r){
  const index=b.findIndex(q=>q[0]===id)
  if(!source(b[index],false))return false
  const rows=[]
  for(const [key,i,h,j,g,x,z,u,v] of ramps){
    const start=r.find(q=>q[0]===i),end=r.find(q=>q[0]===j)
    if(!start||!end||r.some(q=>q[0]===key)||laneStamp(start)!==h||laneStamp(end)!==g)return false
    if(start[7].at(-2)!==x||start[7].at(-1)!==z||end[7][0]!==u||end[7][1]!==v)return false
    // Same k21 aisle format, width, one-way, dense and private flags.
    rows.push([key,21,287,1,137,start[5],'',[x,z,u,v]])
  }
  b[index]=JSON.parse(replacement)
  r.push(...rows)
  return true
}
