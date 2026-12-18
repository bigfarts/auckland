// Ground floor on Princes Street and the higher public passage along
// the northern return. The exterior stair lies over a vehicle access,
// so a heightfield alone cannot reproduce both levels.
// https://www.archdaily.com/620142/building-303-architectus
// https://www.auckland.ac.nz/en/science/about-the-faculty/our-faculty/locations-and-maps.html
import {elevation,rectangle,roof,black,ivory,silver,steel,zinc,slate} from './university-science-parts.js'

export const front=-117.104,edge=-93.237,end=-18.653
const lo=-79.232,hi=-68.443,entry=-74.483,exit=-71.879
const floor=41.913,ceiling=44.679,back=-105.352
const warm=0xd8cbb7,scarlet=0xa43124,concrete=0x897c74
const step0=-117.029,step1=-114.439,step2=-112.207,step3=-109.768,walkEnd=-96.458
const v0=-95.415,v1=-93.218,lower=43.121,higher=45.963
const tread=i=>lower+i*(higher-lower)/16
function stepAt(x){
  if(x<step1)return Math.ceil((x-step0)*8/(step1-step0))
  if(x<step2)return 8
  if(x<step3)return 8+Math.ceil((x-step2)*8/(step3-step2))
  return 16
}
export function princesFloor(u,v){
  if(v>v0&&v<v1&&u>=step0&&u<=walkEnd)return tread(stepAt(u))
  if(v>lo&&v<hi&&u>=front-.271&&u<=back)return floor
  return null
}
export function princesBlocked(u,v,r){
  if(v<edge-r&&v>v0-.163-r&&u>step0-r&&u<walkEnd+r){
    return v<v0+.105+r&&u< -99.491+r
  }
  if(u> -123.034-r&&u<front+r){
    if((Math.abs(v+77.413)<.214+r&&u< -118.592+r)||
      (Math.abs(v+68.612)<.16+r&&u< -117.197+r))return true
  }
  if(u<front-r||v<edge-r||v> -16.665+r)return false
  if(u<back-r&&v>lo+r+.046&&v<hi-r-.049){
    if(u<front+.116+r&&(v<entry+.074+r||v>exit-.074-r))return true
    return (Math.abs(v+76.369)<r+.261||Math.abs(v+70.407)<r+.267)&&Math.abs(u+115.899)<r+.235||
      (v<lo+.834+r&&u> -113.674-r&&u< -109.524+r)
  }
  return v<end+.265*(u-front)+r
}

function steps(f){
  if(f.far)return
  const center=(v0+v1)/2,w=v1-v0
  const deck=(a,b,y)=>{
    f.box((a+b)*.5,y-.287,center,b-a,.287,w,0x97938a,0xbcb8ad,true)
    if(!f.coarse)f.box(a+.019,y,center,.042,.005,w-.089,ivory)
  }
  if(!f.coarse)for(const [k,a,b] of [[0,step0,step1],[8,step2,step3]]){
    for(let i=0;i<8;i++)deck(a+i*(b-a)/8,a+(i+1)*(b-a)/8,tread(i+k+1))
    const y=tread(k)+.128,t=tread(k+8)
    for(const z of [v0+.106,v1-.121]){
      const post=(x,h)=>f.line([x,h-.081,z],[x,h+.968,z],.042,slate)
      post(a+.115,y);post(b-.112,t)
      f.line([a-.087,y+.939,z],[b+.052,t+.997,z],.048,steel)
      f.line([a-.089,y+.937,z],[a-.363,y+.937,z],.048,steel)
      f.line([b+.05,t+.997,z],[b+.321,t+.997,z],.048,steel)
    }
    f.face(concrete,[a,y-.212,v0],[b,t-.202,v0],[b,t-.202,v1],[a,y-.212,v1])
  }
  deck(step1,step2,tread(8));deck(step3,walkEnd,higher)
  const y=higher+.986
  if(!f.coarse){
    for(let i=0;i<=9;i++)f.box(step3+.074+i*1.131,higher,v0+.087,.051,.993,.051,slate)
    for(const h of [.111,.489,.951])f.line([step3,higher+h,v0+.086],[-99.5,higher+h,v0+.086],.051,steel)
    for(const x of [-108.215,-103.213])f.box(x,41.097,center,.311,higher-.23-41.097,w-.447,concrete)
  }
  f.box(-108.211,49.04,-94.058,12.451,.315,1.907,concrete,zinc,true)
  const door=elevation(f,[-96.438,edge],[-99.141,edge])
  door.pane(0,door.w,higher,48.568,.041,0x37494c,2,1,24,4)
  door.sign(door.w/2,48.81,.112,2.353,.325,'Science Centre   303')
  if(!f.coarse)for(const x of [-112.443,-108.311,-103.938])f.light(x,49.001,-94.182,.847,.103,higher)
}

