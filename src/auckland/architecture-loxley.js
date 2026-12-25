// Tennyson Avenue. Two independent ground plans joined only above
// the court. All vertical coordinates in this file are NZVD2016.
import {frame} from './architecture-frame.js'
import {facade,roomUV,apartmentUV} from './architecture-survey-wall.js'
import {loxley} from './architecture-loxley-plan.js'
import {loxleyRoof} from './architecture-loxley-roof.js'
import {loxleyGarden} from './architecture-loxley-grounds.js'

const pale=0xdad9d3,grey=0x878685,iron=0x232326,dark=0x414043,soffit=0xb0ada4
const y0=14.775,pitch=3.01
function wall(b,A,B,body=pale){
  const [x,z]=loxley.point(...A),[u,v]=loxley.point(...B)
  const w=Math.hypot(u-x,v-z)
  return facade(b,{x,z,w,nx:(z-v)/w,nz:(u-x)/w},
    {body,material:body===pale?'plaster':'paint',frame:iron,trim:iron,base:y0,kind:3})
}

// Open rail with projecting top, plinth and the occasional full post.
// Keep the bars fine at street level. Narrow rails collapse to the two
// horizontal members and end posts on the horizon.
function guard(w,l,r,y,offset=.027){
  const n=Math.ceil((r-l)/(w.close?.119:w.far?2.17:w.b.level===1?.18:.32))
  for(const a of [.083,1.048])w.band(l,r,y+a,y+a+.054,offset+.036,offset-.036,iron,false,w.close)
  for(let j=0;j<=n;j++){
    const t=l+(r-l)*j/n,d=j===0||j===n||j%10===0?.027:.012
    w.fill(t-d,t+d,y+.063,y+1.075,offset,iron,'paint')
  }
}

// Full-height sliders set behind a framed loggia. Rooms stay at the
// glass plane. Inset jambs, soffits and the guard take the full depth.
function light(w,l,r,y,h,seed,depth=.148,n=3,bottom=.107,head=2.66,parking=false){
  const sill=y+bottom,top=Math.min(h-.061,y+head)
  if(w.far&&depth<.28){
    w.fill(l,r,y,sill)
    w.fill(l,r,sill,top,0,0x36393e,'paint')
    w.fill(l,r,top,h)
    return
  }
  w.window(l,r,y,top,{sill,top:h,depth,insert(a,c,g,t,z){
    if(w.far)return w.fill(a,c,g,t,z,0x373b3d,'paint')
    w.b.face('urbanGlass',0x303237,w.pos(a,g,z),w.pos(c,g,z),w.pos(c,t,z),w.pos(a,t,z),
      parking?roomUV(seed,c-a,t-g,w.p):apartmentUV(seed,c-a,t-g,n),[.69,.69,.921,.921])
    for(let i=0;i<=n;i++){
      const u=a+(c-a)*i/n
      w.fill(Math.max(a,u-.041),Math.min(c,u+.041),g,t,z+.043,iron,'paint')
    }
    for(const v of [g,t-.086])w.fill(a,c,v,v+.086,z+.038,iron,'paint')
  }})
}

function bay(w,l,r,y,h,seed,depth,n=3,bar=true,edge=.214){
  w.fill(l,l+edge,y,h)
  light(w,l+edge,r-edge,y,h,seed,depth,n)
  w.fill(r-edge,r,y,h)
  if(bar)guard(w,l+edge,r-edge,y)
}

