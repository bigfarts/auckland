// The Princes Street elevation of Alfred Nathan House, B103.
// The original curved portico projects past the two canted window bays.
// The east terrace is a separate, substantially lower entrance level.
import {bay,front,axis} from './university-clock-plan.js'
import {plaster,white,cut,shade,slate,black,sash,column,timberDoor,roundArch,
  returned,parapet,ironFence,dentils} from './university-classical.js'
import {studentCentre} from './university-nathan-centre.js'

const middle=66.889,frontWall=-1.862,threshold=46.812,balcony=50.764,roof=54.457
const walk=45.928,toe=-6.433,last=-4.857,step=(last-toe)/6
const pitch=(threshold-walk)/6
const westEnd=7.046
const stone=0xb5b3aa,wood=0x573523,iron=0x303533
const bow=x=>2.945-.146*x*x
const nearby=(x,z)=>x>1706&&x<1774&&z> -637&&z< -584

function sillBay(f,sign){
  const plan=[[3.027,.453],[3.879,1.399],[5.261,1.399],[6.328,.477],[6.328,0]]
  for(let i=1;i<plan.length;i++){
    const [l,a]=plan[i-1],[r,d]=plan[i]
    const [g,w]=sign>0?returned(f,l,a,r,d):returned(f,-r,d,-l,a)
    g.plane(plaster,-w,w,45.732,roof,0)
    g.string(-w,w,threshold-.139,threshold+.085,.126,white,-.066)
    g.string(-w,w,balcony-.212,balcony-.055,.207,white,-.123)
    g.string(-w,w,roof-.109,roof+.129,.194,white,-.212)
    if(!g.far){
      g.string(-w,w,balcony-.343,balcony-.206,.106,cut,-.038)
      g.string(-w,w,balcony-.061,balcony+.046,.229,white,-.012)
      g.string(-w,w,balcony+.821,balcony+.906,.14,white,-.018)
      g.string(-w,w,threshold+.603,threshold+.789,.126,white,-.038)
    }
    if(i<=3){
      sash(g,0,2*w-.273,threshold+.817,balcony-.851,.0,{hood:false})
      sash(g,0,2*w-.273,balcony+.926,roof-.286,.0,{hood:false})
    }
    if(!g.coarse){
      for(const y of [balcony-.716,roof-.292]){
        g.string(-w,w,y,y+.136,.137,white,-.074)
        for(const s of [-1,1]){
          const p=s*(w-.042)
          g.post(p,y-2.291,y,.099,.158,white,-.017)
          g.string(p-.131,p+.136,y-.133,y+.018,.222,white,-.019)
          if(g.detail)for(const dx of [-.065,.065])
            g.rod([[p,y-.307],[p+dx,y-.218],[p+dx*1.376,y-.141]],.046,.215,plaster)
        }
      }
      for(const y of [threshold+.661,balcony+.773]){
        g.string(-w,w,y-.129,y+.031,.101,cut)
        if(g.detail)for(let j=0;j<4;j++){
          g.insert((j/4-.375)*w*1.657,y-.126,.079,.098,.137,white)
        }
      }
    }
    // Low pitched sheet metal cap between the bow and the upper cornice.
    const A=[sign*l,roof+.089,a],B=[sign*r,roof+.089,d],C=[sign*4.617,55.177,.082]
    if(sign>0)f.face(slate,A,B,C)
    else f.face(slate,B,A,C)
    f.line(A,B,.084,cut,.107)
  }
}

