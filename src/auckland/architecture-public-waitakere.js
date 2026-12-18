// Waitākere Central Library and Unitec, Henderson. Front angles,
// footprints, floor steps and the transverse link use the surveyed
// surfaces and the 2024 height grid. Elevation and lining reference
// https://architectus.co.nz/work/waitakere-central-library-unitec-facilities/
import {shade} from '../mesh.js'
import {corners,edges,roof} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {field,sill,lobby} from './architecture-public-foyer.js'
import {readingBay} from './architecture-public-reading.js'
import {stationStrip} from './night-lamps-strips.js'
import {waitakere as a,westDoor,westLanding,terrace} from './architecture-public-waitakere-lane.js'
import {woodDeck,waitakereEdge,libraryBridge} from './architecture-public-waitakere-path.js'

const brick=0x9c5441,ember=0x873e2d,bronze=0x6d3826,glass=0x475963
const lead=0x343d43,steel=0x929893,stone=0xb3b1a7,cedar=0xaf8156
const pale=0xd8d7c9,metal=0x646c74,concrete=0x9e9b91
const beam=14.271,low=6.304,high=23.465
const lower=11.174

function masonry(b,l,r,y,h,c=brick,z=0){
  field(b,l,r,y,h,z,c,b.level>1?'far':c===brick?'archBrick':'plaster',[.691,.69,.864,.861])
}
function glassBand(b,l,r,y,h,seed,n=Math.round((r-l)/1.477),rows=1){
  if(r-l<.291||h-y<.312)return
  n=Math.max(1,n)
  field(b,l,r,y,h,.021,lead)
  elevation(b,l+.034,y+.019,r-.034,h-.028,.058,0,seed,glass,rows,n,.618)
  if(b.level>1)return
  for(let j=0;j<=n;j++)sill(b,l+(r-l)*j/n,(y+h)*.5,.057,h-y,.119,lead,.082)
  for(let i=0;i<=rows;i++){
    const t=y+(h-y)*i/rows
    sill(b,(l+r)*.5,t,r-l,i&&i<rows?.137:.086,.147,lead,.061)
  }
}
function thinGlass(b,l,r,y,h,tag){
  glassBand(b,l,r,y,h,tag)
  sill(b,(l+r)*.5,y-.029,r-l,.064,.219,metal,.087)
}
function plinth(b,l,r,y,colour=concrete){
  masonry(b,l,r,low,y,colour)
}

// A folded lower roof terminates on the eastern library corner. Fit the
// raking fascia to the actual footprint before triangulating either side.
const local=(x,z)=>[(x-a.x)*a.c+(z-a.z)*a.s,(z-a.z)*a.c-(x-a.x)*a.s]
function rise(x,z){
  const [u,v]=local(x,z)
  return 21.195+.156*u-.328*v
}
function cut(x,z,u,v){
  const A=rise(x,z),B=rise(u,v)
  const f=(high-A)/(B-A)
  return [x+(u-x)*f,z+(v-z)*f]
}
function lowRoof(b,outline){
  const corner=outline[15]
  const left=cut(...outline[14],...corner)
  const right=cut(...corner,...outline[16])
  const ring=[...outline.slice(0,15),left,right,...outline.slice(16)]
  roof(b,ring,[],edges(ring),high,high,0,0xc4c4be,b.level<2,'archDeck')
  const A=[left[0],high,left[1]],B=[corner[0],rise(...corner),corner[1]],C=[right[0],high,right[1]]
  b.face('roof',0xc4c4be,A,B,C)
  for(const [from,to] of [[A,B],[B,C]])b.line(...from,...to,.176,.162,metal,'metal')
  if(b.level>1)return
  for(let i=1;i<22;i++){
    const p=i/22
    const [x,y,z]=B
    b.line(x+(A[0]-x)*p,y+(high-y)*p+.021,z+(A[2]-z)*p,x+(C[0]-x)*p,
      y+(high-y)*p+.021,z+(C[2]-z)*p,.036,.041,0xa4a7a7,'metal')
  }
}
function pitchedWall(b,e,l,r,h){
  const A=rise(e.x,e.z),B=rise(e.u,e.v)
  const cross=l+(r-l)*(high-A)/(B-A)
  const end=Math.min(B,high),start=Math.min(A,high)
  const face=(L,R,y1,y2)=>{
    b.face(b.level>1?'far':'archBrick',brick,[L,h,0],[R,h,0],[R,y2,0],[L,y1,0],
      [L,h,R,h,R,y2,L,y1],[.892,.888,.919,.921])
    b.line(L,y1-.081,.018,R,y2-.081,.018,.166,.145,lead)
  }
  face(l,cross,start,high)
  face(cross,r,high,end)
}

