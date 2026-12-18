// Paired translucent walkways connecting the hotel and SkyCity. Let
// the sky, entrance lights and opposing façades show through both sides.
// https://www.aucklandnz.com/explore/skycity-hotel
// https://trendsideas.com/gallery/stories/the-skys-the-limit-3/13759-exterior-view-of-sky-city-grand-hotel-with-glass-doors-and-windows-at-street-level-and-overhead-pedestrian-overbridge
import {federalFrame,hotelAirbridge} from './architecture-public-federal-plan.js'
import {field} from './architecture-public-foyer.js'

const nickel=0x9d9e95,steel=0x747777,dark=0x323c40,glass=0x526763,warm=0xf2dfc0

function rail(b,l,r,h,d,deck,tall){
  const n=tall?5:4,ds=(r-l)/n
  for(const [y,c,f] of [[.137,steel,.269],[.294,nickel,.039],[h-.162,nickel,.202],[h-.036,steel,.074]])
    b.box(0,y,d,r-l,f,.173,c,'metal',.727)
  if(b.level>1){
    field(b,l,r,.293,h-.109,d,glass)
    return
  }
  const y=deck+1.043
  for(let i=0;i<=n;i++){
    const x=l+ds*i
    b.box(x,h*.5,d,.102,h-.034,.211,nickel,'metal')
    if(i===n)continue
    // Separate the clear outer glazing and the stepped inner guard.
    field(b,x+.014,x+ds-.013,.32,h-.206,d-.058,glass,'balustrade')
    field(b,x+.011,x+ds-.009,deck,y,d-.263,0x819397,'balustrade')
    b.box(x+ds*.5,y,d-.257,ds,.056,.061,nickel,'metal')
    b.box(x+ds*.5,y-.074,d-.239,ds,.023,.039,dark)
    if(!b.level){
      for(const v of [x+.129,x+ds-.129]){
        for(const k of [.42,h-.419])b.box(v,k,d+.008,.111,.028,.148,nickel,'metal')
      }
      b.box(x+ds*.5,(deck+y)*.5,d-.219,.019,y-deck,.061,steel)
      b.box(x+ds*.5,h-.437,d-.057,.026,.431,.109,steel)
    }
  }
  b.box(0,.367,d-.18,r-l,.065,.288,steel)
  if(!b.level)b.box(0,h-.186,d+.088,r-l,.036,.054,0xc6d9d8,'archLantern')
}
function walkway(b,p){
  const {left,right,v,depth,soffit,top}=p
  const h=top-soffit,d=depth*.5,r=(right-left)*.5,l=-r,deck=.421
  b.at((left+right)*.5,soffit,v,0,()=>{
    b.box(0,.159,0,r-l,.317,depth-.04,steel,'metal')
    b.box(0,.355,0,r-l,.132,depth-.066,0x796e5d,'plaster')
    b.box(0,h-.096,0,r-l,.197,depth+.092,0x908c85,'roof')
    for(const sign of [-1,1]){
      b.at(0,0,0,sign===1?0:Math.PI,()=>rail(b,l,r,h,d,deck,d>2.51))
      b.box((r-.343)*sign,h*.5,0,.197,h,depth,dark)
    }
    if(b.level>1)return
    const count=Math.round((r-l)/1.052)
    for(let i=0;i<=count;i++){
      const x=l+(r-l)*i/count
      b.box(x,-.013,0,.027,.055,depth-.064,dark,'metal')
      if(!b.level)b.box(x,h+.036,0,.036,.088,depth-.103,nickel)
    }
    for(const sign of [-1,1]){
      const z=sign*(d-.514)
      b.box(0,h-.216,z,r-l,.051,.117,steel)
      for(let i=0;i<5;i++){
        const x=(i-2)*(r-l)/5
        b.box(x,h-.247,z,1.573,.016,.084,warm,'archLantern')
        if(!b.level)b.pipe([x,-.021,z],[x,-.039,z],.076,warm,'archLantern',.076,9,true)
      }
    }
  })
}
export function federalBridge(b,id){
  const p=hotelAirbridge(id)
  if(!p)return false
  const [x,z,angle]=federalFrame
  b.at(x,0,z,-angle,()=>walkway(b,p))
  return true
}
