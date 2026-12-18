// The soil planes of freestanding and attached boxes are independent
// of the sloping street. Use the same root inset as the instance pack.
import {hash} from './world.js'
import {campbellPoint,nearCampbell} from './architecture-campbell-plan.js'
import {empire,plantings} from './architecture-whitaker-plan.js'
import {officePlate} from './architecture-link-office-plan.js'
import {ficklingPoint,ficklingAxes} from './architecture-link-fickling-plan.js'
import {groundHugging} from './vegetation-habits.js'

export function pot(b,[x,z],soil,form,h,r,hue,yaw,depth=r*.951){
  if(!b.covers(x,z))return
  const inset=groundHugging.has(form)?.132-Math.min(.077,.041*h):.055
  const key=hash(x,z,6184)
  b.crowns.push({form,x:x-b.ox,z:z-b.oz,y:soil-inset,key,h,rx:r,rz:depth,
    dx:0,dz:0,light:7.61+key%5*.375,hue,yaw,deck:true,vessel:true})
}

// Timber box beside the south transept. Low plants leave the wall sign
// and the approach under the tower clear.
export function albanBox(b,local){
  if(Math.abs(b.cx+224)>b.size*.5+3||Math.abs(b.cz-3046)>b.size*.5+3)return
  for(const [v,u,form,h,r] of [
    [6.68,-.04,'hebe',.354,.211],[7.126,.042,'sedge',.487,.193],
    [7.52,-.016,'hebe',.514,.265],[7.98,.034,'astelia',.418,.207],
    [8.334,-.05,'sedge',.335,.187]
  ])pot(b,local([30.391+u,v]),52.679,form,h,r)
}

// Recessed planting at the Lorne Street lobby. Palm and understorey
// species inferred from the visible feather-shaped tips.
export function campbellBoxes(b){
  if(!nearCampbell(b.cx,b.cz,b.size*.5))return
  for(const [u,v,y,h,r] of [[51.177,2.509,27.396,1.921,.697],[62.334,5.419,27.786,2.13,.868]]){
    pot(b,campbellPoint(u,v),y,'nikauYoung',h,r,[.937,.982,.837])
    for(let i=0;i<10;i++){
      const t=i*Math.PI*.2,s=Math.sin(t),c=Math.cos(t)
      const X=u+.616*r*c,Z=v+.872*s
      const shrub=i%3===1
      pot(b,campbellPoint(X,Z),y,shrub?'hebe':i%3?'sedge':'astelia',
        .426+.058*Math.sin(i*3.72),shrub?.273:.232,
        shrub?[.867,.911,.739]:[1.04,1.091,.872])
    }
  }
}

// Whitaker Place, Empire Apartments. Two raised boxes stand either
// side of the public stair. A third one sits inside the lower return.
// The flower form is inferred from the orange tufts in the frontage.
const frame=(u,v)=>[empire.x+u*empire.c+v*empire.s,empire.z+v*empire.c-u*empire.s]
export function empireBoxes(b){
  if(Math.abs(b.cx-1436)>b.size*.5+9||Math.abs(b.cz-140)>b.size*.5+8)return
  const yaw=empire.yaw,upper=plantings[0][4],left=plantings[1][4],lower=plantings[2][4]
  const pale=[.919,.858,.819],fresh=[.893,1.013,.884],grey=[.814,.931,.927]
  for(let i=0;i<5;i++)pot(b,frame(8.852+i*.651,8.027),upper,'hedge',.811+.047*Math.sin(1.82*i),
    .441,pale,yaw,.331)
  for(let i=0;i<4;i++){
    const u=8.965+i*.787,v=7.271+.076*Math.sin(4.45*i)
    pot(b,frame(u,v),upper,'strelitzia',1.36+.165*Math.cos(i*1.74),.638,grey)
  }
  pot(b,frame(-.171,5.397),left,'dragon',1.781,.793,fresh)
  for(let i=0;i<8;i++){
    const a=i*Math.PI*.25
    pot(b,frame(-.178+.441*Math.cos(a),5.326+.484*Math.sin(a)),left,
      i%3?'sedge':'astelia',.467+.108*Math.cos(i*1.42),.252,grey)
  }
  for(const [u,h,r] of [[9.324,2.034,.704],[10.715,2.341,.755]]){
    pot(b,frame(u,4.635),lower,'nikauYoung',h,r,[1.096,1.137,.673],yaw,.551)
    for(const d of [-1,1])for(const e of [-1,1])
      pot(b,frame(u+d*.349,4.623+e*.131),lower,
        d===e?'hebe':'sedge',.472+.083*e,.247,fresh,yaw,.217)
  }
}

