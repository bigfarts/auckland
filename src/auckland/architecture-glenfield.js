// Glenfield's arcade is entered from the top of the hill. On the far
// side the *same slab* is five parking floors above the service road.
// Heights and loops below are metres NZVD and NZTM plan respectively.
// Public faces: aucklandnz.com/explore/glenfield-mall and
// aucklandleisure.co.nz/locations/glenfield-pool-and-leisure-centre/
import {corners,edges} from './roofs.js'
import {frame} from './architecture-frame.js'
import {podium,hallRoof} from './architecture-podium.js'
import {poolAndArena} from './architecture-glen-pool.js'
import {mall,westernDeck,upperLevel,plazaDetail} from './architecture-glen-plaza.js'

const pool=[-2177.6,-8265.5,.168]
const ivory=0xd5d6d1,ash=0xa9acab,blue=0x07818b,teal=0x007983
const steel=0x536068,slate=0x303a40,coal=0x242d32,mist=0xaeb5b4
const cream=0xd3cdbb,yellow=0xe7b431,red=0x9d2621,navy=0x203c55

// Local facade coordinates run along, then out of the section, preserving
// the direction of the text even on the oblique public return.
function site(b,key){
  const [x,z,theta]=key,c=Math.cos(theta),s=Math.sin(theta)
  const f=frame(b,key,0)
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const align=(p)=>[(p[0]-x)*c+(p[1]-z)*s,(p[1]-z)*c-(p[0]-x)*s]
  const ground=(u,v,alt)=>f.far?alt:b.ground(...point(u,v))+.132
  function elevation(u,v,x0,z0){
    const w=Math.hypot(x0-u,z0-v)
    const dx=(x0-u)/w,dz=(z0-v)/w
    const a=-theta-Math.atan2(dz,dx)
    const pt=(t,y,d)=>[u+t*dx-d*dz,y,v+t*dz+d*dx]
    const quad=(l,r,y,h,d)=>[pt(l,y,d),pt(r,y,d),pt(r,h,d),pt(l,h,d)]
    const panel=(l,r,y,h,d,col,mode=18)=>f.face(col,...quad(l,r,y,h,d),mode)
    const window=(l,r,y,h,d,col,form,n,rows=1,k=43)=>f.glass(col,form,n,rows,...quad(l,r,y,h,d),k)
    const local=(t,y,d,cb)=>{
      const [u,,v]=pt(t,y,d),[x,z]=point(u,v)
      b.at(x,y,z,a,cb)
    }
    const sign=(t,y,d,w,h,bg,fg,text,light=true)=>{
      panel(t-w*.5,t+w*.5,y-h*.5,y+h*.5,d,bg)
      if(f.far)return
      local(t,y,d,()=>{
        b.label(text,0,0,.025,w*.91,Math.min(h*.817,w*1.69/Math.max(3,text.length)),fg,bg,light?'shopfront':'shop')
      })
    }
    const cap=(l,r,y,d,m,col)=>{
      f.face(col,pt(l,y,m),pt(r,y,m),pt(r,y,d),pt(l,y,d))
    }
    const sunshade=(l,r,y,d,m,col)=>{
      panel(l,r,y-.147,y+.041,m,col)
      cap(l,r,y+.041,d,m,mist)
      if(f.far)return
      f.face(ash,pt(l,y-.147,d),pt(r,y-.147,d),pt(r,y-.147,m),pt(l,y-.147,m))
      for(const t of [l,r])f.face(col,pt(t,y-.147,d),pt(t,y-.147,m),pt(t,y+.04,m),pt(t,y+.04,d))
    }
    const floor=(t,d,h)=>{
      const [u,,v]=pt(t,0,d)
      return ground(u,v,h)
    }
    return {w,pt,panel,cap,window,sign,local,sunshade,floor}
  }
  return {...f,b,point,align,ground,elevation}
}