function laneGallery(b,m,e,p,l,r){
  pitchedWall(b,e,l,r,16.134)
  masonry(b,l,r,beam,16.134)
  masonry(b,l,-.411,low,beam)
  plinth(b,-.411,r,terrace.deck)
  glassBand(b,-.411,1.131,terrace.deck,beam,257)
  readingBay(b,m,e,p,1.131,11.37,terrace.deck,beam,metal,1)
  glassBand(b,11.37,13.857,terrace.deck,beam,453)
  readingBay(b,m,e,p,13.857,21.647,terrace.deck,beam,metal,5)
  glassBand(b,21.647,r,terrace.deck,beam,458)
  thinGlass(b,l+1.161,-11.72,8.334,9.514,277)
  thinGlass(b,l+.921,-.746,12.315,13.214,852)
  thinGlass(b,l+1.502,r-1.041,15.037,16.025,41)
  for(let x=1;x<r-1.6;x+=3.141){
    b.line(x,15.049,.161,x+1.552,16.007,.161,.083,.107,pale)
    b.line(x+1.552,16.007,.161,x+3.104,15.049,.161,.083,.107,pale)
  }
  if(b.level<2){
    const start=-.473
    b.box((start+r)*.5,beam+.089,.881,r-start,.171,1.823,pale,'plaster')
    for(let i=0;i<5;i++){
      const x=1.014+i*5.115
      stationStrip(b,x,beam-.026,1.08,.556,.035,.277,0xffebcc,terrace.deck)
    }
  }
  woodDeck(b)
  libraryBridge(b)
}
function trimLines(b,l,r,h,material=metal){
  if(b.level>1)return
  b.box((l+r)*.5,h-.087,.019,r-l,.171,.167,material,'metal')
}
function upperLights(b,l,r,y,h){
  if(b.level>1)return
  const n=Math.max(1,Math.round((r-l)/1.897))
  for(let j=0;j<=n;j++){
    const x=l+(r-l)*j/n
    b.box(x,(y+h)*.5,.149,.135,h-y,.373,bronze,'paint',.572)
    if(!b.level)b.box(x,(y+h)*.5,.353,.112,h-y,.081,cedar)
  }
}
function west(b,m,e,p){
  const d=westDoor.threshold,l=-westDoor.half,r=westDoor.half,edge=.221
  const y=westLanding(d)
  b.at(0,0,d,0,()=>{
    // The north wall diverges slightly from perpendicular. Carry its
    // brick return all the way to the back of the west portico.
    plinth(b,-7.724,r,y)
    masonry(b,-7.724,l,y,high)
    const L=-2.733,R=2.733
    readingBay(b,m,e,p,l,L,y,beam,steel,3)
    lobby(b,m,e,p,L,R,y,beam,true)
    readingBay(b,m,e,p,R,r,y,beam,steel,4)
    glassBand(b,l,r,beam,high,964,14,2)
    upperLights(b,l,r,beam,high)
    if(b.level<2){
      b.box(0,beam-.239,.121,5.827,.336,.199,lead)
      b.label(p.name,0,beam-.252,.232,4.89,.251,pale,lead,'vinyl')
    }
  })
  const height=westLanding(edge)
  const pt=(x,z)=>[x,westLanding(z),z]
  b.face('aggregate',stone,pt(l,edge),pt(r,edge),pt(r,d),pt(-7.724,d))
  field(b,l,r,height-.388,height,edge,concrete)
  for(const side of [-1,1]){
    const u=side*(r-.181),H=beam+.377
    b.line(u,beam,d,u,high,-.114,.211,.215,ember)
    b.box(u,(H+high)*.5,d,.201,high-H,.213,ember)
    b.line(u,H,d,u,H,d-.428,.153,.164,bronze)
  }
  const front=.272
  b.box(0,high-.161,(front+d)*.5,r-l+.162,.292,front-d+.169,lead)
  const n=b.level?7:15
  const rows=b.level?3:6
  for(let j=0;j<n;j++)for(let i=0;i<rows;i++){
    const dx=(r-l)/n,dz=(front-d)/rows
    b.box(l+(j+.5)*dx,high-.334,d+(i+.5)*dz,dx-.01,.048,dz-.009,
      shade(cedar,.887+.121*Math.sin(4.817*i+2.892*j)))
  }
  if(b.level>1)return
  b.box(0,beam+.019,d+.842,r-l+.267,.198,1.704,lead)
  for(let i=-2;i<=2;i++){
    stationStrip(b,i*2.732,beam-.135,d+.862,.894,.036,.128,0xffe6c1,y)
  }
  for(let i=-4;i<=4;i++)b.line(i*1.471,y+.002,d,i*1.471,height+.002,edge,.008,.011,steel)
}
function underWest(b,m,p,e,i,l,r){
  // End both side walls at the recessed front glazing. The red diagonal
  // struts support only the cantilevered canopy, not the entrance floor.
  const depth=-westDoor.threshold
  if(i===0)l+=depth-.014
  else r-=depth/.99-.021
  masonry(b,l,r,low,lower,concrete)
  if(i===16){
    glassBand(b,l,l+2.466,lower,beam,327)
    readingBay(b,m,e,p,l+2.466,l+13.766,lower,beam,metal,4)
    glassBand(b,l+13.766,l+21.644,lower,beam,328)
    readingBay(b,m,e,p,l+21.644,r-2.112,lower,beam,metal,7)
    glassBand(b,r-2.112,r,lower,beam,329)
    masonry(b,l,r,beam,high)
    thinGlass(b,l+1.814,r-1.622,15.313,16.422,731)
    thinGlass(b,l+2.863,r-2.536,20.083,21.291,499)
    if(b.level<2){
      const x=(l+r)*.5,w=r-l
      b.box(x,beam+.027,.827,w,.18,1.745,pale,'plaster')
      for(let j=0;j<7;j++){
        const u=l+.87+j*(w-1.689)/6
        stationStrip(b,u,beam-.08,.932,.603,.029,.192,0xffeac7,lower)
      }
    }
  }else{
    glassBand(b,l,r,lower,beam,644)
    masonry(b,l,r,beam,high)
    glassBand(b,l+.248,r-.291,beam+.149,high-.217,647,12,2)
    if(b.level<2){
      const n=b.level?28:58
      for(let i=0;i<=n;i++)b.box(l+(r-l)*i/n,(beam+high)*.5,.24,.037,high-beam,.122,metal)
    }
  }
  trimLines(b,l,r,high)
}

