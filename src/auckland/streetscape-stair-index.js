// The walking surface uses the worker's actual tread elevations. Store
// one compact profile per flight rather than reconstructing the garden,
// parcel, porch and pedestrian path around the camera each frame.
export class GardenSteps{
  constructor(){this.cells=new Map()}
  rebuild(groups){
    const cells=this.cells
    cells.clear()
    for(const g of groups){
      if(!g.gardenSteps)continue
      for(const p of g.gardenSteps){
        const {x,z,tx,tz,half,steps}=p,d=steps.at(-2)
        const a=x+tx*d,c=z+tz*d
        const margin=half+.11
        for(let i=Math.floor((Math.min(x,a)-margin)/12);i<=Math.floor((Math.max(x,a)+margin)/12);i++)
          for(let j=Math.floor((Math.min(z,c)-margin)/12);j<=Math.floor((Math.max(z,c)+margin)/12);j++){
            const k=i*65536+j
            if(!cells.has(k))cells.set(k,[])
            cells.get(k).push(p)
          }
      }
    }
  }
  at(x,z){
    const cell=this.cells.get(Math.floor(x/12)*65536+Math.floor(z/12))
    let h=-Infinity
    if(!cell)return h
    for(const p of cell){
      const u=x-p.x,v=z-p.z
      if(Math.abs(u*p.tz-v*p.tx)>p.half+.009)continue
      const t=u*p.tx+v*p.tz
      if(t<-.013||t>p.steps.at(-2)+.013)continue
      for(let j=0;j<p.steps.length;j+=2)if(t<=p.steps[j]+.013){
        h=Math.max(h,p.steps[j+1])
        break
      }
    }
    return h
  }
}