// A corner balcony has two open sides and glazing on two recessed
// returns. The upper storey steps away from the street at the west end.
function corner(b,f,y,j,east){
  const u=east?27.77:-.78,t=east?-1:1
  const end=east?20.46:6.21,depth=east?5.18:4.58
  const color=j===(east?3:2)?pale:iron
  const row=(l,r,v,c)=>wall(b,[Math.max(l,r),v],[Math.min(l,r),v],c)
  const returnWall=(x,l,r)=>wall(b,...(east?[[x,r],[x,l]]:[[x,l],[x,r]]),iron)
  const front=row(u,end,2.62),cut=u+t*(east?2.87:2.9)
  const anchor=Math.abs(end-u),turn=Math.abs(cut-u)
  const w=row(u,cut,depth,grey)
  light(w,0,turn,y,y+pitch,439+89*j+83*t,.129,2)
  const side=returnWall(cut,2.62,depth)
  light(side,0,depth-2.62,y,y+pitch,184+61*j+92*t,.129,2)
  const glass=row(cut,end,2.62)
  bay(glass,0,anchor-turn,y,y+pitch,37+67*j+124*(1+t),.139,3,false,.205)
  const pillar=u+t*.211
  f.box(pillar,y,2.832,.424,pitch,.424,pale)
  guard(front,east?.411:.18,anchor-(east?.18:.411),y)
  const edge=returnWall(u,2.62,depth)
  guard(edge,east?0:.411,depth-2.62-(east?.411:0),y)
  f.box((end+u)*.5,y+2.783,(depth+2.62)*.5,anchor,.227,depth-2.62,soffit,grey,true)
  front.band(0,anchor,y+2.732,y+pitch,.041,-.038,color,false,!front.far)
  edge.band(0,depth-2.62,y+2.732,y+pitch,.041,-.038,color,false,!edge.far)
}

// UNEX's finished photographs show a lower white frame at the west
// than at the east. A narrow stack of lights and two dark slots break
// up the central pairs of sliding doors.
function street(b,f,j,y){
  const h=y+pitch
  const row=(l,r,c=pale)=>wall(b,[r,2.62],[l,2.62],c)
  corner(b,f,y,j,true)
  if(j<3)corner(b,f,y,j,false)
  else{
    const w=wall(b,[6.21,2.62],[2.12,2.62],dark)
    bay(w,0,4.09,y,h,433,.156,3,false,.184)
    const side=wall(b,[2.12,2.62],[2.12,4.58],dark)
    bay(side,0,1.96,y,h,146,.143,1,false,.228)
    guard(row(-.78,6.21),0,6.99,y)
    guard(wall(b,[-.78,2.62],[-.78,4.58]),0,1.96,y)
  }
  const slit=row(6.21,9.37,grey)
  bay(slit,0,3.16,y,h,81+j*53,.137,1,false,1.023)
  for(const [a,d] of [[9.37,11.27],[18.99,20.46]]){
    const w=row(a,d,dark)
    bay(w,0,d-a,y,h,Math.floor(a*11)+j*59,1.44,1,true,.046)
  }
  for(const l of [11.27,15.13]){
    const w=row(l,l+3.86)
    bay(w,0,3.86,y,h,Math.floor(l*32)+j*129,.263,3,j>0,.314)
    w.band(0,3.86,y+2.67,h,.045,-.04,j===3||!j?pale:iron,false,!w.far)
  }
}

function sides(b,y,j,east){
  const end=east?5.18:4.58,u=east?27.77:-.78
  const row=(a,bz,c=pale)=>wall(b,...(east?[[u,bz],[u,a]]:[[u,a],[u,bz]]),c)
  const h=y+pitch,k=97*j+(east?203:109)
  if(!east&&j<3){
    const w=row(end,11.49)
    w.fill(0,.86,y,h)
    light(w,.86,3.12,y,h,k,.151,2,1.36,2.164)
    w.fill(3.12,4.84,y,h)
    light(w,4.84,5.86,y,h,k+13,.16,1)
    w.fill(5.86,6.91,y,h)
    if(!w.far)w.fill(0,6.91,h-.052,h-.031,.009,0x999792,'paint')
  }else{
    const w=row(end,11.49,j===3?dark:pale)
    bay(w,0,11.49-end,y,h,k,.162,2,false,1.981)
  }
  const middle=row(11.49,16.44,dark)
  bay(middle,0,4.95,y,h,k+19,1.52,4,true,.252)
  const aft=row(16.44,22.92)
  bay(aft,0,6.48,y,h,k+35,1.24,4,true,.287)
  for(const w of [middle,aft])w.band(0,w.e.w,h-.246,h,.034,-.036,j===3?pale:iron,false,!w.far)
}

function faceRow(b,A,B,y,h,n,seed,balcony=false,c=pale){
  const w=wall(b,A,B,c),span=w.e.w/n
  for(let k=0;k<n;k++)bay(w,span*k,span*(k+1),y,h,seed+k*67,balcony?1.14:.172,
    Math.max(1,Math.round(span/1.55)),balcony,.251)
}

