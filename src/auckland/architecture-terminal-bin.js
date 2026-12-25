import {frame} from './architecture-frame.js'
import {vessel} from './architecture-silos.js'
import {portBin,binRoom} from './architecture-terminal-bin-plan.js'

const steel=0x979e9e,rail=0x727b7b,pale=0xc6cbc9
const polar=(k,y,r=3.2)=>{
  const a=Math.PI*(26+k*45)/180
  return [Math.cos(a)*r,y,Math.sin(a)*r]
}

// A ring and open frame at the three measured steelwork bands.
// Infer the spacing of the bracing and individual concrete bearings.
function stand(b,f){
  for(let j=0;j<8;j++){
    const L=(y,r)=>polar(j,y,r),R=(y,r)=>polar(j+1,y,r)
    const [u,,v]=L(0)
    f.line(L(2.52),L(12.16),.207,steel)
    if(f.far)continue
    f.box(u,2.54,v,.49,1.119,.49,0xaaa79a)
    const {x,z,angle}=portBin
    b.hit(x+u*Math.cos(angle)-v*Math.sin(angle),z+u*Math.sin(angle)+v*Math.cos(angle),.49,.49,-angle)
    f.line(L(5.32),R(5.32),.122,rail)
    f.line(L(9.04),R(9.04),.156,rail)
    if(b.level===2)continue
    f.line(L(5.34),R(9.02),.087,steel)
    if(f.coarse)continue
    f.line(R(5.34),L(9.02),.087,steel)
    f.line(L(9.06),R(12.11),.095,steel)
    f.box(u,3.659,v,.349,.079,.349,rail)
    f.line(L(11.39),L(12.03,3.87),.11,steel)
    f.line(L(12.11,3.842),L(13.26,3.842),.051,rail)
  }
  const n=f.far?1:f.coarse?2:4
  for(let j=0;j<n*8;j++){
    const L=(y,r)=>polar(j/n,y,r),R=(y,r)=>polar((j+1)/n,y,r)
    f.face(rail,R(11.98,3.895),L(11.98,3.895),L(12.17,3.895),R(12.17,3.895),25)
    f.face(steel,L(12.17,3.895),L(12.17,3.18),R(12.17,3.18),R(12.17,3.895),25)
    if(f.far)continue
    f.face(rail,R(11.98,3.895),R(11.98,3.16),L(11.98,3.16),L(11.98,3.895),25)
    if(!f.coarse)for(const h of [12.73,13.26])f.line(L(h,3.842),R(h,3.842),.046,pale)
  }
}

// Both skyline and near geometry are attached to the same signed
// barrel shed. Only the eight bearings occupy the ground.
export function terminalBin(b){
  if(b.level!==3&&!binRoom(b.region))return
  const {x,z,angle}=portBin
  const f=frame(b,[x,z,angle],0)
  if(b.level===1)f.coarse=true
  vessel(b,portBin)
  stand(b,f)
  if(f.far){
    f.box(1.05,20.77,1.56,1.1,1.37,1.1,pale)
    return
  }
  b.at(x,0,z,-angle,()=>{
    b.pipe([0,8.53,0],[0,9.13,0],.405,steel,'metal',.482,12)
    b.pipe([1.05,20.77,1.56],[1.05,f.coarse?22.14:22.01,1.56],.584,pale,'metal',.584,16)
    if(f.coarse)return
    b.pipe([1.05,21.99,1.56],[1.05,22.14,1.56],.644,steel,'metal',.644,16)
    b.pipe([.41,12.13,3.62],[.41,21.39,3.62],.124,steel,'metal')
    b.pipe([.41,21.35,3.62],[1.05,21.35,1.71],.124,steel,'metal')
  })
  if(!f.coarse)for(const y of [13.4,16.35,19.24])f.line([.41,y,3.23],[.41,y,3.71],.081,rail)
}
