// NZTM. The public stop points include entries on both sides of a
// divided street so searches always work in metres, independent of yaw.
const metre=d=>d*.1
const cell=(x,z)=>x*65536+z
class Points{
  constructor(rows,decode){
    this.map=new Map()
    for(const [u,v,a,b] of rows){
      const x=metre(u),z=metre(v),key=cell(Math.floor(x/120),Math.floor(z/120))
      if(!this.map.has(key))this.map.set(key,[])
      this.map.get(key).push({x,z,...decode?.(a,b)})
    }
  }
  at(x,z,radius){
    const items=[]
    for(let i=Math.floor((x-radius)/120);i<=Math.floor((x+radius)/120);i++)
      for(let j=Math.floor((z-radius)/120);j<=Math.floor((z+radius)/120);j++){
        const list=this.map.get(cell(i,j))
        if(list)for(const a of list)if((a.x-x)**2+(a.z-z)**2<=radius**2)items.push(a)
      }
    return items
  }
}

const titled=(code,name)=>({code,name})
export class Transport{
  constructor(payload){
    const rows=JSON.parse(new TextDecoder().decode(payload))
    this.bus=new Points(rows.stops,titled)
    this.school=new Points(rows.school||[],(code,name)=>({code,name,school:true}))
    this.trains=new Points(rows.platforms,titled)
    this.ferries=new Points(rows.terminals,titled)
    this.mooring=new Points(rows.berths,(w,d)=>({length:metre(w),depth:metre(d)}))
    this.parkingMeters=new Points(rows.meters,area=>({k:56,area}))
    this.mobility=new Points(rows.mobility,(spaces,type)=>({spaces,type}))
    this.taxi=new Points(rows.taxi)
    this.lanes=rows.lanes
    this.zones=rows.zones
    this.counts=rows.counts
  }
  stops(x,z,radius=80){return this.bus.at(x,z,radius).concat(this.school.at(x,z,radius))}
}
