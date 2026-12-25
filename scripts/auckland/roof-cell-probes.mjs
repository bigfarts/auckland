// Compare the maximum *rendered* height near each measured cell centre.
// A pitched plane reaches its high point towards its ridge. A traversing
// stack or taller intersecting wing can instead win one of these rays.
import {roofComparison} from './roof-compound-surface.mjs'

const rings=[.435,.335,.495]
const directions=12
const count=1+rings.length*directions
export function cellComparison(points,world,s,raw,records){
  const rays=new Map()
  for(const {r} of records){
    const cells=points.get(r[0])
    if(!cells)continue
    const samples=[]
    for(const [i,j]of cells){
      samples.push([i+.5,j+.5])
      for(const radius of rings)for(let a=0;a<directions;a++){
        const angle=2*Math.PI*a/directions
        samples.push([i+.5+radius*Math.cos(angle),j+.5+radius*Math.sin(angle)])
      }
    }
    rays.set(r[0],samples)
  }
  const heights=roofComparison(rays,world,s,raw,records,'levels')
  return (old,row,far,guard=false)=>{
    const cells=points.get(row[0])
    const [n,...surfaces]=heights(old,row,far)
    if(n!==cells.length*count)throw Error('Mismatched measurement count')
    const errors=ring=>[cells.length,...surfaces.map(h=>cells.map(([,,y],k)=>{
      const first=count*k
      let value=h[first]
      for(let a=1;a<=directions;a++)value=Math.max(value,h[first+ring*directions+a])
      return Math.abs(value-y)
    }))]
    if(!guard)return errors(0)
    return rings.map((_,i)=>{
      const [n,...rows]=errors(i)
      return [n,...rows.map(a=>a.reduce((v,h)=>v+h,0))]
    })
  }
}
