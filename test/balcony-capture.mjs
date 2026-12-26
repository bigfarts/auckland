// Recover the actual landing planes and transformed upper glass. The
// closest pane changes from a deck slider to ordinary sill glazing
// when the finished wall's openings follow a clearance observation.
import {District} from '../src/auckland/batch.js'
import {balconySpan} from '../src/auckland/architecture-balcony-survey.js'

export function sill(block,[x,z,y,nx,nz,w]){
  const panes=block.batches.get('housePane')?.p
  let height=Infinity
  if(!panes)return height
  for(let k=0;k<panes.length;k+=3){
    const u=panes[k]+block.ox-x,v=panes[k+2]+block.oz-z,h=panes[k+1]-y
    if(h>-.05&&h<2.36&&Math.abs(u*nz-v*nx)<w*.5-.12&&Math.abs(u*nx+v*nz)<.214)
      height=Math.min(height,h)
  }
  return height
}
export class Capture extends District{
  decks=[]
  frame=new Map()
  box(x,y,z,w,h,d,...args){
    if(x===0&&y===-.084&&z===1.164*.5&&h===.193&&d===1.164-.031){
      const a=this.worldPoint(0,0,0),m=this.m.elements
      const coords=[a.x,a.z,a.y,m[8],m[10],w+.049]
      const hash=balconySpan(...coords)
      this.decks.push(hash)
      this.frame.set(hash,coords)
    }
    return super.box(x,y,z,w,h,d,...args)
  }
}