function crown(b,m,library){
  const y0=m.r[2]*.1
  for(const [j,[h,shape]] of (m.r[10]||[]).entries()){
    const ring=corners(shape,m.s),ed=edges(ring)
    const roofAt=y0+h*.1
    const base=library?high-.063:h>200?28.193:21.096
    roof(b,ring,[],ed,roofAt,roofAt,0,0xc7c7bd,b.level<2,'archDeck')
    for(const [i,e] of ed.entries()){
      if(!library&&j===0&&i===6)continue
      b.at(e.cx,0,e.cz,e.yaw,()=>{
        const w=e.w,l=-w*.5,r=-l
        masonry(b,l,r,base,roofAt,h>200?metal:library?stone:lead)
        if(w>6.415&&h<200){
          if(library&&i<=1){
            thinGlass(b,l+.413,r-.431,base+.711,base+1.798,i*113)
            if(b.level<2)for(let x=l+.526;x<r-.23;x+=1.801)b.box(x,(roofAt+base)*.5,.135,.096,roofAt-base,.196,metal)
          }else glassBand(b,l+.361,r-.354,base+.419,roofAt-.531,53+j*23+i,
            Math.round(w/1.42),library?1:2)
        }
        if(w>.68)trimLines(b,l,r,roofAt)
      })
    }
  }
}
function otherWall(b,e,i,h,unit=false){
  const l=-e.w*.5,r=-l
  masonry(b,l,r,low,h,unit&&i>5?steel:brick)
  if(e.w>5){
    const n=unit?3:4
    for(let j=0;j<n;j++){
      const y=8.241+j*(h-8.223)/n
      thinGlass(b,l+.511,r-.526,y,y+1.399,i*19+j+124)
    }
  }
  trimLines(b,l,r,h)
}
export function waitakereLibrary(b,m,p,lines,outline){
  lowRoof(b,outline)
  for(const [i,e] of lines.entries()){
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const l=-e.w*.5,r=-l
      if(i===17)west(b,m,e,p)
      else if(i===16||i===0)underWest(b,m,p,e,i,l,r)
      else if(i===15)laneGallery(b,m,e,p,l,r)
      else if(i===14){
        masonry(b,l,r,low,15.93)
        pitchedWall(b,e,l,r,15.93)
        for(let j=0;j<3;j++)thinGlass(b,l+.61,r-.55,8.446+j*2.804,9.539+j*2.804,871+j)
      }else otherWall(b,e,i,high)
    })
  }
  crown(b,m,true)
  waitakereEdge(b)
  return true
}

