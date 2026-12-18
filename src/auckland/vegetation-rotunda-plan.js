// 3973018, The Band Rotunda. A least-squares fit to the 2024
// BA32_1000_3604 roof returns determines the common centre, slope,
// rotation of the octagon and the radius of the eaves. Local +z runs
// along the principal path towards the fountain and the three steps.
import {frame} from './architecture-frame.js'

export const rotundaID=3973018
export const rotunda=[1571.339,-526.504,Math.PI+.37926]
export const oct=Math.PI*.25,taper=Math.tan(Math.PI*.125)
export const slab=42.714
export const rim=3.639
export const eaves=4.592
export const roofHeight=r=>48.4432-r*(.832945-.090719*r)-slab
export const dome=[
  [4.963,.811],[5.021,.891],[5.099,.904],[5.161,.844],
  [5.243,.964],[5.346,1.045],[5.487,1.116],[5.672,1.147],[5.873,1.114],
  [6.062,1.033],[6.219,.889],[6.324,.691],[6.441,.451],[6.561,.282],
  [6.684,.179],[6.819,.133],[6.981,.123],[7.013,.095]
]

export function bandShell(b,id){
  if(id!==rotundaID)return false
  const {face,line}=frame(b,rotunda,slab)
  const roof=0xa45949,tin=0x9ca1aa,post=0x774443,zinc=0xc4bcad
  const point=(a,r,h,side=0)=>[
    Math.cos(a)*side*r*taper-Math.sin(a)*r,h,
    Math.sin(a)*side*r*taper+Math.cos(a)*r]
  for(let j=0;j<8;j++){
    const a=j*oct
    const panel=(r,h,s,y,col,mode=18)=>{
      face(col,point(a,r,h,-1),point(a,r,h,1),point(a,s,y,1),point(a,s,y,-1),mode)
    }
    panel(rim,-1.28,rim,.042,0x64605a)
    face(0xa69989,point(a,rim,.042,-1),point(a,rim,.042,1),[0,.042,0])
    if(j)panel(rim,.041,rim,.758,post)
    line(point(a,rim,0,-1),point(a,rim,2.939,-1),.188,post)
    panel(3.721,2.811,eaves,3.629,zinc)
    panel(eaves,3.627,eaves,roofHeight(eaves),post)
    for(const [r,s] of [[eaves,3.26],[3.26,2.15],[2.15,1.04],[1.04,.695]])
      panel(r,roofHeight(r),s,roofHeight(s),roof)
    for(const [i,k] of [[0,5],[5,8],[8,11],[11,14],[14,17]]){
      const [h,r]=dome[i],[y,s]=dome[k]
      panel(r,h,s,y,tin,25)
    }
  }
  line([0,6.978,0],[0,9.324,0],.086,post)
  return true
}