function service(e,f,a,c,base,floors){
  const l=.016,r=e.w-.016
  if(r<=l)return
  const count=Math.max(1,Math.round(e.w/2.56))
  e.panel(l,r,a,base,.006,0x817f7a,22)
  e.window(l,r,base,c,.015,0xb8b9b4,9,count,floors)
  for(let k=0;k<=floors;k++){
    const y=base+(c-base)*k/floors
    e.panel(l,r,y-.127,y+.211,.065,k<1?0x5c6464:0xb3b6b3)
    if(!f.far)e.cap(l,r,y+.214,0,.068,ash)
  }
  if(f.far)return
  const n=Math.max(1,Math.round(e.w/6.34))
  for(let i=0;i<=n;i++){
    const x=.097+(e.w-.194)*i/n
    e.panel(x-.116,x+.116,base,c+.212,.089,mist)
    if(!f.coarse&&e.w>1.612)e.local(x,(base+c)*.5,.101,()=>{
      f.b.box(0,0,0,.232,c-base,.214,ash,'plaster')
    })
  }
}

function baseStoreys(m,f,lines){
  const h=66.44
  for(const line of lines){
    const [u,v]=f.align([line.x,line.z]),[a,d]=f.align([line.u,line.v])
    const e=f.elevation(u,v,a,d)
    const w=e.w
    const front=(u+a)*.5,z=(v+d)*.5
    if(front>43.364&&z> -27.77||z>87.4&&front> -30){
      const n=front>79?5:front>42?4:2
      service(e,f,46,h,h-n*3.047,n)
      if(!f.far&&w>14.45&&front>54&&front<113){
        const y=e.floor(w*.5,.306,51.11)
        if(y<h-3.8){
          const l=w*.5-3.347,r=w*.5+3.347
          e.panel(l-.334,r+.334,y-.52,y+3.57,.144,steel)
          e.panel(l,r,y-.49,y+2.974,.189,0x111919)
          e.sign(w*.5,y+3.154,.197,6.456,.489,teal,ivory,'P    Car park    2.1 m')
          e.sunshade(l-.281,r+.281,y+3.68,.022,1.139,slate)
        }
      }
    }else{
      e.panel(0,w,45.8,h,0,0xa09e97,22)
      if(w>7.9&&front> -25)e.window(.083,w-.083,61.693,65.986,.046,0xa8adb0,9,Math.round(w/2.633))
    }
  }
  for(const [x,z,sign] of [[101.286,64.41,1],[-53.52,103.24,0]]){
    const e=sign?f.elevation(114.48,80,114.48,49):f.elevation(-53.52,111.34,-39,111.34)
    const y=sign?61.21:68.33
    const p=e.w*.52
    e.panel(p-5.1,p+5.1,y-2.01,y+2.04,.615,slate)
    e.sign(p,y+.038,.636,9.811,3.807,blue,ivory,'Glenfield Mall')
  }
}

function upper(f,base,y,ring,col,roof=0xa4a7a4){
  const levels=ring.map(([u,v])=>f.point(u,v))
  const outline=corners(levels.flat().map(v=>v*10),{x:0,z:0})
  const walls=edges(outline)
  const h=y-base
  for(const line of walls){
    const e=f.elevation(...f.align([line.x,line.z]),...f.align([line.u,line.v]))
    e.panel(0,e.w,base-.049,y,0,col,22)
    if(e.w<.57)continue
    e.panel(0,e.w,y-.146,y+.122,.063,ash)
    e.cap(0,e.w,y+.127,-.113,.092,mist)
  }
  return {ring:outline,path:outline.flat(),walls,h,roof}
}

