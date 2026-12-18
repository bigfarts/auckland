import {white,silver,zinc,steel,ink,gold} from './airport-frame.js'

// The integrated jet terminal was still a building site in the 2026
// programme update. Leave the active steelwork, slabs and partially
// weather-tight headhouse visible beside the established terminal.
const primer=0x968b80,rail=0xe18d2c,cement=0xaaa69d,girder=0xb7bdbb
function crab(f,u,v,angle,height){
  const c=Math.cos(angle),s=Math.sin(angle)
  const p=(t,h,d=0)=>[u+c*t-s*d,h,v+s*t+c*d]
  const tip=height+2.818
  const width=f.far?.224:.144
  f.box(u,4.2,v,4.721,4.262,4.74,cement)
  for(const x of [-1,1])for(const z of [-1,1])
    f.line([u+x,8.4,v+z],[u+x,height,v+z],width,rail)
  const n=f.far?7:15
  for(let j=0;j<n;j++){
    const a=8.4+(height-8.4)*j/n,b=8.4+(height-8.4)*(j+1)/n
    const k=j%2===1?-1:1
    for(const i of [-1,1]){
      f.line([u+k,a,v+i],[u-k,b,v+i],width*.68,rail)
      f.line([u+i,a,v+k],[u+i,b,v-k],width*.68,rail)
    }
  }
  f.box(u,height-.44,v,3.214,1.272,3.274,rail)
  f.line(p(-16,height),p(55,height),.427,gold,1.347)
  f.line(p(-16,tip),p(55,height+1.486),.241,rail)
  for(const [a,b] of [[-16,0],[0,53]])for(let i=0;i<(f.far?5:15);i++){
    const x=a+(b-a)*i/(f.far?5:15),z=a+(b-a)*(i+1)/(f.far?5:15)
    const up=t=>tip-.01877*(t+16)
    f.line(p(x,i%2?height:up(x)),p(z,i%2?up(z):height),width,rail)
  }
  const [x,,z]=p(-14.354,height)
  f.box(x,height-1.653,z,3.874,2.439,3.114,steel)
  f.line(p(0,height),p(0,height+9.471),.459,gold)
  for(const dx of [-16,34,49])f.line(p(dx,height),p(0,height+9.39),.093,steel)
  const [l,,r]=p(2.917,height)
  f.box(l,height-1.202,r,1.861,2.312,1.868,0x4e6876,white)
  f.beacon(p(0,height+9.52))
  if(!f.far){
    f.line(p(36,height),p(36,height-12.5),.057,ink)
    const [t,,d]=p(36,height)
    f.box(t,height-13.23,d,.583,.741,.503,gold)
  }
}
export function newPier(f){
  f.box(147.578,4.2,170.42,99.575,8.23,95.64,cement,zinc)
  f.box(80.4,4.261,238.269,194.07,8.172,78.44,primer,silver)
  f.box(135.74,4.763,284.244,50.131,7.649,18.711,primer)
  f.box(136.31,11.639,391.437,34.806,1.143,208.835,cement,silver,true)
  for(let j=0;j<19;j++){
    const v=290+j*11.279
    for(const x of [122.23,149.88]){
      f.post(x,v,5.472,12.359,.83,cement)
      if(j>15)continue
      f.post(x,v,12.414,21.71,.428,girder)
      if(j>1&&j%4===1){
        f.line([x,12.81,v],[x,21.61,v-11.279],.33,girder)
        f.line([x,21.61,v],[x,12.81,v-11.279],.33,girder)
      }
    }
    if(j>15)continue
    f.line([118.8,21.035,v],[136.31,23.12,v],.58,0xcacbcb)
    f.line([136.31,23.12,v],[153.91,21.035,v],.58,0xcacbcb)
  }
  for(let j=0;j<=6;j++)f.line([119+j*5.8,21.067+2.04*(1-Math.abs(j-3)/3),289],
    [119+j*5.8,21.067+2.04*(1-Math.abs(j-3)/3),459],.276,silver)
  for(const x of [119.23,153.28]){
    f.line([x,13.712,289],[x,13.712,495.32],.14,rail)
    if(!f.far)for(let v=290;v<496;v+=3.6)f.post(x,v,12.783,13.736,.076,rail)
  }
  for(let i=0;i<20;i++){
    const x=12.74+i*9.375
    for(const v of [202.62,236.78,274.122]){
      if(x>179)continue
      f.post(x,v,12.27,23.987,.514,girder)
      f.line([x,23.792,v-1.86],[x,23.792,v+9.91],.472,girder)
    }
    if(i<10)continue
    for(const z of [127,156,197])f.post(x,z,12.378,25.21,.532,girder)
  }
  for(const v of [202.62,236.78,274.122])f.line([4.6,23.679,v],[179,23.679,v],.583,girder)
  f.glass([181.7,122.7],[97.67,122.7],12.426,25.447,0x738991,0,2,2.58)
  f.glass([196.6,193.8],[196.6,142.7],12.426,24.347,0x718992,1,2,2.58)
  for(let i=0;i<6;i++){
    const u=99.78+i*15.845
    f.box(u+6.5,25.224,163.441,15.779,.663,81.469,steel,0xb9b9ad,true)
    f.box(u+5.16,25.903,164.112,1.89,.431,69.423,zinc,white)
  }
  // Weatherboard hoarding screens the works beside the public paths.
  f.wall([198.43,121.016],[100.716,121.016],4.41,8.6,0x426b81)
  f.wall([198.43,211],[198.43,121.016],4.41,8.6,0x54798a)
  crab(f,180.056,211.421,.493,51.75)
  crab(f,101.07,343.64,-1.052,55.13)
  crab(f,177.408,429.029,2.257,46.726)
}
