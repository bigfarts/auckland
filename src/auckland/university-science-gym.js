// The weight room extends below pavement level along Symonds. The high
// window between its two floor plates lets a pedestrian see down to the
// row of free weights. These fixtures are only drawn in the nearest LOD.
import {gym,northGym,southGym,east,south} from './university-science-hiwa-plan.js'
import {roof,rectangle,elevation,slate,steel,ivory,black} from './university-science-parts.js'

const ground=42.084,upper=46.909,ceiling=50.19,metal=0x878e91,mat=0x393b3c
const rubber=0x191d21
function weights(f,z,index){
  const x=gym-2.938
  const edge=x+1.04
  for(const v of [z-.751,z+.751]){
    f.box(x,ground,v,.814,.117,.123,metal)
    f.box(x,ground,v,.106,2.076,.104,steel)
    f.line([x+.466,ground+.108,v],[x,ground+1.18,v],.084,metal)
    if(f.close){
      for(let i=0;i<6;i++)f.box(x+.045,ground+.753+i*.175,v,.022,.08,.052,rubber)
    }
  }
  f.box(x,ground+2.058,z,.108,.114,1.611,steel)
  f.box(x+.179,ground+.28,z,1.332,.125,.421,rubber)
  const level=ground+1.177+index%3*.353
  f.box(x+.14,level,z,.049,.049,2.073,steel)
  if(f.close)f.placed(x+.14,z,0,()=>{
    for(const side of [-1,1]){
      const tint=index%4===0?0x42616d:rubber
      f.b.pipe([0,level,side*.852],[0,level,side*.946],.253,tint,'paint',.253,9)
      f.b.pipe([0,level,side*.95],[0,level,side*.972],.063,metal,'metal',.063,8)
    }
  })
  f.box(edge,ground,z,.089,.461,.34,slate)
  f.box(edge-.486,ground+.37,z,1.1,.093,.377,rubber)
}

export function weightRoom(f){
  f=f.room()
  const front=elevation(f,[gym,southGym],[gym,northGym])
  const span=front.w
  if(f.coarse){
    front.pane(0,span,ground,ceiling,.009,0x425761,18,2,0,83)
    return
  }
  const l=-16.522
  const ring=rectangle(l,northGym,gym,southGym)
  front.clear(0,span,ground,ceiling,0,0x577483)
  front.posts(0,span,ground,ceiling,18,.062,.111,0x676e71,.189)
  front.bar(0,upper,span,upper,.104,.25,slate)
  front.panel(0,span,upper+.119,upper+.453,.055,0x415661)
  for(let i=0;i<18;i++){
    const p=span*i/18
    const y=44.246-.037*p
    front.panel(p,p+span/18,40.046,y,.043,0xaaa9a3,22)
    front.bar(p,y,p+span/18,y,.083,.059,steel)
  }
  f.box((l+gym)*.5,ground-.312,(northGym+southGym)*.5,gym-l,.312,span,mat,mat)
  f.box((l+gym)*.5,upper-.169,(northGym+southGym)*.5,gym-l,.169,span,0x615e57,0x847767,true)
  roof(f,ring,ceiling,0xa3a39b,true)
  const back=elevation(f,[l,southGym],[l,northGym])
  back.panel(0,span,ground,ceiling,0,0x6a6f6e)
  back.pane(.022,span-.03,ground+.417,upper-.458,.05,0x445358,13,1,24,32)
  for(const y of [ground,upper]){
    const t=y===ground?upper:ceiling
    for(let j=0;j<7;j++){
      const v=northGym+2.97+j*4.577
      f.box(gym-7.553,y,v,.444,t-y,.444,slate)
      f.light(gym-4.583,t-.23,v,.116,2.01,y)
    }
  }
  for(const v of [northGym,southGym]){
    f.box((gym+l)/2,ground-.036,v,gym-l,ceiling-ground+.046,.108,slate)
  }
  for(let i=0;i<8;i++){
    weights(f,northGym+2.377+i*3.954,i)
  }
  const group=elevation(f,[gym-4.916,southGym],[gym-4.916,northGym])
  group.pane(0,span,upper,ceiling,0,0x334752,17,1,0,14)
  if(f.close)for(let i=0;i<9;i++){
    const v=northGym+1.785+i*3.619
    f.box(gym-1.225,upper+.036,v,1.61,.075,.632,rubber)
    for(const h of [-1,1])f.line([gym-1.358,upper+.098,v+h*.268],[gym-1.071,upper+1.182,v+h*.268],.054,steel)
    f.box(gym-1.068,upper+1.117,v,.173,.19,.763,slate)
    f.box(gym-1.159,upper+1.214,v,.045,.294,.238,black)
  }
  const returnWall=elevation(f,[east,northGym],[gym,northGym])
  returnWall.panel(0,returnWall.w,ground,ceiling,.034,slate)
  returnWall.panel(.224,returnWall.w-.235,ground+1.187,upper-.215,.083,ivory)
  const hinge=elevation(f,[east,northGym],[east,south])
  hinge.pane(0,hinge.w,ground,ceiling,.018,0x3d5459,4,2,0,72)
}
