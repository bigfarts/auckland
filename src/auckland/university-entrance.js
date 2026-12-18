// Princes Street vestibule. Coordinates are measured on the same axes as
// the building, so the 7 treads and threshold share the walking surface.
import {bay,axis,point,front,pale,cap,cut,dress,reveal,deep,iron,lead} from './university-clock-plan.js'
import {arch,lancet,pane} from './university-clock-window.js'
import {pinnacle} from './university-crown.js'
import {bronzeLantern} from './night-lamps-campus.js'

const v0=-.412,wall=.28
const upper=47.43,lower=46.2,toe=-6.54,top=-4.41,door=1.12
const riser=(upper-lower)/7,tread=(top-toe)/7
const oak=0x74412a,veneer=0x985737,mould=0xab6746,inside=0x241d18
const bronze=0x726449,brass=0xbb9156,basalt=0x686b6a,concrete=0x9f9b8d

export function clockFloor(x,z){
  if(x<1734||x>1747||z< -691||z> -679)return null
  const [u,v]=axis(x,z)
  const q=v-v0
  if(u<toe||q< -2.162||q>2.162||u>door)return null
  if(u>wall&&Math.abs(q)>1.671)return null
  if(u>=top||q<-.787&&u>=-6.131)return upper
  return lower+riser*Math.min(7,Math.floor((u-toe)/tread)+1)
}

export function clockBlocked(x,z,r=.218){
  if(x<1734||x>1748||z< -691||z> -679)return false
  const [u,v]=axis(x,z)
  const q=v-v0
  if(u>door-r&&u<door+1.5&&Math.abs(q)<1.957)return true
  if(u>wall-r&&u<door&&Math.abs(q)>1.509-r&&Math.abs(q)<2.374)return true
  if(u>toe-r&&u<wall+.09&&Math.abs(Math.abs(q)-2.357)<r+.224)return true
  if(u>=-6.183-r&&u<top+.239&&Math.abs(q+.778)<r+.049)return true
  if(u>=-6.183-r&&u< -6.115+r&&q<-.767&&q> -2.183)return true
  return false
}

export function clockArcade(id,x,z,r=.218){
  if(id!==3972948)return false
  const [u,v]=axis(x,z)
  return Math.abs(v-v0)<1.514-r&&u>=-1&&u<door-r
}

function flight(b){
  const f=bay(b)
  const span=4.392
  if(f.far)return
  f.box((top+door)*.5,45.775,v0,door-top,upper-45.775,span,basalt,concrete)
  for(let j=0;j<7;j++){
    const a=toe+j*tread,h=lower+riser*(j+1)
    f.box(a+tread*.5,h-riser-.136,v0,tread,riser+.136,span,basalt,0x868784)
    if(!f.detail)continue
    f.box(a+.016,h-.037,v0,.068,.038,span+.011,0x555853,0xaaa996)
    f.box(a+.056,h+.001,v0,.016,.004,span,0x4d504d)
  }
  for(const side of [-1,1]){
    const z=v0+side*2.423
    const a=toe+.138,c=wall-.06
    const w=.484
    f.box((a+c)*.5,45.34,z,c-a,2.836,w,dress)
    f.box((a+c)*.5,48.176,z,c-a+.086,.094,w+.173,cap)
    f.box((a+c)*.5,48.27,z,c-a+.102,.044,w+.203,pale)
    for(const t of [toe+.249,wall-.237]){
      f.box(t,45.942,z,.683,2.317,.649,dress)
      f.box(t,48.197,z,.804,.167,.761,cap)
      f.box(t,48.364,z,.75,.09,.713,pale)
      if(!f.detail)continue
      f.box(t,48.171,z,.774,.062,.764,reveal)
      f.box(t,46.04,z,.744,.341,.699,cut)
    }
    if(!f.coarse){
      const outside=bay(b,(a+c)*.5,z+(w*.5+.007)*side,side<0?Math.PI:0)
      outside.plane(cut,-2.947,2.947,46.019,48.148,0,true)
    }
  }
  // Framed platform on the northern side of the stair.
  const end=-6.131,topV=v0-.787,north=v0-2.135
  f.box((end+top)*.5,46.196,(north+topV)*.5,top-end,upper-46.195,topV-north,iron,0x9c9b93)
  const rail=0xb9b5aa
  for(const v of [topV,north]){
    for(const u of [end,top])f.post(u,upper,upper+1.111,.036,v,rail,v-.039)
    for(const y of [.42,.779,1.083])f.line([end,upper+y,v],[top,upper+y,v],.032,rail)
  }
  for(const y of [.42,.779,1.083])f.line([end,upper+y,north],[end,upper+y,topV],.031,rail)
  if(!f.coarse){
    const hall=bay(b,toe+.039,v0+2.417,front)
    hall.insert(0,47.122,.38,1.387,.133,0x444848)
    hall.insert(0,47.336,.302,.703,.14,0xa9a8a2)
    hall.insert(0,47.827,.414,.083,.147,0x555553)
    hall.insert(0,47.447,.061,.061,.151,iron)
    for(let i=0;i<4;i++)hall.insert(-.038,47.172-i*.036,.164,.009,.157,0x555655)
  }
}

