// The walking surface uses the worker's actual tread elevations. Store
// one compact profile per flight rather than reconstructing the garden,
// parcel, porch and pedestrian path around the camera each frame.
export class GardenSteps{
  constructor(){this.cells=new Map()}
  rebuild(groups){
    const cells=this.cells
    cells.clear()
    this.elevated=false
    for(const g of groups){
      if(!g.gardenSteps)continue
      for(const p of g.gardenSteps){
        const {x,z,tx,tz,half,steps}=p,d=steps.at(-2)
        const a=x+tx*d,c=z+tz*d
        const margin=half+(p.campus?.88:.11)
        for(let i=Math.floor((Math.min(x,a)-margin)/12);i<=Math.floor((Math.max(x,a)+margin)/12);i++)
          for(let j=Math.floor((Math.min(z,c)-margin)/12);j<=Math.floor((Math.max(z,c)+margin)/12);j++){
            const k=i*65536+j
            if(!cells.has(k))cells.set(k,[])
            cells.get(k).push(p)
            if(p.elevated)this.elevated=true
          }
      }
    }
  }
  elevatedAt(x,z){
    return this.elevated?this.at(x,z,null,true):-Infinity
  }
  at(x,z,schoolGrade=null,elevated=false){
    const cell=this.cells.get(Math.floor(x/12)*65536+Math.floor(z/12))
    let h=-Infinity
    if(!cell)return h
    for(const p of cell){
      if(elevated&&!p.elevated)continue
      const u=x-p.x,v=z-p.z
      const side=u*p.tz-v*p.tx
      if(schoolGrade!=null){
        if(!p.campus)continue
        const along=u*p.tx+v*p.tz
        const gap=Math.hypot(Math.max(0,Math.abs(side)-p.half),Math.max(0,-along,along-p.steps[0]))
        // The end of a mapped deck can sit below the paving grade.
        // Keep that grade at the rim, fading back to deck height just
        // beyond it so a low bridge does not add a second riser.
        if(gap<.86)h=Math.max(h,schoolGrade-.66*Math.max(0,gap-.055))
      }
      if(Math.abs(side)>p.half+.009)continue
      const t=u*p.tx+v*p.tz
      if(p.lip){
        // Match the two triangles of each sloping apron panel. The
        // diagonal runs from the outer left corner to the right sill.
        if(t<-.00001||t>p.steps[0]+.00001||Math.abs(side)>p.half+.00001)continue
        const n=p.lip.length-1,at=(side/p.half+1)*.5*n
        const i=Math.max(0,Math.min(n-1,Math.floor(at))),d=t/p.steps[0]
        const a=p.lip[i],c=p.lip[i+1],right=Math.max(0,at-i+d-1)
        // Garage sills are level. A covered footway can also have a
        // crossfall along its rear edge. Match the same diagonal.
        const back=p.rear?p.rear[i]*Math.max(0,1-d-(at-i))+p.rear[i+1]*(at-i-right):0
        // A convex drive has one extra cross-section halfway out.
        const rise=p.crown?p.crown*2*Math.min(d,1-d):0
        h=Math.max(h,p.steps[1]+a*d+(c-a)*right+back+rise)
        continue
      }
      if(t<-.013||t>p.steps.at(-2)+.013)continue
      for(let j=0;j<p.steps.length;j+=2)if(t<=p.steps[j]+.013){
        h=Math.max(h,p.steps[j+1])
        break
      }
    }
    return h
  }
}

// Each nearby ground group owns its fitted ramp faces. Reference
// the geometry already uploaded by the worker and index the short
// index ranges in 4 m cells. Releasing a group frees its ramps too.
export function rampTiles({parts,x,z}){
  let cells
  for(const {p,i,ramps} of parts){
    if(!ramps)continue
    cells??=new Map()
    for(let k=0;k<ramps.length;k+=2){
      const start=ramps[k],end=ramps[k+1]
      let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity
      for(let j=start;j<end;j++){
        const a=i[j]*3,u=p[a],v=p[a+2]
        left=Math.min(left,u);right=Math.max(right,u)
        low=Math.min(low,v);high=Math.max(high,v)
      }
      const row={p,i,start,end}
      for(let u=Math.floor(left/4);u<=Math.floor(right/4);u++){
        for(let v=Math.floor(low/4);v<=Math.floor(high/4);v++){
          const key=u*64+v
          if(!cells.has(key))cells.set(key,[])
          cells.get(key).push(row)
        }
      }
    }
  }
  return cells&&{cells,x,z}
}

// An apron is owned at its lip, so its uphill end can be in the
// neighbouring 120 m group. Never extend a cut over the rest of a
// footpath or use a triangle on a different level of an interchange.
export function rampFloor(groups,x,z,bed){
  if(!groups?.size)return
  const right=Math.floor((x+3)/120),high=Math.floor((z+3)/120)
  let h=-Infinity
  for(let i=Math.floor((x-3)/120);i<=right;i++){
    for(let j=Math.floor((z-3)/120);j<=high;j++){
      const tile=groups.get('ground'+i+'_'+j)?.ramps
      if(!tile)continue
      const u=x-tile.x,v=z-tile.z
      const rows=tile.cells.get(Math.floor(u/4)*64+Math.floor(v/4))
      if(!rows)continue
      for(const {p,i:idx,start,end} of rows){
        for(let k=start;k<end;k+=3){
          const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
          const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2]
          const det=bz*cx-bx*cz
          if(det<1e-8)continue
          const dx=u-p[a],dz=v-p[a+2]
          const s=dz*cx-dx*cz,t=bz*dx-bx*dz
          if(s< -1e-8||t< -1e-8||s+t>det+1e-8)continue
          const y=p[a+1]+((p[b+1]-p[a+1])*s+(p[c+1]-p[a+1])*t)/det
          if(y>bed-.037&&y<bed+.201)h=Math.max(h,y)
        }
      }
    }
  }
  if(h> -Infinity)return h
}
