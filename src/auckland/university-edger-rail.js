// Kate Edger Information Commons, Symonds Street. The upper path is
// behind clear safety glass. A masonry wall continues past the corner
// and ends above the service court. Reference: Wikimedia Commons,
// Kate_Edger_Information_Commons_20231124_172105_01.jpg.
import {edgerPavement} from './university-grade.js'

const rim=89.75,steel=0xb6bdbb,seal=0x515957
const joint=-30.855,end=30.078
function panes(b){
  const n=Math.ceil((end-joint)/1.487)
  for(let i=0;i<n;i++){
    const v=joint+(end-joint)*i/n,t=joint+(end-joint)*(i+1)/n
    const y=edgerPavement(v),z=edgerPavement(t)
    b.face('balustrade',0xa9c2bd,[rim,y+.115,v+.012],[rim,z+.115,t-.012],
      [rim,z+1.034,t-.012],[rim,y+1.034,v+.012])
    b.line(rim,y+1.047,v,rim,z+1.047,t,.051,.064,steel,'metal')
    b.line(rim,y+.10,v,rim,z+.10,t,.04,.059,seal,'metal')
    b.box(rim,y+.534,v,.061,1.056,.043,steel,'metal')
    if(b.level)continue
    b.box(rim,y+.072,v,.142,.024,.149,seal,'metal')
    for(const h of [.243,.946]){
      b.box(rim,y+h,v,.072,.058,.145,steel,'metal')
      for(const sign of [-1,1])b.pipe([rim+.034,y+h,v+sign*.049],[rim+.049,y+h,v+sign*.049],
        .017,seal,'metal',.016,6)
    }
  }
  b.box(rim,edgerPavement(end)+.531,end,.063,1.063,.062,steel,'metal')
}
function stone(b){
  const a=-58.083,h=.804,n=22,d=(joint-a)/n
  for(let i=0;i<n;i++){
    const v=a+i*d,t=v+d,y=edgerPavement(v),z=edgerPavement(t)
    b.line(rim,y+h*.5,v,rim,z+h*.5,t,h,.266,0x6a5d52,'aggregate')
    if(i===0||i%6===5)b.box(rim,y+h*.5,v,.302,h+.04,.223,0x72685a,'aggregate')
    b.line(rim,y+h,v,rim,z+h,t,.064,.282,0x948672,'kerb')
    if(!b.level)for(let j=0;j<4;j++){
      const d0=.135+j*.178
      b.line(rim,y+d0,v,rim,z+d0,t,.008,.27,0x524f48,'paint')
      for(const offset of [.057,.421,.841]){
        const c=offset+(j%2?.162:0)
        b.box(rim,y+d0-.081+c*(z-y),v+c,.272,.155,.011,0x4c4a44,'paint')
      }
    }
  }
  b.hit(rim,(a+joint)*.5,.245,joint-a)
}
export function edgerGuard(b){
  if(!b.covers(1776.6,-450.17))return
  b.at(1707.9,0,-507.85,-.69778362,()=>{
    panes(b)
    stone(b)
  })
}