// Suspended relief over the entry. Short and long ceramic bars ride on
// a coarser bronze module, with a shadow reveal behind every return.
function relief(f,e,a,b){
  const dy=.216,dx=(b-a)/46,base=44.847
  e.panel(a,b,base-.118,base+dy*15+.063,.084,0x543423,25)
  if(f.far)return
  const rooms=[
    [0,0,5,0],[0,2,4,2],[0,4,0,14],[2,4,2,12],[0,14,3,14],[4,4,4,10],[2,12,10,12],
    [4,10,11,10],[5,14,12,14],[6,2,6,8],[6,8,8,8],[8,2,8,6],[10,0,10,8],[10,8,13,8],
    [10,0,16,0],[12,2,12,6],[14,2,16,2],[14,2,14,10],[13,10,14,10],[12,12,14,12],[14,12,14,14],
    [16,10,16,13],[16,10,20,10],[16,4,16,8],[16,8,18,8],[16,14,22,14],[22,12,22,14],
    [18,12,20,12],[18,2,18,6],[18,6,22,6],[20,0,20,4],[20,0,26,0],[20,8,24,8],
    [22,2,22,4],[22,2,26,2],[24,4,24,6],[24,4,28,4],[24,10,24,14],[24,14,28,14],
    [26,6,26,12],[26,12,31,12],[28,0,28,2],[28,2,32,2],[28,6,28,10],[28,10,31,10],
    [30,4,30,8],[30,4,33,4],[30,14,41,14],[30,0,34,0],[32,6,32,8],[32,8,35,8],
    [33,10,36,10],[33,12,36,12],[36,0,36,6],[34,2,34,6],[36,0,39,0],[38,2,38,12],
    [40,2,40,11],[40,6,43,6],[42,0,42,4],[42,4,44,4],[44,0,44,2],[42,8,45,8],
    [42,10,45,10],[43,12,45,12],[45,10,45,14]
  ]
  if(!f.coarse)for(let j=1;j<23;j++)e.panel(a+j*2*dx,a+j*2*dx+.012,base,base+15*dy,.103,black)
  for(const [x,y,m,n] of rooms){
    const l=a+x*dx+.016,r=a+(m+1)*dx-.016,h=base+y*dy+.012,t=base+(n+1)*dy-.012
    if(f.close){
      e.panel(l+.026,r+.022,h-.062,t-.05,.126,0x35251f)
      f.face(0xa59179,e.at(l,h,.128),e.at(r,h,.128),e.at(r,h,.197),e.at(l,h,.197))
      f.face(0xb09c85,e.at(r,h,.128),e.at(r,t,.128),e.at(r,t,.197),e.at(r,h,.197))
    }
    e.panel(l,r,h,t,.198,(x+3*y)%7?0xe8e6de:0xd9d8ce,25)
  }
}

function glassEntry(f,e){
  f=f.room()
  const l=lo-edge,r=hi-edge,a=entry-edge,b=exit-edge
  if(f.coarse){e.pane(l,r,floor,ceiling,0,0x465251,6,1,24,16);return}
  for(const [start,stop] of [[l,a],[b,r]]){
    e.clear(start,stop,floor,ceiling,.028,0x5c7374)
    e.posts(start,stop,floor,ceiling,Math.round((stop-start)/1.328),.041,.059,black,.174)
    for(let p=start+.135;p<stop;p+=.167)e.panel(p,p+.04,floor+1.018,floor+1.049,.068,ivory)
    e.bar(start,floor+.055,stop,floor+.055,.047,.077,slate)
  }
  e.bar(l,44.301,r,44.301,.035,.176,black,.205)
  e.bar(a,floor+.019,b,floor+.019,.039,.021,silver,.24)
  e.clear(a,b,44.371,ceiling,.026)
  e.sign(b+.511,43.476,.113,.679,.287,'303')
  const slab=rectangle(front-.278,lo,back+.021,hi)
  f.face(0xafa99b,...slab.map(([x,z])=>[x,floor,z]),22)
  roof(f,slab,ceiling,warm,true)
  const inside=elevation(f,[back,lo],[back,hi])
  inside.panel(0,inside.w,floor,ceiling,0,scarlet,22)
  inside.pane(4.019,7.598,floor,44.31,.044,0x465660,3,1,24,45)
  inside.posts(4.019,7.598,floor,44.312,3,.079,.052,black)
  inside.sign(5.804,44.469,.106,2.683,.295,'Faculty of Science')
  for(const side of [elevation(f,[front,lo],[back,lo]),elevation(f,[back,hi],[front,hi])]){
    side.panel(0,side.w,floor,ceiling,0,scarlet,22)
    side.panel(0,side.w,floor,floor+.063,.034,slate)
    const x=side.n[2]>0?2.23:8.97
    side.panel(x-1.16,x+1.16,floor,44.205,.041,0x673b2a)
    for(const door of [x-.562,x+.56]){
      side.panel(door-.541,door+.534,floor+.039,44.126,.062,0xaa7546)
      side.bar(door+.216,floor+.887,door+.216,floor+1.26,.112,.042,silver)
    }
    side.panel(4.735,6.681,42.916,44.026,.036,black)
    side.sign(5.707,43.771,.073,1.838,.218,'The University of Auckland')
    for(let j=0;j<5;j++){
      const p=4.794+j*.36
      side.panel(p,p+.314,43.012,43.571,.073,[0xceac68,0x328584,0xe8dac2,0x715457,0xeba15c][j],21)
    }
  }
  for(const v of [-76.369,-70.407])f.box(-115.899,floor,v,.454,2.789,.46,0xb2aba0)
  for(const u of [-116.585,-113.991,-110.585,-107.036]){
    for(const v of [-77.182,-73.795,-70.41])f.light(u,ceiling-.041,v,.089,1.44,floor)
  }
  f.box(-111.681,floor,-78.67,3.904,.439,.558,0x895a37,0xbd884d)
  if(f.close){
    for(let j=0;j<45;j++)f.box(-113.577+j*.086,floor+.011,-78.39,.006,.44,.012,0x412a1e)
    for(let j=0;j<6;j++)f.box(-115.784+j*1.829,floor+.001,-73.857,.008,.003,hi-lo-.201,0x887e6f)
  }
}

