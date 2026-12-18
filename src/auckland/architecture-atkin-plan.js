// 35 Tāmaki Drive, corner of Atkin Avenue. The parcel outline and two
// LINZ structures represent different, overlapping parts of one development.
// Work in metres along Tāmaki then south along the shops. Heights are NZVD.
export const atkinFront=3978541,atkinCanopy=3978551,atkinRear=-425029476
export const atkinAxes=[7093,-858.3,.324]
const [X,Z,angle]=atkinAxes,c=Math.cos(angle),s=Math.sin(angle)
export const atkinPoint=(u,v)=>[X+c*u-s*v,Z+s*u+c*v]
const along=(x,z)=>(x-X)*c+(z-Z)*s
const south=(x,z)=>(z-Z)*c-(x-X)*s
const near=(x,z)=>x>7077&&x<7115&&z> -846&&z< -807

export const shopline=17.087,edge=19.314,back=34.612
export const join=13.593,west=.704,tail=14.02,lane=40.268
export const start=33.543,sweep=37.982,inner=6.864,radius=lane-sweep
export const outer=44.726,apron=18.783,outerWall=.324
export const north=[[1.588,1.465],[1.588,join],[18.447,join],[18.447,3.693],[16.725,1.465]]
export const southWing=[[west,join],[west,start],[outerWall,37.162],[outerWall,outer],[apron,outer],
  [apron,lane],[tail,lane],[tail,back],[edge,back],[edge,join]]

// Decimetre paths are relative to the AKL2 sheet. Keep the surveyed
// canopy open and crop the rear building to its own ground-floor shops.
function outline(sites){
  return sites.flatMap(([u,v])=>{
    const [x,z]=atkinPoint(u,v)
    return [Math.round((x-6000)*10),Math.round((z+1200)*10)]
  })
}
export function atkinFootprint(r){
  if(r[0]===atkinCanopy)return [r[0],r[1],24,34,34,r[5],11,1,0]
  if(r[0]===atkinRear)return [r[0],outline(southWing),24,36,38,0x666567,4,1,0]
  if(r[0]===atkinFront)return [r[0],outline(north),24,65,76,0xb4b7b4,4,2,1]
  return r
}

export const terrace=(u,v)=>6.236-.0163*u-.0012*Math.max(0,v-17)
export function turnAt(v){
  if(v<=sweep)return inner
  const d=Math.min(radius,v-sweep)
  return inner+radius-Math.sqrt(Math.max(0,radius*radius-d*d))
}
export const westAt=v=>west+Math.max(0,Math.min(1,(v-start)/(37.162-start)))*(outerWall-west)
export const rampStations=[
  [outerWall,5.574],[2,5.412],[4.51,5.184],[6.37,4.965],[8.347,4.646],
  [14.111,3.281],[17.661,2.447],[apron,2.324]
]
export function rampLip(u){
  for(let i=1;i<rampStations.length;i++){
    const [x,h]=rampStations[i]
    if(u>x)continue
    const [a,b]=rampStations[i-1]
    return b+(h-b)*Math.max(0,(u-a)/(x-a))
  }
  return rampStations.at(-1)[1]
}
// The inner return is markedly steeper than the outside. It joins a
// lightly cambered parking slab, then the straight grade to the footway.
export function riseAt(u,v){
  const t=Math.max(0,Math.min(1,(v-start)/(lane-start)))
  const h=terrace(u,start)
  const profile=h+(rampLip(u)-h)*t
  return profile-.042*Math.sin(Math.PI*t)
}

export function atkinOpen(id,x,z,r){
  if(id===atkinCanopy)return true
  if(id!==atkinRear)return false
  const u=along(x,z),v=south(x,z)
  if(v>lane+r&&v<outer-r&&u>=apron-r)return true
  return v<lane-r&&(u>shopline+.12+r||v>back+r&&u>tail+r)
}
function upper(u,v,h){
  if(v<join||v>outer||u<westAt(v))return null
  if(v>=lane)return u<=apron?rampLip(u):null
  if(u>(v>back?tail:edge))return null
  if(u>shopline+.12&&(h==null||h<4.179))return null
  return v>=start&&u<turnAt(v)?riseAt(u,v):terrace(u,v)
}
export function atkinFloor(x,z,h){
  if(!near(x,z))return null
  return upper(along(x,z),south(x,z),h)
}
// The front arcade remains walkable below the parking surface. A turn
// kerb prevents jumping from the high slab onto the inside of the ramp.
export function atkinBlocked(x,z,h){
  if(!near(x,z))return
  const u=along(x,z),v=south(x,z)
  const y=upper(u,v,h)
  if(y==null)return
  if(h!=null&&Math.abs(y-h)>.68)return true
  if(v<join+.292||u<westAt(v)+.362||v>outer-.36)return true
  if(v>=lane){
    if(u>=inner+radius&&v<lane+.382&&u<apron-.442)return true
  }else{
    if(u>edge-.406||v>back-.387&&u>tail-.317)return true
    if(v>start-.159&&v<sweep&&Math.abs(u-inner)<.357)return true
    if(v>=sweep&&u<inner+radius){
      if(Math.abs(Math.hypot(u-inner-radius,v-sweep)-radius)<.352)return true
    }else if(v>lane-.391)return true
    // One vehicle, its orientation and extent, from the 2024 returns.
    if(Math.abs(u-15.245)<2.36&&Math.abs(v-17.124)<1.148)return true
  }
  return false
}

export function atkinPaving(g,b){
  if(Math.abs(b.cx-7095)>b.size*.5+27||Math.abs(b.cz+834)>b.size*.5+34)return
  g.save()
  g.transform(c,s,-s,c,X,Z)
  g.fillStyle='#00ff00'
  g.fillRect(1.061,-2.597,16.453,5.831)
  g.fillRect(15.978,1.016,5.999,34.951)
  g.fillRect(12.912,31.543,7.627,10.081)
  g.fillStyle='#00edff'
  g.fillRect(5.613,lane,14.621,outer-lane)
  g.restore()
}
