import {axis} from './university-clock-plan.js'
import {houses,atLanding,houseSite,entrance} from './university-princes-plan.js'
import {twentySeven,pembridge,stables} from './university-princes-bays.js'
import {sonoma,ellesmere,hamurana} from './university-princes-verandahs.js'
import {universityHouse,lowerHall,stair,bowenFloor} from './university-synagogue.js'

const villa=[sonoma,ellesmere,twentySeven,hamurana,pembridge]
export function princesBuilding(b,m){
  if(m.id<3973002||m.id>3973016)return false
  const index=houses.findIndex(s=>s.id===m.id)
  if(villa[index]){
    const s=houses[index],f=houseSite(b,s)
    villa[index](f,s)
    entrance(f,s)
    return true
  }
  if(m.id===3973010){
    stables(b)
    return true
  }
  if(m.id===3973004){
    lowerHall(b)
    return true
  }
  if(m.id===3973002){
    universityHouse(b)
    return true
  }
  return false
}
export function princesArcade(id,x,z,r=.218){
  if(id===3973004){
    const [u,v]=axis(x,z)
    return u> -67.836+r&&u< -64.859-r&&v< -145.561-r
  }
  if(id!==3973002)return id>=3973006&&id<=3973016&&atLanding(x,z,r,id)!=null
  const [u,v]=axis(x,z)
  return u> -43.686+r&&Math.abs(v+147.855)<1.667-r
}
export function princesFloor(x,z){
  const landing=atLanding(x,z)
  if(landing!=null)return landing
  if(x<1713||x>1780||z< -863||z> -815)return null
  const [u,v]=axis(x,z)
  if(u< -73)return bowenFloor(u,v)
  if(u> -67.61&&u< -64.96&&v>=stair.toe&&v< -145.564){
    if(v>=stair.last)return stair.top
    const index=1+Math.floor((v-stair.toe)*stair.n/(stair.last-stair.toe))
    return stair.grade+index*(stair.top-stair.grade)/stair.n
  }
  if(u>=-43.741&&u<=-42.188&&Math.abs(v+147.855)<1.834)return u< -42.546?44.06:43.997
  return null
}