// Both wings provide doorways onto the raised bridges. No column and
// no collision volume crosses the path underneath them.
function links(b,f){
  for(let j=0;j<5;j++){
    const y=y0+j*pitch
    f.box(11.96,y-.231,24.85,2.36,.231,3.86,grey,soffit,true)
    if(j===4)break
    for(const u of [10.78,13.14]){
      const w=wall(b,...(u<12?[[u,22.92],[u,26.78]]:[[u,26.78],[u,22.92]]))
      w.band(0,3.86,y,y+.934,.019,-.121,grey,true,!w.far)
      w.band(0,3.86,y+1.068,y+1.115,.025,-.044,iron,false,!w.far)
    }
  }
}
function entrance(w,y,h,key){
  const x=w.e.w
  w.fill(0,.276,y,h)
  w.window(.276,2.216,y,y+2.513,{sill:y+.043,top:h,room:true,seed:key,door:true,lights:2,depth:.219})
  w.fill(2.216,x,y,h)
  if(w.close){
    w.band(.376,.615,y+2.555,y+2.719,.094,-.012,iron)
    w.fill(.389,.602,y+2.568,y+2.643,.098,0xe1d2ac,'archBeacon')
  }
}

function parking(b,f,u){
  const base=u.parent?6.27:9.67
  for(const [i,p] of u.trace.entries()){
    const w=wall(b,p,u.trace[(i+1)%u.trace.length],grey)
    const W=w.e.w
    if(!u.parent&&i===4){
      // A shorter opening with its own guard is visible beyond the
      // parking aperture in the downhill view from Tennyson Avenue.
      w.fill(0,2.94,base,u.base)
      light(w,2.94,6.17,base,u.base,29,.394,3,11.91-base,14.38-base,true)
      w.fill(6.17,W,base,u.base)
      guard(w,2.94,6.17,11.87)
    }else if(u.parent||i!==2&&i!==5)w.fill(0,W,base,u.base)
    else if(i===2){
      w.fill(0,W,base,u.base,0,iron,'paint')
      if(!f.coarse)for(let t=.069;t<W;t+=.128)w.fill(t,t+.036,11.37,14.39,.037,0x595859,'paint')
    }else{
      w.fill(0,11.49,base,u.base)
      w.fill(11.49,13.99,base,11.46)
      entrance(wall(b,[10.71,22.92],[13.21,22.92],grey),11.46,u.base,314)
      w.fill(13.99,W,base,u.base)
    }
  }
  if(u.parent)return
  f.box(.2,14.446,13.415,1.96,.329,5.53,soffit,grey,true)
  f.box(-.788,14.36,13.415,.155,.392,5.96,pale,soffit,true)
  for(const v of [10.69,16.14])f.box(-.807,11.34,v,.159,3.11,.163,grey)
  if(!f.coarse){
    for(const v of [11.25,15.59]){
      f.box(.191,14.351,v,.866,.095,.183,iron,grey,true)
      f.face(0xebddbc,[-.19,14.347,v-.061],[.569,14.347,v-.061],
        [.569,14.347,v+.061],[-.19,14.347,v+.061],20)
    }
    const w=wall(b,[-.78,2.62],[-.78,10.65],grey)
    for(const l of [2.37,5.09,7.95])w.fill(l,l+.014,10.38,14.76,.009,0x656569,'paint')
  }
}

function southern(b,f,u){
  for(let j=0;j<4;j++){
    const y=u.base+j*pitch,h=j<3?y+pitch:u.eave
    faceRow(b,[-.39,28.78],[-.39,41.42],y,h,2,26+j*67,true)
    faceRow(b,[-.39,41.42],[26.71,41.42],y,h,5,105+j*71,true)
    faceRow(b,[26.71,41.42],[26.71,28.78],y,h,2,14+j*89,true)
    faceRow(b,[26.71,28.78],[16.21,28.78],y,h,2,177+j*67,true)
    faceRow(b,[10.71,28.78],[-.39,28.78],y,h,2,131+j*61,true)
    for(const [a,d] of [[4,5],[6,7]]){
      const w=wall(b,u.trace[a],u.trace[d],grey)
      w.fill(0,w.e.w,y,h)
    }
    const w=wall(b,[16.21,26.78],[10.71,26.78],grey)
    w.fill(0,3,y,h)
    entrance(wall(b,[13.21,26.78],[10.71,26.78],grey),y,h,275+j*61)
  }
  const y=u.eave
  f.box(5.11,y-.193,35.10,11.05,.193,12.7,grey,soffit,true)
  for(const [A,B] of [[[-.39,28.78],[-.39,41.42]],[[-.39,41.42],[10.61,41.42]],
    [[10.61,28.78],[-.39,28.78]]]){
    const w=wall(b,A,B)
    w.fill(0,w.e.w,y+.013,y+1.111,.01,0xb9c4c6,w.far?'paint':'screenGlass')
    w.band(0,w.e.w,y+1.111,y+1.142,.028,-.02,iron,false,w.close)
  }
}

