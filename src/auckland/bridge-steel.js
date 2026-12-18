// Tie plates on the early riveted steelwork alternate with open sections.
// Local X points along the member. Its two broad faces look towards the
// clip-ons and the inner lanes. Rivet heads are small flat chamfers.
import {shade} from '../mesh.js'
const iron=0x808780,edge=0x89918c,under=0x555f5e,flange=0x939991

function bolted(b,x,y,z,sign,rows,cols,dx,dy){
  const h=.017,r=.014
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=x+(i-(cols-1)*.5)*dx,c=y+(j-(rows-1)*.5)*dy
    const lo=z+sign*.001,hi=z+sign*.011
    b.face('paint',0x545b59,[a-h*sign,c-h,lo],[a+h*sign,c-h,lo],
      [a+r*sign,c+r,hi],[a-r*sign,c+r,hi],null,[.55,.55,1.07,1.07])
  }
}
function member(b,a,t,width,depth,square){
  const dx=t.z-a.z,dy=t.y-a.y
  const length=Math.hypot(dx,dy)
  if(length<.25)return
  const theta=dx<=0?Math.PI/2:-Math.PI/2
  const pitch=Math.atan2(dy,Math.abs(dx))
  b.at(a.x,a.y,a.z,theta,()=>{
    const thick=square?.044:.055
    const n=Math.ceil(length/(square?2.2:2.56))
    for(const side of [-1,1]){
      const z=side*depth*.5
      // Two T-rails, channels and intermittent spacers. The opposing
      // channel and the sky are visible through the intermediate spans.
      b.box(length/2,side*(width-thick)*.5,0,length,thick,depth,iron)
      b.box(length/2,side*(width*.5-thick*1.26),0,length,.06,depth*.936,under)
      for(const face of [-1,1])b.box(length/2,face*(width*.5-.092),z,length,.191,thick,edge,'paint',.823)
      for(let i=0;i<n;i++){
        const u=(i+.5)*length/n
        const band=square?.37:.29,y=width*.5-.082
        b.box(u,0,z+.044*side,band,width+.007,.044,flange,'paint',.91)
        for(const f of [-1,1])bolted(b,u,y*f,z+.066*side,side,2,3,band*.297,.081)
      }
      for(const finish of [-1,1]){
        const w=Math.min(.941,length*.5),u=finish===1?length-w*.5:w*.5
        b.box(u,0,z+side*.037,w,width+.022,.123,iron,'paint',.743)
        for(const f of [-1,1])bolted(b,u,(width*.5-.091)*f,z+side*.1,side,2,6,w*.16,.088)
      }
    }
  },0,pitch)
}
export function crossBracing(b,low,cap,start,end){
  member(b,start,end,.656,.586,false)
  member(b,low,cap,.756,.607,true)
}
export function junctionPlate(b,r,h,s){
  b.at(r,h,-s,Math.PI/2,()=>{
    b.box(0,-.315,0,1.312,1.358,.889,iron)
    b.box(0,-.694,0,1.427,.103,1.047,under)
    for(const o of [-1,1]){
      const z=.487*o
      b.box(0,-.173,z,1.079,1.165,.095,flange,'paint',.869)
      b.box(0,-.964,z,.804,.493,.088,edge,'paint',.84)
      for(const d of [-1,1]){
        const outside=[o*1.641*d,.321,z]
        const base=[o*.482*d,-.707,z]
        const tip=[o*.482*d,.32,z]
        b.face('bridgeBox',shade(edge,d>0?1:.93),outside,base,tip)
        bolted(b,d*.414,-.171,z+o*.048,o,9,2,.099,.111)
      }
      bolted(b,0,-.934,z+o*.044,o,4,6,.12,.108)
    }
  })
}
