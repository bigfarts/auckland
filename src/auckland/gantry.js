// Container handling equipment. Both classes use the along-quay rails
// as their local Z axis, with +X outboard. The mast is 82.3 m above the
// deck on the north face, 69.2 m on the west. A stowed boom rises higher.
const red=0xad3726,blue=0x205a8b,white=0xd3d8d5,grey=0x97a3a6,steel=0x636e72
const tyre=0x24282a,dark=0x354150,yellow=0xd69424,glass=0x274355
const pair=[-1,1]
export function portal([u,v,theta,size,ref]){
  const north=size===2
  return {x:u*.1,z:v*.1,angle:theta*.001,north,ref,
    gauge:north?15.24:9.14,base:north?3.32:3.414,reach:north?65.34:53.12,
    back:north?-57.05:-46.5,height:north?82.3:69.2,deck:north?49.91:39.75,
    raised:'ACEH'.includes(ref),track:north?9.71:8.46}
}
function bogie(b,x,z,sign,north){
  const span=north?8.67:6.82
  if(b.level){
    b.box(x,.383,z,1.489,1.16,span,tyre,'paint',.37)
    b.box(x,1.51,z,2.251,1.39,span+.228,red,'paint',.578)
    b.box(x,2.613,z,2.373,1.16,span*.733,red,'paint',.72)
    b.box(x,3.503,z,2.771,1.17,4.313,grey)
    return
  }
  // Wheel sets ride in pairs under the two rocker arms.
  for(const s of pair){
    const p=z+s*span*.253
    b.box(x,.86,p,2.04,.392,span*.479,steel)
    b.box(x,2.24,p,2.69,1.15,2.83,red)
    for(let i=-1.5;i<=1.5;i++){
      const a=p+i*span*.125
      b.pipe([x-1.024,.51,a],[x+1.024,.51,a],.428,tyre,'paint',.428,9)
      for(const d of pair)b.pipe([x+d*.84,.556,a],[x+d*1.106,.556,a],.276,grey,'paint',.263,8)
    }
    for(const d of pair){
      b.box(x+d*1.117,1.344,p,.117,.502,span*.473,0xd75430)
      b.box(x+d*1.198,1.61,p,.108,.131,span*.476,0xe48c53)
      for(let k=-1;k<=1;k++)b.box(x+d*1.366,2.41,p+k*.953,.172,.091,.583,white)
    }
  }
  const p=z+sign*(span*.5+.273)
  b.box(x,1.35,p,1.682,1.86,.478,yellow)
  for(let j=-1;j<=1;j++){
    b.line(x+j*.512-.206,.616,p+sign*.241,x+j*.512+.212,1.911,p+sign*.241,.241,.062,tyre)
  }
  b.box(x,1.62,p+sign*.46,.447,.456,.743,dark)
  b.box(x,3.243,z,3.448,.177,4.104,steel)
}
function legs(b,{north,track,gauge,deck,height}){
  const top=deck+1.517
  const land=-gauge,sea=gauge
  for(const s of pair){
    const z=s*track
    for(const x of [land,sea]){
      bogie(b,x,z,s,north)
      if(!b.level)continue
      b.line(x,3.675,z,x,17.093,z,2.47,2.498,white)
      b.line(x,16.791,z,x,top,s*4.092,2.411,2.096,white)
      b.box(x,17.093,z,2.712,2.9,2.68,white)
      b.box(x,top,s*4.092,3.052,2.691,2.28,white)
    }
    if(!b.level)continue
    b.box(0,15.927,z,2*gauge+2.61,2.616,2.341,white,'paint',.841)
    b.box(0,14.55,z,2*gauge+.11,.246,2.558,grey)
    for(const x of pair)b.line(x*(gauge-.21),11.5,z,x*(gauge-4.87),15.521,z,1.304,1.251,white)
    b.line(sea,16.97,z,land,top,s*4.092,1.367,1.23,white)
    b.line(land,17,z,(land+sea)*.5,top*.5+8.39,s*(track+4.092)*.5,1.203,1.059,white)
    // A-frame pitching forward from the rear portal to the head sheaves.
    b.line(land,top,s*4.091,sea+.348,height-1,s*2.719,1.275,1.427,white)
    b.line(sea,top,s*4.091,sea+.348,height-.671,s*2.719,1.561,1.413,white)
    b.box(sea+.35,height-1.23,s*2.731,3.127,2.417,1.851,white)
    b.box(sea+.38,height-.973,s*3.715,1.654,.911,.192,dark)
    const level=deck*.662
    b.line(land,level,s*6.753,sea,level,s*6.753,.741,.948,grey)
  }
  if(!b.level)return
  for(const x of [land,sea]){
    b.box(x,5.149,0,1.865,1.814,track*2,white)
    b.box(x,deck-2.641,0,1.868,1.997,9.041,grey)
    b.box(x,deck-1.068,0,2.215,1.361,10.102,blue)
    b.line(x,5.161,-track,x,45*deck/50,4.86,.685,.681,grey)
    b.line(x,5.161,track,x,45*deck/50,-4.86,.692,.68,white)
  }
  b.box(sea+.15,height-1.821,0,2.07,1.231,5.39,grey)
  b.box(sea+.249,height-.552,0,3.37,.333,6.778,white)
}
function girder(b,l,outer,north){
  const n=Math.ceil(l/5.74)
  const space=l/n
  const depth=outer?3.466:4.117
  const colour=outer?blue:north?0x28648f:grey
  for(const s of pair){
    const z=3.472*s
    if(b.level){
      b.box(l*.5,.5,z,l+.018,1.14,.955,colour)
      b.box(l*.5,depth,z,l,.761,.819,colour)
      for(let i=0;i<n;i++){
        const x=i*space
        b.line(x,.77,z,x+space*.5,depth,z,.284,.345,colour)
        b.line(x+space*.5,depth,z,x+space,.77,z,.284,.345,colour)
      }
    }else{
      b.box(l*.5,-.152,z,l,.154,1.183,steel)
      b.box(l*.5,depth+.382,z+.661*s,l,.136,1.146,grey)
      b.box(l*.5,depth+1.495,z+s*1.23,l,.056,.052,white)
      b.box(l*.5,depth+.99,z+s*1.23,l,.041,.041,steel)
      for(let i=0;i<=2*n;i++){
        const x=i*space*.5
        b.box(x,depth+.948,z+s*1.23,.062,1.171,.062,grey)
      }
    }
  }
  if(b.level){
    for(let i=0;i<=n;i++){
      b.box(i*space,depth,0,.54,.614,7.184,colour)
      if(i<n)b.line(i*space,depth,3.477*(i%2?1:-1),(i+1)*space,depth,3.477*(i%2?-1:1),.252,.327,grey)
    }
    b.box(l-.141,.83,0,.923,1.578,7.782,colour)
    for(const s of pair)b.box(l-.321,1.457,3.588*s,1.152,3.046,.863,grey)
  }
}
function machinery(b,{gauge,back,deck,north}){
  const cabin=-gauge-13.13,y=deck+4.37
  if(b.level){
    b.box(cabin,y+.019,0,20.84,.824,18.587,grey)
    b.box(cabin,y+3.39,0,19.91,6.482,17.78,white,'paint',.687)
    b.box(cabin,y+6.671,0,20.51,.514,18.23,0xe3e2de)
    b.box(cabin+2.339,y+3.29,9.31,10.85,3.91,.975,white)
    b.box(cabin-4.972,y+1.63,-9.74,5.144,3.712,2.827,grey)
    b.box(back+1.144,deck+1.68,0,2.291,4.53,8.467,blue)
    b.box(back+1.223,deck-.885,0,1.34,1.344,5.11,steel)
    if(north)for(let i=-1;i<=1;i++)b.box(cabin+i*5.71,y+6.99,0,5.53,.176,13.246,dark)
    for(const s of pair){
      b.box(cabin-6.34,y+3.313,8.945*s,3.185,1.901,.21,steel)
      b.box(cabin+10.015,y+3.38,s*4,.16,2.827,4.882,glass)
      b.box(cabin-10.007,y+3.23,s*3,.236,2.65,4.843,grey)
    }
    // Caged staircase and elevator fixed to the rear leg.
    b.box(-gauge-1.845,(deck+3)*.5,-6.24,1.756,deck-2,1.812,grey)
    for(let i=0;i<=5;i++){
      const at=4.17+(deck-6)*i/5
      b.box(-gauge-2.318,at,-5.59,4.746,.34,5.204,white)
    }
    return
  }
  for(const s of pair){
    b.box(cabin,y+1.446,s*9.283,20.84,.115,.095,grey)
    for(let j=0;j<=10;j++)b.box(cabin-10.4+j*2.08,y+.953,s*9.283,.068,1.18,.066,grey)
    for(let j=-4;j<=4;j++)b.box(cabin+10.18,y+3.38,s*4+j*.52,.104,2.85,.111,white)
    for(let j=-5;j<6;j++)b.box(cabin-6.34,y+3.313+j*.151,9.079*s,3.163,.046,.117,grey)
    if(north)for(let j=-6;j<=6;j++)b.box(cabin,y+7.093,j*1.02,17.266,.072,.042,white)
  }
  const step=(deck-6)/5
  for(let i=0;i<5;i++)for(const d of pair){
    const at=4.17+step*i+(d+1)*step*.25
    b.line(-gauge-2.87+d*.681,at,-5.47+d*2,-gauge-2.87+d*.681,at+step*.5,-5.47-d*2,.141,1.198,steel)
  }
}
function lifting(b,{gauge,deck,height,raised,reach,ref}){
  const pivot=gauge+2.34,tilt=raised?1.369:0,tip=pivot+reach*Math.cos(tilt)
  const guide=height-1.541
  b.at(pivot,deck,0,0,()=>girder(b,reach,true,true),0,tilt)
  const m=raised?-6:'FI'.includes(ref)?29.61:41.217
  const hook=raised?deck-7.45:ref==='B'?26.9:deck-16.26
  if(b.level){
    for(const s of pair){
      const z=s*3.625
      for(const k of [.439,.928]){
        const x=pivot+reach*k*Math.cos(tilt)-3.46*Math.sin(tilt)
        const y=deck+3.46*Math.cos(tilt)+reach*k*Math.sin(tilt)
        b.line(gauge+.31,guide,s*2.877,x,y,z,.291,.254,white)
        b.box(x,y,z,.811,.983,1.079,white)
      }
      b.line(gauge+1.03,guide+.39,s*3.107,tip,deck+reach*Math.sin(tilt)+1.177,s*3.674,.119,.118,steel)
      b.box(pivot-.298,deck+1.824,z,2.628,3.754,1.169,blue)
      b.box(pivot,deck+2.232,z+s*.614,1.777,1.684,.235,grey)
    }
    b.box(m,deck-.891,0,6.178,1.352,10.889,blue)
    b.box(m+1.828,deck-2.261,-4.194,2.548,2.212,2.613,white)
    b.box(m+1.831,deck-2.571,-4.194,2.741,1.063,2.849,glass)
    b.box(m,hook,0,2.731,.621,12.474,yellow)
    b.box(m,hook+.41,0,1.746,.78,6.521,steel)
    for(const s of pair)for(const k of pair){
      b.line(m+2.11*s,deck-1.1,4.947*k,m+s,hook+.265,5.311*k,.089,.094,tyre)
    }
  }else{
    for(const s of pair)for(let i=-1;i<=1;i+=2){
      const w=m+i*1.156
      b.line(w,deck-1,4.247*s,w,hook+.516,3*s,.035,.035,grey)
      b.box(w,hook-.463,6.08*s,.303,.476,.369,tyre)
      b.box(m+1.831+1.212*i,deck-2.56,-4.19+s*1.367,.13,1.34,.135,grey)
    }
  }
}
export function gantry(b,record){
  const spec=portal(record)
  const {x,z,base,angle,back,gauge,height,deck,north}=spec
  b.at(x,base,z,-angle,()=>{
    legs(b,spec)
    b.at(back,deck,0,0,()=>girder(b,gauge+2.339-back,false,north))
    machinery(b,spec)
    lifting(b,spec)
    if(b.level)for(const s of pair){
      for(const t of [back+2,back+14]){
        b.line(t,deck+4.13,s*3.528,gauge+.31,height-1.24,s*2.756,.406,.452,white)
      }
      b.box(gauge+.44,height-.114,s*2.382,.472,.209,.478,0xec6128)
    }
  })
}
export function lampMast(b,[x,z,y,h]){
  b.at(x,y*.01,z,0,()=>{
    if(b.level){
      b.pipe([0,-.393,0],[0,h-.66,0],.394,grey,'paint',.189,8,false)
      b.pipe([0,h-.953,0],[0,h-.672,0],1.988,steel,'paint',1.958,9)
      b.box(0,.37,0,1.047,1.36,1.047,grey)
    }
    for(let k=0;k<8;k++)b.at(0,h-.16,0,k*Math.PI/4,()=>{
      if(b.level)b.box(1.537,0,0,.533,1.078,1.096,white)
      else{
        b.box(1.846,-.08,0,.116,.788,.961,grey)
        b.box(1.913,-.156,0,.044,.66,.823,0xe1e7dd)
        b.box(1.701,.576,0,.761,.108,1.073,steel)
      }
    })
  })
}