// 60–62 Grafton Road. The paving levels follow the office entrance,
// with the lower garden and cabbage tree behind its glazed balustrade.
// Species are inferred from the strap leaves, clipped yellow-green
// shrubs and trunk visible in the Bayleys office frontage photograph.
export function graftonBeds(b){
  if(Math.abs(b.cx-1751)>b.size*.5+6||Math.abs(b.cz-85)>b.size*.5+7)return
  const {point,yaw}=officePlate(3919612)
  const add=(u,v,y,form,h,r,tint,d=r)=>pot(b,point(u,v),y,form,h,r,tint,yaw,d)
  const green=[.84,.978,.772],lime=[1.567,1.397,.782],dark=[.705,.816,.737]
  const border=(u,v,y,n)=>{
    for(let j=0;j<n;j++){
      const a=j*4.175
      add(u+.418*j,v+.029*Math.sin(a),y,j%3===1?'sedge':'lily',.697+.077*Math.cos(a),
        .384,green,.391)
      if(j<n-1)add(u+.418*j+.214,v-.224,y,'astelia',.585+.044*Math.sin(a),
        .413,[1.139,1.073,.699],.386)
    }
  }
  // The east end narrows around the rising stair. Shorten each
  // successive clipped section to follow its splayed edge.
  for(let i=0;i<3;i++){
    add(.254,2.756+.918*i,31.192,'hedge',.898+.022*Math.sin(i*3.87),1.035,lime,.617)
    const v=.996+.858*i,span=1.879-.354*i
    add(6.066+span*.5,v,31.242,'hedge',.867+.037*Math.cos(i*2.99),span*.5+.07,lime,.521)
  }
  border(-.579,5.476,31.192,5)
  border(6.258,3.511,31.242,2)
  add(.263,.917,29.858,'ti',4.237,.838,green,.691)
  for(let i=0;i<7;i++){
    const a=i*2.987
    add(-1.771+i*.812,.832+.076*Math.sin(a),29.858,i%3===0?'hebe':'karamu',
      (i%3===0?1.07:1.553)+.127*Math.cos(a),.626,i%2?dark:green,.643)
  }
}

// Lower west portal of the Fickling Convention Centre. Estimated
// planting from SGA's Patrick Reynolds photograph, set within the
// raised edge measured with the cedar entry and projecting room.
// https://www.sgaltd.co.nz/community-commercial/mt-roskill-library-fickling-convention-centre
export function ficklingBeds(b){
  if(Math.abs(b.cx-474)>b.size*.5+5||Math.abs(b.cz-5748)>b.size*.5+5)return
  const yaw=-ficklingAxes[2]
  const stem=(u,v,t,h,r,tint,d=r)=>{
    pot(b,ficklingPoint(u,v),75.826,t,h,r,tint,yaw,d)
  }
  const olive=[1.138,1.071,.808],sage=[.862,.913,.897]
  stem(-13.24,-10.37,'ti',5.718,.631,[1.05,1.134,.764],.616)
  stem(-15.823,-11.718,'flax',1.302,.734,sage,.599)
  stem(-14.714,-11.474,'karamu',1.106,.688,olive)
  stem(-13.59,-11.74,'lily',.883,.518,sage)
  stem(-15.62,-10.535,'astelia',.746,.696,olive)
  stem(-14.63,-10.606,'lily',.877,.572,sage)
  for(let i=0;i<5;i++){
    const a=i*2.516
    stem(-16.324+.685*i,-10.205-.093*Math.sin(a),i%3?'sedge':'hebe',
      .448+.076*Math.cos(a),.337,sage)
  }
}