function arcade(f){
  const posts=[-3.01,-1.112,1.112,3.01]
  for(let k=0;k<posts.length;k++){
    const x=posts[k],z=bow(x)
    column(f,x,threshold,z,2.327,.293)
    f.box(x,threshold+2.256,z+.163,.179,balcony-threshold-2.424,.173,white)
    column(f,x,balcony,z,3.389,.256)
    if(k===0)continue
    const last=posts[k-1],left=bow(last)
    const [g,w]=returned(f,last,left,x,z)
    const y=threshold+2.296
    roundArch(g,0,y,w*2-.267,1.115,.191,.147,.347,white,balcony-.094)
    if(!g.far){
      g.string(-w,w,balcony-.193,balcony-.025,.264,white,-.174,true)
      g.string(-w,w,balcony-.289,balcony-.187,.183,plaster,-.126)
      if(k!==2)parapet(g,-w+.101,w-.105,threshold,.857,0,white,.294)
      const rise=balcony-.062-.128
      g.stone(white,[[-.076,rise-.312],[.076,rise-.312],[.121,rise],[0,rise+.181]],.265)
      g.stone(white,[[-.076,rise-.312],[0,rise+.181],[-.121,rise]],.265)
      if(g.detail)g.insert(0,rise-.072,.077,.058,.286,cut)
    }
    const segments=f.coarse?1:3
    for(let j=0;j<segments;j++){
      const a=last+(x-last)*j/segments,h=last+(x-last)*(j+1)/segments
      const d=bow(a),r=bow(h),z0=0
      const [p,w]=returned(f,a,d,h,r)
      parapet(p,-w,w,balcony,1.009,0,white,.313)
      p.string(-w-.018,w+.016,roof-.328,roof+.087,.216,white,-.279,true)
      if(!p.coarse){
        p.string(-w-.014,w+.025,roof-.309,roof-.267,.262,cut,-.04)
        p.string(-w-.014,w+.025,roof-.121,roof-.063,.26,plaster,-.04)
      }
      for(const [y,col,t] of [[threshold,stone,.238],[balcony,stone,.171],[roof,slate,.295]]){
        f.face(col,[a,y,d],[h,y,r],[h,y,z0],[a,y,z0])
        if(!f.far){
          f.face(plaster,[a,y-t,z0],[h,y-t,z0],[h,y-t,r],[a,y-t,d])
          p.string(-w,w,y-t,y+.023,.176,plaster,-.167)
        }
      }
      f.face(slate,[a,roof+.107,d],[h,roof+.107,r],[h,55.172,0],[a,55.172,0])
    }
  }
}

function streetFace(b){
  const f=bay(b,frontWall,middle,front)
  f.plane(plaster,-westEnd,westEnd,44.171,56.002,0)
  f.string(-westEnd,westEnd,threshold-.093,threshold+.028,.21,plaster)
  f.string(-westEnd,westEnd,55.871,56.164,.332,white,-.271,true)
  f.string(-westEnd,westEnd,55.527,55.688,.239,plaster)
  if(!f.far)dentils(f,-westEnd,westEnd,55.721,.3)
  for(const s of [-1,1]){
    const x=s*(westEnd-.34)
    f.post(x,threshold-.07,55.624,.567,.109,plaster)
    if(!f.coarse)for(let i=0;i<17;i++)f.insert(x,threshold+.39+i*.495,.588,.017,.122,cut)
    f.post(s*3.098,threshold-.319,54.392,.177,.568,plaster,.012)
    sillBay(f,s)
  }
  arcade(f)
  for(const s of [-1,1]){
    f.string(s<0?-2.63:1.047,s<0?-1.041:2.645,50.617,50.797,.093,plaster)
    sash(f,s*2.27,.778,threshold+.842,49.846,0,{hood:false})
    sash(f,s*2.27,.778,balcony+.834,53.772,0,{hood:false})
  }
  timberDoor(f,0,1.988,threshold,3.377,.086,wood)
  timberDoor(f,0,1.961,balcony,3.184,.085,wood)
  if(!f.far){
    f.insert(-1.423,48.092,.19,.284,.047,slate)
    f.insert(-1.423,48.116,.107,.094,.062,0xaaa898)
    f.b.at(...f.xyz(-1.423,48.493,.033),-f.yaw,()=>
      f.b.label('24',0,0,.016,.317,.202,black,plaster,'number'))
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*3.386
    f.box(x,56.093,-.019,.353,1.048,.434,plaster,white)
    if(!f.coarse){
      f.box(x,57.103,-.02,.421,.139,.512,white)
      f.box(x,57.236,-.02,.242,.049,.284,white)
      if(f.detail)f.b.pipe(f.xyz(x,57.274,-.024),f.xyz(x,57.608,-.024),.098,white,'paint',.023,7,true)
    }
    if(i>0)parapet(f,x-3.214,x-.172,56.119,.914,-.019,white,.288)
  }
}
// The cast iron front fence stands on a dwarf wall. The opening is
// centred on the steps rather than the outline's bounding box.
function entrance(b){
  const f=bay(b),v=middle
  if(f.far)return
  f.box((frontWall+toe)*.5,44.638,v,frontWall-toe,1.155,13.922,cut,0x7c8176)
  f.box(-6.943,45.432,v,2.612,walk-45.432,2.57,shade,stone)
  f.box(-3.47,45.564,v,2.847,threshold-45.565,6.154,plaster,stone)
  for(let i=0;i<6;i++){
    const a=toe+step*i,h=walk+(i+1)*pitch
    f.box(a+step*.5,45.677,v,step,h-45.677,2.031,0x827d72,stone)
    if(f.detail)f.box(a+.007,h-.037,v,.041,.037,2.052,cut,stone)
  }
  for(const s of [-1,1]){
    const z=v+s*1.061
    f.box((toe+last)*.5,45.643,z,last-toe,.534,.137,plaster)
    if(!f.coarse){
      const edge=[toe-.056,walk+.849,z],back=[last,threshold+.83,z]
      f.line(edge,back,.043,slate)
      f.line([last,threshold+.83,z],[-4.42,threshold+.83,z],.043,slate)
      for(const [u,h,v] of [edge,back])f.line([u,h-.874,v],[u,h,v],.039,slate)
    }
  }
  const fence=bay(b,-7.759,v,front)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const x=s*(1.172+i*3.229)
      fence.box(x,45.573,0,.482,1.986,.464,plaster)
      fence.box(x,47.538,0,.609,.114,.567,white)
      if(!f.coarse){
        fence.box(x,47.632,0,.543,.081,.521,cut)
        fence.box(x,47.386,0,.584,.061,.547,white)
        fence.insert(x,47.188,.307,.073,.249,cut)
        fence.box(x,45.797,0,.586,.348,.571,plaster,white)
      }
      if(!i)continue
      const a=x-s*2.964,h=x-.248*s
      const l=Math.min(a,h),r=Math.max(a,h)
      fence.box((l+r)*.5,45.413,0,r-l,.731,.326,plaster,white)
      fence.box((l+r)*.5,46.134,0,r-l,.087,.393,white)
      ironFence(fence,l,r,46.203,1.031,0)
    }
    const side=bay(b,-4.633,v+7.62*s,s>0?0:Math.PI)
    side.box(0,44.674,0,6.122,1.477,.263,plaster)
    ironFence(side,-3.002,3.023,46.143,.919,0)
  }
}