function northern(b,f){
  for(let j=0;j<4;j++){
    const y=y0+j*pitch
    street(b,f,j,y)
    sides(b,y,j,false)
    sides(b,y,j,true)
    faceRow(b,[-.78,22.92],[10.71,22.92],y,y+pitch,2,76+j*67)
    faceRow(b,[13.21,22.92],[27.77,22.92],y,y+pitch,3,85+j*61)
    entrance(wall(b,[10.71,22.92],[13.21,22.92],grey),y,y+pitch,178+j*47)
  }
  links(b,f)
  const rail=(a,d,y)=>guard(wall(b,a,d),0,Math.hypot(a[0]-d[0],a[1]-d[1]),y)
  loxleyGarden(f,rail)
  f.box(13.495,26.633,12.77,28.55,.182,20.30,grey,soffit,true)
  // One dark projecting deck sits over the recessed western corner.
  f.box(2.715,26.563,1.921,6.99,.252,1.399,iron,grey,true)
  rail([6.21,1.222],[-.78,1.222],26.815)
  rail([6.21,2.62],[6.21,1.222],26.815)
  rail([-.78,1.222],[-.78,2.62],26.815)
  for(const [a,d] of [[9.71,11.33],[18.92,20.54],[24.9,27.77]])
    guard(wall(b,[d,2.62],[a,2.62]),0,d-a,26.815)
  for(const [x,a,d] of [[-.78,2.62,4.58],[-.78,11.49,22.92],[27.77,2.62,5.18],[27.77,19.08,22.92]])
    guard(wall(b,...(x<0?[[x,a],[x,d]]:[[x,d],[x,a]])),0,d-a,26.815)
  for(const [a,d] of [[-.78,1.31],[17.41,27.77]])
    guard(wall(b,[a,22.92],[d,22.92]),0,d-a,26.815)
  if(!f.coarse){
    for(const [u,v,y,top,c] of [[6.219,2.553,14.94,29.73,grey],
      [11.265,2.562,14.96,29.73,iron],[20.483,2.562,14.96,26.82,grey],
      [-.843,4.703,11.93,23.81,pale],[-.843,11.463,14.763,26.79,iron],
      [27.84,16.388,13.15,26.77,iron]]){
      f.box(u,y,v,.082,top-y,.082,c)
      for(let k=y+.12;k<top;k+=pitch*.5)f.box(u,k,v,.106,.035,.106,0x8d8c8b)
    }
  }
}

function top(b,f,u){
  const y=u.eave,h=u.parent?26.67:29.637
  const ring=u.tiers[1][1]
  for(const [i,A] of ring.entries()){
    const B=ring[(i+1)%ring.length],w=wall(b,A,B,dark),width=w.e.w
    if(u.parent&&i===5){
      w.fill(0,3,y,h)
      entrance(wall(b,[13.21,26.78],[10.71,26.78],grey),y,h,311)
    }else if(width<1.55||!u.parent&&[5,7,9,12,14,16,18,20].includes(i))w.fill(0,width,y,h)
    else{
      const n=Math.max(1,Math.round(width/4.527))
      faceRow(b,A,B,y,h,n,255+i*61,false,dark)
    }
  }
  loxleyRoof(f,u,h)
}

export function loxleyApartments(b,r){
  const u=loxley.unit(r)
  if(!u)return false
  const f=frame(b,loxley.axis,0)
  parking(b,f,u)
  if(u.parent)southern(b,f,u)
  else northern(b,f)
  top(b,f,u)
  return true
}