// The teaching block is directly opposite the library. Its tilted
// curtain wall covers three classroom floors above a low glass podium.
function classrooms(b,m,e){
  const l=-e.w*.5,r=-l,y=11.124,ledge=17.287,h=28.309
  const angle=.242,depth=(h-ledge)*Math.tan(angle)
  const length=Math.hypot(depth,h-ledge)
  plinth(b,l,r,y)
  const L=l+2.77,R=l+8.92
  glassBand(b,l,L,y,beam,537)
  lobby(b,m,e,{use:'hall',accent:0x83af39,trim:steel,seed:529},L,R,y,beam,true)
  glassBand(b,R,r,y,beam,591)
  glassBand(b,l,r,beam,ledge,593)
  masonry(b,l,r,ledge,h,lead,-.619)
  b.at(0,ledge,.027,0,()=>{
    glassBand(b,l,r,0,length,221,21,3)
    if(b.level>1)return
    const n=21
    for(let i=0;i<=n;i++){
      const x=l+(r-l)*i/n
      b.box(x,length*.5,.139,.092,length+.291,.175,steel,'metal')
    }
    for(let j=0;j<=3;j++){
      const z=length*j/3
      b.box(0,z,.144,r-l+.092,.131,.184,steel)
    }
  },angle)
  b.box(0,h-.077,depth*.5-.394,r-l+.143,.224,depth+1.174,lead,'metal')
  for(const x of [l,r]){
    const A=[x,ledge,0],B=[x,h,depth+.109],C=[x,h,-.782],D=[x,ledge,-.782]
    if(x===l)b.face('paint',lead,A,B,C,D)
    else b.face('paint',lead,D,C,B,A)
  }
  if(b.level>1)return
  b.box(0,beam,.957,e.w,.171,1.921,stone,'plaster')
  b.box((L+R)*.5,beam-.194,1.908,R-L,.422,.115,lead)
  b.label('Unitec',L+1.243,beam-.195,1.992,1.978,.354,pale,lead,'vinyl')
  b.label('Waitākere',R-1.851,beam-.194,1.991,2.411,.231,pale,lead,'vinyl')
  for(let i=0;i<8;i++){
    const x=l+1.193+(r-l-2.316)*i/7
    stationStrip(b,x,beam-.139,.965,.891,.052,.163,0xf4ecd8,y)
  }
  if(b.level)return
  for(let i=0;i<3;i++){
    b.line(l+.314+i*.12,beam,.123,l+2.185+i*.12,ledge,.124,.154,.221,ember)
  }
}
export function unitec(b,m,lines,outline){
  roof(b,outline,[],lines,21.2,21.2,0,0x747779,b.level<2,'archDeck')
  for(const [i,e] of lines.entries())b.at(e.cx,0,e.cz,e.yaw,()=>{
    const l=-e.w*.5,r=-l
    if(i===20)classrooms(b,m,e)
    else if(i===4){
      masonry(b,l,r,low,14.367)
      thinGlass(b,l+.657,r-.963,11.967,13.166,102)
      thinGlass(b,-.087,r-.974,8.486,9.928,191)
      masonry(b,l,r,14.367,21.2,lead,.011)
      thinGlass(b,l+1.197,r-1.523,16.442,17.782,774)
      if(b.level<2){
        b.box(0,14.468,.878,e.w,.197,1.86,pale)
        b.box(0,17.966,1.725,e.w,6.919,.234,lead)
        b.at(0,0,1.844,0,()=>thinGlass(b,l+.913,r-.993,16.665,18.091,154))
        for(const sign of [-1,1])b.box(sign*r,17.937,.969,.127,6.88,1.691,lead)
      }
    }else otherWall(b,e,i,21.2,true)
  })
  crown(b,m,false)
  return true
}