export function nathanBuilding(b,m){
  if(m.id!==3972936)return false
  streetFace(b)
  entrance(b)
  studentCentre(b)
  return true
}
export function nathanArcade(id,x,z,r=.218){
  if(id!==3972936)return false
  const [u,v]=axis(x,z)
  const d=Math.abs(v-middle)
  if(u<frontWall-.149-r)return d<2.821-r||u<-3.336-r
  if(u>38.358){
    const left=v>60.095+r&&v<73.635-r
    if(left&&u>42.083+r)return true
    return u>=42.583+r||v<60.122-r||v>73.583+r
  }
  if(u<8.112)return v<59.827-r||v>74.087+r
  return v<59.869-r||v>74.164+r&&u>11.067
}
export function nathanFloor(x,z){
  if(!nearby(x,z))return null
  const [u,v]=axis(x,z)
  const d=Math.abs(v-middle)
  if(u> -8.24&&u<frontWall-.061){
    if(u>=last&&d<3.017)return threshold
    if(d<=1.094){
      if(u<toe)return walk
      return walk+pitch*Math.min(6,Math.floor((u-toe)/step)+1)
    }
  }
  if(v<60.141||v>73.579||u<41.955||u>46.259)return null
  if(u<44.303)return 43.496
  const rank=Math.min(6,Math.floor((46.259-u)/.326)+1)
  return 42.536+.16*(d>1.866?Math.ceil(rank*.5)*2:rank)
}
export function nathanBlocked(x,z,r=.218){
  if(!nearby(x,z))return false
  const [u,v]=axis(x,z)
  const d=v-middle
  if(u<0){
    if(Math.abs(u+7.759)<.221+r&&Math.abs(d)<7.83+r&&Math.abs(d)> .931-r)return true
    if(Math.abs(Math.abs(d)-7.62)<.133+r&&u> -7.68&&u<frontWall)return true
    if(Math.abs(Math.abs(d)-1.061)<.073+r&&u>=toe-r&&u<=last+.411)return true
    if(Math.abs(d)<3.173)for(const x of [-3.01,-1.112,1.112,3.01])
      if(Math.hypot(d-x,u-frontWall+bow(x))<.184+r)return true
    if(u>frontWall-.154-r&&Math.abs(d)<7.148)return true
  }
  if(u>40.931){
    for(const s of [-1,1])if(Math.hypot(u-43.934,d-s*6.107)<.231+r)return true
    if(Math.abs(Math.abs(d)-6.665)<.091+r&&u<46.203)return true
    if(Math.abs(d)<2.235+r&&u<42.546+r)return true
    if(u>44.214-r&&u<46.206+r&&Math.abs(Math.abs(d)-1.866)<.042+r)return true
  }
  return false
}