function cheek(f,x,X,v,y){
  const z=(x+X)/2
  f.box(z,y-1.831,v,X-x,1.739,.333,0x58473f)
  f.box(z,y-.121,v,X-x+.039,.123,.388,0xbab7ad)
  if(!f.close)return
  for(const sign of [-1,1]){
    const face=elevation(f,sign>0?[x,v]:[X,v],sign>0?[X,v]:[x,v])
    for(let j=0;j<2;j++){
      for(let i=.009+.179*j;i<face.w-.462;i+=.584){
        face.panel(i,i+.555,y-.391-j*.264,y-.149-j*.264,.17,
          [0x55443f,0x493d35,0x69564b,0x564942][Math.round(i*6+j*3)%4],22)
      }
    }
  }
}

export function princes(f,e){
  steps(f)
  glassEntry(f,e)
  relief(f,e,lo-edge,hi-edge)
  cheek(f,-123.021,-118.528,-77.413,42.509)
  cheek(f,-123.021,-117.179,-68.612,42.236)
  if(!f.coarse){
    e.sign(9.257,46.595,.133,3.407,.518,'Science Centre     38',0xbbc3c4,0x172532)
    for(const p of [7.899,10.611])e.bar(p,46.241,p,46.927,.193,.029,slate)
    for(let i=0;i<4;i++)f.light(-117.533,44.191,-78.388+i*3.13,.072,1.247,floor)
    f.box(-117.865,44.185,-73.837,.167,.238,11.933,0xb3bcc0,silver,true)
    f.box(-117.451,44.196,-73.837,.791,.124,11.892,steel,steel,true)
    f.line([-119.051,43.126,-77.458],[-117.541,42.86,-77.461],.045,silver)
    for(let j=0;j<2;j++)f.line([-119.031+j*1.473,j?41.857:42.397,-77.461],
      [-119.031+j*1.473,j?42.875:43.128,-77.461],.049,steel)
  }
}

export function princesWest(f,e){
  const left=lo-edge,right=hi-edge
  const blackStone=0x654840,stone=0x745347
  e.panel(0,e.w,34.603,floor,0,blackStone,22)
  // The bronze precast panels above the original staggered ribbon
  // windows stop at three different heights along the sloping footpath.
  for(const [a,b,y] of [[0,left,42.831],[right,36.872,40.305],[36.872,e.w,37.875]]){
    e.panel(a,b,35.358,y,-.061,blackStone,22)
    e.pane(a,b,y,44.712,.031,0x3e474a,Math.round((b-a)/1.912),y<39?2:1,1,91)
    if(!f.coarse){
      e.posts(a,b,y,44.78,Math.round((b-a)/1.914),.084,.072,slate,.108)
      if(y<40)e.bar(a,41.412,b,41.412,.122,.164,black)
    }
  }
  e.panel(0,e.w,44.678,55.673,-.021,0x251e1c)
  for(const [y,t,h] of [[44.729,47.996,.902],[48.41,51.686,.993],[52.031,55.652,1.086]]){
    const w=e.w-27.336
    if(!f.far)e.pane(23.731,e.w,t-h-.921,t,.014,0x456171,Math.round(w/1.767),1,0,17)
    for(const [a,b] of [[0,23.731],[23.731,51.118],[51.118,e.w]]){
      const H=a?(a>50?t-.324:t-h):t
      e.panel(a,b,y,H,.051,stone,22)
      if(!f.coarse){
        const n=Math.round((b-a)/1.894)
        for(let j=1;j<n;j++){
          const p=a+j*(b-a)/n
          e.panel(p-.011,p+.011,y,H,.063,0x4c3c35)
        }
        e.bar(a,y,b,y,.078,.063,0x412f26)
      }
    }
  }
  princes(f,e)
}
