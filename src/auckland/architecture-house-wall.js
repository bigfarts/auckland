// The walking survey has IDs. A panorama has only a 60 m owner cell,
// a tenant code and the endpoints of each oriented exterior wall.
import {countedHome} from './architecture-counted-floors.js'
import {houseWalls} from './architecture-house-wall-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

const houses=new Map(),panels=new Map()
const key=(i,j,salt)=>(i*65536+j)*64+salt
for(const [id,,stamp,kind,material,tone,i,j,salt,form,ring] of houseWalls){
  const row={stamp,kind,material,tone,i,j,form,ring}
  houses.set(id,row)
  const k=key(i,j,salt)
  if(!panels.has(k))panels.set(k,[])
  panels.get(k).push(row)
}

export function mappedWall(m){
  const q=houses.get(m.id)
  if(q&&m.r[6]===q.kind&&Math.floor(m.x/60)===q.i&&Math.floor(m.z/60)===q.j&&
     structureStamp(m.r)===q.stamp)return q
  const home=countedHome(m.r)
  if(home?.tone!=null)return home
}

export function mappedPanel(city,k,salt){
  const j=k>>1,list=panels.get(key(city.owner[j],city.owner[j+1],salt))
  if(!list)return
  const p=city.position,t=k/4*3
  if(!p||t+5>=p.length)return
  const packed=p instanceof Int16Array,eps=packed?.018:.005
  for(const q of list){
    const x=packed?600:-Math.floor(q.i/20)*1200
    const z=packed?600:-Math.floor(q.j/20)*1200
    const scale=packed?1/32:1
    const a=x+p[t]*scale,b=z+p[t+2]*scale,c=x+p[t+3]*scale,d=z+p[t+5]*scale
    const v=q.ring
    for(let l=v.length-2,r=0;r<v.length;l=r,r+=2)
      if(Math.abs(a-v[l]*.1)<eps&&Math.abs(b-v[l+1]*.1)<eps&&
         Math.abs(c-v[r]*.1)<eps&&Math.abs(d-v[r+1]*.1)<eps)return q
  }
}