function entry(f){
  const head=49.773,half=1.53,d=wall-door,spring=50.294
  // Return walls and recessed ceiling. The back door lies inside the
  // planimetric survey wall and remains approachable from the landing.
  for(const s of [-1,1]){
    const inside=s<0?.061:d,outside=s<0?d:.061
    f.face(reveal,[s*half,upper,inside],[s*half,upper,outside],
      [s*half,spring,outside],[s*half,spring,inside])
    f.post(s*(half+.163),upper,spring,.315,.143,dress,d)
    f.post(s*(half+.058),upper,spring,.084,.184,pale,.121)
    f.string(s*half-.247,s*half+.247,spring-.124,spring+.023,.209,cap)
  }
  f.face(deep,[-half,spring,d],[half,spring,d],[half,spring,.124],[-half,spring,.124])
  f.insert(0,(upper+spring)*.5,half*2,spring-upper,d,inside)
  pane(f,0,half*2-.111,head,spring,d+.014,14,true)
  f.string(-half,half,head-.043,head+.097,d+.116,veneer,d)
  if(!f.far){
    arch(f,0,spring,half*2,.493,.163,.178,dress,0x2e2825)
    arch(f,0,spring,half*2+.329,.64,.227,.086,cap)
    arch(f,0,spring,half*2+.489,.753,.206,.053,reveal)
    const pitch=half*.234
    f.string(-half,half,spring-.058,spring+.004,d+.102,oak,d)
    for(let i=-4;i<=4;i++){
      const t=i*pitch
      const peak=spring+.384*(1-Math.abs(i*.232)**1.32)
      f.post(t,head+.067,spring,.061,d+.098,mould,d)
      f.rod([[t,spring-.027],[t,peak]],.047,.155,oak)
      if(i===4||f.coarse)continue
      const x=t+pitch*.5
      const apex=spring+.366*(1-Math.abs((i+.5)*.234)**1.32)
      for(const sign of [-1,1]){
        f.rod([[x,spring-.034],[x+.137*sign,spring-.114]],.036,d+.126,veneer)
        f.rod([[x,apex],[x+.157*sign,apex-.097]],.044,.169,veneer)
      }
    }
  }
  const pitch=(half*2-.137)/4
  for(let i=0;i<4;i++){
    const x=(i-1.5)*pitch
    f.insert(x,(head+upper)*.5,pitch-.013,head-upper,d+.061,oak)
    if(f.far)continue
    for(const s of [-1,1])f.post(x+s*(pitch*.5-.061),upper+.031,head-.046,.098,d+.149,veneer,d+.063)
    f.insert(x,upper+.309,pitch-.242,.388,d+.091,0x523120)
    pane(f,x,pitch-.264,upper+.761,head-.181,d+.123,i)
    f.post(x,upper+.718,head-.131,.043,d+.152,veneer,d+.106)
    if(f.coarse)continue
    for(const y of [upper+.074,upper+.533,upper+.696,head-.12])
      f.string(x-pitch*.5+.05,x+pitch*.5-.05,y-.032,y+.024,d+.149,mould,d+.084)
    for(const s of [-1,1])f.rod([[x,head-.241],[x+s*.192,head-.077]],.047,d+.154,oak)
    if(!f.detail)continue
    const u=x+(i%2===0?.267:-.267)
    f.b.at(...f.xyz(u,upper+1.008,d+.169),-f.yaw,()=>{
      f.b.box(0,0,0,.068,.354,.027,bronze,'metal')
      f.b.pipe([0,-.151,.088],[0,.151,.088],.019,brass,'metal',.019,7,true)
      for(const y of [-.139,.139])f.b.pipe([0,y,.013],[0,y,.088],.014,bronze,'metal',.014,6,false)
    })
  }
  if(!f.coarse){
    const [x,y,z]=f.xyz(-1.898,49.756,.158)
    f.b.at(x,y,z,-f.yaw,()=>f.b.label('22',0,0,.008,.244,.163,0x24231d,pale,'number'))
  }
}