function court(f,m){
  const low=61.1
  const top=upperLevel
  // The public terrace overlaps the lower car park. Its contact at the
  // road edge is at grade, including the lower end above the spiral ramp.
  const plan=[[-100.2,-102.61],[-100.2,-23.26],[-94.27,-23.26],
    ...westernDeck,[-58.28,111.14],
    [-52.42,111.14],[-44.38,118.92],[-38.99,118.92],[-38.99,111.33],[-24.48,111.33],
    [-24.48,96.71],[-21.36,87.64],[-21.36,44.66],[-18.94,39.21],[-9.67,38.42],
    [-9.67,.25],[-29.22,.25],[-36.88,-13.61],[-36.88,-33.48],[-58.51,-33.48],
    [-58.51,-24.11],[-71.78,-24.11],[-71.78,-25.94],[-76.7,-25.94],[-76.7,-78.81],
    [-78.69,-78.81],[-78.69,-87.45],[-44.81,-87.45],[-44.81,-102.61]]
  const slab=upper(f,66.37,top,plan,0x969995)
  slab.rails=slab.walls.filter(line=>{
    const [u,v]=f.align([line.cx,line.cz])
    return u> -78.31||v>55.305
  })
  const high=[[-99.91,-77.51],[-99.91,-23.28],[-94.06,-23.28],[-94.06,3.04],
    [-62.61,3.04],[-56.99,8.16],[-56.99,33.42],[-42.33,33.42],[-42.33,9.32],
    [-34.67,1.57],[-34.67,-28.35],[-37.69,-33.43],[-58.33,-33.43],
    [-58.33,-23.91],[-76.96,-23.91],[-76.96,-77.51]]
  const wing=upper(f,top-.035,76.937,high,ivory)
  const north=upper(f,top-.047,73.824,[[-99.86,-102.45],[-99.86,-77.54],[-78.99,-77.54],
    [-78.99,-87.57],[-45.38,-87.57],[-45.38,-102.45]],0xb3b6ac)
  const layers=[slab,north,wing]
  for(const [i,p] of layers.entries()){
    const y=[top,73.824,76.937][i]
    p.h=y-low
    hallRoof(f.b,m,p.ring,[],p.walls,y,y,0,p.roof,p.h)
  }
  for(const line of slab.walls){
    const e=f.elevation(...f.align([line.x,line.z]),...f.align([line.u,line.v]))
    if(e.w<=9.61||f.align([line.cx,line.cz])[0]< -81.)continue
    e.window(.143,e.w-.143,66.673,69.91,.029,0x969d9e,9,Math.round(e.w/2.579))
  }
  return layers
}
function faceOfCourt(f){
  const names=[['Chemist Warehouse',yellow,red],['Woolworths',0x225532,ivory],['Briscoes',navy,ivory],
    ['Farmers',ivory,navy],['Kiwibank',coal,ivory],['Subway',ivory,0x338847],['Taco Bell',navy,ivory],
    ['The Warehouse',red,ivory],['Chemist Warehouse',yellow,red]]
  const front=(e,n,k)=>{
    const pitch=e.w/n
    for(let j=0;j<n;j++){
      const x=(j+.5)*pitch
      const [name,bg,fg]=names[(k+j)%names.length]
      e.window(j*pitch+.027,(j+1)*pitch-.027,70.329,73.632,.037,0x224653,16,Math.round(pitch/1.38),1,k+j)
      e.panel(j*pitch-.119,j*pitch+.161,70.284,76.93,.233,blue)
      if(!f.far){
        e.local(j*pitch,73.653,.21,()=>f.b.box(0,0,0,.258,6.783,.441,blue))
        e.panel(x-pitch*.349,x+pitch*.349,73.902,76.46,.095,0x9eabae)
        e.sign(x,75.234,.129,pitch*.664,2.256,bg,fg,name,false)
        e.panel(x-pitch*.48,x+pitch*.48,70.414,70.584,.069,steel)
        e.panel(x-pitch*.48,x+pitch*.48,71.36,71.398,.072,mist)
        e.panel(x-pitch*.48,x+pitch*.48,72.971,73.079,.094,steel)
      }
    }
    e.sunshade(.007,e.w,73.62,.064,.893,ivory)
  }
  front(f.elevation(-94.08,3.072,-62.586,3.072),5,0)
  front(f.elevation(-57.013,8.065,-57.013,33.461),4,5)
  const entry=f.elevation(-62.634,3.067,-56.973,8.155)
  f.box(-59.428,76.855,2.751,6.92,2.118,6.218,blue,mist)
  entry.window(-.1,entry.w+.1,70.289,74.28,.069,0x466477,1,5)
  entry.sign(entry.w*.5,76.54,.321,entry.w+.508,4.744,blue,ivory,'Glenfield Mall',false)
  if(!f.far){
    const t=entry.w*.5
    entry.window(t-2.072,t+2.072,70.417,73.321,.167,0x456174,16,4)
    entry.panel(t-2.183,t+2.183,73.281,73.472,.232,slate)
    entry.panel(t-2.116,t+2.116,71.379,71.487,.218,ivory)
    for(const d of [-2.123,-1.069,0,1.069,2.123])entry.panel(t+d-.037,t+d+.037,70.365,73.325,.211,steel)
  }
  entry.sunshade(0,entry.w,74.216,.086,1.281,ivory)
  const west=f.elevation(-100.389,-78.08,-100.389,-23.118)
  const stores=['Tanpopo Ramen','Glenfield 7 Day Pharmacy','BurgerFuel','Chicking','Big Boss Barber']
  for(let k=0;k<stores.length;k++){
    const w=west.w/stores.length,l=k*w,r=l+w
    const y=west.floor((l+r)*.5,.373,70.12)
    west.window(l+.076,r-.076,y,73.23,.113,0x344d55,16,7,1,123+k)
    west.panel(l-.09,l+.134,70.15,75.19,.119,ash)
    if(!f.far)west.sign((l+r)*.5,73.762,.181,w-.13,.98,[red,navy,coal,red,coal][k],ivory,stores[k])
  }
  west.sunshade(.139,west.w,73.154,.033,1.51,slate)
  // Hinged plant cages, plant rooms, clerestory and the return above
  // the smaller set of shops beside the upper road.
  for(let i=0;i<8;i++){
    const u=-92.67+(i%4)*6.44,v=-17.22+Math.floor(i/4)*4.91
    f.box(u,76.89,v,4.834,1.006,2.419,0x939997,0xa2a69d)
    if(!f.far){
      f.box(u,77.906,v,4.483,.086,2.061,slate)
      for(let j=-4;j<=4;j++)f.box(u+j*.479,77.995,v,.081,.046,2.108,ash)
    }
  }
  f.box(-56.139,76.938,-8.334,14.82,1.417,3.016,0xa0a6a1,cream)
  f.box(-47.65,76.86,19.33,3.12,.83,24.133,ash,slate)
  f.box(-47.65,77.63,19.33,3.42,.145,24.26,mist,cream)
}
function ramps(f){
  const e=f.elevation(-7.55,37.76,41.61,37.76)
  f.box(17.012,66.416,33.371,49.12,3.811,8.71,0x8d9393,0xaeb3af)
  e.window(.36,e.w-.36,66.537,69.931,.021,0x58696c,9,19)
  f.box(54.981,66.391,36.156,3.107,4.126,27.101,0x909596,0x8a928b)
  const ramp=f.elevation(56.67,48.91,56.67,22.66)
  ramp.window(.36,ramp.w-.36,66.641,70.13,.044,slate,9,10)
  for(const [u,v] of [[51.73,-21.32],[61.37,88.16],[11.82,47.85],[10.71,86.31]]){
    const base=u<20?67.671:66.429
    f.box(u,base-.026,v,3.13,3.351,5.431,ash,mist)
    f.box(u,base+3.226,v,3.62,.254,5.91,0xb7bcb8)
    if(!f.far){
      const sign=f.elevation(u-1.54,v+2.76,u+1.54,v+2.76)
      sign.window(.166,2.942,base+.084,base+2.741,.011,slate,0,2)
      sign.sign(1.534,base+2.938,.113,2.911,.421,teal,ivory,'Glenfield Mall')
    }
  }
  const centre=f.elevation(-7.12,93.37,35.96,93.37)
  centre.window(.36,centre.w-.36,66.68,67.59,.062,0x727f81,9,16)
}
function mallBuilding(b,m){
  const f=site(b,mall)
  const ring=corners(m.r[1],m.s),lines=edges(ring)
  const wall=66.44
  hallRoof(b,m,ring,[],lines,wall,wall,0,ash)
  baseStoreys(m,f,lines)
  const layers=court(f,m)
  podium(b,m,lines,ring,[],layers,61.1,wall)
  faceOfCourt(f)
  plazaDetail(f)
  ramps(f)
}

export const glenfieldSite=id=>id===4679111||id===3831787
export function glenfield(b,m){
  if(m.id===4679111)mallBuilding(b,m)
  else if(m.id===3831787)poolAndArena(site(b,pool))
  else return false
  return true
}
