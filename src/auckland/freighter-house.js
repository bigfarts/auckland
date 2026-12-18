import {freighterHouse} from './freighter-plan.js'

const cloud=0xd2d3c9,bone=0xb7b9ad,white=0xe2e3d9,rim=0x868c85
const davit=0x9b9f99,steel=0x626c68,tar=0x292d2e,black=0x1c2324
const vest=0xe96216,flame=0xb84817,helm=0x304651,pair=[-1,1]
function pane(b,p,q,r,s,i){
  const u=1536+2*i
  b.face('shipPlate',helm,p,q,r,s,[u,0,u+1,0,u+1,1,u,1])
}
function lamp(b,x,y,z){
  b.box(x,y+.031,z,.441,.089,.367,steel)
  b.box(x,y-.033,z,.3,.063,.293,0xfbe5c7,'archLantern')
}
function handrail(b,x,z,u,v,y){
  const count=Math.ceil(Math.hypot(u-x,v-z)/2.179)
  for(let i=0;i<=count;i++){
    const t=i/count
    b.box(x+(u-x)*t,y+.509,z+(v-z)*t,.052,1.022,.052,bone)
  }
  for(const h of [.486,1.019])b.line(x,y+h,z,u,y+h,v,.057,.049,h>1?cloud:bone)
}

