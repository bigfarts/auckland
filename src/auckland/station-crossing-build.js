import {stations,groundPoint} from './station-index.js'
import {accessLevels} from './station-crossings.js'
import {beacon,entranceSign} from './station-entrance-details.js'
import {sign} from './station-furniture.js'

const black=0x1a2029,graphite=0x2c3038,silver=0xc5c8c9
const pale=0xe1ded5,teal=0x637e7c
const at=(b,s,u,v)=>b.covers(...groundPoint(s,u,v))

// The new shafts have a solid core, glass spandrels, narrow clear
// windows, exposed silver frames and a short dark rain hood at each
// landing. In daylight the tint is a muted green.
function accessLift(b,x,z,base,h,yaw,w,d,reverse=false){
  const top=h-base+3.338
  b.at(x,base,z,yaw,()=>{
    b.box(0,top*.5-.161,0,w-.202,top+.318,d-.179,graphite,'metal')
    b.box(0,top+.044,0,w+.119,.143,d+.097,silver,'metal')
    for(const i of [0,1,2,3]){
      const a=i%2?d:w,v=(i%2?w:d)*.5
      const upper=i===(reverse?2:0),lower=i===0
      b.at(0,0,0,i*Math.PI*.5,()=>{
        for(const j of [-1,1]){
          const u=j*(a*.5-.109)
          b.box(u,top*.5,v,.21,top,.104,pale,'metal')
          if(!b.level)b.box(u+j*.092,top*.5,v+.056,.045,top,.057,0x818384,'metal')
        }
        const strip=(y,t,col,glass)=>{
          if(t-y<.01)return
          b.box(0,(y+t)*.5,v-.013,a-.408,t-y,.093,col,'metal')
          if(b.level<2){
            b.box(0,t,v+.045,a-.294,.069,.065,silver,'metal')
            if(glass)b.box(0,(y+t)*.5,v+.056,a-.466,t-y-.038,.025,0x759997,'screenGlass')
          }
        }
        if(!lower){
          strip(0,1.574,0x989994)
          strip(1.574,2.39,teal)
          strip(2.39,2.826,0x576c6b)
        }
        const v0=2.826,n=Math.max(2,Math.ceil((h-base-v0)/.918)),dy=(h-base-v0)/n
        for(let j=0;j<n;j++){
          const y=v0+j*dy
          const glass=j%3===0
          strip(y,y+dy,glass?0x364a4b:teal,glass)
        }
        if(!upper){
          strip(h-base,h-base+1.139,teal)
          strip(h-base+1.139,h-base+2.141,0x2c4247,true)
        }
        strip(h-base+2.826,top,teal)
        if(!upper)strip(h-base+2.141,h-base+2.826,teal)
        for(const y of [0,h-base]){
          if(!y&&!lower||y&&!upper)continue
          b.box(0,y+1.375,v,1.983,2.759,.136,0x7b8184,'metal')
          b.box(0,y+1.131,v+.081,1.611,2.261,.089,black)
          b.box(0,y+2.771,v+.512,a+.076,.087,1.087,black,'metal')
          b.box(0,y+2.718,v+.526,1.375,.039,.063,0xffefd4,'stationLight')
          if(b.level===2)continue
          for(const j of [-1,1]){
            b.box(.386*j,y+1.093,v+.139,.752,2.177,.053,silver,'metal')
            b.box(.386*j,y+1.249,v+.174,.636,1.709,.028,0x263b42,'metal')
            b.box(.386*j,y+1.065,v+.196,.648,.063,.023,0x9aabbe)
          }
          b.box(0,y+2.432,v+.079,1.802,.342,.059,0x17365f)
          sign(b,'name','Lift',0,0,y+2.432,v+.112,1.741,.307)
          b.box(.895,y+1.03,v+.091,.142,.247,.098,black,'metal')
          b.box(.895,y+1.071,v+.145,.064,.064,.018,0xf7ce73,'stationLight')
        }
      })
    }
  })
}

const towers={
  'Te Mahia':[
    [-88.612,-2.784,16.964,1,2.558,2.78],
    [-89.131,17.237,14.464,1,2.583,2.865,true],
    [-88.061,-19.723,16.149,1,2.592,2.868,true]
  ],
  Takaanini:[
    [87.47,-.337,16.475,-1,2.594,2.822],
    [85.881,-14.892,15.747,-1,2.638,2.826,true]
  ],
  'Glen Innes':[
    [38.28,-1.134,23.298,-1,2.251,2.3],
    [34.057,-15.123,20.826,1,2.297,2.485,true]
  ]
}

const piers={
  'Te Mahia':[
    [-84.174,-2.648,16.94],[-84.221,16.755,14.139],[-84.074,-20.306,16.121],
    [-97.46,-25.436,15.844,20.092]
  ],
  Takaanini:[
    [82.518,-.253,16.48],[82.79,-14.883,15.811],[82.491,15.223,15.31],
    [76.455,13.61,15.394,21.026]
  ],
  'Glen Innes':[[36.089,-1.415,23.245],[36.431,-15.156,20.783],[48.038,-16.411,20.708,24.644]]
}

function signs(b,s){
  const entry=(u,y,v,yaw,w)=>{
    if(!at(b,s,u,v))return
    b.at(u,y,v,yaw,()=>{
      entranceSign(b,s.title,0,2.932,0,0,w)
      b.box(0,2.636,0,w,.184,.138,0x122945,'metal')
      b.box(0,3.201,0,w,.056,.152,0xf6c72b,'paint')
      for(const d of [-1,1])b.box(d*(w*.5-.073),1.566,0,.086,3.12,.12,graphite,'metal')
    })
  }
  if(s.name==='Te Mahia'){
    entry(-90.128,14.757,44.523,-.244,3.197)
    entry(-84.434,16.49,-30.627,Math.PI,3.107)
    if(at(b,s,-90.187,47.44))beacon(b,-90.181,13.816,47.438,-.247)
  }else if(s.name==='Takaanini'){
    entry(55.876,15.787,-14.596,-Math.PI*.5,3.461)
    entry(83.253,15.331,20.632,-.104,3.019)
    if(at(b,s,54.089,-12.435))beacon(b,54.089,15.693,-12.435,-1.612)
  }else{
    entry(37.841,20.419,-20.469,Math.PI-.296,2.887)
    if(at(b,s,36.001,-20.393))beacon(b,36.011,20.381,-20.39,Math.PI-.296)
  }
}

export function accessBridges(b){
  for(const name in towers){
    const s=stations.get(name)[0]
    if(Math.hypot(b.cx-s.x,b.cz-s.z)>129+b.size*.71)continue
    const h=accessLevels[name]
    b.at(s.x,0,s.z,s.yaw,()=>{
      for(const [u,v,base,d,w,depth,reverse] of towers[name]){
        if(at(b,s,u,v))accessLift(b,u,v,base,h,d*Math.PI*.5,w,depth,reverse)
      }
      for(const [u,v,base,y=h] of piers[name]){
        if(!at(b,s,u,v))continue
        b.pipe([u,base-.632,v],[u,y-.243,v],.274,graphite,'metal',.239,b.level?6:13)
        b.box(u,y-.517,v,2.461,.329,.441,black,'metal')
        b.pipe([u,base-.817,v],[u,base+.149,v],.461,0xabadac,'pierFace',.46,9)
        if(!b.level)b.pipe([u,base+.126,v],[u,base+.244,v],.33,black,'metal',.331,9)
      }
      signs(b,s)
    })
  }
}