function oriel(f,x){
  const bottom=51.097
  const points=[[-.821,0],[-.642,.867],[0,1.291],[.642,.867],[.821,0]]
  const toe=[x,50.304,.128]
  for(let i=1;i<points.length;i++){
    const [l,a]=points[i-1],[r,c]=points[i]
    const width=Math.hypot(r-l,c-a)
    const u=wall-(a+c)/2,v=v0+x+(l+r)*.5
    const phi=front+Math.atan2(c-a,r-l)
    const g=bay(f.b,u,v,phi)
    const d=width*.5,h=57.104
    const A=[x+l,bottom,a],B=[x+r,bottom,c]
    f.face(cut,toe,B,A)
    g.plane(dress,-d,d,bottom,h,0)
    g.string(-d-.023,d+.021,bottom-.066,bottom+.072,.094,pale,-.032)
    pane(g,0,width*.611,52.981,54.508,.081,11+i,true)
    g.stone(iron,[[-width*.308,54.509],[width*.308,54.509],[0,54.749]],.073)
    g.post(d,51.105,57.194,.093,.098,pale)
    if(f.far)continue
    g.string(-d,d,52.904,53.011,.081,cap)
    if(!f.coarse){
      g.post(d,52.945,55.384,.089,.179,cap)
      g.string(-d,d,54.133,54.196,.118,dress)
      for(const s of [-1,1]){
        g.rod([[0,54.779],[s*.277,54.551]],.086,.135,dress)
        for(let j=0;j<3;j++){
          const y=55.129+j*.577
          g.rod([[0,y],[s*.292,y-.266]],.079,.165,cap)
          g.stone(i%2?deep:reveal,[[0,y+.136],[s*.237,y-.146],[s*.291,y-.019],[0,y+.343]],.058)
        }
      }
    }
    for(const s of [-1,1])g.rod([[0,57.761],[s*d,57.128]],.137,.121,cap,.16)
    g.stone(cut,[[-d,h],[d,h],[0,57.797]],0)
  }
  f.insert(x,56.944,1.346,.439,.443,dress)
  if(!f.far){
    pinnacle(f,x,.613,57.29,2.604,.128,true)
    for(const s of [-1,1])pinnacle(f,x+s*.59,.865,56.754,1.567,.091)
    if(!f.coarse)pinnacle(f,x,1.266,56.941,1.354,.093)
  }
}

function relief(f){
  if(f.coarse)return
  // Relief above the doorway. The shield and spreading tree stay in
  // stone, with deeper cut-outs under each fork and below the leaves.
  for(let i=0;i<2;i++){
    const base=i?55.737:51.287
    for(const s of [-1,1]){
      const x=s*.479
      const points=[[x-.381,base+.686],[x-.335,base+.076],[x,base],[x+.335,base+.076],[x+.381,base+.686]]
      f.rod(points,.047,.13,cut)
      f.rod([[0,base+.686],[x+s*.429,base+.695]],.047,.148,cap)
      if(f.detail&&!i){
        f.rod([[0,base-.091],[s*.163,base+.403],[s*.323,base+.593],[s*.784,base+.721]],.073,.219,cap)
        for(let k=1;k<5;k++){
          const p=k*.236*s
          f.rod([[p*.55,base+.687],[p*.79,base+.946],[p,base+.883]],.067,.263,dress)
          f.insert(p,base+.914,.114,.078,.301,pale)
        }
      }
    }
    f.post(0,base-.141,base+.97,.091,.178,pale)
  }
}

function westernPortal(b){
  const f=bay(b,wall,v0,front),half=6.142
  f.plane(dress,-half,-1.537,44.072,56.846,0)
  f.plane(dress,1.537,half,44.072,56.846,0)
  f.plane(pale,-1.552,1.552,50.288,56.846,0)
  f.string(-half,half,56.695,56.839,.218,cap)
  for(const side of [-1,1]){
    const x=side*4.782
    lancet(f,x,2.322,47.691,50.807,.026,{fan:false})
    lancet(f,x,2.34,52.654,55.228,.037,{scroll:true})
    f.post(x,50.641,52.691,.089,.137,pale,.027)
    f.string(x-1.245,x+1.245,47.582,47.696,.159,cap)
    if(!f.far){
      f.string(x-1.173,x+1.175,52.437,52.583,.109,reveal)
      f.insert(x,55.612,.139,.623,.171,reveal)
      f.insert(x,55.687,.215,.157,.201,pale)
    }
    oriel(f,side*2.616)
    bronzeLantern(b,...f.xyz(side*2.164,49.84,.022),-f.yaw)
    pane(f,side*3.191,.448,48.761,50.478,.067,17,true)
    f.post(side*1.918,upper,50.317,.237,.039,dress)
  }
  lancet(f,0,2.469,52.597,55.194,.056,{scroll:true})
  f.string(-1.437,1.437,52.419,52.598,.173,cap)
  entry(f)
  relief(f)
  flight(b)
}

function gardenPortal(b){
  const f=bay(b,22.694,v0,-front)
  const w=6.232
  f.plane(dress,-w,w,41.303,56.839,0,true)
  f.string(-w,w,56.69,56.892,.203,cap)
  for(const x of [-4.428,-1.483,1.483,4.428]){
    lancet(f,x,2.124,43.727,46.63,.021,{fan:false})
    lancet(f,x,2.123,47.742,50.628,.029,{fan:false})
    lancet(f,x,2.143,52.544,55.188,.033,{scroll:true})
  }
  f.string(-w,w,47.468,47.631,.183,cap)
}

export function vestibule(b){
  westernPortal(b)
  gardenPortal(b)
  const f=bay(b)
  f.box(11.399,56.438,v0,22.374,.382,12.659,cut,deep)
  // Flat parapet around the base of the lantern, visible above the gables.
  for(const s of [-1,1])f.box(11.399,56.771,v0+6.177*s,21.941,.678,.147,pale)
}