// Enclosed lifeboat on the pair of gravity davits. The well behind the
// lifeboat stays open between the boarding platform and overhanging deck.
const lifeboat=[
  [-3.569,.688,-.365,.582],[-3.113,1.142,-.657,.869],[-2.52,1.304,-.774,1.019],
  [-1.714,1.382,-.809,1.237],[-.965,1.414,-.813,1.26],[1.612,1.364,-.793,1.056],
  [2.749,1.118,-.493,.884],[3.381,.664,-.115,.681],[3.793,.072,.181,.536]
]
function capsule(b){
  const section=([x,z,t,h],s)=>[
    [x,t,.001*z*s],[x,t*.841,.601*z*s],[x,.192,z*s],[x,.361,z*.988*s],
    [x,h*.897,z*.752*s],[x,h,z*.491*s],[x,h,0]]
  for(const s of pair){
    if(b.level){
      const paint=[flame,vest,tar,vest,vest,vest]
      for(let i=1;i<lifeboat.length;i++){
        const p=section(lifeboat[i-1],s),q=section(lifeboat[i],s)
        for(let j=0;j<6;j++)b.face('paint',paint[j],p[j],q[j],q[j+1],p[j+1])
      }
      b.box(-1.39,1.267,s*.409,1.031,.328,.738,helm)
      b.box(-1.403,1.458,s*.409,1.151,.096,.862,vest)
    }else{
      for(let i=2;i<7;i++){
        const p=section(lifeboat[i-1],s)
        b.line(...p[3],...p[4],.059,.091,i===3||i===6?bone:flame)
      }
      for(const offset of [.318,.68]){
        const p=section(lifeboat[4],s),q=section(lifeboat[5],s)
        const point=(t,l)=>p[3].map((v,j)=>{
          const low=v+(q[3][j]-v)*t,high=p[4][j]+(q[4][j]-p[4][j])*t
          return low+(high-low)*l+(j===2?s*.033:0)
        })
        const a=offset-.119,d=offset+.119
        pane(b,point(a,.354),point(d,.354),point(d,.807),point(a,.807),7)
      }
      b.box(-1.39,1.313,s*.781,.086,.32,.067,vest)
    }
  }
  if(!b.level)return
  for(const end of [lifeboat[0],lifeboat.at(-1)]){
    const p=section(end,1),q=section(end,-1)
    for(let j=0;j<5;j++)b.face('paint',j===2?tar:vest,p[j],p[j+1],q[j+1],q[j])
  }
}
function rescue(b,w,s){
  const z=w*.405*s
  b.at(-3.271,5.873,z,0,()=>capsule(b))
  for(const x of [-5.775,-1.106]){
    const inside=z-s*1.462
    if(b.level){
      b.box(x,3.021,z,.544,.236,2.687,steel)
      b.line(x,3.024,inside,x,7.493,inside+.137*s,.296,.373,davit)
      b.line(x,7.493,inside+.137*s,x,8.197,z+s*.736,.292,.288,white)
      b.line(x,3.14,inside,x,4.886,z,.301,.239,rim)
      b.line(x,4.884,z,x,5.631,z+s*1.191,.199,.248,rim)
      b.line(x,3.252,z+s*1.292,x,5.081,z+s*.245,.199,.188,rim)
      b.line(x,7.969,z,x,6.398,z,.087,.102,steel)
      b.box(x,7.974,z,.418,.274,.362,davit)
    }else{
      b.pipe([x-.241,3.296,inside],[x+.241,3.296,inside],.26,tar,'paint',.26,7)
      b.line(x,3.297,inside,x,7.611,inside+s*.056,.065,.083,tar)
      b.line(x,7.611,inside+s*.056,x,8.153,z,.063,.062,black)
      b.box(x,7.495,inside+.026*s,.326,.335,.295,flame)
    }
  }
}
function room(b,{w,hold},level){
  const y=level*2.849
  const low=level<=3,narrow=level===2||level===3
  const aft=low?-7.558:-6.541,front=low?7.451:6.562
  const hull=(low&&!narrow?.343:.286)*w
  const rail=(low?.403:.341)*w
  const cabin=(front+aft)*.5,length=front-aft
  if(b.level){
    b.box(cabin,y-1.389,0,length,2.826,hull*2,cloud,'paint',.752)
    if(level===2){
      b.box(cabin,y,0,length+.582,.263,.577*w,bone)
      b.box(4.012,y,0,7.399,.262,rail*2,bone)
    }else b.box(cabin,y,0,length+.582,.263,rail*2,bone)
    // Side pockets for rescue boats. The outer gallery at this level
    // ends short of its davits.
    if(narrow){
      b.box(3.869,y-1.429,0,7.135,2.849,.696*w,cloud,'paint',.741)
    }
    for(const s of pair){
      for(let j=0;j<(narrow?2:5);j++){
        const x=5.112-j*2.528,z=((narrow?.348*w:hull)+.039)*s
        const a=x-.505,d=x+.505,t=y-1.698,v=y-.869
        pane(b,[a,t,z],[d,t,z],[d,v,z],[a,v,z],14+(j+level*7+(s<0?13:0)+hold*11)%45)
      }
      if(level%2===0)lamp(b,level===4?-2.73:2.056,y-.208,(low?.391:.331)*w*s)
    }
    for(const side of pair){
      const x=side<0?aft-.032:front+.032,count=low?7:5
      for(let k=0;k<count;k++){
        const z=(k-(count-1)*.5)*2.672
        if(side<0&&z<1.612&&level>=4)continue
        const a=z-.566,d=z+.566,t=y-1.68,v=y-.934
        pane(b,[x,t,a],[x,t,d],[x,v,d],[x,v,a],14+(level*9+hold*12+k*2)%45)
      }
    }
    // Two-toned entry vestibules and a landing at the end of each aisle.
    for(const s of pair){
      const z=((narrow?.348*w:hull)+.044)*s
      b.box(front-.82,y-1.731,z,.888,2.015,.104,rim)
      b.box(front-.82,y-1.713,z+s*.021,.692,1.874,.108,bone)
    }
  }else{
    for(const s of pair){
      const z=(narrow?.348*w:hull)*s
      for(let j=0;j<(narrow?2:5);j++){
        const x=5.112-j*2.528
        b.box(x,y-.814,z+s*.059,1.117,.102,.265,white)
      }
      const end=level===1||level===2?.346:aft-.198
      handrail(b,end,s*(rail-.044),front+.21,s*(rail-.044),y+.132)
      if(level<6&&level>2){
        b.line(front-3.856,y+.132,s*(rail-.511),front-.282,y+2.669,s*(rail-.511),.176,.87,rim)
        b.line(front-3.766,y+1.084,s*(rail-.11),front-.262,y+3.717,s*(rail-.11),.057,.067,bone)
      }
    }
  }
}
function funnel(b,z,hold){
  const x=-5.112
  const colour=[0x914132,0xa75e34,0x7e3028][hold]
  if(b.level){
    b.box(x,-4.471,z,4.384,12.885,5.284,colour)
    b.box(x,2.508,z,4.459,1.564,5.401,tar)
    b.box(x,-.389,z,4.464,1.107,5.354,cloud)
    for(const s of pair){
      b.pipe([x,3.126,z+s*1.173],[x-.492,5.306,z+s*1.173],.989,tar,'paint',.876,9)
      b.box(x-2.184,-5.925,z+s*1.167,.256,2.754,1.506,steel)
    }
  }else{
    for(const s of pair){
      b.pipe([x-.487,5.26,z+s*1.173],[x-.536,5.501,z+s*1.173],.919,rim,'paint',.908,10)
      b.pipe([x-.528,5.476,z+s*1.173],[x-.538,5.526,z+s*1.173],.833,black,'paint',.834,10)
      for(let j=0;j<9;j++)b.box(x-2.322,-7.133+j*.297,z+s*1.167,.06,.072,1.397,bone)
    }
    handrail(b,x-2.093,z-2.536,x-2.093,z+2.536,3.291)
  }
}
function navigation(b,w){
  if(b.level){
    b.pipe([2.119,0,0],[1.521,10.936,0],.326,cloud,'paint',.174,8)
    for(const h of [3.066,5.926,8.56]){
      b.box(2.11-h*.052,h,0,.231,.132,12.721-h*.84,white)
      b.box(2.252-h*.052,h-.178,0,1.433,.144,2.431,bone)
    }
    b.box(3.618,4.177,0,.664,.566,5.423,white)
    b.box(3.618,3.775,0,.742,.311,1.05,tar)
    b.box(2.656,3.51,0,2.632,.226,.738,bone)
    for(const s of pair){
      const z=s*(w*.246)
      b.line(.093,.215,s*1.531,1.849,5.997,0,.163,.184,rim)
      b.pipe([2.467,.17,z],[2.467,1.328,z],.374,bone,'paint',.347,7)
      b.pipe([2.467,1.307,z],[2.467,2.536,z],.707,cloud,'paint',.713,9)
      b.pipe([2.467,2.505,z],[2.467,2.967,z],.719,white,'paint',.388,9)
    }
    return
  }
  for(const s of pair){
    for(const h of [3.066,5.926,8.56]){
      const x=2.11-h*.052,z=(6.238-h*.42)*s
      b.line(x,h,z,x-.152,h+1.711,0,.061,.065,steel)
      b.pipe([x,h,z],[x,h+1.097,z],.039,tar,'paint',.027,5)
      b.pipe([x,h+.273,z*.702],[x,h+.433,z*.702],.127,steel,'paint',.136,5)
    }
    for(let j=0;j<4;j++){
      const z=s*(.817+1.024*j)
      const y=3.821-j*.514
      b.pipe([5.169,.218,z],[5.169,y,z],.039,rim,'paint',.024,5,false)
    }
  }
}
function pilothouse(b,{w,hold}){
  const d=w*.313,m=w*.484,h=w*.243
  const lower=[
    [-.139,-d],[5.696,-d],[7.071,-h],[7.071,h],[5.696,d],[-.139,d],[-.139,-d]
  ]
  const upper=[
    [-.261,-d-.196],[5.892,-d-.196],[7.447,-h-.153],[7.447,h+.153],
    [5.892,d+.196],[-.261,d+.196],[-.261,-d-.196]
  ]
  const on=(points,i,t,y)=>{
    const [x,z]=points[i],[u,v]=points[i+1]
    return [x+(u-x)*t,y,z+(v-z)*t]
  }
  if(b.level){
    b.box(3.502,-2.575,0,6.994,1.631,d*2-.32,cloud)
    b.box(3.515,-3.36,0,6.254,.309,2*m,bone)
    for(let i=0;i<6;i++){
      const a=on(upper,i,0,.331),c=on(upper,i,1,.331)
      b.face('paint',0x657c72,a,c,[3.55,.331,0])
      for(const [p,q,y,v,col] of [[lower,lower,-2.114,-1.79,white],[upper,upper,.014,.334,white]]){
        b.face('paint',col,on(p,i,0,y),on(p,i,1,y),on(q,i,1,v),on(q,i,0,v))
      }
      const panes=[4,2,13,2,4,11][i]
      for(let j=0;j<panes;j++){
        const t=j/panes,r=(j+1)/panes
        const a=on(lower,i,t,-1.791),d=on(upper,i,t,.014)
        const q=on(lower,i,r,-1.791),c=on(upper,i,r,.014)
        pane(b,a,q,c,d,(i+j+3*hold)%14)
        b.line(...a,...d,.12,.132,bone)
      }
    }
  }
  for(const s of pair){
    const z=s*m
    if(b.level){
      b.box(3.442,-2.745,z,6.311,1.094,.152,cloud)
      b.box(6.443,-2.745,s*(m+d)*.5,.226,1.09,m-d,bone)
      b.line(3.924,-3.418,z*.972,3.924,-7.449,s*w*.286,.237,.608,cloud)
      // Bridge console on the wing and a small weather hood.
      b.box(2.237,-2.375,z-s*.969,1.379,1.808,1.281,cloud)
      b.box(2.972,-1.864,z-s*.969,.162,.793,1.132,helm)
      b.box(2.214,-1.387,z-s*.969,1.756,.152,1.647,white)
      lamp(b,3.542,-3.618,w*.437*s)
    }else{
      handrail(b,.451,d*s,.451,z,-3.205)
      handrail(b,-.175,d*s,5.856,d*s,.331)
      b.line(.267,-2.186,z,6.594,-2.186,z,.088,.17,rim)
      b.box(5.491,-2.028,z+s*.082,.568,.298,.311,s<0?0x91312a:0x2e7662)
      for(let j=0;j<4;j++){
        const v=s*(d+.684+1.108*j)
        b.box(3.471,-3.484,v,5.989,.243,.107,rim)
      }
    }
  }
}
export function accommodation(b,m){
  const height=m.hold===2?19.7:23.68
  b.at(freighterHouse(m.hold),m.h,0,0,()=>{
    for(let i=1;i<=(m.hold===2?6:7);i++)room(b,m,i)
    for(const s of pair)rescue(b,m.w,s)
    b.at(0,height,0,0,()=>{
      pilothouse(b,m)
      funnel(b,m.hold===1?-1.927:-2.81,m.hold)
      navigation(b,m.w)
    })
  })
}
